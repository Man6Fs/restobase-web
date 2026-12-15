"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, ShieldCheck, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BffError } from "@/lib/bff/client";
import {
  createRole,
  deleteRole,
  fetchPermissionGroups,
  fetchRoles,
  updateRole,
} from "../services/roleService";
import type { PermissionGroup, RoleItem } from "../types";
import {
  translateModule,
  translatePermissionAction,
  translateRoleName,
} from "../utils/permissions";
import { useAuth } from "./AuthProvider";

export function RolesManager() {
  const { can } = useAuth();
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [permissionGroups, setPermissionGroups] = useState<PermissionGroup[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleItem | null>(null);
  const [roleName, setRoleName] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const canView = can("roles.view");
  const canCreate = can("roles.create");
  const canUpdate = can("roles.update");
  const canDelete = can("roles.delete");

  useEffect(() => {
    if (!canView) {
      return;
    }

    let cancelled = false;

    async function loadData(): Promise<void> {
      try {
        const [rolesRes, permissionsRes] = await Promise.all([
          fetchRoles(),
          fetchPermissionGroups(),
        ]);

        if (cancelled) {
          return;
        }

        setRoles(rolesRes.data);
        setPermissionGroups(permissionsRes.data);
        setErrorMessage(null);
      } catch (error) {
        if (cancelled) {
          return;
        }
        setErrorMessage(
          error instanceof BffError
            ? error.message
            : "No se pudo cargar la configuración de roles y permisos.",
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadData();

    return () => {
      cancelled = true;
    };
  }, [canView, reloadTick]);

  function openCreateModal(): void {
    setEditingRole(null);
    setRoleName("");
    setSelectedPermissions([]);
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(role: RoleItem): void {
    setEditingRole(role);
    setRoleName(role.name);
    setSelectedPermissions([...role.permissions]);
    setFormError(null);
    setModalOpen(true);
  }

  function togglePermission(permissionName: string): void {
    setSelectedPermissions((prev) =>
      prev.includes(permissionName)
        ? prev.filter((item) => item !== permissionName)
        : [...prev, permissionName],
    );
  }

  function toggleModuleGroup(group: PermissionGroup): void {
    const allSelected = group.permissions.every((permission) =>
      selectedPermissions.includes(permission),
    );

    setSelectedPermissions((prev) => {
      if (allSelected) {
        return prev.filter((item) => !group.permissions.includes(item));
      }

      const merged = new Set([...prev, ...group.permissions]);

      return Array.from(merged);
    });
  }

  async function handleSaveRole(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    setFormError(null);

    if (selectedPermissions.length === 0) {
      setFormError("Debes seleccionar al menos un permiso para este rol.");

      return;
    }

    setSaving(true);
    try {
      if (editingRole) {
        await updateRole(editingRole.id, {
          name: editingRole.name === "superadmin" ? "superadmin" : roleName,
          permissions: selectedPermissions,
        });
      } else {
        await createRole({
          name: roleName.trim().toLowerCase(),
          permissions: selectedPermissions,
        });
      }

      setModalOpen(false);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setFormError(
        error instanceof BffError
          ? error.message
          : "No fue posible guardar el rol.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteRole(role: RoleItem): Promise<void> {
    setErrorMessage(null);
    try {
      await deleteRole(role.id);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No fue posible eliminar el rol.",
      );
    }
  }

  if (!canView) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        No tienes permisos para visualizar roles y permisos.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Roles y Permisos
          </h1>
          <p className="text-sm text-muted-foreground">
            Matriz granular de accesos por módulo y acción en el sistema.
          </p>
        </div>

        {canCreate && (
          <Button onClick={openCreateModal}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nuevo rol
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
          Cargando roles y matriz de permisos...
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {roles.map((role) => (
            <div
              key={role.id}
              className="flex flex-col justify-between rounded-xl border border-border bg-card p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-primary" />
                    <div>
                      <h2 className="font-semibold">
                        {translateRoleName(role.name)}
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Código: {role.name} · {role.users_count ?? 0} usuario(s)
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-xs font-medium text-muted-foreground uppercase">
                    Permisos activos ({role.permissions.length})
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {role.permissions.slice(0, 8).map((perm) => {
                      const [moduleCode] = perm.split(".");

                      return (
                        <span
                          key={perm}
                          className="rounded-md bg-muted px-2 py-0.5 text-xs text-foreground"
                        >
                          {translateModule(moduleCode)}:{" "}
                          {translatePermissionAction(perm)}
                        </span>
                      );
                    })}
                    {role.permissions.length > 8 && (
                      <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                        +{role.permissions.length - 8} más
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {(canUpdate || canDelete) && (
                <div className="mt-5 flex items-center justify-end gap-2 border-t border-border pt-3">
                  {canUpdate && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(role)}
                    >
                      <Pencil className="mr-1.5 h-3.5 w-3.5" />
                      Permisos
                    </Button>
                  )}

                  {canDelete && role.name !== "superadmin" && (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      disabled={(role.users_count ?? 0) > 0}
                      title={
                        (role.users_count ?? 0) > 0
                          ? "Reasigna los usuarios antes de eliminar el rol"
                          : "Eliminar rol"
                      }
                      onClick={() => void handleDeleteRole(role)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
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
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-xl border border-border bg-card shadow-lg">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <h2 className="text-lg font-semibold">
                {editingRole
                  ? `Editar rol: ${translateRoleName(editingRole.name)}`
                  : "Crear nuevo rol"}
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
              onSubmit={(event) => void handleSaveRole(event)}
              className="flex flex-1 flex-col overflow-hidden"
            >
              <div className="flex-1 space-y-5 overflow-y-auto p-6">
                {formError && (
                  <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {formError}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-sm font-medium">
                    Identificador técnico del rol
                  </label>
                  <input
                    type="text"
                    required
                    disabled={editingRole?.name === "superadmin"}
                    value={roleName}
                    onChange={(event) => setRoleName(event.target.value)}
                    placeholder="ej. supervisor_sede"
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-60"
                  />
                  <p className="text-xs text-muted-foreground">
                    Solo minúsculas, números, guiones y guiones bajos.
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">
                      Permisos por módulo ({selectedPermissions.length}{" "}
                      seleccionados)
                    </h3>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {permissionGroups.map((group) => {
                      const allChecked = group.permissions.every((p) =>
                        selectedPermissions.includes(p),
                      );

                      return (
                        <div
                          key={group.module}
                          className="rounded-lg border border-border p-3.5"
                        >
                          <div className="mb-2 flex items-center justify-between border-b border-border pb-2">
                            <span className="text-sm font-semibold">
                              {translateModule(group.module)}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleModuleGroup(group)}
                              className="text-xs font-medium text-primary hover:underline"
                            >
                              {allChecked ? "Quitar todos" : "Marcar todos"}
                            </button>
                          </div>

                          <div className="space-y-1.5">
                            {group.permissions.map((permission) => (
                              <label
                                key={permission}
                                className="flex cursor-pointer items-center gap-2 text-sm"
                              >
                                <input
                                  type="checkbox"
                                  checked={selectedPermissions.includes(
                                    permission,
                                  )}
                                  onChange={() => togglePermission(permission)}
                                  className="h-4 w-4 rounded border-input"
                                />
                                <span>
                                  {translatePermissionAction(permission)}
                                </span>
                              </label>
                            ))}
                          </div>
                        </div>
                      );
                    })}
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
                  {saving ? "Guardando..." : "Guardar rol"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
