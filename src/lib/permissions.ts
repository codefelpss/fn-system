export type Role = "admin" | "funcionario";

export type Module =
  | "dashboard"
  | "clientes"
  | "servicos"
  | "financeiro"
  | "agenda"
  | "relatorios"
  | "configuracoes";

export type Action = "view" | "edit";

const MODULES_BY_ROLE: Record<Role, Module[]> = {
  admin: ["dashboard", "clientes", "servicos", "financeiro", "agenda", "relatorios", "configuracoes"],
  funcionario: ["dashboard", "clientes", "servicos", "agenda"],
};

export function canAccessModule(role: Role, module: Module): boolean {
  return MODULES_BY_ROLE[role]?.includes(module) ?? false;
}

export function canPerform(role: Role, module: Module, action: Action): boolean {
  if (!canAccessModule(role, module)) return false;
  if (action === "view") return true;
  // "financeiro" só é editável por admin (funcionário nem enxerga o módulo, mas mantemos a regra explícita)
  return true;
}

export function getModulesForRole(role: Role): Module[] {
  return MODULES_BY_ROLE[role] ?? [];
}
