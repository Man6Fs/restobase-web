"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Award,
  Building2,
  CalendarClock,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsDown,
  Flame,
  MapPin,
  MessageSquarePlus,
  ShoppingBag,
  Sparkles,
  Star,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BffError } from "@/lib/bff/client";
import { usePublicSite } from "../context/PublicSiteProvider";
import {
  fetchPublicReviews,
  submitPublicReview,
} from "../services/publicPortalService";
import type { PublicReviewItem } from "../types";
import { FOCUS_RING_CLASS } from "../utils/formatters";
import { getBranchCoverImage, PORTAL_MEDIA } from "../utils/media";
import { AccessibleDialog } from "./AccessibleDialog";
import { EditorialHeading } from "./EditorialHeading";

interface PromotionItem {
  badge?: string;
  title?: string;
  detail?: string;
}

interface FaqItem {
  q?: string;
  a?: string;
}

const MIN_REVIEW_CHARS = 10;

const EXPERIENCE_PILLARS = [
  {
    icon: Flame,
    title: "Pasión por el Fuego",
    fallbackDetail:
      "Cocina al momento con técnica precisa, brasas vivas y respeto por el punto exacto de cada corte y plato.",
  },
  {
    icon: Award,
    title: "Calidad Seleccionada",
    fallbackDetail:
      "Insumos frescos de temporada y trazabilidad diaria para garantizar el mismo estándar en cada sucursal.",
  },
  {
    icon: Users,
    title: "Hospitalidad Cercana",
    fallbackDetail:
      "Un equipo dedicado a que cada visita en salón, recojo o delivery se sienta cuidada de principio a fin.",
  },
  {
    icon: Sparkles,
    title: "Cocina en Evolución",
    fallbackDetail:
      "Recetas de origen reinterpretadas con creatividad y nuevas propuestas pensadas para compartir.",
  },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "CL";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function HomePortalView() {
  const { config, loading } = usePublicSite();
  const [reviews, setReviews] = useState<PublicReviewItem[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [averageRating, setAverageRating] = useState(0);
  const [reviewSlide, setReviewSlide] = useState(0);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  // Modal accesible para dejar reseña sin ensuciar la simetría del carrusel
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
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
        const response = await fetchPublicReviews();
        if (cancelled) {
          return;
        }
        setReviews(response.data);
        setAverageRating(response.meta.average_rating);
      } catch {
        // Mantiene estado actual ante fallo transitorio.
      } finally {
        if (!cancelled) {
          setReviewsLoading(false);
        }
      }
    }

    void loadReviews();

    return () => {
      cancelled = true;
    };
  }, []);

  const branches = config?.branches ?? [];
  const restaurantName = String(
    config?.settings.restaurant_name ?? "RestoBase",
  );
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

  const totalSeating = branches.reduce(
    (acc, b) => acc + (b.seating_capacity || 0),
    0,
  );

  // Paginación del carrusel en bloques de 3 tarjetas
  const reviewsPerPage = 3;
  const totalReviewPages = Math.max(
    1,
    Math.ceil(reviews.length / reviewsPerPage),
  );
  const safeSlide = reviewSlide % totalReviewPages;
  const visibleReviews = reviews.slice(
    safeSlide * reviewsPerPage,
    safeSlide * reviewsPerPage + reviewsPerPage,
  );

  const trimmedCommentLength = comment.trim().length;
  const commentNeedsMore =
    trimmedCommentLength > 0 && trimmedCommentLength < MIN_REVIEW_CHARS;

  async function handleReviewSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (!effectiveReviewBranchId) {
      return;
    }

    if (trimmedCommentLength < MIN_REVIEW_CHARS) {
      setReviewError(
        `Tu comentario debe tener al menos ${MIN_REVIEW_CHARS} caracteres.`,
      );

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
    <div>
      {/* 1. HERO FULL-BLEED INMERSIVO (100% axial centrado) */}
      <section className="relative flex min-h-[88vh] items-center justify-center overflow-hidden bg-[#0D0C0B] pt-24 pb-16">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={PORTAL_MEDIA.heroGrill}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#090807]/85 via-[#0D0C0B]/60 to-[#0D0C0B]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_25%,rgba(9,8,7,0.82)_100%)]"
        />

        <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center px-4 text-center sm:px-6">
          {/* Emblema / Cresta editorial */}
          <div className="mb-6 flex items-center gap-3 rounded-full border border-primary/40 bg-black/50 px-5 py-2 backdrop-blur-xs">
            <UtensilsCrossed
              className="h-4 w-4 text-primary"
              aria-hidden="true"
            />
            <span className="font-display text-xs font-bold uppercase tracking-[0.22em] text-primary">
              {restaurantName}
            </span>
          </div>

          <h1 className="font-display text-4xl font-bold uppercase tracking-[0.06em] text-balance text-[#F7F3EC] drop-shadow-sm sm:text-5xl lg:text-6xl lg:leading-[1.1]">
            {hero?.title ?? "Conquistamos Paladares"}
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#E3DDD2] sm:text-lg">
            {hero?.subtitle ??
              "Cocina contemporánea, fuego vivo y sabor de origen. Explora la carta de cada sucursal o asegura tu mesa hoy."}
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/carta"
              className={`inline-flex min-h-12 items-center gap-2.5 rounded-md bg-primary px-7 py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-primary-foreground shadow-lg transition-all hover:brightness-110 ${FOCUS_RING_CLASS}`}
            >
              <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
              <span>Ver nuestra carta</span>
            </Link>
            <Link
              href="/reservas"
              className={`inline-flex min-h-12 items-center gap-2.5 rounded-md border border-primary/75 bg-black/40 px-7 py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-[#F7F3EC] backdrop-blur-xs transition-colors hover:bg-primary/15 hover:text-primary ${FOCUS_RING_CLASS}`}
            >
              <CalendarClock
                className="h-4 w-4 text-primary"
                aria-hidden="true"
              />
              <span>Reservar mesa</span>
            </Link>
          </div>

          <a
            href="#sedes-destacadas"
            className={`mt-14 inline-flex flex-col items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-primary/85 transition-colors hover:text-primary ${FOCUS_RING_CLASS}`}
          >
            <span>Descubre más</span>
            <ChevronsDown
              className="h-4 w-4 animate-bounce"
              aria-hidden="true"
            />
          </a>
        </div>
      </section>

      {/* 2. NUESTRAS SEDES — TARJETAS FOTOGRÁFICAS LIMPIAS */}
      <section
        id="sedes-destacadas"
        className="border-t border-border/60 bg-[#0D0C0B] py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <EditorialHeading
            lead="Nuestras"
            accent="Sedes"
            subtitle="Cada sucursal conserva su propia atmósfera y carta vigente, compartiendo el mismo estándar de calidad en mesa y cocina."
          />

          {loading ? (
            <div
              aria-busy="true"
              className="mt-12 grid gap-6 md:grid-cols-2"
            >
              <div className="h-96 animate-pulse rounded-xl bg-muted" />
              <div className="h-96 animate-pulse rounded-xl bg-muted" />
            </div>
          ) : (
            <div className="mt-12 grid gap-7 md:grid-cols-2">
              {branches.map((branch, idx) => (
                <article
                  key={branch.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-lg transition-all hover:border-primary/45"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getBranchCoverImage(idx)}
                      alt={`Salón de ${branch.name}`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/25"
                    />
                    <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1 text-xs font-bold uppercase tracking-[0.12em] text-primary-foreground shadow-md">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{branch.city || "Perú"}</span>
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <h3 className="font-display text-xl font-bold uppercase tracking-[0.06em] text-primary">
                        {branch.name}
                      </h3>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {branch.address}. Descubre nuestra carta vigente,
                        especialidades y promociones de esta sede.
                      </p>
                    </div>

                    <div className="mt-6">
                      <Link
                        href={`/carta?sede=${encodeURIComponent(branch.slug)}`}
                        className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-primary/70 bg-transparent px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground ${FOCUS_RING_CLASS}`}
                      >
                        <span>Ver carta</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="mt-10 flex justify-center">
            <Link
              href="/sedes"
              className={`inline-flex min-h-12 items-center gap-2 rounded-md bg-primary px-7 py-3 text-xs font-bold uppercase tracking-[0.16em] text-primary-foreground shadow-md transition-all hover:brightness-110 ${FOCUS_RING_CLASS}`}
            >
              <Building2 className="h-4 w-4" aria-hidden="true" />
              <span>Conoce horarios y ubicación de nuestras sedes</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 3. LA EXPERIENCIA — 4 COLUMNAS ABIERTAS CON MEDALLONES DORADOS SOBRE TRAMA '+' */}
      <section className="public-cross-pattern border-t border-border/70 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <EditorialHeading
            lead="La Experiencia"
            accent={restaurantName}
            subtitle={
              experience?.subtitle ??
              "Más que un restaurante, un espacio dedicado a conquistar tu paladar en cada bocado."
            }
          />

          <div className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {EXPERIENCE_PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              const detailText =
                experienceHighlights[idx] ?? pillar.fallbackDetail;

              return (
                <div
                  key={pillar.title}
                  className="flex flex-col items-center text-center"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg ring-4 ring-primary/15">
                    <Icon className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <h3 className="font-display mt-5 text-base font-bold uppercase tracking-[0.08em] text-[#F7F3EC]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2.5 max-w-xs text-sm leading-relaxed text-muted-foreground">
                    {detailText}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mx-auto mt-14 max-w-3xl text-center">
            <p className="text-sm leading-relaxed text-[#D7CFC3] sm:text-base">
              En{" "}
              <strong className="font-semibold text-primary">
                {restaurantName}
              </strong>
              ,{" "}
              {story?.body ??
                "creemos que cada visita debe convertirse en un recuerdo memorable. Combinamos técnica culinaria, insumos seleccionados y un servicio atento en cada una de nuestras mesas."}
            </p>
            <div className="mt-8">
              <Link
                href="/nosotros"
                className={`inline-flex min-h-12 items-center gap-2 rounded-md border border-primary/75 px-7 py-3 text-xs font-bold uppercase tracking-[0.16em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground ${FOCUS_RING_CLASS}`}
              >
                <span>Conoce nuestra historia</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. SPLIT EDITORIAL 50/50 — ENCUENTRA TU LOCAL MÁS CERCANO */}
      <section className="border-t border-border/70 bg-[#141210] py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="overflow-hidden rounded-2xl border border-border shadow-2xl lg:col-span-6">
            <div className="relative aspect-[4/3] w-full bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={PORTAL_MEDIA.diningOverhead}
                alt={`Ambiente en salón de ${restaurantName}`}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/35 via-transparent to-transparent"
              />
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6 lg:pl-4">
            <EditorialHeading
              align="left"
              lead="Encuentra tu"
              accent="Local Más Cercano"
              subtitle="Contamos con ubicaciones estratégicas pensadas para almuerzos, cenas especiales, recojo rápido o delivery directo a tu mesa."
            />

            <div className="grid max-w-md grid-cols-2 gap-6 pt-2">
              <div className="flex items-start gap-3">
                <MapPin
                  className="mt-1 h-5 w-5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-display text-3xl font-bold tabular-nums text-[#F7F3EC]">
                    {branches.length || 2}
                  </p>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    Locales activos
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Users
                  className="mt-1 h-5 w-5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-display text-3xl font-bold tabular-nums text-[#F7F3EC]">
                    {totalSeating > 0 ? `${totalSeating}+` : "80+"}
                  </p>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    Aforo en salón
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/sedes"
                className={`inline-flex min-h-12 items-center gap-2 rounded-md bg-primary px-6 py-3 text-xs font-bold uppercase tracking-[0.16em] text-primary-foreground shadow-md transition-all hover:brightness-110 ${FOCUS_RING_CLASS}`}
              >
                <Building2 className="h-4 w-4" aria-hidden="true" />
                <span>Ver nuestras sedes</span>
              </Link>
              <Link
                href="/reservas"
                className={`inline-flex min-h-12 items-center gap-2 rounded-md border border-border px-6 py-3 text-xs font-bold uppercase tracking-[0.16em] text-[#F7F3EC] transition-colors hover:border-primary/70 hover:text-primary ${FOCUS_RING_CLASS}`}
              >
                <span>Reservar ahora</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Especiales vigentes del CMS (integración limpia sin romper estética) */}
      {promotions && promoItems.length > 0 && (
        <section className="border-t border-border/70 bg-[#0D0C0B] py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <EditorialHeading
              lead="Especiales de"
              accent="Temporada"
              subtitle={promotions.subtitle ?? undefined}
            />

            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {promoItems.map((promo, index) => (
                <article
                  key={index}
                  className="flex flex-col justify-between rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/45"
                >
                  <div>
                    {promo.badge && (
                      <span className="inline-block rounded-full border border-primary/40 bg-primary/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary">
                        {promo.badge}
                      </span>
                    )}
                    <h3 className="font-display mt-3 text-xl font-bold tracking-wide text-[#F7F3EC]">
                      {promo.title}
                    </h3>
                    <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted-foreground">
                      {promo.detail}
                    </p>
                  </div>
                  <div className="mt-5 border-t border-border pt-4">
                    <Link
                      href="/carta"
                      className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-primary hover:underline ${FOCUS_RING_CLASS}`}
                    >
                      <span>Pedir en carta</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. CLIENTES FELICES — CARRUSEL SIMÉTRICO DE 3 TARJETAS + MODAL ACCESIBLE */}
      <section className="border-t border-border/70 bg-[#0D0C0B] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <EditorialHeading
            lead="Clientes"
            accent="Felices"
            subtitle={
              reviews.length > 0
                ? `Calificación promedio ${averageRating.toFixed(1)} de 5 basada en ${reviews.length} opiniones verificadas.`
                : "Lo que dicen nuestros comensales sobre su experiencia en mesa."
            }
          />

          <div className="relative mt-12">
            {reviewsLoading ? (
              <div
                aria-busy="true"
                className="grid gap-6 md:grid-cols-3"
              >
                <div className="h-64 animate-pulse rounded-xl bg-muted" />
                <div className="h-64 animate-pulse rounded-xl bg-muted" />
                <div className="h-64 animate-pulse rounded-xl bg-muted" />
              </div>
            ) : reviews.length === 0 ? (
              <div className="mx-auto max-w-xl rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
                Aún no hay comentarios publicados. Sé el primero en compartir tu
                experiencia con nosotros.
              </div>
            ) : (
              <div className="flex items-center gap-4">
                {totalReviewPages > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setReviewSlide(
                        (prev) =>
                          (prev - 1 + totalReviewPages) % totalReviewPages,
                      )
                    }
                    aria-label="Ver reseñas anteriores"
                    className={`hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md transition-transform hover:scale-105 md:inline-flex ${FOCUS_RING_CLASS}`}
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                )}

                <div className="grid flex-1 gap-6 md:grid-cols-3">
                  {visibleReviews.map((review) => (
                    <article
                      key={review.id}
                      className="flex flex-col items-center justify-between rounded-xl border border-border bg-card px-6 py-8 text-center shadow-sm"
                    >
                      <div className="flex flex-col items-center">
                        <div
                          aria-label={`Calificación: ${review.rating} de 5 estrellas`}
                          className="flex items-center gap-1 text-primary"
                        >
                          {Array.from({ length: 5 }).map((_, idx) => (
                            <Star
                              key={idx}
                              aria-hidden="true"
                              className={`h-4 w-4 ${
                                idx < review.rating
                                  ? "fill-primary text-primary"
                                  : "text-muted-foreground/30"
                              }`}
                            />
                          ))}
                        </div>

                        <span
                          aria-hidden="true"
                          className="font-display mt-3 block text-2xl leading-none font-bold text-primary/80 select-none"
                        >
                          “
                        </span>

                        <p className="mt-3 text-sm leading-relaxed italic text-[#EAE3D8]">
                          {review.comment}
                        </p>
                      </div>

                      <div className="mt-7 flex items-center gap-3 text-left">
                        <div
                          aria-hidden="true"
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#881D23] text-xs font-bold text-[#FAF6EF] ring-2 ring-primary"
                        >
                          {getInitials(review.customer_name)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-display truncate text-xs font-bold uppercase tracking-[0.08em] text-[#F7F3EC]">
                            {review.customer_name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {review.branch_name ?? "Cliente verificado"}
                          </p>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>

                {totalReviewPages > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setReviewSlide((prev) => (prev + 1) % totalReviewPages)
                    }
                    aria-label="Ver siguientes reseñas"
                    className={`hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md transition-transform hover:scale-105 md:inline-flex ${FOCUS_RING_CLASS}`}
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            {totalReviewPages > 1 && (
              <div className="mt-7 flex items-center justify-center gap-2">
                {Array.from({ length: totalReviewPages }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Ir al grupo de reseñas ${idx + 1}`}
                    aria-current={safeSlide === idx ? "true" : undefined}
                    onClick={() => setReviewSlide(idx)}
                    className={`h-2 rounded-full transition-all ${FOCUS_RING_CLASS} ${
                      safeSlide === idx
                        ? "w-8 bg-primary"
                        : "w-4 bg-border hover:bg-muted-foreground"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => {
                setReviewFeedback(null);
                setReviewError(null);
                setReviewModalOpen(true);
              }}
              className={`inline-flex min-h-11 items-center gap-2 rounded-md border border-primary/70 px-6 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground ${FOCUS_RING_CLASS}`}
            >
              <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
              <span>Compartir tu experiencia</span>
            </button>
          </div>
        </div>
      </section>

      {/* Preguntas Frecuentes (compacto oscuro si existen en CMS) */}
      {faq && faqItems.length > 0 && (
        <section className="border-t border-border/70 bg-[#12110F] py-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <EditorialHeading
              lead="Preguntas"
              accent="Frecuentes"
              subtitle={faq.subtitle ?? undefined}
            />

            <div className="mt-10 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
              {faqItems.map((entry, idx) => {
                const isOpen = openFaqIndex === idx;
                const panelId = `home-faq-panel-${idx}`;

                return (
                  <div key={idx}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className={`flex min-h-14 w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-[#F7F3EC] transition-colors hover:bg-accent/50 ${FOCUS_RING_CLASS}`}
                    >
                      <span>{entry.q}</span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-4 w-4 shrink-0 text-primary transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div
                        id={panelId}
                        className="px-6 pb-5 text-sm leading-relaxed text-muted-foreground"
                      >
                        <p className="max-w-prose">{entry.a}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 6. BANDA PRE-FOOTER CARMESÍ TEXTURIZADA — CLÍMAX COMERCIAL */}
      <section className="public-crimson-band border-t border-white/10 py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold uppercase tracking-[0.06em] text-[#FAF6EF] sm:text-4xl">
            ¿Listo para disfrutar?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#F5E6E7] sm:text-base">
            Elige tu sede favorita, personaliza tus platos en línea o reserva tu
            mesa para vivir la experiencia {restaurantName}.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/carta"
              className="inline-flex min-h-12 items-center gap-2 rounded-md bg-primary px-7 py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-primary-foreground shadow-lg transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#881D23]"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>Pide ahora</span>
            </Link>
            <Link
              href="/reservas"
              className="inline-flex min-h-12 items-center gap-2 rounded-md border border-white/80 bg-transparent px-7 py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#881D23]"
            >
              <CalendarClock className="h-4 w-4" aria-hidden="true" />
              <span>Reservar mesa</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Modal accesible para enviar reseña */}
      <AccessibleDialog
        open={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        labelledBy="review-modal-title"
        variant="modal"
      >
        <div className="flex items-center justify-between border-b border-border bg-muted px-6 py-4">
          <div>
            <h2
              id="review-modal-title"
              className="font-display text-lg font-bold uppercase tracking-wide text-[#F7F3EC]"
            >
              Comparte tu experiencia
            </h2>
            <p className="text-xs text-muted-foreground">
              Los comentarios se publican tras una verificación rápida.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReviewModalOpen(false)}
            aria-label="Cerrar formulario de reseña"
            className={`inline-flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground ${FOCUS_RING_CLASS}`}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {reviewFeedback && (
            <div
              role="status"
              aria-live="polite"
              className="mb-4 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs font-medium text-emerald-300"
            >
              {reviewFeedback}
            </div>
          )}

          {reviewError && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-destructive/40 bg-destructive/15 px-4 py-3 text-xs font-medium text-[#FCA5A5]"
            >
              {reviewError}
            </div>
          )}

          <form
            onSubmit={(event) => void handleReviewSubmit(event)}
            className="space-y-4"
          >
            <div className="space-y-1">
              <label
                htmlFor="review-branch-select"
                className="text-xs font-semibold text-foreground"
              >
                Sede visitada *
              </label>
              <select
                id="review-branch-select"
                required
                value={effectiveReviewBranchId}
                onChange={(event) => setReviewBranchId(event.target.value)}
                className={`min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
              >
                {branches.map((branch) => (
                  <option key={branch.id} value={String(branch.id)}>
                    {branch.name}
                  </option>
                ))}
              </select>
            </div>

            <fieldset className="space-y-1">
              <legend className="text-xs font-semibold text-foreground">
                Calificación ({rating} de 5 estrellas)
              </legend>
              <div
                role="radiogroup"
                aria-label="Seleccionar calificación de 1 a 5 estrellas"
                className="flex gap-1"
              >
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={rating === value}
                    aria-label={`${value} ${value === 1 ? "estrella" : "estrellas"}`}
                    onClick={() => setRating(value)}
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-md hover:bg-accent ${FOCUS_RING_CLASS}`}
                  >
                    <Star
                      aria-hidden="true"
                      className={`h-5 w-5 ${
                        value <= rating
                          ? "fill-primary text-primary"
                          : "text-muted-foreground/40"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="space-y-1">
              <label
                htmlFor="review-customer-name"
                className="text-xs font-semibold text-foreground"
              >
                Tu nombre *
              </label>
              <input
                id="review-customer-name"
                type="text"
                required
                minLength={2}
                autoComplete="name"
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                placeholder="Ej. Carlos Mendoza"
                className={`min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="review-customer-email"
                className="text-xs font-semibold text-foreground"
              >
                Correo electrónico (opcional)
              </label>
              <input
                id="review-customer-email"
                type="email"
                autoComplete="email"
                value={customerEmail}
                onChange={(event) => setCustomerEmail(event.target.value)}
                placeholder="nombre@correo.com"
                className={`min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="review-comment"
                  className="text-xs font-semibold text-foreground"
                >
                  Tu comentario *
                </label>
                <span
                  id="review-comment-hint"
                  className={`text-xs tabular-nums ${
                    commentNeedsMore
                      ? "font-medium text-[#FCA5A5]"
                      : "text-muted-foreground"
                  }`}
                >
                  {trimmedCommentLength}/{MIN_REVIEW_CHARS} mín.
                </span>
              </div>
              <textarea
                id="review-comment"
                rows={3}
                required
                minLength={MIN_REVIEW_CHARS}
                aria-describedby="review-comment-hint"
                aria-invalid={commentNeedsMore}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Cuéntanos qué plato probaste y cómo fue el servicio..."
                className={`w-full rounded-md border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
              />
            </div>

            <Button
              type="submit"
              className="min-h-11 w-full rounded-md text-xs font-bold uppercase tracking-[0.14em]"
              disabled={submittingReview || !effectiveReviewBranchId}
            >
              {submittingReview ? "Enviando..." : "Enviar reseña"}
            </Button>
          </form>
        </div>
      </AccessibleDialog>
    </div>
  );
}
