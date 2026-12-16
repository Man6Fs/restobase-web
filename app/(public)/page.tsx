import type { Metadata } from "next";
import { HomePortalView } from "@/features/public-portal/components/HomePortalView";

export const metadata: Metadata = {
  title: "Inicio",
  description:
    "Descubre nuestra propuesta gastronómica, sedes, promociones vigentes y opiniones verificadas de clientes.",
};

export default function HomePage() {
  return <HomePortalView />;
}
