# Propuesta: salas, lectores, fallas, mantenimiento, recepción y roles

> **Implementado** en `supabase/migrations/2026122100*` y `src/features/staff/`. Este documento queda como
> referencia del diseño; el SQL definitivo está en las migraciones, no en `modelo-propuesto.sql`.
> Para aplicarlo en producción ver [`docs/despliegue.md`](../despliegue.md).
> Las capturas salen de un prototipo con datos ficticios (`/prototype.html#<pantalla>`, ver al final).

## 1. Modelo de datos

SQL completo en [`modelo-propuesto.sql`](./modelo-propuesto.sql) (está en `docs/`, no en `supabase/migrations`).

| Tabla | Nueva / cambia | Para qué |
|---|---|---|
| `profiles` | nueva | Usuario de Supabase Auth → nombre + rol (`admin_sistemas` / `recepcion`) |
| `rooms` | nueva | Las 8 salas (3, 4, 5, 6, 7, 8, 9 y 11). Cada una con **exactamente una laptop fija** (`laptop_id` único) |
| `room_laptop_log` | nueva | Registro de reemplazos definitivos de la laptop de una sala (solo admin) |
| `laptops` | + `pool`, + `condition` | Grupo (`sala` o `calle`) y estado operativo: disponible, entregada, en calle, con falla, laboratorio, baja |
| `biometric_devices` | + `laptop_id`, `status`, `colegio_date`, `colegio_folio`, `replaces_id`, `notes` | Lector ligado a su laptop (uno vivo por laptop) con estado; fecha y folio obligatorios si está reportado al Colegio |
| `biometric_status_log` | nueva | Historial de cambios de estado de cada lector (lo llena un trigger) |
| `incidents` | nueva | Bitácora de fallas de laptop **o** lector, con categoría, si impide el uso y seguimiento hasta "resuelta" |
| `maintenance_checks` | nueva | Revisión de los viernes: batería (buena/regular/mala + %), USB (ok/falla), notas. Una por laptop por viernes |
| `lab_visits` | nueva | "Enviar a laboratorio": motivo, proveedor, regreso estimado, resultado. Solo puede haber un envío abierto por laptop |
| `asistentes` | nueva | Catálogo de asistentes (igual que `pasantes`), porque también pueden recibir laptop de sala |
| `room_loans` | nueva | Recepción: sala (la laptop sale de la sala) + **quién la recibe: pasante, asistente o abogado** + tipo de firma (fe de hechos / biométricos con INE) + hora de entrega y hora de regreso (la duración se calcula) |

Inventario: **13 laptops** = 8 de sala (una por sala, fija) + 5 de firmas a calle.

Lo que **no** cambia: `assignments` y el flujo actual (abogado, pasante y módem) quedan para las 5 laptops de **firmas a calle**, y solo Sistemas las opera.

Reglas que se cumplen en la base de datos, no solo en pantalla:
- Una sala tiene una sola laptop y una laptop está en una sola sala. Una laptop de calle no puede ligarse a una sala (FK compuesta con `pool`).
- Recepción no puede ver ni registrar nada sobre laptops de firmas a calle (RLS y las RPC lo impiden).
- Si la laptop de una sala está en laboratorio, la sala queda sin laptop: no se puede entregar en esa sala y no existe laptop temporal.
- Una laptop no se puede entregar dos veces (índice único sobre el préstamo abierto).
- Una firma "biométricos con INE" exige que la laptop tenga un lector **activo**. Si su lector está en reemplazo, con falla o reportado, solo se puede entregar para fe de hechos.
- Cada préstamo tiene exactamente una persona (pasante, asistente o abogado), ligada por FK y no por texto.
- Un lector "reportado al Colegio" debe tener fecha y folio.
- Cada laptop tiene como máximo un lector activo.

## 2. Funciones (RPC en Postgres, cada una en una sola transacción)

| Función | Quién | Qué hace |
|---|---|---|
| `deliver_room_laptop` | admin, recepción | Se elige la **sala** y a quién se entrega (pasante, asistente o abogado); la laptop es la fija de esa sala. Crea el préstamo y la pone en `entregada` |
| `receive_room_laptop` | admin, recepción | Cierra el préstamo (hora de recepción) y la laptop vuelve a `disponible` |
| `report_incident` | admin (todo); recepción (solo laptops de sala y sus lectores) | Botón **Reportar falla**; si "no se puede usar", la laptop pasa a `con_falla` y el lector a `con_falla` |
| `resolve_incident` | admin | Cierra la falla con su resolución |
| `save_maintenance_check` | admin | Guarda la revisión del viernes de una laptop |
| `send_to_lab` / `return_from_lab` | admin (encargado) | Botón **Enviar a laboratorio** y su regreso. Mientras tanto la sala queda **sin laptop** |
| `report_reader_to_colegio` | admin | Estado `reportado_colegio` con fecha y folio |
| `mark_reader_for_replacement` | admin | Marca el lector como **reemplazo**: se va a desechar y la laptop queda esperando el nuevo |
| `install_new_reader` | admin | Cuando llega el lector nuevo: queda activo y ligado a la laptop, y el viejo pasa a baja |
| `replace_room_laptop` | admin | Reemplazo **definitivo** de la laptop de una sala (la anterior se da de baja). No sirve para préstamos temporales |
| `assign_street_laptop` / `return_street_laptop` | admin | Lo que hoy hacen `assignLaptop`/`returnLaptop`, pero en una sola transacción |


## 3. Permisos

