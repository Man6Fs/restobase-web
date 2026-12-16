"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Minus,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Store,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BffError } from "@/lib/bff/client";
import { useCart, type AddToCartInput } from "../context/CartProvider";
import { usePublicSite } from "../context/PublicSiteProvider";
import { fetchPublicBranchMenu } from "../services/publicPortalService";
import type {
  CartModifierSelection,
  PublicBranchMenuData,
  PublicMenuItem,
} from "../types";
import { FOCUS_RING_CLASS, formatCurrency } from "../utils/formatters";
import { AccessibleDialog } from "./AccessibleDialog";

const TAG_LABELS: Record<string, string> = {
  recomendado: "Recomendado",
  vegetariano: "Vegetariano",
  vegano: "Vegano",
  sin_gluten: "Sin gluten",
  picante: "Picante",
};

const TAG_STYLES: Record<string, string> = {
  recomendado:
    "border border-primary/25 bg-primary/10 text-primary",
  vegetariano:
    "border border-lime-800/20 bg-lime-900/10 text-lime-900 dark:border-lime-400/25 dark:bg-lime-400/15 dark:text-lime-200",
  vegano:
    "border border-emerald-800/20 bg-emerald-900/10 text-emerald-900 dark:border-emerald-400/25 dark:bg-emerald-400/15 dark:text-emerald-200",
  sin_gluten:
    "border border-amber-800/20 bg-amber-900/10 text-amber-900 dark:border-amber-400/25 dark:bg-amber-400/15 dark:text-amber-200",
  picante:
    "border border-red-800/20 bg-red-900/10 text-red-900 dark:border-red-400/25 dark:bg-red-400/15 dark:text-red-200",
};

const CATEGORY_ART_PALETTES = [
  "from-[#F5E4D3] via-[#EFE0CE] to-[#E6CEB8] text-[#7A2D18] dark:from-[#36221A] dark:via-[#2C1D17] dark:to-[#241813] dark:text-[#F09A7E]",
  "from-[#EFEAD8] via-[#E8E1CA] to-[#DDD4B8] text-[#5B4A1E] dark:from-[#2D2719] dark:via-[#252016] dark:to-[#1E1A12] dark:text-[#E8C574]",
  "from-[#E8ECE0] via-[#DFE5D5] to-[#D2DBC5] text-[#355124] dark:from-[#1E291B] dark:via-[#192217] dark:to-[#141B12] dark:text-[#B4D49B]",
  "from-[#F0E3DD] via-[#E8D7CF] to-[#DEC7BC] text-[#6B2D24] dark:from-[#311F1D] dark:via-[#281A18] dark:to-[#201413] dark:text-[#EA9B90]",
];

interface PendingBranchSwitchState {
  currentBranchName: string;
  input: AddToCartInput;
}

