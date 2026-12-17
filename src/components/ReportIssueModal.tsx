// Formulario "Reportar falla". Lo usan la vista pública, recepción y sistemas.
// Al guardar, la base de datos completa la sala y quién tuvo la laptop al último.
import { useState } from 'react';
import { AlertTriangle, CheckCircle } from 'lucide-react';
import { IncidentCategory, Laptop, Severity } from '../types';
import { incidentService } from '../services/incidentService';
import { incidentCategoryLabel, severityLabel } from '../lib/labels';
import { Field, Modal, inputClass, primaryBtn, secondaryBtn } from './ui/kit';
import { errorText } from '../lib/errors';

interface Props {
  laptops: Laptop[];
  roomNames?: Record<string, string>;
  defaultLaptopId?: string;
  defaultReporter?: string;
  onClose: () => void;
  onDone?: () => void;
}

export default function ReportIssueModal({ laptops, roomNames = {}, defaultLaptopId, defaultReporter = '', onClose, onDone }: Props) {
  const [laptopId, setLaptopId] = useState(defaultLaptopId ?? '');
  const [equipment, setEquipment] = useState<'laptop' | 'biometrico'>('laptop');
  const [category, setCategory] = useState<IncidentCategory>('bateria');
  const [severity, setSeverity] = useState<Severity>('media');
  const [description, setDescription] = useState('');
  const [reportedBy, setReportedBy] = useState(defaultReporter);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const laptopCategories: IncidentCategory[] = ['bateria', 'usb', 'pantalla', 'teclado', 'encendido', 'software', 'red', 'otro'];
  const canSave = laptopId && description.trim().length >= 5 && reportedBy.trim();

  const submit = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      await incidentService.report({
        equipmentType: equipment,
        laptopId,
        category: equipment === 'biometrico' ? 'lector' : category,
        severity,
        description,
        reportedBy
      });
      setDone(true);
      onDone?.();
    } catch (e) {
      alert('No se pudo enviar el reporte: ' + errorText(e));
    } finally {
      setSaving(false);
    }
  };

  const label = (l: Laptop) =>
    `${l.name || l.id} · ${l.locationType === 'sala' ? roomNames[l.roomId ?? ''] ?? 'Sala' : 'Firmas a calle'}`;

  return (
    <Modal title="Reportar falla" icon={<AlertTriangle className="h-5 w-5" />} onClose={onClose}>
      {done ? (
        <div className="text-center py-6">
          <CheckCircle className="h-12 w-12 text-emerald-500 mx-auto mb-3" />
          <p className="font-semibold text-gray-900">Reporte enviado a sistemas</p>
          <p className="text-sm text-gray-600 mt-1">Quedó en la bitácora de fallas de esa laptop.</p>
          <button className={`${primaryBtn} mt-5`} onClick={onClose}>Cerrar</button>
        </div>
      ) : (
        <div className="space-y-4">
          <Field label="Equipo">
            <select className={inputClass} value={laptopId} onChange={e => setLaptopId(e.target.value)}>
              <option value="">Elige la laptop</option>
              {laptops.map(l => (
                <option key={l.id} value={l.id}>{label(l)}</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-2">
            {(['laptop', 'biometrico'] as const).map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setEquipment(t)}
                className={`px-3 py-2 rounded-xl text-sm font-medium border ${equipment === t ? 'bg-notaria-600 text-white border-notaria-600' : 'bg-white border-gray-300 text-gray-700'}`}
              >
                {t === 'laptop' ? 'Falla de la laptop' : 'Falla del lector de huella'}
              </button>
            ))}
          </div>
          {equipment === 'laptop' && (
            <Field label="¿Qué falla?">
              <select className={inputClass} value={category} onChange={e => setCategory(e.target.value as IncidentCategory)}>
                {laptopCategories.map(c => (
                  <option key={c} value={c}>{incidentCategoryLabel[c]}</option>
                ))}
              </select>
            </Field>
          )}
          <Field label="¿Qué tan grave?">
            <div className="grid grid-cols-3 gap-2">
              {(['baja', 'media', 'alta'] as Severity[]).map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSeverity(s)}
                  className={`px-3 py-2 rounded-xl text-sm border ${severity === s ? 'bg-gray-900 text-white border-gray-900' : 'bg-white border-gray-300 text-gray-700'}`}
                >
                  {severityLabel[s]}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Describe lo que pasó">
            <textarea className={inputClass} rows={3} value={description} onChange={e => setDescription(e.target.value)} placeholder="Ej. el lector no reconoce la huella desde la mañana" />
          </Field>
          <Field label="Tu nombre">
            <input className={inputClass} value={reportedBy} onChange={e => setReportedBy(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2 pt-1">
            <button className={secondaryBtn} onClick={onClose}>Cancelar</button>
            <button className={primaryBtn} onClick={submit} disabled={!canSave || saving}>Enviar reporte</button>
          </div>
        </div>
      )}
    </Modal>
  );
}
