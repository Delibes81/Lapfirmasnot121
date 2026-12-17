# Propuesta: salas, lectores, fallas, mantenimiento, recepción y roles

> Documento para revisión. **No hay nada implementado ni aplicado a Supabase.**
> Las capturas salen de un prototipo con datos ficticios (`/prototype.html#<pantalla>`, ver al final).

## 1. Modelo de datos

SQL completo en [`modelo-propuesto.sql`](./modelo-propuesto.sql) (está en `docs/`, no en `supabase/migrations`).

| Tabla | Nueva / cambia | Para qué |
|---|---|---|
| `profiles` | nueva | Usuario de Supabase Auth → nombre + rol (`admin_sistemas` / `recepcion`) |
| `rooms` | nueva | Salas y el grupo "Firmas a calle" (`kind = sala \| calle`) |
| `laptops` | + `room_id`, + `condition` | Sala de la laptop y estado operativo: disponible, entregada, en calle, con falla, laboratorio, baja |
| `biometric_devices` | + `laptop_id`, `status`, `colegio_date`, `colegio_folio`, `replaces_id`, `notes` | Lector ligado a su laptop (uno vivo por laptop) con estado; fecha y folio obligatorios si está reportado al Colegio |
| `biometric_status_log` | nueva | Historial de cambios de estado de cada lector (lo llena un trigger) |
| `incidents` | nueva | Bitácora de fallas de laptop **o** lector, con categoría, si impide el uso y seguimiento hasta "resuelta" |
| `maintenance_checks` | nueva | Revisión de los viernes: batería (buena/regular/mala + %), USB (ok/falla), notas. Una por laptop por viernes |
| `lab_visits` | nueva | "Enviar a laboratorio": motivo, proveedor, regreso estimado, resultado. Solo puede haber un envío abierto por laptop |
| `room_loans` | nueva | Recepción: laptop + sala + pasante + tipo de firma (fe de hechos / biométricos con INE) + horas de entrega y recepción |

Lo que **no** cambia: `assignments` y el flujo actual (abogado, pasante y módem) quedan para las 4 laptops de **firmas a calle**.

Reglas que se cumplen en la base de datos, no solo en pantalla:
- Una laptop no se puede entregar dos veces (índice único sobre el préstamo abierto).
- Una firma "biométricos con INE" exige un lector registrado.
- Un lector "reportado al Colegio" debe tener fecha y folio.
- Cada laptop tiene como máximo un lector activo.

## 2. Funciones (RPC en Postgres, cada una en una sola transacción)

| Función | Quién | Qué hace |
|---|---|---|
| `deliver_room_laptop` | admin, recepción* | Crea el préstamo y pone la laptop en `entregada` |
| `receive_room_laptop` | admin, recepción* | Cierra el préstamo (hora de recepción) y la laptop vuelve a `disponible` |
| `report_incident` | admin, recepción* | Botón **Reportar falla**; si "no se puede usar", la laptop pasa a `con_falla` y el lector a `con_falla` |
| `resolve_incident` | admin | Cierra la falla con su resolución |
| `save_maintenance_check` | admin | Guarda la revisión del viernes de una laptop |
| `send_to_lab` / `return_from_lab` | admin (encargado) | Botón **Enviar a laboratorio** y su regreso |
| `report_reader_to_colegio` | admin | Estado `reportado_colegio` con fecha y folio |
| `replace_reader` | admin | Liga el lector nuevo (`reemplazo`) a la laptop y desliga el anterior |
| `move_laptop` | admin | Cambia la laptop de sala |
| `assign_street_laptop` / `return_street_laptop` | admin | Lo que hoy hacen `assignLaptop`/`returnLaptop`, pero en una sola transacción |

\* Pendiente de confirmar (ver preguntas).

## 3. Permisos

| Permiso | Admin sistemas (2) | Recepción (2) |
|---|:-:|:-:|
| Ver asignación por sala | ✅ | ✅ |
| Ver pasantes y abogados | ✅ | ✅ |
| Entregar / recibir laptops de sala | ✅ | ❓ propuesto ✅ |
| Reportar falla | ✅ | ❓ propuesto ✅ |
| Mantenimiento, laboratorio, lectores, altas y bajas, usuarios | ✅ | ❌ |

Esto se aplica con RLS en Supabase, no solo ocultando botones.

## 4. Pantallas

