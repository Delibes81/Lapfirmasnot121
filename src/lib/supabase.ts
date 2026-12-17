import { createClient } from '@supabase/supabase-js';
import { Database } from './database.types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables. Please check your .env file and ensure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set correctly.'
  );
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);

// Tipos para las operaciones de base de datos
export type LaptopRow = Database['public']['Tables']['laptops']['Row'];
export type LaptopInsert = Database['public']['Tables']['laptops']['Insert'];
export type LaptopUpdate = Database['public']['Tables']['laptops']['Update'];

export type AssignmentRow = Database['public']['Tables']['assignments']['Row'];
export type AssignmentInsert = Database['public']['Tables']['assignments']['Insert'];
export type AssignmentUpdate = Database['public']['Tables']['assignments']['Update'];

export type BiometricDeviceRow = Database['public']['Tables']['biometric_devices']['Row'];
export type BiometricDeviceUpdate = Database['public']['Tables']['biometric_devices']['Update'];
export type LawyerRow = Database['public']['Tables']['lawyers']['Row'];
export type PasanteRow = Database['public']['Tables']['pasantes']['Row'];
export type LaptopRequestRow = Database['public']['Tables']['laptop_requests']['Row'];
export type RoomRow = Database['public']['Tables']['rooms']['Row'];
export type IncidentRow = Database['public']['Tables']['incidents']['Row'];
export type MaintenanceCheckRow = Database['public']['Tables']['maintenance_checks']['Row'];
