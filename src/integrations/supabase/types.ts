export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      call_signals: {
        Row: {
          call_id: string
          created_at: string
          id: string
          kind: string
          origin_id: string
          payload: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          call_id: string
          created_at?: string
          id?: string
          kind: string
          origin_id: string
          payload: NonNullable<Json>
        }
        Update: {
          call_id?: string
          created_at?: string
          id?: string
          kind?: string
          origin_id?: string
          payload?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "call_signals_call_id_fkey"
            columns: ["call_id"]
            isOneToOne: false
            referencedRelation: "calls"
            referencedColumns: ["id"]
          },
        ]
      }
      calls: {
        Row: {
          answered_at: string | null
          callee_id: string
          caller_id: string
          created_at: string
          ended_at: string | null
          id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          answered_at?: string | null
          callee_id: string
          caller_id: string
          created_at?: string
          ended_at?: string | null
          id?: string
          status?: string
        }
        Update: {
          answered_at?: string | null
          callee_id?: string
          caller_id?: string
          created_at?: string
          ended_at?: string | null
          id?: string
          status?: string
        }
        Relationships: []
      }
      contacts: {
        Row: {
          contact_id: string
          created_at: string
          id: string
          label: string | null
          memo: string | null
          nickname_first: string | null
          nickname_last: string | null
          owner_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_id: string
          created_at?: string
          id?: string
          label?: string | null
          memo?: string | null
          nickname_first?: string | null
          nickname_last?: string | null
          owner_id: string
          updated_at?: string
        }
        Update: {
          contact_id?: string
          created_at?: string
          id?: string
          label?: string | null
          memo?: string | null
          nickname_first?: string | null
          nickname_last?: string | null
          owner_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      group_members: {
        Row: {
          created_at: string
          group_id: string
          id: string
          member_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          member_id: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_note_reactions: {
        Row: {
          account_id: string
          created_at: string
          note_id: string
          reaction: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          note_id: string
          reaction: string
        }
        Update: {
          account_id?: string
          created_at?: string
          note_id?: string
          reaction?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_note_reactions_note_id_fkey"
            columns: ["note_id"]
            isOneToOne: false
            referencedRelation: "group_notes"
            referencedColumns: ["id"]
          },
        ]
      }
      group_notes: {
        Row: {
          author_id: string
          body: string
          created_at: string
          edited_at: string | null
          group_id: string
          hidden_for: string[]
          id: string
          media: Json | null
          media_kind: string | null
          media_seconds: number | null
          media_url: string | null
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body?: string
          created_at?: string
          edited_at?: string | null
          group_id: string
          hidden_for?: string[]
          id?: string
          media?: Json | null
          media_kind?: string | null
          media_seconds?: number | null
          media_url?: string | null
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          edited_at?: string | null
          group_id?: string
          hidden_for?: string[]
          id?: string
          media?: Json | null
          media_kind?: string | null
          media_seconds?: number | null
          media_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "group_notes_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      note_reactions: {
        Row: {
          account_id: string
          created_at: string
          note_id: string
          reaction: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          note_id: string
          reaction: string
        }
        Update: {
          account_id?: string
          created_at?: string
          note_id?: string
          reaction?: string
        }
        Relationships: [
          {
            foreignKeyName: "note_reactions_note_id_fkey"
            columns: ["note_id"]
            isOneToOne: false
            referencedRelation: "notes"
            referencedColumns: ["id"]
          },
        ]
      }
      notes: {
        Row: {
          addressee_id: string
          author_id: string
          body: string
          created_at: string
          edited_at: string | null
          hidden_for: string[]
          id: string
          media: Json | null
          media_kind: string | null
          media_seconds: number | null
          media_url: string | null
          read_at: string | null
        }
        ComputedFields: never
        Insert: {
          addressee_id: string
          author_id: string
          body?: string
          created_at?: string
          edited_at?: string | null
          hidden_for?: string[]
          id?: string
          media?: Json | null
          media_kind?: string | null
          media_seconds?: number | null
          media_url?: string | null
          read_at?: string | null
        }
        Update: {
          addressee_id?: string
          author_id?: string
          body?: string
          created_at?: string
          edited_at?: string | null
          hidden_for?: string[]
          id?: string
          media?: Json | null
          media_kind?: string | null
          media_seconds?: number | null
          media_url?: string | null
          read_at?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          first_name: string
          id: string
          last_name: string
          talkloop_number: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          first_name: string
          id: string
          last_name: string
          talkloop_number: string
        }
        Update: {
          created_at?: string
          email?: string
          first_name?: string
          id?: string
          last_name?: string
          talkloop_number?: string
        }
        Relationships: []
      }
      push_endpoints: {
        Row: {
          account_id: string
          auth_key: string
          created_at: string
          endpoint: string
          p256dh: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          auth_key: string
          created_at?: string
          endpoint: string
          p256dh: string
        }
        Update: {
          account_id?: string
          auth_key?: string
          created_at?: string
          endpoint?: string
          p256dh?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_read_note_media: { Args: { _path: string }; Returns: boolean }
      get_profiles_public: {
        Args: { _ids: string[] }
        Returns: {
          first_name: string
          id: string
          last_name: string
          talkloop_number: string
        }[]
      }
      is_group_member: {
        Args: { _group_id: string; _member_id: string }
        Returns: boolean
      }
      lookup_by_number: {
        Args: { _number: string }
        Returns: {
          first_name: string
          id: string
          last_name: string
          talkloop_number: string
        }[]
      }
      search_profiles_by_name: {
        Args: { _query: string }
        Returns: {
          first_name: string
          id: string
          last_name: string
          talkloop_number: string
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
