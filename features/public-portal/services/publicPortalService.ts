import { bffFetch } from "@/lib/bff/client";
import type { BranchItem } from "@/features/catalog/types";
import type {
  CreatePublicOrderPayload,
  CreatePublicReviewPayload,
  PublicBranchMenuData,
  PublicOrderRecord,
  PublicReviewsResponse,
  PublicSiteConfig,
} from "../types";

export async function fetchPublicSiteConfig(): Promise<{
  data: PublicSiteConfig;
}> {
  return bffFetch<{ data: PublicSiteConfig }>("/api/public/site-config");
}

export async function fetchPublicBranches(): Promise<{ data: BranchItem[] }> {
  return bffFetch<{ data: BranchItem[] }>("/api/public/branches");
}

export async function fetchPublicBranchMenu(
  slug: string,
): Promise<{ data: PublicBranchMenuData }> {
  return bffFetch<{ data: PublicBranchMenuData }>(
    `/api/public/branches/${encodeURIComponent(slug)}/menu`,
  );
}

export async function submitPublicOrder(
  payload: CreatePublicOrderPayload,
): Promise<{ data: PublicOrderRecord }> {
  return bffFetch<{ data: PublicOrderRecord }>("/api/public/orders", {
    method: "POST",
    body: payload,
  });
}

export async function fetchPublicOrderByCode(
  code: string,
): Promise<{ data: PublicOrderRecord }> {
  return bffFetch<{ data: PublicOrderRecord }>(
    `/api/public/orders/${encodeURIComponent(code.trim().toUpperCase())}`,
  );
}

export async function fetchPublicReviews(
  branchId?: number,
): Promise<PublicReviewsResponse> {
  const suffix = branchId ? `?branch_id=${branchId}` : "";

  return bffFetch<PublicReviewsResponse>(`/api/public/reviews${suffix}`);
}

export async function submitPublicReview(
  payload: CreatePublicReviewPayload,
): Promise<{ message: string; data: { id: number; status: string } }> {
  return bffFetch<{ message: string; data: { id: number; status: string } }>(
    "/api/public/reviews",
    {
      method: "POST",
      body: payload,
    },
  );
}
