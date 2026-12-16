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
import { getBranchCoverImage } from "../utils/media";
import { EditorialHeading } from "./EditorialHeading";

export function BranchesPublicView() {
  const { config, loading } = usePublicSite();
  const branches = config?.branches ?? [];
  const restaurantName = String(
    config?.settings.restaurant_name ?? "RestoBase",
  );

  return (
    <div>
      <section className="public-hero-surface border-b border-border py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <EditorialHeading
            as="h1"
            lead="Nuestras"
            accent="Sedes"
            subtitle="Ubica tu sucursal más cercana, revisa sus horarios de atención y accede directamente a su carta o reservas."
          />
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {loading ? (
          <div aria-busy="true" className="grid gap-7 md:grid-cols-2">
            <div className="h-[28rem] animate-pulse rounded-xl bg-muted" />
            <div className="h-[28rem] animate-pulse rounded-xl bg-muted" />
          </div>
        ) : branches.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
            No hay sedes disponibles en este momento.
          </div>
        ) : (
          <div className="grid gap-7 md:grid-cols-2">
            {branches.map((branch, idx) => {
              const digits = branch.whatsapp_number.replace(/\D+/g, "");
              const waUrl = `https://wa.me/${digits}?text=${encodeURIComponent(
                `Hola ${restaurantName}, deseo información sobre ${branch.name}.`,
              )}`;

              return (
                <article
                  key={branch.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-lg transition-all hover:border-primary/45"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getBranchCoverImage(idx)}
                      alt={`Salón de ${branch.name}`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/25"
                    />
                    <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1 text-xs font-bold uppercase tracking-[0.12em] text-primary-foreground shadow-md">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{branch.city || "Perú"}</span>
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <h2 className="font-display text-2xl font-bold uppercase tracking-[0.05em] text-primary">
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

                      <div className="rounded-lg border border-border bg-muted p-4">
                        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Horarios de atención</span>
                        </p>
                        <dl className="space-y-1.5 text-xs">
                          {Object.entries(branch.opening_hours ?? {}).map(
                            ([label, hours]) => (
                              <div
                                key={label}
                                className="flex items-center justify-between gap-2"
                              >
                                <dt className="font-semibold text-[#F7F3EC]">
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
                        className={`inline-flex min-h-11 items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-primary-foreground shadow-sm hover:brightness-110 ${FOCUS_RING_CLASS}`}
                      >
                        <span>Ver Carta</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      {branch.dine_in_enabled && (
                        <Link
                          href="/reservas"
                          className={`inline-flex min-h-11 items-center gap-1.5 rounded-md border border-primary/70 px-3.5 py-2 text-xs font-bold uppercase tracking-[0.12em] text-primary hover:bg-primary hover:text-primary-foreground ${FOCUS_RING_CLASS}`}
                        >
                          <CalendarClock
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>Reservar</span>
                        </Link>
                      )}
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex min-h-11 items-center gap-1.5 rounded-md border border-emerald-500/45 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 ${FOCUS_RING_CLASS}`}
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
                          className={`inline-flex min-h-11 items-center rounded-md px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground ${FOCUS_RING_CLASS}`}
                        >
                          Abrir mapa
                        </a>
                      )}
                    </div>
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
