import { Suspense } from "react";
import { OrderTrackingView } from "@/features/public-portal/components/OrderTrackingView";

export default function PublicOrderTrackingPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-4 py-12 text-center text-sm text-muted-foreground">
          Cargando consulta de pedido...
        </div>
      }
    >
      <OrderTrackingView />
    </Suspense>
  );
}
