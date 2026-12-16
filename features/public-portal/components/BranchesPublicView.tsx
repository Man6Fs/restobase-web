"use client";

import Link from "next/link";
import { ArrowRight, Clock, MapPin, MessageCircle, Phone, Users } from "lucide-react";
import { usePublicSite } from "../context/PublicSiteProvider";

export function BranchesPublicView() {
  const { config, loading } = usePublicSite();
  const branches = config?.branches ?? [];
  const restaurantName = String(
    config?.settings.restaurant_name ?? "RestoBase",
  );

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">
          Nuestras Sedes
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Ubica tu sucursal más cercana, revisa sus horarios y accede directo a
          su carta.
        </p>
      </div>

      {loading ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          Cargando sedes...
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {branches.map((branch) => {
            const digits = branch.whatsapp_number.replace(/\D+/g, "");
            const waUrl = `https://wa.me/${digits}?text=${encodeURIComponent(
              `Hola ${restaurantName}, deseo información sobre ${branch.name}.`,
            )}`;

            return (
              <article
                key={branch.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-xs"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-xl font-bold">{branch.name}</h2>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                        <MapPin className="h-4 w-4 shrink-0 text-primary" />
                        <span>
                          {branch.address}
                          {branch.city ? `, ${branch.city}` : ""}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-2">
                    <p className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5" />
                      <span>{branch.phone ?? branch.whatsapp_number}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5" />
                      <span>Aforo: {branch.seating_capacity} personas</span>
                    </p>
                  </div>

                  <div className="rounded-xl bg-muted/50 p-4">
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Horarios de atención</span>
                    </p>
                    <div className="space-y-1 text-sm">
                      {Object.entries(branch.opening_hours ?? {}).map(
                        ([label, hours]) => (
                          <div
                            key={label}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="font-medium">{label}</span>
                            <span className="text-muted-foreground">
                              {hours}
                            </span>
                          </div>
                        ),
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-xs">
                    {branch.dine_in_enabled && (
                      <span className="rounded-full bg-secondary px-2.5 py-0.5 text-secondary-foreground">
                        Consumo en salón
                      </span>
                    )}
                    {branch.pickup_enabled && (
                      <span className="rounded-full bg-secondary px-2.5 py-0.5 text-secondary-foreground">
                        Recojo en tienda
                      </span>
                    )}
                    {branch.delivery_enabled && (
                      <span className="rounded-full bg-secondary px-2.5 py-0.5 text-secondary-foreground">
                        Delivery
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-2 border-t border-border pt-4">
                  <Link
                    href={`/carta?sede=${encodeURIComponent(branch.slug)}`}
                    className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
                  >
                    <span>Ver Carta</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>WhatsApp</span>
                  </a>
                  {branch.map_url && (
                    <a
                      href={branch.map_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center rounded-md border border-border px-3.5 py-2 text-xs font-medium hover:bg-accent"
                    >
                      Abrir mapa
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
