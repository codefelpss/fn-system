import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Users, Wallet, CalendarDays, PaintBucket } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { usePermissions } from "@/hooks/usePermissions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MarbleBackground } from "@/components/layout/MarbleBackground";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatDate } from "@/lib/utils";

function startOfMonthISO() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
}

export default function Dashboard() {
  const { canAccessModule } = usePermissions();
  const canSeeFinance = canAccessModule("financeiro");

  const clientsCount = useQuery({
    queryKey: ["dashboard", "clients-count"],
    queryFn: async () => {
      const { count, error } = await supabase.from("clients").select("*", { count: "exact", head: true });
      if (error) throw error;
      return count ?? 0;
    },
  });

  const monthlyRevenue = useQuery({
    queryKey: ["dashboard", "monthly-revenue"],
    enabled: canSeeFinance,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("finance_entries")
        .select("amount")
        .eq("type", "entrada")
        .gte("entry_date", startOfMonthISO().slice(0, 10));
      if (error) throw error;
      return (data ?? []).reduce((sum, row) => sum + Number(row.amount), 0);
    },
  });

  const upcomingEvents = useQuery({
    queryKey: ["dashboard", "upcoming-events"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("agenda_events")
        .select("id, title, start_at, location")
        .gte("start_at", new Date().toISOString())
        .order("start_at", { ascending: true })
        .limit(5);
      if (error) throw error;
      return data ?? [];
    },
  });

  const topServices = useQuery({
    queryKey: ["dashboard", "top-services"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("agenda_events")
        .select("service_id, services(name, finish_color)")
        .not("service_id", "is", null);
      if (error) throw error;

      const counts = new Map<string, { name: string; finish_color: string | null; count: number }>();
      for (const row of data ?? []) {
        const service = row.services as unknown as { name: string; finish_color: string | null } | null;
        if (!row.service_id || !service) continue;
        const current = counts.get(row.service_id) ?? { name: service.name, finish_color: service.finish_color, count: 0 };
        current.count += 1;
        counts.set(row.service_id, current);
      }
      return Array.from(counts.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);
    },
  });

  return (
    <div className="space-y-8">
      <div className="relative overflow-hidden rounded-lg border border-border">
        <MarbleBackground variant="hero" />
        <div className="relative z-10 px-6 py-10">
          <h1 className="font-serif text-3xl font-semibold">Bem-vindo à FN Texturas</h1>
          <p className="mt-1 text-muted-foreground">Visão geral do seu negócio de texturas marmorizadas.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Clientes ativos</CardTitle>
            <Users className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {clientsCount.isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="font-serif text-3xl font-semibold">{clientsCount.data ?? 0}</p>
            )}
          </CardContent>
        </Card>

        {canSeeFinance && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Faturamento do mês</CardTitle>
              <Wallet className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              {monthlyRevenue.isLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <p className="font-serif text-3xl font-semibold">{formatCurrency(monthlyRevenue.data ?? 0)}</p>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Próximos eventos</CardTitle>
            <CalendarDays className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {upcomingEvents.isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="font-serif text-3xl font-semibold">{upcomingEvents.data?.length ?? 0}</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Agenda — próximos eventos</CardTitle>
            <CardDescription>Visitas técnicas e aplicações agendadas</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingEvents.isLoading && <Skeleton className="h-20 w-full" />}
            {!upcomingEvents.isLoading && (upcomingEvents.data?.length ?? 0) === 0 && (
              <p className="text-sm text-muted-foreground">Nenhum evento agendado.</p>
            )}
            {upcomingEvents.data?.map((event) => (
              <div key={event.id} className="flex items-center justify-between divider-gold border-t pt-3 first:border-t-0 first:pt-0">
                <div>
                  <p className="text-sm font-medium">{event.title}</p>
                  <p className="text-xs text-muted-foreground">{event.location}</p>
                </div>
                <span className="text-xs text-muted-foreground">{formatDate(event.start_at)}</span>
              </div>
            ))}
            <Link to="/agenda" className="inline-block text-xs font-medium text-primary hover:underline">
              Ver agenda completa →
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Acabamentos mais movimentados</CardTitle>
            <CardDescription>Ranking por eventos de agenda vinculados</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {topServices.isLoading && <Skeleton className="h-20 w-full" />}
            {!topServices.isLoading && (topServices.data?.length ?? 0) === 0 && (
              <p className="text-sm text-muted-foreground">Nenhum acabamento com movimentação ainda.</p>
            )}
            {topServices.data?.map((service) => (
              <div key={service.name} className="flex items-center justify-between divider-gold border-t pt-3 first:border-t-0 first:pt-0">
                <div className="flex items-center gap-2">
                  <PaintBucket className="h-4 w-4 text-primary" />
                  <div>
                    <p className="text-sm font-medium">{service.name}</p>
                    {service.finish_color && (
                      <p className="text-xs text-muted-foreground">{service.finish_color}</p>
                    )}
                  </div>
                </div>
                <span className="text-xs font-medium text-muted-foreground">{service.count}x</span>
              </div>
            ))}
            <Link to="/servicos" className="inline-block text-xs font-medium text-primary hover:underline">
              Ver catálogo completo →
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
