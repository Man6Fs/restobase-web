import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PublicShell } from "@/features/public-portal/components/PublicShell";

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
  return <PublicShell>{children}</PublicShell>;
}
