export type ReviewModerationStatus = "pending" | "approved" | "rejected";

export interface AdminReviewItem {
  id: number;
  branch_id: number;
  branch_name: string | null;
  customer_name: string;
  customer_email: string | null;
  rating: number;
  comment: string;
  status: ReviewModerationStatus;
  moderated_by_name: string | null;
  moderated_at: string | null;
  created_at: string | null;
}
