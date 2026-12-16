import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_TOKEN_COOKIE,
  clearAccessTokenCookie,
  setAccessTokenCookie,
} from "./cookies";

const API_BASE_URL = (
  process.env.API_BASE_URL ?? "http://localhost:8000/api/v1"
).replace(/\/+$/, "");

export function buildBackendUrl(backendPath: string, search = ""): string {
  const normalizedPath = backendPath.startsWith("/")
    ? backendPath
    : `/${backendPath}`;

  return `${API_BASE_URL}${normalizedPath}${search}`;
}

function buildForwardHeaders(
  request: NextRequest,
  token?: string,
  hasBody = false,
  accept = "application/json",
): Headers {
  const headers = new Headers();
  headers.set("Accept", accept);

  if (hasBody) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const userAgent = request.headers.get("user-agent");
  if (userAgent) {
    headers.set("User-Agent", userAgent);
  }

  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    headers.set("X-Forwarded-For", forwardedFor);
  }

  return headers;
}

async function parseJsonSafely(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { message: text };
  }
}

async function tryRefreshAccessToken(
  request: NextRequest,
  currentToken: string,
): Promise<string | null> {
  try {
    const refreshResponse = await fetch(buildBackendUrl("/auth/refresh"), {
      method: "POST",
      headers: buildForwardHeaders(request, currentToken, false),
      cache: "no-store",
    });

    if (!refreshResponse.ok) {
      return null;
    }

    const payload = (await parseJsonSafely(refreshResponse)) as {
      data?: { access_token?: string };
    } | null;

    return payload?.data?.access_token ?? null;
  } catch {
    return null;
  }
}

export async function publicProxy(
  request: NextRequest,
  backendPath: string,
): Promise<NextResponse> {
  const search = request.nextUrl.search;
  const method = request.method.toUpperCase();
  const canHaveBody = method !== "GET" && method !== "HEAD";
  const rawBody = canHaveBody ? await request.text() : "";

  try {
    const backendResponse = await fetch(buildBackendUrl(backendPath, search), {
      method,
      headers: buildForwardHeaders(request, undefined, rawBody.length > 0),
      body: rawBody.length > 0 ? rawBody : undefined,
      cache: "no-store",
    });

    const data = await parseJsonSafely(backendResponse);

    return NextResponse.json(data ?? {}, { status: backendResponse.status });
  } catch {
    return NextResponse.json(
      { message: "No se pudo conectar con el servidor de la API." },
      { status: 502 },
    );
  }
}

export async function authenticatedProxy(
  request: NextRequest,
  backendPath: string,
): Promise<NextResponse> {
  const search = request.nextUrl.search;
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;

  if (!token) {
    return NextResponse.json(
      { message: "Sesión no iniciada o expirada." },
      { status: 401 },
    );
  }

  const method = request.method.toUpperCase();
  const canHaveBody = method !== "GET" && method !== "HEAD";
  const rawBody = canHaveBody ? await request.text() : "";
  const url = buildBackendUrl(backendPath, search);

  try {
    let activeToken = token;
    let refreshedToken: string | null = null;

    let backendResponse = await fetch(url, {
      method,
      headers: buildForwardHeaders(request, activeToken, rawBody.length > 0),
      body: rawBody.length > 0 ? rawBody : undefined,
      cache: "no-store",
    });

    if (backendResponse.status === 401) {
      const nextToken = await tryRefreshAccessToken(request, activeToken);

      if (nextToken) {
        activeToken = nextToken;
        refreshedToken = nextToken;

        backendResponse = await fetch(url, {
          method,
          headers: buildForwardHeaders(request, activeToken, rawBody.length > 0),
          body: rawBody.length > 0 ? rawBody : undefined,
          cache: "no-store",
        });
      }
    }

    const data = await parseJsonSafely(backendResponse);
    const response = NextResponse.json(data ?? {}, {
      status: backendResponse.status,
    });

    if (refreshedToken && backendResponse.status !== 401) {
      setAccessTokenCookie(response, refreshedToken);
    } else if (backendResponse.status === 401) {
      clearAccessTokenCookie(response);
    }

    return response;
  } catch {
    return NextResponse.json(
      { message: "No se pudo conectar con el servidor de la API." },
      { status: 502 },
    );
  }
}

export async function authenticatedBinaryProxy(
  request: NextRequest,
  backendPath: string,
): Promise<NextResponse> {
  const search = request.nextUrl.search;
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;

  if (!token) {
    return NextResponse.json(
      { message: "Sesión no iniciada o expirada." },
      { status: 401 },
    );
  }

  const url = buildBackendUrl(backendPath, search);

  try {
    let activeToken = token;
    let refreshedToken: string | null = null;

    let backendResponse = await fetch(url, {
      method: "GET",
      headers: buildForwardHeaders(request, activeToken, false, "*/*"),
      cache: "no-store",
    });

    if (backendResponse.status === 401) {
      const nextToken = await tryRefreshAccessToken(request, activeToken);

      if (nextToken) {
        activeToken = nextToken;
        refreshedToken = nextToken;

        backendResponse = await fetch(url, {
          method: "GET",
          headers: buildForwardHeaders(request, activeToken, false, "*/*"),
          cache: "no-store",
        });
      }
    }

    if (!backendResponse.ok) {
      const errorData = await parseJsonSafely(backendResponse);
      const errorResponse = NextResponse.json(errorData ?? {}, {
        status: backendResponse.status,
      });

      if (backendResponse.status === 401) {
        clearAccessTokenCookie(errorResponse);
      }

      return errorResponse;
    }

    const arrayBuffer = await backendResponse.arrayBuffer();
    const responseHeaders = new Headers();
    responseHeaders.set(
      "Content-Type",
      backendResponse.headers.get("content-type") ?? "application/octet-stream",
    );
    const disposition = backendResponse.headers.get("content-disposition");
    if (disposition) {
      responseHeaders.set("Content-Disposition", disposition);
    }
    responseHeaders.set("Cache-Control", "no-store");

    const response = new NextResponse(arrayBuffer, {
      status: 200,
      headers: responseHeaders,
    });

    if (refreshedToken) {
      setAccessTokenCookie(response, refreshedToken);
    }

    return response;
  } catch {
    return NextResponse.json(
      { message: "No se pudo descargar el archivo desde el servidor." },
      { status: 502 },
    );
  }
}
