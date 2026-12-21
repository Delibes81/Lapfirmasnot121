-- =====================================================================
-- Funciones (RPC). Cada una valida el rol y hace todos sus cambios en una
-- sola transacción: si algo falla, no queda nada a medias.
-- Recepción solo puede escribir a través de deliver_room_laptop,
-- receive_room_laptop y report_incident (y solo sobre laptops de sala).
-- =====================================================================

-- ---------- Recepción ----------
CREATE OR REPLACE FUNCTION deliver_room_laptop(
  p_room uuid, p_kind borrower_kind, p_person uuid, p_signature signature_type, p_notes text DEFAULT NULL)
RETURNS bigint
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_room   rooms%ROWTYPE;
  v_laptop laptops%ROWTYPE;
  v_reader uuid;
  v_name   text;
  v_id     bigint;
BEGIN
  PERFORM require_staff();

  SELECT * INTO v_room FROM rooms WHERE id = p_room;
  IF NOT FOUND THEN RAISE EXCEPTION 'La sala no existe'; END IF;
  IF v_room.laptop_id IS NULL THEN RAISE EXCEPTION '% no tiene laptop asignada', v_room.name; END IF;

  SELECT * INTO v_laptop FROM laptops WHERE id = v_room.laptop_id FOR UPDATE;
  IF v_laptop.pool <> 'sala' THEN RAISE EXCEPTION 'La laptop no es de sala'; END IF;
  IF v_laptop.condition <> 'disponible' THEN
    RAISE EXCEPTION 'La laptop de % no está disponible (%)', v_room.name, replace(v_laptop.condition::text, '_', ' ');
  END IF;

  IF p_signature = 'biometrico_ine' THEN
    SELECT id INTO v_reader FROM biometric_devices WHERE laptop_id = v_laptop.id AND status = 'activo';
    IF v_reader IS NULL THEN
      RAISE EXCEPTION 'La laptop de % no tiene lector activo: solo se puede entregar para fe de hechos', v_room.name;
    END IF;
  END IF;

  IF p_kind = 'pasante' THEN SELECT name INTO v_name FROM pasantes WHERE id = p_person;
  ELSIF p_kind = 'asistente' THEN SELECT name INTO v_name FROM asistentes WHERE id = p_person AND active;
  ELSE SELECT name INTO v_name FROM lawyers WHERE id = p_person;
  END IF;
  IF v_name IS NULL THEN RAISE EXCEPTION 'No se encontró a la persona'; END IF;

  INSERT INTO room_loans (room_id, laptop_id, borrower_kind, pasante_id, asistente_id, lawyer_id,
                          borrower_name, signature, device_id, notes)
  VALUES (p_room, v_laptop.id, p_kind,
          CASE WHEN p_kind = 'pasante' THEN p_person END,
          CASE WHEN p_kind = 'asistente' THEN p_person END,
          CASE WHEN p_kind = 'abogado' THEN p_person END,
          v_name, p_signature, v_reader, NULLIF(trim(p_notes), ''))
  RETURNING id INTO v_id;

  UPDATE laptops SET condition = 'entregada' WHERE id = v_laptop.id;
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION receive_room_laptop(p_loan bigint, p_notes text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_loan room_loans%ROWTYPE;
BEGIN
  PERFORM require_staff();
  SELECT * INTO v_loan FROM room_loans WHERE id = p_loan FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'El préstamo no existe'; END IF;
  IF v_loan.received_at IS NOT NULL THEN RAISE EXCEPTION 'Esa laptop ya se había recibido'; END IF;

  UPDATE room_loans
     SET received_at = now(), received_by = auth.uid(),
         notes = CASE WHEN NULLIF(trim(p_notes), '') IS NULL THEN notes
                      ELSE concat_ws(E'\n', notes, 'Al recibir: ' || trim(p_notes)) END
   WHERE id = p_loan;

  -- Si mientras estaba prestada se reportó una falla que impide usarla, queda con falla.
  UPDATE laptops SET condition = CASE
      WHEN EXISTS (SELECT 1 FROM incidents i WHERE i.laptop_id = v_loan.laptop_id
                   AND i.blocks_use AND i.status <> 'resuelta') THEN 'con_falla'::laptop_condition
      ELSE 'disponible'::laptop_condition END
   WHERE id = v_loan.laptop_id AND condition = 'entregada';
END;
$$;

-- ---------- Fallas ----------
CREATE OR REPLACE FUNCTION report_incident(
  p_laptop text, p_device uuid, p_category text, p_description text, p_blocks_use boolean DEFAULT false)
RETURNS bigint
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_laptop text := NULLIF(trim(p_laptop), '');
  v_pool   laptop_pool;
  v_id     bigint;
BEGIN
  PERFORM require_staff();
  IF v_laptop IS NULL AND p_device IS NULL THEN RAISE EXCEPTION 'Indica la laptop o el lector'; END IF;

  -- Si solo se indica el lector, la falla se liga también a su laptop.
  IF v_laptop IS NULL THEN
    SELECT laptop_id INTO v_laptop FROM biometric_devices WHERE id = p_device;
  ELSIF p_device IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM biometric_devices WHERE id = p_device AND laptop_id = v_laptop) THEN
    RAISE EXCEPTION 'Ese lector no está ligado a esa laptop';
  END IF;

  IF v_laptop IS NOT NULL THEN
    SELECT pool INTO v_pool FROM laptops WHERE id = v_laptop;
    IF NOT FOUND THEN RAISE EXCEPTION 'La laptop no existe'; END IF;
  END IF;
  IF NOT is_admin() AND COALESCE(v_pool, 'calle') <> 'sala' THEN
    RAISE EXCEPTION 'Recepción solo puede reportar fallas de laptops de sala' USING ERRCODE = '42501';
  END IF;

  INSERT INTO incidents (laptop_id, device_id, category, description, blocks_use)
  VALUES (v_laptop, p_device, p_category, trim(p_description), COALESCE(p_blocks_use, false))
  RETURNING id INTO v_id;

  IF p_blocks_use THEN
    IF p_device IS NOT NULL THEN
      UPDATE biometric_devices SET status = 'con_falla' WHERE id = p_device AND status = 'activo';
    ELSE
      -- Si está prestada o en la calle, pasa a "con falla" cuando la regresen.
      UPDATE laptops SET condition = 'con_falla' WHERE id = v_laptop AND condition = 'disponible';
    END IF;
  END IF;
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION set_incident_status(p_incident bigint, p_status incident_status, p_resolution text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v incidents%ROWTYPE;
BEGIN
  PERFORM require_admin();
  SELECT * INTO v FROM incidents WHERE id = p_incident FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'La falla no existe'; END IF;
  IF p_status = 'resuelta' AND COALESCE(trim(p_resolution), '') = '' THEN
    RAISE EXCEPTION 'Escribe qué se hizo para resolverla';
  END IF;

  UPDATE incidents SET
    status = p_status,
    resolution = COALESCE(NULLIF(trim(p_resolution), ''), resolution),
    resolved_at = CASE WHEN p_status = 'resuelta' THEN now() END,
    resolved_by = CASE WHEN p_status = 'resuelta' THEN auth.uid() END
  WHERE id = p_incident;

  IF p_status = 'resuelta' THEN
    -- Sin otras fallas abiertas que impidan usarla, la laptop/lector vuelve a estar disponible.
    IF v.laptop_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM incidents WHERE laptop_id = v.laptop_id AND blocks_use AND status <> 'resuelta'
          AND (device_id IS NULL)) THEN
      UPDATE laptops SET condition = 'disponible' WHERE id = v.laptop_id AND condition = 'con_falla';
    END IF;
    IF v.device_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM incidents WHERE device_id = v.device_id AND blocks_use AND status <> 'resuelta') THEN
      UPDATE biometric_devices SET status = 'activo' WHERE id = v.device_id AND status = 'con_falla';
    END IF;
  END IF;
