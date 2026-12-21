# Sistema de Laptops · Notaría 121

Control de las 13 laptops de firma: 8 fijas en salas (3, 4, 5, 6, 7, 8, 9 y 11) y 5 de firmas a calle,
con sus lectores biométricos, bitácora de fallas, mantenimiento de los viernes, envíos a laboratorio
y préstamos de sala desde Recepción.

## Quién ve qué

| Rol | Puede |
|---|---|
| Público (sin sesión) | Ver laptops (nombre y número de serie) y solicitar una de calle |
| `recepcion` | Salas, entregar y recibir laptops de sala, reportar fallas de sala, consultar personas |
| `admin_sistemas` | Todo lo anterior, más firmas a calle, mantenimiento, fallas, laboratorio, lectores, personas y usuarios |

Los permisos se aplican en la base de datos (RLS y funciones `SECURITY DEFINER`), no solo en pantalla.

## Desarrollo local

Requisitos: Node 20+, **pnpm** (no npm) y Docker.

```bash
pnpm install
pnpm db:start          # Supabase local en Docker (migraciones + supabase/seed.sql)
cp .env.example .env.local   # o pega la URL y anon key que imprime db:start
pnpm dev
```

Usuarios en la base local (contraseña de prueba `prueba-local-121`, solo local):
`atirado@notaria121cdmx.com` y `mvtsistemas@notaria121cdmx.com` (Sistemas), `bgarcia@notaria121cdmx.com` (Recepción).
En producción las cuentas se crean como indica [`docs/usuarios-produccion.sql`](docs/usuarios-produccion.sql).

| Script | Para qué |
|---|---|
| `pnpm db:reset` | Recrea la base local desde cero |
| `pnpm db:test` | Pruebas pgTAP de permisos y flujos (`supabase/tests`) |
| `pnpm db:types` | Regenera `src/lib/database.types.ts` |
| `pnpm typecheck` · `pnpm lint` · `pnpm build` | Revisión de tipos, lint y build |

## Estructura

- `supabase/migrations/` — esquema actual (las de Bolt están archivadas en `migrations_legacy/`).
- `src/features/staff/` — pantallas del personal: Salas, Recepción, Mantenimiento, Fallas, Lectores, Personas, Usuarios.
- `src/features/public/` — vista pública (salas, firmas a calle, inventario y solicitud).
- `src/features/staff/CalleScreen.tsx` — firmas a calle: equipos, historial y solicitudes.
- `src/services/` — acceso a Supabase; las escrituras pasan por funciones RPC.

## Producción

Ver [`docs/despliegue.md`](docs/despliegue.md). No se aplica nada automáticamente.
