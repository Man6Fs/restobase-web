"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/security/components/AuthProvider";
import { BffError } from "@/lib/bff/client";
import {
  fetchSystemSettings,
  updateSystemSettings,
} from "../services/cmsService";

interface SettingsFormState {
  restaurant_name: string;
  restaurant_tagline: string;
  currency_code: string;
  currency_symbol: string;
  tax_rate: string;
  checkout_whatsapp_enabled: boolean;
  checkout_gateway_enabled: boolean;
  default_whatsapp_number: string;
  claims_book_enabled: boolean;
}

const DEFAULT_SETTINGS: SettingsFormState = {
  restaurant_name: "RestoBase",
  restaurant_tagline: "",
  currency_code: "PEN",
  currency_symbol: "S/",
  tax_rate: "18",
  checkout_whatsapp_enabled: true,
  checkout_gateway_enabled: true,
  default_whatsapp_number: "",
  claims_book_enabled: true,
};

export function SettingsManager() {
  const { can } = useAuth();
  const [formState, setFormState] =
    useState<SettingsFormState>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const canView = can("settings.view");
  const canUpdate = can("settings.update");

  useEffect(() => {
    if (!canView) {
      return;
    }

    let cancelled = false;

    async function loadSettings(): Promise<void> {
      try {
        const response = await fetchSystemSettings();
        if (cancelled) {
          return;
        }

        const map = new Map(response.data.map((s) => [s.key, s.value]));
        setFormState({
          restaurant_name: String(map.get("restaurant_name") ?? "RestoBase"),
          restaurant_tagline: String(map.get("restaurant_tagline") ?? ""),
          currency_code: String(map.get("currency_code") ?? "PEN"),
          currency_symbol: String(map.get("currency_symbol") ?? "S/"),
          tax_rate: String(map.get("tax_rate") ?? "18"),
          checkout_whatsapp_enabled: Boolean(
            map.get("checkout_whatsapp_enabled") ?? true,
          ),
          checkout_gateway_enabled: Boolean(
            map.get("checkout_gateway_enabled") ?? true,
          ),
          default_whatsapp_number: String(
            map.get("default_whatsapp_number") ?? "",
          ),
          claims_book_enabled: Boolean(map.get("claims_book_enabled") ?? true),
        });
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof BffError
              ? error.message
              : "No se pudo cargar la configuración del sistema.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadSettings();

    return () => {
      cancelled = true;
    };
  }, [canView]);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setSaving(true);

    try {
      await updateSystemSettings({
        settings: [
          {
            key: "restaurant_name",
            value: formState.restaurant_name.trim(),
            group: "branding",
          },
          {
            key: "restaurant_tagline",
            value: formState.restaurant_tagline.trim(),
            group: "branding",
          },
          {
            key: "currency_code",
            value: formState.currency_code.trim().toUpperCase(),
            group: "general",
          },
          {
            key: "currency_symbol",
            value: formState.currency_symbol.trim(),
            group: "general",
          },
          {
            key: "tax_rate",
            value: Number(formState.tax_rate) || 0,
            group: "general",
          },
          {
            key: "checkout_whatsapp_enabled",
            value: formState.checkout_whatsapp_enabled,
            group: "checkout",
          },
          {
            key: "checkout_gateway_enabled",
            value: formState.checkout_gateway_enabled,
            group: "checkout",
          },
          {
            key: "default_whatsapp_number",
            value: formState.default_whatsapp_number.trim(),
            group: "contact",
          },
          {
            key: "claims_book_enabled",
            value: formState.claims_book_enabled,
            group: "contact",
          },
        ],
      });

      setStatusMessage("Configuración guardada correctamente.");
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No se pudo guardar la configuración.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (!canView) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        No tienes permisos para acceder a la configuración general.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Configuración General
        </h1>
        <p className="text-sm text-muted-foreground">
          Parámetros globales de marca, moneda, impuestos y canales del checkout
          dual.
        </p>
      </div>

      {statusMessage && (
        <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400">
          {statusMessage}
        </div>
      )}

      {errorMessage && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Cargando parámetros...
        </div>
      ) : (
        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="space-y-6"
        >
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4 rounded-xl border border-border bg-card p-6">
              <h2 className="text-base font-semibold">Marca y Moneda</h2>

              <div className="space-y-1">
                <label className="text-sm font-medium">
                  Nombre del restaurante
                </label>
                <input
                  type="text"
                  required
                  disabled={!canUpdate}
                  value={formState.restaurant_name}
                  onChange={(event) =>
                    setFormState((prev) => ({
                      ...prev,
                      restaurant_name: event.target.value,
                    }))
                  }
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-60"
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">Lema / Tagline</label>
                <input
                  type="text"
                  disabled={!canUpdate}
                  value={formState.restaurant_tagline}
                  onChange={(event) =>
                    setFormState((prev) => ({
                      ...prev,
                      restaurant_tagline: event.target.value,
                    }))
                  }
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-60"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-sm font-medium">Moneda ISO</label>
                  <input
                    type="text"
                    disabled={!canUpdate}
                    value={formState.currency_code}
                    onChange={(event) =>
                      setFormState((prev) => ({
                        ...prev,
                        currency_code: event.target.value,
                      }))
                    }
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-60"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">Símbolo</label>
                  <input
                    type="text"
                    disabled={!canUpdate}
                    value={formState.currency_symbol}
                    onChange={(event) =>
                      setFormState((prev) => ({
                        ...prev,
                        currency_symbol: event.target.value,
                      }))
                    }
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-60"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">Impuesto (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    step="0.1"
                    disabled={!canUpdate}
                    value={formState.tax_rate}
                    onChange={(event) =>
                      setFormState((prev) => ({
                        ...prev,
                        tax_rate: event.target.value,
                      }))
                    }
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-60"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 rounded-xl border border-border bg-card p-6">
              <h2 className="text-base font-semibold">
                Checkout Dual y Canales de Contacto
              </h2>
              <p className="text-xs text-muted-foreground">
                Ambas opciones están habilitadas por defecto. Si desactivas una
                opción aquí, el backend bloqueará automáticamente cualquier
                pedido por ese canal.
              </p>

              <div className="space-y-3 rounded-lg border border-border p-4">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    disabled={!canUpdate}
                    checked={formState.checkout_whatsapp_enabled}
                    onChange={(event) =>
                      setFormState((prev) => ({
                        ...prev,
                        checkout_whatsapp_enabled: event.target.checked,
                      }))
                    }
                    className="mt-1 h-4 w-4"
                  />
                  <div>
                    <p className="text-sm font-medium">
                      Opción 1: Finalizar pedido por WhatsApp
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Registra el pedido en el sistema y redirige al WhatsApp de
                      la sede elegida con el detalle estructurado.
                    </p>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    disabled={!canUpdate}
                    checked={formState.checkout_gateway_enabled}
                    onChange={(event) =>
                      setFormState((prev) => ({
                        ...prev,
                        checkout_gateway_enabled: event.target.checked,
                      }))
                    }
                    className="mt-1 h-4 w-4"
                  />
                  <div>
                    <p className="text-sm font-medium">
                      Opción 2: Pago por Pasarela en Línea
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Habilita el flujo de pago digital en el carrito para las
                      sedes que también tengan la pasarela activa.
                    </p>
                  </div>
                </label>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">
                  WhatsApp principal (botón flotante)
                </label>
                <input
                  type="text"
                  disabled={!canUpdate}
                  value={formState.default_whatsapp_number}
                  onChange={(event) =>
                    setFormState((prev) => ({
                      ...prev,
                      default_whatsapp_number: event.target.value,
                    }))
                  }
                  placeholder="51900000101"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-60"
                />
              </div>

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  disabled={!canUpdate}
                  checked={formState.claims_book_enabled}
                  onChange={(event) =>
                    setFormState((prev) => ({
                      ...prev,
                      claims_book_enabled: event.target.checked,
                    }))
                  }
                />
                <span>Mostrar aviso de Libro de Reclamaciones en el portal</span>
              </label>
            </div>
          </div>

          {canUpdate && (
            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>
                <Save className="mr-1.5 h-4 w-4" />
                {saving ? "Guardando configuración..." : "Guardar cambios"}
              </Button>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
