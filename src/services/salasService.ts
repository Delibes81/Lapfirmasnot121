// Datos y acciones de salas, recepción, lectores, fallas, mantenimiento y laboratorio.
// Todas las escrituras pasan por funciones de la base (RPC), que validan el rol y
// hacen sus cambios en una sola transacción.
import { supabase, type LaptopRow, type RoomRow, type RoomLoanRow, type BiometricDeviceRow, type IncidentRow,
  type LabVisitRow, type MaintenanceRow, type PasanteRow, type AsistenteRow, type LawyerRow } from '../lib/supabase';
import type { BorrowerKind, SignatureType, IncidentStatus, ReaderStatus } from '../lib/ui';
import type { Enums } from '../lib/database.types';

const ok = <T>({ data, error }: { data: T | null; error: unknown }): T => {
  if (error) throw error;
  return data as T;
};

export interface SalasData {
  rooms: RoomRow[];
  laptops: LaptopRow[];
  readers: BiometricDeviceRow[];
  openLoans: RoomLoanRow[];
  openLab: LabVisitRow[];
  openIncidents: IncidentRow[];
}

/** Todo lo necesario para el tablero de salas y la pantalla de recepción.
 *  Recepción solo recibe (por RLS) las laptops de sala y lo ligado a ellas. */
export async function loadSalas(): Promise<SalasData> {
  const [rooms, laptops, readers, openLoans, openLab, openIncidents] = await Promise.all([
    supabase.from('rooms').select('*').order('number').then(ok),
    supabase.from('laptops').select('*').neq('condition', 'baja').order('id').then(ok),
    supabase.from('biometric_devices').select('*').order('serial_number').then(ok),
    supabase.from('room_loans').select('*').is('received_at', null).order('delivered_at').then(ok),
    // lab_visits e incidents de calle no le llegan a recepción; para ella simplemente vienen vacíos/filtrados
    supabase.from('lab_visits').select('*').is('returned_at', null).then(r => (r.error ? [] : r.data ?? [])),
    supabase.from('incidents').select('*').neq('status', 'resuelta').order('reported_at', { ascending: false }).then(ok),
  ]);
  return { rooms, laptops, readers, openLoans, openLab, openIncidents };
}

export interface People { pasantes: PasanteRow[]; asistentes: AsistenteRow[]; abogados: LawyerRow[] }
export async function loadPeople(): Promise<People> {
  const [pasantes, asistentes, abogados] = await Promise.all([
    supabase.from('pasantes').select('*').order('name').then(ok),
    supabase.from('asistentes').select('*').order('name').then(ok),
    supabase.from('lawyers').select('*').order('name').then(ok),
  ]);
  return { pasantes, asistentes, abogados };
}

// ---------- recepción ----------
export const deliverRoomLaptop = async (room: string, kind: BorrowerKind, person: string, signature: SignatureType, notes?: string) =>
  supabase.rpc('deliver_room_laptop', { p_room: room, p_kind: kind, p_person: person, p_signature: signature, p_notes: notes || undefined }).then(ok);

export const receiveRoomLaptop = async (loan: number, notes?: string) =>
  supabase.rpc('receive_room_laptop', { p_loan: loan, p_notes: notes || undefined }).then(ok);

export async function loansOfDay(dateISO: string): Promise<RoomLoanRow[]> {
  const start = new Date(`${dateISO}T00:00:00-06:00`).toISOString();
  return supabase.from('room_loans').select('*').gte('delivered_at', start).order('delivered_at', { ascending: false }).then(ok);
}

// ---------- fallas ----------
export const reportIncident = async (args: { laptop?: string | null; device?: string | null; category: string; description: string; blocksUse: boolean }) =>
  supabase.rpc('report_incident', {
    p_laptop: args.laptop ?? '', p_device: (args.device ?? null) as string,
    p_category: args.category, p_description: args.description, p_blocks_use: args.blocksUse,
  }).then(ok);

export const setIncidentStatus = async (id: number, status: IncidentStatus, resolution?: string) =>
  supabase.rpc('set_incident_status', { p_incident: id, p_status: status, p_resolution: resolution || undefined }).then(ok);

export const listIncidents = async () =>
  supabase.from('incidents').select('*').order('reported_at', { ascending: false }).limit(500).then(ok);

// ---------- mantenimiento ----------
export const listMaintenance = async (checkDate: string) =>
  supabase.from('maintenance_checks').select('*').eq('check_date', checkDate).then(ok);

export const listMaintenanceDates = async () =>
  supabase.from('maintenance_checks').select('check_date').order('check_date', { ascending: false }).limit(400)
    .then(ok).then(rows => [...new Set(rows.map(r => r.check_date))]);

