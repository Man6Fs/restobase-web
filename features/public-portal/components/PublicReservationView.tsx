"use client";

import Link from "next/link";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  createPublicReservation,
  fetchPublicReservationAvailability,
} from "@/features/operations/services/operationsService";
import type {
  ReservationAvailabilityData,
  ReservationItem,
} from "@/features/operations/types";
import { BffError } from "@/lib/bff/client";
import { usePublicSite } from "../context/PublicSiteProvider";
import { FOCUS_RING_CLASS } from "../utils/formatters";
import { getBranchCoverImage } from "../utils/media";
import { EditorialHeading } from "./EditorialHeading";

const emptySubscribe = (): (() => void) => () => {};
const getClientTodayIso = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");

  return `${y}-${m}-${d}`;
};
const getServerTodayIso = (): string => "";

interface SlotsResponseState {
  requestKey: string;
  data: ReservationAvailabilityData | null;
  error: string | null;
}

export function PublicReservationView() {
  const { config, loading: configLoading } = usePublicSite();
  const todayIso = useSyncExternalStore(
    emptySubscribe,
    getClientTodayIso,
    getServerTodayIso,
  );

  const branches = (config?.branches ?? []).filter((b) => b.dine_in_enabled);
  const [selectedBranchSlug, setSelectedBranchSlug] = useState<string>("");
  const [manualDate, setManualDate] = useState<string | null>(null);
  const [partySize, setPartySize] = useState<number>(2);

  const [slotsState, setSlotsState] = useState<SlotsResponseState>({
    requestKey: "",
    data: null,
    error: null,
  });
  const [selectedTime, setSelectedTime] = useState<string>("");

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmedReservation, setConfirmedReservation] =
    useState<ReservationItem | null>(null);

  const foundIndex = branches.findIndex((b) => b.slug === selectedBranchSlug);
  const activeBranchIndex = foundIndex >= 0 ? foundIndex : 0;
  const activeBranch = branches[activeBranchIndex] ?? null;
  const activeDate = manualDate ?? todayIso;
  const currentRequestKey =
    activeBranch && activeDate
      ? `${activeBranch.slug}|${activeDate}|${partySize}`
      : "";

  useEffect(() => {
    if (!activeBranch || !activeDate || !currentRequestKey) {
      return;
    }

    const branchSlug = activeBranch.slug;
    const keySnapshot = currentRequestKey;
    let cancelled = false;

    async function loadSlots(): Promise<void> {
      try {
        const res = await fetchPublicReservationAvailability(
          branchSlug,
          activeDate,
          partySize,
        );
        if (!cancelled) {
          setSlotsState({
            requestKey: keySnapshot,
            data: res.data,
            error: null,
          });
        }
      } catch (error) {
        if (!cancelled) {
          setSlotsState({
            requestKey: keySnapshot,
            data: null,
            error:
              error instanceof BffError
                ? error.message
                : "No se pudo consultar la disponibilidad para esa fecha.",
          });
        }
      }
    }

    void loadSlots();

    return () => {
      cancelled = true;
    };
  }, [activeBranch, activeDate, partySize, currentRequestKey]);

  const isLoadingSlots =
    Boolean(currentRequestKey) && slotsState.requestKey !== currentRequestKey;
  const availability = isLoadingSlots ? null : slotsState.data;
  const slotsError = isLoadingSlots ? null : slotsState.error;

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (!activeBranch || !activeDate || !selectedTime || isLoadingSlots) {
      setErrorMessage("Debes elegir un horario disponible.");

      return;
    }

    setErrorMessage(null);
    setSubmitting(true);

    try {
      const res = await createPublicReservation({
        branch_id: activeBranch.id,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        customer_email: customerEmail.trim() || null,
        party_size: partySize,
        reservation_date: activeDate,
        start_time: selectedTime,
        notes: notes.trim() || null,
      });

      setConfirmedReservation(res.data);
      setSelectedTime("");
      setNotes("");
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No fue posible registrar tu reserva.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <section className="public-hero-surface border-b border-border py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <EditorialHeading
            as="h1"
            lead="Reserva tu"
            accent="Mesa"
            subtitle="Consulta disponibilidad real por sede, fecha y número de comensales y asegura tu espacio sin esperas."
          />
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        {confirmedReservation ? (
          <div
            role="status"
            aria-live="polite"
            className="mx-auto max-w-2xl space-y-5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-6 shadow-md"
          >
            <div className="flex items-start gap-3 text-emerald-300">
              <CheckCircle2
                className="mt-0.5 h-6 w-6 shrink-0"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-display text-xl font-bold uppercase tracking-wide text-[#F7F3EC]">
                  Solicitud de reserva recibida
                </h2>
                <p className="font-mono text-xs font-semibold text-primary">
                  Código: {confirmedReservation.code}
                </p>
              </div>
            </div>

            <dl className="grid gap-3 rounded-lg border border-border bg-card p-5 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">Sede</dt>
                <dd className="font-semibold text-[#F7F3EC]">
                  {confirmedReservation.branch?.name}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Mesa asignada</dt>
                <dd className="font-semibold text-[#F7F3EC]">
                  {confirmedReservation.dining_table
                    ? `${confirmedReservation.dining_table.name} (${confirmedReservation.dining_table.zone})`
                    : "Por asignar"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Fecha</dt>
                <dd className="font-semibold tabular-nums text-[#F7F3EC]">
                  {confirmedReservation.reservation_date}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Horario</dt>
                <dd className="font-semibold tabular-nums text-[#F7F3EC]">
                  {confirmedReservation.start_time} –{" "}
                  {confirmedReservation.end_time}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Comensales</dt>
                <dd className="font-semibold tabular-nums text-[#F7F3EC]">
                  {confirmedReservation.party_size}{" "}
                  {confirmedReservation.party_size === 1
                    ? "persona"
                    : "personas"}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                variant="outline"
                className="min-h-11 rounded-md border-primary/70 text-xs font-bold uppercase tracking-[0.12em] text-primary hover:bg-primary hover:text-primary-foreground"
                onClick={() => setConfirmedReservation(null)}
              >
                Realizar otra reserva
              </Button>
              <Link
                href="/carta"
                className={`inline-flex min-h-11 items-center rounded-md bg-primary px-5 py-2 text-xs font-bold uppercase tracking-[0.14em] text-primary-foreground hover:brightness-110 ${FOCUS_RING_CLASS}`}
              >
                Ver la carta
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={(event) => void handleSubmit(event)}
              className="space-y-6 rounded-xl border border-border bg-card p-6 shadow-md lg:col-span-8"
            >
              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/40 bg-destructive/15 px-4 py-3 text-sm font-medium text-[#FCA5A5]"
                >
                  {errorMessage}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="res-branch"
                    className="text-xs font-semibold uppercase tracking-wider text-primary"
                  >
                    Sede *
                  </label>
                  <select
                    id="res-branch"
                    required
                    value={activeBranch?.slug ?? ""}
                    onChange={(event) => {
                      setSelectedBranchSlug(event.target.value);
                      setSelectedTime("");
                    }}
                    className={`min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ${FOCUS_RING_CLASS}`}
                  >
                    {branches.map((branch) => (
                      <option key={branch.id} value={branch.slug}>
                        {branch.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="res-date"
                    className="text-xs font-semibold uppercase tracking-wider text-primary"
                  >
                    Fecha *
                  </label>
                  <input
                    id="res-date"
                    type="date"
                    required
                    min={todayIso || undefined}
                    value={activeDate}
                    onChange={(event) => {
                      setManualDate(event.target.value);
                      setSelectedTime("");
                    }}
                    className={`min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm tabular-nums text-foreground ${FOCUS_RING_CLASS}`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="res-party-size"
                    className="text-xs font-semibold uppercase tracking-wider text-primary"
                  >
                    Personas *
                  </label>
                  <div className="relative">
                    <Users
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <input
                      id="res-party-size"
                      type="number"
                      min={1}
                      max={20}
                      required
                      value={partySize}
                      onChange={(event) => {
                        setPartySize(
                          Math.max(1, Number(event.target.value) || 1),
                        );
                        setSelectedTime("");
                      }}
                      className={`min-h-11 w-full rounded-md border border-input bg-background py-2 pr-3 pl-9 text-sm tabular-nums text-foreground ${FOCUS_RING_CLASS}`}
                    />
                  </div>
                </div>
              </div>

              <fieldset className="space-y-3">
                <legend className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Horarios disponibles (turnos de 90 min)</span>
                </legend>

                {isLoadingSlots || configLoading ? (
                  <div
                    aria-busy="true"
                    className="grid grid-cols-2 gap-2.5 sm:grid-cols-3"
                  >
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="h-16 animate-pulse rounded-lg bg-muted"
                      />
                    ))}
                  </div>
                ) : slotsError ? (
                  <div
                    role="alert"
                    className="rounded-lg border border-destructive/40 bg-destructive/15 px-3.5 py-2.5 text-xs text-[#FCA5A5]"
                  >
                    {slotsError}
                  </div>
                ) : !availability ? (
                  <p className="text-xs text-muted-foreground">
                    Selecciona una sede y fecha para ver horarios.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {availability.slots.map((slot) => {
                      const active = selectedTime === slot.start_time;

                      return (
                        <button
                          key={slot.start_time}
                          type="button"
                          disabled={!slot.is_available}
                          aria-pressed={active}
                          onClick={() => setSelectedTime(slot.start_time)}
                          className={`min-h-16 rounded-lg border px-3 py-2.5 text-center transition-all ${FOCUS_RING_CLASS} ${
                            !slot.is_available
                              ? "cursor-not-allowed border-border bg-muted/50 text-muted-foreground opacity-45"
                              : active
                                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                                : "border-border bg-background text-[#F7F3EC] hover:border-primary/60 hover:bg-accent"
                          }`}
                        >
                          <p className="text-sm font-bold tabular-nums">
                            {slot.start_time}
                          </p>
                          <p className="mt-0.5 text-xs opacity-85">
                            {slot.is_available
                              ? `${slot.available_tables_count} ${
                                  slot.available_tables_count === 1
                                    ? "mesa"
                                    : "mesas"
                                }`
                              : "Completo"}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </fieldset>

              <div className="grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
                <div className="space-y-1">
                  <label
                    htmlFor="res-customer-name"
                    className="text-xs font-semibold text-foreground"
                  >
                    Nombre completo *
                  </label>
                  <input
                    id="res-customer-name"
                    type="text"
                    required
                    minLength={2}
                    autoComplete="name"
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    placeholder="Ej. Lucía Torres"
                    className={`min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="res-customer-phone"
                    className="text-xs font-semibold text-foreground"
                  >
                    Teléfono / WhatsApp *
                  </label>
                  <input
                    id="res-customer-phone"
                    type="tel"
                    required
                    minLength={6}
                    autoComplete="tel"
                    value={customerPhone}
                    onChange={(event) => setCustomerPhone(event.target.value)}
                    placeholder="Ej. 987 654 321"
                    className={`min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label
                    htmlFor="res-customer-email"
                    className="text-xs font-semibold text-foreground"
                  >
                    Correo electrónico (opcional)
                  </label>
                  <input
                    id="res-customer-email"
                    type="email"
                    autoComplete="email"
                    value={customerEmail}
                    onChange={(event) => setCustomerEmail(event.target.value)}
                    placeholder="nombre@correo.com"
                    className={`min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label
                    htmlFor="res-notes"
                    className="text-xs font-semibold text-foreground"
                  >
                    Preferencias o celebración especial (opcional)
                  </label>
                  <textarea
                    id="res-notes"
                    rows={2}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Ej. Silla para bebé, cumpleaños, mesa en terraza..."
                    className={`w-full rounded-md border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="min-h-12 w-full rounded-md text-xs font-bold uppercase tracking-[0.16em]"
                disabled={submitting || !selectedTime || isLoadingSlots}
              >
                <CalendarClock className="mr-2 h-4 w-4" aria-hidden="true" />
                {submitting ? "Confirmando reserva..." : "Solicitar reserva"}
              </Button>
            </form>

            <aside className="lg:col-span-4">
              <div className="overflow-hidden rounded-xl border border-border bg-card shadow-md">
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getBranchCoverImage(activeBranchIndex)}
                    alt={activeBranch ? `Salón de ${activeBranch.name}` : ""}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
                  />
                  <div className="absolute right-4 bottom-3 left-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                      Sede seleccionada
                    </p>
                    <h2 className="font-display mt-0.5 text-lg font-bold uppercase tracking-wide text-[#F7F3EC]">
                      {activeBranch?.name ?? "Cargando sede..."}
                    </h2>
                  </div>
                </div>

                <div className="space-y-4 p-6">
                  {activeBranch ? (
                    <>
                      <div className="space-y-2">
                        <p className="flex items-start gap-2 text-sm text-muted-foreground">
                          <MapPin
                            className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span>
                            {activeBranch.address}
                            {activeBranch.city ? `, ${activeBranch.city}` : ""}
                          </span>
                        </p>
                        <p className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Phone
                            className="h-3.5 w-3.5 text-primary"
                            aria-hidden="true"
                          />
                          <span className="tabular-nums">
                            {activeBranch.phone ?? activeBranch.whatsapp_number}
                          </span>
                        </p>
                      </div>

                      <dl className="space-y-1.5 rounded-lg border border-border bg-muted p-3.5 text-xs">
                        {Object.entries(activeBranch.opening_hours ?? {}).map(
                          ([day, hours]) => (
                            <div
                              key={day}
                              className="flex items-center justify-between gap-2"
                            >
                              <dt className="font-semibold text-[#F7F3EC]">
                                {day}
                              </dt>
                              <dd className="tabular-nums text-muted-foreground">
                                {hours}
                              </dd>
                            </div>
                          ),
                        )}
                      </dl>
                    </>
                  ) : (
                    <div aria-busy="true" className="space-y-2.5">
                      <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
                      <div className="h-16 w-full animate-pulse rounded-lg bg-muted" />
                    </div>
                  )}

                  <div className="space-y-1.5 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
                    <p className="font-semibold text-[#F7F3EC]">
                      Política de reserva
                    </p>
                    <p>
                      Cada turno considera una estancia estándar de 90 minutos y
                      una tolerancia de llegada de 15 minutos.
                    </p>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
