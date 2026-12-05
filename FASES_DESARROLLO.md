# PALMCON — Fases de desarrollo del MVP

**Versión:** 1.0 · **Fecha:** 2026-12-05  
**Spec de origen:** `PALMCON_SPEC_DESARROLLO.md` (v0.1, 2026-12-04)  
**Meta de este plan:** construir un prototipo web funcional, agradable y usable que demuestre el proceso completo de la plataforma con al menos un ejemplo real.

PALMCON es la plataforma. El Palmetum es la colección viva y no forma parte de este producto. La interfaz pública se presenta solo como **PALMCON**. El nombre del Palmetum y el de la institución patrocinadora no aparecen, salvo que el equipo lo pida expresamente para una presentación.

---

## 1. Qué tiene que poder demostrarse

Un visitante, con el celular y sin instalar nada, recorre un circuito piloto en el vivero **Arboretum** de la Facultad de Ciencias Forestales de la UNAP (Iquitos):

1. Abre la plataforma y entiende en tres pasos cómo funciona.
2. Escanea el QR de una palmera, o la busca si el QR está dañado.
3. Lee la ficha (foto, nombre, distribución, usos y el resto de secciones que tengan dato).
4. Se ubica en el mapa del circuito y sigue a la parada siguiente.
5. Al terminar, responde una encuesta corta.

En paralelo, el equipo de contenido y el de sistemas pueden cargar la ficha, revisarla, publicarla, corregir el pin, imprimir el QR y exportar la evidencia del piloto.

El prototipo está listo para presentar cuando se cumple este recorrido de punta a punta con **al menos una ficha publicada y verificada en su identificación** (el ejemplo ancla es el aguaje, `PC-001`) y el circuito muestra de 10 a 15 paradas. Las demás fichas pueden estar más delgadas, siempre que los campos vacíos no se vean.

### Criterios de éxito del spec y cómo los cubre el software

| Criterio | Meta | Qué construye el MVP |
|---|---|---|
| E1 | 10 a 15 individuos con ficha y QR | Circuito semilla + generador de QR |
| E2 | Llegar del QR a la ficha en ≤ 2 toques y ≤ 3 s en 4G | URL estable `/i/PC-007`, ficha móvil, imágenes responsivas |
| E3 | Personas que completan el recorrido | El conteo existe (eventos anónimos). La meta de asistencia no condiciona el desarrollo |
| E4 | Satisfacción media ≥ 4,0 / 5 | Encuesta 1–5 y promedio en el tablero |
| E5 | 100 % de fichas publicadas con identificación verificada | Solo se publica lo revisado, con autor, fecha y fuente taxonómica |

E3 y la fecha del concurso no ordenan el trabajo de software. El corte lo decide el equipo según el porcentaje de este plan que ya esté usable.

---

## 2. Decisiones que este plan ya toma

Respuestas del equipo sobre el bloque **[DECIDIR]** del spec, más lo que hace falta para poder construir.

| Tema | Decisión para desarrollar |
|---|---|
| Lugar del piloto | Vivero llamado Arboretum, Facultad de Ciencias Forestales, UNAP, Iquitos. Hay que confirmar en campo si coincide con el Arboretum El Huayo del CIEFOR Puerto Almendras, que es la colección documentada de esa facultad |
| Arquitectura | Completa: PWA en React, servidor propio en Node con SQLite en el VPS, mapas MapLibre GL + OpenStreetMap. No se hace la ruta de sitio estático |
| Modelo | `Taxon` genérico (grupo `palmera` en el MVP) e institución → circuito → paradas → individuos. El MVP opera con una sola institución y no la muestra al público |
| Idioma | Español en pantalla. Los textos de interfaz viven en un diccionario para poder traducir después |
| Taxonomía del prototipo | Plants of the World Online (POWO / World Checklist) como fuente de nombre aceptado. Los usos y nombres locales de la semilla salen de Balslev et al. 2008 y se marcan como borrador hasta que Ciencias Forestales los confirme |
| Fotos del prototipo | Imágenes de internet o generadas para la presentación. Cada foto guarda autor y licencia. En el uso real del vivero las fotos las toma el equipo |
| QR durante el desarrollo | La URL se arma con una base configurable (`PUBLIC_BASE_URL` + `/i/{código}`). Cambiar el dominio después es regenerar los PDF, no cambiar el modelo |
| Dominio definitivo | Se elige al desplegar. Los QR impresos del piloto deben salir ya con el dominio final |
| Privacidad | Sin cuenta de visitante, sin datos personales, sin cookies de terceros. La ubicación solo se usa en el celular y no se envía al servidor |
| Prioridad | Primero todo lo marcado *Must*. Lo *Should* entra en las fases 3, 7 y 8 porque el prototipo que se quiere mostrar incluye recorrido, mapa usable con poca señal y evidencia del piloto |

