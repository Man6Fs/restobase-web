import type { Metadata } from "next";
import { BranchesPublicView } from "@/features/public-portal/components/BranchesPublicView";

export const metadata: Metadata = {
  title: "Nuestras Sedes",
  description:
    "Direcciones, horarios de atención, aforo, mapa y canales directos de WhatsApp de cada sucursal.",
};

export default function PublicBranchesPage() {
  return <BranchesPublicView />;
}
