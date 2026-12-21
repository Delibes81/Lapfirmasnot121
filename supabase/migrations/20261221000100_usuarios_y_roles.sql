-- =====================================================================
-- Usuarios con rol: administradores de sistemas y recepción.
-- Las cuentas viven en Supabase Auth; aquí solo se guarda su rol.
-- =====================================================================

DO $$ BEGIN
  CREATE TYPE app_role AS ENUM ('admin_sistemas', 'recepcion');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS profiles (
  user_id    uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name  text NOT NULL,
  role       app_role NOT NULL,
  active     boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Hoy cualquier cuenta con sesión es administrador. Para no dejar a nadie fuera,
-- las cuentas que ya existen quedan como admin_sistemas; después se ajusta en "Usuarios".
INSERT INTO profiles (user_id, full_name, role)
SELECT u.id, COALESCE(NULLIF(u.raw_user_meta_data->>'full_name', ''), u.email, 'Administrador'), 'admin_sistemas'
FROM auth.users u
ON CONFLICT (user_id) DO NOTHING;

-- ---------- ayudantes para las políticas ----------
CREATE OR REPLACE FUNCTION current_app_role() RETURNS app_role
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM profiles WHERE user_id = auth.uid() AND active
$$;

CREATE OR REPLACE FUNCTION is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(current_app_role() = 'admin_sistemas', false)
$$;

CREATE OR REPLACE FUNCTION is_staff() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT current_app_role() IS NOT NULL
$$;

CREATE OR REPLACE FUNCTION require_admin() RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Solo un administrador de sistemas puede hacer esto' USING ERRCODE = '42501';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION require_staff() RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT is_staff() THEN
    RAISE EXCEPTION 'Tu cuenta no tiene un rol asignado' USING ERRCODE = '42501';
  END IF;
END;
$$;

-- ---------- administración de usuarios ----------
-- Lista todas las cuentas de Auth con su rol (las que aún no tienen rol salen con role = NULL).
CREATE OR REPLACE FUNCTION list_users()
RETURNS TABLE (user_id uuid, email text, full_name text, role app_role, active boolean,
               last_sign_in_at timestamptz, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  RETURN QUERY
    SELECT u.id, u.email::text, p.full_name, p.role, COALESCE(p.active, false),
           u.last_sign_in_at, u.created_at
    FROM auth.users u LEFT JOIN profiles p ON p.user_id = u.id
    ORDER BY p.role NULLS LAST, p.full_name, u.email;
END;
$$;

-- Asigna o cambia el rol de una cuenta. No permite quedarse sin administradores activos.
CREATE OR REPLACE FUNCTION set_user_role(p_user uuid, p_full_name text, p_role app_role, p_active boolean DEFAULT true)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user) THEN
    RAISE EXCEPTION 'La cuenta no existe';
  END IF;
  IF COALESCE(trim(p_full_name), '') = '' THEN
    RAISE EXCEPTION 'Falta el nombre';
  END IF;

  INSERT INTO profiles (user_id, full_name, role, active)
  VALUES (p_user, trim(p_full_name), p_role, p_active)
  ON CONFLICT (user_id) DO UPDATE
    SET full_name = EXCLUDED.full_name, role = EXCLUDED.role, active = EXCLUDED.active;

  IF NOT EXISTS (SELECT 1 FROM profiles WHERE role = 'admin_sistemas' AND active) THEN
    RAISE EXCEPTION 'Debe quedar al menos un administrador de sistemas activo';
  END IF;
END;
$$;