Sigue abierto y no bloquea el arranque: el nombre de dominio, el permiso formal de acceso al vivero, la lista definitiva de individuos que sí están plantados ahí, y el reemplazo de las fotos de presentación por fotos propias.

---

## 3. Orden de las fases

Cada fase termina con algo que se puede abrir y probar. No se abre la siguiente hasta cumplir sus criterios de aceptación, salvo la carga de textos y fotos, que puede avanzar en paralelo desde la fase 1.

| Fase | Nombre | Cierra |
|---|---|---|
| 0 | Cimientos | Repo, entornos, marca, rutas, esqueleto de la PWA |
| 1 | Datos y semilla | Esquema, permisos, 12 palmeras de ejemplo en borrador |
| 2 | Ficha pública | QR → ficha en el celular, sin login |
| 3 | Inicio, lista y recorrido | Cómo empezar, buscar una especie, progreso y parada siguiente |
| 4 | Mapa del circuito | Pines, visitado/pendiente, ubicación del visitante |
| 5 | Administración | Roles, CRUD, revisión, pin arrastrable |
| 6 | QR imprimible | PDF y PNG listos para el vivero |
| 7 | Encuesta y evidencia | Satisfacción, eventos anónimos, tablero y exportación |
| 8 | PWA con poca señal | Caché del circuito y de las fichas ya abiertas |
| 9 | Despliegue y ensayo | HTTPS, respaldo, guion de presentación |

Fuera de todas las fases: audioguías, otros idiomas con contenido traducido, recorridos virtuales, varias instituciones en la interfaz, facturación, marca blanca y otros grupos de plantas en la pantalla. El modelo de datos no debe impedirlos.

---

## Fase 0 — Cimientos

**Objetivo.** Dejar un proyecto que arranca en local, se entiende como PALMCON y ya reserva la URL que llevarán los QR impresos.

**Stack.**

- Front público y admin en una sola app **React + TypeScript** (Vite), enrutable y preparada como PWA.
- **Servidor propio** (Node, sin dependencias) con **SQLite**: entrega la web y la API (circuito, encuestas, eventos). No se usa Supabase: no corre en el VPS del proyecto.
- **MapLibre GL** con teselas de OpenStreetMap para el circuito y el mapa de distribución.
- Generación de QR y de PDF en la app de administración.
- Todo se sirve desde el VPS propio con HTTPS (Caddy). La base es un archivo y se respalda copiándolo.

**Entregables.**

- Repositorio con entornos `local` y `piloto`, variables de ejemplo y README de arranque.
- Rutas reservadas: `/` inicio, `/mapa`, `/especies`, `/i/:codigo` ficha, `/encuesta`, `/admin`.
- `PUBLIC_BASE_URL` como único origen de las URL de QR.
- Diccionario de interfaz en español (`es`), sin cadenas sueltas en los componentes.
- Tema móvil primero (360 px): contraste legible al sol, tipo de letra que el sistema pueda agrandar, áreas de toque amplias.
- VPS con Node 22.18 o superior, dominio apuntando a su IP y la clave `ADMIN_TOKEN` fuera del repositorio.

**Criterios de aceptación.**

- `npm run dev` abre un inicio con el nombre PALMCON y los tres pasos del recorrido, aunque el contenido sea provisional.
- `/i/PC-001` existe como ruta, aunque todavía responda “ficha en preparación”.
- No hay mención al Palmetum en ninguna pantalla.

**Requisitos:** RF-06 (base), RNF-01, RNF-08.

---

## Fase 1 — Datos y semilla

**Objetivo.** Separar el conocimiento de la especie y la planta física, y cargar un circuito de ejemplo con palmeras reales de la zona de Iquitos. Todo nace en estado *borrador*.

**Modelo** (el del spec, con la institución prevista aunque haya una sola).

```
Institucion ──< Circuito ──< Parada >── Individuo >── Ficha >── Taxon
                                              │            │
                                              │            ├── NombreComun
                                              │            ├── Uso
                                              │            ├── Distribucion
                                              │            └── Foto
                                              └── Foto (también puede colgar del individuo)

Encuesta, EventoUso   (anónimos)
Usuario                (editor, administrador)
```

**Campos que no se pueden posponer.**

- **Taxon:** grupo (`palmera`), familia, género, epíteto, nombre aceptado, autoridad, sinónimos, fuente, URL de la fuente, fecha de consulta.
- **Ficha:** resumen, morfología y dendrología, hábitat, propagación y cultivo, curiosidades, conservación (categoría, fuente, año; vacío si no hay evaluación), estado `borrador | en_revision | publicada`, revisor, fecha de verificación.
- **Individuo:** código `PC-001`, ficha, lat, lon, precisión en metros, altura aproximada, observaciones, fecha de registro, identificación verificada (sí/no), verificado por.
- **Foto:** parte (`planta`, `hoja`, `flor`, `fruto`), URL, autor, licencia, si es material solo de presentación.
- **Parada:** orden, individuo, indicación corta de cómo llegar (texto, porque el GPS bajo el dosel falla).
- **Encuesta y EventoUso:** como en el spec. La sesión del visitante es un identificador anónimo generado en el dispositivo.

