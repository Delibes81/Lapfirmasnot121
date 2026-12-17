// Tipos de la base de datos (formato de supabase-js v2).
// Si cambias el esquema, regenéralos con: supabase gen types typescript

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      laptops: {
        Row: {
          id: string
          name: string | null
          brand: string
          model: string
          serial_number: string
          status: 'disponible' | 'en-uso' | 'mantenimiento'
          assigned_user: string | null
          assigned_intern: string | null
          biometric_serial: string | null
          default_biometric: string | null
          includes_modem: boolean | null
          includes_modem_cable: boolean | null
          assigned_at: string | null
          is_public: boolean | null
          location_type: 'sala' | 'calle'
          room_id: string | null
          inventory_number: string | null
          processor: string | null
          ram: string | null
          storage: string | null
          purchase_date: string | null
          warranty_until: string | null
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          name?: string | null
          brand: string
          model: string
          serial_number: string
          status?: 'disponible' | 'en-uso' | 'mantenimiento'
          assigned_user?: string | null
          assigned_intern?: string | null
          biometric_serial?: string | null
          default_biometric?: string | null
          includes_modem?: boolean | null
          includes_modem_cable?: boolean | null
          assigned_at?: string | null
          is_public?: boolean | null
          location_type?: 'sala' | 'calle'
          room_id?: string | null
          inventory_number?: string | null
          processor?: string | null
          ram?: string | null
          storage?: string | null
          purchase_date?: string | null
          warranty_until?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string | null
          brand?: string
          model?: string
          serial_number?: string
          status?: 'disponible' | 'en-uso' | 'mantenimiento'
          assigned_user?: string | null
          assigned_intern?: string | null
          biometric_serial?: string | null
          default_biometric?: string | null
          includes_modem?: boolean | null
          includes_modem_cable?: boolean | null
          assigned_at?: string | null
          is_public?: boolean | null
          location_type?: 'sala' | 'calle'
          room_id?: string | null
          inventory_number?: string | null
          processor?: string | null
          ram?: string | null
          storage?: string | null
          purchase_date?: string | null
          warranty_until?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      assignments: {
        Row: {
          id: string
          laptop_id: string
          user_name: string
          assigned_intern: string | null
          biometric_serial: string | null
          includes_modem: boolean | null
          includes_modem_cable: boolean | null
          signing_type: 'fe_de_hechos' | 'biometricos' | 'firma_calle' | 'otro' | null
          borrower_role: 'pasante' | 'asistente' | 'abogado' | null
          room_id: string | null
          handed_out_by: string | null
          received_by: string | null
          assigned_at: string
          returned_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          laptop_id: string
          user_name: string
          assigned_intern?: string | null
          biometric_serial?: string | null
          includes_modem?: boolean | null
          includes_modem_cable?: boolean | null
          signing_type?: 'fe_de_hechos' | 'biometricos' | 'firma_calle' | 'otro' | null
          borrower_role?: 'pasante' | 'asistente' | 'abogado' | null
          room_id?: string | null
          handed_out_by?: string | null
          received_by?: string | null
          assigned_at?: string
          returned_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          laptop_id?: string
          user_name?: string
          assigned_intern?: string | null
          biometric_serial?: string | null
          includes_modem?: boolean | null
          includes_modem_cable?: boolean | null
          signing_type?: 'fe_de_hechos' | 'biometricos' | 'firma_calle' | 'otro' | null
          borrower_role?: 'pasante' | 'asistente' | 'abogado' | null
          room_id?: string | null
          handed_out_by?: string | null
          received_by?: string | null
          assigned_at?: string
          returned_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      biometric_devices: {
        Row: {
          id: string
          serial_number: string
          laptop_id: string | null
          model: string | null
          status: 'activo' | 'con_falla' | 'reportado_colegio' | 'baja'
          colegio_reported_at: string | null
          colegio_folio: string | null
          retired_at: string | null
          replaced_by: string | null
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          serial_number: string
          laptop_id?: string | null
          model?: string | null
          status?: 'activo' | 'con_falla' | 'reportado_colegio' | 'baja'
          colegio_reported_at?: string | null
          colegio_folio?: string | null
          retired_at?: string | null
          replaced_by?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          serial_number?: string
          laptop_id?: string | null
          model?: string | null
          status?: 'activo' | 'con_falla' | 'reportado_colegio' | 'baja'
          colegio_reported_at?: string | null
          colegio_folio?: string | null
          retired_at?: string | null
          replaced_by?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      lawyers: {
        Row: {
          id: string
          name: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      pasantes: {
        Row: {
          id: string
          name: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      laptop_requests: {
        Row: {
          id: string
          applicant_name: string
          lawyer_name: string
          reason: string
          requested_laptop_id: string
          status: 'pendiente' | 'aprobada' | 'rechazada'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          applicant_name: string
          lawyer_name: string
          reason: string
          requested_laptop_id: string
          status?: 'pendiente' | 'aprobada' | 'rechazada'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          applicant_name?: string
          lawyer_name?: string
          reason?: string
          requested_laptop_id?: string
          status?: 'pendiente' | 'aprobada' | 'rechazada'
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      rooms: {
        Row: {
          id: string
          name: string
          notes: string | null
          active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          notes?: string | null
          active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          notes?: string | null
          active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      incidents: {
        Row: {
          id: string
          equipment_type: 'laptop' | 'biometrico'
          laptop_id: string | null
          biometric_device_id: string | null
          room_id: string | null
          category: 'bateria' | 'usb' | 'pantalla' | 'teclado' | 'encendido' | 'software' | 'red' | 'lector' | 'otro'
          severity: 'baja' | 'media' | 'alta'
          description: string
          reported_by: string
          last_user: string | null
          status: 'abierta' | 'en_laboratorio' | 'reportada_colegio' | 'resuelta' | 'baja'
          lab_sent_at: string | null
          lab_returned_at: string | null
          lab_notes: string | null
          resolution: string | null
          resolved_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          equipment_type: 'laptop' | 'biometrico'
          laptop_id?: string | null
          biometric_device_id?: string | null
          room_id?: string | null
          category?: 'bateria' | 'usb' | 'pantalla' | 'teclado' | 'encendido' | 'software' | 'red' | 'lector' | 'otro'
          severity?: 'baja' | 'media' | 'alta'
          description: string
          reported_by: string
          last_user?: string | null
          status?: 'abierta' | 'en_laboratorio' | 'reportada_colegio' | 'resuelta' | 'baja'
          lab_sent_at?: string | null
          lab_returned_at?: string | null
          lab_notes?: string | null
          resolution?: string | null
          resolved_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          equipment_type?: 'laptop' | 'biometrico'
          laptop_id?: string | null
          biometric_device_id?: string | null
          room_id?: string | null
          category?: 'bateria' | 'usb' | 'pantalla' | 'teclado' | 'encendido' | 'software' | 'red' | 'lector' | 'otro'
          severity?: 'baja' | 'media' | 'alta'
          description?: string
          reported_by?: string
          last_user?: string | null
          status?: 'abierta' | 'en_laboratorio' | 'reportada_colegio' | 'resuelta' | 'baja'
          lab_sent_at?: string | null
          lab_returned_at?: string | null
          lab_notes?: string | null
          resolution?: string | null
          resolved_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      maintenance_checks: {
        Row: {
          id: string
          laptop_id: string
          check_date: string
          battery_status: 'ok' | 'degradada' | 'falla'
          usb_status: 'ok' | 'falla'
          notes: string | null
          checked_by: string | null
          incident_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          laptop_id: string
          check_date?: string
          battery_status: 'ok' | 'degradada' | 'falla'
          usb_status: 'ok' | 'falla'
          notes?: string | null
          checked_by?: string | null
          incident_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          laptop_id?: string
          check_date?: string
          battery_status?: 'ok' | 'degradada' | 'falla'
          usb_status?: 'ok' | 'falla'
          notes?: string | null
          checked_by?: string | null
          incident_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          user_id: string
          role: 'admin' | 'recepcion'
          display_name: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          user_id: string
          role: 'admin' | 'recepcion'
          display_name?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          user_id?: string
          role?: 'admin' | 'recepcion'
          display_name?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      reception_hand_out: {
        Args: { p_laptop_id: string; p_borrower: string; p_borrower_role: string; p_lawyer: string; p_signing_type: string }
        Returns: string
      }
      reception_return: {
        Args: { p_laptop_id: string }
        Returns: undefined
      }
      app_role: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
    }
    Enums: {
      laptop_status: 'disponible' | 'en-uso' | 'mantenimiento'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
