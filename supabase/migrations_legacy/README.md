# Migraciones anteriores (archivo)

Estas son las migraciones que generó Bolt entre agosto de 2025 y julio de 2026. **No se usan más.**

No se pueden volver a correr desde cero: varias crean las mismas tablas con columnas distintas,
una usa `current_user` como nombre de columna (palabra reservada), otra usa `CREATE TYPE IF NOT EXISTS`
(no existe en Postgres) y otra empieza con restos de un diff (`@@ .. @@`). Además la tabla `pasantes`
y la columna `assigned_intern`, que sí existen en producción, no aparecen en ninguna.

Por eso `supabase/migrations/20261221000000_esquema_base.sql` reconstruye el esquema que hoy usa la app
de forma idempotente (`IF NOT EXISTS`), y las migraciones siguientes parten de ahí.

Se conservan solo como referencia histórica. Ver `docs/despliegue.md` para aplicar las nuevas en producción.
