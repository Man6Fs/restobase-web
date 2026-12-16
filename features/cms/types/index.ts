export interface CmsSectionItem {
  id: number;
  section_key: string;
  title: string;
  subtitle: string | null;
  body: string | null;
  media_url: string | null;
  extra_data: Record<string, unknown>;
  is_published: boolean;
  updated_at: string | null;
}

export interface SaveCmsSectionPayload {
  title: string;
  subtitle?: string | null;
  body?: string | null;
  media_url?: string | null;
  extra_data?: Record<string, unknown>;
  is_published: boolean;
}

export interface SystemSettingItem {
  id: number;
  key: string;
  value: unknown;
  group: string;
  description: string | null;
  updated_at: string | null;
}

export interface UpdateSettingsBatchPayload {
  settings: Array<{
    key: string;
    value: unknown;
    group?: string;
    description?: string | null;
  }>;
}
