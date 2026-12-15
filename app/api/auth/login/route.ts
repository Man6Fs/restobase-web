import { NextRequest, NextResponse } from "next/server";
import { setAccessTokenCookie } from "@/lib/bff/cookies";
import { buildBackendUrl } from "@/lib/bff/proxy";

interface LoginBackendResponse {
  message?: string;
  errors?: Record<string, string[]>;
  data?: {
    access_token?: string;
    token_type?: string;
    expires_in?: number;
    session_id?: number;
    user?: unknown;
    modules?: unknown;
  };
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const body = await request.text();

  try {
    const headers = new Headers({
      Accept: "application/json",
      "Content-Type": "application/json",
    });

    const userAgent = request.headers.get("user-agent");
    if (userAgent) {
      headers.set("User-Agent", userAgent);
    }

    const backendResponse = await fetch(buildBackendUrl("/auth/login"), {
      method: "POST",
      headers,
      body,
      cache: "no-store",
    });

    const payload = (await backendResponse.json()) as LoginBackendResponse;

    if (!backendResponse.ok || !payload.data?.access_token) {
      return NextResponse.json(payload, { status: backendResponse.status });
    }

    const response = NextResponse.json(
      {
        data: {
          session_id: payload.data.session_id,
          user: payload.data.user,
          modules: payload.data.modules,
        },
      },
      { status: 200 },
    );

    setAccessTokenCookie(response, payload.data.access_token);

    return response;
  } catch {
    return NextResponse.json(
      { message: "No se pudo conectar con el servidor de autenticación." },
      { status: 502 },
    );
  }
}
