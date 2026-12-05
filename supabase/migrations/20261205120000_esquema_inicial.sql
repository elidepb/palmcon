-- Esquema del piloto. El visitante anónimo solo lee fichas publicadas.
-- En Supabase, auth.users y auth.uid() ya existen: este archivo no los reemplaza.

create schema if not exists auth;

create table if not exists auth.users (
  id uuid primary key
);

do $$
begin
  if not exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'auth' and p.proname = 'uid'
  ) then
    create function auth.uid() returns uuid
    language sql
    stable
    as $fn$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $fn$;
  end if;
end
$$;

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
end
$$;

create type estado_publicacion as enum ('borrador', 'en_revision', 'publicada');
create type parte_foto as enum ('planta', 'hoja', 'flor', 'fruto');
create type tipo_distribucion as enum ('nativa', 'introducida');
create type rol_usuario as enum ('editor', 'administrador');
create type tipo_evento as enum ('escaneo', 'vista_de_mapa');
create type perfil_visitante as enum ('estudiante', 'visitante');

create table instituciones (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  creada_en timestamptz not null default now()
);

create table perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  rol rol_usuario not null,
  nombre text not null,
  creado_en timestamptz not null default now()
);

create table taxones (
  id uuid primary key default gen_random_uuid(),
  grupo text not null check (length(trim(grupo)) > 0),
  familia text not null,
  genero text not null,
  epiteto text not null,
  nombre_aceptado text not null,
  autoridad text not null,
  sinonimos text[] not null default '{}',
  fuente text not null check (length(trim(fuente)) > 0),
  url_fuente text not null check (length(trim(url_fuente)) > 0),
  consultado_en date not null
);

create table fichas (
  id uuid primary key default gen_random_uuid(),
  taxon_id uuid not null references taxones (id),
  resumen text,
  morfologia text,
  habitat text,
  propagacion text,
  curiosidades text,
  conservacion_categoria text,
  conservacion_fuente text,
  conservacion_anio integer,
  estado estado_publicacion not null default 'borrador',
  revisor text,
  verificado_en date,
  creada_en timestamptz not null default now(),
  constraint ficha_publicada_tiene_revisor check (
    estado <> 'publicada'
    or (
      revisor is not null
      and length(trim(revisor)) > 0
      and verificado_en is not null
    )
  )
);

create table nombres_comunes (
  id uuid primary key default gen_random_uuid(),
  ficha_id uuid not null references fichas (id) on delete cascade,
  nombre text not null check (length(trim(nombre)) > 0),
  lengua text not null,
  region text
);

create table usos (
  id uuid primary key default gen_random_uuid(),
  ficha_id uuid not null references fichas (id) on delete cascade,
  categoria text not null check (length(trim(categoria)) > 0),
  descripcion text not null check (length(trim(descripcion)) > 0),
  parte_planta text,
  fuente text not null check (length(trim(fuente)) > 0)
);

create table distribuciones (
  id uuid primary key default gen_random_uuid(),
  ficha_id uuid not null references fichas (id) on delete cascade,
  pais text not null check (length(trim(pais)) > 0),
  region text,
  tipo tipo_distribucion not null,
  geometria jsonb,
  fuente text not null,
  consultado_en date not null
);

create table individuos (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique check (codigo ~ '^PC-[0-9]{3,}$'),
  ficha_id uuid not null references fichas (id),
  lat double precision,
  lon double precision,
  precision_m numeric,
  altura_aprox_m numeric,
  observaciones text,
  registrado_en date not null,
  identificacion_verificada boolean not null default false,
  verificado_por text,
  coordenada_placeholder boolean not null default false,
  constraint individuo_coordenada_par check (
    (lat is null and lon is null)
    or (lat is not null and lon is not null)
  ),
  constraint individuo_verificado_tiene_autor check (
    identificacion_verificada = false
    or (verificado_por is not null and length(trim(verificado_por)) > 0)
  )
);

