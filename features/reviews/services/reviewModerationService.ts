import { bffFetch } from "@/lib/bff/client";
import type { PaginatedResponse } from "@/features/security/types";
import type { AdminReviewItem, ReviewModerationStatus } from "../types";

export async function fetchAdminReviews(params?: {
  status?: string;
  branch_id?: number;
  rating?: number;
  page?: number;
}): Promise<PaginatedResponse<AdminReviewItem>> {
  const query = new URLSearchParams();
  if (params?.status) {
    query.set("status", params.status);
  }
  if (params?.branch_id) {
    query.set("branch_id", String(params.branch_id));
  }
  if (params?.rating) {
    query.set("rating", String(params.rating));
  }
  if (params?.page) {
    query.set("page", String(params.page));
  }
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return bffFetch<PaginatedResponse<AdminReviewItem>>(`/api/reviews${suffix}`);
}

export async function moderateReview(
  reviewId: number,
  status: ReviewModerationStatus,
): Promise<{ data: AdminReviewItem }> {
  return bffFetch<{ data: AdminReviewItem }>(
    `/api/reviews/${reviewId}/moderate`,
    {
      method: "PATCH",
      body: { status },
    },
  );
}
