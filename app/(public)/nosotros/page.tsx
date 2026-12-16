import type { Metadata } from "next";
import { AboutPublicView } from "@/features/public-portal/components/AboutPublicView";

export const metadata: Metadata = {
  title: "Nosotros e Historia",
  description:
    "Conoce nuestra historia, pilares gastronómicos, experiencia en salón y canales oficiales de atención.",
};

export default function PublicAboutPage() {
  return <AboutPublicView />;
}
