import { describe, expect, it } from "vitest";

import { canAccessModule, canPerform, getModulesForRole } from "./permissions";

describe("permissions", () => {
  it("admin can access every module", () => {
    const modules = getModulesForRole("admin");
    expect(modules).toEqual([
      "dashboard",
      "clientes",
      "servicos",
      "financeiro",
      "agenda",
      "relatorios",
      "configuracoes",
    ]);
  });

  it("funcionario only accesses dashboard, clientes, servicos e agenda", () => {
    const modules = getModulesForRole("funcionario");
    expect(modules).toEqual(["dashboard", "clientes", "servicos", "agenda"]);
  });

  it("funcionario cannot access financeiro, relatorios ou configuracoes", () => {
    expect(canAccessModule("funcionario", "financeiro")).toBe(false);
    expect(canAccessModule("funcionario", "relatorios")).toBe(false);
    expect(canAccessModule("funcionario", "configuracoes")).toBe(false);
  });

  it("admin can access financeiro", () => {
    expect(canAccessModule("admin", "financeiro")).toBe(true);
  });

  it("canPerform denies any action for a module the role cannot access", () => {
    expect(canPerform("funcionario", "financeiro", "view")).toBe(false);
    expect(canPerform("funcionario", "financeiro", "edit")).toBe(false);
  });

  it("canPerform allows view/edit for an accessible module", () => {
    expect(canPerform("funcionario", "clientes", "view")).toBe(true);
    expect(canPerform("funcionario", "clientes", "edit")).toBe(true);
  });
});
