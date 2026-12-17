import { supabase, LaptopRow, LaptopUpdate } from '../lib/supabase';
import { Laptop } from '../types';
import { assignmentService } from './assignmentService';

// Convertir datos de Supabase a tipos de la aplicación
const mapLaptopFromDB = (dbLaptop: LaptopRow): Laptop => ({
  id: dbLaptop.id,
  name: dbLaptop.name,
  brand: dbLaptop.brand,
  model: dbLaptop.model,
  serialNumber: dbLaptop.serial_number,
  status: dbLaptop.status,
  currentUser: dbLaptop.assigned_user,
  assignedIntern: dbLaptop.assigned_intern,
  biometricSerial: dbLaptop.biometric_serial,
  defaultBiometric: dbLaptop.default_biometric,
  includesModem: dbLaptop.includes_modem ?? false,
  includesModemCable: dbLaptop.includes_modem_cable ?? false,
  assignedAt: dbLaptop.assigned_at,
  isPublic: dbLaptop.is_public ?? true,
  locationType: dbLaptop.location_type ?? 'calle',
  roomId: dbLaptop.room_id ?? null,
  inventoryNumber: dbLaptop.inventory_number,
  processor: dbLaptop.processor,
  ram: dbLaptop.ram,
  storage: dbLaptop.storage,
  purchaseDate: dbLaptop.purchase_date,
  warrantyUntil: dbLaptop.warranty_until,
  notes: dbLaptop.notes,
  createdAt: dbLaptop.created_at,
  updatedAt: dbLaptop.updated_at
});

