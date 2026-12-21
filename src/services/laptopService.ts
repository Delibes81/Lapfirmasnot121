import { supabase, type LaptopRow, type LaptopUpdate, type PublicLaptopRow } from '../lib/supabase';
import { Laptop } from '../types';

const ok = <T>({ data, error }: { data: T | null; error: unknown }): T => {
  if (error) throw error;
  return data as T;
};

const mapLaptopFromDB = (l: LaptopRow): Laptop => ({
  id: l.id,
  name: l.name,
  brand: l.brand,
  model: l.model,
  serialNumber: l.serial_number,
  status: l.status,
  currentUser: l.assigned_user,
  assignedIntern: l.assigned_intern,
  biometricSerial: l.biometric_serial,
  defaultBiometric: l.default_biometric,
  includesModem: l.includes_modem ?? false,
  includesModemCable: l.includes_modem_cable ?? false,
  assignedAt: l.assigned_at,
  isPublic: l.is_public ?? true,
  pool: l.pool,
  condition: l.condition,
  createdAt: l.created_at,
  updatedAt: l.updated_at,
});

// La vista pública no trae fechas de alta; no se usan ahí.
const mapPublicLaptop = (l: PublicLaptopRow): Laptop => ({
  id: l.id ?? '',
  name: l.name,
  brand: l.brand ?? '',
  model: l.model ?? '',
  serialNumber: l.serial_number ?? '',
  status: (l.status ?? 'disponible') as Laptop['status'],
  currentUser: l.assigned_user,
  assignedIntern: l.assigned_intern,
  biometricSerial: l.biometric_serial,
  defaultBiometric: l.default_biometric,
  includesModem: l.includes_modem ?? false,
  includesModemCable: l.includes_modem_cable ?? false,
  assignedAt: l.assigned_at,
  isPublic: l.is_public ?? true,
  pool: l.pool ?? undefined,
  condition: l.condition ?? undefined,
  roomName: l.room_name,
  createdAt: '',
  updatedAt: '',
});

export const laptopService = {
  /** Inventario completo (solo Sistemas; recepción recibe únicamente las de sala). */
  async getAllLaptops(): Promise<Laptop[]> {
    const data = await supabase.from('laptops').select('*').neq('condition', 'baja').order('id').then(ok);
    return data.map(mapLaptopFromDB);
  },

  /** Lo que muestra la vista pública sin sesión. */
  /** Estado actual de cada sala (vista pública, sin sesión). */
  async getPublicRooms() {
    return supabase.from('public_rooms').select('*').order('number').then(ok);
  },

  async getPublicLaptops(): Promise<Laptop[]> {
    const data = await supabase.from('public_laptops').select('*').order('id').then(ok);
    return data.map(mapPublicLaptop);
  },

  async createLaptop(laptop: {
    id?: string;
    name?: string;
    brand: string;
    model: string;
    serialNumber: string;
    isPublic?: boolean;
    defaultBiometric?: string | null;
    pool?: 'sala' | 'calle';
  }): Promise<Laptop> {
    const id = (laptop.id?.trim() || crypto.randomUUID().substring(0, 8)).toUpperCase();
    const data = await supabase.from('laptops').insert({
      id,
      name: laptop.name || null,
      brand: laptop.brand,
      model: laptop.model,
      serial_number: laptop.serialNumber,
      status: 'disponible',
      is_public: laptop.isPublic ?? true,
      default_biometric: laptop.defaultBiometric || null,
      // Una laptop nueva entra como de calle; pasa a "sala" cuando Sistemas la pone en una sala.
      pool: 'calle',
    }).select().single().then(ok);
    return mapLaptopFromDB(data);
  },

  /** Datos del equipo (marca, modelo, serie, nombre, pública, biométrico por defecto).
   *  El estado y la asignación solo cambian con las funciones de abajo. */
  async updateLaptop(id: string, updates: Partial<Laptop>): Promise<Laptop> {
    const dbUpdates: LaptopUpdate = {};
    if (updates.name !== undefined) dbUpdates.name = updates.name;
    if (updates.brand !== undefined) dbUpdates.brand = updates.brand;
    if (updates.model !== undefined) dbUpdates.model = updates.model;
    if (updates.serialNumber !== undefined) dbUpdates.serial_number = updates.serialNumber;
    if (updates.isPublic !== undefined) dbUpdates.is_public = updates.isPublic;
    if (updates.defaultBiometric !== undefined) dbUpdates.default_biometric = updates.defaultBiometric;

    const data = await supabase.from('laptops').update(dbUpdates).eq('id', id.trim().toUpperCase()).select().then(ok);
    if (!data.length) throw new Error(`No se encontró la laptop ${id}`);
    return mapLaptopFromDB(data[0]);
  },

  async deleteLaptop(id: string): Promise<void> {
    await supabase.from('laptops').delete().eq('id', id.trim().toUpperCase()).then(ok);
  },

  async getLaptop(id: string): Promise<Laptop> {
    const data = await supabase.from('laptops').select('*').eq('id', id).single().then(ok);
    return mapLaptopFromDB(data);
  },

  /** Firmas a calle: asigna y deja el registro en el historial, todo en una transacción. */
  async assignLaptop(id: string, userName: string, biometricSerial?: string, assignedIntern?: string | null,
    includesModem?: boolean, includesModemCable?: boolean): Promise<Laptop> {
    await supabase.rpc('assign_street_laptop', {
      p_laptop: id, p_user_name: userName, p_intern: assignedIntern || undefined,
      p_biometric_serial: biometricSerial || undefined, p_modem: !!includesModem, p_modem_cable: !!includesModemCable,
    }).then(ok);
    return this.getLaptop(id.trim().toUpperCase());
  },

  async returnLaptop(id: string): Promise<Laptop> {
    await supabase.rpc('return_street_laptop', { p_laptop: id }).then(ok);
    return this.getLaptop(id.trim().toUpperCase());
  },

  async setMaintenanceStatus(id: string, inMaintenance: boolean): Promise<Laptop> {
    await supabase.rpc('set_street_maintenance', { p_laptop: id, p_in_maintenance: inMaintenance }).then(ok);
    return this.getLaptop(id.trim().toUpperCase());
  },
};
