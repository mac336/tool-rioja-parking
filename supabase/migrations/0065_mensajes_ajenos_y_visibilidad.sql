-- 0065 · Editar/borrar mensajes de OTROS pasa a ser un permiso propio, y el
--        «ojo» (visible / no visible) del tablón
-- ---------------------------------------------------------------------------
-- Hasta ahora (0040) quien tenía `publicar_<tipo>` podía editar y borrar
-- CUALQUIER mensaje de ese tipo, también los ajenos; y quien modera
-- (`aprobar_*`) podía editar y borrar cualquier mensaje, publicado o no. En
-- producción el rol `vecino` tiene los cuatro `publicar_*`: cualquier vecino
-- podía reescribir un aviso firmado «Administrador» (la firma se conserva) o
-- borrar la incidencia de otro (con sus comentarios).
--
-- Decisión del usuario (2026-11-26): «crea un nuevo permiso que evite que
-- otros roles puedan modificar o eliminar anuncios. Solo el administrador
-- tendrá el permiso para hacerlo por ahora».
--
-- Ahora:
--   · `gestionar_mensajes_ajenos` → editar, borrar y ocultar mensajes de otros.
--     Solo el app_admin, que lo tiene siempre por SUPERADMIN (tiene_permiso),
--     así que NO se inserta en role_permissions para ningún rol: se queda solo
--     en él hasta que se active a mano en Gestión → Permisos.
--   · `publicar_<tipo>` → publicar directo y editar/borrar lo PROPIO publicado.
--   · El autor, sin permiso: sus borradores (editar) y lo no publicado (borrar),
--     como antes.
--   · Moderar (`aprobar_*`) → solo la cola: aprobar o rechazar lo PENDIENTE.
--     Ya no da editar/borrar lo publicado de otros.
--
-- El «ojo» usa la columna `activo` (existe desde 0012 y la lectura pública, los
-- comentarios y el tablón ya la respetan). Un guard impide cambiarla a quien
-- no tenga `gestionar_mensajes_ajenos`: sin él, cualquiera con permiso de
-- editar su mensaje podría ocultarlo/mostrarlo, y el ojo es de la gestión.
--
-- Idempotente: drop policy if exists + create; create or replace function.

-- ---- RLS: editar ------------------------------------------------------------
drop policy if exists msg_upd on mensajes;
create policy msg_upd on mensajes for update using (
  tiene_permiso('gestionar_mensajes_ajenos')
  or (created_by = auth.uid() and puede_publicar_tipo(tipo::text))
  or (created_by = auth.uid() and not es_tester() and estado = 'borrador')
  or (puede_moderar_publicaciones() and estado = 'pendiente')
) with check (
  tiene_permiso('gestionar_mensajes_ajenos')
  or (created_by = auth.uid() and puede_publicar_tipo(tipo::text))
  or (created_by = auth.uid() and not es_tester() and estado in ('borrador', 'pendiente'))
  or (puede_moderar_publicaciones() and estado in ('pendiente', 'publicado', 'rechazado'))
);

-- ---- RLS: borrar ------------------------------------------------------------
drop policy if exists msg_del on mensajes;
create policy msg_del on mensajes for delete using (
  tiene_permiso('gestionar_mensajes_ajenos')
  or (created_by = auth.uid() and puede_publicar_tipo(tipo::text))
  or (created_by = auth.uid() and not es_tester()
      and (estado in ('borrador', 'pendiente', 'rechazado') or destino = 'administracion'))
);

-- ---- Guard del «ojo» (columna activo) ---------------------------------------
-- Mismo patrón que mensajes_guard_grado_color (0054) y mensajes_guard_firma
-- (0062): sin permiso no falla, conserva el valor (o lo deja visible al crear).
create or replace function mensajes_guard_activo() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  if es_app_admin() or tiene_permiso('gestionar_mensajes_ajenos') then
    return new;                      -- autorizado: puede ocultar / mostrar
  end if;
  if tg_op = 'INSERT' then
    new.activo := true;              -- lo nuevo nace visible
  else
    new.activo := old.activo;        -- update sin permiso: conserva el ojo
  end if;
  return new;
end $$;

drop trigger if exists trg_mensajes_guard_activo on mensajes;
create trigger trg_mensajes_guard_activo before insert or update on mensajes
  for each row execute function mensajes_guard_activo();
