import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Role } from "@/lib/permissions";

let mockRole: Role = "admin";

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    profile: { id: "1", companyId: "company-1", role: mockRole, fullName: "Teste", email: "teste@fntexturas.com" },
  }),
}));

import { usePermissions } from "./usePermissions";

describe("usePermissions", () => {
  it("exposes every module for an admin profile", () => {
    mockRole = "admin";
    const { result } = renderHook(() => usePermissions());
    expect(result.current.role).toBe("admin");
    expect(result.current.canAccessModule("financeiro")).toBe(true);
    expect(result.current.modules).toContain("relatorios");
  });

  it("hides financeiro, relatorios e configuracoes for a funcionario profile", () => {
    mockRole = "funcionario";
    const { result } = renderHook(() => usePermissions());
    expect(result.current.role).toBe("funcionario");
    expect(result.current.canAccessModule("financeiro")).toBe(false);
    expect(result.current.canAccessModule("clientes")).toBe(true);
    expect(result.current.modules).not.toContain("financeiro");
  });
});
