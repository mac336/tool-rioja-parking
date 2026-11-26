-- 0066 · «Mostrar como popup»: un mensaje que sale en una ventana al entrar
-- ---------------------------------------------------------------------------
-- Decisión del usuario (2026-11-26, P-10): el mensaje marcado sale al entrar
-- en la app hasta que la persona pulsa «Entendido». Deja de salir a todos al
-- llegar su fecha de fin (`expira_at`), al apagarlo o al ocultarlo con el ojo
-- (`activo`). No le sale a quien lo publicó. Sin push.
--
-- · `mensajes.popup`: el interruptor. Solo lo cambia quien tenga
--   `gestionar_mensajes_ajenos` (hoy solo el app_admin), igual que el ojo
--   (0065), con su propio guard.
-- · `mensaje_leidos`: el «Entendido», UNA FILA POR PERSONA (P-12, recomendado),
--   con su vivienda de ese momento para poder contar también por piso. No se
--   puede desmarcar (sin update/delete para nadie; se va con el mensaje).
-- · `popup_lectura(id)`: el contador «leído por N de M» del administrador.
--
-- Idempotente.

alter table mensajes add column if not exists popup boolean not null default false;

-- ---- Guard del popup ---------------------------------------------------------
-- Trigger PROPIO (no se reutiliza el del ojo de la 0065): así cada migración se
-- puede volver a ejecutar sola sin pisar a la otra. Mismo patrón y permiso.
create or replace function mensajes_guard_popup() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  if es_app_admin() or tiene_permiso('gestionar_mensajes_ajenos') then
    return new;                      -- autorizado: puede poner / quitar el popup
  end if;
  if tg_op = 'INSERT' then
    new.popup := false;              -- lo nuevo nace sin popup
  else
    new.popup := old.popup;          -- update sin permiso: lo conserva
  end if;
  return new;
end $$;

drop trigger if exists trg_mensajes_guard_popup on mensajes;
create trigger trg_mensajes_guard_popup before insert or update on mensajes
  for each row execute function mensajes_guard_popup();

-- ---- Leídos («Entendido») ----------------------------------------------------
create table if not exists mensaje_leidos (
  mensaje_id uuid not null references mensajes(id) on delete cascade,
  user_id    uuid not null default auth.uid() references profiles(id) on delete cascade,
  vivienda   text default mi_vivienda(),
  leido_at   timestamptz not null default now(),
  primary key (mensaje_id, user_id)
);
alter table mensaje_leidos enable row level security;
revoke all on mensaje_leidos from anon, authenticated;
grant select, insert on mensaje_leidos to authenticated;

-- VER: lo mío y lo de mi vivienda (así, si se decide contar «leído» por piso,
-- basta con cambiar el cliente) y todo para quien gestiona los mensajes.
drop policy if exists leido_sel on mensaje_leidos;
create policy leido_sel on mensaje_leidos for select using (
  es_activo() and (
    user_id = auth.uid()
    or vivienda is not distinct from mi_vivienda()
    or tiene_permiso('gestionar_mensajes_ajenos')
  )
);

-- MARCAR: yo, en mi nombre y con mi vivienda, sobre un popup que sí veo.
drop policy if exists leido_ins on mensaje_leidos;
create policy leido_ins on mensaje_leidos for insert with check (
  es_activo() and user_id = auth.uid()
  and vivienda is not distinct from mi_vivienda()
  and exists (
    select 1 from mensajes m where m.id = mensaje_id
      and m.popup and m.activo and m.estado = 'publicado' and m.destino = 'todos'
  )
);

-- ---- Contador del administrador -------------------------------------------
-- Público = cuentas activas que pueden VER ese tipo de mensaje, menos quien lo
-- publicó (a él no le sale) y menos el tester (cuenta de pruebas).
create or replace function popup_lectura(p_mensaje uuid)
returns table (personas_leido int, personas_total int, pisos_leido int, pisos_total int)
  language plpgsql stable security definer set search_path = public as $$
begin
  if not tiene_permiso('gestionar_mensajes_ajenos') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  return query
  with m as (select id, tipo, created_by from mensajes where id = p_mensaje),
  publico as (
    select p.id, p.vivienda from profiles p, m
    where p.estado = 'activo' and p.rol <> 'tester'
      and p.id is distinct from m.created_by
      and (p.rol = 'app_admin' or exists (
        select 1 from role_permissions rp where rp.rol = p.rol and rp.permiso = 'ver_' || m.tipo::text))
  ),
  leido as (
    select pu.id, pu.vivienda from publico pu
    join mensaje_leidos l on l.user_id = pu.id and l.mensaje_id = p_mensaje
  ),
  pisos as (select codigo from viviendas where es_piso)
  select (select count(*) from leido)::int,
         (select count(*) from publico)::int,
         (select count(distinct vivienda) from leido where vivienda in (select codigo from pisos))::int,
         (select count(distinct vivienda) from publico where vivienda in (select codigo from pisos))::int;
end $$;

revoke all on function popup_lectura(uuid) from public, anon;
grant execute on function popup_lectura(uuid) to authenticated;
