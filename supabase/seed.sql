-- =====================================================================
-- DATOS DE PRUEBA SOLO PARA EL SUPABASE LOCAL (`pnpm db:reset`).
-- `supabase db push` NO aplica este archivo a producción.
-- Las cuentas usan la contraseña local `prueba-local-121`; no existen en producción.
-- =====================================================================

-- ---------- Cuentas: 2 de Sistemas y 2 de Recepción ----------
DO $$
DECLARE
  u record;
BEGIN
  FOR u IN SELECT * FROM (VALUES
    ('00000000-0000-4000-a000-000000000001'::uuid, 'sistemas1@notaria.local', 'Alejandro T.', 'admin_sistemas'::app_role),
    ('00000000-0000-4000-a000-000000000002'::uuid, 'sistemas2@notaria.local', 'Brenda S.',    'admin_sistemas'::app_role),
    ('00000000-0000-4000-a000-000000000003'::uuid, 'recepcion1@notaria.local', 'Mariana R.',  'recepcion'::app_role),
    ('00000000-0000-4000-a000-000000000004'::uuid, 'recepcion2@notaria.local', 'Lucía P.',    'recepcion'::app_role)
  ) AS t(id, email, full_name, role)
  LOOP
    INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                            raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                            confirmation_token, email_change, email_change_token_new, recovery_token)
    VALUES ('00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
            extensions.crypt('prueba-local-121', extensions.gen_salt('bf')), now(),
            '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', u.full_name),
            now(), now(), '', '', '', '');
    INSERT INTO auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    VALUES (gen_random_uuid(), u.id, u.id::text, jsonb_build_object('sub', u.id::text, 'email', u.email),
            'email', now(), now(), now());
    INSERT INTO profiles (user_id, full_name, role) VALUES (u.id, u.full_name, u.role);
  END LOOP;
END $$;

-- ---------- Laptops: 8 de sala y 5 de firmas a calle ----------
INSERT INTO laptops (id, name, brand, model, serial_number, pool, is_public) VALUES
  ('LAP-S03', 'Sala 3',  'Dell', 'Latitude 5440', 'SN-S03-7781', 'sala', true),
  ('LAP-S04', 'Sala 4',  'Dell', 'Latitude 5440', 'SN-S04-7782', 'sala', true),
  ('LAP-S05', 'Sala 5',  'Dell', 'Latitude 5440', 'SN-S05-7783', 'sala', true),
  ('LAP-S06', 'Sala 6',  'HP',   'ProBook 440',   'SN-S06-1201', 'sala', true),
  ('LAP-S07', 'Sala 7',  'HP',   'ProBook 440',   'SN-S07-1202', 'sala', true),
  ('LAP-S08', 'Sala 8',  'HP',   'ProBook 440',   'SN-S08-1203', 'sala', true),
  ('LAP-S09', 'Sala 9',  'Lenovo', 'ThinkPad E14', 'SN-S09-4410', 'sala', true),
  ('LAP-S11', 'Sala 11', 'Lenovo', 'ThinkPad E14', 'SN-S11-4411', 'sala', true),
  ('CAL-01', 'Calle 1', 'Dell', 'Vostro 7000', 'HK5ZMKG3', 'calle', true),
  ('CAL-02', 'Calle 2', 'Dell', 'Vostro 7000', 'CNY4KG3',  'calle', true),
  ('CAL-03', 'Calle 3', 'Dell', 'Vostro 7000', '67CZKW2',  'calle', true),
  ('CAL-04', 'Calle 4', 'HP',   'EliteBook 840', 'CAL4-99812', 'calle', true),
  ('CAL-05', 'Calle 5', 'HP',   'EliteBook 840', 'CAL5-99813', 'calle', true);

UPDATE rooms r SET laptop_id = 'LAP-S' || lpad(r.number::text, 2, '0');

