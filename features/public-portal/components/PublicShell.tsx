"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import {
  Menu,
  ShoppingBag,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { CartProvider, useCart } from "../context/CartProvider";
import {
  PublicSiteProvider,
  usePublicSite,
} from "../context/PublicSiteProvider";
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
  const { config } = usePublicSite();
  const { totalItems, setDrawerOpen } = useCart();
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

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold tracking-tight">
                {restaurantName}
              </p>
              <p className="hidden text-[11px] text-muted-foreground sm:block">
                {tagline}
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`text-sm font-medium transition-colors ${
                    active
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="relative inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-sm font-medium transition-colors hover:bg-accent"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Carrito</span>
              {totalItems > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground">
                  {totalItems}
                </span>
              )}
            </button>

            <Link
              href="/login"
              className="hidden rounded-md px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground sm:inline-block"
            >
              Acceso interno
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Menú"
              className="rounded-md p-2 text-muted-foreground hover:bg-accent md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-border bg-card px-4 py-3 md:hidden">
            <nav className="flex flex-col gap-2">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-md px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-accent"
              >
                Acceso interno
              </Link>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border bg-muted/40">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3 lg:px-8">
          <div className="space-y-2">
            <p className="text-base font-bold">{restaurantName}</p>
            <p className="text-sm text-muted-foreground">{tagline}</p>
            <p className="text-xs text-muted-foreground">
              Contacto: {supportEmail}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase text-muted-foreground">
              Nuestras sedes
            </p>
            <ul className="space-y-1.5 text-sm text-muted-foreground">
              {(config?.branches ?? []).map((branch) => (
                <li key={branch.id}>
                  <Link
                    href={`/carta?sede=${encodeURIComponent(branch.slug)}`}
                    className="hover:text-foreground"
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

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase text-muted-foreground">
              Navegación y Atención
            </p>
            <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
              <Link href="/carta" className="hover:text-foreground">
                Carta Digital por Sucursal
              </Link>
              <Link href="/nosotros" className="hover:text-foreground">
                Historia y Nosotros
              </Link>
              <Link href="/seguimiento" className="hover:text-foreground">
                Seguimiento de Pedido
              </Link>
              {claimsBookEnabled && (
                <p className="pt-2 text-xs text-muted-foreground">
                  {claimsNotice}
                </p>
              )}
            </div>
          </div>
        </div>
        <div className="border-t border-border py-4 text-center text-xs text-muted-foreground">
          © {currentYear ? `${currentYear} ` : ""}
          {restaurantName}. Todos los derechos reservados.
        </div>
      </footer>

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
