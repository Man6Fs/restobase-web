import { Suspense } from "react";
import { RecoverPasswordView } from "@/features/security/components/RecoverPasswordView";

export default function RecoverPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
          Cargando formulario de recuperación...
        </div>
      }
    >
      <RecoverPasswordView />
    </Suspense>
  );
}
