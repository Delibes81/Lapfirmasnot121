import { supabase, RoomRow } from '../lib/supabase';
import { Room } from '../types';

const mapRoom = (r: RoomRow): Room => ({
  id: r.id,
  name: r.name,
  notes: r.notes,
  active: r.active,
  createdAt: r.created_at,
  updatedAt: r.updated_at
});

export const roomService = {
  async getAll(): Promise<Room[]> {
    const { data, error } = await supabase.from('rooms').select('*').order('name');
    if (error) throw error;
    return (data ?? []).map(mapRoom);
  },

  async create(room: { name: string; notes?: string }): Promise<Room> {
    const { data, error } = await supabase
      .from('rooms')
      .insert({ name: room.name.trim(), notes: room.notes?.trim() || null })
      .select()
      .single();
    if (error) throw error;
    return mapRoom(data);
  },

  async update(id: string, updates: { name?: string; notes?: string | null; active?: boolean }): Promise<Room> {
    const { data, error } = await supabase.from('rooms').update(updates).eq('id', id).select().single();
    if (error) throw error;
    return mapRoom(data);
  },

  async remove(id: string): Promise<void> {
    const { error } = await supabase.from('rooms').delete().eq('id', id);
    if (error) throw error;
  }
};