export function BranchMenuView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { config } = usePublicSite();
  const { addItem, setDrawerOpen } = useCart();

  const branches = config?.branches ?? [];
  const querySlug = searchParams.get("sede");
  const [manualSlug, setManualSlug] = useState<string | null>(null);
  const activeSlug = manualSlug ?? querySlug ?? branches[0]?.slug ?? "";

  const [menuData, setMenuData] = useState<PublicBranchMenuData | null>(null);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategorySlug, setActiveCategorySlug] = useState<string>("all");
  const [activeTag, setActiveTag] = useState<string>("all");
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  const [selectedItem, setSelectedItem] = useState<PublicMenuItem | null>(null);
  const [selectedOptionIds, setSelectedOptionIds] = useState<number[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [itemNotes, setItemNotes] = useState("");
  const [modalError, setModalError] = useState<string | null>(null);

  const [pendingBranchSwitch, setPendingBranchSwitch] =
    useState<PendingBranchSwitchState | null>(null);

  useEffect(() => {
    if (!activeSlug) {
      return;
    }

    let cancelled = false;

    async function loadMenu(): Promise<void> {
      try {
        const response = await fetchPublicBranchMenu(activeSlug);
        if (cancelled) {
          return;
        }
        setMenuData(response.data);
        setMenuError(null);
      } catch (error) {
        if (!cancelled) {
          setMenuError(
            error instanceof BffError
              ? error.message
              : "No fue posible cargar la carta de esta sede.",
          );
        }
      }
    }

    void loadMenu();

    return () => {
      cancelled = true;
    };
  }, [activeSlug, reloadTick]);

  const isLoadingMenu =
    Boolean(activeSlug) && !menuError && menuData?.branch.slug !== activeSlug;

  const filteredCategories = useMemo(() => {
    if (!menuData) {
      return [];
    }

    const normalizedSearch = searchTerm.trim().toLowerCase();

    return menuData.categories
      .filter(
        (cat) =>
          activeCategorySlug === "all" || cat.slug === activeCategorySlug,
      )
      .map((cat) => ({
        ...cat,
        items: cat.items.filter((item) => {
          const matchesSearch =
            !normalizedSearch ||
            item.name.toLowerCase().includes(normalizedSearch) ||
            (item.short_description ?? "")
              .toLowerCase()
              .includes(normalizedSearch);

          const matchesTag =
            activeTag === "all" || item.dietary_tags.includes(activeTag);

          return matchesSearch && matchesTag;
        }),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [menuData, searchTerm, activeCategorySlug, activeTag]);

  function handleSelectBranch(slug: string): void {
    setManualSlug(slug);
    setActiveCategorySlug("all");
    setBannerNotice(null);
    setMenuError(null);
    router.replace(`/carta?sede=${encodeURIComponent(slug)}`, {
      scroll: false,
    });
  }

  function openItemConfigurator(item: PublicMenuItem): void {
    const defaultOptionIds = item.modifier_groups.reduce<number[]>(
      (acc, group) => {
        if (
          group.is_required &&
          group.selection_type === "single" &&
          group.options[0]
        ) {
          return [...acc, group.options[0].id];
        }

        return acc;
      },
      [],
    );

    setSelectedItem(item);
    setSelectedOptionIds(defaultOptionIds);
    setQuantity(1);
    setItemNotes("");
    setModalError(null);
  }

  function handleToggleOption(
    groupId: number,
    optionId: number,
    selectionType: "single" | "multiple",
    maxSelections: number,
  ): void {
    if (!selectedItem) {
      return;
    }

    const group = selectedItem.modifier_groups.find((g) => g.id === groupId);
    if (!group) {
      return;
    }

    const groupOptionIds = group.options.map((o) => o.id);

    setSelectedOptionIds((prev) => {
      if (selectionType === "single") {
        const withoutGroup = prev.filter((id) => !groupOptionIds.includes(id));

        return [...withoutGroup, optionId];
      }

      if (prev.includes(optionId)) {
        return prev.filter((id) => id !== optionId);
      }

      const currentInGroup = prev.filter((id) => groupOptionIds.includes(id));
      if (currentInGroup.length >= maxSelections) {
        return prev;
      }

      return [...prev, optionId];
    });
  }

  function handleConfirmAddToCart(): void {
    if (!selectedItem || !menuData) {
      return;
    }

    const selections: CartModifierSelection[] = [];

    for (const group of selectedItem.modifier_groups) {
      const chosenInGroup = group.options.filter((opt) =>
        selectedOptionIds.includes(opt.id),
      );
      const effectiveMin = group.is_required
        ? Math.max(1, group.min_selections)
        : group.min_selections;

      if (group.is_required && chosenInGroup.length < effectiveMin) {
        setModalError(
          `Debes seleccionar al menos ${effectiveMin} opción en "${group.name}".`,
        );

        return;
      }

      if (chosenInGroup.length > group.max_selections) {
        setModalError(
          `Solo puedes elegir hasta ${group.max_selections} opción(es) en "${group.name}".`,
        );

        return;
      }

      for (const option of chosenInGroup) {
        selections.push({
          group_id: group.id,
          group_name: group.name,
          option_id: option.id,
          option_name: option.name,
          price_adjustment: option.price_adjustment,
        });
      }
    }

    const cartInput: AddToCartInput = {
      branch: {
        id: menuData.branch.id,
        name: menuData.branch.name,
        slug: menuData.branch.slug,
        whatsapp_number: menuData.branch.whatsapp_number,
        delivery_enabled: menuData.branch.delivery_enabled,
        pickup_enabled: menuData.branch.pickup_enabled,
        whatsapp_checkout_enabled: menuData.checkout.whatsapp_enabled,
        gateway_checkout_enabled: menuData.checkout.gateway_enabled,
      },
      currencySymbol: menuData.checkout.currency_symbol,
      menuItemId: selectedItem.id,
      sku: selectedItem.sku,
      name: selectedItem.name,
      unitPrice: selectedItem.price,
      quantity,
      modifiers: selections,
      notes: itemNotes,
      replaceBranchIfDifferent: false,
    };

    const result = addItem(cartInput);

    if (result.requiresBranchConfirmation) {
      setSelectedItem(null);
      setPendingBranchSwitch({
        currentBranchName: result.currentBranchName ?? "otra sede",
        input: { ...cartInput, replaceBranchIfDifferent: true },
      });

      return;
    }

    setSelectedItem(null);
    setBannerNotice(`"${selectedItem.name}" agregado a tu pedido.`);
    setDrawerOpen(true);
  }

  function handleConfirmBranchReplacement(): void {
    if (!pendingBranchSwitch) {
      return;
    }

    addItem(pendingBranchSwitch.input);
    setBannerNotice(
      `Actualizamos tu carrito para la sede ${pendingBranchSwitch.input.branch.name}.`,
    );
    setPendingBranchSwitch(null);
    setDrawerOpen(true);
  }

  const modalUnitTotal = useMemo(() => {
    if (!selectedItem) {
      return 0;
    }

    const extras = selectedItem.modifier_groups.reduce((sum, group) => {
      const groupSum = group.options
        .filter((o) => selectedOptionIds.includes(o.id))
        .reduce((acc, o) => acc + o.price_adjustment, 0);

      return sum + groupSum;
    }, 0);

    return Math.round((selectedItem.price + extras) * quantity * 100) / 100;
  }, [selectedItem, selectedOptionIds, quantity]);

  const currencySymbol = menuData?.checkout.currency_symbol ?? "S/";
  const hasActiveFilters =
    searchTerm.trim() !== "" ||
    activeCategorySlug !== "all" ||
    activeTag !== "all";

  return (
    <div>
      {/* Cabecera atmosférica de Carta */}
      <section className="public-hero-surface border-b border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-10 sm:px-6 md:flex-row md:items-end md:justify-between lg:px-8">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Carta por sucursal
            </p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Carta Digital
            </h1>
            <p className="max-w-prose text-sm text-muted-foreground">
              Selecciona tu sucursal para consultar precios vigentes, stock del
              día y personalizar tu pedido.
            </p>
          </div>

          <div
            role="group"
            aria-label="Seleccionar sucursal"
            className="flex flex-wrap gap-2"
          >
            {branches.map((branch) => {
              const isSelected = branch.slug === activeSlug;

              return (
                <button
                  key={branch.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectBranch(branch.slug)}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all ${FOCUS_RING_CLASS} ${
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "border-border bg-card text-foreground hover:border-primary/40 hover:bg-accent"
                  }`}
                >
                  <Store className="h-4 w-4" aria-hidden="true" />
                  <span>{branch.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        {bannerNotice && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-3 rounded-xl border border-emerald-600/30 bg-emerald-600/10 px-4 py-3 text-sm font-medium text-emerald-800 dark:text-emerald-300"
          >
            <span>{bannerNotice}</span>
            <button
              type="button"
              onClick={() => setBannerNotice(null)}
              aria-label="Cerrar aviso"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-emerald-600/15 ${FOCUS_RING_CLASS}`}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {menuData && (
          <div className="grid gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs sm:grid-cols-12">
            <div className="relative sm:col-span-6">
              <label htmlFor="menu-search-input" className="sr-only">
                Buscar plato o bebida
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              />
              <input
                id="menu-search-input"
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Buscar plato, entrada o bebida..."
                className={`min-h-11 w-full rounded-xl border border-input bg-background py-2 pr-3 pl-10 text-sm ${FOCUS_RING_CLASS}`}
              />
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="menu-category-filter" className="sr-only">
                Filtrar por categoría
              </label>
              <select
                id="menu-category-filter"
                value={activeCategorySlug}
                onChange={(event) => setActiveCategorySlug(event.target.value)}
                className={`min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
              >
                <option value="all">Todas las categorías</option>
                {menuData.categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="menu-tag-filter" className="sr-only">
                Filtrar por preferencia alimentaria
              </label>
              <select
                id="menu-tag-filter"
                value={activeTag}
                onChange={(event) => setActiveTag(event.target.value)}
                className={`min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
              >
                <option value="all">Todas las preferencias</option>
                {Object.entries(TAG_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {menuError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-5 text-sm text-destructive"
          >
            <span>{menuError}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setMenuError(null);
                setReloadTick((prev) => prev + 1);
              }}
            >
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Reintentar
            </Button>
          </div>
        )}

        {isLoadingMenu ? (
          <div
            aria-busy="true"
            className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-2xl border border-border bg-card"
              >
                <div className="aspect-[16/10] animate-pulse bg-muted" />
                <div className="space-y-3 p-5">
                  <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
                  <div className="h-4 w-full animate-pulse rounded bg-muted" />
                  <div className="h-11 w-full animate-pulse rounded-xl bg-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-14 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-primary">
              <Search className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="font-display text-lg font-bold">
              No encontramos platos con los filtros actuales
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Prueba quitando algún filtro o explorando otra categoría de la
              carta.
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                className="mt-4 min-h-11 rounded-xl"
                onClick={() => {
                  setSearchTerm("");
                  setActiveCategorySlug("all");
                  setActiveTag("all");
                }}
              >
                Limpiar filtros
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-12">
            {filteredCategories.map((category, categoryIdx) => {
              const artPalette =
                CATEGORY_ART_PALETTES[
                  categoryIdx % CATEGORY_ART_PALETTES.length
                ];

              return (
                <section key={category.id} className="space-y-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-3">
                    <div>
                      <h2 className="text-2xl font-bold tracking-tight">
                        {category.name}
                      </h2>
                      {category.description && (
                        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
                          {category.description}
                        </p>
                      )}
                    </div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {category.items.length}{" "}
                      {category.items.length === 1 ? "opción" : "opciones"}
                    </span>
                  </div>

                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {category.items.map((item) => (
                      <article
                        key={item.id}
                        className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-all hover:border-primary/40 hover:shadow-md"
                      >
                        <div className="relative aspect-[16/10] w-full overflow-hidden">
                          {item.image_url ? (
                            <>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={item.image_url}
                                alt={item.name}
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/25"
                              />
                            </>
                          ) : (
                            <div
                              className={`public-pattern-subtle relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-br p-5 text-center ${artPalette}`}
                            >
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-3 rounded-xl border border-current/15"
                              />
                              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-current/25 bg-card/75 shadow-2xs">
                                <UtensilsCrossed
                                  className="h-5 w-5"
                                  aria-hidden="true"
                                />
                              </div>
                              <p className="font-display mt-2.5 text-sm font-bold tracking-tight">
                                {category.name}
                              </p>
                              <span className="mt-0.5 text-xs opacity-80">
                                Preparado al momento
                              </span>
                            </div>
                          )}

                          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                            {item.is_featured && (
                              <span className="rounded-full bg-[#B45309] px-3 py-0.5 text-xs font-semibold text-white shadow-sm">
                                Destacado
                              </span>
                            )}
                            {item.is_combo && (
                              <span className="rounded-full bg-[#1C1714] px-3 py-0.5 text-xs font-semibold text-[#FAF7F2] shadow-sm">
                                Combo
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-1 flex-col justify-between p-5">
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-3">
                              <h3 className="text-lg font-bold leading-snug text-foreground">
                                {item.name}
                              </h3>
                              <span className="shrink-0 rounded-lg border border-primary/20 bg-primary/10 px-2.5 py-1 font-mono text-sm font-bold tabular-nums text-primary">
                                {formatCurrency(item.price, currencySymbol)}
                              </span>
                            </div>

                            {item.short_description && (
                              <p className="text-sm leading-relaxed text-muted-foreground">
                                {item.short_description}
                              </p>
                            )}

                            {(item.dietary_tags.length > 0 ||
                              item.daily_stock !== null) && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {item.dietary_tags.map((tag) => (
                                  <span
                                    key={tag}
                                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                      TAG_STYLES[tag] ??
                                      "bg-secondary text-secondary-foreground"
                                    }`}
                                  >
                                    {TAG_LABELS[tag] ?? tag}
                                  </span>
                                ))}
                                {item.daily_stock !== null && (
                                  <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
                                    Disponibles: {item.daily_stock}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="mt-5 pt-3">
                            <Button
                              type="button"
                              className="min-h-11 w-full rounded-xl font-semibold"
                              onClick={() => openItemConfigurator(item)}
                            >
                              <ShoppingBag
                                className="mr-2 h-4 w-4"
                                aria-hidden="true"
                              />
                              {item.modifier_groups.length > 0
                                ? "Personalizar y agregar"
                                : "Agregar al carrito"}
                            </Button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal accesible de personalización de plato */}
      <AccessibleDialog
        open={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        labelledBy="item-config-title"
        variant="modal"
      >
        {selectedItem && (
          <>
            <div className="flex items-start justify-between gap-3 border-b border-border bg-muted/50 px-6 py-4">
              <div>
                <h2 id="item-config-title" className="text-lg font-bold">
                  {selectedItem.name}
                </h2>
                <p className="text-xs font-medium tabular-nums text-muted-foreground">
                  {formatCurrency(selectedItem.price, currencySymbol)} ·{" "}
                  {menuData?.branch.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Cerrar personalización de plato"
                className={`inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground ${FOCUS_RING_CLASS}`}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {selectedItem.description && (
                <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
                  {selectedItem.description}
                </p>
              )}

              {modalError && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
                >
                  {modalError}
                </div>
              )}

              {selectedItem.modifier_groups.map((group) => (
                <fieldset
                  key={group.id}
                  className="space-y-2.5 rounded-xl border border-border p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <legend className="text-sm font-bold text-foreground">
                      {group.name}
                    </legend>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        group.is_required
                          ? "bg-primary/12 text-primary"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {group.is_required
                        ? "Obligatorio"
                        : `Hasta ${group.max_selections}`}
                    </span>
                  </div>

                  {group.description && (
                    <p className="text-xs text-muted-foreground">
                      {group.description}
                    </p>
                  )}

                  <div className="space-y-2 pt-1">
                    {group.options.map((option) => {
                      const checked = selectedOptionIds.includes(option.id);
                      const optionInputId = `modifier-opt-${group.id}-${option.id}`;

                      return (
                        <label
                          key={option.id}
                          htmlFor={optionInputId}
                          className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                            checked
                              ? "border-primary bg-primary/10 font-medium text-foreground"
                              : "border-border bg-background hover:bg-muted/50"
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <input
                              id={optionInputId}
                              type={
                                group.selection_type === "single"
                                  ? "radio"
                                  : "checkbox"
                              }
                              name={`modifier-group-${group.id}`}
                              checked={checked}
                              onChange={() =>
                                handleToggleOption(
                                  group.id,
                                  option.id,
                                  group.selection_type,
                                  group.max_selections,
                                )
                              }
                              className="h-4 w-4 accent-primary"
                            />
                            <span>{option.name}</span>
                          </span>
                          {option.price_adjustment > 0 && (
                            <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-muted-foreground">
                              +{" "}
                              {formatCurrency(
                                option.price_adjustment,
                                currencySymbol,
                              )}
                            </span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ))}

              <div className="space-y-1.5">
                <label
                  htmlFor="item-kitchen-notes"
                  className="text-xs font-semibold text-foreground"
                >
                  Notas para cocina (opcional)
                </label>
                <input
                  id="item-kitchen-notes"
                  type="text"
                  maxLength={255}
                  value={itemNotes}
                  onChange={(event) => setItemNotes(event.target.value)}
                  placeholder="Ej. Sin ají, salsa aparte..."
                  className={`min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border bg-muted/30 px-6 py-4">
              <div className="inline-flex items-center rounded-xl border border-border bg-card">
                <button
                  type="button"
                  onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                  aria-label="Disminuir cantidad"
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-l-xl hover:bg-accent ${FOCUS_RING_CLASS}`}
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span
                  aria-live="polite"
                  className="min-w-8 text-center text-sm font-bold tabular-nums"
                >
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((prev) => Math.min(50, prev + 1))}
                  aria-label="Aumentar cantidad"
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-r-xl hover:bg-accent ${FOCUS_RING_CLASS}`}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <Button
                type="button"
                className="min-h-11 flex-1 rounded-xl font-semibold tabular-nums"
                onClick={handleConfirmAddToCart}
              >
                Agregar · {formatCurrency(modalUnitTotal, currencySymbol)}
              </Button>
            </div>
          </>
        )}
      </AccessibleDialog>

      {/* Modal de confirmación explícita ante cambio de sede */}
      <AccessibleDialog
        open={Boolean(pendingBranchSwitch)}
        onClose={() => setPendingBranchSwitch(null)}
        labelledBy="branch-switch-title"
        describedBy="branch-switch-desc"
        variant="modal"
        panelClassName="max-w-md"
      >
        {pendingBranchSwitch && (
          <div className="space-y-4 p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 id="branch-switch-title" className="text-base font-bold">
                  ¿Cambiar de sede en tu carrito?
                </h2>
                <p
                  id="branch-switch-desc"
                  className="mt-1.5 text-sm leading-relaxed text-muted-foreground"
                >
                  Actualmente tienes productos de{" "}
                  <strong className="text-foreground">
                    {pendingBranchSwitch.currentBranchName}
                  </strong>
                  . Para agregar{" "}
                  <strong className="text-foreground">
                    {pendingBranchSwitch.input.name}
                  </strong>{" "}
                  de{" "}
                  <strong className="text-foreground">
                    {pendingBranchSwitch.input.branch.name}
                  </strong>
                  , se reemplazará el contenido anterior.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                className="min-h-11 rounded-xl"
                onClick={() => setPendingBranchSwitch(null)}
              >
                Mantener carrito actual
              </Button>
              <Button
                type="button"
                className="min-h-11 rounded-xl"
                onClick={handleConfirmBranchReplacement}
              >
                Sí, cambiar a {pendingBranchSwitch.input.branch.name}
              </Button>
            </div>
          </div>
        )}
      </AccessibleDialog>
    </div>
  );
}
