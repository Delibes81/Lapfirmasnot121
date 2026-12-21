// DATOS FICTICIOS — solo para el prototipo de pantallas. No se conecta a Supabase.

export type RoomKind = 'sala' | 'calle';
export interface Room { id: string; name: string; kind: RoomKind }

export type BorrowerKind = 'pasante' | 'asistente' | 'abogado';
export type LaptopState = 'disponible' | 'entregada' | 'en_calle' | 'con_falla' | 'laboratorio';
export interface MockLaptop {
  id: string; name: string; model: string; roomId: string; state: LaptopState;
  readerId: string | null; holder?: string; holderRole?: BorrowerKind; signature?: 'fe_hechos' | 'biometrico_ine'; since?: string;
}

export type ReaderState = 'activo' | 'con_falla' | 'reportado_colegio' | 'baja' | 'reemplazo';
export interface MockReader {
  id: string; serial: string; laptopId: string | null; state: ReaderState;
  colegioDate?: string; colegioFolio?: string; replaces?: string; replacedBy?: string; since: string;
}

// 8 salas fijas, cada una con exactamente UNA laptop ligada; más 5 laptops de firmas a calle.
export const SALAS = [3, 4, 5, 6, 7, 8, 9, 11];
export const rooms: Room[] = [
  ...SALAS.map(n => ({ id: `s${n}`, name: `Sala ${n}`, kind: 'sala' as const })),
  { id: 'calle', name: 'Firmas a calle', kind: 'calle' },
];

const sala = (n: number) => `LAP-S${String(n).padStart(2, '0')}`;
export const laptops: MockLaptop[] = [
  { id: sala(3), name: 'Sala 3', model: 'Dell Latitude 3440', roomId: 's3', state: 'entregada', readerId: 'b3', holder: 'Daniela Ruiz', holderRole: 'pasante', signature: 'biometrico_ine', since: '10:05' },
  { id: sala(4), name: 'Sala 4', model: 'Dell Latitude 3440', roomId: 's4', state: 'disponible', readerId: 'b4' },
  { id: sala(5), name: 'Sala 5', model: 'HP ProBook 440', roomId: 's5', state: 'entregada', readerId: 'b5', holder: 'Lic. Laura Jiménez', holderRole: 'abogado', signature: 'fe_hechos', since: '09:40' },
  { id: sala(6), name: 'Sala 6', model: 'HP ProBook 440', roomId: 's6', state: 'con_falla', readerId: 'b6' },
  { id: sala(7), name: 'Sala 7', model: 'Lenovo ThinkPad E14', roomId: 's7', state: 'disponible', readerId: 'b7' },
  { id: sala(8), name: 'Sala 8', model: 'Lenovo ThinkPad E14', roomId: 's8', state: 'laboratorio', readerId: null },
  { id: sala(9), name: 'Sala 9', model: 'Dell Latitude 3440', roomId: 's9', state: 'entregada', readerId: 'b9', holder: 'Karla Ortiz', holderRole: 'asistente', signature: 'biometrico_ine', since: '11:20' },
  { id: sala(11), name: 'Sala 11', model: 'Dell Latitude 3440', roomId: 's11', state: 'disponible', readerId: 'b11' },
  { id: 'CAL-01', name: 'Calle 1', model: 'Lenovo ThinkPad E14', roomId: 'calle', state: 'en_calle', readerId: 'c1', holder: 'Lic. Martínez · Pas. Ruiz', since: '08:30' },
  { id: 'CAL-02', name: 'Calle 2', model: 'Lenovo ThinkPad E14', roomId: 'calle', state: 'disponible', readerId: 'c2' },
  { id: 'CAL-03', name: 'Calle 3', model: 'HP ProBook 440', roomId: 'calle', state: 'en_calle', readerId: 'c3', holder: 'Lic. Herrera · Pas. Vega', since: '09:15' },
  { id: 'CAL-04', name: 'Calle 4', model: 'HP ProBook 440', roomId: 'calle', state: 'disponible', readerId: 'c4' },
  { id: 'CAL-05', name: 'Calle 5', model: 'Dell Latitude 3440', roomId: 'calle', state: 'en_calle', readerId: 'c5', holder: 'Lic. Jiménez · Pas. Núñez', since: '10:45' },
];

