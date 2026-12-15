import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_TOKEN_COOKIE,
  clearAccessTokenCookie,
} from "@/lib/bff/cookies";
import { buildBackendUrl } from "@/lib/bff/proxy";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;

  if (token) {
    try {
      const headers = new Headers({
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      });

      const userAgent = request.headers.get("user-agent");
      if (userAgent) {
        headers.set("User-Agent", userAgent);
      }

      await fetch(buildBackendUrl("/auth/logout"), {
        method: "POST",
        headers,
        cache: "no-store",
      });
    } catch {
      // Se limpia la cookie local aunque el backend no responda.
    }
  }

  const response = NextResponse.json({
    message: "Sesión cerrada correctamente.",
  });
  clearAccessTokenCookie(response);

  return response;
}
