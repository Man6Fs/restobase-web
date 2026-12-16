import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { PublicShell } from "@/features/public-portal/components/PublicShell";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-public-display",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-public-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "RestoBase — Cocina contemporánea, carta digital y reservas",
    template: "%s | RestoBase",
  },
  description:
    "Explora nuestra carta por sucursal, reserva tu mesa en línea y realiza pedidos para recojo o delivery.",
  openGraph: {
    type: "website",
    locale: "es_PE",
    siteName: "RestoBase",
    title: "RestoBase — Cocina contemporánea, carta digital y reservas",
    description:
      "Explora nuestra carta por sucursal, reserva tu mesa en línea y realiza pedidos para recojo o delivery.",
  },
};

export default function PublicPortalLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <div
      className={`${fraunces.variable} ${plusJakartaSans.variable} public-theme`}
    >
      <PublicShell>{children}</PublicShell>
    </div>
  );
}
