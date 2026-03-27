"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderKanban,
  Users,
  CreditCard,
  ScrollText,
  Settings,
  UserCog,
  ChevronLeft,
  ChevronRight,
  Briefcase,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

const allNavItems = [
  { href: "/dashboard/oficina", label: "Mi Oficina", icon: Briefcase, adminOnly: false },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, adminOnly: true },
  { href: "/dashboard/projects", label: "Proyectos", icon: FolderKanban, adminOnly: true },
  { href: "/dashboard/clients", label: "Clientes", icon: Users, adminOnly: true },
  { href: "/dashboard/payments", label: "Pagos", icon: CreditCard, adminOnly: false },
];

const adminItems = [
  { href: "/dashboard/audit", label: "Historial", icon: ScrollText },
  { href: "/dashboard/users", label: "Usuarios", icon: UserCog },
];

interface SidebarProps {
  userRole: string;
  userName: string;
  userEmail: string;
}

export function Sidebar({ userRole, userName, userEmail }: SidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  };

  return (
    <aside
      className={cn(
        "relative flex flex-col h-screen bg-[var(--card)] border-r border-[var(--border)] transition-all duration-300 ease-in-out shrink-0",
        collapsed ? "w-[64px]" : "w-[240px]"
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 h-16 px-4 border-b border-[var(--border)]">
        <img src="/strata-logo.png" alt="Strata" className="w-8 h-8 rounded-lg object-cover shrink-0" />
        {!collapsed && (
          <span className="font-semibold text-sm text-[var(--foreground)] truncate">
            Strata
          </span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {allNavItems
          .filter((item) => !item.adminOnly || userRole === "ADMIN")
          .map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-150",
                active
                  ? "bg-[var(--accent)] text-[var(--accent-foreground)] font-medium"
                  : "text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}

        {userRole === "ADMIN" && (
          <>
            {!collapsed && (
              <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--muted-foreground)] px-3 pt-4 pb-1">
                Admin
              </p>
            )}
            {collapsed && <div className="border-t border-[var(--border)] my-2" />}
            {adminItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-150",
                    active
                      ? "bg-[var(--accent)] text-[var(--accent-foreground)] font-medium"
                      : "text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </Link>
              );
            })}
          </>
        )}
      </nav>

      {/* User */}
      <div className="p-3 border-t border-[var(--border)]">
        <Link
          href="/dashboard/settings"
          title={collapsed ? `${userName}\n${userEmail}` : undefined}
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm hover:bg-[var(--secondary)] transition-all"
        >
          <div className="w-7 h-7 rounded-full bg-[var(--primary)] flex items-center justify-center text-white text-xs font-semibold shrink-0">
            {userName?.charAt(0)?.toUpperCase()}
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-medium text-[var(--foreground)] truncate">
                {userName}
              </p>
              <p className="text-xs text-[var(--muted-foreground)] truncate">{userEmail}</p>
            </div>
          )}
          {!collapsed && <Settings className="w-4 h-4 text-[var(--muted-foreground)] ml-auto shrink-0" />}
        </Link>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-[72px] w-6 h-6 rounded-full bg-[var(--card)] border border-[var(--border)] flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors shadow-sm"
      >
        {collapsed ? (
          <ChevronRight className="w-3 h-3" />
        ) : (
          <ChevronLeft className="w-3 h-3" />
        )}
      </button>
    </aside>
  );
}
