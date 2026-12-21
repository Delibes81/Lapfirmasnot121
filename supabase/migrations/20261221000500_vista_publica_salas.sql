-- =====================================================================
-- Vista pública: estado actual de cada sala (sin sesión).
-- Solo lectura y solo lo que hoy ya se muestra en la vista pública:
-- la laptop, si está en uso, a nombre de quién y desde qué hora.
-- =====================================================================

CREATE OR REPLACE VIEW public_rooms WITH (security_barrier) AS
  SELECT r.number,
         r.name,
         l.id   AS laptop_id,
         l.name AS laptop_name,
         CASE
           WHEN l.id IS NULL                      THEN 'sin_laptop'
           WHEN lo.id IS NOT NULL                 THEN 'en_uso'
           WHEN l.condition = 'laboratorio'       THEN 'laboratorio'
           WHEN l.condition = 'disponible'        THEN 'disponible'
           ELSE 'fuera_de_servicio'
         END AS estado,
         lo.borrower_name,
         lo.borrower_kind::text AS borrower_kind,
         lo.signature::text     AS signature,
         lo.delivered_at
  FROM rooms r
  LEFT JOIN laptops l     ON l.id = r.laptop_id
  LEFT JOIN room_loans lo ON lo.laptop_id = l.id AND lo.received_at IS NULL;

GRANT SELECT ON public_rooms TO anon, authenticated;
