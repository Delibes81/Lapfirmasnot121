import { supabase, type AssignmentRow } from '../lib/supabase';
import { Assignment } from '../types';

const ok = <T>({ data, error }: { data: T | null; error: unknown }): T => {
  if (error) throw error;
  return data as T;
};

const mapAssignmentFromDB = (a: AssignmentRow): Assignment => ({
  id: a.id,
  laptopId: a.laptop_id,
  userName: a.user_name,
  assignedIntern: a.assigned_intern,
  biometricSerial: a.biometric_serial,
  includesModem: a.includes_modem ?? false,
  includesModemCable: a.includes_modem_cable ?? false,
  assignedAt: a.assigned_at,
  returnedAt: a.returned_at,
  createdAt: a.created_at,
  updatedAt: a.updated_at,
});

// Historial de firmas a calle (solo lectura: las altas y devoluciones las hacen
// las funciones assign_street_laptop / return_street_laptop de la base).
export const assignmentService = {
  async getAllAssignments(): Promise<Assignment[]> {
    const data = await supabase.from('assignments').select('*').order('assigned_at', { ascending: false }).then(ok);
    return data.map(mapAssignmentFromDB);
  },

  async getAssignmentsByLaptop(laptopId: string): Promise<Assignment[]> {
    const data = await supabase.from('assignments').select('*').eq('laptop_id', laptopId)
      .order('assigned_at', { ascending: false }).then(ok);
    return data.map(mapAssignmentFromDB);
  },
};
