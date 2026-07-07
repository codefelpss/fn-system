import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Pencil, Plus, Trash2, MapPin } from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";
import { useCrudTable } from "@/hooks/useCrudTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { cn, formatDate } from "@/lib/utils";
import type { Database } from "@/integrations/supabase/types";

type AgendaEvent = Database["public"]["Tables"]["agenda_events"]["Row"];

const NONE = "none";

const eventSchema = z.object({
  title: z.string().min(2, "Informe o título do evento"),
  description: z.string().optional(),
  start_at: z.string().min(1, "Informe a data/hora de início"),
  end_at: z.string().optional(),
  location: z.string().optional(),
  client_id: z.string().optional(),
  service_id: z.string().optional(),
});

type EventForm = z.infer<typeof eventSchema>;

const emptyForm: EventForm = {
  title: "",
  description: "",
  start_at: "",
  end_at: "",
  location: "",
  client_id: NONE,
  service_id: NONE,
};

function toDateTimeLocal(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function Agenda() {
  const { profile } = useAuth();
  const { list, create, update, remove } = useCrudTable("agenda_events", {
    orderBy: "start_at",
    ascending: true,
  });
  const clients = useCrudTable("clients", { orderBy: "name", ascending: true });
  const services = useCrudTable("services", { orderBy: "name", ascending: true });

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AgendaEvent | null>(null);

  const form = useForm<EventForm>({ resolver: zodResolver(eventSchema), defaultValues: emptyForm });

  function openCreate() {
    setEditing(null);
    form.reset(emptyForm);
    setOpen(true);
  }

  function openEdit(event: AgendaEvent) {
    setEditing(event);
    form.reset({
      title: event.title,
      description: event.description ?? "",
      start_at: toDateTimeLocal(event.start_at),
      end_at: toDateTimeLocal(event.end_at),
      location: event.location ?? "",
      client_id: event.client_id ?? NONE,
      service_id: event.service_id ?? NONE,
    });
    setOpen(true);
  }

  async function onSubmit(values: EventForm) {
    if (!profile) return;
    try {
      const payload = {
        title: values.title,
        description: values.description || null,
        start_at: new Date(values.start_at).toISOString(),
        end_at: values.end_at ? new Date(values.end_at).toISOString() : null,
        location: values.location || null,
        client_id: values.client_id && values.client_id !== NONE ? values.client_id : null,
        service_id: values.service_id && values.service_id !== NONE ? values.service_id : null,
      };
      if (editing) {
        await update.mutateAsync({ id: editing.id, values: payload });
        toast.success("Evento atualizado");
      } else {
        await create.mutateAsync({ ...payload, company_id: profile.companyId, created_by: profile.id });
        toast.success("Evento agendado");
      }
      setOpen(false);
    } catch (error) {
      toast.error("Erro ao salvar evento", { description: error instanceof Error ? error.message : undefined });
    }
  }

  async function onDelete(id: string) {
    try {
      await remove.mutateAsync(id);
      toast.success("Evento removido");
    } catch (error) {
      toast.error("Erro ao remover evento", { description: error instanceof Error ? error.message : undefined });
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
          <h1 className="font-serif text-2xl font-semibold">Agenda</h1>
          <p className="text-sm text-muted-foreground">Visitas técnicas e aplicações agendadas</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Novo evento
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? "Editar evento" : "Novo evento"}</DialogTitle>
            </DialogHeader>
            <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
              <div className="space-y-2">
                <Label htmlFor="title">Título</Label>
                <Input id="title" placeholder="Visita técnica — Apto 302" {...form.register("title")} />
                {form.formState.errors.title && (
                  <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start_at">Início</Label>
                  <Input id="start_at" type="datetime-local" {...form.register("start_at")} />
                  {form.formState.errors.start_at && (
                    <p className="text-xs text-destructive">{form.formState.errors.start_at.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end_at">Fim (opcional)</Label>
                  <Input id="end_at" type="datetime-local" {...form.register("end_at")} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="location">Local</Label>
                <Input id="location" {...form.register("location")} />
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
                <Label htmlFor="description">Observações</Label>
                <Textarea id="description" {...form.register("description")} />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={create.isPending || update.isPending}>
                  {editing ? "Salvar alterações" : "Agendar"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Eventos</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {list.isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : (list.data?.length ?? 0) === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Nenhum evento agendado ainda.</p>
          ) : (
            list.data?.map((event) => (
              <div
                key={event.id}
                className={cn(
                  "flex flex-col gap-2 divider-gold border-t pt-4 first:border-t-0 first:pt-0 sm:flex-row sm:items-center sm:justify-between"
                )}
              >
                <div>
                  <p className="font-medium">{event.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(event.start_at)} às{" "}
                    {new Date(event.start_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                    {event.location && (
                      <span className="ml-2 inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {event.location}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {clientName(event.client_id) && `Cliente: ${clientName(event.client_id)} `}
                    {serviceName(event.service_id) && `· Acabamento: ${serviceName(event.service_id)}`}
                  </p>
                </div>
                <div className="flex gap-1 self-end sm:self-auto">
                  <Button variant="ghost" size="icon" onClick={() => openEdit(event)}>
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
                        <AlertDialogTitle>Remover evento?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Esta ação não pode ser desfeita. "{event.title}" será removido da agenda.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => onDelete(event.id)}>Remover</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