**Reglas de datos.**

- El público solo puede leer fichas `publicada` e individuos cuya ficha esté publicada.
- Editor y administrador entran con usuario y contraseña propios del servidor (por hacer). El visitante no tiene usuario.
- Borrar una ficha publicada no está permitido; se devuelve a borrador.
- El código del individuo no se reutiliza. Es la identidad del QR impreso.
- País y región de distribución se cargan desde POWO. Si el polígono todavía no existe, la ficha muestra la lista de países y oculta el mapa de distribución.

**Semilla.** Un circuito, 12 paradas y las especies del anexo A. Coordenadas: un centro aproximado del vivero, marcado como placeholder, más un desplazamiento pequeño por parada para que el mapa se pueda desarrollar. Esas coordenadas se reemplazan en campo (fase 5) y no se presentan como GPS real.

**Criterios de aceptación.**

- El esquema está migrado y la semilla se puede volver a cargar desde cero.
- `PC-001` (*Mauritia flexuosa*) tiene nombre aceptado, familia, al menos un nombre común, usos, hábitat y la fuente citada.
- Ninguna ficha de la semilla está `publicada`.
- Un intento de lectura anónima de un borrador no devuelve el contenido.

**Requisitos:** modelo del §6, RF-13 (queda persistido; la pantalla llega en la fase 5), RNF-06, RNF-09.

---

## Fase 2 — Ficha pública

**Objetivo.** Cumplir la promesa del QR: una persona nueva abre `/i/PC-001` en el navegador y entiende qué palmera tiene delante.

**Pantalla.**

- Foto principal, nombre común destacado, nombre científico con autoridad y familia.
- Resumen corto.
- Secciones desplegables, en este orden: distribución, morfología, hábitat, usos, conservación, cultivo, curiosidades.
- Mapa de distribución cuando haya geometría o, si solo hay países, la lista de países.
- Botones “Ver en el mapa” y “Siguiente parada” (el destino de “siguiente” se completa en la fase 3; aquí ya ocupan su lugar).
- Código visible del individuo (`PC-001`), para comparar con la placa.
- Textos alternativos en las fotos.

**Comportamiento.**

- Escanear el QR abre esta URL. Cero login y cero instalación.
- Si el código no existe o la ficha no está publicada, una página breve ofrece ir al inicio y a la lista de especies. No muestra un error técnico.
- Todo campo sin dato se omite. No aparece “N/D”, ni un título de sección vacío.
- Imágenes en tamaños responsivos (ancho de pantalla y una versión pequeña para la lista). La ficha usable debe cargar en 3 s o menos en una conexión 4G típica: medir con la ficha del aguaje ya con fotos.
- La tipografía y el contraste se revisan a 360 px, con el brillo del teléfono simulando sol (fondo claro, texto oscuro, botones grandes).

**Criterios de aceptación.**

- Con la ficha de `PC-001` pasada a publicada en base de datos, un celular abre la URL y muestra nombre común, nombre científico, al menos una foto, usos y hábitat.
- Una ficha a la que se le borra “curiosidades” deja de mostrar esa sección sin dejar un hueco.
- El mismo flujo funciona en un navegador Android reciente y en Safari iOS reciente.

**Requisitos:** RF-01, RF-02, RF-03, RNF-01, RNF-02, RNF-05.

---

## Fase 3 — Inicio, lista y recorrido

**Objetivo.** Que el visitante sepa qué hacer antes del primer QR y pueda seguir el circuito aunque un código esté ilegible.

**Pantallas.**

1. **Inicio.** Qué es PALMCON, tres pasos (busca la placa, escanea, lee la ficha), botón “Comenzar” que abre el mapa del circuito, y acceso a la lista de especies.
2. **Lista y buscador.** Nombre común y nombre científico. Sirve como entrada si el QR está dañado o borrado por el sol. Al elegir una especie se abre el individuo de esa especie que pertenezca al circuito (si hay varios, el de código menor, y se puede cambiar después).
3. **Recorrido.** Lista ordenada de paradas con indicación de acceso. Progreso del tipo “7 de 12”. El progreso vive en el dispositivo (códigos ya abiertos), porque no hay cuenta.
4. **Fin.** Resumen de lo visto y paso a la encuesta (la encuesta misma es la fase 7; esta pantalla ya enlaza el lugar).

Desde la ficha, “Siguiente parada” abre el siguiente individuo publicado del circuito. En la última parada abre la pantalla de fin.

**Criterios de aceptación.**

- Una persona que nunca vio el proyecto entiende el inicio sin explicación oral: hay un solo botón primario.
- Buscar “aguaje” o “Mauritia” lleva a `PC-001`.
- Abrir 3 fichas actualiza el progreso a “3 de 12” al volver a la lista del recorrido.
- El orden de las paradas es el del circuito, no el alfabético.

