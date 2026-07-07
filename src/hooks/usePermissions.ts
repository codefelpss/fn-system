import { useAuth } from "@/contexts/AuthContext";
import { canAccessModule, canPerform, getModulesForRole, type Action, type Module } from "@/lib/permissions";

export function usePermissions() {
  const { profile } = useAuth();
  const role = profile?.role ?? "funcionario";

  return {
    role,
    canAccessModule: (module: Module) => canAccessModule(role, module),
    canPerform: (module: Module, action: Action) => canPerform(role, module, action),
    modules: getModulesForRole(role),
  };
}
