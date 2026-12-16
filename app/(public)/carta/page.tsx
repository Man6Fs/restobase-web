import { Suspense } from "react";
import { BranchMenuView } from "@/features/public-portal/components/BranchMenuView";

export default function PublicMenuPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-muted-foreground">
          Cargando carta digital...
        </div>
      }
    >
      <BranchMenuView />
    </Suspense>
  );
}
