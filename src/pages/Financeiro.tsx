import { NavLink, Navigate, Route, Routes } from "react-router-dom";

import { cn } from "@/lib/utils";
import { FinanceEntryList } from "@/pages/financeiro/FinanceEntryList";
import Fluxo from "@/pages/financeiro/Fluxo";

const TABS = [
  { to: "/financeiro/entradas", label: "Entradas" },
  { to: "/financeiro/saidas", label: "Saídas" },
  { to: "/financeiro/fluxo", label: "Fluxo de caixa" },
];

export default function Financeiro() {
  return (
    <div className="space-y-6">
      <nav className="inline-flex items-center gap-1 rounded-lg bg-muted p-1">
        {TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                isActive ? "bg-background text-foreground shadow" : "text-muted-foreground hover:text-foreground"
              )
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>

      <Routes>
        <Route index element={<Navigate to="entradas" replace />} />
        <Route
          path="entradas"
          element={
            <FinanceEntryList type="entrada" title="Entradas" description="Recebimentos de clientes e outras receitas" />
          }
        />
        <Route
          path="saidas"
          element={
            <FinanceEntryList type="saida" title="Saídas" description="Materiais, mão de obra e demais despesas" />
          }
        />
        <Route path="fluxo" element={<Fluxo />} />
      </Routes>
    </div>
  );
}
