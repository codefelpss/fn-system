import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Navigate, useNavigate } from "react-router-dom";

import { useAuth } from "@/contexts/AuthContext";
import { MarbleBackground } from "@/components/layout/MarbleBackground";
import { Logo } from "@/components/layout/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";

const loginSchema = z.object({
  email: z.string().email("Informe um e-mail válido"),
  password: z.string().min(1, "Informe a senha"),
});

const inviteSchema = z.object({
  inviteCode: z.string().min(4, "Código de convite inválido"),
  fullName: z.string().min(2, "Informe seu nome completo"),
  email: z.string().email("Informe um e-mail válido"),
  password: z.string().min(6, "A senha deve ter ao menos 6 caracteres"),
});

type LoginForm = z.infer<typeof loginSchema>;
type InviteForm = z.infer<typeof inviteSchema>;

export default function Login() {
  const { user, profile, loading, signIn, redeemInvite } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const inviteForm = useForm<InviteForm>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { inviteCode: "", fullName: "", email: "", password: "" },
  });

  useEffect(() => {
    if (!loading && user && profile) {
      navigate("/dashboard", { replace: true });
    }
  }, [loading, user, profile, navigate]);

  if (!loading && user && profile) {
    return <Navigate to="/dashboard" replace />;
  }

  async function onLogin(values: LoginForm) {
    setSubmitting(true);
    try {
      await signIn(values.email, values.password);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      toast.error("Não foi possível entrar", {
        description: error instanceof Error ? error.message : "Verifique seus dados e tente novamente.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function onInvite(values: InviteForm) {
    setSubmitting(true);
    try {
      await redeemInvite(values);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      toast.error("Não foi possível usar o convite", {
        description: error instanceof Error ? error.message : "Verifique o código e tente novamente.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-12">
      <MarbleBackground />

      <Card className="relative z-10 w-full max-w-md">
        <CardHeader className="items-center text-center">
          <Logo className="mb-2 flex-col text-center" showName={false} />
          <CardTitle className="font-serif text-2xl">FN Texturas</CardTitle>
          <CardDescription>Sistema de gestão interno</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="entrar">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="entrar">Entrar</TabsTrigger>
              <TabsTrigger value="convite">Convite</TabsTrigger>
            </TabsList>

            <TabsContent value="entrar">
              <form className="space-y-4 pt-4" onSubmit={loginForm.handleSubmit(onLogin)}>
                <div className="space-y-2">
                  <Label htmlFor="email">E-mail</Label>
                  <Input id="email" type="email" placeholder="voce@fntexturas.com" {...loginForm.register("email")} />
                  {loginForm.formState.errors.email && (
                    <p className="text-xs text-destructive">{loginForm.formState.errors.email.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Senha</Label>
                  <Input id="password" type="password" {...loginForm.register("password")} />
                  {loginForm.formState.errors.password && (
                    <p className="text-xs text-destructive">{loginForm.formState.errors.password.message}</p>
                  )}
                </div>
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? "Entrando…" : "Entrar"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="convite">
              <form className="space-y-4 pt-4" onSubmit={inviteForm.handleSubmit(onInvite)}>
                <div className="space-y-2">
                  <Label htmlFor="inviteCode">Código de convite</Label>
                  <Input
                    id="inviteCode"
                    placeholder="ABC12345"
                    className="uppercase"
                    {...inviteForm.register("inviteCode")}
                  />
                  {inviteForm.formState.errors.inviteCode && (
                    <p className="text-xs text-destructive">{inviteForm.formState.errors.inviteCode.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fullName">Nome completo</Label>
                  <Input id="fullName" {...inviteForm.register("fullName")} />
                  {inviteForm.formState.errors.fullName && (
                    <p className="text-xs text-destructive">{inviteForm.formState.errors.fullName.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="inviteEmail">E-mail</Label>
                  <Input id="inviteEmail" type="email" {...inviteForm.register("email")} />
                  {inviteForm.formState.errors.email && (
                    <p className="text-xs text-destructive">{inviteForm.formState.errors.email.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="invitePassword">Crie uma senha</Label>
                  <Input id="invitePassword" type="password" {...inviteForm.register("password")} />
                  {inviteForm.formState.errors.password && (
                    <p className="text-xs text-destructive">{inviteForm.formState.errors.password.message}</p>
                  )}
                </div>
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? "Validando…" : "Entrar com convite"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
