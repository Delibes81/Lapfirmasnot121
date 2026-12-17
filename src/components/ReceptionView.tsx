// Vista de Recepción: laptops de sala agrupadas por sala, con Entregar y Recibir.
// Cada entrega queda registrada (laptop, pasante, abogado, tipo de firma, hora,
// quién entregó y quién recibió). También ven, sin poder cambiar, las listas
// de pasantes y abogados.
import { useEffect, useMemo, useState } from 'react';
import { DoorOpen, Fingerprint, HandHelping, Undo2, AlertTriangle, Users, User, ClipboardList, Wrench, Clock } from 'lucide-react';
import { Assignment, BorrowerRole, Laptop, Lawyer, Pasante, Room, SigningType } from '../types';
import { roomService } from '../services/roomService';
import { assignmentService } from '../services/assignmentService';
import { pasanteService } from '../services/pasanteService';
import { lawyerService } from '../services/lawyerService';
import { receptionService } from '../services/receptionService';
import { borrowerRoleLabel, formatDateTime, signingTypeLabel } from '../lib/labels';
import ReportIssueModal from './ReportIssueModal';
import { Badge, EmptyState, Field, Loading, Modal, Panel, Stat, inputClass, primaryBtn, secondaryBtn } from './ui/kit';
import { errorText } from '../lib/errors';

type Tab = 'salas' | 'hoy' | 'pasantes' | 'abogados';

interface Props {
  laptops: Laptop[];
  displayName: string;
  onDataChange: () => void;
}

