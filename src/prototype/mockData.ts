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
  { id: sala(5), name: 'Sala 5', model: 'HP ProBook 440', roomId: 's5', state: 'entregada', readerId: 'b5', holder: 'Lic. Iván Ramírez Martínez', holderRole: 'abogado', signature: 'fe_hechos', since: '09:40' },
  { id: sala(6), name: 'Sala 6', model: 'HP ProBook 440', roomId: 's6', state: 'con_falla', readerId: 'b6' },
  { id: sala(7), name: 'Sala 7', model: 'Lenovo ThinkPad E14', roomId: 's7', state: 'disponible', readerId: 'b7' },
  { id: sala(8), name: 'Sala 8', model: 'Lenovo ThinkPad E14', roomId: 's8', state: 'laboratorio', readerId: null },
  { id: sala(9), name: 'Sala 9', model: 'Dell Latitude 3440', roomId: 's9', state: 'entregada', readerId: 'b9', holder: 'Karla Jared Díaz Covarrubias', holderRole: 'asistente', signature: 'biometrico_ine', since: '11:20' },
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
// Abogados y asistentes: tomados del Organigrama 2026 de la notaría (nombres tal como vienen ahí).
// Los pasantes rotan mucho: Sistemas los captura a mano (los de aquí son de ejemplo).
export interface Persona { name: string; detail: string }
const eq = (abogado: string) => (puesto: string, name: string): Persona => ({ name, detail: `${puesto} · equipo ${abogado}` });

export const abogados: Persona[] = [
  { name: 'Lic. Beatriz Berenice Rodríguez San Juan', detail: 'Abogada revisora' },
  { name: 'Raúl Calzada Munive', detail: 'Abogado revisor · equipo Lic. Rodríguez San Juan' },
  { name: 'José Andres Barrientos Domínguez', detail: 'Abogado revisor · equipo Lic. Rodríguez San Juan' },
  ...[
    ['Lic. Luis Arturo Aguilar Sosa', 'Abogado'], ['Lic. Rafael Ángeles Granillo', 'Abogado'],
    ['Lic. Víctor Luis Medina Anguiano', 'Abogado'], ['Lic. Jorge Alejandro Ramírez Coria', 'Abogado'],
    ['Lic. Humberto Alejandro Montes Tajonar', 'Abogado'], ['Lic. Luis Alberto Cruz Manjarrez Loza', 'Abogado'],
    ['Lic. Cesar Armando Rocha Arreola', 'Abogado'], ['Lic. Andrea Saraí Suárez Bermudez', 'Abogada'],
    ['Lic. Edgar Sánchez Magallán González', 'Abogado'], ['Lic. Iván Ramírez Martínez', 'Abogado'],
    ['Lic. Guadalupe Cruz Vicencio', 'Abogada'], ['Lic. Juan Manuel Villagómez Videgaray', 'Abogado'],
    ['Lic. Juan Francisco Morán Bracamontes', 'Abogado'], ['Lic. Melissa Ortiz Morales', 'Abogada'],
    ['Lic. Dulce María Gómez Moyotl', 'Abogada'], ['Lic. Neftalí Gracida Rescalvo', 'Abogado'],
    ['Lic. Adán Didier Moctezuma Maldonado', 'Abogado'], ['Lic. Jesús Fernando Martínez García', 'Abogado'],
    ['Lic. Luis Antonio Meneses García', 'Abogado'], ['Lic. Aarón Miguel Martínez Mora', 'Abogado'],
    ['Claudia Carapia Tenorio', 'Abogada'],
  ].map(([name, detail]) => ({ name, detail })),
];