create table fotos (
  id uuid primary key default gen_random_uuid(),
  ficha_id uuid references fichas (id) on delete cascade,
  individuo_id uuid references individuos (id) on delete cascade,
  parte parte_foto not null,
  url text not null check (length(trim(url)) > 0),
  autor text not null check (length(trim(autor)) > 0),
  licencia text not null check (length(trim(licencia)) > 0),
  solo_presentacion boolean not null default false,
  constraint foto_un_solo_dueno check (num_nonnulls(ficha_id, individuo_id) = 1)
);

create table circuitos (
  id uuid primary key default gen_random_uuid(),
  institucion_id uuid not null references instituciones (id),
  nombre text not null,
  descripcion text
);

create table paradas (
  id uuid primary key default gen_random_uuid(),
  circuito_id uuid not null references circuitos (id) on delete cascade,
  orden integer not null check (orden > 0),
  individuo_id uuid not null references individuos (id),
  indicacion text,
  unique (circuito_id, orden),
  unique (circuito_id, individuo_id)
);

create table encuestas (
  id uuid primary key default gen_random_uuid(),
  circuito_id uuid not null references circuitos (id),
  creada_en timestamptz not null default now(),
  puntaje integer not null check (puntaje between 1 and 5),
  comentario text,
  perfil perfil_visitante,
  sesion_anonima text not null check (length(trim(sesion_anonima)) > 0)
);

create table eventos_uso (
  id uuid primary key default gen_random_uuid(),
  tipo tipo_evento not null,
  individuo_id uuid references individuos (id),
  ocurrido_en timestamptz not null default now(),
  sesion_anonima text not null check (length(trim(sesion_anonima)) > 0),
  constraint evento_escaneo_tiene_individuo check (
    tipo <> 'escaneo' or individuo_id is not null
  )
);

create index fichas_estado_idx on fichas (estado);
create index fichas_taxon_idx on fichas (taxon_id);
create index individuos_ficha_idx on individuos (ficha_id);
create index paradas_circuito_idx on paradas (circuito_id, orden);

create function rol_actual() returns rol_usuario
language sql
stable
security definer
set search_path = public
as $$
  select rol from perfiles where id = auth.uid()
$$;

revoke all on function rol_actual() from public;
grant execute on function rol_actual() to anon, authenticated;

create function impedir_borrar_ficha_publicada() returns trigger
language plpgsql
as $$
begin
  if old.estado = 'publicada' then
    raise exception 'Una ficha publicada no se borra. Devuélvela a borrador';
  end if;
  return old;
end
$$;

create trigger fichas_no_borrar_publicada
before delete on fichas
for each row
execute function impedir_borrar_ficha_publicada();

create function individuos_codigo_estable() returns trigger
language plpgsql
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'El código % queda reservado y no se reutiliza', old.codigo;
  end if;
  if new.codigo is distinct from old.codigo then
    raise exception 'El código del individuo no se cambia';
  end if;
  return new;
end
$$;

create trigger individuos_codigo_estable
before update or delete on individuos
for each row
execute function individuos_codigo_estable();

alter table instituciones enable row level security;
alter table perfiles enable row level security;
alter table taxones enable row level security;
alter table fichas enable row level security;
alter table nombres_comunes enable row level security;
alter table usos enable row level security;
alter table distribuciones enable row level security;
alter table fotos enable row level security;
alter table individuos enable row level security;
alter table circuitos enable row level security;
alter table paradas enable row level security;
alter table encuestas enable row level security;
alter table eventos_uso enable row level security;

create function ficha_es_publica(ficha uuid) returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from fichas where id = ficha and estado = 'publicada'
  )
$$;

revoke all on function ficha_es_publica(uuid) from public;
grant execute on function ficha_es_publica(uuid) to anon, authenticated;

create function individuo_es_publico(individuo uuid) returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from individuos i
    join fichas f on f.id = i.ficha_id
    where i.id = individuo and f.estado = 'publicada'
  )
$$;

revoke all on function individuo_es_publico(uuid) from public;
grant execute on function individuo_es_publico(uuid) to anon, authenticated;

-- El equipo entra con Supabase Auth. El visitante no tiene usuario.
create policy equipo_instituciones on instituciones
for all to authenticated
using (rol_actual() in ('editor', 'administrador'))
with check (rol_actual() in ('editor', 'administrador'));