-- ---------- Lectores ----------
INSERT INTO biometric_devices (serial_number, laptop_id, status) VALUES
  ('BIO-3301', 'LAP-S03', 'activo'),
  ('BIO-3302', 'LAP-S04', 'activo'),
  ('BIO-3303', 'LAP-S05', 'activo'),
  ('BIO-3304', 'LAP-S06', 'activo'),
  ('BIO-3305', 'LAP-S07', 'activo'),
  ('BIO-3307', 'LAP-S09', 'activo'),
  ('BIO-3308', 'LAP-S11', 'activo'),
  ('BIO-5501', 'CAL-01', 'activo'),
  ('BIO-5502', 'CAL-02', 'activo'),
  ('BIO-5503', 'CAL-03', 'activo'),
  ('BIO-5504', 'CAL-04', 'activo'),
  ('BIO-5505', 'CAL-05', 'activo'),
  ('BIO-9001', NULL, 'activo');   -- de repuesto, sin laptop
UPDATE laptops l SET default_biometric = d.serial_number FROM biometric_devices d WHERE d.laptop_id = l.id;

-- ---------- Personas (abogados y asistentes del Organigrama 2026; pasantes de ejemplo) ----------
INSERT INTO lawyers (name, detail) VALUES
  ('Lic. Beatriz Berenice Rodríguez San Juan', 'Abogada revisora'),
  ('Raúl Calzada Munive', 'Abogado revisor · equipo Lic. Rodríguez San Juan'),
  ('José Andres Barrientos Domínguez', 'Abogado revisor · equipo Lic. Rodríguez San Juan'),
  ('Lic. Luis Arturo Aguilar Sosa', 'Abogado'),
  ('Lic. Rafael Ángeles Granillo', 'Abogado'),
  ('Lic. Víctor Luis Medina Anguiano', 'Abogado'),
  ('Lic. Jorge Alejandro Ramírez Coria', 'Abogado'),
  ('Lic. Humberto Alejandro Montes Tajonar', 'Abogado'),
  ('Lic. Luis Alberto Cruz Manjarrez Loza', 'Abogado'),
  ('Lic. Cesar Armando Rocha Arreola', 'Abogado'),
  ('Lic. Andrea Saraí Suárez Bermudez', 'Abogada'),
  ('Lic. Edgar Sánchez Magallán González', 'Abogado'),
  ('Lic. Iván Ramírez Martínez', 'Abogado'),
  ('Lic. Guadalupe Cruz Vicencio', 'Abogada'),
  ('Lic. Juan Manuel Villagómez Videgaray', 'Abogado'),
  ('Lic. Juan Francisco Morán Bracamontes', 'Abogado'),
  ('Lic. Melissa Ortiz Morales', 'Abogada'),
  ('Lic. Dulce María Gómez Moyotl', 'Abogada'),
  ('Lic. Neftalí Gracida Rescalvo', 'Abogado'),
  ('Lic. Adán Didier Moctezuma Maldonado', 'Abogado'),
  ('Lic. Jesús Fernando Martínez García', 'Abogado'),
  ('Lic. Luis Antonio Meneses García', 'Abogado'),
  ('Lic. Aarón Miguel Martínez Mora', 'Abogado'),
  ('Claudia Carapia Tenorio', 'Abogada')
ON CONFLICT (name) DO NOTHING;

