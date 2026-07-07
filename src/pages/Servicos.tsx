import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";
import { useCrudTable } from "@/hooks/useCrudTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/utils";
import type { Database } from "@/integrations/supabase/types";

type Service = Database["public"]["Tables"]["services"]["Row"];

const serviceSchema = z.object({
  name: z.string().min(2, "Informe o nome do acabamento"),
  description: z.string().optional(),
  finish_color: z.string().optional(),
  price: z.coerce.number().min(0, "Informe um preço válido").optional(),
  unit: z.string().min(1, "Informe a unidade"),
  active: z.boolean(),
});

type ServiceForm = z.infer<typeof serviceSchema>;

const emptyForm: ServiceForm = {
  name: "",
  description: "",
  finish_color: "",
  price: undefined,
  unit: "m²",
  active: true,
};

export default function Servicos() {
  const { profile } = useAuth();
  const { list, create, update, remove } = useCrudTable("services", { orderBy: "name", ascending: true });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);

  const form = useForm<ServiceForm>({ resolver: zodResolver(serviceSchema), defaultValues: emptyForm });

  function openCreate() {
    setEditing(null);
    form.reset(emptyForm);
    setOpen(true);
  }

  function openEdit(service: Service) {
    setEditing(service);
    form.reset({
      name: service.name,
      description: service.description ?? "",
      finish_color: service.finish_color ?? "",
      price: service.price ?? undefined,
      unit: service.unit,
      active: service.active,
    });
    setOpen(true);
  }

  async function onSubmit(values: ServiceForm) {
    if (!profile) return;
    try {
      const payload = {
        name: values.name,
        description: values.description || null,
        finish_color: values.finish_color || null,
        price: values.price ?? null,
        unit: values.unit,
        active: values.active,
      };
      if (editing) {
        await update.mutateAsync({ id: editing.id, values: payload });
        toast.success("Acabamento atualizado");
      } else {
        await create.mutateAsync({ ...payload, company_id: profile.companyId });
        toast.success("Acabamento cadastrado");
      }
      setOpen(false);
    } catch (error) {
      toast.error("Erro ao salvar acabamento", {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  }

  async function onDelete(id: string) {
    try {
      await remove.mutateAsync(id);
      toast.success("Acabamento removido");
    } catch (error) {
      toast.error("Erro ao remover acabamento", {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold">Acabamentos</h1>
          <p className="text-sm text-muted-foreground">Catálogo de texturas marmorizadas da FN Texturas</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Novo acabamento
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? "Editar acabamento" : "Novo acabamento"}</DialogTitle>
            </DialogHeader>
            <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
              <div className="space-y-2">
                <Label htmlFor="name">Nome do acabamento</Label>
                <Input id="name" placeholder="Marmorato Carrara" {...form.register("name")} />
                {form.formState.errors.name && (
                  <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="finish_color">Tom / cor</Label>
                  <Input id="finish_color" placeholder="Branco perolado" {...form.register("finish_color")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="unit">Unidade</Label>
                  <Input id="unit" {...form.register("unit")} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Preço por m²</Label>
                <Input id="price" type="number" step="0.01" min="0" {...form.register("price")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Descrição</Label>
                <Textarea id="description" {...form.register("description")} />
              </div>
              <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
                <Label htmlFor="active" className="cursor-pointer">
                  Ativo no catálogo
                </Label>
                <Controller
                  control={form.control}
                  name="active"
                  render={({ field }) => (
                    <Switch id="active" checked={field.value} onCheckedChange={field.onChange} />
                  )}
                />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={create.isPending || update.isPending}>
                  {editing ? "Salvar alterações" : "Cadastrar"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Catálogo</CardTitle>
        </CardHeader>
        <CardContent>
          {list.isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (list.data?.length ?? 0) === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Nenhum acabamento cadastrado ainda.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Tom / cor</TableHead>
                  <TableHead>Preço</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-24 text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.data?.map((service) => (
                  <TableRow key={service.id}>
                    <TableCell className="font-medium">{service.name}</TableCell>
                    <TableCell className="text-muted-foreground">{service.finish_color || "—"}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {service.price != null ? `${formatCurrency(service.price)} / ${service.unit}` : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={service.active ? "success" : "outline"}>
                        {service.active ? "Ativo" : "Inativo"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(service)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remover acabamento?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Esta ação não pode ser desfeita. "{service.name}" será removido do catálogo.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={() => onDelete(service.id)}>Remover</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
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