**Requisitos:** RF-05, RF-09, pantallas 3 y 4 del §9 (estructura).

---

## Fase 4 — Mapa del circuito

**Objetivo.** Ver las palmeras del vivero, saber cuáles ya se visitaron y abrir la ficha desde el pin.

**Pantalla.**

- Mapa a pantalla completa, usable con el pulgar.
- Pin numerado por parada. Color o marca distinta para visitado y pendiente, usando el mismo registro local de la fase 3.
- Punto de la ubicación actual del visitante, pedido con un botón (“¿Dónde estoy?”), no al cargar la página. Si el permiso se niega, el mapa sigue funcionando.
- Al tocar un pin, tarjeta corta: nombre común, código, distancia si hay ubicación, botón a la ficha.
- La ficha y el mapa se enlazan en los dos sentidos.

**Precisión.** Cada individuo guarda la precisión en metros. Si es peor que 15 m, la tarjeta del pin muestra la indicación de acceso escrita por el equipo (“a la izquierda del sendero, junto al letrero del vivero”) para compensar el GPS bajo el dosel.

**Criterios de aceptación.**

- Los 12 individuos de la semilla se ven como pines numerados.
- Abrir `PC-001` y volver al mapa lo marca visitado en ese celular.
- Recargar la página no envía lat/lon del visitante al servidor (comprobar en la pestaña de red).
- El mapa se mueve y abre una ficha en un teléfono de 360 px de ancho.

**Requisitos:** RF-04, RNF-06 (ubicación solo local).

---

## Fase 5 — Administración

**Objetivo.** Que Ciencias Forestales cargue y corrija fichas sin programar, y que Sistemas publique, ordene el circuito y administre usuarios.

**Acceso.**

- Login de correo y contraseña en el servidor propio (por hacer).
- Rol **editor:** crea y edita fichas, individuos, fotos, usos, distribución y paradas; pasa una ficha de borrador a *en revisión*.
- Rol **administrador:** todo lo del editor, más usuarios, publicar o devolver una ficha, armar el circuito y ver el tablero (fase 7).
- Quien no tiene rol no entra al panel. El enlace de admin no aparece en el recorrido público.

**Pantallas.**

- Lista de fichas con filtro por estado y por nombre.
- Editor de ficha con las mismas secciones que ve el visitante, y una vista previa móvil.
- Bloque de verificación siempre visible antes de publicar: quién identificó, fecha, fuente taxonómica y URL. Sin esos tres datos el botón Publicar sigue deshabilitado.
- Editor de individuo: código, ficha asociada, altura, observaciones, precisión, y mapa donde el pin se arrastra para corregir lat/lon.
- Fotos: parte de la planta, archivo, autor, licencia. No se puede guardar una foto sin autor y licencia.
- Constructor del circuito: ordenar paradas y escribir la indicación de acceso.
- Sustitución de las coordenadas placeholder por las medidas en el vivero.

**Criterios de aceptación.**

- Un editor nuevo, sin ayuda de quien programó, crea una ficha, la manda a revisión y no puede publicarla.
- Un administrador la publica y la ficha aparece en `/i/{código}` y en el mapa.
- Devolverla a borrador la oculta de inmediato al público, sin borrar el QR: la URL sigue existiendo y muestra la página de “no disponible”.
- Arrastrar el pin de `PC-001` guarda la nueva coordenada y el mapa público la refleja.
- La vista previa del editor coincide con lo que ve el visitante, incluidos los campos ocultos.

**Requisitos:** RF-10, RF-11, RF-12, RF-13, RF-15, RNF-07 (autenticación; HTTPS llega en la fase 9).

---

## Fase 6 — QR imprimible

**Objetivo.** Producir, desde el individuo, una pieza lista para imprimir y colgar en la palmera.

**Contenido de la pieza.**

- QR que apunta a `{PUBLIC_BASE_URL}/i/{código}`.
- Corrección de errores alta (nivel Q o H) y tamaño de impresión de al menos 3 × 3 cm.
- Debajo del QR, el código visible (`PC-007`), el nombre común y la frase “Escanea para conocer esta palmera”.
- Exportación a PDF (una ficha o una planilla del circuito) y a PNG.

**Durante el desarrollo** la base de la URL puede ser `localhost` o el dominio temporal del VPS. Antes de imprimir las placas del vivero se cambia `PUBLIC_BASE_URL` al dominio definitivo y se regeneran los PDF. El código `PC-00N` no cambia.

**Criterios de aceptación.**

- El PDF de `PC-001`, impreso o visto al 100 %, se escanea con la cámara del teléfono y abre la ficha publicada.
- El código y el nombre común se leen sin ampliar.
- Regenerar el QR después de cambiar la base de la URL no crea otro individuo ni otro código.

**Requisitos:** RF-14, RNF-04. La prueba con tres celulares, de día y a la sombra, queda en la fase 9 porque depende de las placas físicas.

