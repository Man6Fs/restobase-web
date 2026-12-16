import type { ReactNode } from "react";
import { PublicShell } from "@/features/public-portal/components/PublicShell";

export default function PublicPortalLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return <PublicShell>{children}</PublicShell>;
}
