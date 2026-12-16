"use client";

import { useEffect, useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { useCart } from "../context/CartProvider";
import { usePublicSite } from "../context/PublicSiteProvider";
import { FOCUS_RING_CLASS } from "../utils/formatters";

function buildDirectWhatsappLink(
  phone: string,
  restaurantName: string,
  branchName?: string,
): string {
  const digits = phone.replace(/\D+/g, "");
  const message = branchName
    ? `Hola ${restaurantName}, tengo una consulta sobre ${branchName}.`
    : `Hola ${restaurantName}, deseo realizar una consulta.`;

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function FloatingWhatsappButton() {
  const { config } = usePublicSite();
  const { drawerOpen, totalItems } = useCart();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (drawerOpen) {
    return null;
  }

  const branches = config?.branches ?? [];
  const restaurantName = String(
    config?.settings.restaurant_name ?? "RestoBase",
  );
  const defaultWhatsapp = String(
    config?.settings.default_whatsapp_number ??
      branches[0]?.whatsapp_number ??
      "",
  );

  if (!defaultWhatsapp && branches.length === 0) {
    return null;
  }

  // Eleva el FAB en móvil cuando está visible la barra fija de carrito.
  const positionClass =
    totalItems > 0 ? "right-4 bottom-24 sm:right-5 sm:bottom-5" : "right-4 bottom-5 sm:right-5";

  if (branches.length <= 1) {
    const targetNumber = branches[0]?.whatsapp_number ?? defaultWhatsapp;

    return (
      <a
        href={buildDirectWhatsappLink(
          targetNumber,
          restaurantName,
          branches[0]?.name,
        )}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Escribir por WhatsApp al restaurante"
        className={`fixed ${positionClass} z-40 inline-flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-105 hover:bg-emerald-700 ${FOCUS_RING_CLASS}`}
      >
        <MessageCircle className="h-5 w-5" aria-hidden="true" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    );
  }

  return (
    <div
      className={`fixed ${positionClass} z-40 flex flex-col items-end gap-2`}
    >
      {open && (
        <div
          id="whatsapp-branch-menu"
          role="region"
          aria-label="Canales de WhatsApp por sede"
          className="w-76 rounded-2xl border border-border bg-card p-3.5 shadow-xl"
        >
          <div className="mb-2.5 flex items-center justify-between border-b border-border pb-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-foreground">
              Elige una sede
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar selector de sedes de WhatsApp"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground ${FOCUS_RING_CLASS}`}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-2">
            {branches.map((branch) => (
              <a
                key={branch.id}
                href={buildDirectWhatsappLink(
                  branch.whatsapp_number,
                  restaurantName,
                  branch.name,
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className={`flex min-h-12 items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5 text-xs transition-colors hover:border-emerald-600/40 hover:bg-emerald-500/10 ${FOCUS_RING_CLASS}`}
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">
                    {branch.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {branch.address}
                  </p>
                </div>
                <MessageCircle
                  className="h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
              </a>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="whatsapp-branch-menu"
        aria-label="Abrir canales de WhatsApp por sede"
        className={`inline-flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-105 hover:bg-emerald-700 ${FOCUS_RING_CLASS}`}
      >
        <MessageCircle className="h-5 w-5" aria-hidden="true" />
        <span className="hidden sm:inline">WhatsApp</span>
      </button>
    </div>
  );
}