INSERT INTO asistentes (name, detail) VALUES
  ('Alfredo Ortíz Maldonado', 'Asist. A · equipo Lic. Rocha Arreola'),
  ('Alma Isabel Cortés Martínez', 'Asist. A · equipo Lic. Cruz Vicencio'),
  ('Alma Nohemí Flores Najera', 'Asist. B · equipo Lic. Rocha Arreola'),
  ('Almary Odaliz Gabriela Vázquez Vázquez', 'Asist. · equipo Lic. Gracida'),
  ('Araceli Vega Jiménez', 'Asist. B · equipo Lic. Ángeles Granillo'),
  ('Armando Gómez Vilchis', 'Asistente A del notario'),
  ('Athziri Elena Ortega Gaytán', 'Asist. · equipo Lic. Martínez García'),
  ('Bryan Eduardo Lara Lira', 'Asistente A del notario'),
  ('Camila Barbeyto Arambula', 'Asist. B · equipo Lic. Sánchez Magallán'),
  ('Carlos Enrique Oropeza Mendoza', 'Asist. B · equipo Bryan Eduardo Lara Lira'),
  ('Cinthia Grisselle Baez Bolaños', 'Asist. A · equipo Lic. Cruz Manjarrez Loza'),
  ('Claudia Navarrete Pineda', 'Asist. B · equipo Lic. Rocha Arreola'),
  ('Cynthia Canseco Salcedo', 'Asist. A · equipo Lic. Sánchez Magallán'),
  ('Daniela Gómez Vilchis', 'Asist. B · equipo Armando Gómez Vilchis'),
  ('Diana Alejandra Aguario Carranza', 'Asist. A · equipo Lic. Morán'),
  ('Diana Paola García Torres', 'Asist. A · equipo Lic. Iván Ramírez'),
  ('Elba Daniela González Arroyo', 'Asist. · equipo Lic. Suárez Bermudez'),
  ('Elizabeth Bautista Sánchez', 'Asist. A · equipo Lic. Moctezuma'),
  ('Erik Sebastián Patiño Arana', 'Asist. B · equipo Lic. Ramírez Coria'),
  ('Fernanda Sofía Campos', 'Asist. B · equipo Lic. Medina Anguiano'),
  ('Gabriela Vianney Gaspar Lazcano', 'Asist. A · equipo Lic. Gracida'),
  ('Geovanny Alexander Mata Mata', 'Asist. A · equipo Lic. Moctezuma'),
  ('Guadalupe Sánchez Ramírez', 'Asist. A · equipo Lic. Ramírez Coria'),
  ('Heber Ortega Encarnación', 'Asist. A · equipo Lic. Aguilar Sosa'),
  ('Heireri Yuritzin García Martínez', 'Asist. · equipo Lic. Villagómez'),
  ('Itzel Yareni Tovar Flores', 'Asist. A · equipo Lic. Martínez García'),
  ('Iván Rodriguez González', 'Asist. A · equipo Lic. Gómez Moyotl'),
  ('Jannet Delgado Solis', 'Asistente del notario'),
  ('Jessica Cristina Bravo Cazares', 'Asistente del notario · Asist. B equipo Lic. Cruz Vicencio'),
  ('Jesús García Zúñiga', 'Asist. B · equipo Lic. Ángeles Granillo'),
  ('Jesús Mateo Hernández Ortiz', 'Asist. B · equipo Lic. Moctezuma'),
  ('José Angel de la Cruz Fabian', 'Asist. · equipo Lic. Suárez Bermudez'),
  ('Juana Jazmin Valadés Rodríguez', 'Asist. A · equipo Lic. Cruz Manjarrez Loza'),
  ('Karen Jaqueline Tovar', 'Asist. A · equipo Lic. Martínez Mora'),
  ('Karla Jared Díaz Covarrubias', 'Asist. A · equipo Lic. Montes Tajonar'),
  ('Lic. Elizabeth Lara Alejo', 'Asistente AMA · Secretaría'),
  ('Luis Martín Valencia Martínez', 'Asist. A · equipo Lic. Ramírez Coria'),
  ('Manuel Valle Roldán', 'Asist. B · equipo Lic. Ángeles Granillo'),
  ('Mariana de la Luz García Durán', 'Asistente del notario'),
  ('Miriam Adriana Martínez Aguirre', 'Asist. A · equipo Lic. Cruz Manjarrez Loza'),
  ('Nallely Acosta Castillo', 'Asist. A · equipo Lic. Medina Anguiano'),
  ('Renato Toledo Rendón', 'Asistente A del notario'),
  ('Samantha Ileana Trillo', 'Asist. A · equipo Lic. Meneses'),
  ('Valeria Elena Martínez Villatoro', 'Asist. B · equipo Lic. Iván Ramírez'),
  ('Vanessa Janely Solis Toscano', 'Asist. B · equipo Lic. Montes Tajonar'),
  ('Vanessa Samantha Martínez Elizondo', 'Asist. · equipo Lic. Ortiz Morales'),
  ('Víctor Najera Martínez', 'Asist. A · equipo Lic. Martínez Mora'),
  ('Yael Areli Quiroz Morales', 'Asist. · equipo Lic. Suárez Bermudez')
ON CONFLICT (name) DO NOTHING;

INSERT INTO pasantes (name) VALUES
  ('Daniela Ruiz'),
  ('Jorge Méndez'),
  ('Sofía Lara'),
  ('Iván Vega'),
  ('Paola Núñez'),
  ('Ricardo Soto');

