import { useCallback, useEffect, useMemo, useState } from 'react';
import { Car, Send, Search, Fingerprint, Router, Cable, List, RefreshCw } from 'lucide-react';
import { Card, Btn, Pill, Empty, Loading, inputCls, fmtDateTime, duration, errorText } from '../../lib/ui';
import PublicRooms, { type PublicRoom } from '../../components/PublicRooms';
import { SolicitudModal } from './SolicitudModal';
import type { Laptop } from '../../types';
import { laptopService } from '../../services/laptopService';

const statusMeta: Record<Laptop['status'], { label: string; cls: string }> = {
  disponible: { label: 'Disponible', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
  'en-uso': { label: 'En uso', cls: 'bg-orange-50 text-orange-700 ring-orange-600/20' },
  mantenimiento: { label: 'Fuera de servicio', cls: 'bg-red-50 text-red-700 ring-red-600/20' },
};

/** Vista pública (sin sesión y pestaña "Vista pública" de Sistemas): salas, firmas a calle e inventario. */
export function PublicScreen() {
  const [laptops, setLaptops] = useState<Laptop[] | null>(null);
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [request, setRequest] = useState<{ laptop?: string } | null>(null);
  const [showAll, setShowAll] = useState(false);

  const load = useCallback((quiet = false) => {
    if (!quiet) setError(null);
    Promise.all([laptopService.getPublicLaptops(), laptopService.getPublicRooms()])
      .then(([l, r]) => { setLaptops(l); setRooms(r); setUpdatedAt(new Date()); setError(null); })
      // En las recargas automáticas un fallo pasajero no tapa lo que ya se ve.
      .catch(e => { if (!quiet) setError(errorText(e)); });
  }, []);
  useEffect(() => {
    load();
    // El estado cambia durante el día: se refresca cada minuto y al volver a la pestaña.
    const t = setInterval(() => load(true), 60_000);
    const onVisible = () => { if (document.visibilityState === 'visible') load(true); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVisible); };
  }, [load]);

  const calle = useMemo(() => (laptops ?? []).filter(l => l.pool !== 'sala')
    .sort((a, b) => (a.name ?? a.id).localeCompare(b.name ?? b.id, 'es', { numeric: true })), [laptops]);
  const disponibles = calle.filter(l => l.status === 'disponible');
  const match = (l: Laptop) => {
    const t = q.trim().toLowerCase();
    return !t || [l.id, l.name, l.brand, l.model, l.serialNumber, l.currentUser, l.assignedIntern, l.roomName, l.biometricSerial, l.defaultBiometric].some(v => v?.toLowerCase().includes(t));
  };

  if (error) {
    return (
      <div className="mx-auto max-w-md p-6 text-center">
        <h2 className="mb-2 text-xl font-semibold text-gray-900">Error de conexión</h2>
        <p className="mb-4 text-gray-600">{error}</p>
        <Btn icon={<RefreshCw className="h-4 w-4" />} onClick={() => load()}>Reintentar</Btn>
      </div>
    );
  }
  if (!laptops) return <Loading text="Conectando con la base de datos…" />;

  const inventario = [...laptops].sort((a, b) => (a.pool === b.pool ? 0 : a.pool === 'sala' ? -1 : 1) || (a.roomName ?? a.name ?? a.id).localeCompare(b.roomName ?? b.name ?? b.id, 'es', { numeric: true })).filter(match);

  return (
    <div className="pb-10">
      <PublicRooms rooms={rooms} updatedAt={updatedAt} />

      <section aria-labelledby="calle-titulo" className="mx-auto mt-8 max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div className="flex items-center gap-2">
            <Car className="h-5 w-5 text-notaria-600" />
            <h2 id="calle-titulo" className="text-lg font-bold text-gray-900">Firmas a calle</h2>
            <span className="text-sm text-gray-500">{calle.filter(l => l.status === 'en-uso').length} en uso · {disponibles.length} disponibles</span>
          </div>
          <div className="flex w-full gap-2 sm:w-auto">
            <label className="relative block flex-1 sm:w-72">
              <span className="sr-only">Buscar equipo o persona</span>
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <input className={`${inputCls} pl-9`} value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar equipo, usuario…" />
            </label>
            <Btn icon={<Send className="h-4 w-4" />} onClick={() => setRequest({})}>Solicitar equipo</Btn>
          </div>
        </div>
        {calle.filter(match).length === 0 ? <Empty>Sin resultados.</Empty> : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {calle.filter(match).map(l => {
              const m = statusMeta[l.status];
              return (
                <li key={l.id}>
                  <Card className={`flex h-full flex-col p-4 ${l.status === 'en-uso' ? 'border-orange-200 bg-orange-50/50' : ''}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0"><p className="text-lg font-bold text-gray-900">{l.name ?? l.id}</p><p className="truncate text-xs text-gray-500">{l.brand} {l.model}</p></div>
                      <Pill cls={m.cls}>{m.label}</Pill>
                    </div>
                    <dl className="mt-3 space-y-1 text-xs">
                      <div className="flex justify-between gap-2"><dt className="text-gray-500">Serie</dt><dd className="font-mono font-semibold text-gray-800">{l.serialNumber}</dd></div>
                      <div className="flex justify-between gap-2"><dt className="flex items-center gap-1 text-gray-500"><Fingerprint className="h-3 w-3" />Lector</dt><dd className="font-mono font-semibold text-gray-800">{(l.status === 'en-uso' ? l.biometricSerial : l.defaultBiometric) || '—'}</dd></div>
                    </dl>
                    {l.status === 'en-uso' && (
                      <div className="mt-3 border-t border-orange-100 pt-3 text-sm">
                        <p className="font-semibold text-gray-900">{l.currentUser}</p>
                        {l.assignedIntern && <p className="text-xs text-gray-600">Pasante: {l.assignedIntern}</p>}
                        {l.assignedAt && <p className="text-xs text-gray-600">Desde {fmtDateTime(l.assignedAt)} · {duration(l.assignedAt)}</p>}
                        {(l.includesModem || l.includesModemCable) && <p className="mt-1.5 flex gap-1">
                          {l.includesModem && <Pill cls="bg-white text-orange-800 ring-orange-600/20"><Router className="h-3 w-3" />Módem</Pill>}
                          {l.includesModemCable && <Pill cls="bg-white text-orange-800 ring-orange-600/20"><Cable className="h-3 w-3" />Cable</Pill>}
                        </p>}
                      </div>
                    )}
                    {l.status === 'disponible' && <div className="mt-auto pt-3"><Btn tone="ghost" icon={<Send className="h-3.5 w-3.5" />} onClick={() => setRequest({ laptop: l.id })}>Solicitar este equipo</Btn></div>}
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="inventario-titulo" className="mx-auto mt-8 max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <button type="button" onClick={() => setShowAll(v => !v)} aria-expanded={showAll}
          className="flex items-center gap-2 text-sm font-semibold text-notaria-700 hover:text-notaria-900">
          <List className="h-4 w-4" /><span id="inventario-titulo">{showAll ? 'Ocultar inventario completo' : `Ver inventario completo (${laptops.length} laptops, con números de serie)`}</span>
        </button>
        {showAll && (
          <Card className="mt-3 overflow-x-auto p-2">
            <table className="w-full min-w-[720px] text-sm">
              <thead><tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="px-2 py-2 font-semibold">Equipo</th><th className="px-2 py-2 font-semibold">Dónde</th><th className="px-2 py-2 font-semibold">Marca y modelo</th>
                <th className="px-2 py-2 font-semibold">Serie</th><th className="px-2 py-2 font-semibold">Lector</th><th className="px-2 py-2 font-semibold">Estado</th><th className="px-2 py-2 font-semibold">Asignada a</th>
              </tr></thead>
              <tbody>
                {inventario.map(l => (
                  <tr key={l.id} className="border-b border-gray-50 last:border-0">
                    <td className="px-2 py-2"><b className="text-gray-900">{l.name ?? l.id}</b> <span className="font-mono text-[11px] text-gray-500">{l.id}</span></td>
                    <td className="px-2 py-2 text-gray-600">{l.pool === 'sala' ? (l.roomName ?? 'Sala') : 'Firmas a calle'}</td>
                    <td className="px-2 py-2 text-gray-600">{l.brand} {l.model}</td>
                    <td className="px-2 py-2 font-mono text-xs text-gray-800">{l.serialNumber}</td>
                    <td className="px-2 py-2 font-mono text-xs text-gray-600">{l.biometricSerial || l.defaultBiometric || '—'}</td>
                    <td className="px-2 py-2"><Pill cls={statusMeta[l.status].cls}>{statusMeta[l.status].label}</Pill></td>
                    <td className="px-2 py-2 text-gray-700">{l.currentUser ?? '—'}{l.assignedIntern ? <span className="text-xs text-gray-500"> · {l.assignedIntern}</span> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </section>

      {request && <SolicitudModal disponibles={disponibles} initialLaptop={request.laptop} onClose={() => setRequest(null)} />}
    </div>
  );
}