---

## Fase 7 — Encuesta y evidencia

**Objetivo.** Medir la satisfacción y dejar un registro anónimo que el equipo pueda enseñar como evidencia del piloto.

**Encuesta (4 preguntas, dentro del límite de 5).**

1. ¿Cómo calificas la experiencia? Puntaje de 1 a 5. Obligatoria. Es el número de E4.
2. ¿Llegaste como estudiante o como visitante?
3. ¿Qué te quedó claro de esta palmera? Comentario opcional.
4. ¿Qué mejorarías del QR o del mapa? Comentario opcional.

Se ofrece al cerrar el recorrido y también desde cualquier ficha (“Calificar la visita”). Una misma sesión anónima no se cuenta dos veces en el promedio.

**Eventos.** Solo dos tipos en el MVP: `escaneo` (apertura de `/i/{código}`) y `vista_de_mapa`. Se guardan el tipo, el individuo si aplica, la hora y la sesión anónima. No se guarda ubicación, ni nombre, ni teléfono.

**Tablero (administrador).** Escaneos por individuo, recorridos que llegaron a la pantalla de fin, satisfacción promedio y comentarios.

**Exportación.** CSV y JSON con fichas publicadas (sin datos de login) y con el resumen del piloto, para adjuntar al informe del concurso.

**Criterios de aceptación.**

- Completar la encuesta desde el fin del recorrido crea un registro y mueve el promedio del tablero.
- El export no contiene correos de editores ni identificadores que permitan reconocer a un visitante.
- Con cero respuestas, el tablero muestra el vacío con claridad y no un promedio en cero que parezca una mala evaluación.

**Requisitos:** RF-08, RF-16, RF-17, RNF-06.

---

## Fase 8 — PWA con poca señal

**Objetivo.** Que una ficha ya abierta, y el circuito, sigan disponibles si la señal del vivero se cae a mitad del recorrido.

**Comportamiento.**

- La app es instalable desde el navegador (manifiesto PWA). Instalarla es opcional: el camino principal sigue siendo el navegador.
- Al iniciar con red, se guarda el circuito publicado: lista de paradas, textos de las fichas publicadas y la foto principal de cada una.
- Cada ficha que el visitante abre queda en caché, incluidas sus fotos ya descargadas.
- Sin red, el inicio, el mapa (con el último estilo de mapa que se haya podido guardar) y las fichas cacheadas abren igual. Lo que nunca se abrió y no entró en la precarga muestra un aviso corto, no una pantalla en blanco.
- La encuesta y los eventos quedan en cola en el teléfono y se envían al volver la red.

**Criterios de aceptación.**

- Con red, abrir el inicio y la ficha de `PC-001`. Activar el modo avión. Volver a abrir esa ficha y el mapa del circuito: se ven.
- El progreso “visitado” se conserva sin red.
- El peso de la precarga de las 12 fichas (textos + foto principal) se revisa para que la primera visita en 4G siga cerca del límite de 3 s de la ficha. Si no cabe, se precargan textos de todas y fotos solo de las fichas ya visitadas, y se anota esa decisión aquí.

**Requisitos:** RF-07, RNF-03.

---

## Fase 9 — Despliegue y ensayo

**Objetivo.** Dejar el prototipo en HTTPS, con respaldo, y ensayar el relato de la presentación sobre datos que ya pasaron por el flujo real de publicación.

**Despliegue.**

- Front en el VPS, HTTPS obligatorio, dominio cuando el equipo lo elija.
- Respaldo diario de `palmcon.sqlite` con `server/respaldo.mjs` (14 copias) y una copia fuera del VPS.
- Usuarios reales: al menos un editor y un administrador. Sin contraseñas en el repositorio.
- `PUBLIC_BASE_URL` apuntando al dominio que irán a tener las placas. Recién entonces se generan los PDF definitivos.

**Contenido mínimo para presentar.**

- `PC-001` aguaje publicado, con verificación completa, foto con autor y licencia, y coordenada revisada (la de campo si ya existe; si no, la placeholder declarada como tal en la nota del individuo, nunca como medición real).
- Las otras 11 paradas del anexo A cargadas. Se publican solo las que tengan identificación, fuente y fecha. El resto permanece en borrador y no sale al público: el mapa del demo puede mostrar menos de 12 pines, y eso es correcto.
- Un QR de `PC-001` impreso en papel, aunque el material resistente a lluvia y sol se resuelva fuera del software.

**Ensayo, en este orden, con el teléfono de quien presenta.**

1. Inicio → Comenzar.
2. Escanear el QR de `PC-001` → ficha en dos toques como máximo (cámara y abrir el enlace).
3. Abrir distribución, usos y el mapa. Pasar a la parada siguiente.
4. Buscar otra especie por nombre común.
5. Llegar al fin y enviar la encuesta.
6. Entrar al admin, mostrar el estado de una ficha, el pin y el PDF del QR.
7. Abrir el tablero y exportar el JSON.

