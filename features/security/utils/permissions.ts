import type { AuthUser } from "../types";

export const MODULE_LABELS_ES: Record<string, string> = {
  dashboard: "Dashboard Gerencial",
  users: "Usuarios",
  roles: "Roles y Permisos",
  audit_logs: "Auditoría del Sistema",
  branches: "Sedes y Sucursales",
  menu: "Carta y Precios",
  cms: "Contenido Web Público",
  orders: "Pedidos",
  tables: "Mesas y Salón",
  kitchen: "Cocina (KDS)",
  reservations: "Reservas",
  cash_registers: "Flujo de Caja",
  reviews: "Reseñas de Clientes",
  reports: "Reportes",
  settings: "Configuración General",
};

export const ACTION_LABELS_ES: Record<string, string> = {
  view: "Ver",
  create: "Crear",
  update: "Editar",
  delete: "Eliminar",
  cancel: "Anular",
  open: "Abrir caja",
  close: "Cerrar / Arquear",
  collect: "Registrar cobros",
  expense: "Registrar egresos",
  void: "Anular comprobantes",
  moderate: "Moderar",
  export: "Exportar PDF/Excel",
};

export const ROLE_LABELS_ES: Record<string, string> = {
  superadmin: "Super Administrador",
  admin: "Administrador",
  cashier: "Cajero",
  waiter: "Mozo / Salón",
  kitchen: "Cocina",
};

export function translateModule(moduleCode: string): string {
  return MODULE_LABELS_ES[moduleCode] ?? moduleCode;
}

export function translatePermissionAction(permissionName: string): string {
  const parts = permissionName.split(".");
  const action = parts[1] ?? permissionName;

  return ACTION_LABELS_ES[action] ?? action;
}

export function translateRoleName(roleName: string): string {
  return ROLE_LABELS_ES[roleName] ?? roleName;
}

export function hasPermission(
  user: AuthUser | null | undefined,
  permission: string,
): boolean {
  if (!user) {
    return false;
  }

  return user.permissions.includes(permission);
}
