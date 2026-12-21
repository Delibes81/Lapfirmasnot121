-- Usuarios de producción · Notaría 121
-- NO es una migración: lo corre Sistemas a mano en Supabase → SQL Editor,
-- DESPUÉS de aplicar las migraciones (docs/despliegue.md) y de crear las 3 cuentas en
-- Authentication → Users → "Add user" (con "Auto Confirm User") o "Invite user".
--
--   atirado@notaria121cdmx.com      Sistemas (administrador)
--   mvtsistemas@notaria121cdmx.com  Sistemas (administrador)
--   bgarcia@notaria121cdmx.com      Recepción  · una sola cuenta, abierta en 2 computadoras
--
-- Los nombres se pueden corregir después en la pestaña Usuarios.

BEGIN;

INSERT INTO profiles (user_id, full_name, role, active)
SELECT u.id, v.full_name, v.role::app_role, true
FROM (VALUES
  ('atirado@notaria121cdmx.com',     'A. Tirado',    'admin_sistemas'),
  ('mvtsistemas@notaria121cdmx.com', 'MVT Sistemas', 'admin_sistemas'),
  ('bgarcia@notaria121cdmx.com',     'B. García',    'recepcion')
) AS v(email, full_name, role)
JOIN auth.users u ON lower(u.email) = v.email
ON CONFLICT (user_id) DO UPDATE
  SET full_name = EXCLUDED.full_name, role = EXCLUDED.role, active = true, updated_at = now();

-- Opcional: desactivar cualquier otra cuenta que la migración haya dejado como administrador
-- (por ejemplo la cuenta antigua de Bolt). Quita el comentario si así lo decides.
-- UPDATE profiles SET active = false, updated_at = now()
-- WHERE user_id IN (SELECT id FROM auth.users WHERE lower(email) NOT IN
--   ('atirado@notaria121cdmx.com', 'mvtsistemas@notaria121cdmx.com', 'bgarcia@notaria121cdmx.com'));

COMMIT;

-- Revisión: deben salir las 3 filas, ninguna con "FALTA CREAR EN AUTH".
SELECT v.email,
       COALESCE(p.role::text, 'FALTA CREAR EN AUTH') AS rol,
       p.full_name, p.active
FROM (VALUES ('atirado@notaria121cdmx.com'), ('mvtsistemas@notaria121cdmx.com'), ('bgarcia@notaria121cdmx.com')) AS v(email)
LEFT JOIN auth.users u ON lower(u.email) = v.email
LEFT JOIN profiles p ON p.user_id = u.id;