**Comprobaciones de campo (cuando las placas estén en el vivero).**

- Escanear con tres modelos de celular, de día y a la sombra.
- Caminar el circuito con la señal real y con el modo avión después de la primera carga.
- Confirmar en el lugar que el nombre común de la placa coincide con la planta. Si no coincide, la ficha vuelve a borrador: no se “arregla” el texto delante del público.

**Criterios de aceptación.**

- El ensayo completo ocurre en el dominio HTTPS, no en la laptop de desarrollo.
- E1 queda cubierto por la cantidad de individuos publicados con QR generado.
- E2 se mide una vez en 4G con el QR impreso.
- E4 y E5 se pueden mostrar con datos: promedio de la encuesta de prueba y ficha con revisor y fuente.
- Existe un volcado reciente de la base y se sabe quién lo restaura.

**Requisitos:** RNF-04, RNF-07, RNF-08, riesgos de QR, GPS y credibilidad científica.

---

## 4. Reparto sugerido

El spec ya asigna responsabilidades. El software no sustituye la identificación botánica.

| Trabajo | Quién | Cuándo |
|---|---|---|
| Confirmar el vivero, el permiso y cuáles de las 12 palmeras están de verdad | Todo el equipo, trámite con la facultad | Antes de imprimir placas |
| Confirmar nombre aceptado en POWO, nombre común y que la planta del sendero es esa especie | Ciencias Forestales | Antes de publicar cada ficha |
| Fotos propias, autor y licencia | Ciencias Forestales | Sustituyen a las de presentación en cuanto existan |
| Coordenadas con precisión e indicación de acceso | Ciencias Forestales en campo; Sistemas las carga | Fase 5 |
| App, QR, mapa, tablero, despliegue | Sistemas | Fases 0 a 9 |
| Recorrido con estudiantes o visitantes y entrevistas de 5 a 7 preguntas | Todo el equipo | Después del ensayo de la fase 9 |

Las entrevistas (¿qué entendiste?, ¿qué faltó?, ¿lo recomendarías?, ¿qué confundió del QR o del mapa?) alimentan el relato del emprendimiento. No son una pantalla más del MVP. Sus respuestas se guardan en el informe, y el software aporta las métricas E1–E5.

---

## 5. Riesgos y en qué fase se atienden

| Riesgo | Dónde se atiende |
|---|---|
| Publicar un nombre botánico incorrecto | Fase 1 (nada nace publicado) y fase 5 (no hay botón Publicar sin fuente, fecha y revisor) |
| El vivero se queda sin señal | Fase 8, más la lista de especies de la fase 3 |
| El sol o la lluvia dañan el QR | Pieza de la fase 6 (corrección alta, código legible) y buscador de la fase 3. El material físico lo define el equipo al imprimir |
| El GPS cae bajo el dosel | Precisión guardada en el individuo e indicación de acceso en texto (fases 4 y 5) |
| Fotos sin permiso | Autor y licencia obligatorios (fase 5). Las imágenes de presentación quedan marcadas para reemplazarlas |
| El mensaje mezcla Palmetum y PALMCON | Revisión de textos en las fases 0 y 9: la interfaz solo dice PALMCON |
| El tiempo no alcanza para todo | El corte natural es el final de la fase 6 más una ficha publicada: ya se puede escanear, leer y mostrar el admin. Las fases 7 y 8 son las que convierten ese corte en piloto medible y usable con mala señal |

---

## 6. Qué queda explícitamente para después del MVP

No se diseña pantalla ni API pública para esto. Solo se evita cerrarle la puerta en el modelo (taxón genérico, institución, textos de interfaz separados del contenido):

- Audioguías, otros idiomas, recorridos virtuales y experiencias interactivas.
- Un espacio por jardín o arboreto, facturación y marca blanca.
- Fichas de grupos que no sean palmeras.
- Servicios a otras instituciones: digitalización de colecciones, circuitos con QR, guías autoguiadas, contenido científico, turismo científico y mantenimiento.

---

## Anexo A — Semilla de especies (borrador, no publicar tal cual)

Lista de trabajo para el circuito piloto. Son palmeras comunes en los alrededores de Iquitos, con nombres científicos y nombres locales tomados de la literatura, en especial Balslev, Grandez, Paniagua Zambrana, Møller y Hansen, *Palmas (Arecaceae) útiles en los alrededores de Iquitos* (Revista Peruana de Biología 15, supl. 1, 2008).

**Estas fichas no están verificadas sobre las plantas del vivero.** Ciencias Forestales debe confirmar el nombre aceptado en POWO, la identificación del individuo y la redacción antes de pasar cualquier ficha a *publicada*. Donde el nombre local se usa para más de una especie, la tabla lo dice.

Hábitat y usos de abajo son un resumen para cargar el borrador, no una ficha definitiva. La categoría de conservación se deja vacía hasta consultarla en la Lista Roja de la UICN: si no hay evaluación, la sección no se muestra.

