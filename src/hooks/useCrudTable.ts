import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type TableName = keyof Database["public"]["Tables"];
type Row<T extends TableName> = Database["public"]["Tables"][T]["Row"];
type InsertRow<T extends TableName> = Database["public"]["Tables"][T]["Insert"];
type UpdateRow<T extends TableName> = Database["public"]["Tables"][T]["Update"];

interface UseCrudTableOptions {
  orderBy?: string;
  ascending?: boolean;
}

// Generic wrapper over a dynamic table name: supabase-js can't narrow its fluent builder types
// from a type parameter, so we cast at the boundary and rely on Row<T>/InsertRow<T>/UpdateRow<T>
// to keep the public API type-safe.
export function useCrudTable<T extends TableName>(table: T, options: UseCrudTableOptions = {}) {
  const queryClient = useQueryClient();
  const queryKey = [table, options.orderBy ?? "created_at", options.ascending ?? false] as const;
  const from = () => supabase.from(table) as any;

  const list = useQuery({
    queryKey,
    queryFn: async () => {
      const query = from()
        .select("*")
        .order(options.orderBy ?? "created_at", { ascending: options.ascending ?? false });
      const { data, error } = await query;
      if (error) throw error;
      return data as Row<T>[];
    },
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: [table] });

  const create = useMutation({
    mutationFn: async (values: InsertRow<T>) => {
      const { data, error } = await from().insert(values).select().single();
      if (error) throw error;
      return data as Row<T>;
    },
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: async ({ id, values }: { id: string; values: UpdateRow<T> }) => {
      const { data, error } = await from().update(values).eq("id", id).select().single();
      if (error) throw error;
      return data as Row<T>;
    },
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await from().delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  return { list, create, update, remove };
}
