// Textos en español para los valores guardados en la base de datos.
import { BiometricStatus, BorrowerRole, IncidentCategory, IncidentStatus, Severity, SigningType } from '../types';

export const signingTypeLabel: Record<SigningType, string> = {
  fe_de_hechos: 'Fe de hechos',
  biometricos: 'Biométricos / INE',
  firma_calle: 'Firma a calle',
  otro: 'Otro'
};

export const borrowerRoleLabel: Record<BorrowerRole, string> = {
  pasante: 'Pasante',
  asistente: 'Asistente',
  abogado: 'Abogado'
};

export const incidentStatusLabel: Record<IncidentStatus, string> = {
  abierta: 'Abierta',
  en_laboratorio: 'En laboratorio',
  reportada_colegio: 'Reportada al Colegio',
  resuelta: 'Resuelta',
  baja: 'Dado de baja'
};

export const incidentCategoryLabel: Record<IncidentCategory, string> = {
  bateria: 'Batería',
  usb: 'Puerto USB',
  pantalla: 'Pantalla',
  teclado: 'Teclado / touchpad',
  encendido: 'No enciende',
  software: 'Sistema / programas',
  red: 'Red / internet',
  lector: 'Lector de huella',
  otro: 'Otro'
};

export const severityLabel: Record<Severity, string> = {
  baja: 'Baja',
  media: 'Media',
  alta: 'Alta'
};

export const biometricStatusLabel: Record<BiometricStatus, string> = {
  activo: 'Activo',
  con_falla: 'Con falla',
  reportado_colegio: 'Reportado al Colegio',
  baja: 'Dado de baja'
};

export const formatDateTime = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

export const formatDate = (iso: string | null | undefined) =>
  iso ? new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString('es-MX', { dateStyle: 'medium' }) : '—';

// Viernes de la semana de la fecha dada (la revisión semanal se hace en viernes).
export const fridayOfWeek = (d = new Date()) => {
  const date = new Date(d);
  const day = date.getDay(); // 0 domingo ... 5 viernes
  const diff = (5 - day + 7) % 7 - (day === 6 ? 7 : 0) - (day === 0 ? 7 : 0);
  date.setDate(date.getDate() + diff);
  return date.toISOString().slice(0, 10);
};

// Lunes de la semana de la fecha dada, para saber si una laptop ya se revisó esta semana.
export const mondayOfWeek = (d = new Date()) => {
  const date = new Date(d);
  const day = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - day);
  return date.toISOString().slice(0, 10);
};
