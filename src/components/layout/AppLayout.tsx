import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  PaintBucket,
  Wallet,
  CalendarDays,
  BarChart3,
  Settings,
  LogOut,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { usePermissions } from "@/hooks/usePermissions";
import type { Module } from "@/lib/permissions";
import { Logo } from "@/components/layout/Logo";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

interface NavItem {
  to: string;
  label: string;
  module: Module;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", module: "dashboard", icon: LayoutDashboard },
  { to: "/clientes", label: "Clientes", module: "clientes", icon: Users },
  { to: "/servicos", label: "Acabamentos", module: "servicos", icon: PaintBucket },
  { to: "/financeiro", label: "Financeiro", module: "financeiro", icon: Wallet },
  { to: "/agenda", label: "Agenda", module: "agenda", icon: CalendarDays },
  { to: "/relatorios", label: "Relatórios", module: "relatorios", icon: BarChart3 },
  { to: "/configuracoes", label: "Configurações", module: "configuracoes", icon: Settings },
];

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function AppLayout() {
  const { profile, signOut } = useAuth();
  const { canAccessModule } = usePermissions();

  const visibleItems = NAV_ITEMS.filter((item) => canAccessModule(item.module));

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">
        <div className="px-5 py-6">
          <Logo />
        </div>
        <div className="divider-gold mx-5" />
        <nav className="flex-1 space-y-1 px-3 py-4">
          {visibleItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
                )
              }
            >
              <item.icon className="h-4 w-4 text-sidebar-primary" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="divider-gold mx-5" />
        <div className="px-5 py-4">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarFallback className="bg-sidebar-accent text-sidebar-primary">
                {profile ? initials(profile.fullName) : "?"}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{profile?.fullName}</p>
              <p className="truncate text-xs capitalize text-sidebar-foreground/60">{profile?.role}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              onClick={() => void signOut()}
              title="Sair"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-border bg-card px-4 py-3 md:hidden">
          <Logo showName={false} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                Menu
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>{profile?.fullName}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {visibleItems.map((item) => (
                <DropdownMenuItem key={item.to} asChild>
                  <NavLink to={item.to} className="flex items-center gap-2">
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => void signOut()}>
                <LogOut className="mr-2 h-4 w-4" />
                Sair
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