export const lastMaintenance = async (laptop: string) =>
  supabase.from('maintenance_checks').select('*').eq('laptop_id', laptop).order('check_date', { ascending: false }).limit(1)
    .then(ok).then(rows => rows[0] as MaintenanceRow | undefined);

export const saveMaintenance = async (a: { laptop: string; date: string; battery: Enums<'battery_health'>; pct: number | null; usb: Enums<'port_status'>; notes: string }) =>
  supabase.rpc('save_maintenance_check', {
    p_laptop: a.laptop, p_check_date: a.date, p_battery: a.battery,
    p_battery_pct: (a.pct ?? null) as number, p_usb: a.usb, p_notes: a.notes || undefined,
  }).then(ok);

// ---------- laboratorio ----------
export const sendToLab = async (a: { laptop: string; reason: string; provider?: string; expectedBack?: string; readerKept: boolean; maintenance?: number; incident?: number }) =>
  supabase.rpc('send_to_lab', {
    p_laptop: a.laptop, p_reason: a.reason, p_provider: a.provider || undefined, p_expected_back: a.expectedBack || undefined,
    p_reader_kept: a.readerKept, p_maintenance: a.maintenance, p_incident: a.incident,
  }).then(ok);

export const returnFromLab = async (visit: number, result: string, fixed: boolean) =>
  supabase.rpc('return_from_lab', { p_visit: visit, p_result: result, p_fixed: fixed }).then(ok);

// ---------- lectores ----------
export const createReader = async (serial: string) =>
  supabase.from('biometric_devices').insert({ serial_number: serial.trim() }).select().single().then(ok);
export const reportReaderToColegio = async (device: string, date: string, folioColegio: string, notes?: string) =>
  supabase.rpc('report_reader_to_colegio', { p_device: device, p_date: date, p_folio: folioColegio, p_notes: notes || undefined }).then(ok);
export const markReaderForReplacement = async (device: string, notes?: string) =>
  supabase.rpc('mark_reader_for_replacement', { p_device: device, p_notes: notes || undefined }).then(ok);
export const setReaderStatus = async (device: string, status: ReaderStatus, notes?: string) =>
  supabase.rpc('set_reader_status', { p_device: device, p_status: status, p_notes: notes || undefined }).then(ok);
export const installReader = async (laptop: string, device: string) =>
  supabase.rpc('install_reader', { p_laptop: laptop, p_device: device }).then(ok);
export const unlinkReader = async (device: string) =>
  supabase.rpc('unlink_reader', { p_device: device }).then(ok);
export const readerHistory = async (device: string) =>
  supabase.from('biometric_status_log').select('*').eq('device_id', device).order('changed_at', { ascending: false }).then(ok);

// ---------- salas ----------
export const setRoomLaptop = async (room: string, laptop: string, retireOld: boolean) =>
  supabase.rpc('set_room_laptop', { p_room: room, p_laptop: laptop, p_retire_old: retireOld }).then(ok);

export async function laptopHistory(laptop: string) {
  const [incidents, loans, maintenance, lab] = await Promise.all([
    supabase.from('incidents').select('*').eq('laptop_id', laptop).order('reported_at', { ascending: false }).limit(50).then(ok),
    supabase.from('room_loans').select('*').eq('laptop_id', laptop).order('delivered_at', { ascending: false }).limit(50).then(ok),
    supabase.from('maintenance_checks').select('*').eq('laptop_id', laptop).order('check_date', { ascending: false }).limit(20).then(ok),
    supabase.from('lab_visits').select('*').eq('laptop_id', laptop).order('sent_at', { ascending: false }).limit(20).then(ok),
  ]);
  return { incidents, loans, maintenance, lab };
}

// ---------- personas ----------
export const addPerson = async (kind: BorrowerKind, name: string, detail?: string) => {
  const n = name.trim();
  if (kind === 'pasante') return supabase.from('pasantes').insert({ name: n }).then(ok);
  if (kind === 'asistente') return supabase.from('asistentes').insert({ name: n, detail: detail?.trim() || null }).then(ok);
  return supabase.from('lawyers').insert({ name: n, detail: detail?.trim() || null }).then(ok);
};
export const removePerson = async (kind: BorrowerKind, id: string) => {
  if (kind === 'pasante') return supabase.from('pasantes').delete().eq('id', id).then(ok);
  if (kind === 'asistente') return supabase.from('asistentes').update({ active: false }).eq('id', id).then(ok);
  return supabase.from('lawyers').delete().eq('id', id).then(ok);
};

// ---------- usuarios ----------
export const listUsers = async () => supabase.rpc('list_users').then(ok);
export const setUserRole = async (user: string, fullName: string, role: Enums<'app_role'>, active: boolean) =>
  supabase.rpc('set_user_role', { p_user: user, p_full_name: fullName, p_role: role, p_active: active }).then(ok);
