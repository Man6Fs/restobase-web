import type { NextResponse } from "next/server";

export const ACCESS_TOKEN_COOKIE = "restobase_access_token";

export function setAccessTokenCookie(
  response: NextResponse,
  token: string,
  maxAgeSeconds = 60 * 60 * 24 * 7,
): void {
  response.cookies.set({
    name: ACCESS_TOKEN_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  });
}

export function clearAccessTokenCookie(response: NextResponse): void {
  response.cookies.set({
    name: ACCESS_TOKEN_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