END;
$$;

-- ---------- Mantenimiento de los viernes ----------
CREATE OR REPLACE FUNCTION save_maintenance_check(
  p_laptop text, p_check_date date, p_battery battery_health, p_battery_pct smallint,
  p_usb port_status, p_notes text DEFAULT NULL)
RETURNS bigint
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id bigint;
BEGIN
  PERFORM require_admin();
  INSERT INTO maintenance_checks (laptop_id, check_date, battery, battery_pct, usb, notes)
  VALUES (p_laptop, p_check_date, p_battery, p_battery_pct, p_usb, NULLIF(trim(p_notes), ''))
  ON CONFLICT (laptop_id, check_date) DO UPDATE
    SET battery = EXCLUDED.battery, battery_pct = EXCLUDED.battery_pct, usb = EXCLUDED.usb,
        notes = EXCLUDED.notes, performed_by = auth.uid()
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

-- ---------- Laboratorio ----------
CREATE OR REPLACE FUNCTION send_to_lab(
  p_laptop text, p_reason text, p_provider text DEFAULT NULL, p_expected_back date DEFAULT NULL,
  p_reader_kept boolean DEFAULT false, p_maintenance bigint DEFAULT NULL, p_incident bigint DEFAULT NULL)
RETURNS bigint
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_cond laptop_condition; v_id bigint;
BEGIN
  PERFORM require_admin();
  SELECT condition INTO v_cond FROM laptops WHERE id = p_laptop FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'La laptop no existe'; END IF;
  IF v_cond IN ('entregada', 'en_calle') THEN RAISE EXCEPTION 'Primero hay que recibir la laptop'; END IF;
  IF v_cond IN ('laboratorio', 'baja') THEN RAISE EXCEPTION 'La laptop ya está en %', v_cond; END IF;

  INSERT INTO lab_visits (laptop_id, reason, provider, expected_back, reader_kept, maintenance_id, incident_id)
  VALUES (p_laptop, trim(p_reason), NULLIF(trim(p_provider), ''), p_expected_back,
          COALESCE(p_reader_kept, false), p_maintenance, p_incident)
  RETURNING id INTO v_id;

  UPDATE laptops SET condition = 'laboratorio' WHERE id = p_laptop;
  UPDATE incidents SET status = 'enviada_laboratorio'
   WHERE status <> 'resuelta' AND (id = p_incident OR (p_incident IS NULL AND laptop_id = p_laptop AND device_id IS NULL));
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION return_from_lab(p_visit bigint, p_result text, p_fixed boolean DEFAULT true)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v lab_visits%ROWTYPE;
BEGIN
  PERFORM require_admin();
  SELECT * INTO v FROM lab_visits WHERE id = p_visit FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'El envío no existe'; END IF;
  IF v.returned_at IS NOT NULL THEN RAISE EXCEPTION 'Esa laptop ya regresó'; END IF;
  IF COALESCE(trim(p_result), '') = '' THEN RAISE EXCEPTION 'Escribe qué le hicieron'; END IF;

  UPDATE lab_visits SET returned_at = now(), returned_by = auth.uid(), result = trim(p_result) WHERE id = p_visit;

  IF p_fixed THEN
    UPDATE incidents SET status = 'resuelta', resolution = 'Laboratorio: ' || trim(p_result),
           resolved_at = now(), resolved_by = auth.uid()
     WHERE status = 'enviada_laboratorio' AND laptop_id = v.laptop_id AND device_id IS NULL;
    UPDATE laptops SET condition = 'disponible' WHERE id = v.laptop_id;
  ELSE
    UPDATE incidents SET status = 'abierta' WHERE status = 'enviada_laboratorio' AND laptop_id = v.laptop_id;
    UPDATE laptops SET condition = 'con_falla' WHERE id = v.laptop_id;
  END IF;
