export interface AuthUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  is_active: boolean;
  roles: string[];
  permissions: string[];
  last_login_at: string | null;
  last_activity_at: string | null;
  created_at: string | null;
}

export interface NavModule {
  id: number;
  code: string;
  name: string;
  section: string;
  icon: string;
  route: string;
  permission_name: string | null;
  sort_order: number;
}

export interface ApiSessionItem {
  id: number;
  ip_address: string | null;
  user_agent: string | null;
  is_current: boolean;
  last_activity_at: string;
  expires_at: string;
  created_at: string | null;
}

export interface AuthMeResponse {
  data: {
    user: AuthUser;
    modules: NavModule[];
    session: ApiSessionItem | null;
  };
}

export interface LoginResponse {
  data: {
    session_id: number;
    user: AuthUser;
    modules: NavModule[];
  };
}

export interface RoleItem {
  id: number;
  name: string;
  guard_name: string;
  permissions: string[];
  users_count?: number;
  created_at: string | null;
  updated_at: string | null;
}

export interface PermissionGroup {
  module: string;
  permissions: string[];
}

export interface AuditLogItem {
  id: number;
  action: string;
  auditable_type: string | null;
  auditable_id: number | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  user: {
    id: number;
    name: string;
    email: string;
  } | null;
  created_at: string;
}

export interface PaginationMeta {
  current_page: number;
  from: number | null;
  last_page: number;
  per_page: number;
  to: number | null;
  total: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface CreateUserPayload {
  name: string;
  email: string;
  phone?: string | null;
  password: string;
  is_active?: boolean;
  roles: string[];
}

export interface UpdateUserPayload {
  name?: string;
  email?: string;
  phone?: string | null;
  password?: string;
  is_active?: boolean;
  roles?: string[];
}

export interface SaveRolePayload {
  name: string;
  permissions: string[];
}
