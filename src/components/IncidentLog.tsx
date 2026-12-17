// Pestaña "Bitácora de fallas" del administrador.
// Laptop: abierta → (sistemas decide) Enviar a laboratorio → Regresó del laboratorio.
// Lector: abierta → Reportar al Colegio (folio) → Dar de baja y poner el lector nuevo.
import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ClipboardList, FlaskConical, Fingerprint, Laptop as LaptopIcon, Plus, CheckCircle, Undo2, Building2, Archive } from 'lucide-react';
import { BiometricDevice, Incident, Laptop } from '../types';
import { incidentService } from '../services/incidentService';
import { biometricService } from '../services/biometricService';
import { formatDateTime, incidentCategoryLabel, incidentStatusLabel, severityLabel } from '../lib/labels';
import ReportIssueModal from './ReportIssueModal';
import { Badge, EmptyState, Field, Loading, Modal, Panel, SectionHeader, Stat, inputClass, primaryBtn, secondaryBtn } from './ui/kit';
import { errorText } from '../lib/errors';

type Filter = 'pendientes' | 'laboratorio' | 'colegio' | 'todas';
type Action = { kind: 'lab' | 'return' | 'resolve' | 'colegio' | 'retire'; incident: Incident };

const statusTone = (s: Incident['status']) =>
  s === 'abierta' ? 'red' : s === 'en_laboratorio' ? 'amber' : s === 'reportada_colegio' ? 'purple' : s === 'resuelta' ? 'green' : 'gray';

interface Props {
  laptops: Laptop[];
  roomNames: Record<string, string>;
  displayName: string;
  onLaptopsChanged: () => void;
}

