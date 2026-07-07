export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      companies: {
        Row: {
          id: string;
          name: string;
          invite_code: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          invite_code: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          invite_code?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          company_id: string;
          role: "admin" | "funcionario";
          full_name: string;
          email: string;
          created_at: string;
        };
        Insert: {
          id: string;
          company_id: string;
          role: "admin" | "funcionario";
          full_name: string;
          email: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          role?: "admin" | "funcionario";
          full_name?: string;
          email?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      clients: {
        Row: {
          id: string;
          company_id: string;
          name: string;
          document: string | null;
          email: string | null;
          phone: string | null;
          address: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          name: string;
          document?: string | null;
          email?: string | null;
          phone?: string | null;
          address?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          name?: string;
          document?: string | null;
          email?: string | null;
          phone?: string | null;
          address?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      services: {
        Row: {
          id: string;
          company_id: string;
          name: string;
          description: string | null;
          finish_color: string | null;
          price: number | null;
          unit: string;
          active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          name: string;
          description?: string | null;
          finish_color?: string | null;
          price?: number | null;
          unit?: string;
          active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          name?: string;
          description?: string | null;
          finish_color?: string | null;
          price?: number | null;
          unit?: string;
          active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      finance_entries: {
        Row: {
          id: string;
          company_id: string;
          type: "entrada" | "saida";
          amount: number;
          category: string | null;
          description: string | null;
          entry_date: string;
          client_id: string | null;
          service_id: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          type: "entrada" | "saida";
          amount: number;
          category?: string | null;
          description?: string | null;
          entry_date?: string;
          client_id?: string | null;
          service_id?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          type?: "entrada" | "saida";
          amount?: number;
          category?: string | null;
          description?: string | null;
          entry_date?: string;
          client_id?: string | null;
          service_id?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      agenda_events: {
        Row: {
          id: string;
          company_id: string;
          title: string;
          description: string | null;
          start_at: string;
          end_at: string | null;
          location: string | null;
          client_id: string | null;
          service_id: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          title: string;
          description?: string | null;
          start_at: string;
          end_at?: string | null;
          location?: string | null;
          client_id?: string | null;
          service_id?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          title?: string;
          description?: string | null;
          start_at?: string;
          end_at?: string | null;
          location?: string | null;
          client_id?: string | null;
          service_id?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      current_company_id: {
        Args: Record<string, never>;
        Returns: string;
      };
      current_role: {
        Args: Record<string, never>;
        Returns: string;
      };
      create_company_and_admin: {
        Args: { p_company_name: string; p_full_name: string };
        Returns: Database["public"]["Tables"]["companies"]["Row"];
      };
      redeem_invite_code: {
        Args: { p_invite_code: string; p_full_name: string };
        Returns: Database["public"]["Tables"]["profiles"]["Row"];
      };
      regenerate_invite_code: {
        Args: Record<string, never>;
        Returns: Database["public"]["Tables"]["companies"]["Row"];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
