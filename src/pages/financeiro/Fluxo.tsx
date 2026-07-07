import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { useCrudTable } from "@/hooks/useCrudTable";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";

const MONTH_LABELS = [
  "Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez",
];

export default function Fluxo() {
  const { list } = useCrudTable("finance_entries", { orderBy: "entry_date", ascending: true });

  const monthly = useMemo(() => {
    const buckets = new Map<string, { entrada: number; saida: number }>();
    for (const entry of list.data ?? []) {
      const date = new Date(entry.entry_date);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const bucket = buckets.get(key) ?? { entrada: 0, saida: 0 };
      bucket[entry.type] += Number(entry.amount);
      buckets.set(key, bucket);
    }
    return Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, values]) => {
        const [, month] = key.split("-");
        return {
          month: MONTH_LABELS[Number(month) - 1],
          Entradas: values.entrada,
          Saídas: values.saida,
          Saldo: values.entrada - values.saida,
        };
      });
  }, [list.data]);

  const totals = monthly.reduce(
    (acc, m) => ({
      entradas: acc.entradas + m.Entradas,
      saidas: acc.saidas + m.Saídas,
    }),
    { entradas: 0, saidas: 0 }
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold">Fluxo de caixa</h1>
        <p className="text-sm text-muted-foreground">Entradas e saídas consolidadas por mês</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total de entradas</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-serif text-2xl font-semibold text-success">{formatCurrency(totals.entradas)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total de saídas</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-serif text-2xl font-semibold text-destructive">{formatCurrency(totals.saidas)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Saldo</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-serif text-2xl font-semibold">{formatCurrency(totals.entradas - totals.saidas)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Evolução mensal</CardTitle>
        </CardHeader>
        <CardContent>
          {list.isLoading ? (
            <Skeleton className="h-80 w-full" />
          ) : monthly.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Nenhum lançamento registrado ainda.</p>
          ) : (
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(32 15% 85%)" />
                  <XAxis dataKey="month" stroke="hsl(220 8% 40%)" fontSize={12} />
                  <YAxis stroke="hsl(220 8% 40%)" fontSize={12} tickFormatter={(v) => formatCurrency(v)} width={90} />
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  <Legend />
                  <Bar dataKey="Entradas" fill="hsl(150 45% 32%)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Saídas" fill="hsl(0 70% 50%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
