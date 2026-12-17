import { supabase, AssignmentRow } from '../lib/supabase';
import { Assignment } from '../types';

// Convertir datos de Supabase a tipos de la aplicación
const mapAssignmentFromDB = (dbAssignment: AssignmentRow): Assignment => ({
  id: dbAssignment.id,
  laptopId: dbAssignment.laptop_id,
  userName: dbAssignment.user_name,
  assignedIntern: dbAssignment.assigned_intern,
  biometricSerial: dbAssignment.biometric_serial,
  includesModem: dbAssignment.includes_modem ?? false,
  includesModemCable: dbAssignment.includes_modem_cable ?? false,
  signingType: dbAssignment.signing_type,
  borrowerRole: dbAssignment.borrower_role ?? null,
  roomId: dbAssignment.room_id,
  handedOutBy: dbAssignment.handed_out_by,
  receivedBy: dbAssignment.received_by,
  assignedAt: dbAssignment.assigned_at,
  returnedAt: dbAssignment.returned_at,
  createdAt: dbAssignment.created_at,
  updatedAt: dbAssignment.updated_at
});

// Servicios para asignaciones
export const assignmentService = {
  // Obtener todas las asignaciones
  async getAllAssignments(): Promise<Assignment[]> {
    const { data, error } = await supabase
      .from('assignments')
      .select('*')
      .order('assigned_at', { ascending: false });

    if (error) {
      console.error('Error fetching assignments:', error);
      throw error;
    }

    return (data as AssignmentRow[]).map(mapAssignmentFromDB);
  },

  // Crear nueva asignación
  async createAssignment(assignment: {
    laptopId: string;
    userName: string;
    assignedIntern?: string;
    biometricSerial?: string;
    includesModem?: boolean;
    includesModemCable?: boolean;
  }): Promise<Assignment> {
    const { data, error } = await supabase
      .from('assignments')
      .insert({
        laptop_id: assignment.laptopId,
        user_name: assignment.userName,
        assigned_intern: assignment.assignedIntern || null,
        biometric_serial: assignment.biometricSerial || null,
        includes_modem: assignment.includesModem || false,
        includes_modem_cable: assignment.includesModemCable || false,
        signing_type: 'firma_calle'
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating assignment:', error);
      throw error;
    }

    return mapAssignmentFromDB(data as AssignmentRow);
  },

  // Marcar asignación como devuelta
  async returnAssignment(laptopId: string): Promise<Assignment | null> {
    // Buscar la asignación activa (sin returned_at)
    const { data: activeAssignments, error: findError } = await supabase
      .from('assignments')
      .select('*')
      .eq('laptop_id', laptopId)
      .is('returned_at', null)
      .order('assigned_at', { ascending: false })
      .limit(1);

    if (findError) {
      console.error('Error finding active assignment:', findError);
      throw findError;
    }

    if (!activeAssignments || activeAssignments.length === 0) {
      return null; // No hay asignación activa
    }

    // Marcar como devuelta
    const { data, error } = await supabase
      .from('assignments')
      .update({
        returned_at: new Date().toISOString()
      })
      .eq('id', activeAssignments[0].id)
      .select()
      .single();

    if (error) {
      console.error('Error returning assignment:', error);
      throw error;
    }

    return mapAssignmentFromDB(data as AssignmentRow);
  },

  // Obtener asignaciones por laptop
  async getAssignmentsByLaptop(laptopId: string): Promise<Assignment[]> {
    const { data, error } = await supabase
      .from('assignments')
      .select('*')
      .eq('laptop_id', laptopId)
      .order('assigned_at', { ascending: false });

    if (error) {
      console.error('Error fetching assignments by laptop:', error);
      throw error;
    }

    return (data as AssignmentRow[]).map(mapAssignmentFromDB);
  },

  // Obtener asignación activa por laptop
  async getActiveAssignment(laptopId: string): Promise<Assignment | null> {
    const { data, error } = await supabase
      .from('assignments')
      .select('*')
      .eq('laptop_id', laptopId)
      .is('returned_at', null)
      .order('assigned_at', { ascending: false })
      .limit(1);

    if (error) {
      console.error('Error fetching active assignment:', error);
      throw error;
    }

    if (!data || data.length === 0) {
      return null;
    }

    return mapAssignmentFromDB(data[0] as AssignmentRow);
  }
};