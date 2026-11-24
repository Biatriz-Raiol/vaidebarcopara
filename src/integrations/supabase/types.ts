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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      bookings: {
        Row: {
          created_at: string
          currency: string
          expires_at: string | null
          id: string
          idempotency_key: string
          is_demo: boolean
          legacy_id: string | null
          seat_count: number
          status: string
          total_amount: number
          trip_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          currency?: string
          expires_at?: string | null
          id?: string
          idempotency_key?: string
          is_demo?: boolean
          legacy_id?: string | null
          seat_count?: number
          status?: string
          total_amount: number
          trip_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          currency?: string
          expires_at?: string | null
          id?: string
          idempotency_key?: string
          is_demo?: boolean
          legacy_id?: string | null
          seat_count?: number
          status?: string
          total_amount?: number
          trip_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      destinos: {
        Row: {
          descricao: string
          id: string
          informacoes: string
          lat: number
          lng: number
          nome: string
        }
        Insert: {
          descricao?: string
          id?: string
          informacoes?: string
          lat: number
          lng: number
          nome: string
        }
        Update: {
          descricao?: string
          id?: string
          informacoes?: string
          lat?: number
          lng?: number
          nome?: string
        }
        Relationships: []
      }
      embarcacoes: {
        Row: {
          capacidade: number
          destino_id: string
          id: string
          nome: string
        }
        Insert: {
          capacidade: number
          destino_id: string
          id?: string
          nome: string
        }
        Update: {
          capacidade?: number
          destino_id?: string
          id?: string
          nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "embarcacoes_destino_id_fkey"
            columns: ["destino_id"]
            isOneToOne: false
            referencedRelation: "destinos"
            referencedColumns: ["id"]
          },
        ]
      }
      fares: {
        Row: {
          active: boolean
          amount: number
          applies_on: string | null
          created_at: string
          currency: string
          document_required: boolean
          id: string
          is_demo: boolean
          maximum_age: number | null
          minimum_age: number | null
          passenger_category: string
          passenger_label: string
          route_id: string
          source: string | null
          updated_at: string
          valid_from: string | null
          valid_until: string | null
          weekdays: number[]
        }
        Insert: {
          active?: boolean
          amount: number
          applies_on?: string | null
          created_at?: string
          currency?: string
          document_required?: boolean
          id?: string
          is_demo?: boolean
          maximum_age?: number | null
          minimum_age?: number | null
          passenger_category: string
          passenger_label: string
          route_id: string
          source?: string | null
          updated_at?: string
          valid_from?: string | null
          valid_until?: string | null
          weekdays?: number[]
        }
        Update: {
          active?: boolean
          amount?: number
          applies_on?: string | null
          created_at?: string
          currency?: string
          document_required?: boolean
          id?: string
          is_demo?: boolean
          maximum_age?: number | null
          minimum_age?: number | null
          passenger_category?: string
          passenger_label?: string
          route_id?: string
          source?: string | null
          updated_at?: string
          valid_from?: string | null
          valid_until?: string | null
          weekdays?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "fares_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "routes"
            referencedColumns: ["id"]
          },
        ]
      }
      free_pass_rules: {
        Row: {
          active: boolean
          created_at: string
          description: string
          document_required: boolean
          id: string
          is_demo: boolean
          maximum_age: number | null
          minimum_age: number | null
          passenger_category: string
          route_id: string | null
          source: string | null
          updated_at: string
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          active?: boolean
          created_at?: string
          description?: string
          document_required?: boolean
          id?: string
          is_demo?: boolean
          maximum_age?: number | null
          minimum_age?: number | null
          passenger_category: string
          route_id?: string | null
          source?: string | null
          updated_at?: string
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string
          document_required?: boolean
          id?: string
          is_demo?: boolean
          maximum_age?: number | null
          minimum_age?: number | null
          passenger_category?: string
          route_id?: string | null
          source?: string | null
          updated_at?: string
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "free_pass_rules_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "routes"
            referencedColumns: ["id"]
          },
        ]
      }
      operators: {
        Row: {
          active: boolean
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          id: string
          is_demo: boolean
          name: string
          pix_expiration_seconds: number
          pix_merchant_city: string | null
          pix_merchant_name: string | null
          pix_simulation_key: string | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          is_demo?: boolean
          name: string
          pix_expiration_seconds?: number
          pix_merchant_city?: string | null
          pix_merchant_name?: string | null
          pix_simulation_key?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          is_demo?: boolean
          name?: string
          pix_expiration_seconds?: number
          pix_merchant_city?: string | null
          pix_merchant_name?: string | null
          pix_simulation_key?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      passagens: {
        Row: {
          criado_em: string
          documento: string
          id: string
          nome_passageiro: string
          status: string
          tipo: string
          user_id: string
          valor: number
          viagem_id: string
        }
        Insert: {
          criado_em?: string
          documento: string
          id?: string
          nome_passageiro: string
          status?: string
          tipo: string
          user_id: string
          valor: number
          viagem_id: string
        }
        Update: {
          criado_em?: string
          documento?: string
          id?: string
          nome_passageiro?: string
          status?: string
          tipo?: string
          user_id?: string
          valor?: number
          viagem_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "passagens_viagem_id_fkey"
            columns: ["viagem_id"]
            isOneToOne: false
            referencedRelation: "viagens"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          booking_id: string
          created_at: string
          currency: string
          expires_at: string | null
          external_reference: string | null
          id: string
          idempotency_key: string
          is_demo: boolean
          method: string
          paid_at: string | null
          pix_payload: string | null
          provider: string
          status: string
          updated_at: string
        }
        Insert: {
          amount: number
          booking_id: string
          created_at?: string
          currency?: string
          expires_at?: string | null
          external_reference?: string | null
          id?: string
          idempotency_key?: string
          is_demo?: boolean
          method?: string
          paid_at?: string | null
          pix_payload?: string | null
          provider?: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          booking_id?: string
          created_at?: string
          currency?: string
          expires_at?: string | null
          external_reference?: string | null
          id?: string
          idempotency_key?: string
          is_demo?: boolean
          method?: string
          paid_at?: string | null
          pix_payload?: string | null
          provider?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      ports: {
        Row: {
          active: boolean
          created_at: string
          description: string
          id: string
          image_url: string | null
          information: string
          is_demo: boolean
          is_destination: boolean
          latitude: number
          legacy_id: string | null
          longitude: number
          name: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          information?: string
          is_demo?: boolean
          is_destination?: boolean
          latitude: number
          legacy_id?: string | null
          longitude: number
          name: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          information?: string
          is_demo?: boolean
          is_destination?: boolean
          latitude?: number
          legacy_id?: string | null
          longitude?: number
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      posicoes: {
        Row: {
          atualizado_em: string
          embarcacao_id: string
          is_demo: boolean
          lat: number
          lng: number
          route_id: string | null
          source: string | null
          vessel_id: string | null
        }
        Insert: {
          atualizado_em?: string
          embarcacao_id: string
          is_demo?: boolean
          lat: number
          lng: number
          route_id?: string | null
          source?: string | null
          vessel_id?: string | null
        }
        Update: {
          atualizado_em?: string
          embarcacao_id?: string
          is_demo?: boolean
          lat?: number
          lng?: number
          route_id?: string | null
          source?: string | null
          vessel_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "posicoes_embarcacao_id_fkey"
            columns: ["embarcacao_id"]
            isOneToOne: true
            referencedRelation: "embarcacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posicoes_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "routes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posicoes_vessel_id_fkey"
            columns: ["vessel_id"]
            isOneToOne: false
            referencedRelation: "vessels"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          id: string
          nome: string
        }
        Insert: {
          created_at?: string
          id: string
          nome: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
        }
        Relationships: []
      }
      routes: {
        Row: {
          active: boolean
          created_at: string
          destination_port_id: string
          id: string
          information: string
          is_demo: boolean
          legacy_destino_id: string | null
          legacy_direction: string | null
          name: string
          operator_id: string
          origin_port_id: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          destination_port_id: string
          id?: string
          information?: string
          is_demo?: boolean
          legacy_destino_id?: string | null
          legacy_direction?: string | null
          name: string
          operator_id: string
          origin_port_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          destination_port_id?: string
          id?: string
          information?: string
          is_demo?: boolean
          legacy_destino_id?: string | null
          legacy_direction?: string | null
          name?: string
          operator_id?: string
          origin_port_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "routes_destination_port_id_fkey"
            columns: ["destination_port_id"]
            isOneToOne: false
            referencedRelation: "ports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "routes_operator_id_fkey"
            columns: ["operator_id"]
            isOneToOne: false
            referencedRelation: "operators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "routes_origin_port_id_fkey"
            columns: ["origin_port_id"]
            isOneToOne: false
            referencedRelation: "ports"
            referencedColumns: ["id"]
          },
        ]
      }
      tickets: {
        Row: {
          birth_date: string | null
          booking_id: string
          charged_amount: number
          code: string
          created_at: string
          currency: string
          departure_source: string | null
          departure_valid_until: string | null
          document: string
          fare_id: string | null
          fare_source: string | null
          fare_valid_until: string | null
          free_pass_rule_id: string | null
          id: string
          is_demo: boolean
          legacy_id: string | null
          passenger_category: string
          passenger_name: string
          status: string
          updated_at: string
        }
        Insert: {
          birth_date?: string | null
          booking_id: string
          charged_amount: number
          code?: string
          created_at?: string
          currency?: string
          departure_source?: string | null
          departure_valid_until?: string | null
          document: string
          fare_id?: string | null
          fare_source?: string | null
          fare_valid_until?: string | null
          free_pass_rule_id?: string | null
          id?: string
          is_demo?: boolean
          legacy_id?: string | null
          passenger_category: string
          passenger_name: string
          status?: string
          updated_at?: string
        }
        Update: {
          birth_date?: string | null
          booking_id?: string
          charged_amount?: number
          code?: string
          created_at?: string
          currency?: string
          departure_source?: string | null
          departure_valid_until?: string | null
          document?: string
          fare_id?: string | null
          fare_source?: string | null
          fare_valid_until?: string | null
          free_pass_rule_id?: string | null
          id?: string
          is_demo?: boolean
          legacy_id?: string | null
          passenger_category?: string
          passenger_name?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tickets_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_fare_id_fkey"
            columns: ["fare_id"]
            isOneToOne: false
            referencedRelation: "fares"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_free_pass_rule_id_fkey"
            columns: ["free_pass_rule_id"]
            isOneToOne: false
            referencedRelation: "free_pass_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      trips: {
        Row: {
          created_at: string
          departure_at: string
          fare_id: string
          id: string
          is_demo: boolean
          legacy_id: string | null
          route_id: string
          source: string | null
          status: string
          total_seats: number
          updated_at: string
          valid_until: string | null
          vessel_id: string
        }
        Insert: {
          created_at?: string
          departure_at: string
          fare_id: string
          id?: string
          is_demo?: boolean
          legacy_id?: string | null
          route_id: string
          source?: string | null
          status?: string
          total_seats: number
          updated_at?: string
          valid_until?: string | null
          vessel_id: string
        }
        Update: {
          created_at?: string
          departure_at?: string
          fare_id?: string
          id?: string
          is_demo?: boolean
          legacy_id?: string | null
          route_id?: string
          source?: string | null
          status?: string
          total_seats?: number
          updated_at?: string
          valid_until?: string | null
          vessel_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trips_fare_id_fkey"
            columns: ["fare_id"]
            isOneToOne: false
            referencedRelation: "fares"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trips_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "routes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trips_vessel_id_fkey"
            columns: ["vessel_id"]
            isOneToOne: false
            referencedRelation: "vessels"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          operator_id: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          operator_id?: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          operator_id?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_operator_id_fkey"
            columns: ["operator_id"]
            isOneToOne: false
            referencedRelation: "operators"
            referencedColumns: ["id"]
          },
        ]
      }
      vessel_positions: {
        Row: {
          id: string
          is_demo: boolean
          lat: number
          lng: number
          source: string
          timestamp: string
          trip_id: string
        }
        Insert: {
          id?: string
          is_demo?: boolean
          lat: number
          lng: number
          source?: string
          timestamp?: string
          trip_id: string
        }
        Update: {
          id?: string
          is_demo?: boolean
          lat?: number
          lng?: number
          source?: string
          timestamp?: string
          trip_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vessel_positions_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      vessels: {
        Row: {
          active: boolean
          capacity: number
          created_at: string
          id: string
          is_demo: boolean
          legacy_id: string | null
          name: string
          operator_id: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          capacity: number
          created_at?: string
          id?: string
          is_demo?: boolean
          legacy_id?: string | null
          name: string
          operator_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          capacity?: number
          created_at?: string
          id?: string
          is_demo?: boolean
          legacy_id?: string | null
          name?: string
          operator_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vessels_operator_id_fkey"
            columns: ["operator_id"]
            isOneToOne: false
            referencedRelation: "operators"
            referencedColumns: ["id"]
          },
        ]
      }
      viagens: {
        Row: {
          destino_id: string
          embarcacao_id: string
          id: string
          preco_adulto: number
          preco_crianca: number
          preco_idoso: number
          saida: string
          sentido: string
          vagas: number
        }
        Insert: {
          destino_id: string
          embarcacao_id: string
          id?: string
          preco_adulto: number
          preco_crianca: number
          preco_idoso: number
          saida: string
          sentido?: string
          vagas: number
        }
        Update: {
          destino_id?: string
          embarcacao_id?: string
          id?: string
          preco_adulto?: number
          preco_crianca?: number
          preco_idoso?: number
          saida?: string
          sentido?: string
          vagas?: number
        }
        Relationships: [
          {
            foreignKeyName: "viagens_destino_id_fkey"
            columns: ["destino_id"]
            isOneToOne: false
            referencedRelation: "destinos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "viagens_embarcacao_id_fkey"
            columns: ["embarcacao_id"]
            isOneToOne: false
            referencedRelation: "embarcacoes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      atualizar_gps_simulado: { Args: never; Returns: number }
      cancelar_reserva: { Args: { _reserva: string }; Returns: undefined }
      comprar_passagem: {
        Args: {
          _documento: string
          _nome: string
          _tipo: string
          _viagem: string
        }
        Returns: string
      }
      confirmar_pix_simulado: { Args: { _reserva: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_operator_of: {
        Args: { _operator: string; _user_id: string }
        Returns: boolean
      }
      listar_viagens: {
        Args: { _demo: boolean; _destino: string }
        Returns: Json
      }
      pix_demo_payload: {
        Args: {
          _amount: number
          _operator: Database["public"]["Tables"]["operators"]["Row"]
          _reference: string
        }
        Returns: string
      }
      pix_field: { Args: { _tag: string; _value: string }; Returns: string }
      reservar_passagem: {
        Args: {
          _chave: string
          _documento: string
          _nascimento?: string
          _nome: string
          _tarifa: string
          _viagem: string
        }
        Returns: Json
      }
      simular_passo: { Args: never; Returns: undefined }
      transport_available_seats: { Args: { _trip: string }; Returns: number }
      transport_fare_applies: {
        Args: {
          _fare: Database["public"]["Tables"]["fares"]["Row"]
          _trip: Database["public"]["Tables"]["trips"]["Row"]
        }
        Returns: boolean
      }
      trip_operator: {
        Args: { _route: string; _vessel: string }
        Returns: string
      }
    }
    Enums: {
      app_role: "passageiro" | "operador" | "admin"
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
    Enums: {
      app_role: ["passageiro", "operador", "admin"],
    },
  },
} as const
