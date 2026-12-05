-- Comprueba la semilla y que el visitante anónimo no lee borradores.
-- La publicación de prueba queda dentro de una transacción que se revierte.

do $$
declare
  nombre text;
  familia text;
  fuente text;
  habitat text;
  comunes integer;
  usos integer;
  publicadas integer;
  individuos integer;
  paradas integer;
  peru integer;
begin
  select t.nombre_aceptado, t.familia, t.fuente, f.habitat
    into nombre, familia, fuente, habitat
  from individuos i
  join fichas f on f.id = i.ficha_id
  join taxones t on t.id = f.taxon_id
  where i.codigo = 'PC-001';

  if nombre is distinct from 'Mauritia flexuosa' then
    raise exception 'PC-001 no tiene el nombre aceptado';
  end if;
  if familia is distinct from 'Arecaceae' then
    raise exception 'PC-001 no tiene la familia';
  end if;
  if fuente is null or length(trim(fuente)) = 0 then
    raise exception 'PC-001 no cita la fuente';
  end if;
  if habitat is null or length(trim(habitat)) = 0 then
    raise exception 'PC-001 no tiene hábitat';
  end if;

  select count(*) into comunes
  from nombres_comunes nc
  join individuos i on i.ficha_id = nc.ficha_id
  where i.codigo = 'PC-001';
  if comunes < 1 then
    raise exception 'PC-001 no tiene nombre común';
  end if;

  select count(*) into usos
  from usos u
  join individuos i on i.ficha_id = u.ficha_id
  where i.codigo = 'PC-001';
  if usos < 1 then
    raise exception 'PC-001 no tiene usos';
  end if;

  select count(*) into publicadas from fichas where estado = 'publicada';
  if publicadas <> 0 then
    raise exception 'La semilla dejó fichas publicadas';
  end if;

  select count(*) into individuos from individuos;
  if individuos <> 12 then
    raise exception 'Se esperaban 12 individuos y hay %', individuos;
  end if;

  select count(*) into paradas from paradas;
  if paradas <> 12 then
    raise exception 'Se esperaban 12 paradas y hay %', paradas;
  end if;

  select count(*) into peru
  from distribuciones d
  join individuos i on i.ficha_id = d.ficha_id
  where i.codigo = 'PC-001' and d.pais = 'Perú' and d.geometria is null;
  if peru <> 1 then
    raise exception 'La distribución del aguaje no incluye Perú';
  end if;
end
$$;

set role anon;

do $$
declare
  fichas integer;
  individuos integer;
  taxones integer;
  nombres integer;
begin
  select count(*) into fichas from fichas;
  select count(*) into individuos from individuos;
  select count(*) into taxones from taxones;
  select count(*) into nombres from nombres_comunes;
  if fichas <> 0 or individuos <> 0 or taxones <> 0 or nombres <> 0 then
    raise exception 'El visitante anónimo leyó contenido en borrador';
  end if;
end
$$;

reset role;

begin;

update fichas
set estado = 'publicada',
    revisor = 'Comprobación',
    verificado_en = date '2026-12-05'
where id = (select ficha_id from individuos where codigo = 'PC-001');

set role anon;

do $$
declare
  visibles integer;
begin
  select count(*) into visibles from fichas;
  if visibles <> 1 then
    raise exception 'Al publicar, el visitante debería ver 1 ficha y vio %', visibles;
  end if;
  select count(*) into visibles from individuos where codigo = 'PC-001';
  if visibles <> 1 then
    raise exception 'Al publicar, el visitante no ve el individuo PC-001';
  end if;
  select count(*) into visibles from individuos where codigo <> 'PC-001';
  if visibles <> 0 then
    raise exception 'Al publicar una ficha se colaron otros borradores';
  end if;
end
$$;

reset role;

do $$
begin
  delete from fichas
  where id = (select ficha_id from individuos where codigo = 'PC-001');
  raise exception 'La ficha publicada se dejó borrar';
exception
  when others then
    if sqlerrm not like '%Devuélvela a borrador%' then
      raise;
    end if;
end
$$;

do $$
begin
  delete from individuos where codigo = 'PC-001';
  raise exception 'El código del individuo se dejó liberar';
exception
  when others then
    if sqlerrm not like '%no se reutiliza%' then
      raise;
    end if;
end
$$;

rollback;

do $$
declare
  publicadas integer;
begin
  select count(*) into publicadas from fichas where estado = 'publicada';
  if publicadas <> 0 then
    raise exception 'La comprobación dejó una ficha publicada';
  end if;
end
$$;
