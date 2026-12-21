import { DoorOpen, FlaskConical, Laptop as LaptopIcon, Wrench, CircleSlash, User } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Tables } from '../lib/database.types';
import { borrowerMeta, duration, fmtTime, type BorrowerKind } from '../lib/ui';

export type PublicRoom = Tables<'public_rooms'>;

const estadoMeta: Record<string, { label: string; card: string; pill: string; icon: ReactNode }> = {
  en_uso:            { label: 'En uso',            card: 'border-orange-200 bg-orange-50/70',  pill: 'bg-orange-100 text-orange-800',   icon: <User className="h-3.5 w-3.5" /> },
  disponible:        { label: 'Disponible',        card: 'border-emerald-200 bg-white',        pill: 'bg-emerald-100 text-emerald-800', icon: <LaptopIcon className="h-3.5 w-3.5" /> },
  laboratorio:       { label: 'En laboratorio',    card: 'border-violet-200 bg-violet-50/60',  pill: 'bg-violet-100 text-violet-800',   icon: <FlaskConical className="h-3.5 w-3.5" /> },
  fuera_de_servicio: { label: 'Fuera de servicio', card: 'border-red-200 bg-red-50/60',        pill: 'bg-red-100 text-red-800',         icon: <Wrench className="h-3.5 w-3.5" /> },
  sin_laptop:        { label: 'Sin laptop',        card: 'border-dashed border-gray-300 bg-gray-50/60', pill: 'bg-gray-100 text-gray-600', icon: <CircleSlash className="h-3.5 w-3.5" /> },
};

const signatureLabel: Record<string, string> = { fe_hechos: 'Fe de hechos', biometrico_ine: 'Biométricos con INE' };

/** Estado actual de las salas para la vista pública (sin sesión). */
export default function PublicRooms({ rooms, updatedAt }: { rooms: PublicRoom[]; updatedAt: Date | null }) {
  if (!rooms.length) return null;
  const enUso = rooms.filter(r => r.estado === 'en_uso').length;
  const libres = rooms.filter(r => r.estado === 'disponible').length;

  return (
    <section aria-labelledby="salas-titulo" className="mx-auto max-w-[1400px] px-4 pt-4 sm:px-6 lg:px-8">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div className="flex items-center gap-2">
          <DoorOpen className="h-5 w-5 text-notaria-600" />
          <h2 id="salas-titulo" className="text-lg font-bold text-gray-900">Salas</h2>
          <span className="text-sm text-gray-500">{enUso} en uso · {libres} disponibles</span>
        </div>
        {updatedAt && <span className="text-xs text-gray-400">Actualizado {fmtTime(updatedAt.toISOString())} · se actualiza solo cada minuto</span>}
      </div>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {rooms.map(r => {
          const m = estadoMeta[r.estado ?? 'sin_laptop'] ?? estadoMeta.sin_laptop;
          const kind = r.borrower_kind as BorrowerKind | null;
          return (
            <li key={r.number} className={`flex min-h-[96px] flex-col rounded-2xl border p-3 shadow-sm ${m.card}`}>
              <div className="flex items-start justify-between gap-1">
                <span className="whitespace-nowrap text-base font-bold text-gray-900">{r.name}</span>
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${m.pill}`}>{m.icon}{m.label}</span>
              </div>
              {r.laptop_id && <span className="mt-0.5 text-xs text-gray-500">{r.laptop_name && r.laptop_name !== r.name ? `${r.laptop_name} · ` : ''}{r.laptop_id}</span>}
              {r.estado === 'en_uso' && r.delivered_at && (
                <div className="mt-auto pt-2">
                  <p className="truncate text-sm font-semibold text-gray-900" title={r.borrower_name ?? ''}>{r.borrower_name}</p>
                  <p className="text-xs text-gray-600">
                    {kind && borrowerMeta[kind] ? `${borrowerMeta[kind].label} · ` : ''}{signatureLabel[r.signature ?? ''] ?? ''}
                  </p>
                  <p className="text-xs text-gray-600">Desde {fmtTime(r.delivered_at)} · {duration(r.delivered_at)}</p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