const notario = (puesto: string, name: string): Persona => ({ name, detail: puesto });
export const asistentes: Persona[] = [
  eq('Lic. Aguilar Sosa')('Asist. A', 'Heber Ortega Encarnación'),
  ...['Araceli Vega Jiménez', 'Manuel Valle Roldán', 'Jesús García Zúñiga'].map(n => eq('Lic. Ángeles Granillo')('Asist. B', n)),
  eq('Lic. Medina Anguiano')('Asist. A', 'Nallely Acosta Castillo'),
  eq('Lic. Medina Anguiano')('Asist. B', 'Fernanda Sofía Campos'),
  eq('Lic. Ramírez Coria')('Asist. A', 'Luis Martín Valencia Martínez'),
  eq('Lic. Ramírez Coria')('Asist. A', 'Guadalupe Sánchez Ramírez'),
  eq('Lic. Ramírez Coria')('Asist. B', 'Erik Sebastián Patiño Arana'),
  eq('Lic. Montes Tajonar')('Asist. A', 'Karla Jared Díaz Covarrubias'),
  eq('Lic. Montes Tajonar')('Asist. B', 'Vanessa Janely Solis Toscano'),
  ...['Cinthia Grisselle Baez Bolaños', 'Juana Jazmin Valadés Rodríguez', 'Miriam Adriana Martínez Aguirre'].map(n => eq('Lic. Cruz Manjarrez Loza')('Asist. A', n)),
  eq('Lic. Rocha Arreola')('Asist. A', 'Alfredo Ortíz Maldonado'),
  eq('Lic. Rocha Arreola')('Asist. B', 'Alma Nohemí Flores Najera'),
  eq('Lic. Rocha Arreola')('Asist. B', 'Claudia Navarrete Pineda'),
  ...['José Angel de la Cruz Fabian', 'Elba Daniela González Arroyo', 'Yael Areli Quiroz Morales'].map(n => eq('Lic. Suárez Bermudez')('Asist.', n)),
  eq('Lic. Sánchez Magallán')('Asist. A', 'Cynthia Canseco Salcedo'),
  eq('Lic. Sánchez Magallán')('Asist. B', 'Camila Barbeyto Arambula'),
  eq('Lic. Iván Ramírez')('Asist. A', 'Diana Paola García Torres'),
  eq('Lic. Iván Ramírez')('Asist. B', 'Valeria Elena Martínez Villatoro'),
  eq('Lic. Cruz Vicencio')('Asist. A', 'Alma Isabel Cortés Martínez'),
  { name: 'Jessica Cristina Bravo Cazares', detail: 'Asistente del notario · Asist. B equipo Lic. Cruz Vicencio' },
  eq('Lic. Villagómez')('Asist.', 'Heireri Yuritzin García Martínez'),
  eq('Lic. Morán')('Asist. A', 'Diana Alejandra Aguario Carranza'),
  eq('Lic. Ortiz Morales')('Asist.', 'Vanessa Samantha Martínez Elizondo'),
  eq('Lic. Gómez Moyotl')('Asist. A', 'Iván Rodriguez González'),
  eq('Lic. Gracida')('Asist. A', 'Gabriela Vianney Gaspar Lazcano'),
  eq('Lic. Gracida')('Asist.', 'Almary Odaliz Gabriela Vázquez Vázquez'),
  eq('Lic. Moctezuma')('Asist. A', 'Geovanny Alexander Mata Mata'),
  eq('Lic. Moctezuma')('Asist. A', 'Elizabeth Bautista Sánchez'),
  eq('Lic. Moctezuma')('Asist. B', 'Jesús Mateo Hernández Ortiz'),
  eq('Lic. Martínez García')('Asist. A', 'Itzel Yareni Tovar Flores'),
  eq('Lic. Martínez García')('Asist.', 'Athziri Elena Ortega Gaytán'),
  eq('Lic. Meneses')('Asist. A', 'Samantha Ileana Trillo'),
  eq('Lic. Martínez Mora')('Asist. A', 'Víctor Najera Martínez'),
  eq('Lic. Martínez Mora')('Asist. A', 'Karen Jaqueline Tovar'),
  // Asistentes del notario
  notario('Asistente A del notario', 'Armando Gómez Vilchis'),
  notario('Asist. B · equipo Armando Gómez Vilchis', 'Daniela Gómez Vilchis'),
  notario('Asistente del notario', 'Jannet Delgado Solis'),
  notario('Asistente del notario', 'Mariana de la Luz García Durán'),
  notario('Asistente A del notario', 'Bryan Eduardo Lara Lira'),
  notario('Asist. B · equipo Bryan Eduardo Lara Lira', 'Carlos Enrique Oropeza Mendoza'),
  notario('Asistente A del notario', 'Renato Toledo Rendón'),
  notario('Asistente AMA · Secretaría', 'Lic. Elizabeth Lara Alejo'),
].sort((a, b) => a.name.localeCompare(b.name, 'es'));
