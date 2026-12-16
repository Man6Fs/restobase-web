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
import { getDishFallbackImage } from "../utils/media";
import { AccessibleDialog } from "./AccessibleDialog";
import { EditorialHeading } from "./EditorialHeading";

const TAG_LABELS: Record<string, string> = {
  recomendado: "Recomendado",
  vegetariano: "Vegetariano",
  vegano: "Vegano",
  sin_gluten: "Sin gluten",
  picante: "Picante",
};

const TAG_STYLES: Record<string, string> = {
  recomendado: "border border-primary/40 bg-primary/15 text-primary",
  vegetariano: "border border-lime-400/35 bg-lime-400/10 text-lime-300",
  vegano: "border border-emerald-400/35 bg-emerald-400/10 text-emerald-300",
  sin_gluten: "border border-amber-400/35 bg-amber-400/10 text-amber-300",
  picante: "border border-red-400/40 bg-red-500/15 text-[#FCA5A5]",
};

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
      {/* Cabecera atmosférica Dark Hospitality */}
      <section className="public-hero-surface border-b border-border py-12">
        <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
          <EditorialHeading
            as="h1"
            lead="Carta"
            accent="Digital"
            subtitle="Selecciona tu sucursal para explorar platos disponibles hoy, personalizar acompañamientos y realizar tu pedido."
          />

          <div
            role="group"
            aria-label="Seleccionar sucursal"
            className="flex flex-wrap justify-center gap-3"
          >
            {branches.map((branch) => {
              const isSelected = branch.slug === activeSlug;

              return (
                <button
                  key={branch.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectBranch(branch.slug)}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-md border px-5 py-2.5 text-xs font-bold uppercase tracking-[0.14em] transition-all ${FOCUS_RING_CLASS} ${
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground shadow-md"
                      : "border-border bg-card text-[#F0EAE0] hover:border-primary/60 hover:text-primary"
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
            className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300"
          >
            <span>{bannerNotice}</span>
            <button
              type="button"
              onClick={() => setBannerNotice(null)}
              aria-label="Cerrar aviso"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-md hover:bg-emerald-500/20 ${FOCUS_RING_CLASS}`}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {menuData && (
          <div className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-12">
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
                className={`min-h-11 w-full rounded-md border border-input bg-background py-2 pr-3 pl-10 text-sm text-foreground ${FOCUS_RING_CLASS}`}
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
                className={`min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ${FOCUS_RING_CLASS}`}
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
                className={`min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ${FOCUS_RING_CLASS}`}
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
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/15 p-5 text-sm text-[#FCA5A5]"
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
                className="overflow-hidden rounded-xl border border-border bg-card"
              >
                <div className="aspect-[16/10] animate-pulse bg-muted" />
                <div className="space-y-3 p-5">
                  <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
                  <div className="h-4 w-full animate-pulse rounded bg-muted" />
                  <div className="h-11 w-full animate-pulse rounded-md bg-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="flex flex-col items-center rounded-xl border border-border bg-card px-6 py-14 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary">
              <Search className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="font-display text-lg font-bold uppercase tracking-wide text-[#F7F3EC]">
              No encontramos platos con los filtros actuales
            </p>
            <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
              Prueba quitando algún filtro o explorando otra categoría de la
              carta.
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                className="mt-5 min-h-11 rounded-md border-primary/70 text-xs font-bold uppercase tracking-[0.14em] text-primary hover:bg-primary hover:text-primary-foreground"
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
          <div className="space-y-14">
            {filteredCategories.map((category, categoryIdx) => (
              <section key={category.id} className="space-y-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <h2 className="font-display text-2xl font-bold uppercase tracking-[0.06em] text-[#F7F3EC]">
                      {category.name}
                    </h2>
                    {category.description && (
                      <p className="mt-1 max-w-prose text-sm text-muted-foreground">
                        {category.description}
                      </p>
                    )}
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                    {category.items.length}{" "}
                    {category.items.length === 1 ? "opción" : "opciones"}
                  </span>
                </div>

                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {category.items.map((item, itemIdx) => {
                    const photoUrl =
                      item.image_url ||
                      getDishFallbackImage(categoryIdx, itemIdx);

                    return (
                      <article
                        key={item.id}
                        className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-md transition-all hover:border-primary/50"
                      >
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photoUrl}
                            alt={item.name}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/25"
                          />

                          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                            {item.is_featured && (
                              <span className="rounded-full bg-primary px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-primary-foreground shadow-sm">
                                Destacado
                              </span>
                            )}
                            {item.is_combo && (
                              <span className="rounded-full bg-[#881D23] px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-[#FAF6EF] shadow-sm">
                                Combo
                              </span>
                            )}
                          </div>

                          <span className="absolute right-3 bottom-3 rounded-md border border-primary/50 bg-[#0D0C0B]/90 px-3 py-1 font-mono text-sm font-bold tabular-nums text-primary backdrop-blur-xs">
                            {formatCurrency(item.price, currencySymbol)}
                          </span>
                        </div>

                        <div className="flex flex-1 flex-col justify-between p-5">
                          <div className="space-y-2.5">
                            <h3 className="font-display text-lg font-bold tracking-[0.04em] text-[#F7F3EC]">
                              {item.name}
                            </h3>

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
                                      "border border-border bg-secondary text-secondary-foreground"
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
                              className="min-h-11 w-full rounded-md text-xs font-bold uppercase tracking-[0.14em]"
                              onClick={() => openItemConfigurator(item)}
                            >
                              <ShoppingBag
                                className="mr-2 h-4 w-4"
                                aria-hidden="true"
                              />
                              {item.modifier_groups.length > 0
                                ? "Personalizar y agregar"
                                : "Agregar al pedido"}
                            </Button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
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
            <div className="flex items-start justify-between gap-3 border-b border-border bg-muted px-6 py-4">
              <div>
                <h2
                  id="item-config-title"
                  className="font-display text-lg font-bold uppercase tracking-wide text-[#F7F3EC]"
                >
                  {selectedItem.name}
                </h2>
                <p className="text-xs font-medium tabular-nums text-primary">
                  {formatCurrency(selectedItem.price, currencySymbol)} ·{" "}
                  {menuData?.branch.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Cerrar personalización de plato"
                className={`inline-flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground ${FOCUS_RING_CLASS}`}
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
                  className="rounded-lg border border-destructive/40 bg-destructive/15 px-3.5 py-2.5 text-xs font-medium text-[#FCA5A5]"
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
                    <legend className="text-sm font-bold text-[#F7F3EC]">
                      {group.name}
                    </legend>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        group.is_required
                          ? "bg-primary/15 text-primary"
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
                          className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-sm transition-colors ${
                            checked
                              ? "border-primary bg-primary/15 font-medium text-[#F7F3EC]"
                              : "border-border bg-background hover:bg-accent"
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
                            <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-primary">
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
                  className={`min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border bg-muted px-6 py-4">
              <div className="inline-flex items-center rounded-md border border-border bg-background">
                <button
                  type="button"
                  onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                  aria-label="Disminuir cantidad"
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-l-md hover:bg-accent ${FOCUS_RING_CLASS}`}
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
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-r-md hover:bg-accent ${FOCUS_RING_CLASS}`}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <Button
                type="button"
                className="min-h-11 flex-1 rounded-md text-xs font-bold uppercase tracking-[0.12em] tabular-nums"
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
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="branch-switch-title"
                  className="font-display text-base font-bold uppercase tracking-wide text-[#F7F3EC]"
                >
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
                className="min-h-11 rounded-md"
                onClick={() => setPendingBranchSwitch(null)}
              >
                Mantener carrito actual
              </Button>
              <Button
                type="button"
                className="min-h-11 rounded-md text-xs font-bold uppercase tracking-[0.1em]"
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
