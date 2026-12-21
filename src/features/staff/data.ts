import { useCallback, useEffect, useState } from 'react';
import { loadSalas, loadPeople, type SalasData, type People } from '../../services/salasService';
import type { LaptopRow, RoomRow, BiometricDeviceRow, RoomLoanRow, LabVisitRow, IncidentRow } from '../../lib/supabase';
import { errorText } from '../../lib/ui';

export interface RoomView {
  room: RoomRow;
  laptop?: LaptopRow;
  reader?: BiometricDeviceRow;
  loan?: RoomLoanRow;
  lab?: LabVisitRow;
  incidents: IncidentRow[];
}

export interface StaffData extends SalasData, People {
  roomViews: RoomView[];
  readerOf: (laptopId: string) => BiometricDeviceRow | undefined;
  roomOf: (laptopId: string) => RoomRow | undefined;
  laptopLabel: (laptopId: string | null | undefined) => string;
}

export function buildStaffData(s: SalasData, p: People): StaffData {
  const readerOf = (id: string) => s.readers.find(r => r.laptop_id === id && r.status !== 'baja');
  const roomOf = (id: string) => s.rooms.find(r => r.laptop_id === id);
  const roomViews = s.rooms.map(room => {
    const laptop = room.laptop_id ? s.laptops.find(l => l.id === room.laptop_id) : undefined;
    return {
      room,
      laptop,
      reader: laptop ? readerOf(laptop.id) : undefined,
      loan: laptop ? s.openLoans.find(l => l.laptop_id === laptop.id) : undefined,
      lab: laptop ? s.openLab.find(v => v.laptop_id === laptop.id) : undefined,
      incidents: laptop ? s.openIncidents.filter(i => i.laptop_id === laptop.id) : [],
    };
  });
  const laptopLabel = (id: string | null | undefined) => {
    if (!id) return '—';
    const r = roomOf(id);
    return r ? `${id} · ${r.name}` : id;
  };
  return { ...s, ...p, roomViews, readerOf, roomOf, laptopLabel };
}

/** Carga salas, laptops, lectores, préstamos, fallas y personas; `reload` vuelve a pedir todo. */
export function useStaffData() {
  const [data, setData] = useState<StaffData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      const [s, p] = await Promise.all([loadSalas(), loadPeople()]);
      setData(buildStaffData(s, p));
      setError(null);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);
  // Recepción y Sistemas trabajan al mismo tiempo: refrescar cada minuto y al volver a la pestaña.
  useEffect(() => {
    const t = setInterval(reload, 60_000);
    const onFocus = () => { if (document.visibilityState === 'visible') reload(); };
    document.addEventListener('visibilitychange', onFocus);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onFocus); };
  }, [reload]);

  return { data, error, loading, reload };
}
