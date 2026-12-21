
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "asistentes": {
                  Row: {
                    "active": boolean,"created_at": string,"detail": string | null,"id": string,"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"detail"?: string | null,"id"?: string,"name": string,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"detail"?: string | null,"id"?: string,"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"assignments": {
                  Row: {
                    "assigned_at": string,"assigned_intern": string | null,"biometric_serial": string | null,"created_at": string,"id": string,"includes_modem": boolean | null,"includes_modem_cable": boolean | null,"laptop_id": string,"returned_at": string | null,"updated_at": string,"user_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_at"?: string,"assigned_intern"?: string | null,"biometric_serial"?: string | null,"created_at"?: string,"id"?: string,"includes_modem"?: boolean | null,"includes_modem_cable"?: boolean | null,"laptop_id": string,"returned_at"?: string | null,"updated_at"?: string,"user_name": string
                  }
                  Update: {
                    "assigned_at"?: string,"assigned_intern"?: string | null,"biometric_serial"?: string | null,"created_at"?: string,"id"?: string,"includes_modem"?: boolean | null,"includes_modem_cable"?: boolean | null,"laptop_id"?: string,"returned_at"?: string | null,"updated_at"?: string,"user_name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assignments_laptop_id_fkey"
      columns: ["laptop_id"]
isOneToOne: false
      referencedRelation: "laptops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assignments_laptop_id_fkey"
      columns: ["laptop_id"]
isOneToOne: false
      referencedRelation: "public_laptops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assignments_laptop_id_fkey"
      columns: ["laptop_id"]
isOneToOne: false
      referencedRelation: "public_rooms"
      referencedColumns: ["laptop_id"]
    }
                  ]
                },"biometric_devices": {
                  Row: {
                    "colegio_date": string | null,"colegio_folio": string | null,"created_at": string,"id": string,"laptop_id": string | null,"notes": string | null,"replaces_id": string | null,"serial_number": string,"status": Database["public"]['Enums']["reader_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "colegio_date"?: string | null,"colegio_folio"?: string | null,"created_at"?: string,"id"?: string,"laptop_id"?: string | null,"notes"?: string | null,"replaces_id"?: string | null,"serial_number": string,"status"?: Database["public"]['Enums']["reader_status"],"updated_at"?: string
                  }
                  Update: {
                    "colegio_date"?: string | null,"colegio_folio"?: string | null,"created_at"?: string,"id"?: string,"laptop_id"?: string | null,"notes"?: string | null,"replaces_id"?: string | null,"serial_number"?: string,"status"?: Database["public"]['Enums']["reader_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "biometric_devices_laptop_id_fkey"
      columns: ["laptop_id"]
isOneToOne: false
      referencedRelation: "laptops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "biometric_devices_laptop_id_fkey"
      columns: ["laptop_id"]
isOneToOne: false
      referencedRelation: "public_laptops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "biometric_devices_laptop_id_fkey"
      columns: ["laptop_id"]
isOneToOne: false
      referencedRelation: "public_rooms"
      referencedColumns: ["laptop_id"]
    },{
      foreignKeyName: "biometric_devices_replaces_id_fkey"
      columns: ["replaces_id"]
isOneToOne: false
      referencedRelation: "biometric_devices"
      referencedColumns: ["id"]
    }
                  ]
                },"biometric_status_log": {
                  Row: {
                    "changed_at": string,"changed_by": string | null,"device_id": string,"id": number,"laptop_id": string | null,"new_status": Database["public"]['Enums']["reader_status"],"old_status": Database["public"]['Enums']["reader_status"] | null
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_at"?: string,"changed_by"?: string | null,"device_id": string,"id"?: never,"laptop_id"?: string | null,"new_status": Database["public"]['Enums']["reader_status"],"old_status"?: Database["public"]['Enums']["reader_status"] | null
                  }
                  Update: {
                    "changed_at"?: string,"changed_by"?: string | null,"device_id"?: string,"id"?: never,"laptop_id"?: string | null,"new_status"?: Database["public"]['Enums']["reader_status"],"old_status"?: Database["public"]['Enums']["reader_status"] | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "biometric_status_log_device_id_fkey"
      columns: ["device_id"]
isOneToOne: false
      referencedRelation: "biometric_devices"
      referencedColumns: ["id"]
    }
                  ]
                },"incidents": {
                  Row: {
                    "blocks_use": boolean,"category": string,"description": string,"device_id": string | null,"id": number,"laptop_id": string | null,"reported_at": string,"reported_by": string | null,"resolution": string | null,"resolved_at": string | null,"resolved_by": string | null,"status": Database["public"]['Enums']["incident_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "blocks_use"?: boolean,"category": string,"description": string,"device_id"?: string | null,"id"?: never,"laptop_id"?: string | null,"reported_at"?: string,"reported_by"?: string | null,"resolution"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: Database["public"]['Enums']["incident_status"]
                  }
                  Update: {
                    "blocks_use"?: boolean,"category"?: string,"description"?: string,"device_id"?: string | null,"id"?: never,"laptop_id"?: string | null,"reported_at"?: string,"reported_by"?: string | null,"resolution"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: Database["public"]['Enums']["incident_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "incidents_device_id_fkey"
      columns: ["device_id"]
isOneToOne: false
      referencedRelation: "biometric_devices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "incidents_laptop_id_fkey"
      columns: ["laptop_id"]
isOneToOne: false
      referencedRelation: "laptops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "incidents_laptop_id_fkey"
      columns: ["laptop_id"]
isOneToOne: false
      referencedRelation: "public_laptops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "incidents_laptop_id_fkey"
      columns: ["laptop_id"]
isOneToOne: false
      referencedRelation: "public_rooms"
      referencedColumns: ["laptop_id"]
    }
                  ]
                },"lab_visits": {
                  Row: {
                    "expected_back": string | null,"id": number,"incident_id": number | null,"laptop_id": string,"maintenance_id": number | null,"provider": string | null,"reader_kept": boolean,"reason": string,"result": string | null,"returned_at": string | null,"returned_by": string | null,"sent_at": string,"sent_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "expected_back"?: string | null,"id"?: never,"incident_id"?: number | null,"laptop_id": string,"maintenance_id"?: number | null,"provider"?: string | null,"reader_kept"?: boolean,"reason": string,"result"?: string | null,"returned_at"?: string | null,"returned_by"?: string | null,"sent_at"?: string,"sent_by"?: string | null
                  }
                  Update: {
                    "expected_back"?: string | null,"id"?: never,"incident_id"?: number | null,"laptop_id"?: string,"maintenance_id"?: number | null,"provider"?: string | null,"reader_kept"?: boolean,"reason"?: string,"result"?: string | null,"returned_at"?: string | null,"returned_by"?: string | null,"sent_at"?: string,"sent_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "lab_visits_incident_id_fkey"
      columns: ["incident_id"]
isOneToOne: false
      referencedRelation: "incidents"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lab_visits_laptop_id_fkey"
      columns: ["laptop_id"]
isOneToOne: false
      referencedRelation: "laptops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lab_visits_laptop_id_fkey"
      columns: ["laptop_id"]
isOneToOne: false
      referencedRelation: "public_laptops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lab_visits_laptop_id_fkey"
      columns: ["laptop_id"]
isOneToOne: false
      referencedRelation: "public_rooms"
      referencedColumns: ["laptop_id"]
    },{
      foreignKeyName: "lab_visits_maintenance_id_fkey"
      columns: ["maintenance_id"]
isOneToOne: false
      referencedRelation: "maintenance_checks"
      referencedColumns: ["id"]
    }
                  ]
                },"laptop_requests": {
                  Row: {
                    "applicant_name": string,"created_at": string,"id": string,"lawyer_name": string,"reason": string,"requested_laptop_id": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "applicant_name": string,"created_at"?: string,"id"?: string,"lawyer_name": string,"reason": string,"requested_laptop_id": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "applicant_name"?: string,"created_at"?: string,"id"?: string,"lawyer_name"?: string,"reason"?: string,"requested_laptop_id"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"laptops": {
                  Row: {
                    "assigned_at": string | null,"assigned_intern": string | null,"assigned_user": string | null,"biometric_serial": string | null,"brand": string,"condition": Database["public"]['Enums']["laptop_condition"],"created_at": string,"default_biometric": string | null,"id": string,"includes_modem": boolean | null,"includes_modem_cable": boolean | null,"is_public": boolean | null,"model": string,"name": string | null,"pool": Database["public"]['Enums']["laptop_pool"],"serial_number": string,"status": Database["public"]['Enums']["laptop_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_at"?: string | null,"assigned_intern"?: string | null,"assigned_user"?: string | null,"biometric_serial"?: string | null,"brand": string,"condition"?: Database["public"]['Enums']["laptop_condition"],"created_at"?: string,"default_biometric"?: string | null,"id": string,"includes_modem"?: boolean | null,"includes_modem_cable"?: boolean | null,"is_public"?: boolean | null,"model": string,"name"?: string | null,"pool"?: Database["public"]['Enums']["laptop_pool"],"serial_number": string,"status"?: Database["public"]['Enums']["laptop_status"],"updated_at"?: string
                  }
                  Update: {
                    "assigned_at"?: string | null,"assigned_intern"?: string | null,"assigned_user"?: string | null,"biometric_serial"?: string | null,"brand"?: string,"condition"?: Database["public"]['Enums']["laptop_condition"],"created_at"?: string,"default_biometric"?: string | null,"id"?: string,"includes_modem"?: boolean | null,"includes_modem_cable"?: boolean | null,"is_public"?: boolean | null,"model"?: string,"name"?: string | null,"pool"?: Database["public"]['Enums']["laptop_pool"],"serial_number"?: string,"status"?: Database["public"]['Enums']["laptop_status"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"lawyers": {
                  Row: {
                    "created_at": string,"detail": string | null,"id": string,"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"detail"?: string | null,"id"?: string,"name": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"detail"?: string | null,"id"?: string,"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"maintenance_checks": {
                  Row: {
                    "battery": Database["public"]['Enums']["battery_health"],"battery_pct": number | null,"check_date": string,"created_at": string,"id": number,"laptop_id": string,"notes": string | null,"performed_by": string | null,"updated_at": string,"usb": Database["public"]['Enums']["port_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "battery": Database["public"]['Enums']["battery_health"],"battery_pct"?: number | null,"check_date": string,"created_at"?: string,"id"?: never,"laptop_id": string,"notes"?: string | null,"performed_by"?: string | null,"updated_at"?: string,"usb": Database["public"]['Enums']["port_status"]
                  }
                  Update: {
                    "battery"?: Database["public"]['Enums']["battery_health"],"battery_pct"?: number | null,"check_date"?: string,"created_at"?: string,"id"?: never,"laptop_id"?: string,"notes"?: string | null,"performed_by"?: string | null,"updated_at"?: string,"usb"?: Database["public"]['Enums']["port_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "maintenance_checks_laptop_id_fkey"
      columns: ["laptop_id"]
isOneToOne: false
      referencedRelation: "laptops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "maintenance_checks_laptop_id_fkey"
      columns: ["laptop_id"]
isOneToOne: false
      referencedRelation: "public_laptops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "maintenance_checks_laptop_id_fkey"
      columns: ["laptop_id"]
isOneToOne: false
      referencedRelation: "public_rooms"
      referencedColumns: ["laptop_id"]
    }
                  ]
                },"pasantes": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "active": boolean,"created_at": string,"full_name": string,"role": Database["public"]['Enums']["app_role"],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"full_name": string,"role": Database["public"]['Enums']["app_role"],"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"full_name"?: string,"role"?: Database["public"]['Enums']["app_role"],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"room_laptop_log": {
                  Row: {
                    "changed_at": string,"changed_by": string | null,"id": number,"new_laptop": string,"old_laptop": string | null,"old_retired": boolean,"room_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_at"?: string,"changed_by"?: string | null,"id"?: never,"new_laptop": string,"old_laptop"?: string | null,"old_retired"?: boolean,"room_id": string
                  }
                  Update: {
                    "changed_at"?: string,"changed_by"?: string | null,"id"?: never,"new_laptop"?: string,"old_laptop"?: string | null,"old_retired"?: boolean,"room_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "room_laptop_log_room_id_fkey"
      columns: ["room_id"]
isOneToOne: false
      referencedRelation: "rooms"
      referencedColumns: ["id"]
    }
                  ]
                },"room_loans": {
                  Row: {
                    "asistente_id": string | null,"borrower_kind": Database["public"]['Enums']["borrower_kind"],"borrower_name": string,"delivered_at": string,"delivered_by": string | null,"device_id": string | null,"id": number,"laptop_id": string,"lawyer_id": string | null,"notes": string | null,"pasante_id": string | null,"received_at": string | null,"received_by": string | null,"room_id": string,"signature": Database["public"]['Enums']["signature_type"]
                  }
                  ComputedFields: never
                  Insert: {
                    "asistente_id"?: string | null,"borrower_kind": Database["public"]['Enums']["borrower_kind"],"borrower_name": string,"delivered_at"?: string,"delivered_by"?: string | null,"device_id"?: string | null,"id"?: never,"laptop_id": string,"lawyer_id"?: string | null,"notes"?: string | null,"pasante_id"?: string | null,"received_at"?: string | null,"received_by"?: string | null,"room_id": string,"signature": Database["public"]['Enums']["signature_type"]
                  }
                  Update: {
                    "asistente_id"?: string | null,"borrower_kind"?: Database["public"]['Enums']["borrower_kind"],"borrower_name"?: string,"delivered_at"?: string,"delivered_by"?: string | null,"device_id"?: string | null,"id"?: never,"laptop_id"?: string,"lawyer_id"?: string | null,"notes"?: string | null,"pasante_id"?: string | null,"received_at"?: string | null,"received_by"?: string | null,"room_id"?: string,"signature"?: Database["public"]['Enums']["signature_type"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "room_loans_asistente_id_fkey"
      columns: ["asistente_id"]
isOneToOne: false
      referencedRelation: "asistentes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "room_loans_device_id_fkey"
      columns: ["device_id"]
isOneToOne: false
      referencedRelation: "biometric_devices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "room_loans_laptop_id_fkey"
      columns: ["laptop_id"]
isOneToOne: false
      referencedRelation: "laptops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "room_loans_laptop_id_fkey"
      columns: ["laptop_id"]
isOneToOne: false
      referencedRelation: "public_laptops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "room_loans_laptop_id_fkey"
      columns: ["laptop_id"]
isOneToOne: false
      referencedRelation: "public_rooms"
      referencedColumns: ["laptop_id"]
    },{
      foreignKeyName: "room_loans_lawyer_id_fkey"
      columns: ["lawyer_id"]
isOneToOne: false
      referencedRelation: "lawyers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "room_loans_lawyer_id_fkey"
      columns: ["lawyer_id"]
isOneToOne: false
      referencedRelation: "public_lawyer_names"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "room_loans_pasante_id_fkey"
      columns: ["pasante_id"]
isOneToOne: false
      referencedRelation: "pasantes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "room_loans_room_id_fkey"
      columns: ["room_id"]
isOneToOne: false
      referencedRelation: "rooms"
      referencedColumns: ["id"]
    }
                  ]
                },"rooms": {
                  Row: {
                    "created_at": string,"id": string,"laptop_id": string | null,"laptop_pool": Database["public"]['Enums']["laptop_pool"],"name": string | null,"number": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"laptop_id"?: string | null,"laptop_pool"?: Database["public"]['Enums']["laptop_pool"],"name"?: never,"number": number
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"laptop_id"?: string | null,"laptop_pool"?: Database["public"]['Enums']["laptop_pool"],"name"?: never,"number"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "rooms_laptop_id_laptop_pool_fkey"
      columns: ["laptop_id","laptop_pool"]
isOneToOne: false
      referencedRelation: "laptops"
      referencedColumns: ["id","pool"]
    },{
      foreignKeyName: "rooms_laptop_id_laptop_pool_fkey"
      columns: ["laptop_id","laptop_pool"]
isOneToOne: false
      referencedRelation: "public_laptops"
      referencedColumns: ["id","pool"]
    }
                  ]
                }
          }
          Views: {
            "public_laptops": {
                  Row: {
                    "assigned_at": string | null,"assigned_intern": string | null,"assigned_user": string | null,"biometric_serial": string | null,"brand": string,"condition": Database["public"]['Enums']["laptop_condition"],"default_biometric": string | null,"id": string,"includes_modem": boolean | null,"includes_modem_cable": boolean | null,"is_public": boolean | null,"model": string,"name": string | null,"pool": Database["public"]['Enums']["laptop_pool"],"room_name": string | null,"serial_number": string,"status": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"public_lawyer_names": {
                  Row: {
                    "id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                           "id"?: string | null,"name"?: string | null
                         }
                        Update: {
                           "id"?: string | null,"name"?: string | null
                         }
                        Relationships: [
                    
                  ]
                },"public_rooms": {
                  Row: {
                    "borrower_kind": string | null,"borrower_name": string | null,"delivered_at": string | null,"estado": string | null,"laptop_id": string | null,"laptop_name": string | null,"name": string | null,"number": number,"signature": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "approve_laptop_request":
{ Args: { "p_biometric_serial"?: string,"p_intern"?: string,"p_laptop": string,"p_modem"?: boolean,"p_modem_cable"?: boolean,"p_request": string,"p_user_name": string }; Returns: undefined
                           },
"assign_street_laptop":
{ Args: { "p_biometric_serial"?: string,"p_intern"?: string,"p_laptop": string,"p_modem"?: boolean,"p_modem_cable"?: boolean,"p_user_name": string }; Returns: undefined
                           },
"current_app_role":
{ Args: Record<PropertyKey, never>; Returns: Database["public"]['Enums']["app_role"]
                           },
"deliver_room_laptop":
{ Args: { "p_kind": Database["public"]['Enums']["borrower_kind"],"p_notes"?: string,"p_person": string,"p_room": string,"p_signature": Database["public"]['Enums']["signature_type"] }; Returns: number
                           },
"install_reader":
{ Args: { "p_device": string,"p_laptop": string }; Returns: undefined
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_staff":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"list_users":
{ Args: Record<PropertyKey, never>; Returns: {
              "active": boolean,"created_at": string,"email": string,"full_name": string,"last_sign_in_at": string,"role": Database["public"]['Enums']["app_role"],"user_id": string
            }[]
                           },
"mark_reader_for_replacement":
{ Args: { "p_device": string,"p_notes"?: string }; Returns: undefined
                           },
"receive_room_laptop":
{ Args: { "p_loan": number,"p_notes"?: string }; Returns: undefined
                           },
"report_incident":
{ Args: { "p_blocks_use"?: boolean,"p_category": string,"p_description": string,"p_device": string,"p_laptop": string }; Returns: number
                           },
"report_reader_to_colegio":
{ Args: { "p_date": string,"p_device": string,"p_folio": string,"p_notes"?: string }; Returns: undefined
                           },
"require_admin":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"require_staff":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"return_from_lab":
{ Args: { "p_fixed"?: boolean,"p_result": string,"p_visit": number }; Returns: undefined
                           },
"return_street_laptop":
{ Args: { "p_laptop": string }; Returns: undefined
                           },
"save_maintenance_check":
{ Args: { "p_battery": Database["public"]['Enums']["battery_health"],"p_battery_pct": number,"p_check_date": string,"p_laptop": string,"p_notes"?: string,"p_usb": Database["public"]['Enums']["port_status"] }; Returns: number
                           },
"send_to_lab":
{ Args: { "p_expected_back"?: string,"p_incident"?: number,"p_laptop": string,"p_maintenance"?: number,"p_provider"?: string,"p_reader_kept"?: boolean,"p_reason": string }; Returns: number
                           },
"set_incident_status":
{ Args: { "p_incident": number,"p_resolution"?: string,"p_status": Database["public"]['Enums']["incident_status"] }; Returns: undefined
                           },
"set_reader_status":
{ Args: { "p_device": string,"p_notes"?: string,"p_status": Database["public"]['Enums']["reader_status"] }; Returns: undefined
                           },
"set_room_laptop":
{ Args: { "p_laptop": string,"p_retire_old"?: boolean,"p_room": string }; Returns: undefined
                           },
"set_street_maintenance":
{ Args: { "p_in_maintenance": boolean,"p_laptop": string }; Returns: undefined
                           },
"set_user_role":
{ Args: { "p_active"?: boolean,"p_full_name": string,"p_role": Database["public"]['Enums']["app_role"],"p_user": string }; Returns: undefined
                           },
"unlink_reader":
{ Args: { "p_device": string }; Returns: undefined
                           }
          }
          Enums: {
            "app_role": "admin_sistemas"|"recepcion","battery_health": "buena"|"regular"|"mala","borrower_kind": "pasante"|"asistente"|"abogado","incident_status": "abierta"|"en_revision"|"enviada_laboratorio"|"reportada_colegio"|"resuelta","laptop_condition": "disponible"|"entregada"|"en_calle"|"con_falla"|"laboratorio"|"baja","laptop_pool": "sala"|"calle","laptop_status": "disponible"|"en-uso"|"mantenimiento","port_status": "ok"|"falla","reader_status": "activo"|"con_falla"|"reportado_colegio"|"baja"|"reemplazo","signature_type": "fe_hechos"|"biometrico_ine"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "app_role": ["admin_sistemas", "recepcion"],"battery_health": ["buena", "regular", "mala"],"borrower_kind": ["pasante", "asistente", "abogado"],"incident_status": ["abierta", "en_revision", "enviada_laboratorio", "reportada_colegio", "resuelta"],"laptop_condition": ["disponible", "entregada", "en_calle", "con_falla", "laboratorio", "baja"],"laptop_pool": ["sala", "calle"],"laptop_status": ["disponible", "en-uso", "mantenimiento"],"port_status": ["ok", "falla"],"reader_status": ["activo", "con_falla", "reportado_colegio", "baja", "reemplazo"],"signature_type": ["fe_hechos", "biometrico_ine"]
          }
        }
} as const
