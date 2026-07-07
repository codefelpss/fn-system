import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useCrudTable } from "@/hooks/useCrudTable";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";

const MONTH_LABELS = [
  "Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez",
];

const PIE_COLORS = [
  "hsl(38 45% 45%)",
  "hsl(32 40% 55%)",
  "hsl(220 10% 40%)",
  "hsl(205 60% 45%)",
  "hsl(150 45% 32%)",
];

export default function Relatorios() {
  const financeEntries = useCrudTable("finance_entries", { orderBy: "entry_date", ascending: true });
  const clients = useCrudTable("clients", { orderBy: "created_at", ascending: true });
  const services = useCrudTable("services", { orderBy: "name", ascending: true });

  const revenueByMonth = useMemo(() => {
    const buckets = new Map<string, number>();
    for (const entry of financeEntries.list.data ?? []) {
      if (entry.type !== "entrada") continue;
      const date = new Date(entry.entry_date);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      buckets.set(key, (buckets.get(key) ?? 0) + Number(entry.amount));
    }
    return Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => ({ month: MONTH_LABELS[Number(key.split("-")[1]) - 1], Faturamento: value }));
  }, [financeEntries.list.data]);

  const topServices = useMemo(() => {
    const counts = new Map<string, { name: string; total: number }>();
    for (const entry of financeEntries.list.data ?? []) {
      if (entry.type !== "entrada" || !entry.service_id) continue;
      const service = services.list.data?.find((s) => s.id === entry.service_id);
      if (!service) continue;
      const current = counts.get(service.id) ?? { name: service.name, total: 0 };
      current.total += Number(entry.amount);
      counts.set(service.id, current);
    }
    return Array.from(counts.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [financeEntries.list.data, services.list.data]);

  const clientsByMonth = useMemo(() => {
    const buckets = new Map<string, number>();
    for (const client of clients.list.data ?? []) {
      const date = new Date(client.created_at);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
    return Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => ({ month: MONTH_LABELS[Number(key.split("-")[1]) - 1], "Novos clientes": value }));
  }, [clients.list.data]);

  const isLoading = financeEntries.list.isLoading || clients.list.isLoading || services.list.isLoading;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold">Relatórios</h1>
        <p className="text-sm text-muted-foreground">Indicadores de faturamento, acabamentos e clientes</p>
      </div>

      {isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Faturamento por período</CardTitle>
              <CardDescription>Entradas registradas no Financeiro</CardDescription>
            </CardHeader>
            <CardContent>
              {revenueByMonth.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">Sem dados de faturamento ainda.</p>
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenueByMonth}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(32 15% 85%)" />
                      <XAxis dataKey="month" stroke="hsl(220 8% 40%)" fontSize={12} />
                      <YAxis stroke="hsl(220 8% 40%)" fontSize={12} tickFormatter={(v) => formatCurrency(v)} width={90} />
                      <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      <Bar dataKey="Faturamento" fill="hsl(38 45% 45%)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Acabamentos mais vendidos</CardTitle>
              <CardDescription>Por faturamento vinculado</CardDescription>
            </CardHeader>
            <CardContent>
              {topServices.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">Sem vendas vinculadas a acabamentos ainda.</p>
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={topServices}
                        dataKey="total"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={90}
                        label={(entry) => entry.name}
                      >
                        {topServices.map((entry, index) => (
                          <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => formatCurrency(value)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Clientes por mês</CardTitle>
              <CardDescription>Novos cadastros de clientes</CardDescription>
            </CardHeader>
            <CardContent>
              {clientsByMonth.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">Sem clientes cadastrados ainda.</p>
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={clientsByMonth}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(32 15% 85%)" />
                      <XAxis dataKey="month" stroke="hsl(220 8% 40%)" fontSize={12} />
                      <YAxis stroke="hsl(220 8% 40%)" fontSize={12} allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="Novos clientes" fill="hsl(205 60% 45%)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
