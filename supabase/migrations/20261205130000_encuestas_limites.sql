-- Fase 7. Límites de la encuesta pública, que cualquiera puede insertar sin usuario.
-- Una sesión anónima cuenta una sola vez por circuito, y los textos tienen tope.

alter table encuestas
  add constraint encuesta_comentario_largo check (comentario is null or length(comentario) <= 1100),
  add constraint encuesta_sesion_larga check (length(sesion_anonima) <= 100);

create unique index encuestas_una_por_sesion on encuestas (circuito_id, sesion_anonima);

alter table eventos_uso
  add constraint evento_sesion_larga check (length(sesion_anonima) <= 100);
