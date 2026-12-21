import { createClient } from '@supabase/supabase-js';
import type { Database, Tables } from './database.types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Faltan las variables de entorno de Supabase. Revisa que el archivo .env tenga VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.'
  );
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);

export type LaptopRow = Tables<'laptops'>;
export type LaptopUpdate = Database['public']['Tables']['laptops']['Update'];
export type PublicLaptopRow = Tables<'public_laptops'>;
export type AssignmentRow = Tables<'assignments'>;
export type BiometricDeviceRow = Tables<'biometric_devices'>;
export type LawyerRow = Tables<'lawyers'>;
export type PasanteRow = Tables<'pasantes'>;
export type AsistenteRow = Tables<'asistentes'>;
export type LaptopRequestRow = Tables<'laptop_requests'>;
export type RoomRow = Tables<'rooms'>;
export type RoomLoanRow = Tables<'room_loans'>;
export type IncidentRow = Tables<'incidents'>;
export type MaintenanceRow = Tables<'maintenance_checks'>;
export type LabVisitRow = Tables<'lab_visits'>;
export type ProfileRow = Tables<'profiles'>;