| Código | Nombre científico | Nombre local en Iquitos | Por qué entra al circuito | Hábitat para el borrador | Usos para el borrador (Balslev et al. 2008) |
|---|---|---|---|---|---|
| PC-001 | *Mauritia flexuosa* L.f. | Aguaje | La palmera más reconocible de la ciudad. Es el ejemplo ancla de la presentación | Aguajales y bosques inundables | Alimenticio (fruto, bebida, helado), construcción menor, fibras de la hoja joven, venta del fruto |
| PC-002 | *Euterpe precatoria* Mart. | Huasaí, chonta | Fruto y palmito presentes en el mercado de Iquitos | Bosques de la región, de amplia presencia | Alimenticio, medicinal, construcción (paredes, cercos), venta de palmito y fruto |
| PC-003 | *Oenocarpus bataua* Mart. | Ungurahui (también unguragui, hungurahui, siname) | Bebida y aceite muy conocidos | Tierra firme y suelos húmedos | Alimenticio (bebida tipo leche, aceite), medicinal, construcción, fibras |
| PC-004 | *Bactris gasipaes* Kunth | Pijuayo, chunda | Palma cultivada, fácil de reconocer en un vivero o chacra | Cultivada en comunidades y chacras | Alimenticio (fruto cocido, chicha, palmito), semilla y aceite; se comercializa el racimo |
| PC-005 | *Astrocaryum chambira* Burret | Chambira | Fibras de artesanía que se venden en la ciudad | Restingas, bosque secundario, cerca de poblados | Fibras (bolsas, hamacas, abanicos), fruto y semilla comestibles |
| PC-006 | *Phytelephas tenuicaulis* (Barfod) A.J.Hend. | Yarina, tagua | Semilla usada en artesanía. Confirmar en POWO si el nombre aceptado sigue siendo este o pasó a otro *Phytelephas* | Tierra firme de los alrededores de Iquitos | Hojas para techo, semilla (tagua) para artesanía, palmito |
| PC-007 | *Iriartea deltoidea* Ruiz & Pav. | Huacrapona, pona | Tronco usado en pisos y paredes. El nombre “pona” también se aplica a otras palmeras: confirmarlo frente a la planta | Bosque de tierra firme | Construcción (pisos y paredes), canastos ocasionales, palmito |
| PC-008 | *Socratea exorrhiza* (Mart.) H.Wendl. | Cashapona | Raíces zanco muy visibles, buenas para una parada didáctica. Confirmar el nombre local: en la zona también circula “pona” | Bosques de tierra firme y de inundación estacional | Construcción (pisos y paredes). La ficha debe citar la confirmación del nombre común |
| PC-009 | *Attalea phalerata* Mart. ex Spreng. | Shapaja | Hojas de techo muy usadas. “Shapaja” y “shebón” se aplican a varias *Attalea*: si el individuo es *A. butyracea*, se cambia la ficha, no el cartel a ciegas | Bosques y áreas abiertas | Techo, fruto y semilla comestibles, artesanía menor de la hoja |
| PC-010 | *Lepidocaryum tenue* Mart. | Irapay | La hoja con la que se arman las crisnejas de los techos en Iquitos. Confirmar en POWO frente al nombre antiguo *L. tessmannii* | Sotobosque | Techado. Es un uso central en la ciudad |
| PC-011 | *Mauritiella armata* (Mart.) Burret | Aguajillo | Permite comparar con el aguaje en la misma visita | Cerca de aguajales y zonas húmedas | Fruto comestible, construcción menor, techos temporales |
| PC-012 | *Aphandra natalia* (Balslev & A.Hend.) Barfod | Piassaba | Fibra distinta de la chambira; muestra que “fibra de palma” no es una sola especie | Bosques de la región | Fibra de la base de la hoja (escobas, cordelería), uso comercial de esa fibra |

**Reservas, si el vivero no tiene alguna de las 12 y hace falta llegar a 15 individuos o sustituir una parada.**

| Candidata | Nombre local | Nota |
|---|---|---|
| *Oenocarpus mapora* H.Karst. | Sinamillo, sinami | Pariente del ungurahui, presente en las comunidades del estudio |
| *Desmoncus polyacanthos* Mart. | Vara casha | Palma trepadora; el tallo se vende para canastas y muebles. Parada distinta al resto, que son palmeras de tronco erecto |
| *Cocos nucifera* L. | Coco | Cultivada, registrada en comunidades alrededor de Iquitos. Sirve si el vivero tiene un coco y no una de las nativas. En distribución va como cultivada, no como nativa de Loreto |

### Ejemplo ancla (`PC-001`) — campos que la fase 1 debe dejar llenos

El resto de la redacción lo ajusta Ciencias Forestales. Esto alcanza para desarrollar y para el primer ensayo interno.

