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
      articles: {
        Row: {
          contenu: string
          created_at: string
          deleted_at: string | null
          id: string
          image_url: string | null
          publie_le: string
          resume: string
          titre: string
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          contenu?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          image_url?: string | null
          publie_le?: string
          resume?: string
          titre: string
          visible?: boolean
        }
        Update: {
          contenu?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          image_url?: string | null
          publie_le?: string
          resume?: string
          titre?: string
          visible?: boolean
        }
        Relationships: []
      }
      depenses: {
        Row: {
          commentaire_validation: string
          cree_le: string
          cree_par: string
          depense_le: string
          description: string
          id: string
          justificatif: string
          montant_bif: number
          motif: string
          statut: string
          unit_code: string | null
          valide_le: string | null
          valide_par: string | null
        }
        ComputedFields: never
        Insert: {
          commentaire_validation?: string
          cree_le?: string
          cree_par?: string
          depense_le?: string
          description?: string
          id?: string
          justificatif?: string
          montant_bif: number
          motif: string
          statut?: string
          unit_code?: string | null
          valide_le?: string | null
          valide_par?: string | null
        }
        Update: {
          commentaire_validation?: string
          cree_le?: string
          cree_par?: string
          depense_le?: string
          description?: string
          id?: string
          justificatif?: string
          montant_bif?: number
          motif?: string
          statut?: string
          unit_code?: string | null
          valide_le?: string | null
          valide_par?: string | null
        }
        Relationships: []
      }
      galerie: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          image_url: string
          legende: string
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          image_url: string
          legende?: string
          visible?: boolean
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          image_url?: string
          legende?: string
          visible?: boolean
        }
        Relationships: []
      }
      historique: {
        Row: {
          annee: string
          created_at: string
          deleted_at: string | null
          id: string
          photo_url: string | null
          texte: string
          titre: string
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          annee: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          photo_url?: string | null
          texte?: string
          titre: string
          visible?: boolean
        }
        Update: {
          annee?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          photo_url?: string | null
          texte?: string
          titre?: string
          visible?: boolean
        }
        Relationships: []
      }
      notification_destinataires: {
        Row: {
          notification_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          notification_id: string
          user_id: string
        }
        Update: {
          notification_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_destinataires_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_destinataires_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_lectures: {
        Row: {
          lu_le: string
          notification_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          lu_le?: string
          notification_id: string
          user_id: string
        }
        Update: {
          lu_le?: string
          notification_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_lectures_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_lectures_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_regles: {
        Row: {
          actif: boolean
          code: string
          libelle: string
          message: string
          priorite: string
          roles_cibles: Database["public"]["Enums"]["app_role"][]
          titre: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actif?: boolean
          code: string
          libelle: string
          message: string
          priorite?: string
          roles_cibles?: Database["public"]["Enums"]["app_role"][]
          titre: string
          updated_at?: string
        }
        Update: {
          actif?: boolean
          code?: string
          libelle?: string
          message?: string
          priorite?: string
          roles_cibles?: Database["public"]["Enums"]["app_role"][]
          titre?: string
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          categorie: string
          created_at: string
          cree_par: string
          deleted_at: string | null
          id: string
          lien: string | null
          message: string
          priorite: string
          regle_code: string | null
          roles_cibles: Database["public"]["Enums"]["app_role"][]
          titre: string
          tous: boolean
          unit_code: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          categorie?: string
          created_at?: string
          cree_par: string
          deleted_at?: string | null
          id?: string
          lien?: string | null
          message: string
          priorite?: string
          regle_code?: string | null
          roles_cibles?: Database["public"]["Enums"]["app_role"][]
          titre: string
          tous?: boolean
          unit_code?: string | null
          updated_at?: string
        }
        Update: {
          categorie?: string
          created_at?: string
          cree_par?: string
          deleted_at?: string | null
          id?: string
          lien?: string | null
          message?: string
          priorite?: string
          regle_code?: string | null
          roles_cibles?: Database["public"]["Enums"]["app_role"][]
          titre?: string
          tous?: boolean
          unit_code?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_regle_code_fkey"
            columns: ["regle_code"]
            isOneToOne: false
            referencedRelation: "notification_regles"
            referencedColumns: ["code"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          id: string
          nom: string
          prenom: string
          telephone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          nom?: string
          prenom?: string
          telephone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          nom?: string
          prenom?: string
          telephone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      site_dons: {
        Row: {
          actif: boolean
          coordonnees: string
          id: number
          message: string
          titre: string
          updated_at: string
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          actif?: boolean
          coordonnees?: string
          id?: number
          message?: string
          titre?: string
          updated_at?: string
          whatsapp?: string
        }
        Update: {
          actif?: boolean
          coordonnees?: string
          id?: number
          message?: string
          titre?: string
          updated_at?: string
          whatsapp?: string
        }
        Relationships: []
      }
      site_parametres_globaux: {
        Row: {
          adresse: string
          email: string
          id: number
          telephone: string
          updated_at: string
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          adresse?: string
          email?: string
          id?: number
          telephone?: string
          updated_at?: string
          whatsapp?: string
        }
        Update: {
          adresse?: string
          email?: string
          id?: number
          telephone?: string
          updated_at?: string
          whatsapp?: string
        }
        Relationships: []
      }
      site_personnes: {
        Row: {
          biographie: string
          categorie: string
          created_at: string
          deleted_at: string | null
          fonction: string
          id: string
          nom: string
          ordre: number
          photo_url: string | null
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          biographie?: string
          categorie: string
          created_at?: string
          deleted_at?: string | null
          fonction?: string
          id?: string
          nom: string
          ordre?: number
          photo_url?: string | null
          visible?: boolean
        }
        Update: {
          biographie?: string
          categorie?: string
          created_at?: string
          deleted_at?: string | null
          fonction?: string
          id?: string
          nom?: string
          ordre?: number
          photo_url?: string | null
          visible?: boolean
        }
        Relationships: []
      }
      site_textes: {
        Row: {
          contenu: string
          created_at: string
          deleted_at: string | null
          id: string
          ordre: number
          titre: string
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          contenu?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          ordre?: number
          titre: string
          visible?: boolean
        }
        Update: {
          contenu?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          ordre?: number
          titre?: string
          visible?: boolean
        }
        Relationships: []
      }
      ssi_campagnes: {
        Row: {
          created_by: string
          evenement: string
          externe: boolean
          fermeture: string
          id: string
          ouverture: string
          source_ramadan: string | null
          titre: string
        }
        ComputedFields: never
        Insert: {
          created_by?: string
          evenement: string
          externe?: boolean
          fermeture: string
          id?: string
          ouverture: string
          source_ramadan?: string | null
          titre: string
        }
        Update: {
          created_by?: string
          evenement?: string
          externe?: boolean
          fermeture?: string
          id?: string
          ouverture?: string
          source_ramadan?: string | null
          titre?: string
        }
        Relationships: [
          {
            foreignKeyName: "ssi_campagnes_source_ramadan_fkey"
            columns: ["source_ramadan"]
            isOneToOne: false
            referencedRelation: "ssi_campagnes"
            referencedColumns: ["id"]
          },
        ]
      }
      ssi_dossiers: {
        Row: {
          avis: string
          campagne_id: string
          contact: string
          created_at: string
          created_by: string
          id: string
          matricule: string | null
          motif: string
          nom: string
          pieces: string[]
          source_dossier: string | null
          statut: string
        }
        ComputedFields: never
        Insert: {
          avis?: string
          campagne_id: string
          contact: string
          created_at?: string
          created_by?: string
          id?: string
          matricule?: string | null
          motif: string
          nom: string
          pieces: string[]
          source_dossier?: string | null
          statut?: string
        }
        Update: {
          avis?: string
          campagne_id?: string
          contact?: string
          created_at?: string
          created_by?: string
          id?: string
          matricule?: string | null
          motif?: string
          nom?: string
          pieces?: string[]
          source_dossier?: string | null
          statut?: string
        }
        Relationships: [
          {
            foreignKeyName: "ssi_dossiers_campagne_id_fkey"
            columns: ["campagne_id"]
            isOneToOne: false
            referencedRelation: "ssi_campagnes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ssi_dossiers_source_dossier_fkey"
            columns: ["source_dossier"]
            isOneToOne: false
            referencedRelation: "ssi_dossiers"
            referencedColumns: ["id"]
          },
        ]
      }
      ssi_habilitations: {
        Row: {
          attribue_par: string
          fonction: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attribue_par?: string
          fonction: string
          user_id: string
        }
        Update: {
          attribue_par?: string
          fonction?: string
          user_id?: string
        }
        Relationships: []
      }
      ssi_public_rate_limits: {
        Row: {
          cle: string
          debut: string
          nombre: number
        }
        ComputedFields: never
        Insert: {
          cle: string
          debut?: string
          nombre?: number
        }
        Update: {
          cle?: string
          debut?: string
          nombre?: number
        }
        Relationships: []
      }
      ssi_textes: {
        Row: {
          contenu: string
          deleted_at: string | null
          id: string
          ordre: number
          titre: string
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          contenu: string
          deleted_at?: string | null
          id?: string
          ordre?: number
          titre: string
          visible?: boolean
        }
        Update: {
          contenu?: string
          deleted_at?: string | null
          id?: string
          ordre?: number
          titre?: string
          visible?: boolean
        }
        Relationships: []
      }
      unit_activities: {
        Row: {
          activity_on: string
          created_at: string
          id: string
          lieu: string
          status: string
          titre: string
          unit_code: string
        }
        ComputedFields: never
        Insert: {
          activity_on: string
          created_at?: string
          id?: string
          lieu?: string
          status?: string
          titre: string
          unit_code: string
        }
        Update: {
          activity_on?: string
          created_at?: string
          id?: string
          lieu?: string
          status?: string
          titre?: string
          unit_code?: string
        }
        Relationships: []
      }
      unit_assignments: {
        Row: {
          id: string
          unit_code: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          unit_code: string
          user_id: string
        }
        Update: {
          id?: string
          unit_code?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "unit_assignments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      unit_members: {
        Row: {
          archived_at: string | null
          created_at: string
          id: string
          joined_on: string
          nom: string
          prenom: string
          status: string
          subgroup: string
          unit_code: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          id?: string
          joined_on?: string
          nom: string
          prenom?: string
          status?: string
          subgroup?: string
          unit_code: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          id?: string
          joined_on?: string
          nom?: string
          prenom?: string
          status?: string
          subgroup?: string
          unit_code?: string
        }
        Relationships: []
      }
      unit_settings: {
        Row: {
          branch: string
          leader_name: string
          name: string
          subgroup_label: string
          unit_code: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch: string
          leader_name?: string
          name: string
          subgroup_label: string
          unit_code: string
          updated_at?: string
        }
        Update: {
          branch?: string
          leader_name?: string
          name?: string
          subgroup_label?: string
          unit_code?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_access_ssi: { Args: Record<PropertyKey, never>; Returns: boolean }
      can_access_unit: {
        Args: { _unit: string; _write?: boolean }
        Returns: boolean
      }
      can_read_finances: { Args: Record<PropertyKey, never>; Returns: boolean }
      can_submit_depense: { Args: Record<PropertyKey, never>; Returns: boolean }
      can_validate_depense: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      cockpit_snapshot: { Args: Record<PropertyKey, never>; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      peut_recevoir_notification: {
        Args: { _notification: string }
        Returns: boolean
      }
      purge_corbeille: { Args: Record<PropertyKey, never>; Returns: undefined }
      ssi_public_campaigns: {
        Args: Record<PropertyKey, never>
        Returns: {
          fermeture: string
          id: string
          titre: string
        }[]
      }
      ssi_public_rate_limit: { Args: { _cle: string }; Returns: boolean }
      ssi_submit_public: {
        Args: {
          _campagne: string
          _contact: string
          _motif: string
          _nom: string
          _pieces: string[]
        }
        Returns: string
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "chef_groupe"
        | "maitre"
        | "cde"
        | "tresorier"
        | "responsable_unite"
        | "soins"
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
      app_role: [
        "admin",
        "chef_groupe",
        "maitre",
        "cde",
        "tresorier",
        "responsable_unite",
        "soins",
      ],
    },
  },
} as const
