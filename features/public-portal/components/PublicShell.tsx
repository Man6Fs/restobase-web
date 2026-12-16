"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import {
  AlertCircle,
  Lock,
  Menu,
  RefreshCw,
  ShoppingBag,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CartProvider, useCart } from "../context/CartProvider";
import {
  PublicSiteProvider,
  usePublicSite,
} from "../context/PublicSiteProvider";
import { FOCUS_RING_CLASS, formatCurrency } from "../utils/formatters";
import { CartDrawer } from "./CartDrawer";
import { FloatingWhatsappButton } from "./FloatingWhatsappButton";

const NAV_LINKS: Array<{ href: string; label: string }> = [
  { href: "/", label: "Inicio" },
  { href: "/carta", label: "Carta" },
  { href: "/sedes", label: "Sedes" },
  { href: "/reservas", label: "Reservas" },
  { href: "/nosotros", label: "Nosotros" },
  { href: "/seguimiento", label: "Mi Pedido" },
];

const emptySubscribe = (): (() => void) => () => {};
const getClientYear = (): string => String(new Date().getFullYear());
const getServerYear = (): string => "";

function PublicShellInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { config, error, retry } = usePublicSite();
  const { cart, totalItems, totalAmount, drawerOpen, setDrawerOpen } =
    useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const currentYear = useSyncExternalStore(
    emptySubscribe,
    getClientYear,
    getServerYear,
  );

  const restaurantName = String(
    config?.settings.restaurant_name ?? "RestoBase",
  );
  const tagline = String(
    config?.settings.restaurant_tagline ??
      "Cocina contemporánea y experiencias memorables",
  );
  const claimsBookEnabled = Boolean(
    config?.settings.claims_book_enabled ?? true,
  );
  const contactSection = config?.sections.contact;
  const supportEmail = String(
    contactSection?.extra_data?.support_email ?? "hola@restobase.local",
  );
  const claimsNotice = String(
    contactSection?.extra_data?.claims_book_notice ??
      "Libro de Reclamaciones virtual disponible para nuestros clientes.",
  );

  const currencySymbol =
    cart.currencySymbol || String(config?.settings.currency_symbol ?? "S/");

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <a
        href="#main-content"
        className={`sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg ${FOCUS_RING_CLASS}`}
      >
        Saltar al contenido principal
      </a>

      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link
            href="/"
            className={`flex min-h-11 items-center gap-3 rounded-lg pr-2 ${FOCUS_RING_CLASS}`}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-bold tracking-tight">
                {restaurantName}
              </p>
              <p className="hidden truncate text-xs text-muted-foreground sm:block">
                {tagline}
              </p>
            </div>
          </Link>

          <nav
            aria-label="Navegación principal"
            className="hidden items-center gap-1 md:flex"
          >
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${FOCUS_RING_CLASS} ${
                    active
                      ? "bg-accent text-foreground font-semibold"
                      : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute right-3 bottom-1 left-3 h-0.5 rounded-full bg-primary"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={
                totalItems > 0
                  ? `Abrir carrito con ${totalItems} producto(s), total ${formatCurrency(totalAmount, currencySymbol)}`
                  : "Abrir carrito de pedido"
              }
              className={`relative inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold transition-colors hover:bg-accent ${FOCUS_RING_CLASS}`}
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Carrito</span>
              {totalItems > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold tabular-nums text-primary-foreground">
                  {totalItems}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="public-mobile-nav"
              aria-label={
                mobileMenuOpen
                  ? "Cerrar menú de navegación"
                  : "Abrir menú de navegación"
              }
              className={`inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border text-foreground hover:bg-accent md:hidden ${FOCUS_RING_CLASS}`}
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div
            id="public-mobile-nav"
            className="border-t border-border bg-card px-4 py-3 md:hidden"
          >
            <nav
              aria-label="Navegación móvil"
              className="flex flex-col gap-1"
            >
              {NAV_LINKS.map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex min-h-11 items-center rounded-lg px-3.5 text-sm font-medium ${FOCUS_RING_CLASS} ${
                      active
                        ? "bg-primary/10 font-semibold text-primary"
                        : "text-foreground hover:bg-accent"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      {error && (
        <div
          role="alert"
          className="border-b border-destructive/30 bg-destructive/10"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm text-destructive sm:px-6 lg:px-8">
            <p className="flex items-center gap-2 font-medium">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={retry}
              className="min-h-9 border-destructive/40 text-destructive hover:bg-destructive/10"
            >
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Reintentar
            </Button>
          </div>
        </div>
      )}

      <main
        id="main-content"
        tabIndex={-1}
        className={`flex-1 outline-none ${
          totalItems > 0 ? "pb-24 sm:pb-0" : "pb-16 sm:pb-0"
        }`}
      >
        {children}
      </main>

      <footer className="border-t border-border bg-muted/40 pb-24 sm:pb-0">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
          <div className="space-y-2.5">
            <p className="text-base font-bold tracking-tight">
              {restaurantName}
            </p>
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              {tagline}
            </p>
            <p className="text-xs text-muted-foreground">
              Contacto:{" "}
              <a
                href={`mailto:${supportEmail}`}
                className={`underline-offset-4 hover:text-foreground hover:underline ${FOCUS_RING_CLASS}`}
              >
                {supportEmail}
              </a>
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Nuestras sedes
            </p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {(config?.branches ?? []).map((branch) => (
                <li key={branch.id}>
                  <Link
                    href={`/carta?sede=${encodeURIComponent(branch.slug)}`}
                    className={`rounded hover:text-foreground ${FOCUS_RING_CLASS}`}
                  >
                    <span className="font-medium text-foreground">
                      {branch.name}:
                    </span>{" "}
                    {branch.address}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Navegación y Atención
            </p>
            <div className="flex flex-col gap-2 text-sm text-muted-foreground">
              <Link
                href="/carta"
                className={`w-fit rounded hover:text-foreground ${FOCUS_RING_CLASS}`}
              >
                Carta Digital por Sucursal
              </Link>
              <Link
                href="/reservas"
                className={`w-fit rounded hover:text-foreground ${FOCUS_RING_CLASS}`}
              >
                Reservar una Mesa
              </Link>
              <Link
                href="/nosotros"
                className={`w-fit rounded hover:text-foreground ${FOCUS_RING_CLASS}`}
              >
                Historia y Nosotros
              </Link>
              <Link
                href="/seguimiento"
                className={`w-fit rounded hover:text-foreground ${FOCUS_RING_CLASS}`}
              >
                Seguimiento de Pedido
              </Link>
              {claimsBookEnabled && (
                <p className="pt-2 text-xs leading-relaxed text-muted-foreground">
                  {claimsNotice}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-border">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-muted-foreground sm:px-6 lg:px-8">
            <p>
              © {currentYear ? `${currentYear} ` : ""}
              {restaurantName}. Todos los derechos reservados.
            </p>
            <Link
              href="/login"
              className={`inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs text-muted-foreground hover:text-foreground ${FOCUS_RING_CLASS}`}
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Acceso para personal</span>
            </Link>
          </div>
        </div>
      </footer>

      {totalItems > 0 && !drawerOpen && (
        <div className="fixed right-0 bottom-0 left-0 z-30 border-t border-border bg-background/95 p-3 shadow-lg backdrop-blur sm:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className={`flex min-h-12 w-full items-center justify-between rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-sm ${FOCUS_RING_CLASS}`}
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>
                Ver pedido ({totalItems}{" "}
                {totalItems === 1 ? "producto" : "productos"})
              </span>
            </span>
            <span className="font-mono tabular-nums">
              {formatCurrency(totalAmount, currencySymbol)}
            </span>
          </button>
        </div>
      )}

      <CartDrawer />
      <FloatingWhatsappButton />
    </div>
  );
}

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <PublicSiteProvider>
      <CartProvider>
        <PublicShellInner>{children}</PublicShellInner>
      </CartProvider>
    </PublicSiteProvider>
  );
}
