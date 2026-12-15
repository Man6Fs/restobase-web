"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Power, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BffError } from "@/lib/bff/client";
import { fetchRoles } from "../services/roleService";
import {
  createUser,
  fetchUsers,
  toggleUserActive,
  updateUser,
} from "../services/userService";
import type { AuthUser, PaginationMeta, RoleItem } from "../types";
import { translateRoleName } from "../utils/permissions";
import { useAuth } from "./AuthProvider";

interface UserFormState {
  name: string;
  email: string;
  phone: string;
  password: string;
  is_active: boolean;
  roles: string[];
}

const EMPTY_FORM: UserFormState = {
  name: "",
  email: "",
  phone: "",
  password: "",
  is_active: true,
  roles: [],
};

export function UsersManager() {
  const { user: currentUser, can } = useAuth();
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [searchFilter, setSearchFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AuthUser | null>(null);
  const [formState, setFormState] = useState<UserFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const canView = can("users.view");
  const canCreate = can("users.create");
  const canUpdate = can("users.update");

  useEffect(() => {
    if (!canView) {
      return;
    }

    let cancelled = false;

    async function loadUsers(): Promise<void> {
      try {
        const response = await fetchUsers({
          search: searchFilter || undefined,
          role: roleFilter || undefined,
          is_active: statusFilter || undefined,
          page,
          per_page: 12,
        });
        if (cancelled) {
          return;
        }
        setUsers(response.data);
        setMeta(response.meta);
        setErrorMessage(null);
      } catch (error) {
        if (cancelled) {
          return;
        }
        setErrorMessage(
          error instanceof BffError
            ? error.message
            : "No se pudo cargar el listado de usuarios.",
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadUsers();

    return () => {
      cancelled = true;
    };
  }, [canView, searchFilter, roleFilter, statusFilter, page, reloadTick]);

  useEffect(() => {
    if (!can("roles.view")) {
      return;
    }

    let cancelled = false;

    async function loadRoles(): Promise<void> {
      try {
        const response = await fetchRoles();
        if (!cancelled) {
          setRoles(response.data);
        }
      } catch {
        // Si el usuario no tiene acceso al catálogo de roles, se conserva vacío.
      }
    }

    void loadRoles();

    return () => {
      cancelled = true;
    };
  }, [can]);

  function openCreateModal(): void {
    setEditingUser(null);
    setFormState({
      ...EMPTY_FORM,
      roles: roles[0] ? [roles[0].name] : [],
    });
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(target: AuthUser): void {
    setEditingUser(target);
    setFormState({
      name: target.name,
      email: target.email,
      phone: target.phone ?? "",
      password: "",
      is_active: target.is_active,
      roles: [...target.roles],
    });
    setFormError(null);
    setModalOpen(true);
  }

  function toggleRoleSelection(roleName: string): void {
    setFormState((prev) => {
      const exists = prev.roles.includes(roleName);
      const nextRoles = exists
        ? prev.roles.filter((r) => r !== roleName)
        : [...prev.roles, roleName];

      return { ...prev, roles: nextRoles };
    });
  }

  async function handleSaveUser(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    setFormError(null);

    if (formState.roles.length === 0) {
      setFormError("Debes seleccionar al menos un rol para el usuario.");

      return;
    }

    setSaving(true);
    try {
      if (editingUser) {
        await updateUser(editingUser.id, {
          name: formState.name,
          email: formState.email,
          phone: formState.phone || null,
          password: formState.password || undefined,
          is_active: formState.is_active,
          roles: formState.roles,
        });
      } else {
        await createUser({
          name: formState.name,
          email: formState.email,
          phone: formState.phone || null,
          password: formState.password,
          is_active: formState.is_active,
          roles: formState.roles,
        });
      }

      setModalOpen(false);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setFormError(
        error instanceof BffError
          ? error.message
          : "No se pudo guardar el usuario.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(target: AuthUser): Promise<void> {
    setErrorMessage(null);
    try {
      await toggleUserActive(target.id);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No se pudo cambiar el estado del usuario.",
      );
    }
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setPage(1);
    setLoading(true);
    setSearchFilter(searchInput.trim());
  }

  if (!canView) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        No tienes permisos para visualizar la gestión de usuarios.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Usuarios</h1>
          <p className="text-sm text-muted-foreground">
            Administración de cuentas internas, roles asignados y estado de
            acceso.
          </p>
        </div>

        {canCreate && (
          <Button onClick={openCreateModal}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nuevo usuario
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
        <form
          onSubmit={handleSearchSubmit}
          className="flex min-w-60 flex-1 items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Buscar por nombre o correo..."
              className="w-full rounded-md border border-input bg-background py-2 pr-3 pl-9 text-sm outline-none focus:border-ring"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm">
            Buscar
          </Button>
        </form>

        <select
          value={roleFilter}
          onChange={(event) => {
            setPage(1);
            setLoading(true);
            setRoleFilter(event.target.value);
          }}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm outline-none"
        >
          <option value="">Todos los roles</option>
          {roles.map((role) => (
            <option key={role.id} value={role.name}>
              {translateRoleName(role.name)}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(event) => {
            setPage(1);
            setLoading(true);
            setStatusFilter(event.target.value);
          }}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm outline-none"
        >
          <option value="">Todos los estados</option>
          <option value="1">Activos</option>
          <option value="0">Inactivos</option>
        </select>
      </div>

      {errorMessage && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/50 text-xs text-muted-foreground uppercase">
            <tr>
              <th className="px-4 py-3 font-medium">Usuario</th>
              <th className="px-4 py-3 font-medium">Teléfono</th>
              <th className="px-4 py-3 font-medium">Roles</th>
              <th className="px-4 py-3 font-medium">Estado</th>
              <th className="px-4 py-3 font-medium">Último acceso</th>
              {canUpdate && (
                <th className="px-4 py-3 text-right font-medium">Acciones</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td
                  colSpan={canUpdate ? 6 : 5}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  Cargando usuarios...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td
                  colSpan={canUpdate ? 6 : 5}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  No se encontraron usuarios con los filtros aplicados.
                </td>
              </tr>
            ) : (
              users.map((item) => {
                const isSelf = currentUser?.id === item.id;

                return (
                  <tr key={item.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.email}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {item.phone ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {item.roles.map((roleName) => (
                          <span
                            key={roleName}
                            className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground"
                          >
                            {translateRoleName(roleName)}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          item.is_active
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                            : "bg-destructive/15 text-destructive"
                        }`}
                      >
                        {item.is_active ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {item.last_login_at
                        ? new Date(item.last_login_at).toLocaleString("es-PE")
                        : "Sin ingresos"}
                    </td>
                    {canUpdate && (
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openEditModal(item)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant={item.is_active ? "destructive" : "outline"}
                            size="sm"
                            disabled={isSelf && item.is_active}
                            title={
                              isSelf
                                ? "No puedes desactivar tu propia cuenta"
                                : item.is_active
                                  ? "Desactivar usuario"
                                  : "Activar usuario"
                            }
                            onClick={() => void handleToggleActive(item)}
                          >
                            <Power className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {meta && meta.last_page > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Página {meta.current_page} de {meta.last_page} ({meta.total}{" "}
            usuarios)
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={meta.current_page <= 1}
              onClick={() => {
                setLoading(true);
                setPage((prev) => Math.max(prev - 1, 1));
              }}
            >
              Anterior
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={meta.current_page >= meta.last_page}
              onClick={() => {
                setLoading(true);
                setPage((prev) => prev + 1);
              }}
            >
              Siguiente
            </Button>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {editingUser ? "Editar usuario" : "Nuevo usuario"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {formError}
              </div>
            )}

            <form
              onSubmit={(event) => void handleSaveUser(event)}
              className="space-y-4"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Nombre completo</label>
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
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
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
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  required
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

              <div className="space-y-1.5">
                <label className="text-sm font-medium">
                  {editingUser
                    ? "Nueva contraseña (opcional)"
                    : "Contraseña inicial"}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  minLength={8}
                  value={formState.password}
                  onChange={(event) =>
                    setFormState((prev) => ({
                      ...prev,
                      password: event.target.value,
                    }))
                  }
                  placeholder="Mínimo 8 caracteres"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Roles asignados</label>
                <div className="grid grid-cols-2 gap-2 rounded-lg border border-border p-3">
                  {roles.map((role) => (
                    <label
                      key={role.id}
                      className="flex cursor-pointer items-center gap-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={formState.roles.includes(role.name)}
                        onChange={() => toggleRoleSelection(role.name)}
                        className="h-4 w-4 rounded border-input"
                      />
                      <span>{translateRoleName(role.name)}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalOpen(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Guardando..." : "Guardar usuario"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
