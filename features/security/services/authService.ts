import { bffFetch } from "@/lib/bff/client";
import type { ApiSessionItem, AuthMeResponse, LoginResponse } from "../types";

export async function loginRequest(payload: {
  email: string;
  password: string;
}): Promise<LoginResponse> {
  return bffFetch<LoginResponse>("/api/auth/login", {
    method: "POST",
    body: payload,
  });
}

export async function fetchAuthMe(): Promise<AuthMeResponse> {
  return bffFetch<AuthMeResponse>("/api/auth/me", { method: "GET" });
}

export async function logoutRequest(): Promise<{ message: string }> {
  return bffFetch<{ message: string }>("/api/auth/logout", { method: "POST" });
}

export async function changePasswordRequest(payload: {
  current_password: string;
  password: string;
  password_confirmation: string;
}): Promise<{ message: string }> {
  return bffFetch<{ message: string }>("/api/auth/change-password", {
    method: "POST",
    body: payload,
  });
}

export async function forgotPasswordRequest(payload: {
  email: string;
}): Promise<{ message: string }> {
  return bffFetch<{ message: string }>("/api/auth/forgot-password", {
    method: "POST",
    body: payload,
  });
}

export async function resetPasswordRequest(payload: {
  email: string;
  token: string;
  password: string;
  password_confirmation: string;
}): Promise<{ message: string }> {
  return bffFetch<{ message: string }>("/api/auth/reset-password", {
    method: "POST",
    body: payload,
  });
}

export async function fetchActiveSessions(): Promise<{
  data: ApiSessionItem[];
}> {
  return bffFetch<{ data: ApiSessionItem[] }>("/api/auth/sessions", {
    method: "GET",
  });
}

export async function revokeActiveSession(
  sessionId: number,
): Promise<{ message: string }> {
  return bffFetch<{ message: string }>(`/api/auth/sessions/${sessionId}`, {
    method: "DELETE",
  });
}
