-- Pruebas de permisos y flujos (pgTAP). Corre con: pnpm db:test
-- Usa los datos de supabase/seed.sql. Todo se revierte al final.
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(50);

CREATE OR REPLACE FUNCTION pg_temp.as_user(p uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('role', 'authenticated', true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
END $$;
CREATE OR REPLACE FUNCTION pg_temp.as_anon() RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('role', 'anon', true);
  PERFORM set_config('request.jwt.claims', '{"role":"anon"}', true);
END $$;
CREATE OR REPLACE FUNCTION pg_temp.as_postgres() RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('role', 'postgres', true);
  PERFORM set_config('request.jwt.claims', '', true);
END $$;

-- IDs del seed
\set admin    '\'00000000-0000-4000-a000-000000000001\''
\set admin2   '\'00000000-0000-4000-a000-000000000002\''
\set recep    '\'00000000-0000-4000-a000-000000000003\''

-- ============ Sin sesión ============
SELECT pg_temp.as_anon();
SELECT throws_ok($$ SELECT * FROM laptops $$, '42501', NULL, 'anon no lee la tabla laptops');
SELECT throws_ok($$ SELECT * FROM assignments $$, '42501', NULL, 'anon no lee assignments');
SELECT throws_ok($$ SELECT * FROM lawyers $$, '42501', NULL, 'anon no lee lawyers');
SELECT throws_ok($$ UPDATE laptop_requests SET status = 'aprobada' $$, '42501', NULL, 'anon no aprueba solicitudes');
SELECT is((SELECT count(*)::int FROM public_laptops), 13, 'anon ve la vista pública (13 laptops)');
SELECT ok((SELECT count(*) FROM public_lawyer_names) = 24, 'anon ve los nombres de abogados');
SELECT lives_ok($$ INSERT INTO laptop_requests (applicant_name, lawyer_name, reason, requested_laptop_id)
                   VALUES ('Prueba', 'Lic. X', 'firma', 'CAL-02') $$, 'anon crea una solicitud pendiente');
SELECT throws_ok($$ INSERT INTO laptop_requests (applicant_name, lawyer_name, reason, requested_laptop_id, status)
                    VALUES ('Prueba', 'Lic. X', 'firma', 'CAL-02', 'aprobada') $$, '42501', NULL,
                 'anon no puede crear una solicitud ya aprobada');
SELECT throws_ok($$ SELECT deliver_room_laptop((SELECT id FROM rooms LIMIT 1), 'pasante', gen_random_uuid(), 'fe_hechos') $$,
                 '42501', NULL, 'anon no llama funciones');

-- ============ Recepción ============
SELECT pg_temp.as_user(:recep);
SELECT is(current_app_role()::text, 'recepcion', 'el rol de recepción se reconoce');
SELECT is((SELECT count(*)::int FROM laptops), 8, 'recepción ve solo las 8 laptops de sala');
SELECT is((SELECT count(*)::int FROM laptops WHERE pool = 'calle'), 0, 'recepción no ve las de calle');
SELECT is((SELECT count(*)::int FROM biometric_devices), 7, 'recepción ve solo lectores de laptops de sala');
SELECT is((SELECT count(*)::int FROM assignments), 0, 'recepción no ve el historial de calle');
SELECT is((SELECT count(*)::int FROM rooms), 8, 'recepción ve las 8 salas');
SELECT ok((SELECT count(*) FROM asistentes) = 48, 'recepción ve los asistentes');
SELECT is((SELECT count(*)::int FROM profiles), 1, 'recepción solo ve su propio perfil');

UPDATE laptops SET condition = 'baja' WHERE id = 'LAP-S03';
SELECT is((SELECT condition::text FROM laptops WHERE id = 'LAP-S03'), 'disponible', 'recepción no puede cambiar laptops directo');
SELECT throws_ok($$ INSERT INTO incidents (laptop_id, category, description) VALUES ('LAP-S03','otra','x') $$,
                 '42501', NULL, 'recepción no inserta fallas directo');
SELECT throws_ok($$ SELECT list_users() $$, '42501', NULL, 'recepción no administra usuarios');
SELECT throws_ok($$ SELECT send_to_lab('LAP-S06', 'x') $$, '42501', NULL, 'recepción no envía a laboratorio');

-- Entrega con biométrico
SELECT lives_ok($$ SELECT deliver_room_laptop((SELECT id FROM rooms WHERE number = 3), 'pasante',
                   (SELECT id FROM pasantes ORDER BY name LIMIT 1), 'biometrico_ine') $$, 'recepción entrega Sala 3 con biométrico');
SELECT is((SELECT condition::text FROM laptops WHERE id = 'LAP-S03'), 'entregada', 'la laptop queda entregada');
SELECT ok((SELECT device_id IS NOT NULL FROM room_loans WHERE laptop_id = 'LAP-S03' AND received_at IS NULL), 'se registra el lector usado');
SELECT throws_like($$ SELECT deliver_room_laptop((SELECT id FROM rooms WHERE number = 3), 'pasante',
                     (SELECT id FROM pasantes ORDER BY name LIMIT 1), 'fe_hechos') $$, '%no está disponible%',
                   'no se puede entregar dos veces');
-- Sala 8 no tiene lector: biométrico no, fe de hechos sí
SELECT throws_like($$ SELECT deliver_room_laptop((SELECT id FROM rooms WHERE number = 8), 'abogado',
                     (SELECT id FROM lawyers ORDER BY name LIMIT 1), 'biometrico_ine') $$, '%solo se puede entregar para fe de hechos%',
                   'sin lector activo no hay entrega biométrica');
SELECT lives_ok($$ SELECT deliver_room_laptop((SELECT id FROM rooms WHERE number = 8), 'abogado',
                   (SELECT id FROM lawyers ORDER BY name LIMIT 1), 'fe_hechos') $$, 'sin lector sí se entrega para fe de hechos');
-- La vista pública de salas refleja las entregas (sin sesión)
SELECT pg_temp.as_anon();
SELECT is((SELECT count(*)::int FROM public_rooms), 8, 'anon ve las 8 salas');
SELECT is((SELECT estado FROM public_rooms WHERE number = 3), 'en_uso', 'Sala 3 aparece en uso');
SELECT ok((SELECT borrower_name IS NOT NULL AND delivered_at IS NOT NULL FROM public_rooms WHERE number = 3), 'con nombre y hora de entrega');
SELECT is((SELECT estado FROM public_rooms WHERE number = 4), 'disponible', 'Sala 4 aparece disponible');
SELECT pg_temp.as_user(:recep);
-- Falla reportada por recepción
SELECT lives_ok($$ SELECT report_incident('LAP-S03', NULL, 'usb', 'No reconoce la USB', true) $$, 'recepción reporta falla de sala');
SELECT throws_ok($$ SELECT report_incident('CAL-01', NULL, 'usb', 'x', false) $$, '42501', NULL,
                 'recepción no reporta fallas de laptops de calle');
-- Recibir: como tiene falla que bloquea, queda con falla
SELECT lives_ok($$ SELECT receive_room_laptop((SELECT id FROM room_loans WHERE laptop_id = 'LAP-S03' AND received_at IS NULL)) $$,
                'recepción recibe la laptop');
SELECT is((SELECT condition::text FROM laptops WHERE id = 'LAP-S03'), 'con_falla', 'al recibirla queda con falla');

-- ============ Sistemas ============
SELECT pg_temp.as_user(:admin);
SELECT is((SELECT count(*)::int FROM laptops), 13, 'Sistemas ve las 13 laptops');
-- Resolver la falla => vuelve a estar disponible
SELECT lives_ok($$ SELECT set_incident_status((SELECT id FROM incidents WHERE laptop_id = 'LAP-S03'), 'resuelta', 'Se cambió el puerto') $$,
                'Sistemas resuelve la falla');
SELECT is((SELECT condition::text FROM laptops WHERE id = 'LAP-S03'), 'disponible', 'la laptop vuelve a estar disponible');
-- Laboratorio: la sala queda sin laptop y no hay temporal
SELECT lives_ok($$ SELECT send_to_lab('LAP-S06', 'Pantalla parpadea', 'Proveedor X') $$, 'Sistemas envía a laboratorio');
SELECT throws_like($$ SELECT deliver_room_laptop((SELECT id FROM rooms WHERE number = 6), 'pasante',
                     (SELECT id FROM pasantes LIMIT 1), 'fe_hechos') $$, '%no está disponible (laboratorio)%',
                   'la sala queda sin laptop mientras está en laboratorio');
SELECT throws_like($$ SELECT set_room_laptop((SELECT id FROM rooms WHERE number = 6), 'CAL-04') $$, '%no se asignan laptops temporales%',
                   'no se puede poner una laptop temporal');
SELECT lives_ok($$ SELECT return_from_lab((SELECT id FROM lab_visits WHERE laptop_id = 'LAP-S06'), 'Se cambió el cable flex') $$,
                'regresa de laboratorio');
-- Lector en reemplazo: solo fe de hechos hasta que llegue el nuevo
SELECT lives_ok($$ SELECT mark_reader_for_replacement((SELECT id FROM biometric_devices WHERE serial_number = 'BIO-3305'), 'No captura') $$,
                'lector marcado para reemplazo');
SELECT throws_like($$ SELECT deliver_room_laptop((SELECT id FROM rooms WHERE number = 7), 'pasante',
                     (SELECT id FROM pasantes LIMIT 1), 'biometrico_ine') $$, '%solo se puede entregar para fe de hechos%',
                   'con lector en reemplazo no hay entrega biométrica');
SELECT lives_ok($$ SELECT install_reader('LAP-S07', (SELECT id FROM biometric_devices WHERE serial_number = 'BIO-9001')) $$,
                'se instala el lector nuevo');
SELECT is((SELECT status::text FROM biometric_devices WHERE serial_number = 'BIO-3305'), 'baja', 'el viejo pasa a baja');
SELECT is((SELECT replaces_id FROM biometric_devices WHERE serial_number = 'BIO-9001'),
          (SELECT id FROM biometric_devices WHERE serial_number = 'BIO-3305'), 'el nuevo dice a cuál reemplazó');
-- Colegio exige folio
SELECT throws_like($$ SELECT report_reader_to_colegio((SELECT id FROM biometric_devices WHERE serial_number = 'BIO-3301'), current_date, '') $$,
                   '%folio%', 'reportar al Colegio pide folio');
-- No quedarse sin administradores
SELECT lives_ok($$ SELECT set_user_role('00000000-0000-4000-a000-000000000002', 'Brenda S.', 'recepcion') $$, 'se puede cambiar de rol a un admin si queda otro');
SELECT throws_like($$ SELECT set_user_role('00000000-0000-4000-a000-000000000001', 'Alejandro T.', 'recepcion') $$, '%al menos un administrador%',
                   'no se puede quitar al último administrador');

SELECT pg_temp.as_postgres();
SELECT * FROM finish();
ROLLBACK;
