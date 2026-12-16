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

  const activeBranch =
    branches.find((b) => b.slug === selectedBranchSlug) ?? branches[0] ?? null;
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
      <section className="public-hero-surface border-b border-border">
        <div className="mx-auto max-w-6xl space-y-2 px-4 py-12 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Atención en salón
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Reserva tu Mesa
          </h1>
          <p className="max-w-prose text-sm text-muted-foreground">
            Consulta disponibilidad real por sede, fecha y número de personas y
            asegura tu espacio sin esperas.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        {confirmedReservation ? (
          <div
            role="status"
            aria-live="polite"
            className="mx-auto max-w-2xl space-y-5 rounded-3xl border border-emerald-600/30 bg-emerald-600/5 p-6 shadow-sm"
          >
            <div className="flex items-start gap-3 text-emerald-800 dark:text-emerald-300">
              <CheckCircle2
                className="mt-0.5 h-6 w-6 shrink-0"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-xl font-bold">
                  Solicitud de reserva recibida
                </h2>
                <p className="font-mono text-xs font-semibold">
                  Código: {confirmedReservation.code}
                </p>
              </div>
            </div>

            <dl className="grid gap-3 rounded-2xl border border-border bg-card p-5 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">Sede</dt>
                <dd className="font-semibold text-foreground">
                  {confirmedReservation.branch?.name}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Mesa asignada</dt>
                <dd className="font-semibold text-foreground">
                  {confirmedReservation.dining_table
                    ? `${confirmedReservation.dining_table.name} (${confirmedReservation.dining_table.zone})`
                    : "Por asignar"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Fecha</dt>
                <dd className="font-semibold tabular-nums text-foreground">
                  {confirmedReservation.reservation_date}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Horario</dt>
                <dd className="font-semibold tabular-nums text-foreground">
                  {confirmedReservation.start_time} –{" "}
                  {confirmedReservation.end_time}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Comensales</dt>
                <dd className="font-semibold tabular-nums text-foreground">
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
                className="min-h-11 rounded-xl"
                onClick={() => setConfirmedReservation(null)}
              >
                Realizar otra reserva
              </Button>
              <Link
                href="/carta"
                className={`inline-flex min-h-11 items-center rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-92 ${FOCUS_RING_CLASS}`}
              >
                Ver la carta
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={(event) => void handleSubmit(event)}
              className="space-y-6 rounded-3xl border border-border bg-card p-6 shadow-xs lg:col-span-8"
            >
              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
                >
                  {errorMessage}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="res-branch"
                    className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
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
                    className={`min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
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
                    className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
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
                    className={`min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm tabular-nums ${FOCUS_RING_CLASS}`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="res-party-size"
                    className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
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
                      className={`min-h-11 w-full rounded-xl border border-input bg-background py-2 pr-3 pl-9 text-sm tabular-nums ${FOCUS_RING_CLASS}`}
                    />
                  </div>
                </div>
              </div>

              <fieldset className="space-y-2.5">
                <legend className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <Clock
                    className="h-3.5 w-3.5 text-primary"
                    aria-hidden="true"
                  />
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
                        className="h-16 animate-pulse rounded-xl bg-muted"
                      />
                    ))}
                  </div>
                ) : slotsError ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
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
                          className={`min-h-16 rounded-xl border px-3 py-2.5 text-center transition-all ${FOCUS_RING_CLASS} ${
                            !slot.is_available
                              ? "cursor-not-allowed border-border bg-muted/50 text-muted-foreground opacity-55"
                              : active
                                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                                : "border-border bg-background hover:border-primary/45 hover:bg-accent"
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
                    className={`min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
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
                    className={`min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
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
                    className={`min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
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
                    className={`w-full rounded-xl border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="min-h-12 w-full rounded-xl text-sm font-semibold"
                disabled={submitting || !selectedTime || isLoadingSlots}
              >
                <CalendarClock className="mr-2 h-4 w-4" aria-hidden="true" />
                {submitting ? "Confirmando reserva..." : "Solicitar reserva"}
              </Button>
            </form>

            <aside className="lg:col-span-4">
              <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
                <div className="public-espresso-band px-6 py-5">
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#F09A7E]">
                    Sede seleccionada
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-[#FAF7F2]">
                    {activeBranch?.name ?? "Cargando sede..."}
                  </h2>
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

                      <dl className="space-y-1.5 rounded-xl bg-muted/65 p-3.5 text-xs">
                        {Object.entries(activeBranch.opening_hours ?? {}).map(
                          ([day, hours]) => (
                            <div
                              key={day}
                              className="flex items-center justify-between gap-2"
                            >
                              <dt className="font-semibold text-foreground">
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
                      <div className="h-16 w-full animate-pulse rounded-xl bg-muted" />
                    </div>
                  )}

                  <div className="space-y-1.5 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
                    <p className="font-semibold text-foreground">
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