| # | Pantalla | Captura |
|---|---|---|
| 1 | Asignación por sala (admin) | ![](capturas/01-salas.png) |
| 2 | Ficha de laptop: lector, último mantenimiento, historial | ![](capturas/02-ficha.png) |
| 3 | Modal **Reportar falla** | ![](capturas/03-reportar-falla.png) |
| 4 | Lectores biométricos con estado, Colegio y reemplazos | ![](capturas/04-biometricos.png) |
| 5 | Modal Reportar lector al Colegio (fecha + folio) | ![](capturas/05-colegio.png) |
| 6 | Bitácora de fallas | ![](capturas/06-fallas.png) |
| 7 | Mantenimiento del viernes | ![](capturas/07-mantenimiento.png) |
| 8 | Modal **Enviar a laboratorio** | ![](capturas/08-laboratorio.png) |
| 9 | Recepción: entregadas ahora y disponibles | ![](capturas/09-recepcion.png) |
| 10 | Modal Entregar laptop de sala | ![](capturas/10-entregar.png) |
| 11 | Salas, vista de recepción (solo lectura) | ![](capturas/11-recepcionista.png) |
| 12 | Pasantes y abogados (recepción) | ![](capturas/12-directorio.png) |
| 13 | Usuarios y permisos | ![](capturas/13-usuarios.png) |

## 5. Revisión del código actual

**Urgente (seguridad / datos)**
1. **RLS abierta**: `laptops` y `assignments` tienen la política `Allow all operations for everyone` para `public`. Cualquiera con la anon key (que va dentro del JS público) puede editar o borrar laptops. `lawyers` y `biometric_devices` aceptan inserts anónimos, y `laptop_requests` acepta updates anónimos.
2. **Cualquier usuario logueado es admin**: no existen roles. Se resuelve con `profiles` + RLS.
3. **Contraseña en el repo**: `supabase/migrations/20250919035906_lingering_fog.sql` trae en texto plano la contraseña temporal del administrador. Si nunca se cambió, hay que cambiarla.
4. **El esquema de producción no coincide con las migraciones**: la tabla `pasantes` y la columna `assigned_intern` existen en producción pero no hay migración. Antes de agregar migraciones nuevas hay que sacar un `supabase db dump --schema-only` (solo lectura) y crear una migración base que cuadre con lo real.

**Calidad / mantenimiento**
5. `tsc` falla con 19 errores: `database.types.ts` está escrito a mano y no tiene el formato que espera supabase-js 2.56, así que todas las tablas se resuelven como `never` y **no hay chequeo de tipos real**. `vite build` no corre tsc, por eso el build pasa. Arreglo: generarlo con `supabase gen types` y agregar `tsc --noEmit` a `pnpm build`.
6. Asignar y devolver son 2 o 3 llamadas separadas desde el navegador (laptop y luego historial). Si una falla, quedan inconsistentes. Se pasa a RPC transaccionales.
7. Las relaciones van por texto (`biometric_serial`, `user_name`, `assigned_intern`) y no por FK. Si renombras a un abogado o pasante, el historial queda huérfano. En las tablas nuevas se usan FK; las viejas se pueden migrar después.
8. Hay 34 migraciones generadas por Bolt, varias son diffs (`@@ .. @@`) que no son SQL válido y otras repiten el esquema inicial. Conviene consolidarlas en una base limpia (punto 4).
9. Si no hay laptops, `App.tsx` muestra "Base de datos vacía" y no deja entrar al admin a dar de alta la primera.
10. Componentes duplicados: Add/Edit de Lawyer, Pasante y Biometric son casi iguales (unas 900 líneas). Se pueden unificar en un modal genérico.
11. Se puede borrar: `test_supabase.js` (usa `require` en un paquete ESM, tiene una ruta de Windows fija y hace un INSERT contra la BD real), los `console.log` de `supabase.ts` y `App.tsx`, y la carpeta `.bolt/`.
12. Detalles menores: el nombre del paquete sigue siendo `vite-react-typescript-starter`, `index.html` dice `lang="en"` y apunta a un favicon que no existe, y `README.md` está vacío.

Propuesta: los puntos 1 a 5 entran sí o sí antes de la nueva función, porque los permisos por rol dependen de ellos. Del 6 al 12 se pueden hacer mientras se implementa.

## 6. Preguntas para decidir qué entra

1. ¿Recepción puede **registrar** entregas/recepciones y reportar fallas, o solo consultar?
2. ¿Cuántas salas hay y cómo se llaman? (el prototipo usa Sala 1–4)
3. ¿Las laptops de sala solo se prestan a **pasantes**, o también a abogados?
4. "Horas": ¿basta hora de entrega y de recepción (y la duración se calcula), o también hace falta una hora programada o un regreso estimado?
5. ¿Se conserva la **vista pública** sin login y el formulario de solicitudes? Con la RLS nueva habría que decidir qué datos ve alguien anónimo.
6. Un lector en "reemplazo": ¿es un estado permanente o pasa a "activo" cuando se confirma?
7. Mantenimiento del viernes: ¿incluye las 4 de calle o solo las de sala?

## Prototipo

```bash
pnpm install
pnpm dev
# abrir http://localhost:5173/prototype.html#salas
# pantallas: salas, ficha, reportar-falla, biometricos, colegio, fallas,
#            mantenimiento, laboratorio, recepcion, entregar, recepcionista,
#            directorio, usuarios
```
El prototipo está en `src/prototype/`. No usa Supabase y no forma parte de `pnpm build`.
