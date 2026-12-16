import { bffFetch } from "@/lib/bff/client";
import type {
  CmsSectionItem,
  SaveCmsSectionPayload,
  SystemSettingItem,
  UpdateSettingsBatchPayload,
} from "../types";

export async function fetchCmsSections(): Promise<{ data: CmsSectionItem[] }> {
  return bffFetch<{ data: CmsSectionItem[] }>("/api/cms/sections");
}

export async function updateCmsSection(
  sectionKey: string,
  payload: SaveCmsSectionPayload,
): Promise<{ data: CmsSectionItem }> {
  return bffFetch<{ data: CmsSectionItem }>(
    `/api/cms/sections/${encodeURIComponent(sectionKey)}`,
    {
      method: "PUT",
      body: payload,
    },
  );
}

export async function fetchSystemSettings(): Promise<{
  data: SystemSettingItem[];
}> {
  return bffFetch<{ data: SystemSettingItem[] }>("/api/settings");
}

export async function updateSystemSettings(
  payload: UpdateSettingsBatchPayload,
): Promise<{ data: SystemSettingItem[] }> {
  return bffFetch<{ data: SystemSettingItem[] }>("/api/settings", {
    method: "PUT",
    body: payload,
  });
}
