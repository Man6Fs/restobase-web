"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, type ReactNode } from "react";
import {
  BarChart3,
  BookOpen,
  CalendarClock,
  ChefHat,
  ClipboardList,
  ExternalLink,
  FileSearch,
  Globe,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MessageSquareQuote,
  Settings,
  ShieldCheck,
  Store,
  Users,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import type { NavModule } from "../types";
import { translateRoleName } from "../utils/permissions";
import { useAuth } from "./AuthProvider";

interface ModuleSectionGroup {
  section: string;
  items: NavModule[];
}

function renderModuleIcon(iconName: string, className: string): ReactNode {
  switch (iconName) {
    case "LayoutDashboard":
      return <LayoutDashboard className={className} />;
    case "ClipboardList":
      return <ClipboardList className={className} />;
    case "UtensilsCrossed":
      return <UtensilsCrossed className={className} />;
    case "ChefHat":
      return <ChefHat className={className} />;
    case "CalendarClock":
      return <CalendarClock className={className} />;
    case "Wallet":
      return <Wallet className={className} />;
    case "BarChart3":
      return <BarChart3 className={className} />;
    case "Store":
      return <Store className={className} />;
    case "BookOpen":
      return <BookOpen className={className} />;
    case "Globe":
      return <Globe className={className} />;
    case "MessageSquareQuote":
      return <MessageSquareQuote className={className} />;
    case "Settings":
      return <Settings className={className} />;
    case "Users":
      return <Users className={className} />;
    case "ShieldCheck":
      return <ShieldCheck className={className} />;
    case "FileSearch":
      return <FileSearch className={className} />;
    default:
      return <LayoutDashboard className={className} />;
  }
}

function groupModulesBySection(modules: NavModule[]): ModuleSectionGroup[] {
  return modules.reduce<ModuleSectionGroup[]>((groups, mod) => {
    const existingIndex = groups.findIndex((g) => g.section === mod.section);
    if (existingIndex === -1) {
      return [...groups, { section: mod.section, items: [mod] }];
    }

    return groups.map((group, index) =>
      index === existingIndex
        ? { ...group, items: [...group.items, mod] }
        : group,
    );
  }, []);
}

export function AppSidebar() {
  const pathname = usePathname();
  const { user, modules, logout } = useAuth();

  const groupedSections = useMemo(
    () => groupModulesBySection(modules),
    [modules],
  );

  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-border bg-card text-card-foreground">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div>
          <p className="text-base font-bold tracking-tight">RestoBase</p>
          <p className="text-xs text-muted-foreground">Panel de Control</p>
        </div>
        <Link
          href="/"
          title="Ver portal público"
          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          <ExternalLink className="h-4 w-4" />
        </Link>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {groupedSections.map((group) => (
          <div key={group.section} className="space-y-1">
            <p className="px-2.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              {group.section}
            </p>
            {group.items.map((item) => {
              const isActive =
                pathname === item.route ||
                pathname.startsWith(`${item.route}/`);

              return (
                <Link
                  key={item.code}
                  href={item.route}
                  className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  }`}
                >
                  {renderModuleIcon(item.icon, "h-4 w-4 shrink-0")}
                  <span className="truncate">{item.name}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="border-t border-border p-3">
        <div className="mb-2 px-2">
          <p className="truncate text-sm font-medium">
            {user?.name ?? "Usuario"}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {user?.roles.map(translateRoleName).join(", ") ?? ""}
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <Link
            href="/cpanel/seguridad/mi-cuenta"
            className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
              pathname === "/cpanel/seguridad/mi-cuenta"
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Mi cuenta y sesiones</span>
          </Link>

          <button
            type="button"
            onClick={() => void logout()}
            className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
