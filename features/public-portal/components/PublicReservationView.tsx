"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { CalendarClock, CheckCircle2, Clock, Users } from "lucide-react";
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

const emptySubscribe = (): (() => void) => () => {};
const getClientTodayIso = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");

  return `${y}-${m}-${d}`;
};
const getServerTodayIso = (): string => "";

export function PublicReservationView() {
  const { config } = usePublicSite();
  const todayIso = useSyncExternalStore(
    emptySubscribe,
    getClientTodayIso,
    getServerTodayIso,
  );

  const branches = (config?.branches ?? []).filter((b) => b.dine_in_enabled);
  const [selectedBranchSlug, setSelectedBranchSlug] = useState<string>("");
  const [manualDate, setManualDate] = useState<string | null>(null);
  const [partySize, setPartySize] = useState<number>(2);

  const [availability, setAvailability] =
    useState<ReservationAvailabilityData | null>(null);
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

  useEffect(() => {
    if (!activeBranch || !activeDate) {
      return;
    }

    const branchSlug = activeBranch.slug;
    let cancelled = false;

    async function loadSlots(): Promise<void> {
      try {
        const res = await fetchPublicReservationAvailability(
          branchSlug,
          activeDate,
          partySize,
        );
        if (!cancelled) {
          setAvailability(res.data);
        }
      } catch {
        if (!cancelled) {
          setAvailability(null);
        }
      }
    }

    void loadSlots();

    return () => {
      cancelled = true;
    };
  }, [activeBranch, activeDate, partySize]);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (!activeBranch || !activeDate || !selectedTime) {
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
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-12 sm:px-6">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold tracking-tight">
          Reserva tu Mesa
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Consulta disponibilidad en tiempo real y asegura tu lugar sin esperas.
        </p>
      </div>

      {confirmedReservation ? (
        <div className="space-y-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-6">
          <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-6 w-6" />
            <div>
              <h2 className="text-lg font-bold">Solicitud de reserva recibida</h2>
              <p className="font-mono text-xs">{confirmedReservation.code}</p>
            </div>
          </div>

          <div className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
            <p>
              <span className="font-semibold text-foreground">Sede:</span>{" "}
              {confirmedReservation.branch?.name}
            </p>
            <p>
              <span className="font-semibold text-foreground">Mesa:</span>{" "}
              {confirmedReservation.dining_table
                ? `${confirmedReservation.dining_table.name} (${confirmedReservation.dining_table.zone})`
                : "Por asignar"}
            </p>
            <p>
              <span className="font-semibold text-foreground">Fecha:</span>{" "}
              {confirmedReservation.reservation_date}
            </p>
            <p>
              <span className="font-semibold text-foreground">Horario:</span>{" "}
              {confirmedReservation.start_time} - {confirmedReservation.end_time}
            </p>
            <p>
              <span className="font-semibold text-foreground">Comensales:</span>{" "}
              {confirmedReservation.party_size} personas
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => setConfirmedReservation(null)}
          >
            Realizar otra reserva
          </Button>
        </div>
      ) : (
        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="space-y-6 rounded-2xl border border-border bg-card p-6 shadow-xs"
        >
          {errorMessage && (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {errorMessage}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase text-muted-foreground">
                Sede
              </label>
              <select
                required
                value={activeBranch?.slug ?? ""}
                onChange={(event) => {
                  setSelectedBranchSlug(event.target.value);
                  setSelectedTime("");
                }}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.slug}>
                    {branch.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase text-muted-foreground">
                Fecha
              </label>
              <input
                type="date"
                required
                min={todayIso || undefined}
                value={activeDate}
                onChange={(event) => {
                  setManualDate(event.target.value);
                  setSelectedTime("");
                }}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase text-muted-foreground">
                Personas
              </label>
              <div className="relative">
                <Users className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={partySize}
                  onChange={(event) => {
                    setPartySize(Math.max(1, Number(event.target.value) || 1));
                    setSelectedTime("");
                  }}
                  className="w-full rounded-md border border-input bg-background py-2 pr-3 pl-9 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              <span>Horarios disponibles (turnos de 90 min)</span>
            </p>

            {!availability ? (
              <p className="text-xs text-muted-foreground">
                Consultando disponibilidad...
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
                      onClick={() => setSelectedTime(slot.start_time)}
                      className={`rounded-lg border px-3 py-2.5 text-center text-xs transition-colors ${
                        !slot.is_available
                          ? "cursor-not-allowed border-border bg-muted/40 text-muted-foreground line-through opacity-50"
                          : active
                            ? "border-primary bg-primary text-primary-foreground font-semibold"
                            : "border-border bg-background hover:bg-accent"
                      }`}
                    >
                      <p className="text-sm font-bold">{slot.start_time}</p>
                      <p className="text-[10px] opacity-80">
                        {slot.is_available
                          ? `${slot.available_tables_count} mesa(s)`
                          : "Completo"}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
            <input
              type="text"
              required
              minLength={2}
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              placeholder="Tu nombre completo *"
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
            <input
              type="tel"
              required
              minLength={6}
              value={customerPhone}
              onChange={(event) => setCustomerPhone(event.target.value)}
              placeholder="Teléfono / WhatsApp *"
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
            <input
              type="email"
              value={customerEmail}
              onChange={(event) => setCustomerEmail(event.target.value)}
              placeholder="Correo electrónico (opcional)"
              className="rounded-md border border-input bg-background px-3 py-2 text-sm sm:col-span-2"
            />
            <textarea
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="¿Alguna preferencia o celebración especial? (opcional)"
              className="rounded-md border border-input bg-background px-3 py-2 text-sm sm:col-span-2"
            />
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={submitting || !selectedTime}
          >
            <CalendarClock className="mr-1.5 h-4 w-4" />
            {submitting ? "Confirmando reserva..." : "Solicitar reserva"}
          </Button>
        </form>
      )}
    </div>
  );
}
