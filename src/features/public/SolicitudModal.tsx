import { useEffect, useState } from 'react';
import { Send, CheckCircle2 } from 'lucide-react';
import { Modal, Btn, Field, inputCls, ErrorNote, errorText } from '../../lib/ui';
import type { Laptop, Lawyer } from '../../types';
import { lawyerService } from '../../services/lawyerService';
import { requestService } from '../../services/requestService';

/** Solicitud de una laptop de calle desde la vista pública (sin sesión). Sistemas la aprueba. */
export function SolicitudModal({ disponibles, initialLaptop, onClose }: { disponibles: Laptop[]; initialLaptop?: string; onClose: () => void }) {
  const [lawyers, setLawyers] = useState<Lawyer[]>([]);
  const [applicant, setApplicant] = useState('');
  const [lawyer, setLawyer] = useState('');
  const [laptop, setLaptop] = useState(initialLaptop ?? disponibles[0]?.id ?? '');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => { lawyerService.getPublicLawyerNames().then(setLawyers).catch(e => setError(errorText(e))); }, []);

  const submit = async () => {
    if (!applicant.trim() || !lawyer || !laptop || !reason.trim()) { setError('Llena todos los campos'); return; }
    setBusy(true); setError(null);
    try {
      await requestService.createRequest({ applicantName: applicant.trim(), lawyerName: lawyer, requestedLaptopId: laptop, reason: reason.trim() });
      setSent(true);
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };

  if (sent) {
    return (
      <Modal title="Solicitud enviada" icon={<CheckCircle2 className="h-4 w-4" />} onClose={onClose} footer={<Btn onClick={onClose}>Listo</Btn>}>
        <p className="text-sm text-gray-700">Tu solicitud quedó registrada. <b>Pasa al área de Sistemas</b> para que la revisen y te entreguen el equipo.</p>
      </Modal>
    );
  }

  return (
    <Modal title="Solicitar laptop" icon={<Send className="h-4 w-4" />} onClose={onClose}
      footer={<><Btn tone="ghost" onClick={onClose}>Cancelar</Btn><Btn busy={busy} disabled={!disponibles.length} onClick={submit}>Enviar solicitud</Btn></>}>
      {!disponibles.length
        ? <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Ahora no hay laptops de firmas a calle disponibles.</p>
        : <>
          <Field label="Tu nombre"><input className={inputCls} value={applicant} onChange={e => setApplicant(e.target.value)} placeholder="Ej: Juan Pérez" /></Field>
          <Field label="Abogado">
            <select className={inputCls} value={lawyer} onChange={e => setLawyer(e.target.value)}>
              <option value="">Selecciona abogado…</option>
              {lawyers.map(l => <option key={l.id} value={l.name}>{l.name}</option>)}
            </select>
          </Field>
          <Field label="Laptop">
            <select className={inputCls} value={laptop} onChange={e => setLaptop(e.target.value)}>
              {disponibles.map(l => <option key={l.id} value={l.id}>{l.name ? `${l.name} · ` : ''}{l.brand} {l.model}</option>)}
            </select>
          </Field>
          <Field label="Motivo"><textarea rows={3} className={inputCls} value={reason} onChange={e => setReason(e.target.value)} placeholder="Ej: Expediente 256,358" /></Field>
        </>}
      <ErrorNote error={error} />
    </Modal>
  );
}
