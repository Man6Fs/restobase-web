"use client";

import { useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { usePublicSite } from "../context/PublicSiteProvider";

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
  const [open, setOpen] = useState(false);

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
        aria-label="Escribir por WhatsApp"
        className="fixed right-5 bottom-5 z-40 flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-105 hover:bg-emerald-700"
      >
        <MessageCircle className="h-5 w-5" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    );
  }

  return (
    <div className="fixed right-5 bottom-5 z-40 flex flex-col items-end gap-2">
      {open && (
        <div className="w-72 rounded-xl border border-border bg-card p-3 shadow-xl">
          <div className="mb-2 flex items-center justify-between border-b border-border pb-2">
            <p className="text-xs font-semibold uppercase">
              Elige una sede para escribir
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded p-0.5 text-muted-foreground hover:bg-accent"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-1.5">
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
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs transition-colors hover:bg-emerald-500/10"
              >
                <div>
                  <p className="font-semibold text-foreground">{branch.name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {branch.address}
                  </p>
                </div>
                <MessageCircle className="h-4 w-4 shrink-0 text-emerald-600" />
              </a>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Abrir canales de WhatsApp"
        className="flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-105 hover:bg-emerald-700"
      >
        <MessageCircle className="h-5 w-5" />
        <span className="hidden sm:inline">WhatsApp</span>
      </button>
    </div>
  );
}
