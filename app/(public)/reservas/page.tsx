import type { Metadata } from "next";
import { PublicReservationView } from "@/features/public-portal/components/PublicReservationView";

export const metadata: Metadata = {
  title: "Reserva tu Mesa",
  description:
    "Consulta disponibilidad real por sede, fecha y número de comensales y asegura tu mesa sin esperas.",
};

export default function PublicReservationsPage() {
  return <PublicReservationView />;
}
