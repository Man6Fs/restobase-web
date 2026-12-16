"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  Clock,
  Lock,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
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
  const [scrolled, setScrolled] = useState(false);
  const currentYear = useSyncExternalStore(
    emptySubscribe,
    getClientYear,
    getServerYear,
  );

  useEffect(() => {
    function handleScroll(): void {
      setScrolled(window.scrollY > 36);
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const isHome = pathname === "/";
  const isTransparentHeader = isHome && !scrolled && !mobileMenuOpen;

  const restaurantName = String(
    config?.settings.restaurant_name ?? "RestoBase",
  );
  const tagline = String(
    config?.settings.restaurant_tagline ??
      "Cocina contemporánea, fuego vivo y experiencias memorables",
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

  const primaryBranch = config?.branches[0] ?? null;
  const primarySchedule = primaryBranch
    ? Object.entries(primaryBranch.opening_hours ?? {})[0]
    : null;

  const currencySymbol =
    cart.currencySymbol || String(config?.settings.currency_symbol ?? "S/");

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <a
        href="#main-content"
        className={`sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-primary-foreground focus:shadow-lg ${FOCUS_RING_CLASS}`}
      >
        Saltar al contenido principal
      </a>

      <header
        className={`${
          isHome ? "fixed top-0 right-0 left-0" : "sticky top-0"
        } z-30 transition-colors duration-300 ${
          isTransparentHeader
            ? "bg-gradient-to-b from-[#090807]/85 to-transparent"
            : "border-b border-border/90 bg-[#0A0908]/95 backdrop-blur-md"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link
            href="/"
            className={`flex min-h-11 items-center gap-3 rounded-lg pr-2 ${FOCUS_RING_CLASS}`}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary/50 bg-[#881D23] text-primary shadow-sm">
              <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="font-display truncate text-lg font-bold uppercase tracking-[0.12em] text-[#F7F3EC]">
              {restaurantName}
            </span>
          </Link>

          <nav
            aria-label="Navegación principal"
            className="hidden items-center gap-1 lg:flex"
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
                  className={`relative rounded-md px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition-colors ${FOCUS_RING_CLASS} ${
                    active
                      ? "text-primary"
                      : "text-[#F0EAE0] hover:text-primary"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute right-3 bottom-0.5 left-3 h-0.5 bg-primary"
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
              className={`relative inline-flex min-h-11 items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${FOCUS_RING_CLASS} ${
                totalItems > 0
                  ? "border-primary/70 bg-primary/15 text-[#F7F3EC] hover:bg-primary/25"
                  : "border-white/20 bg-black/30 text-[#F7F3EC] hover:border-primary/60 hover:text-primary"
              }`}
            >
              <ShoppingBag className="h-4 w-4 text-primary" aria-hidden="true" />
              <span className="hidden sm:inline">Pedido</span>
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold tabular-nums text-primary-foreground">
                {totalItems}
              </span>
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
              className={`inline-flex h-11 w-11 items-center justify-center rounded-md border border-white/20 bg-black/40 text-[#F7F3EC] hover:border-primary/60 hover:text-primary lg:hidden ${FOCUS_RING_CLASS}`}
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
            className="border-t border-border bg-[#0D0C0B] px-4 py-4 shadow-xl lg:hidden"
          >
            <nav aria-label="Navegación móvil" className="flex flex-col gap-1">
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
                    className={`flex min-h-11 items-center rounded-md px-3.5 text-xs font-semibold uppercase tracking-[0.14em] ${FOCUS_RING_CLASS} ${
                      active
                        ? "bg-primary/15 text-primary"
                        : "text-[#F0EAE0] hover:bg-accent"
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
          className={`border-b border-destructive/40 bg-destructive/15 ${
            isHome ? "mt-[72px]" : ""
          }`}
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm text-[#FCA5A5] sm:px-6 lg:px-8">
            <p className="flex items-center gap-2 font-medium">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={retry}
              className="min-h-9 border-destructive/50 text-[#FCA5A5] hover:bg-destructive/20"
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

      {/* Footer negro profundo de 4 columnas */}
      <footer className="border-t border-border bg-[#090807] pb-24 text-[#F7F3EC] sm:pb-0">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-12 lg:px-8">
          <div className="space-y-4 lg:col-span-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary/50 bg-[#881D23] text-primary">
                <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="font-display text-xl font-bold uppercase tracking-[0.12em] text-[#F7F3EC]">
                {restaurantName}
              </p>
            </div>
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              {tagline}
            </p>
          </div>

          <div className="space-y-3 lg:col-span-2">
            <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-primary">
              Enlaces
            </p>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              {NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`rounded transition-colors hover:text-primary ${FOCUS_RING_CLASS}`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3 lg:col-span-3">
            <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-primary">
              Atención y Legal
            </p>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              {(config?.branches ?? []).map((branch) => (
                <li key={branch.id}>
                  <Link
                    href={`/carta?sede=${encodeURIComponent(branch.slug)}`}
                    className={`rounded transition-colors hover:text-primary ${FOCUS_RING_CLASS}`}
                  >
                    Carta · {branch.name}
                  </Link>
                </li>
              ))}
            </ul>
            {claimsBookEnabled && (
              <p className="rounded-lg border border-border bg-card p-3 text-xs leading-relaxed text-muted-foreground">
                {claimsNotice}
              </p>
            )}
          </div>

          <div className="space-y-3 lg:col-span-3">
            <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-primary">
              Contacto
            </p>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              {primaryBranch && (
                <li className="flex items-start gap-2.5">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    {primaryBranch.address}
                    {primaryBranch.city ? `, ${primaryBranch.city}` : ""}
                  </span>
                </li>
              )}
              {primaryBranch && (
                <li className="flex items-center gap-2.5">
                  <Phone
                    className="h-4 w-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span className="tabular-nums">
                    {primaryBranch.phone ?? primaryBranch.whatsapp_number}
                  </span>
                </li>
              )}
              <li className="flex items-center gap-2.5">
                <Mail
                  className="h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <a
                  href={`mailto:${supportEmail}`}
                  className={`truncate hover:text-primary ${FOCUS_RING_CLASS}`}
                >
                  {supportEmail}
                </a>
              </li>
              {primarySchedule && (
                <li className="flex items-center gap-2.5">
                  <Clock
                    className="h-4 w-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span className="tabular-nums">
                    {primarySchedule[0]}: {primarySchedule[1]}
                  </span>
                </li>
              )}
              {primaryBranch?.whatsapp_number && (
                <li className="flex items-center gap-2.5">
                  <MessageCircle
                    className="h-4 w-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span className="tabular-nums">
                    {primaryBranch.whatsapp_number}
                  </span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="border-t border-border/80">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-muted-foreground sm:px-6 lg:px-8">
            <p>
              © {currentYear ? `${currentYear} ` : ""}
              {restaurantName}. Todos los derechos reservados.
            </p>
            <Link
              href="/login"
              className={`inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs text-muted-foreground hover:text-primary ${FOCUS_RING_CLASS}`}
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Acceso para personal</span>
            </Link>
          </div>
        </div>
      </footer>

      {totalItems > 0 && !drawerOpen && (
        <div className="fixed right-0 bottom-0 left-0 z-30 border-t border-border bg-[#0A0908]/95 p-3 shadow-lg backdrop-blur sm:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className={`flex min-h-12 w-full items-center justify-between rounded-md bg-primary px-4 py-3 text-xs font-bold uppercase tracking-[0.12em] text-primary-foreground shadow-sm ${FOCUS_RING_CLASS}`}
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>
                Ver pedido ({totalItems}{" "}
                {totalItems === 1 ? "ítem" : "ítems"})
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
