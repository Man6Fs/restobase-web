import type { Metadata } from "next";
import { Suspense } from "react";
import { BranchMenuView } from "@/features/public-portal/components/BranchMenuView";

export const metadata: Metadata = {
  title: "Carta Digital",
  description:
    "Consulta precios actualizados por sucursal, personaliza tus platos y realiza tu pedido por WhatsApp o pago en línea.",
};

export default function PublicMenuPage() {
  return (
    <Suspense
      fallback={
        <div
          aria-busy="true"
          className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8"
        >
          <div className="h-10 w-56 animate-pulse rounded-lg bg-muted" />
          <div className="h-16 w-full animate-pulse rounded-xl bg-muted" />
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-72 animate-pulse rounded-2xl bg-muted"
              />
            ))}
          </div>
        </div>
      }
    >
      <BranchMenuView />
    </Suspense>
  );
}
