"use client";

import { useEffect, useState, type FormEvent } from "react";
import { MapPin, Pencil, Phone, Plus, Power, Store, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/security/components/AuthProvider";
import { BffError } from "@/lib/bff/client";
import {
  createBranch,
  deactivateBranch,
  fetchBranches,
  updateBranch,
} from "../services/catalogService";
import type { BranchItem } from "../types";

interface OpeningHourRow {
  label: string;
  hours: string;
}

interface BranchFormState {
  code: string;
  name: string;
  slug: string;
  address: string;
  city: string;
  phone: string;
  whatsapp_number: string;
  email: string;
  map_url: string;
  seating_capacity: string;
  delivery_enabled: boolean;
  pickup_enabled: boolean;
  dine_in_enabled: boolean;
  whatsapp_checkout_enabled: boolean;
  gateway_checkout_enabled: boolean;
  is_active: boolean;
  opening_hours: OpeningHourRow[];
}

const EMPTY_FORM: BranchFormState = {
  code: "",
  name: "",
  slug: "",
  address: "",
  city: "",
  phone: "",
  whatsapp_number: "",
  email: "",
  map_url: "",
  seating_capacity: "40",
  delivery_enabled: true,
  pickup_enabled: true,
  dine_in_enabled: true,
  whatsapp_checkout_enabled: true,
  gateway_checkout_enabled: true,
  is_active: true,
  opening_hours: [{ label: "Lunes a Domingo", hours: "12:00 - 22:00" }],
};

export function BranchesManager() {
  const { can } = useAuth();
  const [branches, setBranches] = useState<BranchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<BranchItem | null>(null);
  const [formState, setFormState] = useState<BranchFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const canView = can("branches.view");
  const canCreate = can("branches.create");
  const canUpdate = can("branches.update");
  const canDelete = can("branches.delete");

  useEffect(() => {
    if (!canView) {
      return;
    }

    let cancelled = false;

    async function loadBranches(): Promise<void> {
      try {
        const response = await fetchBranches();
        if (cancelled) {
          return;
        }
        setBranches(response.data);
        setErrorMessage(null);
      } catch (error) {
        if (cancelled) {
          return;
        }
        setErrorMessage(
          error instanceof BffError
            ? error.message
            : "No se pudo cargar el listado de sedes.",
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadBranches();

    return () => {
      cancelled = true;
    };
  }, [canView, reloadTick]);

  function openCreateModal(): void {
    setEditingBranch(null);
    setFormState(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(branch: BranchItem): void {
    const entries = Object.entries(branch.opening_hours ?? {});
    setEditingBranch(branch);
    setFormState({
      code: branch.code,
      name: branch.name,
      slug: branch.slug,
      address: branch.address,
      city: branch.city ?? "",
      phone: branch.phone ?? "",
      whatsapp_number: branch.whatsapp_number,
      email: branch.email ?? "",
      map_url: branch.map_url ?? "",
      seating_capacity: String(branch.seating_capacity),
      delivery_enabled: branch.delivery_enabled,
      pickup_enabled: branch.pickup_enabled,
      dine_in_enabled: branch.dine_in_enabled,
      whatsapp_checkout_enabled: branch.whatsapp_checkout_enabled,
      gateway_checkout_enabled: branch.gateway_checkout_enabled,
      is_active: branch.is_active,
      opening_hours:
        entries.length > 0
          ? entries.map(([label, hours]) => ({ label, hours }))
          : [{ label: "Lunes a Domingo", hours: "12:00 - 22:00" }],
    });
    setFormError(null);
    setModalOpen(true);
  }

  function updateHourRow(
    index: number,
    field: keyof OpeningHourRow,
    value: string,
  ): void {
    setFormState((prev) => ({
      ...prev,
      opening_hours: prev.opening_hours.map((row, idx) =>
        idx === index ? { ...row, [field]: value } : row,
      ),
    }));
  }

  function addHourRow(): void {
    setFormState((prev) => ({
      ...prev,
      opening_hours: [...prev.opening_hours, { label: "", hours: "" }],
    }));
  }

  function removeHourRow(index: number): void {
    setFormState((prev) => ({
      ...prev,
      opening_hours: prev.opening_hours.filter((_, idx) => idx !== index),
    }));
  }

  async function handleSave(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setFormError(null);
    setSaving(true);

    const hoursRecord = formState.opening_hours.reduce<Record<string, string>>(
      (acc, row) => {
        const cleanLabel = row.label.trim();
        const cleanHours = row.hours.trim();
        if (cleanLabel && cleanHours) {
          return { ...acc, [cleanLabel]: cleanHours };
        }

        return acc;
      },
      {},
    );

    const payload = {
      code: formState.code.trim(),
      name: formState.name.trim(),
      slug: formState.slug.trim() || undefined,
      address: formState.address.trim(),
      city: formState.city.trim() || null,
      phone: formState.phone.trim() || null,
      whatsapp_number: formState.whatsapp_number.trim(),
      email: formState.email.trim() || null,
      map_url: formState.map_url.trim() || null,
      seating_capacity: Number(formState.seating_capacity) || 40,
      delivery_enabled: formState.delivery_enabled,
      pickup_enabled: formState.pickup_enabled,
      dine_in_enabled: formState.dine_in_enabled,
      whatsapp_checkout_enabled: formState.whatsapp_checkout_enabled,
      gateway_checkout_enabled: formState.gateway_checkout_enabled,
      is_active: formState.is_active,
      opening_hours: hoursRecord,
    };

    try {
      if (editingBranch) {
        await updateBranch(editingBranch.id, payload);
      } else {
        await createBranch(payload);
      }

      setModalOpen(false);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setFormError(
        error instanceof BffError
          ? error.message
          : "No fue posible guardar la sede.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(branch: BranchItem): Promise<void> {
    setErrorMessage(null);
    try {
      await deactivateBranch(branch.id);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No se pudo desactivar la sede.",
      );
    }
  }

  if (!canView) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        No tienes permisos para administrar sedes.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Sedes y Sucursales
          </h1>
          <p className="text-sm text-muted-foreground">
            Configura direcciones, horarios, WhatsApp por local y métodos de
            checkout habilitados.
          </p>
        </div>

        {canCreate && (
          <Button onClick={openCreateModal}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nueva sede
          </Button>
        )}
      </div>

      {errorMessage && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Cargando sucursales...
        </div>
      ) : branches.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Aún no hay sedes registradas.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {branches.map((branch) => (
            <div
              key={branch.id}
              className="flex flex-col justify-between rounded-xl border border-border bg-card p-5"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Store className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="font-semibold">{branch.name}</h2>
                      <p className="font-mono text-xs text-muted-foreground">
                        {branch.code} · /{branch.slug}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      branch.is_active
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                        : "bg-destructive/15 text-destructive"
                    }`}
                  >
                    {branch.is_active ? "Activa" : "Inactiva"}
                  </span>
                </div>

                <div className="space-y-1 text-sm text-muted-foreground">
                  <p className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 shrink-0" />
                    <span>
                      {branch.address}
                      {branch.city ? `, ${branch.city}` : ""}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 shrink-0" />
                    <span>
                      WhatsApp: {branch.whatsapp_number}
                      {branch.phone ? ` · Tel: ${branch.phone}` : ""}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1 text-xs">
                  <span className="rounded-md bg-muted px-2 py-0.5">
                    Aforo: {branch.seating_capacity}
                  </span>
                  {branch.dine_in_enabled && (
                    <span className="rounded-md bg-secondary px-2 py-0.5 text-secondary-foreground">
                      Salón
                    </span>
                  )}
                  {branch.pickup_enabled && (
                    <span className="rounded-md bg-secondary px-2 py-0.5 text-secondary-foreground">
                      Recojo
                    </span>
                  )}
                  {branch.delivery_enabled && (
                    <span className="rounded-md bg-secondary px-2 py-0.5 text-secondary-foreground">
                      Delivery
                    </span>
                  )}
                  <span
                    className={`rounded-md px-2 py-0.5 font-medium ${
                      branch.whatsapp_checkout_enabled
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                        : "bg-muted text-muted-foreground line-through"
                    }`}
                  >
                    Checkout WhatsApp
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 font-medium ${
                      branch.gateway_checkout_enabled
                        ? "bg-blue-500/15 text-blue-700 dark:text-blue-400"
                        : "bg-muted text-muted-foreground line-through"
                    }`}
                  >
                    Pasarela
                  </span>
                </div>
              </div>

              {(canUpdate || canDelete) && (
                <div className="mt-4 flex justify-end gap-2 border-t border-border pt-3">
                  {canUpdate && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(branch)}
                    >
                      <Pencil className="mr-1.5 h-3.5 w-3.5" />
                      Editar
                    </Button>
                  )}
                  {canDelete && branch.is_active && (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => void handleDeactivate(branch)}
                    >
                      <Power className="mr-1.5 h-3.5 w-3.5" />
                      Desactivar
                    </Button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-border bg-card shadow-lg">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <h2 className="text-lg font-semibold">
                {editingBranch ? `Editar ${editingBranch.name}` : "Nueva sede"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(event) => void handleSave(event)}
              className="flex flex-1 flex-col overflow-hidden"
            >
              <div className="flex-1 space-y-4 overflow-y-auto p-6">
                {formError && (
                  <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {formError}
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Código</label>
                    <input
                      type="text"
                      required
                      value={formState.code}
                      onChange={(event) =>
                        setFormState((prev) => ({
                          ...prev,
                          code: event.target.value,
                        }))
                      }
                      placeholder="SED-003"
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-sm font-medium">Nombre</label>
                    <input
                      type="text"
                      required
                      value={formState.name}
                      onChange={(event) =>
                        setFormState((prev) => ({
                          ...prev,
                          name: event.target.value,
                        }))
                      }
                      placeholder="Sede Miraflores"
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Dirección</label>
                    <input
                      type="text"
                      required
                      value={formState.address}
                      onChange={(event) =>
                        setFormState((prev) => ({
                          ...prev,
                          address: event.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Ciudad</label>
                    <input
                      type="text"
                      value={formState.city}
                      onChange={(event) =>
                        setFormState((prev) => ({
                          ...prev,
                          city: event.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1">
                    <label className="text-sm font-medium">
                      WhatsApp (con código país)
                    </label>
                    <input
                      type="text"
                      required
                      value={formState.whatsapp_number}
                      onChange={(event) =>
                        setFormState((prev) => ({
                          ...prev,
                          whatsapp_number: event.target.value,
                        }))
                      }
                      placeholder="51900000101"
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Teléfono</label>
                    <input
                      type="text"
                      value={formState.phone}
                      onChange={(event) =>
                        setFormState((prev) => ({
                          ...prev,
                          phone: event.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Aforo</label>
                    <input
                      type="number"
                      min={1}
                      value={formState.seating_capacity}
                      onChange={(event) =>
                        setFormState((prev) => ({
                          ...prev,
                          seating_capacity: event.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-sm font-medium">
                      Correo de la sede
                    </label>
                    <input
                      type="email"
                      value={formState.email}
                      onChange={(event) =>
                        setFormState((prev) => ({
                          ...prev,
                          email: event.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium">
                      Enlace Google Maps
                    </label>
                    <input
                      type="url"
                      value={formState.map_url}
                      onChange={(event) =>
                        setFormState((prev) => ({
                          ...prev,
                          map_url: event.target.value,
                        }))
                      }
                      placeholder="https://maps.google.com/..."
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-2 rounded-lg border border-border p-3.5">
                  <p className="text-sm font-semibold">
                    Modalidades y Checkout Dual
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formState.dine_in_enabled}
                        onChange={(event) =>
                          setFormState((prev) => ({
                            ...prev,
                            dine_in_enabled: event.target.checked,
                          }))
                        }
                      />
                      <span>Salón</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formState.pickup_enabled}
                        onChange={(event) =>
                          setFormState((prev) => ({
                            ...prev,
                            pickup_enabled: event.target.checked,
                          }))
                        }
                      />
                      <span>Recojo</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formState.delivery_enabled}
                        onChange={(event) =>
                          setFormState((prev) => ({
                            ...prev,
                            delivery_enabled: event.target.checked,
                          }))
                        }
                      />
                      <span>Delivery</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formState.whatsapp_checkout_enabled}
                        onChange={(event) =>
                          setFormState((prev) => ({
                            ...prev,
                            whatsapp_checkout_enabled: event.target.checked,
                          }))
                        }
                      />
                      <span>Pedido por WhatsApp</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formState.gateway_checkout_enabled}
                        onChange={(event) =>
                          setFormState((prev) => ({
                            ...prev,
                            gateway_checkout_enabled: event.target.checked,
                          }))
                        }
                      />
                      <span>Pago por Pasarela</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formState.is_active}
                        onChange={(event) =>
                          setFormState((prev) => ({
                            ...prev,
                            is_active: event.target.checked,
                          }))
                        }
                      />
                      <span>Sede activa</span>
                    </label>
                  </div>
                </div>

                <div className="space-y-2 rounded-lg border border-border p-3.5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">Horarios de atención</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addHourRow}
                    >
                      Agregar franja
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {formState.opening_hours.map((row, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={row.label}
                          onChange={(event) =>
                            updateHourRow(index, "label", event.target.value)
                          }
                          placeholder="Lunes a Viernes"
                          className="flex-1 rounded-md border border-input bg-background px-3 py-1.5 text-sm"
                        />
                        <input
                          type="text"
                          value={row.hours}
                          onChange={(event) =>
                            updateHourRow(index, "hours", event.target.value)
                          }
                          placeholder="12:00 - 22:00"
                          className="w-40 rounded-md border border-input bg-background px-3 py-1.5 text-sm"
                        />
                        {formState.opening_hours.length > 1 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => removeHourRow(index)}
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-border px-6 py-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalOpen(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Guardando..." : "Guardar sede"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
