export interface Laptop {
  id: string;
  name?: string | null;
  brand: string;
  model: string;
  serialNumber: string;
  status: 'disponible' | 'en-uso' | 'mantenimiento';
  currentUser: string | null;
  assignedIntern: string | null;
  biometricSerial: string | null;
  assignedAt: string | null;
  defaultBiometric?: string | null;
  includesModem?: boolean;
  includesModemCable?: boolean;
  isPublic?: boolean;
  locationType: LocationType;
  roomId: string | null;
  inventoryNumber?: string | null;
  processor?: string | null;
  ram?: string | null;
  storage?: string | null;
  purchaseDate?: string | null;
  warrantyUntil?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type LocationType = 'sala' | 'calle';

export interface Room {
  id: string;
  name: string;
  notes: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Pasante {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export type BiometricStatus = 'activo' | 'con_falla' | 'reportado_colegio' | 'baja';

export interface BiometricDevice {
  id: string;
  serialNumber: string;
  laptopId: string | null;
  model: string | null;
  status: BiometricStatus;
  colegioReportedAt: string | null;
  colegioFolio: string | null;
  retiredAt: string | null;
  replacedBy: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Lawyer {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface Assignment {
  id: string;
  laptopId: string;
  userName: string;
  assignedIntern: string | null;
  biometricSerial: string | null;
  assignedAt: string;
  returnedAt: string | null;
  includesModem?: boolean;
  includesModemCable?: boolean;
  signingType?: SigningType | null;
  borrowerRole?: BorrowerRole | null;
  roomId?: string | null;
  handedOutBy?: string | null;
  receivedBy?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type SigningType = 'fe_de_hechos' | 'biometricos' | 'firma_calle' | 'otro';

// Quién se lleva una laptop de sala: a quien le toque la sala.
export type BorrowerRole = 'pasante' | 'asistente' | 'abogado';

export type ViewMode = 'public' | 'admin' | 'reception';

export type AppRole = 'admin' | 'recepcion';

export type IncidentStatus = 'abierta' | 'en_laboratorio' | 'reportada_colegio' | 'resuelta' | 'baja';
export type IncidentCategory = 'bateria' | 'usb' | 'pantalla' | 'teclado' | 'encendido' | 'software' | 'red' | 'lector' | 'otro';
export type Severity = 'baja' | 'media' | 'alta';

export interface Incident {
  id: string;
  equipmentType: 'laptop' | 'biometrico';
  laptopId: string | null;
  biometricDeviceId: string | null;
  roomId: string | null;
  category: IncidentCategory;
  severity: Severity;
  description: string;
  reportedBy: string;
  lastUser: string | null;
  status: IncidentStatus;
  labSentAt: string | null;
  labReturnedAt: string | null;
  labNotes: string | null;
  resolution: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MaintenanceCheck {
  id: string;
  laptopId: string;
  checkDate: string;
  batteryStatus: 'ok' | 'degradada' | 'falla';
  usbStatus: 'ok' | 'falla';
  notes: string | null;
  checkedBy: string | null;
  incidentId: string | null;
  createdAt: string;
}

export interface LaptopRequest {
  id: string;
  applicantName: string;
  lawyerName: string;
  reason: string;
  requestedLaptopId: string;
  status: 'pendiente' | 'aprobada' | 'rechazada';
  createdAt: string;
  updatedAt: string;
}