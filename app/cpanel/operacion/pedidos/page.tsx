import { Suspense } from "react";
import { OrdersManager } from "@/features/operations/components/OrdersManager";

export default function OperationsOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Cargando gestión de pedidos...
        </div>
      }
    >
      <OrdersManager />
    </Suspense>
  );
}
