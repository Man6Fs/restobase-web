"use client";

import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  Users,
} from "lucide-react";
import { usePublicSite } from "../context/PublicSiteProvider";
import { FOCUS_RING_CLASS } from "../utils/formatters";

export function BranchesPublicView() {
  const { config, loading } = usePublicSite();
  const branches = config?.branches ?? [];
  const restaurantName = String(
    config?.settings.restaurant_name ?? "RestoBase",
  );

  return (
    <div>
      <section className="public-hero-surface border-b border-border">
        <div className="mx-auto max-w-7xl space-y-2 px-4 py-12 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Ubicaciones y horarios
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Nuestras Sedes
          </h1>
          <p className="max-w-prose text-sm text-muted-foreground">
            Ubica tu sucursal más cercana, revisa sus horarios de atención y
            accede directamente a su carta o reservas.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {loading ? (
          <div aria-busy="true" className="grid gap-6 md:grid-cols-2">
            <div className="h-80 animate-pulse rounded-2xl bg-muted" />
            <div className="h-80 animate-pulse rounded-2xl bg-muted" />
          </div>
        ) : branches.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
            No hay sedes disponibles en este momento.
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
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-border border-t-4 border-t-primary bg-card p-6 shadow-xs transition-shadow hover:shadow-md"
                >
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <h2 className="text-2xl font-bold tracking-tight">
                        {branch.name}
                      </h2>
                      <p className="flex items-start gap-2 text-sm text-muted-foreground">
                        <MapPin
                          className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <span>
                          {branch.address}
                          {branch.city ? `, ${branch.city}` : ""}
                        </span>
                      </p>
                    </div>

                    <div className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-2">
                      <p className="flex items-center gap-1.5">
                        <Phone
                          className="h-3.5 w-3.5 text-primary"
                          aria-hidden="true"
                        />
                        <span className="tabular-nums">
                          {branch.phone ?? branch.whatsapp_number}
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Users
                          className="h-3.5 w-3.5 text-primary"
                          aria-hidden="true"
                        />
                        <span className="tabular-nums">
                          Aforo: {branch.seating_capacity} personas
                        </span>
                      </p>
                    </div>

                    <div className="rounded-xl bg-muted/65 p-4">
                      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <Clock
                          className="h-3.5 w-3.5 text-primary"
                          aria-hidden="true"
                        />
                        <span>Horarios de atención</span>
                      </p>
                      <dl className="space-y-1.5 text-xs">
                        {Object.entries(branch.opening_hours ?? {}).map(
                          ([label, hours]) => (
                            <div
                              key={label}
                              className="flex items-center justify-between gap-2"
                            >
                              <dt className="font-semibold text-foreground">
                                {label}
                              </dt>
                              <dd className="tabular-nums text-muted-foreground">
                                {hours}
                              </dd>
                            </div>
                          ),
                        )}
                      </dl>
                    </div>

                    <div className="flex flex-wrap gap-2 text-xs">
                      {branch.dine_in_enabled && (
                        <span className="rounded-full border border-border bg-secondary px-3 py-1 font-medium text-secondary-foreground">
                          Consumo en salón
                        </span>
                      )}
                      {branch.pickup_enabled && (
                        <span className="rounded-full border border-border bg-secondary px-3 py-1 font-medium text-secondary-foreground">
                          Recojo en tienda
                        </span>
                      )}
                      {branch.delivery_enabled && (
                        <span className="rounded-full border border-border bg-secondary px-3 py-1 font-medium text-secondary-foreground">
                          Delivery
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-2.5 border-t border-border pt-4">
                    <Link
                      href={`/carta?sede=${encodeURIComponent(branch.slug)}`}
                      className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-2xs hover:opacity-92 ${FOCUS_RING_CLASS}`}
                    >
                      <span>Ver Carta</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    {branch.dine_in_enabled && (
                      <Link
                        href="/reservas"
                        className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-semibold hover:bg-accent ${FOCUS_RING_CLASS}`}
                      >
                        <CalendarClock
                          className="h-3.5 w-3.5 text-primary"
                          aria-hidden="true"
                        />
                        <span>Reservar</span>
                      </Link>
                    )}
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-emerald-600/35 bg-emerald-600/10 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-600/15 dark:text-emerald-300 ${FOCUS_RING_CLASS}`}
                    >
                      <MessageCircle
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      <span>WhatsApp</span>
                    </a>
                    {branch.map_url && (
                      <a
                        href={branch.map_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex min-h-11 items-center rounded-xl px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground ${FOCUS_RING_CLASS}`}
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
    </div>
  );
}