export const readers: MockReader[] = [
  { id: 'b3', serial: 'P320E09638', laptopId: sala(3), state: 'activo', since: '2025-03-02' },
  // 'reemplazo' = este lector se va a desechar; la laptop espera el lector nuevo
  { id: 'b4', serial: 'P320E09639', laptopId: sala(4), state: 'reemplazo', since: '2026-12-15' },
  { id: 'b5', serial: 'P320E09640', laptopId: sala(5), state: 'activo', since: '2025-03-02' },
  { id: 'b6', serial: 'P320E09641', laptopId: sala(6), state: 'con_falla', since: '2026-12-11' },
  { id: 'b7', serial: 'P320E09642', laptopId: sala(7), state: 'activo', since: '2025-03-02' },
  { id: 'bx', serial: 'P320E09643', laptopId: null, state: 'reportado_colegio', colegioDate: '2026-12-04', colegioFolio: 'CNCDMX-2026-01873', replacedBy: 'b9', since: '2026-12-04' },
  { id: 'b9', serial: 'P320E10221', laptopId: sala(9), state: 'activo', replaces: 'bx', since: '2026-12-08' },
  { id: 'b11', serial: 'P320E09645', laptopId: sala(11), state: 'activo', since: '2025-03-02' },
  { id: 'c1', serial: 'P320E09646', laptopId: 'CAL-01', state: 'activo', since: '2025-06-10' },
  { id: 'c2', serial: 'P320E09647', laptopId: 'CAL-02', state: 'activo', since: '2025-06-10' },
  { id: 'c3', serial: 'P320E09648', laptopId: 'CAL-03', state: 'activo', since: '2025-06-10' },
  { id: 'c4', serial: 'P320E09649', laptopId: 'CAL-04', state: 'activo', since: '2025-06-10' },
  { id: 'c5', serial: 'P320E09650', laptopId: 'CAL-05', state: 'activo', since: '2025-06-10' },
  { id: 'b0', serial: 'P320E08870', laptopId: null, state: 'baja', since: '2026-08-21' },
];

export interface MockIncident {
  id: string; date: string; asset: string; assetKind: 'laptop' | 'lector'; summary: string;
  reportedBy: string; status: 'abierta' | 'en_revision' | 'enviada_laboratorio' | 'reportada_colegio' | 'resuelta';
}
export const incidents: MockIncident[] = [
  { id: 'F-0042', date: '17 dic 10:12', asset: 'LAP-S06', assetKind: 'laptop', summary: 'Puerto USB izquierdo no reconoce el lector', reportedBy: 'Recepción · Mariana', status: 'abierta' },
  { id: 'F-0041', date: '11 dic 16:40', asset: 'P320E09641', assetKind: 'lector', summary: 'Lector no captura huella, luz roja fija', reportedBy: 'Sistemas · Alberto', status: 'en_revision' },
  { id: 'F-0040', date: '06 dic 09:05', asset: 'LAP-S08', assetKind: 'laptop', summary: 'Batería dura menos de 40 min', reportedBy: 'Sistemas · Alberto', status: 'enviada_laboratorio' },
  { id: 'F-0039', date: '03 dic 12:30', asset: 'P320E09643', assetKind: 'lector', summary: 'Lector dañado por caída', reportedBy: 'Recepción · Lucía', status: 'reportada_colegio' },
  { id: 'F-0038', date: '28 nov 18:02', asset: 'CAL-03', assetKind: 'laptop', summary: 'Pantalla parpadea al abrir', reportedBy: 'Sistemas · Raúl', status: 'resuelta' },
];

export const pasantes = ['Daniela Ruiz', 'Jorge Méndez', 'Sofía Lara', 'Iván Vega', 'Paola Núñez', 'Ricardo Soto'];
export const asistentes = ['Karla Ortiz', 'Miguel Ángel Paz', 'Fernanda Ríos'];
export const abogados = ['Lic. Ana Martínez', 'Lic. Carlos Herrera', 'Lic. Laura Jiménez', 'Lic. Roberto Silva'];
