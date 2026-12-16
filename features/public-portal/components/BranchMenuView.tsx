"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Store,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BffError } from "@/lib/bff/client";
import { useCart } from "../context/CartProvider";
import { usePublicSite } from "../context/PublicSiteProvider";
import { fetchPublicBranchMenu } from "../services/publicPortalService";
import type {
  CartModifierSelection,
  PublicBranchMenuData,
  PublicMenuItem,
} from "../types";

const TAG_LABELS: Record<string, string> = {
  recomendado: "Recomendado",
  vegetariano: "Vegetariano",
  vegano: "Vegano",
  sin_gluten: "Sin gluten",
  picante: "Picante",
};

export function BranchMenuView() {
  const searchParams = useSearchParams();
  const { config } = usePublicSite();
  const { addItem, setDrawerOpen } = useCart();

  const branches = config?.branches ?? [];
  const querySlug = searchParams.get("sede");
  const [manualSlug, setManualSlug] = useState<string | null>(null);
  const activeSlug = manualSlug ?? querySlug ?? branches[0]?.slug ?? "";

  const [menuData, setMenuData] = useState<PublicBranchMenuData | null>(null);
  const [menuError, setMenuError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategorySlug, setActiveCategorySlug] = useState<string>("all");
  const [activeTag, setActiveTag] = useState<string>("all");
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  // Estado del modal de producto y modificadores
  const [selectedItem, setSelectedItem] = useState<PublicMenuItem | null>(null);
  const [selectedOptionIds, setSelectedOptionIds] = useState<number[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [itemNotes, setItemNotes] = useState("");
  const [modalError, setModalError] = useState<string | null>(null);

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
  }, [activeSlug]);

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

    const result = addItem({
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
    });

    setSelectedItem(null);
    setBannerNotice(
      result.replacedBranch
        ? `Actualizamos tu carrito para la sede ${menuData.branch.name}.`
        : `"${selectedItem.name}" agregado a tu pedido.`,
    );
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

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-border pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            Carta Digital
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Selecciona una sucursal para consultar precios vigentes y armar tu
            pedido.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {branches.map((branch) => {
            const isSelected = branch.slug === activeSlug;

            return (
              <button
                key={branch.id}
                type="button"
                onClick={() => {
                  setManualSlug(branch.slug);
                  setActiveCategorySlug("all");
                  setBannerNotice(null);
                }}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-foreground hover:bg-accent"
                }`}
              >
                <Store className="h-3.5 w-3.5" />
                <span>{branch.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {bannerNotice && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-400">
          <span>{bannerNotice}</span>
          <button type="button" onClick={() => setBannerNotice(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {menuData && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
          <div className="relative min-w-56 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Buscar plato o bebida..."
              className="w-full rounded-md border border-input bg-background py-2 pr-3 pl-9 text-sm"
            />
          </div>

          <select
            value={activeCategorySlug}
            onChange={(event) => setActiveCategorySlug(event.target.value)}
            className="rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="all">Todas las categorías</option>
            {menuData.categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={activeTag}
            onChange={(event) => setActiveTag(event.target.value)}
            className="rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="all">Todas las preferencias</option>
            {Object.entries(TAG_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
      )}

      {menuError && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-sm text-destructive">
          {menuError}
        </div>
      )}

      {isLoadingMenu ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          Cargando carta de la sucursal...
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          No se encontraron productos disponibles con los filtros actuales.
        </div>
      ) : (
        <div className="space-y-10">
          {filteredCategories.map((category) => (
            <section key={category.id} className="space-y-4">
              <div>
                <h2 className="text-xl font-bold tracking-tight">
                  {category.name}
                </h2>
                {category.description && (
                  <p className="text-sm text-muted-foreground">
                    {category.description}
                  </p>
                )}
              </div>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {category.items.map((item) => (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-xs transition-shadow hover:shadow-md"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-semibold leading-snug">
                          {item.name}
                        </h3>
                        <span className="shrink-0 rounded-md bg-primary/10 px-2.5 py-1 text-sm font-bold text-primary">
                          {currencySymbol} {item.price.toFixed(2)}
                        </span>
                      </div>

                      {item.short_description && (
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {item.short_description}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {item.is_featured && (
                          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                            Destacado
                          </span>
                        )}
                        {item.is_combo && (
                          <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:text-blue-400">
                            Combo
                          </span>
                        )}
                        {item.dietary_tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground"
                          >
                            {TAG_LABELS[tag] ?? tag}
                          </span>
                        ))}
                        {item.daily_stock !== null && (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                            Disponibles: {item.daily_stock}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 pt-3">
                      <Button
                        type="button"
                        className="w-full"
                        onClick={() => openItemConfigurator(item)}
                      >
                        <ShoppingBag className="mr-1.5 h-4 w-4" />
                        {item.modifier_groups.length > 0
                          ? "Personalizar y agregar"
                          : "Agregar al carrito"}
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Modal de personalización de plato */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl border border-border bg-card shadow-xl">
            <div className="flex items-start justify-between border-b border-border px-6 py-4">
              <div>
                <h2 className="text-lg font-bold">{selectedItem.name}</h2>
                <p className="text-xs text-muted-foreground">
                  {currencySymbol} {selectedItem.price.toFixed(2)} ·{" "}
                  {menuData?.branch.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {selectedItem.description && (
                <p className="text-sm text-muted-foreground">
                  {selectedItem.description}
                </p>
              )}

              {modalError && (
                <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {modalError}
                </div>
              )}

              {selectedItem.modifier_groups.map((group) => (
                <div
                  key={group.id}
                  className="space-y-2 rounded-xl border border-border p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold">{group.name}</p>
                      {group.description && (
                        <p className="text-xs text-muted-foreground">
                          {group.description}
                        </p>
                      )}
                    </div>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium">
                      {group.is_required
                        ? "Obligatorio"
                        : `Hasta ${group.max_selections}`}
                    </span>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    {group.options.map((option) => {
                      const checked = selectedOptionIds.includes(option.id);

                      return (
                        <label
                          key={option.id}
                          className="flex cursor-pointer items-center justify-between rounded-md border border-transparent px-2.5 py-2 text-sm hover:bg-muted/50"
                        >
                          <span className="flex items-center gap-2">
                            <input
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
                            />
                            <span>{option.name}</span>
                          </span>
                          {option.price_adjustment > 0 && (
                            <span className="text-xs font-medium text-muted-foreground">
                              + {currencySymbol}{" "}
                              {option.price_adjustment.toFixed(2)}
                            </span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="space-y-1.5">
                <label className="text-xs font-medium">
                  Notas para cocina (opcional)
                </label>
                <input
                  type="text"
                  maxLength={255}
                  value={itemNotes}
                  onChange={(event) => setItemNotes(event.target.value)}
                  placeholder="Ej. Sin ají, salsa aparte..."
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border px-6 py-4">
              <div className="inline-flex items-center gap-2 rounded-md border border-border px-2 py-1">
                <button
                  type="button"
                  onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                  className="p-1 hover:text-primary"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-6 text-center text-sm font-bold">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((prev) => Math.min(50, prev + 1))}
                  className="p-1 hover:text-primary"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <Button
                type="button"
                className="flex-1"
                onClick={handleConfirmAddToCart}
              >
                Agregar · {currencySymbol} {modalUnitTotal.toFixed(2)}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