export default function ReceptionView({ laptops, displayName, onDataChange }: Props) {
  const [tab, setTab] = useState<Tab>('salas');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [pasantes, setPasantes] = useState<Pasante[]>([]);
  const [lawyers, setLawyers] = useState<Lawyer[]>([]);
  const [loading, setLoading] = useState(true);
  const [handingOut, setHandingOut] = useState<Laptop | null>(null);
  const [reportingFor, setReportingFor] = useState<Laptop | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    try {
      const [r, a, p, l] = await Promise.all([
        roomService.getAll(),
        assignmentService.getAllAssignments(),
        pasanteService.getAllPasantes(),
        lawyerService.getAllLawyers()
      ]);
      setRooms(r.filter(x => x.active));
      setAssignments(a);
      setPasantes(p);
      setLawyers(l);
    } catch (e) {
      alert('No se pudo cargar la recepción: ' + errorText(e));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const roomLaptops = laptops.filter(l => l.locationType === 'sala');
  const roomNames = useMemo(() => Object.fromEntries(rooms.map(r => [r.id, r.name])), [rooms]);
  const openLoan = (laptopId: string) => assignments.find(a => a.laptopId === laptopId && !a.returnedAt);
  const today = new Date().toDateString();
  const todays = assignments.filter(a => new Date(a.assignedAt).toDateString() === today && (a.roomId || roomLaptops.some(l => l.id === a.laptopId)));

  if (loading) return <Loading text="Cargando recepción..." />;

  const receive = async (laptop: Laptop) => {
    setBusyId(laptop.id);
    try {
      await receptionService.receive(laptop.id);
      await load();
      onDataChange();
    } catch (e) {
      alert(errorText(e));
    } finally {
      setBusyId(null);
    }
  };

  const tabs: { id: Tab; label: string; icon: JSX.Element }[] = [
    { id: 'salas', label: 'Laptops por sala', icon: <DoorOpen className="h-4 w-4 mr-1.5" /> },
    { id: 'hoy', label: 'Movimientos de hoy', icon: <ClipboardList className="h-4 w-4 mr-1.5" /> },
    { id: 'pasantes', label: 'Pasantes', icon: <User className="h-4 w-4 mr-1.5" /> },
    { id: 'abogados', label: 'Abogados', icon: <Users className="h-4 w-4 mr-1.5" /> }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Panel className="p-6 mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Recepción</h2>
        <p className="text-gray-600 mt-1">Entrega y recepción de laptops de sala. Hola, {displayName}.</p>
        <div className="flex flex-wrap gap-1 mt-5 bg-gray-100 p-1 rounded-xl">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 min-w-[150px] flex items-center justify-center px-4 py-2 rounded-lg text-sm font-medium ${tab === t.id ? 'bg-white text-notaria-700 shadow-sm' : 'text-gray-600'}`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </Panel>

      {tab === 'salas' && (
        <>
          <div className="grid grid-cols-3 gap-3 mb-5">
            <Stat label="En su sala" value={roomLaptops.filter(l => l.status === 'disponible').length} tone="green" />
            <Stat label="Prestadas" value={roomLaptops.filter(l => l.status === 'en-uso').length} tone="amber" />
            <Stat label="En mantenimiento" value={roomLaptops.filter(l => l.status === 'mantenimiento').length} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {rooms.map(room => {
              const items = roomLaptops.filter(l => l.roomId === room.id);
              return (
                <Panel key={room.id} className="p-4 flex flex-col">
                  <p className="font-bold text-gray-900 flex items-center gap-2 mb-3">
                    <DoorOpen className="h-5 w-5 text-notaria-600" /> {room.name}
                  </p>
                  {items.length === 0 && <p className="text-sm text-gray-500">Sin laptop asignada</p>}
                  {items.map(l => {
                    const loan = openLoan(l.id);
                    return (
                      <div key={l.id} className="rounded-xl border border-gray-100 bg-white p-3 mb-2 last:mb-0">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-gray-900">{l.name || l.id}</span>
                          {l.status === 'disponible' && <Badge tone="green">En sala</Badge>}
                          {l.status === 'en-uso' && <Badge tone="amber">Prestada</Badge>}
                          {l.status === 'mantenimiento' && <Badge>Mantenimiento</Badge>}
                        </div>
                        {l.biometricSerial || l.defaultBiometric ? (
                          <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                            <Fingerprint className="h-3.5 w-3.5" /> Lector {l.biometricSerial || l.defaultBiometric}
                          </p>
                        ) : null}
                        {l.status === 'en-uso' && (
                          <div className="mt-2 text-sm text-gray-700 space-y-0.5">
                            <p>
                              <span className="text-gray-500">La tiene:</span> {l.assignedIntern ?? '—'}
                              {loan?.borrowerRole && <span className="text-gray-500"> ({borrowerRoleLabel[loan.borrowerRole].toLowerCase()})</span>}
                            </p>
                            {loan?.borrowerRole !== 'abogado' && (
                              <p><span className="text-gray-500">Abogado responsable:</span> {l.currentUser ?? '—'}</p>
                            )}
                            {loan?.signingType && <p><span className="text-gray-500">Para:</span> {signingTypeLabel[loan.signingType]}</p>}
                            <p className="text-xs text-gray-500 flex items-center gap-1"><Clock className="h-3 w-3" /> Desde {formatDateTime(l.assignedAt)}</p>
                          </div>
                        )}
                        <div className="flex gap-2 mt-3">
                          {l.status === 'disponible' && (
                            <button className={`${primaryBtn} flex-1`} onClick={() => setHandingOut(l)}>
                              <HandHelping className="h-4 w-4 mr-1" /> Entregar
                            </button>
                          )}
                          {l.status === 'en-uso' && (
                            <button className={`${primaryBtn} flex-1`} disabled={busyId === l.id} onClick={() => receive(l)}>
                              <Undo2 className="h-4 w-4 mr-1" /> Recibir
                            </button>
                          )}
                          {l.status === 'mantenimiento' && (
                            <p className="text-xs text-gray-500 flex items-center gap-1 flex-1"><Wrench className="h-3.5 w-3.5" /> No se puede entregar</p>
                          )}
                          <button className={secondaryBtn} title="Reportar falla" onClick={() => setReportingFor(l)}>
                            <AlertTriangle className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </Panel>
              );
            })}
          </div>
        </>
      )}

      {tab === 'hoy' && (
        todays.length === 0 ? (
          <EmptyState icon={<ClipboardList className="h-7 w-7" />} title="Hoy no se ha entregado ninguna laptop de sala" />
        ) : (
          <Panel className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-gray-500 border-b">
                  <th className="p-3">Sala</th>
                  <th className="p-3">Laptop</th>
                  <th className="p-3">Quién la tiene</th>
                  <th className="p-3">Abogado</th>
                  <th className="p-3">Para</th>
                  <th className="p-3">Entregó</th>
                  <th className="p-3">Regresó</th>
                </tr>
              </thead>
              <tbody>
                {todays.map(a => {
                  const l = laptops.find(x => x.id === a.laptopId);
                  return (
                    <tr key={a.id} className="border-b last:border-0">
                      <td className="p-3">{roomNames[a.roomId ?? l?.roomId ?? ''] ?? '—'}</td>
                      <td className="p-3 font-semibold">{l?.name || a.laptopId}</td>
                      <td className="p-3">
                        {a.assignedIntern ?? '—'}
                        {a.borrowerRole && <span className="block text-xs text-gray-500">{borrowerRoleLabel[a.borrowerRole]}</span>}
                      </td>
                      <td className="p-3">{a.userName}</td>
                      <td className="p-3">{a.signingType ? signingTypeLabel[a.signingType] : '—'}</td>
                      <td className="p-3 text-gray-600">{formatDateTime(a.assignedAt)}<br /><span className="text-xs">{a.handedOutBy ?? ''}</span></td>
                      <td className="p-3 text-gray-600">
                        {a.returnedAt ? <>{formatDateTime(a.returnedAt)}<br /><span className="text-xs">{a.receivedBy ?? ''}</span></> : <Badge tone="amber">Sigue prestada</Badge>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Panel>
        )
      )}

      {tab === 'pasantes' && <NameList title="Pasantes" items={pasantes.map(p => p.name)} />}
      {tab === 'abogados' && <NameList title="Abogados" items={lawyers.map(l => l.name)} />}

      {handingOut && (
        <HandOutModal
          laptop={handingOut}
          roomName={roomNames[handingOut.roomId ?? ''] ?? 'Sala'}
          pasantes={pasantes}
          lawyers={lawyers}
          onClose={() => setHandingOut(null)}
          onDone={async () => {
            setHandingOut(null);
            await load();
            onDataChange();
          }}
        />
      )}

      {reportingFor && (
        <ReportIssueModal
          laptops={roomLaptops}
          roomNames={roomNames}
          defaultLaptopId={reportingFor.id}
          defaultReporter={displayName}
          onClose={() => setReportingFor(null)}
        />
      )}
    </div>
  );
}

function NameList({ title, items }: { title: string; items: string[] }) {
  return (
    <Panel className="p-5">
      <p className="font-semibold text-gray-900 mb-3">{title} ({items.length})</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {[...items].sort((a, b) => a.localeCompare(b, 'es')).map(n => (
          <div key={n} className="rounded-xl bg-gray-50 px-3 py-2 text-sm text-gray-800">{n}</div>
        ))}
      </div>
      <p className="text-xs text-gray-500 mt-4">Solo lectura. Para agregar o corregir nombres, pide a sistemas.</p>
    </Panel>
  );
}

function HandOutModal({
  laptop,
  roomName,
  pasantes,
  lawyers,
  onClose,
  onDone
}: {
  laptop: Laptop;
  roomName: string;
  pasantes: Pasante[];
  lawyers: Lawyer[];
  onClose: () => void;
  onDone: () => void;
}) {
  const [role, setRole] = useState<BorrowerRole>('pasante');
  const [borrower, setBorrower] = useState('');
  const [lawyer, setLawyer] = useState('');
  const [type, setType] = useState<Exclude<SigningType, 'firma_calle'>>('biometricos');
  const [saving, setSaving] = useState(false);

  const pickRole = (r: BorrowerRole) => {
    setRole(r);
    setBorrower('');
  };

  const ready = borrower.trim() !== '' && (role === 'abogado' || lawyer !== '');

  const submit = async () => {
    setSaving(true);
    try {
      await receptionService.handOut(laptop.id, borrower.trim(), role, lawyer, type);
      onDone();
    } catch (e) {
      alert(errorText(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={`Entregar ${laptop.name || laptop.id} · ${roomName}`} icon={<HandHelping className="h-5 w-5" />} onClose={onClose}>
      <div className="space-y-4">
        <Field label="¿A quién le toca la sala?">
          <div className="grid grid-cols-3 gap-2">
            {(['pasante', 'asistente', 'abogado'] as const).map(r => (
              <button
                key={r}
                type="button"
                onClick={() => pickRole(r)}
                className={`px-3 py-2 rounded-xl text-sm font-medium border ${role === r ? 'bg-notaria-600 text-white border-notaria-600' : 'bg-white border-gray-300 text-gray-700'}`}
              >
                {borrowerRoleLabel[r]}
              </button>
            ))}
          </div>
        </Field>
        {role === 'pasante' && (
          <Field label="Pasante que se la lleva">
            <select className={inputClass} value={borrower} onChange={e => setBorrower(e.target.value)}>
              <option value="">Elige al pasante</option>
              {pasantes.map(p => (
                <option key={p.id} value={p.name}>{p.name}</option>
              ))}
            </select>
          </Field>
        )}
        {role === 'asistente' && (
          <Field label="Nombre del asistente">
            <input className={inputClass} value={borrower} onChange={e => setBorrower(e.target.value)} placeholder="Nombre y apellido" />
          </Field>
        )}
        {role === 'abogado' && (
          <Field label="Abogado que se la lleva">
            <select className={inputClass} value={borrower} onChange={e => setBorrower(e.target.value)}>
              <option value="">Elige al abogado</option>
              {lawyers.map(l => (
                <option key={l.id} value={l.name}>{l.name}</option>
              ))}
            </select>
          </Field>
        )}
        {role !== 'abogado' && (
          <Field label="Abogado responsable">
            <select className={inputClass} value={lawyer} onChange={e => setLawyer(e.target.value)}>
              <option value="">Elige al abogado</option>
              {lawyers.map(l => (
                <option key={l.id} value={l.name}>{l.name}</option>
              ))}
            </select>
          </Field>
        )}
        <Field label="¿Para qué la usa?">
          <div className="grid grid-cols-2 gap-2">
            {(['biometricos', 'fe_de_hechos'] as const).map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`px-3 py-2 rounded-xl text-sm font-medium border ${type === t ? 'bg-notaria-600 text-white border-notaria-600' : 'bg-white border-gray-300 text-gray-700'}`}
              >
                {signingTypeLabel[t]}
              </button>
            ))}
          </div>
        </Field>
        <p className="text-xs text-gray-500">Se guarda la hora de entrega y tu nombre. El lector ligado a la laptop se registra solo.</p>
        <div className="flex justify-end gap-2">
          <button className={secondaryBtn} onClick={onClose}>Cancelar</button>
          <button className={primaryBtn} disabled={!ready || saving} onClick={submit}>Entregar</button>
        </div>
      </div>
    </Modal>
  );
}
