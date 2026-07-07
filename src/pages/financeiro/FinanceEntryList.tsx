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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Database } from "@/integrations/supabase/types";

type FinanceEntry = Database["public"]["Tables"]["finance_entries"]["Row"];
type EntryType = "entrada" | "saida";

const NONE = "none";

const entrySchema = z.object({
  amount: z.coerce.number().positive("Informe um valor válido"),
  category: z.string().optional(),
  description: z.string().optional(),
  entry_date: z.string().min(1, "Informe a data"),
  client_id: z.string().optional(),
  service_id: z.string().optional(),
});

type EntryForm = z.infer<typeof entrySchema>;

function today() {
  return new Date().toISOString().slice(0, 10);
}

const emptyForm: EntryForm = {
  amount: 0,
  category: "",
  description: "",
  entry_date: today(),
  client_id: NONE,
  service_id: NONE,
};

interface FinanceEntryListProps {
  type: EntryType;
  title: string;
  description: string;
}

export function FinanceEntryList({ type, title, description }: FinanceEntryListProps) {
  const { profile } = useAuth();
  const { list, create, update, remove } = useCrudTable("finance_entries", {
    orderBy: "entry_date",
    ascending: false,
  });
  const clients = useCrudTable("clients", { orderBy: "name", ascending: true });
  const services = useCrudTable("services", { orderBy: "name", ascending: true });

  const entries = (list.data ?? []).filter((entry) => entry.type === type);
  const total = entries.reduce((sum, entry) => sum + Number(entry.amount), 0);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<FinanceEntry | null>(null);

  const form = useForm<EntryForm>({ resolver: zodResolver(entrySchema), defaultValues: emptyForm });

  function openCreate() {
    setEditing(null);
    form.reset(emptyForm);
    setOpen(true);
  }

  function openEdit(entry: FinanceEntry) {
    setEditing(entry);
    form.reset({
      amount: Number(entry.amount),
      category: entry.category ?? "",
      description: entry.description ?? "",
      entry_date: entry.entry_date,
      client_id: entry.client_id ?? NONE,
      service_id: entry.service_id ?? NONE,
    });
    setOpen(true);
  }

  async function onSubmit(values: EntryForm) {
    if (!profile) return;
    try {
      const payload = {
        type,
        amount: values.amount,
        category: values.category || null,
        description: values.description || null,
        entry_date: values.entry_date,
        client_id: values.client_id && values.client_id !== NONE ? values.client_id : null,
        service_id: values.service_id && values.service_id !== NONE ? values.service_id : null,
      };
      if (editing) {
        await update.mutateAsync({ id: editing.id, values: payload });
        toast.success("Lançamento atualizado");
      } else {
        await create.mutateAsync({ ...payload, company_id: profile.companyId, created_by: profile.id });
        toast.success("Lançamento registrado");
      }
      setOpen(false);
    } catch (error) {
      toast.error("Erro ao salvar lançamento", {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  }

  async function onDelete(id: string) {
    try {
      await remove.mutateAsync(id);
      toast.success("Lançamento removido");
    } catch (error) {
      toast.error("Erro ao remover lançamento", {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  }

  function clientName(id: string | null) {
    return clients.list.data?.find((c) => c.id === id)?.name;
  }
  function serviceName(id: string | null) {
    return services.list.data?.find((s) => s.id === id)?.name;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold">{title}</h1>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Novo lançamento
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? "Editar lançamento" : "Novo lançamento"}</DialogTitle>
            </DialogHeader>
            <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="amount">Valor</Label>
                  <Input id="amount" type="number" step="0.01" min="0" {...form.register("amount")} />
                  {form.formState.errors.amount && (
                    <p className="text-xs text-destructive">{form.formState.errors.amount.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="entry_date">Data</Label>
                  <Input id="entry_date" type="date" {...form.register("entry_date")} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Categoria</Label>
                <Input id="category" placeholder="Aplicação, material, transporte…" {...form.register("category")} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Cliente</Label>
                  <Controller
                    control={form.control}
                    name="client_id"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NONE}>Nenhum</SelectItem>
                          {clients.list.data?.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Acabamento</Label>
                  <Controller
                    control={form.control}
                    name="service_id"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NONE}>Nenhum</SelectItem>
                          {services.list.data?.map((s) => (
                            <SelectItem key={s.id} value={s.id}>
                              {s.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Descrição</Label>
                <Textarea id="description" {...form.register("description")} />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={create.isPending || update.isPending}>
                  {editing ? "Salvar alterações" : "Registrar"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Lançamentos</CardTitle>
          <span className={`font-serif text-xl font-semibold ${type === "entrada" ? "text-success" : "text-destructive"}`}>
            {formatCurrency(total)}
          </span>
        </CardHeader>
        <CardContent>
          {list.isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : entries.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Nenhum lançamento ainda.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Cliente / Acabamento</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead className="w-24 text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>{formatDate(entry.entry_date)}</TableCell>
                    <TableCell className="text-muted-foreground">{entry.category || "—"}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {[clientName(entry.client_id), serviceName(entry.service_id)].filter(Boolean).join(" · ") ||
                        "—"}
                    </TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(Number(entry.amount))}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(entry)}>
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
                              <AlertDialogTitle>Remover lançamento?</AlertDialogTitle>
                              <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={() => onDelete(entry.id)}>Remover</AlertDialogAction>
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