export default function IncidentLog({ laptops, roomNames, displayName, onLaptopsChanged }: Props) {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [readers, setReaders] = useState<BiometricDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('pendientes');
  const [laptopFilter, setLaptopFilter] = useState('');
  const [action, setAction] = useState<Action | null>(null);
  const [reporting, setReporting] = useState(false);

  const load = async () => {
    try {
      const [i, b] = await Promise.all([incidentService.getAll(), biometricService.getAllBiometricDevices()]);
      setIncidents(i);
      setReaders(b);
    } catch (e) {
      alert('No se pudo cargar la bitácora: ' + errorText(e));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const laptopName = (id: string | null) => {
    const l = laptops.find(x => x.id === id);
    return l ? l.name || l.id : id ?? '—';
  };
  const readerSerial = (id: string | null) => readers.find(r => r.id === id)?.serialNumber ?? null;

  const shown = useMemo(
    () =>
      incidents.filter(i => {
        if (laptopFilter && i.laptopId !== laptopFilter) return false;
        if (filter === 'pendientes') return i.status === 'abierta';
        if (filter === 'laboratorio') return i.status === 'en_laboratorio';
        if (filter === 'colegio') return i.status === 'reportada_colegio';
        return true;
      }),
    [incidents, filter, laptopFilter]
  );

  if (loading) return <Loading text="Cargando bitácora..." />;

  const count = (s: Incident['status']) => incidents.filter(i => i.status === s).length;
  const tabs: { id: Filter; label: string; n?: number }[] = [
    { id: 'pendientes', label: 'Abiertas', n: count('abierta') },
    { id: 'laboratorio', label: 'En laboratorio', n: count('en_laboratorio') },
    { id: 'colegio', label: 'Reportadas al Colegio', n: count('reportada_colegio') },
    { id: 'todas', label: 'Todas' }
  ];

  return (
    <div>
      <SectionHeader
        title="Bitácora de fallas"
        subtitle="Cada falla queda ligada a su laptop o lector. Ustedes deciden cuándo va al laboratorio."
        action={
          <button className={primaryBtn} onClick={() => setReporting(true)}>
            <Plus className="h-4 w-4 mr-1" /> Registrar falla
          </button>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <Stat label="Abiertas" value={count('abierta')} tone="red" />
        <Stat label="En laboratorio" value={count('en_laboratorio')} tone="amber" />
        <Stat label="Lectores reportados al Colegio" value={count('reportada_colegio')} />
        <Stat label="Resueltas" value={count('resuelta') + count('baja')} tone="green" />
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="flex flex-wrap gap-1 bg-gray-100 p-1 rounded-xl">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setFilter(t.id)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium ${filter === t.id ? 'bg-white text-notaria-700 shadow-sm' : 'text-gray-600'}`}
            >
              {t.label}
              {t.n !== undefined && <span className="ml-1 text-xs text-gray-500">({t.n})</span>}
            </button>
          ))}
        </div>
        <select className={`${inputClass} max-w-xs`} value={laptopFilter} onChange={e => setLaptopFilter(e.target.value)}>
          <option value="">Todas las laptops</option>
          {laptops.map(l => (
            <option key={l.id} value={l.id}>{l.name || l.id}</option>
          ))}
        </select>
      </div>

      {shown.length === 0 ? (
        <EmptyState icon={<ClipboardList className="h-7 w-7" />} title="No hay fallas en esta lista" />
      ) : (
        <div className="space-y-3">
          {shown.map(i => (
            <Panel key={i.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {i.equipmentType === 'laptop' ? <LaptopIcon className="h-4 w-4 text-gray-500" /> : <Fingerprint className="h-4 w-4 text-purple-600" />}
                    <span className="font-semibold text-gray-900">{laptopName(i.laptopId)}</span>
                    {i.equipmentType === 'biometrico' && readerSerial(i.biometricDeviceId) && (
                      <span className="font-mono text-xs text-purple-700">Lector {readerSerial(i.biometricDeviceId)}</span>
                    )}
                    {i.roomId && <Badge tone="teal">{roomNames[i.roomId] ?? 'Sala'}</Badge>}
                    <Badge tone={statusTone(i.status)}>{incidentStatusLabel[i.status]}</Badge>
                    <Badge tone={i.severity === 'alta' ? 'red' : i.severity === 'media' ? 'amber' : 'gray'}>Gravedad {severityLabel[i.severity].toLowerCase()}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-gray-800">
                    <span className="font-medium">{incidentCategoryLabel[i.category]}:</span> {i.description}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Reportó {i.reportedBy} · {formatDateTime(i.createdAt)}
                    {i.lastUser && <> · La usó al último: {i.lastUser}</>}
                  </p>
                  {i.labSentAt && (
                    <p className="mt-1 text-xs text-amber-700">
                      Al laboratorio: {formatDateTime(i.labSentAt)}
                      {i.labNotes && <> · {i.labNotes}</>}
                      {i.labReturnedAt && <> · Regresó: {formatDateTime(i.labReturnedAt)}</>}
                    </p>
                  )}
                  {i.resolution && <p className="mt-1 text-xs text-emerald-700">Cierre: {i.resolution}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {i.equipmentType === 'laptop' && i.status === 'abierta' && (
                    <button className={primaryBtn} onClick={() => setAction({ kind: 'lab', incident: i })}>
                      <FlaskConical className="h-4 w-4 mr-1" /> Enviar a laboratorio
                    </button>
                  )}
                  {i.status === 'en_laboratorio' && (
                    <button className={primaryBtn} onClick={() => setAction({ kind: 'return', incident: i })}>
                      <Undo2 className="h-4 w-4 mr-1" /> Regresó del laboratorio
                    </button>
                  )}
                  {i.equipmentType === 'biometrico' && i.status === 'abierta' && (
                    <button className={primaryBtn} onClick={() => setAction({ kind: 'colegio', incident: i })}>
                      <Building2 className="h-4 w-4 mr-1" /> Reportar al Colegio
                    </button>
                  )}
                  {i.equipmentType === 'biometrico' && i.status === 'reportada_colegio' && (
                    <button className={primaryBtn} onClick={() => setAction({ kind: 'retire', incident: i })}>
                      <Archive className="h-4 w-4 mr-1" /> Dar de baja y reemplazar
                    </button>
                  )}
                  {i.status === 'abierta' && (
                    <button className={secondaryBtn} onClick={() => setAction({ kind: 'resolve', incident: i })}>
                      <CheckCircle className="h-4 w-4 mr-1" /> Resolver
                    </button>
                  )}
                </div>
              </div>
            </Panel>
          ))}
        </div>
      )}

      {action && (
        <ActionModal
          action={action}
          readers={readers}
          laptopName={laptopName}
          onClose={() => setAction(null)}
          onDone={() => {
            setAction(null);
            load();
            onLaptopsChanged();
          }}
        />
      )}

      {reporting && (
        <ReportIssueModal
          laptops={laptops}
          roomNames={roomNames}
          defaultReporter={displayName}
          onClose={() => {
            setReporting(false);
            load();
          }}
        />
      )}
    </div>
  );
}

function ActionModal({
  action,
  readers,
  laptopName,
  onClose,
  onDone
}: {
  action: Action;
  readers: BiometricDevice[];
  laptopName: (id: string | null) => string;
  onClose: () => void;
  onDone: () => void;
}) {
  const [text, setText] = useState('');
  const [replacement, setReplacement] = useState('');
  const [saving, setSaving] = useState(false);
  const { kind, incident } = action;
  const spare = readers.filter(r => !r.laptopId && r.status === 'activo' && r.id !== incident.biometricDeviceId);

  const titles: Record<Action['kind'], string> = {
    lab: 'Enviar a laboratorio',
    return: 'Regresó del laboratorio',
    resolve: 'Resolver falla',
    colegio: 'Reportar lector al Colegio de Notarios',
    retire: 'Dar de baja el lector'
  };

  const run = async () => {
    setSaving(true);
    try {
      if (kind === 'lab') await incidentService.sendToLab(incident, text);
      if (kind === 'return') await incidentService.returnFromLab(incident, text);
      if (kind === 'resolve') await incidentService.resolve(incident, text);
      if (kind === 'colegio') await incidentService.reportReaderToColegio(incident, text);
      if (kind === 'retire') await incidentService.retireReader(incident, replacement || null);
      onDone();
    } catch (e) {
      alert(errorText(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={titles[kind]} icon={<AlertTriangle className="h-5 w-5" />} onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm text-gray-700">
          <span className="font-semibold">{laptopName(incident.laptopId)}</span> · {incident.description}
        </p>
        {kind === 'lab' && (
          <>
            <p className="text-sm text-amber-800 bg-amber-50 rounded-xl p-3">
              La laptop pasa a Mantenimiento y no se podrá entregar hasta que marquen que regresó.
            </p>
            <Field label="Notas para el laboratorio (opcional)">
              <textarea className={inputClass} rows={2} value={text} onChange={e => setText(e.target.value)} placeholder="Ej. batería no carga, revisar puerto USB izquierdo" />
            </Field>
          </>
        )}
        {(kind === 'return' || kind === 'resolve') && (
          <Field label="¿Qué se hizo?">
            <textarea className={inputClass} rows={2} value={text} onChange={e => setText(e.target.value)} placeholder="Ej. cambio de batería" />
          </Field>
        )}
        {kind === 'colegio' && (
          <Field label="Folio o número de reporte del Colegio (opcional)">
            <input className={inputClass} value={text} onChange={e => setText(e.target.value)} />
          </Field>
        )}
        {kind === 'retire' && (
          <Field label="Lector nuevo que lo reemplaza" hint="El lector nuevo queda ligado a la misma laptop.">
            <select className={inputClass} value={replacement} onChange={e => setReplacement(e.target.value)}>
              <option value="">Todavía no hay reemplazo</option>
              {spare.map(r => (
                <option key={r.id} value={r.id}>{r.serialNumber}{r.model ? ` · ${r.model}` : ''}</option>
              ))}
            </select>
          </Field>
        )}
        <div className="flex justify-end gap-2">
          <button className={secondaryBtn} onClick={onClose}>Cancelar</button>
          <button className={primaryBtn} onClick={run} disabled={saving}>Confirmar</button>
        </div>
      </div>
    </Modal>
  );
}
