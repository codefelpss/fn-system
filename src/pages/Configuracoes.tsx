import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, RefreshCw } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import type { Role } from "@/lib/permissions";

export default function Configuracoes() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = profile?.role === "admin";
  const [copied, setCopied] = useState(false);

  const company = useQuery({
    queryKey: ["company", profile?.companyId],
    enabled: !!profile,
    queryFn: async () => {
      const { data, error } = await supabase.from("companies").select("*").single();
      if (error) throw error;
      return data;
    },
  });

  const teamMembers = useQuery({
    queryKey: ["profiles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").order("full_name");
      if (error) throw error;
      return data;
    },
  });

  const regenerateCode = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("regenerate_invite_code");
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success("Novo código de convite gerado");
      queryClient.invalidateQueries({ queryKey: ["company"] });
    },
    onError: (error) => {
      toast.error("Erro ao gerar código", { description: error instanceof Error ? error.message : undefined });
    },
  });

  const updateRole = useMutation({
    mutationFn: async ({ id, role }: { id: string; role: Role }) => {
      const { error } = await supabase.from("profiles").update({ role }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Papel do usuário atualizado");
      queryClient.invalidateQueries({ queryKey: ["profiles"] });
    },
    onError: (error) => {
      toast.error("Erro ao atualizar papel", { description: error instanceof Error ? error.message : undefined });
    },
  });

  async function copyInviteCode() {
    if (!company.data) return;
    await navigator.clipboard.writeText(company.data.invite_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold">Configurações</h1>
        <p className="text-sm text-muted-foreground">Dados da empresa e gestão de usuários</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Empresa</CardTitle>
          <CardDescription>Informações gerais da FN Texturas</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {company.isLoading ? (
            <Skeleton className="h-10 w-full" />
          ) : (
            <div className="space-y-2">
              <Label>Nome da empresa</Label>
              <Input value={company.data?.name ?? ""} readOnly />
            </div>
          )}

          {isAdmin && (
            <div className="space-y-2">
              <Label>Código de convite para funcionários</Label>
              <div className="flex gap-2">
                <Input value={company.data?.invite_code ?? ""} readOnly className="font-mono uppercase" />
                <Button variant="outline" size="icon" onClick={copyInviteCode} title="Copiar código">
                  <Copy className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => regenerateCode.mutate()}
                  disabled={regenerateCode.isPending}
                  title="Gerar novo código"
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
              {copied && <p className="text-xs text-success">Código copiado!</p>}
              <p className="text-xs text-muted-foreground">
                Compartilhe este código com novos funcionários. Eles podem usá-lo na aba "Convite" da tela de login.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Usuários</CardTitle>
          <CardDescription>Equipe com acesso ao sistema</CardDescription>
        </CardHeader>
        <CardContent>
          {teamMembers.isLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>E-mail</TableHead>
                  <TableHead className="w-40">Papel</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {teamMembers.data?.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell className="font-medium">{member.full_name}</TableCell>
                    <TableCell className="text-muted-foreground">{member.email}</TableCell>
                    <TableCell>
                      {isAdmin && member.id !== profile?.id ? (
                        <Select
                          value={member.role}
                          onValueChange={(role) => updateRole.mutate({ id: member.id, role: role as Role })}
                        >
                          <SelectTrigger className="h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="funcionario">Funcionário</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <Badge variant={member.role === "admin" ? "default" : "secondary"} className="capitalize">
                          {member.role}
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