END;
$$;

-- ---------- Lectores ----------
CREATE OR REPLACE FUNCTION report_reader_to_colegio(p_device uuid, p_date date, p_folio text, p_notes text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  IF COALESCE(trim(p_folio), '') = '' OR p_date IS NULL THEN RAISE EXCEPTION 'Faltan la fecha y el folio del Colegio'; END IF;
  UPDATE biometric_devices
     SET status = 'reportado_colegio', colegio_date = p_date, colegio_folio = trim(p_folio),
         notes = COALESCE(NULLIF(trim(p_notes), ''), notes)
   WHERE id = p_device AND status <> 'baja';
  IF NOT FOUND THEN RAISE EXCEPTION 'El lector no existe o ya está dado de baja'; END IF;
  UPDATE incidents SET status = 'reportada_colegio' WHERE device_id = p_device AND status <> 'resuelta';
END;
$$;

CREATE OR REPLACE FUNCTION mark_reader_for_replacement(p_device uuid, p_notes text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  UPDATE biometric_devices SET status = 'reemplazo', notes = COALESCE(NULLIF(trim(p_notes), ''), notes)
   WHERE id = p_device AND status <> 'baja';
  IF NOT FOUND THEN RAISE EXCEPTION 'El lector no existe o ya está dado de baja'; END IF;
END;
$$;

CREATE OR REPLACE FUNCTION set_reader_status(p_device uuid, p_status reader_status, p_notes text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  IF p_status = 'reportado_colegio' THEN RAISE EXCEPTION 'Usa "Reportar al Colegio" para capturar fecha y folio'; END IF;
  UPDATE biometric_devices SET status = p_status,
         laptop_id = CASE WHEN p_status = 'baja' THEN NULL ELSE laptop_id END,
         notes = COALESCE(NULLIF(trim(p_notes), ''), notes)
   WHERE id = p_device;
  IF NOT FOUND THEN RAISE EXCEPTION 'El lector no existe'; END IF;
END;
$$;

-- Liga un lector (nuevo o libre) a una laptop. Si la laptop ya tenía un lector vivo, ese pasa a baja.
CREATE OR REPLACE FUNCTION install_reader(p_laptop text, p_device uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_old uuid; v_new biometric_devices%ROWTYPE;
BEGIN
  PERFORM require_admin();
  PERFORM 1 FROM laptops WHERE id = p_laptop FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'La laptop no existe'; END IF;
  SELECT * INTO v_new FROM biometric_devices WHERE id = p_device FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'El lector no existe'; END IF;
  IF v_new.status = 'baja' THEN RAISE EXCEPTION 'Ese lector está dado de baja'; END IF;
  IF v_new.laptop_id IS NOT NULL AND v_new.laptop_id <> p_laptop THEN
    RAISE EXCEPTION 'Ese lector ya está ligado a %', v_new.laptop_id;
  END IF;
  IF v_new.laptop_id = p_laptop THEN RETURN; END IF;

  SELECT id INTO v_old FROM biometric_devices WHERE laptop_id = p_laptop AND status <> 'baja' FOR UPDATE;
  IF v_old IS NOT NULL THEN
    UPDATE biometric_devices SET status = 'baja', laptop_id = NULL WHERE id = v_old;
  END IF;
  UPDATE biometric_devices SET laptop_id = p_laptop, status = 'activo', replaces_id = COALESCE(v_old, replaces_id)
   WHERE id = p_device;
  UPDATE laptops SET default_biometric = v_new.serial_number WHERE id = p_laptop;
END;
$$;

CREATE OR REPLACE FUNCTION unlink_reader(p_device uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_laptop text;
BEGIN
  PERFORM require_admin();
  UPDATE biometric_devices SET laptop_id = NULL WHERE id = p_device RETURNING laptop_id INTO v_laptop;
  UPDATE laptops l SET default_biometric = NULL
   WHERE l.default_biometric = (SELECT serial_number FROM biometric_devices WHERE id = p_device);
END;
$$;

-- ---------- Salas ----------
-- Pone (o cambia definitivamente) la laptop de una sala. Si p_retire_old, la anterior pasa a baja;
-- si no, regresa al inventario como laptop de calle.
CREATE OR REPLACE FUNCTION set_room_laptop(p_room uuid, p_laptop text, p_retire_old boolean DEFAULT false)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_room rooms%ROWTYPE; v_new laptops%ROWTYPE;
BEGIN
  PERFORM require_admin();
  SELECT * INTO v_room FROM rooms WHERE id = p_room FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'La sala no existe'; END IF;
  IF v_room.laptop_id = p_laptop THEN RETURN; END IF;

  SELECT * INTO v_new FROM laptops WHERE id = p_laptop FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'La laptop no existe'; END IF;
  IF EXISTS (SELECT 1 FROM rooms WHERE laptop_id = p_laptop) THEN
    RAISE EXCEPTION 'Esa laptop ya está en otra sala';
  END IF;
  IF v_new.condition NOT IN ('disponible', 'con_falla') THEN
    RAISE EXCEPTION 'La laptop nueva debe estar en la notaría (está %)', replace(v_new.condition::text, '_', ' ');
  END IF;

  IF v_room.laptop_id IS NOT NULL THEN
    IF EXISTS (SELECT 1 FROM room_loans WHERE laptop_id = v_room.laptop_id AND received_at IS NULL) THEN
      RAISE EXCEPTION 'La laptop actual de % está prestada: primero hay que recibirla', v_room.name;
    END IF;
    IF EXISTS (SELECT 1 FROM lab_visits WHERE laptop_id = v_room.laptop_id AND returned_at IS NULL) THEN
      RAISE EXCEPTION 'La laptop actual de % está en laboratorio: no se asignan laptops temporales', v_room.name;
    END IF;
  END IF;

  -- Soltar la anterior antes de cambiarle el grupo.
  UPDATE rooms SET laptop_id = NULL WHERE id = p_room;
  IF v_room.laptop_id IS NOT NULL THEN
    UPDATE laptops SET pool = 'calle',
           condition = CASE WHEN p_retire_old THEN 'baja'::laptop_condition ELSE condition END,
           is_public = CASE WHEN p_retire_old THEN false ELSE is_public END
     WHERE id = v_room.laptop_id;
  END IF;

  UPDATE laptops SET pool = 'sala', status = 'disponible', assigned_user = NULL, assigned_intern = NULL,
         biometric_serial = NULL, assigned_at = NULL, includes_modem = false, includes_modem_cable = false
   WHERE id = p_laptop;
  UPDATE rooms SET laptop_id = p_laptop WHERE id = p_room;

  INSERT INTO room_laptop_log (room_id, old_laptop, new_laptop, old_retired)
  VALUES (p_room, v_room.laptop_id, p_laptop, COALESCE(p_retire_old, false) AND v_room.laptop_id IS NOT NULL);
END;
$$;

-- ---------- Firmas a calle (lo que antes hacía el navegador en 2-3 llamadas) ----------
CREATE OR REPLACE FUNCTION assign_street_laptop(
  p_laptop text, p_user_name text, p_intern text DEFAULT NULL, p_biometric_serial text DEFAULT NULL,
  p_modem boolean DEFAULT false, p_modem_cable boolean DEFAULT false)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v laptops%ROWTYPE;
BEGIN
  PERFORM require_admin();
  SELECT * INTO v FROM laptops WHERE id = upper(trim(p_laptop)) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'La laptop no existe'; END IF;
  IF v.pool <> 'calle' THEN RAISE EXCEPTION 'Las laptops de sala se entregan desde Recepción'; END IF;
  IF v.condition <> 'disponible' OR v.status::text <> 'disponible' THEN
    RAISE EXCEPTION 'La laptop % no está disponible', v.id;
  END IF;
  IF COALESCE(trim(p_user_name), '') = '' THEN RAISE EXCEPTION 'Falta a quién se asigna'; END IF;

  UPDATE laptops SET status = 'en-uso', condition = 'en_calle', assigned_user = trim(p_user_name),
         assigned_intern = NULLIF(trim(p_intern), ''), biometric_serial = NULLIF(trim(p_biometric_serial), ''),
         includes_modem = COALESCE(p_modem, false), includes_modem_cable = COALESCE(p_modem_cable, false),
         assigned_at = now()
   WHERE id = v.id;

  INSERT INTO assignments (laptop_id, user_name, assigned_intern, biometric_serial, includes_modem, includes_modem_cable)
  VALUES (v.id, trim(p_user_name), NULLIF(trim(p_intern), ''), NULLIF(trim(p_biometric_serial), ''),
          COALESCE(p_modem, false), COALESCE(p_modem_cable, false));
END;
$$;

CREATE OR REPLACE FUNCTION return_street_laptop(p_laptop text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id text := upper(trim(p_laptop));
BEGIN
  PERFORM require_admin();
  PERFORM 1 FROM laptops WHERE id = v_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'La laptop no existe'; END IF;

  UPDATE assignments SET returned_at = now() WHERE laptop_id = v_id AND returned_at IS NULL;
  UPDATE laptops SET status = 'disponible',
         condition = CASE
           WHEN condition <> 'en_calle' THEN condition
           WHEN EXISTS (SELECT 1 FROM incidents i WHERE i.laptop_id = v_id AND i.blocks_use
                        AND i.status <> 'resuelta' AND i.device_id IS NULL) THEN 'con_falla'::laptop_condition
           ELSE 'disponible'::laptop_condition END,
         assigned_user = NULL, assigned_intern = NULL, biometric_serial = NULL,
         includes_modem = false, includes_modem_cable = false, assigned_at = NULL
   WHERE id = v_id;
END;
$$;

-- Botón "mantenimiento" de la pantalla de gestión de calle (se conserva).
CREATE OR REPLACE FUNCTION set_street_maintenance(p_laptop text, p_in_maintenance boolean)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id text := upper(trim(p_laptop));
BEGIN
  PERFORM require_admin();
  IF p_in_maintenance THEN
    UPDATE assignments SET returned_at = now() WHERE laptop_id = v_id AND returned_at IS NULL;
    UPDATE laptops SET status = 'mantenimiento', condition = 'con_falla', assigned_user = NULL,
           assigned_intern = NULL, biometric_serial = NULL, includes_modem = false,
           includes_modem_cable = false, assigned_at = NULL
     WHERE id = v_id;
  ELSE
    UPDATE laptops SET status = 'disponible',
           condition = CASE WHEN condition = 'con_falla' THEN 'disponible'::laptop_condition ELSE condition END
     WHERE id = v_id;
  END IF;
  IF NOT FOUND THEN RAISE EXCEPTION 'La laptop no existe'; END IF;
END;
$$;

-- Aprobar una solicitud de la vista pública = asignar la laptop + marcar la solicitud, en una sola transacción.
CREATE OR REPLACE FUNCTION approve_laptop_request(
  p_request uuid, p_laptop text, p_user_name text, p_intern text DEFAULT NULL,
  p_biometric_serial text DEFAULT NULL, p_modem boolean DEFAULT false, p_modem_cable boolean DEFAULT false)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM require_admin();
  UPDATE laptop_requests SET status = 'aprobada' WHERE id = p_request AND status = 'pendiente';
  IF NOT FOUND THEN RAISE EXCEPTION 'La solicitud ya no está pendiente'; END IF;
  PERFORM assign_street_laptop(p_laptop, p_user_name, p_intern, p_biometric_serial, p_modem, p_modem_cable);
END;
$$;

-- Ninguna función se puede llamar sin sesión.
DO $$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'deliver_room_laptop(uuid,borrower_kind,uuid,signature_type,text)',
    'receive_room_laptop(bigint,text)',
    'report_incident(text,uuid,text,text,boolean)',
    'set_incident_status(bigint,incident_status,text)',
    'save_maintenance_check(text,date,battery_health,smallint,port_status,text)',
    'send_to_lab(text,text,text,date,boolean,bigint,bigint)',
    'return_from_lab(bigint,text,boolean)',
    'report_reader_to_colegio(uuid,date,text,text)',
    'mark_reader_for_replacement(uuid,text)',
    'set_reader_status(uuid,reader_status,text)',
    'install_reader(text,uuid)',
    'unlink_reader(uuid)',
    'set_room_laptop(uuid,text,boolean)',
    'assign_street_laptop(text,text,text,text,boolean,boolean)',
    'return_street_laptop(text)',
    'set_street_maintenance(text,boolean)',
    'approve_laptop_request(uuid,text,text,text,text,boolean,boolean)',
    'list_users()',
    'set_user_role(uuid,text,app_role,boolean)',
    'require_admin()', 'require_staff()'
  ] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', f);
  END LOOP;
END $$;