- **Taxon:** *Mauritia flexuosa* L.f. Familia Arecaceae. Grupo: palmera. Fuente prevista: POWO, con fecha de consulta al momento de cargar.
- **Nombres comunes:** aguaje (español, Loreto). No inventar nombres en otras lenguas en el prototipo; si se agrega el urarina *alaá*, citar a Balslev et al. 2008.
- **Resumen (borrador):** Palmera alta de los aguajales, reconocible por su copa redonda y sus frutos cubiertos de escamas. En Iquitos el fruto se come, se prepara en bebidas y helados, y se vende en el mercado.
- **Hábitat (borrador):** Bosques inundables y aguajales de la Amazonía, abundante en Loreto.
- **Usos (borrador):** alimentario (fruto, palmito, bebidas); tradicional (fibras de la hoja joven para abanicos, canastos y soguilla); construcción ocasional del tronco. Cada uso lleva la fuente Balslev et al. 2008 hasta que el equipo la reemplace por su propia ficha.
- **Distribución:** cargarla desde POWO el día de la siembra. No escribir una lista de países de memoria.
- **Conservación:** vacío hasta mirar la Lista Roja UICN.
- **Individuo:** código `PC-001`, identificación verificada = no, coordenadas placeholder del vivero, precisión vacía, observación: “coordenada de desarrollo, reemplazar con GPS de campo”.
- **Foto:** una imagen de presentación con autor, licencia o la marca “generada para el prototipo”, y el aviso interno de que se sustituye por una foto del equipo antes de un uso público fuera de la presentación.

### Orden didáctico sugerido para las paradas

Aguaje → aguajillo (comparar dos palmeras de zonas húmedas) → huasaí → ungurahui → pijuayo → chambira → yarina → huacrapona → cashapona (raíces zanco) → shapaja → irapay → piassaba.

Ese orden se carga en el circuito y el admin puede cambiarlo cuando se conozca el sendero real.

---

## Estado de avance (2026-12-05)

| Fase | Estado | Notas |
|---|---|---|
| 0 a 3 | Hechas | Base, datos, ficha, inicio, lista y recorrido |
| 4 Mapa | Hecha | MapLibre + OpenStreetMap. Pines numerados con visitado/pendiente (marca ✓ además del color), botón "¿Dónde estoy?" (la ubicación no sale del teléfono), tarjeta con distancia e indicación de acceso cuando la precisión es peor que 15 m o no se midió. Con coordenada de desarrollo no se muestra distancia |
| 5 Administración | Hecha | Login con roles editor y administrador, editor de fichas, estados borrador / revisión / publicada, foto propia, posición en mapa o GPS, orden de paradas y usuarios. Falta probar la foto desde un celular real |
| 6 QR imprimible | Hecha | `/admin/qr`: placa de 80 × 105 mm a 300 ppp (QR nivel Q de ~6 cm, código, nombre común, frase), PNG, PDF por placa y planilla A4 de 3 × 3 con marcas de corte |
| 7 Encuesta y evidencia | Hecha | Encuesta de 4 preguntas, sesión anónima, un envío por teléfono, eventos `escaneo` y `vista_de_mapa`, cola local, resultados en `/admin/resultados` y exportación CSV/JSON |
| 8 PWA con poca señal | Hecha en la app, sin verificar el service worker | Copia local del circuito, teselas y fotos por caché de ejecución, aviso de modo sin señal |
| 9 Despliegue | Piloto en línea | VPS propio con nginx y HTTPS. Falta dominio propio antes de imprimir placas y respaldo programado |

### Decisiones tomadas en esta etapa

- **La app nunca queda en blanco.** Parte de la última copia guardada (o del borrador) y reemplaza por lo publicado cuando el servidor responde.
- **El worker de MapLibre se empaqueta explícitamente** (`?worker&url`). En desarrollo funcionaba sin eso, pero en el build de producción el mapa no cargaba.
- **Precarga (fase 8):** se guardan los textos de todas las fichas (copia local) y las fotos solo de las fichas que el visitante abre. La precarga de las 12 fotos principales queda descartada hasta conocer el peso de las fotos reales.
- **Teselas:** solo se guardan las que el visitante llegó a ver, porque la política de OpenStreetMap no permite descargas masivas.
- **Encuesta:** las preguntas 3 y 4 se guardan unidas en la columna `comentario` ("Quedó claro: … / Mejorar: …").
- **Sin base conectada** la encuesta se muestra pero declara que no guarda la respuesta.

### Cómo se probó

- Recorrido completo, encuesta, cola, y la API real (salud, circuito con ETag, eventos, encuestas, límites, token de administración, rutas fuera de `dist/`) contra el servidor propio, en el navegador a 390 px.
- QR de las placas: se decodificaron con jsQR, también con un parche gris sobre el código.
- Migraciones y semilla: en Postgres embebido (PGlite), incluida la comprobación de la fase 1 y las restricciones nuevas.
- **No probado:** el service worker (el navegador integrado no lo registra), el despliegue en un VPS real, Safari iOS y Android reales, y la impresión física.
