import type { ReactNode } from "react";
import { CpanelShell } from "@/features/security/components/CpanelShell";

export default function CpanelLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return <CpanelShell>{children}</CpanelShell>;
}
