"use client";

import { useEffect, useState } from "react";
import { Check, RotateCcw, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BranchItem } from "@/features/catalog/types";
import { fetchPublicBranches } from "@/features/public-portal/services/publicPortalService";
import { useAuth } from "@/features/security/components/AuthProvider";
import type { PaginationMeta } from "@/features/security/types";
import { BffError } from "@/lib/bff/client";
import {
  fetchAdminReviews,
  moderateReview,
} from "../services/reviewModerationService";
import type { AdminReviewItem, ReviewModerationStatus } from "../types";

const REVIEW_STATUS_LABELS: Record<ReviewModerationStatus, string> = {
  pending: "Pendiente",
  approved: "Aprobada",
  rejected: "Rechazada",
};

const REVIEW_STATUS_BADGES: Record<ReviewModerationStatus, string> = {
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  approved: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  rejected: "bg-destructive/15 text-destructive",
};

export function ReviewsModerationManager() {
  const { can } = useAuth();
  const [branches, setBranches] = useState<BranchItem[]>([]);
  const [reviews, setReviews] = useState<AdminReviewItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>("pending");
  const [branchFilter, setBranchFilter] = useState<string>("");
  const [ratingFilter, setRatingFilter] = useState<string>("");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const canView = can("reviews.view");
  const canModerate = can("reviews.moderate");

  useEffect(() => {
    let cancelled = false;

    async function loadBranches(): Promise<void> {
      try {
        const res = await fetchPublicBranches();
        if (!cancelled) {
          setBranches(res.data);
        }
      } catch {
        // Ignora error transitorio.
      }
    }

    void loadBranches();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!canView) {
      return;
    }

    let cancelled = false;

    async function loadReviews(): Promise<void> {
      try {
        const res = await fetchAdminReviews({
          status: statusFilter || undefined,
          branch_id: branchFilter ? Number(branchFilter) : undefined,
          rating: ratingFilter ? Number(ratingFilter) : undefined,
          page,
        });
        if (cancelled) {
          return;
        }
        setReviews(res.data);
        setMeta(res.meta);
        setErrorMessage(null);
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof BffError
              ? error.message
              : "No se pudieron cargar las reseñas.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadReviews();

    return () => {
      cancelled = true;
    };
  }, [canView, statusFilter, branchFilter, ratingFilter, page, reloadTick]);

  async function handleModerate(
    reviewId: number,
    nextStatus: ReviewModerationStatus,
  ): Promise<void> {
    setErrorMessage(null);
    try {
      await moderateReview(reviewId, nextStatus);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No fue posible actualizar la reseña.",
      );
    }
  }

  if (!canView) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        No tienes permisos para visualizar las reseñas de clientes.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Moderación de Reseñas
        </h1>
        <p className="text-sm text-muted-foreground">
          Aprueba o rechaza las opiniones enviadas desde el portal público antes
          de hacerlas visibles.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
        <select
          value={statusFilter}
          onChange={(event) => {
            setPage(1);
            setLoading(true);
            setStatusFilter(event.target.value);
          }}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="">Todos los estados</option>
          <option value="pending">Pendientes de revisión</option>
          <option value="approved">Aprobadas (visibles)</option>
          <option value="rejected">Rechazadas</option>
        </select>

        <select
          value={branchFilter}
          onChange={(event) => {
            setPage(1);
            setLoading(true);
            setBranchFilter(event.target.value);
          }}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="">Todas las sedes</option>
          {branches.map((branch) => (
            <option key={branch.id} value={String(branch.id)}>
              {branch.name}
            </option>
          ))}
        </select>

        <select
          value={ratingFilter}
          onChange={(event) => {
            setPage(1);
            setLoading(true);
            setRatingFilter(event.target.value);
          }}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="">Todas las calificaciones</option>
          <option value="5">5 estrellas</option>
          <option value="4">4 estrellas</option>
          <option value="3">3 estrellas</option>
          <option value="2">2 estrellas</option>
          <option value="1">1 estrella</option>
        </select>
      </div>

      {errorMessage && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Cargando reseñas...
        </div>
      ) : reviews.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No hay reseñas para los filtros seleccionados.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {reviews.map((review) => (
            <article
              key={review.id}
              className="flex flex-col justify-between rounded-xl border border-border bg-card p-5"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{review.customer_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {review.branch_name ?? "—"}
                      {review.customer_email
                        ? ` · ${review.customer_email}`
                        : ""}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      REVIEW_STATUS_BADGES[review.status]
                    }`}
                  >
                    {REVIEW_STATUS_LABELS[review.status]}
                  </span>
                </div>

                <div className="flex items-center gap-0.5 text-amber-400">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star
                      key={idx}
                      className={`h-4 w-4 ${
                        idx < review.rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-muted-foreground/30"
                      }`}
                    />
                  ))}
                </div>

                <p className="text-sm leading-relaxed text-muted-foreground">
                  “{review.comment}”
                </p>

                <p className="text-[11px] text-muted-foreground">
                  Enviada:{" "}
                  {review.created_at
                    ? new Date(review.created_at).toLocaleString("es-PE")
                    : "—"}
                  {review.moderated_by_name
                    ? ` · Moderada por ${review.moderated_by_name}`
                    : ""}
                </p>
              </div>

              {canModerate && (
                <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-border pt-3">
                  {review.status !== "approved" && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => void handleModerate(review.id, "approved")}
                    >
                      <Check className="mr-1 h-3.5 w-3.5" />
                      Aprobar
                    </Button>
                  )}
                  {review.status !== "rejected" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={() => void handleModerate(review.id, "rejected")}
                    >
                      <X className="mr-1 h-3.5 w-3.5" />
                      Rechazar
                    </Button>
                  )}
                  {review.status !== "pending" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void handleModerate(review.id, "pending")}
                    >
                      <RotateCcw className="mr-1 h-3.5 w-3.5" />
                      Pendiente
                    </Button>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {meta && meta.last_page > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Página {meta.current_page} de {meta.last_page} ({meta.total}{" "}
            reseñas)
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={meta.current_page <= 1}
              onClick={() => {
                setLoading(true);
                setPage((p) => Math.max(1, p - 1));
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
                setPage((p) => p + 1);
              }}
            >
              Siguiente
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
