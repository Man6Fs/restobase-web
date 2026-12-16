import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderTrackingView } from "@/features/public-portal/components/OrderTrackingView";

export const metadata: Metadata = {
  title: "Seguimiento de Pedido",
  description:
    "Ingresa tu código ORD-... para consultar en tiempo real el estado de preparación y entrega de tu pedido.",
};

export default function PublicOrderTrackingPage() {
  return (
    <Suspense
      fallback={
        <div
          aria-busy="true"
          className="mx-auto max-w-2xl space-y-6 px-4 py-12 sm:px-6"
        >
          <div className="mx-auto h-9 w-64 animate-pulse rounded-lg bg-muted" />
          <div className="h-16 w-full animate-pulse rounded-xl bg-muted" />
        </div>
      }
    >
      <OrderTrackingView />
    </Suspense>
  );
}