create policy perfiles_propio on perfiles
for select to authenticated
using (id = auth.uid());

create policy perfiles_admin on perfiles
for all to authenticated
using (rol_actual() = 'administrador')
with check (rol_actual() = 'administrador');

create policy equipo_taxones on taxones
for all to authenticated
using (rol_actual() in ('editor', 'administrador'))
with check (rol_actual() in ('editor', 'administrador'));

create policy publico_taxones on taxones
for select to anon, authenticated
using (
  exists (
    select 1 from fichas f
    where f.taxon_id = taxones.id and f.estado = 'publicada'
  )
);

create policy equipo_fichas on fichas
for all to authenticated
using (rol_actual() in ('editor', 'administrador'))
with check (rol_actual() in ('editor', 'administrador'));

create policy publico_fichas on fichas
for select to anon, authenticated
using (estado = 'publicada');

create policy equipo_nombres on nombres_comunes
for all to authenticated
using (rol_actual() in ('editor', 'administrador'))
with check (rol_actual() in ('editor', 'administrador'));

create policy publico_nombres on nombres_comunes
for select to anon, authenticated
using (ficha_es_publica(ficha_id));

create policy equipo_usos on usos
for all to authenticated
using (rol_actual() in ('editor', 'administrador'))
with check (rol_actual() in ('editor', 'administrador'));

create policy publico_usos on usos
for select to anon, authenticated
using (ficha_es_publica(ficha_id));

create policy equipo_distribuciones on distribuciones
for all to authenticated
using (rol_actual() in ('editor', 'administrador'))
with check (rol_actual() in ('editor', 'administrador'));

create policy publico_distribuciones on distribuciones
for select to anon, authenticated
using (ficha_es_publica(ficha_id));

create policy equipo_individuos on individuos
for all to authenticated
using (rol_actual() in ('editor', 'administrador'))
with check (rol_actual() in ('editor', 'administrador'));

create policy publico_individuos on individuos
for select to anon, authenticated
using (ficha_es_publica(ficha_id));

create policy equipo_fotos on fotos
for all to authenticated
using (rol_actual() in ('editor', 'administrador'))
with check (rol_actual() in ('editor', 'administrador'));

create policy publico_fotos on fotos
for select to anon, authenticated
using (
  (ficha_id is not null and ficha_es_publica(ficha_id))
  or (individuo_id is not null and individuo_es_publico(individuo_id))
);

create policy equipo_circuitos on circuitos
for all to authenticated
using (rol_actual() in ('editor', 'administrador'))
with check (rol_actual() in ('editor', 'administrador'));

create policy publico_circuitos on circuitos
for select to anon, authenticated
using (
  exists (
    select 1
    from paradas p
    join individuos i on i.id = p.individuo_id
    where p.circuito_id = circuitos.id and ficha_es_publica(i.ficha_id)
  )
);

create policy equipo_paradas on paradas
for all to authenticated
using (rol_actual() in ('editor', 'administrador'))
with check (rol_actual() in ('editor', 'administrador'));

create policy publico_paradas on paradas
for select to anon, authenticated
using (individuo_es_publico(individuo_id));

create policy admin_encuestas on encuestas
for select to authenticated
using (rol_actual() = 'administrador');

create policy insertar_encuestas on encuestas
for insert to anon, authenticated
with check (true);

create policy admin_eventos on eventos_uso
for select to authenticated
using (rol_actual() = 'administrador');

create policy insertar_eventos on eventos_uso
for insert to anon, authenticated
with check (true);

grant usage on schema public to anon, authenticated;

grant select on
  instituciones,
  perfiles,
  taxones,
  fichas,
  nombres_comunes,
  usos,
  distribuciones,
  fotos,
  individuos,
  circuitos,
  paradas,
  encuestas,
  eventos_uso
to anon, authenticated;

grant insert on encuestas, eventos_uso to anon, authenticated;

grant insert, update, delete on
  instituciones,
  perfiles,
  taxones,
  fichas,
  nombres_comunes,
  usos,
  distribuciones,
  fotos,
  individuos,
  circuitos,
  paradas,
  encuestas,
  eventos_uso
to authenticated;