| Permiso | Admin sistemas (2) | Recepción (2) | Sin sesión (vista pública) |
|---|:-:|:-:|:-:|
| Ver asignación de las 8 salas | ✅ | ✅ | ✅ solo laptops marcadas como públicas, solo lectura |
| Ver laptops de **firmas a calle** | ✅ | ❌ (ocultas) | ✅ si están marcadas como públicas |
| Ver pasantes, asistentes y abogados | ✅ | ✅ | Solo nombres de abogados (para el formulario) |
| Enviar una solicitud de laptop | ✅ | ✅ | ✅ (queda pendiente; no puede aprobarla) |
| Entregar / recibir laptops **de sala** | ✅ | ✅ | ❌ |
| Reportar falla de laptops **de sala** y sus lectores | ✅ | ✅ | ❌ |
| Entregar / recibir / reportar falla de **firmas a calle** | ✅ | ❌ | ❌ |
| Mantenimiento, laboratorio, estados de lectores, reemplazo definitivo de la laptop de una sala, altas y bajas, usuarios | ✅ | ❌ | ❌ |

Esto se aplica con RLS en Supabase, no solo ocultando botones. Recepción no tiene escritura directa en ninguna tabla: solo puede llamar a tres funciones, y esas validan que la laptop sea de sala.

La vista pública sin sesión se conserva con lo mismo que muestra hoy, pero sale de dos vistas de solo lectura (`public_laptops` y `public_lawyer_names`). Sin sesión ya no se puede tocar ninguna tabla: solo leer esas vistas y crear solicitudes en estado pendiente.

## 4. Pantallas

| # | Pantalla | Captura |
|---|---|---|
| 1 | Asignación por sala (admin): 8 salas + firmas a calle; Sala 8 sin laptop (en laboratorio) | ![](capturas/01-salas.png) |
| 2 | Ficha de laptop: lector, último mantenimiento, historial | ![](capturas/02-ficha.png) |
| 3 | Modal **Reportar falla** | ![](capturas/03-reportar-falla.png) |
| 4 | Lectores biométricos con estado, Colegio y reemplazos | ![](capturas/04-biometricos.png) |
| 5 | Modal Reportar lector al Colegio (fecha + folio) | ![](capturas/05-colegio.png) |
| 6 | Bitácora de fallas | ![](capturas/06-fallas.png) |
| 7 | Mantenimiento del viernes | ![](capturas/07-mantenimiento.png) |
| 8 | Modal **Enviar a laboratorio** (avisa que la sala queda sin laptop) | ![](capturas/08-laboratorio.png) |
| 9 | Recepción: entregadas ahora y disponibles | ![](capturas/09-recepcion.png) |
| 10 | Modal Entregar laptop de sala (pasante, asistente o abogado) | ![](capturas/10-entregar.png) |
| 11 | Salas, vista de recepción: entregar/recibir/falla en las 8 salas; sin firmas a calle | ![](capturas/11-recepcionista.png) |
| 12 | Modal Reportar falla desde recepción (solo salas) | ![](capturas/12-falla-recepcion.png) |
| 13 | Pasantes, asistentes y abogados (recepción). Abogados y asistentes vienen del Organigrama 2026; los pasantes rotan mucho y Sistemas los captura a mano | ![](capturas/13-directorio.png) |
| 14 | Usuarios y permisos | ![](capturas/14-usuarios.png) |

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

## 6. Decisiones tomadas

- 8 salas fijas (3, 4, 5, 6, 7, 8, 9 y 11), cada una con exactamente una laptop, más 5 laptops de firmas a calle.
- Recepción registra entregas, regresos y fallas **solo de laptops de sala**. Las de firmas a calle **no las ve**: no aparecen en sus pantallas y la base de datos no se las entrega.
- La laptop de sala se presta a **quien le toque la sala: pasante, asistente o abogado**. Se agrega el catálogo de asistentes; el campo opcional "abogado responsable" se quitó porque el abogado ya puede ser quien la recibe.
- Horas en recepción: **solo hora de entrega y hora de regreso**; la duración se calcula. No hay hora programada ni regreso estimado.
- Se **conserva la vista pública** sin iniciar sesión y el formulario de solicitudes, mostrando lo mismo que hoy (incluidos el nombre de quien tiene cada laptop y los números de serie de laptops y lectores), pero en solo lectura (ver permisos).
- Lector en **reemplazo** = el lector se va a desechar y la laptop queda esperando el nuevo. Cuando llega, el nuevo se liga a esa laptop como activo y el viejo pasa a baja. Mientras espera, la laptop solo sirve para fe de hechos.
- El **mantenimiento del viernes incluye las 13 laptops**: las 8 de sala y las 5 de calle. Si una de calle está fuera ese día, se revisa al regresar y queda registrada en el mismo viernes. La que esté en laboratorio no se revisa ese viernes.
- Si la laptop de una sala se va a laboratorio, **la sala se queda sin laptop** hasta que regrese. No se asigna una temporal.

## 7. Preguntas pendientes

Ninguna. Un detalle a tener en cuenta: la vista pública sin sesión muestra las laptops marcadas como públicas, incluidas las de calle. Si recepción no debe verlas de ninguna forma, basta con desmarcar "pública" en esas 5 laptops.

## Prototipo

```bash
pnpm install
pnpm dev
# abrir http://localhost:5173/prototype.html#salas
# pantallas: salas, ficha, reportar-falla, biometricos, colegio, fallas,
#            mantenimiento, laboratorio, recepcion, entregar, recepcionista,
#            falla-recepcion, directorio, usuarios
```
El prototipo está en `src/prototype/`. No usa Supabase y no forma parte de `pnpm build`.
