"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowLeft, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BffError } from "@/lib/bff/client";
import {
  forgotPasswordRequest,
  resetPasswordRequest,
} from "../services/authService";

export function RecoverPasswordView() {
  const searchParams = useSearchParams();
  const initialToken = searchParams.get("token") ?? "";
  const initialEmail = searchParams.get("email") ?? "";

  const [mode, setMode] = useState<"request" | "reset">(
    initialToken ? "reset" : "request",
  );
  const [email, setEmail] = useState(initialEmail);
  const [token, setToken] = useState(initialToken);
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleRequestSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setSubmitting(true);

    try {
      const response = await forgotPasswordRequest({ email });
      setStatusMessage(response.message);
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No fue posible procesar la solicitud.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setSubmitting(true);

    try {
      const response = await resetPasswordRequest({
        email,
        token,
        password,
        password_confirmation: passwordConfirmation,
      });
      setStatusMessage(response.message);
      setPassword("");
      setPasswordConfirmation("");
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No fue posible restablecer la contraseña.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">
            Recuperar acceso
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "request"
              ? "Solicita un token de recuperación para tu cuenta"
              : "Ingresa el token recibido y define tu nueva contraseña"}
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setMode("request");
              setErrorMessage(null);
              setStatusMessage(null);
            }}
            className={`rounded-md py-1.5 transition-colors ${
              mode === "request"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Solicitar token
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("reset");
              setErrorMessage(null);
              setStatusMessage(null);
            }}
            className={`rounded-md py-1.5 transition-colors ${
              mode === "reset"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Restablecer clave
          </button>
        </div>

        {statusMessage && (
          <div className="mb-4 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
            {statusMessage}
          </div>
        )}

        {errorMessage && (
          <div className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {errorMessage}
          </div>
        )}

        {mode === "request" ? (
          <form
            onSubmit={(event) => void handleRequestSubmit(event)}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <label htmlFor="recover-email" className="text-sm font-medium">
                Correo electrónico
              </label>
              <input
                id="recover-email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="correo@restaurante.com"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
              />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Enviando solicitud..." : "Solicitar recuperación"}
            </Button>
          </form>
        ) : (
          <form
            onSubmit={(event) => void handleResetSubmit(event)}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <label htmlFor="reset-email" className="text-sm font-medium">
                Correo electrónico
              </label>
              <input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reset-token" className="text-sm font-medium">
                Token de recuperación
              </label>
              <input
                id="reset-token"
                type="text"
                required
                value={token}
                onChange={(event) => setToken(event.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reset-password" className="text-sm font-medium">
                Nueva contraseña
              </label>
              <input
                id="reset-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reset-password-confirm"
                className="text-sm font-medium"
              >
                Confirmar nueva contraseña
              </label>
              <input
                id="reset-password-confirm"
                type="password"
                required
                minLength={8}
                value={passwordConfirmation}
                onChange={(event) =>
                  setPasswordConfirmation(event.target.value)
                }
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
              />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting
                ? "Restableciendo contraseña..."
                : "Guardar nueva contraseña"}
            </Button>
          </form>
        )}

        <div className="mt-6 border-t border-border pt-4 text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Volver al inicio de sesión</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
