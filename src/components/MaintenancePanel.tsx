// Pestaña "Mantenimiento" del administrador: la revisión de los viernes.
// Por cada laptop se anota batería y puerto USB. Si algo falla se abre una falla
// en la bitácora, pero la laptop NO se manda sola al laboratorio: eso lo deciden ustedes.
import { useEffect, useState } from 'react';
import { Battery, Usb, Wrench, CheckCircle, AlertTriangle } from 'lucide-react';
import { Laptop, MaintenanceCheck } from '../types';
import { maintenanceService } from '../services/maintenanceService';
import { formatDate, fridayOfWeek, mondayOfWeek } from '../lib/labels';
import { Badge, Loading, Panel, SectionHeader, Stat, inputClass, primaryBtn } from './ui/kit';
import { errorText } from '../lib/errors';

interface Props {
  laptops: Laptop[];
  roomNames: Record<string, string>;
  displayName: string;
  onGoToLog: () => void;
}

type Draft = { battery: MaintenanceCheck['batteryStatus']; usb: MaintenanceCheck['usbStatus']; notes: string };

export default function MaintenancePanel({ laptops, roomNames, displayName, onGoToLog }: Props) {
  const friday = fridayOfWeek();
  const monday = mondayOfWeek();
  const [checks, setChecks] = useState<MaintenanceCheck[]>([]);
  const [previous, setPrevious] = useState<MaintenanceCheck[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = async () => {
    try {
      const prevMonday = new Date(`${monday}T12:00:00`);
      prevMonday.setDate(prevMonday.getDate() - 7);
      const all = await maintenanceService.getSince(prevMonday.toISOString().slice(0, 10));
      setChecks(all.filter(c => c.checkDate >= monday));
      setPrevious(all.filter(c => c.checkDate < monday));
    } catch (e) {
      alert('No se pudo cargar el mantenimiento: ' + errorText(e));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <Loading text="Cargando mantenimiento..." />;

  const draftFor = (id: string): Draft => drafts[id] ?? { battery: 'ok', usb: 'ok', notes: '' };
  const setDraft = (id: string, d: Partial<Draft>) => setDrafts(prev => ({ ...prev, [id]: { ...draftFor(id), ...d } }));

  const save = async (laptop: Laptop) => {
    const d = draftFor(laptop.id);
    setSavingId(laptop.id);
    try {
      const saved = await maintenanceService.save({
        laptopId: laptop.id,
        checkDate: friday,
        batteryStatus: d.battery,
        usbStatus: d.usb,
        notes: d.notes,
        checkedBy: displayName
      });
      setChecks(prev => [...prev.filter(c => c.laptopId !== laptop.id), saved]);
    } catch (e) {
      alert(errorText(e));
    } finally {
      setSavingId(null);
    }
  };

  const ordered = [...laptops].sort((a, b) => {
    const ra = a.locationType === 'sala' ? roomNames[a.roomId ?? ''] ?? 'zz' : 'zzz';
    const rb = b.locationType === 'sala' ? roomNames[b.roomId ?? ''] ?? 'zz' : 'zzz';
    return ra.localeCompare(rb, 'es', { numeric: true }) || (a.name ?? a.id).localeCompare(b.name ?? b.id, 'es', { numeric: true });
  });
  const done = laptops.filter(l => checks.some(c => c.laptopId === l.id)).length;
  const withProblems = checks.filter(c => c.batteryStatus === 'falla' || c.usbStatus === 'falla').length;

  return (
    <div>
      <SectionHeader title="Mantenimiento semanal" subtitle={`Revisión del viernes ${formatDate(friday)}: batería y puerto USB de cada laptop.`} />

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-5">
        <Stat label="Revisadas esta semana" value={`${done} de ${laptops.length}`} tone={done === laptops.length ? 'green' : 'gray'} />
        <Stat label="Pendientes" value={laptops.length - done} tone={laptops.length - done > 0 ? 'amber' : 'green'} />
        <Stat label="Con falla" value={withProblems} tone={withProblems ? 'red' : 'gray'} />
      </div>

      {withProblems > 0 && (
        <Panel className="p-4 mb-4 bg-red-50/70 border-red-200">
          <p className="text-sm text-red-800 flex flex-wrap items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Las fallas de esta revisión ya están en la bitácora. Desde ahí deciden si la laptop va al laboratorio.
            <button className="underline font-semibold" onClick={onGoToLog}>Ir a la bitácora</button>
          </p>
        </Panel>
      )}

      <Panel className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-gray-500 border-b">
              <th className="p-3">Laptop</th>
              <th className="p-3">Ubicación</th>
              <th className="p-3"><Battery className="h-4 w-4 inline mr-1" />Batería</th>
              <th className="p-3"><Usb className="h-4 w-4 inline mr-1" />Puerto USB</th>
              <th className="p-3">Notas</th>
              <th className="p-3">Semana pasada</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {ordered.map(l => {
              const check = checks.find(c => c.laptopId === l.id);
              const prev = previous.filter(c => c.laptopId === l.id).sort((a, b) => b.checkDate.localeCompare(a.checkDate))[0];
              const d = draftFor(l.id);
              return (
                <tr key={l.id} className="border-b last:border-0 align-middle">
                  <td className="p-3 font-semibold text-gray-900">{l.name || l.id}</td>
                  <td className="p-3">
                    {l.locationType === 'sala' ? <Badge tone="teal">{roomNames[l.roomId ?? ''] ?? 'Sala'}</Badge> : <Badge tone="blue">Firmas a calle</Badge>}
                  </td>
                  {check ? (
                    <>
                      <td className="p-3"><Result value={check.batteryStatus} /></td>
                      <td className="p-3"><Result value={check.usbStatus} /></td>
                      <td className="p-3 text-gray-600">{check.notes ?? '—'}</td>
                    </>
                  ) : (
                    <>
                      <td className="p-3">
                        <select className={inputClass} value={d.battery} onChange={e => setDraft(l.id, { battery: e.target.value as Draft['battery'] })}>
                          <option value="ok">Bien</option>
                          <option value="degradada">Degradada</option>
                          <option value="falla">Falla</option>
                        </select>
                      </td>
                      <td className="p-3">
                        <select className={inputClass} value={d.usb} onChange={e => setDraft(l.id, { usb: e.target.value as Draft['usb'] })}>
                          <option value="ok">Bien</option>
                          <option value="falla">Falla</option>
                        </select>
                      </td>
                      <td className="p-3">
                        <input className={inputClass} value={d.notes} onChange={e => setDraft(l.id, { notes: e.target.value })} placeholder="Opcional" />
                      </td>
                    </>
                  )}
                  <td className="p-3 text-xs text-gray-500">
                    {prev ? (
                      <span>
                        {formatDate(prev.checkDate)} · batería {label(prev.batteryStatus)}, USB {label(prev.usbStatus)}
                      </span>
                    ) : (
                      'Sin registro'
                    )}
                  </td>
                  <td className="p-3 text-right">
                    {check ? (
                      <span className="inline-flex items-center text-emerald-700 text-xs font-semibold">
                        <CheckCircle className="h-4 w-4 mr-1" /> Revisada
                      </span>
                    ) : (
                      <button className={primaryBtn} disabled={savingId === l.id} onClick={() => save(l)}>
                        <Wrench className="h-4 w-4 mr-1" /> Guardar
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}

const label = (v: string) => (v === 'ok' ? 'bien' : v === 'degradada' ? 'degradada' : 'falla');

function Result({ value }: { value: string }) {
  return <Badge tone={value === 'ok' ? 'green' : value === 'degradada' ? 'amber' : 'red'}>{label(value).replace(/^./, c => c.toUpperCase())}</Badge>;
}
