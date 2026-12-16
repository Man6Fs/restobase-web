"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { CalendarClock, Plus, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BranchItem } from "@/features/catalog/types";
import { fetchPublicBranches } from "@/features/public-portal/services/publicPortalService";
import { useAuth } from "@/features/security/components/AuthProvider";
import { BffError } from "@/lib/bff/client";
import {
  createInternalReservation,
  fetchReservations,
  updateReservationStatus,
} from "../services/operationsService";
import type { ReservationItem, ReservationStatus } from "../types";
import { RESERVATION_STATUS_LABELS } from "../utils/labels";

const emptySubscribe = (): (() => void) => () => {};
const getClientTodayIso = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");

  return `${y}-${m}-${d}`;
};
const getServerTodayIso = (): string => "";

const RESERVATION_BADGES: Record<ReservationStatus, string> = {
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  confirmed: "bg-blue-500/15 text-blue-700 dark:text-blue-400",
  seated: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  completed: "bg-muted text-muted-foreground",
  cancelled: "bg-destructive/15 text-destructive",
  no_show: "bg-rose-500/15 text-rose-700 dark:text-rose-400",
};

export function ReservationsManager() {
  const { can } = useAuth();
  const todayIso = useSyncExternalStore(
    emptySubscribe,
    getClientTodayIso,
    getServerTodayIso,
  );

  const [branches, setBranches] = useState<BranchItem[]>([]);
  const [branchFilter, setBranchFilter] = useState<string>("");
  const [manualDateFilter, setManualDateFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [reservations, setReservations] = useState<ReservationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [formBranchId, setFormBranchId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [partySize, setPartySize] = useState("2");
  const [reservationDate, setReservationDate] = useState("");
  const [startTime, setStartTime] = useState("20:00");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const canView = can("reservations.view");
  const canCreate = can("reservations.create");
  const canUpdate = can("reservations.update");
  const canCancel = can("reservations.cancel");

  const activeDateFilter =
    manualDateFilter !== null ? manualDateFilter : todayIso;

  useEffect(() => {
    let cancelled = false;

    async function loadBranches(): Promise<void> {
      try {
        const res = await fetchPublicBranches();
        if (!cancelled) {
          setBranches(res.data);
        }
      } catch {
        // Ignora error transitorio.
      }
    }

    void loadBranches();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!canView) {
      return;
    }

    let cancelled = false;

    async function loadReservations(): Promise<void> {
      try {
        const res = await fetchReservations({
          branch_id: branchFilter ? Number(branchFilter) : undefined,
          date: activeDateFilter || undefined,
          status: statusFilter || undefined,
        });
        if (cancelled) {
          return;
        }
        setReservations(res.data);
        setErrorMessage(null);
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof BffError
              ? error.message
              : "No se pudo cargar la agenda de reservas.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadReservations();

    return () => {
      cancelled = true;
    };
  }, [canView, branchFilter, activeDateFilter, statusFilter, reloadTick]);

  function openNewReservationModal(): void {
    setFormBranchId(branchFilter || (branches[0] ? String(branches[0].id) : ""));
    setCustomerName("");
    setCustomerPhone("");
    setCustomerEmail("");
    setPartySize("2");
    setReservationDate(activeDateFilter || todayIso);
    setStartTime("20:00");
    setNotes("");
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSaveReservation(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    setFormError(null);
    setSaving(true);

    try {
      await createInternalReservation({
        branch_id: Number(formBranchId),
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        customer_email: customerEmail.trim() || null,
        party_size: Number(partySize) || 2,
        reservation_date: reservationDate,
        start_time: startTime,
        notes: notes.trim() || null,
      });

      setModalOpen(false);
      setManualDateFilter(reservationDate);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setFormError(
        error instanceof BffError
          ? error.message
          : "No fue posible registrar la reserva.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(
    reservationId: number,
    nextStatus: ReservationStatus,
  ): Promise<void> {
    setErrorMessage(null);
    try {
      await updateReservationStatus(reservationId, nextStatus);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No se pudo actualizar el estado de la reserva.",
      );
    }
  }

  if (!canView) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        No tienes permisos para ver reservas.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reservas</h1>
          <p className="text-sm text-muted-foreground">
            Agenda por sede y fecha con validación sin cruces de mesas ni aforo.
          </p>
        </div>

        {canCreate && (
          <Button onClick={openNewReservationModal}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nueva reserva
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
        <select
          value={branchFilter}
          onChange={(event) => {
            setLoading(true);
            setBranchFilter(event.target.value);
          }}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="">Todas las sedes</option>
          {branches.map((branch) => (
            <option key={branch.id} value={String(branch.id)}>
              {branch.name}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={activeDateFilter}
          onChange={(event) => {
            setLoading(true);
            setManualDateFilter(event.target.value);
          }}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        />

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setLoading(true);
            setManualDateFilter("");
          }}
        >
          Ver todas las fechas
        </Button>

        <select
          value={statusFilter}
          onChange={(event) => {
            setLoading(true);
            setStatusFilter(event.target.value);
          }}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="">Todos los estados</option>
          {Object.entries(RESERVATION_STATUS_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {errorMessage && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Código / Horario</th>
              <th className="px-4 py-3 font-medium">Cliente</th>
              <th className="px-4 py-3 font-medium">Sede / Mesa</th>
              <th className="px-4 py-3 font-medium">Comensales</th>
              <th className="px-4 py-3 font-medium">Estado</th>
              {(canUpdate || canCancel) && (
                <th className="px-4 py-3 text-right font-medium">Acciones</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  Cargando agenda...
                </td>
              </tr>
            ) : reservations.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  No hay reservas registradas para los criterios elegidos.
                </td>
              </tr>
            ) : (
              reservations.map((res) => (
                <tr key={res.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs font-bold">{res.code}</p>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <CalendarClock className="h-3.5 w-3.5" />
                      <span>
                        {res.reservation_date} · {res.start_time} -{" "}
                        {res.end_time}
                      </span>
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{res.customer_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {res.customer_phone}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{res.branch?.name ?? "—"}</p>
                    <p className="text-xs text-muted-foreground">
                      {res.dining_table
                        ? `${res.dining_table.name} (${res.dining_table.zone})`
                        : "Sin mesa"}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold">
                      <Users className="h-3.5 w-3.5" />
                      {res.party_size}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        RESERVATION_BADGES[res.status]
                      }`}
                    >
                      {RESERVATION_STATUS_LABELS[res.status]}
                    </span>
                  </td>
                  {(canUpdate || canCancel) && (
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1">
                        {canUpdate && res.status === "pending" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              void handleStatusChange(res.id, "confirmed")
                            }
                          >
                            Confirmar
                          </Button>
                        )}
                        {canUpdate &&
                          ["pending", "confirmed"].includes(res.status) && (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() =>
                                void handleStatusChange(res.id, "seated")
                              }
                            >
                              Sentar
                            </Button>
                          )}
                        {canUpdate && res.status === "seated" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              void handleStatusChange(res.id, "completed")
                            }
                          >
                            Completar
                          </Button>
                        )}
                        {canCancel &&
                          ["pending", "confirmed"].includes(res.status) && (
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              onClick={() =>
                                void handleStatusChange(res.id, "cancelled")
                              }
                            >
                              Cancelar
                            </Button>
                          )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Nueva reserva</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {formError}
              </div>
            )}

            <form
              onSubmit={(event) => void handleSaveReservation(event)}
              className="space-y-3.5"
            >
              <div className="space-y-1">
                <label className="text-sm font-medium">Sede</label>
                <select
                  required
                  value={formBranchId}
                  onChange={(event) => setFormBranchId(event.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {branches.map((branch) => (
                    <option key={branch.id} value={String(branch.id)}>
                      {branch.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium">Fecha</label>
                  <input
                    type="date"
                    required
                    min={todayIso || undefined}
                    value={reservationDate}
                    onChange={(event) => setReservationDate(event.target.value)}
                    className="w-full rounded-md border border-input bg-background px-2.5 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium">Hora</label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(event) => setStartTime(event.target.value)}
                    className="w-full rounded-md border border-input bg-background px-2.5 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium">Personas</label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    required
                    value={partySize}
                    onChange={(event) => setPartySize(event.target.value)}
                    className="w-full rounded-md border border-input bg-background px-2.5 py-2 text-xs"
                  />
                </div>
              </div>

              <input
                type="text"
                required
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                placeholder="Nombre del cliente *"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(event) => setCustomerPhone(event.target.value)}
                placeholder="Teléfono / WhatsApp *"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
              <input
                type="email"
                value={customerEmail}
                onChange={(event) => setCustomerEmail(event.target.value)}
                placeholder="Correo electrónico (opcional)"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Notas (cumpleaños, silla de bebé, etc.)"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalOpen(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Registrando..." : "Guardar reserva"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
