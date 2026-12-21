# Aplicar los cambios en producción

> Nada de esto se ha corrido en el Supabase de producción. Todo se probó en un Supabase local
> (`pnpm db:start`, `pnpm db:test`) y en una copia simulada del esquema de producción.
> Estos pasos los hace el responsable de Sistemas, con calma y fuera de horario de firmas.

## 0. Antes de empezar

- Haz un **respaldo** de la base de datos desde el panel de Supabase (Database → Backups) o con
  `supabase db dump` y `supabase db dump --data-only` sobre el proyecto ligado.
- Ten a la mano el usuario actual de Sistemas: al aplicar las migraciones, **todo usuario que ya exista
  en Auth queda como `admin_sistemas`**, para que nadie se quede fuera.

## 1. Ligar el proyecto

```bash
pnpm install
pnpm exec supabase login
pnpm exec supabase link --project-ref <ref-del-proyecto>
pnpm exec supabase migration list
```

`migration list` compara las migraciones locales con el historial de producción. Las de Bolt ya no
están en `supabase/migrations` (se movieron a `supabase/migrations_legacy`), así que aparecerán solo
del lado remoto. Para que `db push` no se detenga por eso, márcalas como revertidas **en el historial**
(no cambia ninguna tabla, solo la lista de versiones):

```bash
pnpm exec supabase migration repair --status reverted <version> [<version> ...]
```

## 2. Aplicar

```bash
pnpm exec supabase db push --dry-run   # revisa qué va a correr
pnpm exec supabase db push
```

Corre, en orden:

| Migración | Qué hace en producción |
|---|---|
| `20261221000000_esquema_base` | Idempotente: crea solo lo que falte (`IF NOT EXISTS`). Con el esquema actual no debería cambiar nada visible |
| `20261221000100_usuarios_y_roles` | Tabla `profiles`, roles y funciones de permisos. Los usuarios existentes quedan como admin |
| `20261221000200_salas_lectores_fallas` | Salas, estados de lector, fallas, mantenimiento, laboratorio, préstamos de sala. **Todas las laptops actuales quedan como "firmas a calle"** y las 8 salas quedan sin laptop |
| `20261221000300_funciones` | Las operaciones (entregar, recibir, reportar falla, enviar a laboratorio, etc.) |
| `20261221000400_permisos` | Reemplaza **todas** las políticas RLS anteriores. El público ya no puede leer tablas: ve la vista `public_laptops` |

Si algo falla, cada migración corre en una transacción: no queda a medias. Restaura del respaldo solo si
ya corrieron algunas y decides regresar.

## 3. Después de aplicar

1. **Usuarios.** En Supabase → Authentication crea las 3 cuentas (`atirado@` y `mvtsistemas@` de Sistemas,
   `bgarcia@` de Recepción) y luego corre [`usuarios-produccion.sql`](usuarios-produccion.sql) en el SQL Editor.
   Recepción usa una sola cuenta en 2 computadoras: cada equipo inicia sesión una vez y la sesión se mantiene;
   "Salir" en una no cierra la otra. Quien no tenga rol ve un aviso y no puede operar.
2. **Cambia la contraseña del admin antiguo.** Una migración vieja de Bolt traía una contraseña temporal en
   texto plano (ya se quitó del repositorio, pero sigue en el historial de git). Cámbiala en Authentication.
3. **Salas.** En **Salas**, para cada sala usa "Asignar laptop" y elige su laptop fija. Al ligarla deja de
   ser de calle. Las que no asignes siguen en **Firmas a calle**.
4. **Lectores.** En **Lectores**, revisa que cada laptop tenga su lector ligado. La migración liga solo los
   casos sin ambigüedad (`default_biometric` que coincide con un único lector).
5. **Personas.** Abogados ya existen; da de alta asistentes y pasantes en **Personas**.
6. Abre la vista pública sin sesión y confirma que se ven nombres y números de serie como antes.

## 4. Variables de entorno

La app usa `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (igual que hoy). No hay variables nuevas.