// Servicios para laptops
export const laptopService = {
  // Obtener todas las laptops
  async getAllLaptops(): Promise<Laptop[]> {
    const { data, error } = await supabase
      .from('laptops')
      .select('*')
      .order('id');

    if (error) {
      console.error('Error fetching laptops:', error);
      throw error;
    }

    return data.map(mapLaptopFromDB);
  },

  // Crear nueva laptop
  async createLaptop(laptop: { 
    name?: string;
    brand: string; 
    model: string; 
    serialNumber: string;
    isPublic?: boolean;
    defaultBiometric?: string | null;
    locationType?: 'sala' | 'calle';
    roomId?: string | null;
    inventoryNumber?: string | null;
    processor?: string | null;
    ram?: string | null;
    storage?: string | null;
    purchaseDate?: string | null;
    warrantyUntil?: string | null;
    notes?: string | null;
  }): Promise<Laptop> {
    // Generate a unique ID for the laptop
    const laptopId = crypto.randomUUID().substring(0, 8).toUpperCase();
    
    const { data, error } = await supabase
      .from('laptops')
      .insert({
        id: laptopId,
        name: laptop.name || null,
        brand: laptop.brand,
        model: laptop.model,
        serial_number: laptop.serialNumber,
        status: 'disponible',
        is_public: laptop.isPublic ?? true,
        default_biometric: laptop.defaultBiometric || null,
        location_type: laptop.locationType ?? 'calle',
        room_id: laptop.locationType === 'sala' ? laptop.roomId || null : null,
        inventory_number: laptop.inventoryNumber || null,
        processor: laptop.processor || null,
        ram: laptop.ram || null,
        storage: laptop.storage || null,
        purchase_date: laptop.purchaseDate || null,
        warranty_until: laptop.warrantyUntil || null,
        notes: laptop.notes || null
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating laptop:', error);
      throw error;
    }

    return mapLaptopFromDB(data);
  },

  // Actualizar laptop
  async updateLaptop(id: string, updates: Partial<Laptop>): Promise<Laptop> {
    // Normalizar el ID para evitar problemas de espacios y mayúsculas/minúsculas
    const normalizedId = id.trim().toUpperCase();
    
    const dbUpdates: LaptopUpdate = {};
    
    if (updates.name !== undefined) dbUpdates.name = updates.name;
    if (updates.brand !== undefined) dbUpdates.brand = updates.brand;
    if (updates.model !== undefined) dbUpdates.model = updates.model;
    if (updates.serialNumber !== undefined) dbUpdates.serial_number = updates.serialNumber;
    if (updates.status !== undefined) dbUpdates.status = updates.status;
    if (updates.currentUser !== undefined) dbUpdates.assigned_user = updates.currentUser;
    if (updates.assignedIntern !== undefined) dbUpdates.assigned_intern = updates.assignedIntern;
    if (updates.biometricSerial !== undefined) dbUpdates.biometric_serial = updates.biometricSerial;
    if (updates.assignedAt !== undefined) dbUpdates.assigned_at = updates.assignedAt;
    if (updates.isPublic !== undefined) dbUpdates.is_public = updates.isPublic;
    if (updates.defaultBiometric !== undefined) dbUpdates.default_biometric = updates.defaultBiometric;
    if (updates.locationType !== undefined) {
      dbUpdates.location_type = updates.locationType;
      if (updates.locationType === 'calle') dbUpdates.room_id = null;
    }
    if (updates.roomId !== undefined && updates.locationType !== 'calle') dbUpdates.room_id = updates.roomId;
    if (updates.inventoryNumber !== undefined) dbUpdates.inventory_number = updates.inventoryNumber || null;
    if (updates.processor !== undefined) dbUpdates.processor = updates.processor || null;
    if (updates.ram !== undefined) dbUpdates.ram = updates.ram || null;
    if (updates.storage !== undefined) dbUpdates.storage = updates.storage || null;
    if (updates.purchaseDate !== undefined) dbUpdates.purchase_date = updates.purchaseDate || null;
    if (updates.warrantyUntil !== undefined) dbUpdates.warranty_until = updates.warrantyUntil || null;
    if (updates.notes !== undefined) dbUpdates.notes = updates.notes || null;

    const { data, error } = await supabase
      .from('laptops')
      .update(dbUpdates)
      .eq('id', normalizedId)
      .select();

    if (error) {
      console.error('Error updating laptop:', error);
      throw error;
    }

    if (!data || data.length === 0) {
      throw new Error(`Laptop with id ${normalizedId} not found`);
    }

    return mapLaptopFromDB(data[0]);
  },

  // Eliminar laptop
  async deleteLaptop(id: string): Promise<void> {
    // Normalizar el ID para evitar problemas de espacios y mayúsculas/minúsculas
    const normalizedId = id.trim().toUpperCase();
    
    const { error } = await supabase
      .from('laptops')
      .delete()
      .eq('id', normalizedId);

    if (error) {
      console.error('Error deleting laptop:', error);
      throw error;
    }
  },
  // Asignar laptop a usuario
  async assignLaptop(id: string, userName: string, biometricSerial?: string, assignedIntern?: string | null, includesModem?: boolean, includesModemCable?: boolean): Promise<Laptop> {
    // Normalizar el ID para evitar problemas de espacios y mayúsculas/minúsculas
    const normalizedId = id.trim().toUpperCase();
    
    try {
      // Actualizar laptop
      const { data, error } = await supabase
        .from('laptops')
        .update({
          status: 'en-uso' as const,
          assigned_user: userName,
          assigned_intern: assignedIntern || null,
          biometric_serial: biometricSerial || null,
          includes_modem: includesModem || false,
          includes_modem_cable: includesModemCable || false,
          assigned_at: new Date().toISOString()
        })
        .eq('id', normalizedId)
        .select();

      if (error) {
        console.error('Error assigning laptop:', error);
        throw error;
      }

      if (!data || data.length === 0) {
        throw new Error(`Laptop with id ${normalizedId} not found`);
      }

      // Crear registro de asignación en el historial
      await assignmentService.createAssignment({
        laptopId: normalizedId,
        userName,
        assignedIntern: assignedIntern || undefined,
        biometricSerial,
        includesModem,
        includesModemCable
      });

      return mapLaptopFromDB(data[0]);
    } catch (err) {
      console.error('Error in assignLaptop:', err);
      throw err;
    }
  },

  // Devolver laptop (liberar asignación)
  async returnLaptop(id: string): Promise<Laptop> {
    // Normalizar el ID para evitar problemas de espacios y mayúsculas/minúsculas
    const normalizedId = id.trim().toUpperCase();
    
    try {
      // Marcar asignación como devuelta en el historial
      await assignmentService.returnAssignment(normalizedId);

      // Actualizar laptop
      const { data, error } = await supabase
        .from('laptops')
        .update({
          status: 'disponible' as const,
          assigned_user: null,
          assigned_intern: null,
          biometric_serial: null,
          includes_modem: false,
          includes_modem_cable: false,
          assigned_at: null
        })
        .eq('id', normalizedId)
        .select();

      if (error) {
        console.error('Error returning laptop:', error);
        throw error;
      }

      if (!data || data.length === 0) {
        throw new Error(`Laptop with id ${normalizedId} not found`);
      }

      return mapLaptopFromDB(data[0]);
    } catch (err) {
      console.error('Error in returnLaptop:', err);
      throw err;
    }
  },

  // Cambiar estado a mantenimiento
  async setMaintenanceStatus(id: string, inMaintenance: boolean): Promise<Laptop> {
    // Normalizar el ID para evitar problemas de espacios y mayúsculas/minúsculas
    const normalizedId = id.trim().toUpperCase();
    
    const status = inMaintenance ? 'mantenimiento' : 'disponible';
    const updateData: LaptopUpdate = { status };
    
    // Si se pone en mantenimiento, limpiar asignación
    if (inMaintenance) {
      // Marcar asignación activa como devuelta si existe
      try {
        await assignmentService.returnAssignment(normalizedId);
      } catch {
        // No hay problema si no hay asignación activa
        console.log('No active assignment to return for maintenance');
      }
      
      updateData.assigned_user = null;
      updateData.assigned_intern = null;
      updateData.biometric_serial = null;
      updateData.includes_modem = false;
      updateData.includes_modem_cable = false;
      updateData.assigned_at = null;
    }

    const { data, error } = await supabase
      .from('laptops')
      .update(updateData)
      .eq('id', normalizedId)
      .select();

    if (error) {
      console.error('Error updating maintenance status:', error);
      throw error;
    }

    if (!data || data.length === 0) {
      throw new Error(`Laptop with id ${normalizedId} not found`);
    }

    return mapLaptopFromDB(data[0]);
  }
};