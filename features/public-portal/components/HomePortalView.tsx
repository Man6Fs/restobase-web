"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight,
  ChevronDown,
  MapPin,
  Sparkles,
  Star,
  Store,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BffError } from "@/lib/bff/client";
import { usePublicSite } from "../context/PublicSiteProvider";
import {
  fetchPublicReviews,
  submitPublicReview,
} from "../services/publicPortalService";
import type { PublicReviewItem } from "../types";

interface PromotionItem {
  badge?: string;
  title?: string;
  detail?: string;
}

interface FaqItem {
  q?: string;
  a?: string;
}

export function HomePortalView() {
  const { config, loading } = usePublicSite();
  const [reviews, setReviews] = useState<PublicReviewItem[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [reviewBranchFilter, setReviewBranchFilter] = useState<string>("");
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const [reviewBranchId, setReviewBranchId] = useState<string>("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadReviews(): Promise<void> {
      try {
        const response = await fetchPublicReviews(
          reviewBranchFilter ? Number(reviewBranchFilter) : undefined,
        );
        if (cancelled) {
          return;
        }
        setReviews(response.data);
        setAverageRating(response.meta.average_rating);
      } catch {
        // Mantiene estado vacío en caso de fallo transitorio.
      }
    }

    void loadReviews();

    return () => {
      cancelled = true;
    };
  }, [reviewBranchFilter]);

  const branches = config?.branches ?? [];
  const effectiveReviewBranchId =
    reviewBranchId || (branches[0] ? String(branches[0].id) : "");

  const hero = config?.sections.hero;
  const story = config?.sections.story;
  const experience = config?.sections.experience;
  const promotions = config?.sections.promotions;
  const faq = config?.sections.faq;

  const experienceHighlights = Array.isArray(experience?.extra_data?.highlights)
    ? (experience.extra_data.highlights as string[])
    : [];

  const promoItems = Array.isArray(promotions?.extra_data?.items)
    ? (promotions.extra_data.items as PromotionItem[])
    : [];

  const faqItems = Array.isArray(faq?.extra_data?.questions)
    ? (faq.extra_data.questions as FaqItem[])
    : [];

  async function handleReviewSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (!effectiveReviewBranchId) {
      return;
    }

    setReviewError(null);
    setReviewFeedback(null);
    setSubmittingReview(true);

    try {
      const response = await submitPublicReview({
        branch_id: Number(effectiveReviewBranchId),
        customer_name: customerName.trim(),
        customer_email: customerEmail.trim() || null,
        rating,
        comment: comment.trim(),
      });

      setReviewFeedback(response.message);
      setCustomerName("");
      setCustomerEmail("");
      setRating(5);
      setComment("");
    } catch (error) {
      setReviewError(
        error instanceof BffError
          ? error.message
          : "No fue posible enviar tu comentario.",
      );
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <div className="space-y-16 pb-16">
      {/* Hero */}
      <section className="border-b border-border bg-gradient-to-b from-muted/60 to-background">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="max-w-3xl space-y-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span>
                {String(
                  config?.settings.restaurant_name ?? "RestoBase",
                )}{" "}
                · Experiencia gastronómica
              </span>
            </span>

            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
              {hero?.title ?? "Cocina honesta, fuego vivo y sabor de origen"}
            </h1>

            <p className="text-lg text-muted-foreground">
              {hero?.subtitle ??
                "Descubre nuestra carta por sucursal y realiza tu pedido en minutos."}
            </p>

            {hero?.body && (
              <p className="text-sm text-muted-foreground">{hero.body}</p>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/carta"
                className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                <span>Explorar la Carta</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/sedes"
                className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-5 py-2.5 text-sm font-semibold hover:bg-accent"
              >
                <span>Ver Sedes y Horarios</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Sedes y acceso rápido a cada carta */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              Elige tu sede más cercana
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Cada sucursal cuenta con su propia carta, disponibilidad y canales
              de atención.
            </p>
          </div>
          <Link
            href="/sedes"
            className="text-sm font-medium text-primary hover:underline"
          >
            Ver detalle de todas las sedes →
          </Link>
        </div>

        {loading ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Cargando sedes disponibles...
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {branches.map((branch) => (
              <div
                key={branch.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-xs"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Store className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">{branch.name}</h3>
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5" />
                        <span>
                          {branch.address}
                          {branch.city ? `, ${branch.city}` : ""}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1 text-xs text-muted-foreground">
                    {Object.entries(branch.opening_hours ?? {}).map(
                      ([dayLabel, hours]) => (
                        <p key={dayLabel}>
                          <span className="font-medium text-foreground">
                            {dayLabel}:
                          </span>{" "}
                          {hours}
                        </p>
                      ),
                    )}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
                  <Link
                    href={`/carta?sede=${encodeURIComponent(branch.slug)}`}
                    className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
                  >
                    <span>Ver carta y pedir</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  {branch.map_url && (
                    <a
                      href={branch.map_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center rounded-md border border-border px-3.5 py-2 text-xs font-medium hover:bg-accent"
                    >
                      Cómo llegar
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Experiencia e Historia */}
      {(experience || story) && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-2">
            {experience && (
              <div className="rounded-2xl border border-border bg-card p-8">
                <p className="text-xs font-semibold uppercase text-primary">
                  La experiencia
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight">
                  {experience.title}
                </h2>
                {experience.subtitle && (
                  <p className="mt-2 text-sm font-medium text-muted-foreground">
                    {experience.subtitle}
                  </p>
                )}
                {experience.body && (
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {experience.body}
                  </p>
                )}
                {experienceHighlights.length > 0 && (
                  <ul className="mt-5 space-y-2 text-sm">
                    {experienceHighlights.map((highlight) => (
                      <li key={highlight} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {story && (
              <div className="flex flex-col justify-between rounded-2xl border border-border bg-muted/40 p-8">
                <div>
                  <p className="text-xs font-semibold uppercase text-primary">
                    Nuestra esencia
                  </p>
                  <h2 className="mt-2 text-2xl font-bold tracking-tight">
                    {story.title}
                  </h2>
                  {story.subtitle && (
                    <p className="mt-2 text-sm font-medium text-muted-foreground">
                      {story.subtitle}
                    </p>
                  )}
                  {story.body && (
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {story.body}
                    </p>
                  )}
                </div>
                <div className="mt-6">
                  <Link
                    href="/nosotros"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                  >
                    <span>Conoce nuestra historia completa y equipo</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Promociones */}
      {promotions && promoItems.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight">
              {promotions.title}
            </h2>
            {promotions.subtitle && (
              <p className="mt-1 text-sm text-muted-foreground">
                {promotions.subtitle}
              </p>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {promoItems.map((promo, index) => (
              <div
                key={index}
                className="rounded-xl border border-border bg-card p-6"
              >
                {promo.badge && (
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                    {promo.badge}
                  </span>
                )}
                <h3 className="mt-3 text-lg font-semibold">{promo.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {promo.detail}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Reseñas de clientes + Formulario con moderación */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">
                  Opiniones de nuestros clientes
                </h2>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  <span className="font-semibold text-foreground">
                    {averageRating.toFixed(1)}
                  </span>
                  <span>({reviews.length} comentarios verificados)</span>
                </p>
              </div>

              <select
                value={reviewBranchFilter}
                onChange={(event) => setReviewBranchFilter(event.target.value)}
                className="rounded-md border border-input bg-background px-3 py-1.5 text-xs"
              >
                <option value="">Todas las sedes</option>
                {branches.map((branch) => (
                  <option key={branch.id} value={String(branch.id)}>
                    {branch.name}
                  </option>
                ))}
              </select>
            </div>

            {reviews.length === 0 ? (
              <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
                Aún no hay comentarios publicados para esta sede. ¡Sé el primero
                en contar tu experiencia!
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {reviews.map((review) => (
                  <article
                    key={review.id}
                    className="rounded-xl border border-border bg-card p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold">
                        {review.customer_name}
                      </p>
                      <div className="flex items-center gap-0.5 text-amber-400">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`h-3.5 w-3.5 ${
                              idx < review.rating
                                ? "fill-amber-400 text-amber-400"
                                : "text-muted-foreground/30"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    {review.branch_name && (
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {review.branch_name}
                      </p>
                    )}
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      “{review.comment}”
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 lg:col-span-5">
            <h3 className="text-lg font-semibold">Comparte tu experiencia</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Tu opinión nos ayuda a mejorar. Los comentarios pasan por una
              verificación rápida antes de publicarse.
            </p>

            {reviewFeedback && (
              <div className="mt-4 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-400">
                {reviewFeedback}
              </div>
            )}

            {reviewError && (
              <div className="mt-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {reviewError}
              </div>
            )}

            <form
              onSubmit={(event) => void handleReviewSubmit(event)}
              className="mt-4 space-y-3.5"
            >
              <div className="space-y-1">
                <label className="text-xs font-medium">Sede visitada</label>
                <select
                  required
                  value={effectiveReviewBranchId}
                  onChange={(event) => setReviewBranchId(event.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {branches.map((branch) => (
                    <option key={branch.id} value={String(branch.id)}>
                      {branch.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium">Calificación</label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      className="rounded p-1 hover:bg-accent"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          value <= rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-muted-foreground/40"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                required
                minLength={2}
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                placeholder="Tu nombre *"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />

              <input
                type="email"
                value={customerEmail}
                onChange={(event) => setCustomerEmail(event.target.value)}
                placeholder="Correo electrónico (opcional)"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />

              <textarea
                rows={3}
                required
                minLength={10}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Cuéntanos qué plato probaste y cómo fue la atención *"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />

              <Button
                type="submit"
                className="w-full"
                disabled={submittingReview || !effectiveReviewBranchId}
              >
                {submittingReview ? "Enviando..." : "Enviar reseña"}
              </Button>
            </form>
          </div>
        </div>
      </section>

      {/* Preguntas frecuentes */}
      {faq && faqItems.length > 0 && (
        <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 text-center">
            <h2 className="text-2xl font-bold tracking-tight">{faq.title}</h2>
            {faq.subtitle && (
              <p className="mt-1 text-sm text-muted-foreground">
                {faq.subtitle}
              </p>
            )}
          </div>

          <div className="divide-y divide-border rounded-2xl border border-border bg-card">
            {faqItems.map((entry, idx) => {
              const isOpen = openFaqIndex === idx;

              return (
                <div key={idx} className="p-5">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold"
                  >
                    <span>{entry.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                      {entry.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
