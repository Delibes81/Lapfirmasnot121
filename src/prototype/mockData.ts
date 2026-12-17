// DATOS FICTICIOS — solo para el prototipo de pantallas. No se conecta a Supabase.

export type RoomKind = 'sala' | 'calle';
export interface Room { id: string; name: string; kind: RoomKind; floor?: string }

export type LaptopState = 'disponible' | 'entregada' | 'en_calle' | 'con_falla' | 'laboratorio';
export interface MockLaptop {
  id: string; name: string; model: string; roomId: string; state: LaptopState;
  readerId: string | null; holder?: string; signature?: 'fe_hechos' | 'biometrico_ine'; since?: string;
}

export type ReaderState = 'activo' | 'con_falla' | 'reportado_colegio' | 'baja' | 'reemplazo';
export interface MockReader {
  id: string; serial: string; laptopId: string | null; state: ReaderState;
  colegioDate?: string; colegioFolio?: string; replaces?: string; replacedBy?: string; since: string;
}

export const rooms: Room[] = [
  { id: 'r1', name: 'Sala 1', kind: 'sala', floor: 'PB' },
  { id: 'r2', name: 'Sala 2', kind: 'sala', floor: 'PB' },
  { id: 'r3', name: 'Sala 3', kind: 'sala', floor: '1er piso' },
  { id: 'r4', name: 'Sala 4', kind: 'sala', floor: '1er piso' },
  { id: 'calle', name: 'Firmas a calle', kind: 'calle' },
];

export const laptops: MockLaptop[] = [
  { id: 'LAP-01', name: 'Sala 1 · A', model: 'Dell Latitude 3440', roomId: 'r1', state: 'entregada', readerId: 'b1', holder: 'Daniela Ruiz', signature: 'biometrico_ine', since: '10:05' },
  { id: 'LAP-02', name: 'Sala 1 · B', model: 'Dell Latitude 3440', roomId: 'r1', state: 'disponible', readerId: 'b2' },
  { id: 'LAP-03', name: 'Sala 2 · A', model: 'HP ProBook 440', roomId: 'r2', state: 'entregada', readerId: 'b3', holder: 'Jorge Méndez', signature: 'fe_hechos', since: '09:40' },
  { id: 'LAP-04', name: 'Sala 2 · B', model: 'HP ProBook 440', roomId: 'r2', state: 'con_falla', readerId: 'b4' },
  { id: 'LAP-05', name: 'Sala 3 · A', model: 'Lenovo ThinkPad E14', roomId: 'r3', state: 'disponible', readerId: 'b5' },
  { id: 'LAP-06', name: 'Sala 3 · B', model: 'Lenovo ThinkPad E14', roomId: 'r3', state: 'laboratorio', readerId: null },
  { id: 'LAP-07', name: 'Sala 4 · A', model: 'Dell Latitude 3440', roomId: 'r4', state: 'entregada', readerId: 'b7', holder: 'Sofía Lara', signature: 'biometrico_ine', since: '11:20' },
  { id: 'LAP-08', name: 'Sala 4 · B', model: 'Dell Latitude 3440', roomId: 'r4', state: 'disponible', readerId: 'b8' },
  { id: 'CAL-01', name: 'Calle 1', model: 'Lenovo ThinkPad E14', roomId: 'calle', state: 'en_calle', readerId: 'b9', holder: 'Lic. Martínez · Pas. Ruiz', since: '08:30' },
  { id: 'CAL-02', name: 'Calle 2', model: 'Lenovo ThinkPad E14', roomId: 'calle', state: 'disponible', readerId: 'b10' },
  { id: 'CAL-03', name: 'Calle 3', model: 'HP ProBook 440', roomId: 'calle', state: 'en_calle', readerId: 'b11', holder: 'Lic. Herrera · Pas. Vega', since: '09:15' },
  { id: 'CAL-04', name: 'Calle 4', model: 'HP ProBook 440', roomId: 'calle', state: 'disponible', readerId: 'b12' },
];

export const readers: MockReader[] = [
  { id: 'b1', serial: 'P320E09638', laptopId: 'LAP-01', state: 'activo', since: '2025-03-02' },
  { id: 'b2', serial: 'P320E09639', laptopId: 'LAP-02', state: 'activo', since: '2025-03-02' },
  { id: 'b3', serial: 'P320E09640', laptopId: 'LAP-03', state: 'activo', since: '2025-03-02' },
  { id: 'b4', serial: 'P320E09641', laptopId: 'LAP-04', state: 'con_falla', since: '2026-12-11' },
  { id: 'b5', serial: 'P320E09642', laptopId: 'LAP-05', state: 'activo', since: '2025-03-02' },
  { id: 'b6', serial: 'P320E09643', laptopId: null, state: 'reportado_colegio', colegioDate: '2026-12-04', colegioFolio: 'CNCDMX-2026-01873', replacedBy: 'b7', since: '2026-12-04' },
  { id: 'b7', serial: 'P320E10221', laptopId: 'LAP-07', state: 'reemplazo', replaces: 'b6', since: '2026-12-08' },
  { id: 'b8', serial: 'P320E09645', laptopId: 'LAP-08', state: 'activo', since: '2025-03-02' },
  { id: 'b9', serial: 'P320E09646', laptopId: 'CAL-01', state: 'activo', since: '2025-06-10' },
  { id: 'b10', serial: 'P320E09647', laptopId: 'CAL-02', state: 'activo', since: '2025-06-10' },
  { id: 'b11', serial: 'P320E09648', laptopId: 'CAL-03', state: 'activo', since: '2025-06-10' },
  { id: 'b12', serial: 'P320E09649', laptopId: 'CAL-04', state: 'activo', since: '2025-06-10' },
  { id: 'b13', serial: 'P320E08870', laptopId: null, state: 'baja', since: '2026-08-21' },
];

export interface MockIncident {
  id: string; date: string; asset: string; assetKind: 'laptop' | 'lector'; summary: string;
  reportedBy: string; status: 'abierta' | 'en_revision' | 'enviada_laboratorio' | 'reportada_colegio' | 'resuelta';
}
export const incidents: MockIncident[] = [
  { id: 'F-0042', date: '17 dic 10:12', asset: 'LAP-04', assetKind: 'laptop', summary: 'Puerto USB izquierdo no reconoce el lector', reportedBy: 'Recepción · Mariana', status: 'abierta' },
  { id: 'F-0041', date: '11 dic 16:40', asset: 'P320E09641', assetKind: 'lector', summary: 'Lector no captura huella, luz roja fija', reportedBy: 'Sistemas · Alberto', status: 'en_revision' },
  { id: 'F-0040', date: '06 dic 09:05', asset: 'LAP-06', assetKind: 'laptop', summary: 'Batería dura menos de 40 min', reportedBy: 'Sistemas · Alberto', status: 'enviada_laboratorio' },
  { id: 'F-0039', date: '03 dic 12:30', asset: 'P320E09643', assetKind: 'lector', summary: 'Lector dañado por caída', reportedBy: 'Sala 4 · Pas. Lara', status: 'reportada_colegio' },
  { id: 'F-0038', date: '28 nov 18:02', asset: 'CAL-03', assetKind: 'laptop', summary: 'Pantalla parpadea al abrir', reportedBy: 'Sistemas · Raúl', status: 'resuelta' },
];

export const pasantes = ['Daniela Ruiz', 'Jorge Méndez', 'Sofía Lara', 'Iván Vega', 'Paola Núñez', 'Ricardo Soto'];
export const abogados = ['Lic. Ana Martínez', 'Lic. Carlos Herrera', 'Lic. Laura Jiménez', 'Lic. Roberto Silva'];
