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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      inquiries: {
        Row: {
          admin_notes: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          intent: Database["public"]["Enums"]["inquiry_intent"]
          listing_id: string | null
          message: string
          phone: string | null
          preferred_date: string | null
          source_social_post_id: string | null
          status: Database["public"]["Enums"]["inquiry_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          created_at?: string
          email: string
          full_name: string
          id?: string
          intent?: Database["public"]["Enums"]["inquiry_intent"]
          listing_id?: string | null
          message?: string
          phone?: string | null
          preferred_date?: string | null
          source_social_post_id?: string | null
          status?: Database["public"]["Enums"]["inquiry_status"]
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          intent?: Database["public"]["Enums"]["inquiry_intent"]
          listing_id?: string | null
          message?: string
          phone?: string | null
          preferred_date?: string | null
          source_social_post_id?: string | null
          status?: Database["public"]["Enums"]["inquiry_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inquiries_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inquiries_source_social_post_id_fkey"
            columns: ["source_social_post_id"]
            isOneToOne: false
            referencedRelation: "social_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_media: {
        Row: {
          alt_text: string
          caption: string | null
          created_at: string
          height: number | null
          id: string
          is_cover: boolean
          linked_social_post_id: string | null
          listing_id: string
          sort_order: number
          storage_path: string
          updated_at: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          alt_text?: string
          caption?: string | null
          created_at?: string
          height?: number | null
          id?: string
          is_cover?: boolean
          linked_social_post_id?: string | null
          listing_id: string
          sort_order?: number
          storage_path: string
          updated_at?: string
          width?: number | null
        }
        Update: {
          alt_text?: string
          caption?: string | null
          created_at?: string
          height?: number | null
          id?: string
          is_cover?: boolean
          linked_social_post_id?: string | null
          listing_id?: string
          sort_order?: number
          storage_path?: string
          updated_at?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "listing_media_linked_social_post_id_fkey"
            columns: ["linked_social_post_id"]
            isOneToOne: false
            referencedRelation: "social_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_media_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_social_links: {
        Row: {
          created_at: string
          is_primary_tour: boolean
          listing_id: string
          social_post_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          is_primary_tour?: boolean
          listing_id: string
          social_post_id: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          is_primary_tour?: boolean
          listing_id?: string
          social_post_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "listing_social_links_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_social_links_social_post_id_fkey"
            columns: ["social_post_id"]
            isOneToOne: false
            referencedRelation: "social_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      listings: {
        Row: {
          area_sqm: number | null
          bathrooms: number | null
          bedrooms: number | null
          category: Database["public"]["Enums"]["listing_category"]
          city: string
          created_at: string
          currency: string
          description: string
          headline: string | null
          highlights: NonNullable<Json>
          id: string
          is_featured: boolean
          location_label: string
          neighborhood: string | null
          plot_size_label: string | null
          price: number | null
          price_on_request: boolean
          property_type: string
          published_at: string | null
          slug: string
          specs: NonNullable<Json>
          status: Database["public"]["Enums"]["listing_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_sqm?: number | null
          bathrooms?: number | null
          bedrooms?: number | null
          category?: Database["public"]["Enums"]["listing_category"]
          city?: string
          created_at?: string
          currency?: string
          description?: string
          headline?: string | null
          highlights?: NonNullable<Json>
          id?: string
          is_featured?: boolean
          location_label: string
          neighborhood?: string | null
          plot_size_label?: string | null
          price?: number | null
          price_on_request?: boolean
          property_type: string
          published_at?: string | null
          slug: string
          specs?: NonNullable<Json>
          status?: Database["public"]["Enums"]["listing_status"]
          title: string
          updated_at?: string
        }
        Update: {
          area_sqm?: number | null
          bathrooms?: number | null
          bedrooms?: number | null
          category?: Database["public"]["Enums"]["listing_category"]
          city?: string
          created_at?: string
          currency?: string
          description?: string
          headline?: string | null
          highlights?: NonNullable<Json>
          id?: string
          is_featured?: boolean
          location_label?: string
          neighborhood?: string | null
          plot_size_label?: string | null
          price?: number | null
          price_on_request?: boolean
          property_type?: string
          published_at?: string | null
          slug?: string
          specs?: NonNullable<Json>
          status?: Database["public"]["Enums"]["listing_status"]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          booking_url: string | null
          brand_name: string
          brand_tagline: string
          contact_email: string | null
          singleton: boolean
          social_links: NonNullable<Json>
          updated_at: string
          whatsapp_number: string | null
        }
        ComputedFields: never
        Insert: {
          booking_url?: string | null
          brand_name?: string
          brand_tagline?: string
          contact_email?: string | null
          singleton?: boolean
          social_links?: NonNullable<Json>
          updated_at?: string
          whatsapp_number?: string | null
        }
        Update: {
          booking_url?: string | null
          brand_name?: string
          brand_tagline?: string
          contact_email?: string | null
          singleton?: boolean
          social_links?: NonNullable<Json>
          updated_at?: string
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      social_posts: {
        Row: {
          cached_thumbnail_path: string | null
          caption: string | null
          created_at: string
          display_order: number
          duration_seconds: number | null
          external_id: string
          fallback_video_path: string | null
          id: string
          is_featured: boolean
          is_published: boolean
          platform: Database["public"]["Enums"]["social_platform"]
          posted_at: string | null
          source_url: string
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cached_thumbnail_path?: string | null
          caption?: string | null
          created_at?: string
          display_order?: number
          duration_seconds?: number | null
          external_id: string
          fallback_video_path?: string | null
          id?: string
          is_featured?: boolean
          is_published?: boolean
          platform?: Database["public"]["Enums"]["social_platform"]
          posted_at?: string | null
          source_url: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          cached_thumbnail_path?: string | null
          caption?: string | null
          created_at?: string
          display_order?: number
          duration_seconds?: number | null
          external_id?: string
          fallback_video_path?: string | null
          id?: string
          is_featured?: boolean
          is_published?: boolean
          platform?: Database["public"]["Enums"]["social_platform"]
          posted_at?: string | null
          source_url?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "viewer"
      inquiry_intent: "buy" | "sell" | "invest" | "viewing" | "general"
      inquiry_status: "new" | "contacted" | "scheduled" | "closed"
      listing_category: "buy" | "invest" | "sold"
      listing_status: "draft" | "published" | "archived"
      social_platform: "tiktok" | "instagram" | "youtube"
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
      app_role: ["admin", "viewer"],
      inquiry_intent: ["buy", "sell", "invest", "viewing", "general"],
      inquiry_status: ["new", "contacted", "scheduled", "closed"],
      listing_category: ["buy", "invest", "sold"],
      listing_status: ["draft", "published", "archived"],
      social_platform: ["tiktok", "instagram", "youtube"],
    },
  },
} as const
