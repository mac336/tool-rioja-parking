# Changelog — Rioja 25

Cambios funcionales relevantes, más recientes arriba. Cada entrada nueva se añade
al implementar el cambio (ver `CLAUDE.md` → Forma de trabajo).

## 2026-11-26

- **v1.61.0 · Solo el administrador edita o borra mensajes de otros, botón «ojo»
  y popup al entrar (migs. 0065 y 0066).**
  - **Permiso nuevo «Editar y borrar mensajes de otros»**
    (`gestionar_mensajes_ajenos`), para avisos, anuncios, incidencias y
    sugerencias. Hoy solo lo tiene el administrador. «Publicar …» sigue dejando
    publicar directo, pero ya **solo deja editar y borrar lo propio**; y quien
    aprueba publicaciones ya solo aprueba o rechaza lo **pendiente**. Antes,
    cualquier vecino (que en producción tiene los cuatro «Publicar») podía
    reescribir o borrar los mensajes de otros, incluso un aviso firmado
    «Administrador». Lo imponen las reglas de la base de datos, no solo la
    pantalla.
  - **Ojo (visible / no visible)**: el administrador puede ocultar un mensaje
    sin borrarlo. Los vecinos dejan de verlo en el tablón, en Inicio, en
    Sugerencias y en sus comentarios; él lo sigue viendo atenuado con «NO
    VISIBLE». Los «me gusta» y comentarios se conservan.
  - **Mostrar como popup**: un mensaje sale en una ventana al entrar en la app
    hasta que cada persona pulsa «Entendido» (una vez por persona, sin
    desmarcar). Deja de salir con su fecha de fin, al apagarlo o al ocultarlo.
    No le sale a quien lo publicó; varios a la vez van en cola (máx. 3,
    urgentes primero). El administrador ve «Leído por N de M personas · X de Y
    pisos». En «Ver como» se ve de muestra y el «Entendido» no cuenta.
  - **Acciones de cada tarjeta en un botón ⋯**: Editar, «Visible para los
    vecinos», «Mostrar como popup», «Marcar como cerrada» y «Borrar…» aparte,
    en rojo. Sustituye al lápiz y la papelera sueltos, que no cabían en móvil.

## 2026-11-22

- **v1.60.0 · Las sugerencias ya se pueden editar desde Gestión → Mensajes**,
  como el resto de mensajes: **título, texto, fecha de fin y prioridad**. Es una
  **edición del mismo mensaje** (no se borra y se vuelve a crear), así que
  **conserva todos sus me gusta**. La firma no se toca: la sugerencia sigue
  mostrando a quien la propuso.
  - **Se retira la regla del mes** en el tablón de Inicio: una sugerencia
    **sin fecha de fin ya no desaparece nunca**. **Con fecha de fin**, sale
    hasta ese día (incluido) y después deja de verse en Inicio. En Servicios →
    Sugerencias se ve «Abierta hasta el …» o «Terminó el …», y sigue
    pudiéndose votar siempre.
  - Sin cambios en la BD: la RLS ya permitía editar a quien tiene
    `publicar_sugerencia`.

## 2026-09-24

- **v1.59.1 · Los consejos se van relevando solos cada 20 segundos**, con un
  fundido suave, en vez de cambiar solo al entrar en la portada. Se **detiene con
  la app en segundo plano** (no gasta batería ni consume rotación sin que nadie
  lo lea) y respeta «reducir movimiento». Los consejos se piden **una sola vez
  por sesión**: el relevo trabaja sobre la lista ya descargada y no toca la red.

- **v1.59.0 · Consejos de convivencia en el hueco de la portada (mig. 0064):**
  cuando un vecino abre la app y **no tiene nada que mirar** (ni turno de
  parking, ni reserva, ni recordatorio) queda un hueco vacío en la portada. Ahora
  ahí aparece un **recordatorio de una norma de la comunidad**, discreto, al pie.
  - **Nunca desplaza información real**: si hay algo que contarle, no sale. Y si
    el hueco es pequeño se calla; si da para dos líneas, usa la versión larga.
  - Va **rotando por orden**, uno por apertura.
  - **Editables en Gestión → Consejos**: añadir, cambiar, apagar o borrar sin
    desplegar nada, con posibilidad de limitar uno a una temporada (los de
    piscina, por ejemplo).
  - Los 5 iniciales los revisó y aprobó el usuario uno a uno: plazas exteriores,
    abrir la puerta a desconocidos, reservar zonas comunes desde la app, anular
    la reserva que no se use y asomarse a Mi Comunidad.

- **v1.58.2 · Arreglado: no se podían escribir espacios en un comentario.** El
  post-it del tablón se comporta como un botón y captura **Espacio y Enter** para
  abrirse. Los eventos de React **suben por el árbol de componentes aunque el hijo
  esté en un portal**, así que cada espacio escrito en el popup llegaba hasta esa
  nota, se cancelaba… y encima abría el visor. Ahora la nota solo atiende al
  teclado cuando el foco está **en ella**, y el popup no deja escapar sus eventos.

- **v1.58.1 · Arreglado: el icono de comentarios no abría el popup.** Al pulsarlo
  en el tablón de Inicio solo se oscurecía la propia tarjeta y no aparecía nada.
  El post-it está **ligeramente girado** (`transform`), y en CSS un ancestro con
  `transform` se convierte en el marco de referencia de sus hijos `fixed`: el
  popup quedaba **encerrado dentro de la nota** en vez de ocupar la pantalla.
  Ahora se monta fuera del árbol (portal). El **visor de fotos** tenía el mismo
  fallo latente por el mismo motivo y queda arreglado de paso.

- **v1.58.0 · La app pide 24 cosas menos a la red en cada pantalla:** cada
  función de datos llamaba a `auth.getUser()`, y eso es **siempre un viaje al
  servidor de Auth**. Una sola carga de Inicio disparaba un puñado de ellos, y
  cuando Auth tenía un pico (12–21 s medidos) se acumulaban y la app se atascaba
  entera. Ahora se lee la sesión **de local, sin red**; la seguridad no cambia
  un ápice, porque quien decide siempre ha sido la RLS en el servidor. La
  validación contra el servidor se mantiene donde importa: al entrar.

- **v1.58.0 · Se acabaron las pantallas girando para siempre:** el cliente de
  Supabase no tenía **ningún límite de espera**. Una petición atascada no falla
  nunca —ni resuelve ni rechaza— y como la app solo reacciona a errores, la
  pantalla se quedaba cargando indefinidamente (pasaba en **Vecinos** y en el
  **login**, que se quedaba en «Entrando…»). Ahora hay un tope de **20 s** (90 s
  para subir fotos, que con mala cobertura tardan más): al agotarse, la pantalla
  muestra su **error con botón de reintentar** en vez de girar sin fin.
  - Diagnóstico: los picos venían del **servidor de Auth** de Supabase (12–21 s
    en `/auth/v1/`), no de la base de datos, que respondía en 50–170 ms.

- **v1.57.0 · Comentar y compartir desde la propia tarjeta:** cada tarjeta lleva
  ahora al pie una **barra discreta** al estilo de las redes, con **comentar** y
  **compartir**, tanto en el **tablón de Inicio** como en el visor.
  - **Comentar** abre un **popup** con el hilo: se leen los comentarios de los
    demás y se escribe el propio sin salir de donde estabas. Ya no hace falta
    abrir la tarjeta primero. El número junto al icono se actualiza al instante.
  - **Compartir** genera una **captura de la tarjeta** y la pasa al menú del
    móvil (WhatsApp, Telegram, correo…), como en cualquier app. En escritorio,
    donde no existe ese menú, descarga la imagen. Los propios botones no salen
    en la foto.
  - La librería de captura se descarga **solo al pulsar Compartir** (chunk
    aparte, ~5 KB gzip): el arranque de la app no engorda por esto.

## 2026-09-24

- **v1.56.0 · Comentarios en las tarjetas del tablón (mig. 0063):** los vecinos
  pueden **responder** a una incidencia, un anuncio o una sugerencia, al estilo de
  una conversación. Se escribe desde el **visor** (al abrir la tarjeta); el
  post-it de Inicio solo muestra el **contador**, porque la Home no scrollea.
  - Los **avisos NO admiten comentarios**: son comunicados de la administración y
    no queremos convertir un corte de agua en un hilo de quejas. Lo impide la RLS.
  - **Autor siempre visible** (nombre · piso). Publicación **directa**, sin cola:
    a cambio, el autor o la gestión pueden **borrar** cualquier comentario y
    cualquiera puede **reportarlo** (1 por persona; solo marca, no oculta).
  - Al escribir se recuerdan las **normas de convivencia** que el vecino ya aceptó
    al entrar por primera vez: sin insultos ni comentarios que inciten a una pelea.
  - Permiso **«Comentar en el tablón»** configurable por rol (todos menos el
    tester). Push **solo al autor** de la tarjeta, para no saturar.
  - Los comentarios **mueren con su tarjeta** (cascade), como los likes y las fotos.

- **v1.56.0 · Cerrar incidencias + pestaña «Caducados»:** las incidencias no
  caducaban nunca, así que una ya resuelta se quedaba en el tablón para siempre.
  Ahora hay botón **«Marcar como cerrada»** (le pone fecha de caducidad ayer: deja
  de verse, **no se borra**) y una pestaña **Caducados** —solo para el admin de la
  app— donde se borran de verdad las tarjetas que ya no se ven, con sus
  comentarios y fotos.

- **v1.55.0 · Firmar en nombre de otro pasa a ser un permiso (mig. 0062):** el
  selector de firma del asistente ofrece «Administrador», «Conserje», «la Junta»
  **y todos los pisos**, así que cualquiera que llegara al alta directa podía
  publicar **a nombre de otro vecino**. Ahora hace falta el permiso nuevo
  **«Firmar en nombre de otros»** (`elegir_firma`), activo por defecto en gestión
  y conserje. Quien no lo tiene **ni ve el paso**: publica sin firma y el post-it
  muestra **quién lo ha creado** (nombre · piso). Lo impone un **trigger en la
  BD**, no solo la interfaz — comprobado en producción: un vecino que intenta
  firmar «Administrador» acaba sin firma, y la junta sigue firmando «la Junta».

- **v1.54.1 · Los permisos de publicar dicen lo que hacen:** en Gestión →
  Permisos, «Publicar incidencias» se describía como *«Crear y editar
  incidencias»*, sin avisar de que ese permiso **publica directo, saltándose la
  aprobación**. Quien lo activaba no podía saberlo. Los cuatro `publicar_<tipo>`
  pasan a decir *«Publica … DIRECTAMENTE en el tablón, sin pasar por
  aprobación»*. Solo cambia el texto: ningún permiso se ha tocado.

## 2026-09-17

- **v1.54.0 · Un solo asistente para crear mensajes + arreglado el borrado:**
  - **Unificación:** los **tres** formularios que había (Buzón → Publicar, Gestión
    → Mensajes → Nuevo y Servicios → Sugerencias → Nueva) pasan a abrir el mismo
    **asistente por pasos**. El paso 1 es de **botones** (icono + nombre) en vez
    de desplegable, y si entras desde el buzón pulsando «Incidencia» ese paso se
    **salta**. Los textos son los del buzón, por tipo («¿Qué quieres reportar?»,
    «Describe el problema»…), y **«¿Dónde lo publicas?» es ahora un paso**.
    **La publicación no cambia**: el buzón sigue yendo a aprobación y la gestión
    sigue publicando directo.
  - **Aspecto fijo por tipo:** la **incidencia** sale siempre con estilo *Problem*
    y papel rosa, y la **sugerencia** con un estilo nuevo de **foco** (*Idea*) y
    papel lila — sin preguntar y sin mostrar selectores. Solo **aviso y anuncio**
    eligen estilo y color. La sugerencia tampoco elige importancia (normal).
  - **Arreglado: no se podía borrar ningún mensaje con fotos** (mig. **0061**).
    Supabase prohíbe borrar de `storage.objects` por SQL (`42501`) y el trigger de
    la 0036 hacía exactamente eso: lanzaba excepción y tumbaba el borrado entero,
    fallando **en silencio** en la app. Ahora las fotos se borran con la **Storage
    API** antes que el mensaje —que además es lo único que libera el espacio— y el
    botón Borrar avisa si algo falla.

## 2026-09-17

- **v1.53.0 · Fotos también al crear desde Gestión → Mensajes:** el asistente de
  **Nuevo mensaje** gana el selector de **1–2 fotos** en el paso *Mensaje* (todos
  los tipos menos sugerencia), con la misma compresión que el buzón (lado máx.
  1600 px y borrado de la ubicación EXIF). Antes solo se podían adjuntar desde
  Buzón → Publicar. Al **editar** no se ofrece: las fotos existentes no se tocan.
  - Migración **`0060`**: la política `adj_ins` no contemplaba al que **publica
    directo** (su mensaje nace ya `publicado`, así que no encajaba en ninguna rama
    y la RLS rechazaba las fotos). Se añade esa rama para el **autor** que tiene
    `publicar_<tipo>`; sigue sin poder tocar las fotos de otros.
  - La subida se unifica en un helper `subirFotos()` que usan las dos vías, y pasa
    a declarar el **tipo real** del fichero (`foto.type`) en vez de asumir WebP.

## 2026-09-17

- **v1.52.0 · Las fotos de las incidencias vuelven a verse + aviso en la nota:**
  - **Arreglo:** las fotos no se veían **por la CSP**. `img-src` era
    `'self' data: blob:` y las fotos se sirven desde
    `https://<proyecto>.supabase.co/storage/...` (otro origen), así que el
    navegador las bloqueaba. El fichero, la RLS y la URL firmada estaban bien; solo
    faltaba el permiso. Añadido `https://*.supabase.co` a `img-src`
    (`connect-src` ya lo tenía: cada directiva va por su cuenta).
  - **Nuevo:** el post-it de la Home muestra un **distintivo con el nº de fotos**
    cuando la nota lleva; al pulsarla, el visor las despliega bajo el texto.
  - Detectado de paso (sin corregir): en Safari/iOS el reencodado a WebP **cae a
    PNG en silencio**, así que se suben ~2 MB en vez de ≤800 KB. Ver `specs/16`.

## 2026-09-06

- **v1.51.0 · Ceder plaza de parking: SUSPENDIDO:** decisión del usuario —
  *"el ceder plaza no está funcionando, vamos a desaparecerlo un tiempo"*.
  Se apaga la Parte 2 entera del módulo Parking: el formulario **"¿Cedes o
  necesitas plaza?"**, el panel **"Demanda actual"**, **"Mis avisos de
  plaza"** y, para la gestión, **"Reasignar huecos"**. La pantalla de
  Parking queda solo con la rotación (esta quincena, mis próximos turnos y
  la tabla de 6 plazas), que **no cambia ni una línea**. Con
  `parking_cesiones` en 0 filas en producción y sin ninguna reasignación
  registrada nunca en el histórico, la función no llegó a usarse; al mirar
  el código se ve además por qué: la reasignación no altera la rotación y el
  vecino que recibe una plaza no lo ve en ninguna pantalla ni recibe aviso
  (diagnóstico completo en `70-impact-2.md`, no se arregla ahora, queda
  registrado). **No se borra nada**: la tabla, sus políticas de seguridad, el
  histórico y el código quedan conservados y marcados, apagados por un
  interruptor de código (`CESIONES_ACTIVAS`) y, en el servidor, revocando el
  permiso de escritura sobre esa tabla (mig. 0059) para que nadie pueda
  seguir creando avisos aunque no se vean en pantalla. Se puede reactivar el
  día que se decida arreglar el diseño (ver `specs/08`).

- **v1.50.1 · Parking sin la nota informativa:** retirado el aviso «Solo turismos.
  Los cambios de turno, hasta el sábado a las 20:00.» de la pantalla de Parking, a
  petición del usuario. La norma no cambia (sigue en `specs/08`, Parte 1); solo deja
  de ocupar sitio en la pantalla.

- **v1.50.0 · Sugerencias con más de un mes fuera del tablón + invitación a
  sugerir cuando está vacío:** decisiones del usuario —
  *"quiero que para las sugerencias, una vez que pase más de 1 mes, las
  ocultes del tablón principal y que solo sean visibles desde el menú de
  Servicios → Sugerencias, donde los vecinos pueden seguir votando por
  ellas"* y *"cuando no haya nada en el tablón, pon esta invitación a sugerir
  algo"*. Una sugerencia deja de verse en el **tablón de Inicio** a los **30
  días naturales** desde su última actividad (creación o edición: editarla
  la "resucita"), pero sigue **completa en Servicios → Sugerencias**, con
  autor y sus **likes** de siempre — esa pantalla no cambia, nunca tuvo
  límite de antigüedad. Constante `DIAS_SUGERENCIA_EN_TABLON` en la nueva
  `src/features/mensajes/actividadTablon.ts` (función pura
  `esActividadDeTablon`, extraída de `HomePage.tsx`, con 14 tests). Cuando el
  tablón queda **vacío** (nada que mostrar, ni una incidencia), en vez del
  antiguo "No hay novedades…" se ve una **tarjeta-invitación** (fondo lila,
  borde discontinuo, icono, titular, texto y botón **"Escribir una
  sugerencia"** que abre Buzón → Publicar ya en tipo Sugerencia —
  `/buzon?publicar=sugerencia`, nuevo soporte de query param en
  `PublicarPanel`— + enlace a Sugerencias). El botón no se ve para el
  **tester** (solo lectura). Detalles y escenarios en
  `specs/16-modulo-mensajes-y-tablon.md`.

- **Calendario · festivos nacionales de 2027 (mig. 0058):** añadidos los 9 días
  festivos de 2027 que ya son ciertos (fiestas nacionales que no caen en domingo).
  El calendario laboral 2027 de la Comunidad de Madrid **aún no está publicado**
  (se aprueba a finales de septiembre; los 2 locales del municipio, en diciembre),
  así que **faltan** Jueves Santo, el 2 de mayo, la Asunción —los dos últimos caen
  en domingo y se trasladan— y San Isidro y la Almudena. El pie de la lista lo dice.
  Sin cambios en la app: no sube la versión del front.

- **v1.49.2 · El aviso de los eventos de la comunidad se adelanta a una semana:**
  el recordatorio de la portada de un evento de la comunidad (junta, cierre de la
  piscina…) aparece ahora **desde 7 días antes** en vez de 3, con el texto «en N
  días» hasta la víspera («mañana») y el día («hoy»). Los **festivos no cambian**:
  se siguen avisando solo el día de la celebración. Constante
  `VENTANA_COMUNIDAD_DIAS` en `gadgetsHome.ts`; ver `specs/21`.

## 2026-09-06

- **v1.49.1 · Calendario: los festivos pasados se borran solos:** decisión del
  usuario — *"No quiero fechas antiguas. Quiero que si ya pasó el festivo lo
  borres directamente. Si es de la comunidad sí se pueden quedar las
  fechas."* Migración **`0057_purgar_festivos_pasados.sql`** (mismo patrón que
  `purgar_cesiones`/0030): función `purgar_festivos_pasados()` con job de
  `pg_cron` diario a las 03:25 que borra físicamente todo `tipo='festivo'` con
  `coalesce(fecha_fin, fecha)` anterior a hoy en Europe/Madrid; los eventos de
  **comunidad nunca se tocan** (histórico indefinido en «Pasados (este año)»).
  En el cliente, la sección «Pasados (este año)» de `/calendario` deja de
  mostrar festivos de inmediato (no espera al cron): solo lista comunidad, y
  desaparece por completo si no queda ninguna. Detalles y escenarios C27/C28
  en `specs/21-modulo-calendario.md`.

## 2026-09-05

- **v1.49.0 · Calendario (festivos de Madrid + fechas de la comunidad):**
  - Nueva pantalla **`/calendario`**, 8ª y última celda de Servicios (icono
    `CalendarRange`, terracota): lista en modo lista (sin rejilla mensual) con
    «Próximos» agrupados por mes y «Pasados (este año)» plegada. Cada vecino ve
    los **días no laborables de Madrid capital** (14 festivos de 2026, con su
    fuente oficial) y las **fechas de la comunidad** (cierre de piscina, junta,
    etc.); ver la lista no requiere permiso, solo tener la cuenta activa.
  - La **gestión** (presidente, vicepresidente, administrador de finca, junta;
    app_admin siempre) da de alta, edita y borra eventos desde una hoja modal
    (título, fecha, fecha fin opcional, nota, tipo y fuente si es festivo),
    detrás del nuevo permiso **`gestionar_calendario`** (Panel → Permisos, grupo
    «Calendario»; el conserje no lo tiene por defecto). La RLS es la barrera
    real; el botón «Nueva» y las acciones Editar/Borrar son solo UX.
  - **Recordatorio en la Home**: el bloque de gadgets contextuales pasa a tener
    **cupo 2** con prioridad parking > reserva > calendario — el aviso de
    calendario (evento de comunidad desde 3 días antes, festivo solo el día)
    solo aparece si parking o reserva dejan hueco. Refactor `GadgetContextual`
    (markup único de la tarjeta, sin cambio visual en parking/reserva).
  - Migración **`0056_calendario.sql`**: tabla `calendario_eventos` (sin hijos,
    borrado físico, `created_by` se conserva a `null` si se borra la cuenta),
    RLS, grants explícitos, permiso sembrado y los 14 festivos de 2026 (BOCM
    229 y BOCM 296, consultados 2026-09-05). 2027 **no** se siembra (sin fuente
    oficial todavía); la lista avisa «Festivos de AAAA: pendientes de
    publicación oficial» para los años a la vista sin festivos sembrados.
  - **Sin notificaciones**: crear un evento no dispara push ni campana (decisión
    explícita); el recordatorio de la Home es el único aviso. Sin exportación
    `.ics` (fuera de alcance de esta primera versión). Detalles en
    `specs/21-modulo-calendario.md`.

## 2026-07-27

- **Ops · Continuidad de BD Nivel 0 (keep-alive + health check):** workflow
  `db-keepalive` que cada 6 h pinga `public._health` vía REST con la clave anon.
  Evita la **pausa del free-tier de Supabase a los 7 días**, hace de health check
  externo y avisa por email/webhook si la BD no responde. Sin cambios en la app
  (por eso no sube la versión del front). Detalles y avisos en `specs/10`.
  - Migración **`0055_health.sql`** (renumerada: nació como `0011`, que ya estaba
    ocupado por `0011_push_subscriptions` y habría roto el orden en `db reset`).
  - Política RLS de solo lectura, ahora **idempotente** (`drop policy if exists`),
    con aserciones nuevas en `tests/rls/rls_test.sql`.

- **v1.48.1 · Analítica de Vercel operativa:** activado Web Analytics en el panel
  de Vercel y arreglado lo que impedía que funcionase:
  - El **rewrite SPA de `vercel.json` se tragaba `/_vercel/insights/script.js`**
    (lo devolvía como `index.html`), así que el script nunca cargaba y no se
    medía nada. Ahora el patrón excluye `/_vercel/`.
  - `<Analytics>` recibe `mode` explícito: en desarrollo usa el script de
    depuración (solo consola, no envía datos) en vez de pedir un endpoint que en
    localhost no existe.
  - Sin cookies ni identificación del visitante, y servido desde el propio
    dominio: no hace falta tocar la CSP. Ver `specs/10`.

## 2026-07-22

- **v1.48.0 · Post-its: color pastel + prioridad invisible del tablón:**
  - **Color del post-it**: al crear/editar un mensaje (gestión) se puede elegir un
    **color pastel** para el papel (7 pasteles; combinable con el estilo de
    temporada). Catálogo `PASTELES` en `postit.ts`; en BD se guarda la clave.
  - **Prioridad del tablón (`grado` 1..3, invisible)**: ordena el tablón de la
    **Home** por grado (Alta→Baja) y, a igual grado, lo más reciente arriba.
    Por defecto: **incidencia Alta · aviso Media · anuncio Baja**. No se muestra
    ninguna etiqueta; sirve para subir p. ej. un anuncio por encima de todo.
    Solo la Home cambia de orden (las listas de Mensajes siguen por fecha).
  - **Seguridad en BD** (mig. 0054): un trigger limpia `grado`/`color` si quien
    escribe no tiene `publicar_<tipo>` — los vecinos que proponen desde el buzón
    no pueden fijarlos (ni los ven en su formulario).

## 2026-07-21

- **v1.47.0 · Aviso de actualización a los desactualizados:**
  - La app **registra su versión** al arrancar (`profiles.app_version`, mig. 0053).
  - Botón **"Avisar a los desactualizados"** en Gestión → Configuración (app_admin):
    envía un push **solo a quien no está en la última versión** (o desconocida),
    pidiéndoles **cerrar la app del todo y reabrirla**; el texto se adapta a
    **iPhone/Android** por el `user_agent`. Edge `avisar-actualizacion` (solo
    app_admin). Devuelve a cuántos dispositivos se envió.

- **v1.46.0 · Retirado el modo festivo + horarios de zonas:**
  - **Retirado el modo festivo** "¡Vamos España!" (confeti, banderines, banner,
    splash festivo y el flag `festivo_campeones`): la app vuelve a su aspecto
    normal. Eliminados `src/lib/festivo.ts`, `src/features/festivo/*`, el balón y
    las animaciones de confeti; borrada la fila `festivo_campeones` de `app_config`.
  - **Reservas:** el **Jardín** y la **Piscina** se pueden reservar hasta las
    **23:00** (antes 22:00 y 21:00). Al seleccionar la **piscina** se avisa (ámbar)
    de que el **horario de baño es hasta las 21:00** (socorrista).

- **v1.45.1 · Fix viewport iOS + aviso de hora máxima en reservas:**
  - **Fix app "encogida"** al abrir desde una notificación (iOS): al volver a
    primer plano (push, cambiar de app, bfcache) iOS a veces reportaba mal la
    altura y la app quedaba en la mitad de arriba con hueco gris abajo. Ahora se
    **recalcula `--app-h`** al `pageshow`, `focus` y `visibilitychange` (con
    reintentos, porque iOS asienta la altura un instante después).
  - **Reservas:** en el paso de horario se indica que la **hora máxima es las
    23:00** (acuerdo de la Junta) y, si se elige terminar a las 23:00, aparece un
    aviso pidiendo **colaboración con el volumen** al finalizar (residencia cercana).

## 2026-07-20

- **v1.45.0 · Encuestas de tipo JUNTA (asistencia + votos reales/sondeo):**
  - Nuevo tipo de votación **Junta** (mig. 0052): cada **punto** se aprueba o
    rechaza. Al abrirla, el vecino dice si **asiste** y si quiere **votar por la
    app**; el voto es **real** solo si no asiste y vota por la app (si no, es
    **sondeo**), para trasladarlo al conteo de la junta.
  - **Resultados generales** (todos, en vivo, anónimos): por punto, aprobar/rechazar
    (sondeo + reales). **Detalle REAL por piso** (qué votó cada piso) solo para
    **administrador de finca + app_admin**, impuesto en RLS/funciones, no en la UI.
  - Creación con modo "Junta" (lista de puntos); voto y resultados en `JuntaVote`.

- **v1.44.2 · Reservas: se atribuyen al PISO, no a quien las crea:**
  - En la **agenda** ya no aparece quién creó la reserva (p. ej. el conserje):
    solo el **piso** (vivienda). En el **dashboard**, el ranking de reservas se
    cuenta **por piso**, no por la persona que la registró. Así el conserje deja
    de salir el primero por reservar a nombre de otros. Sin cambios de BD (la
    tabla `reservas` ya guardaba la vivienda).

## 2026-07-19

- **v1.44.1 · Modo campeones con corte automático (fin del lunes):**
  - El interruptor "España campeones 2026" se **apaga solo el martes** (00:00 del
    21-07, `CAMPEONES_HASTA`): dura todo el lunes y el martes desaparece aunque
    quede encendido. `modoFestivo` = base hasta el corte O (campeones y antes del martes).

## 2026-07-18

- **v1.44.0 · Festivo: cuenta atrás en vivo hasta la final:**
  - En vez de "Final del Mundial · mañana 21:00", el banner y el splash muestran
    una **cuenta atrás en vivo**: *"Final del Mundial · quedan X h y Y min"* (se
    refresca cada 30 s). Al llegar la hora: "¡ya está en juego!". `useCuentaAtras`
    hacia `FINAL_MUNDIAL_MS` (19-07-2026 21:00). Con "campeones" activo no se
    muestra subtítulo.

- **v1.43.3 · Confeti que CAE (y se mueve con "reducir movimiento"):**
  - Ahora el confeti **cae de arriba abajo** con giro y balanceo (keyframes en
    `vh`, sin `var()` dentro del @keyframes → válido en iOS). La animación va en
    una custom prop `--conf-anim` y se **exceptúa** del bloqueo de
    `prefers-reduced-motion` (el confeti es decorativo/temporal), así que cae
    también en iPhones con "Reducir movimiento" activo.

- **v1.43.2 · Fix: confeti no se veía (ni web ni móvil):**
  - Las piezas seguían partiendo de `top:-24px` (fuera de pantalla) y las
    animaciones nuevas solo las mueven ±30px, así que nunca entraban. Ahora se
    reparten con `top` aleatorio **dentro** de la pantalla (0–92%) → visibles en
    web y móvil, animen o no.

- **v1.43.1 · Festivo: confeti visible en iOS + splash como PREVIA:**
  - **Confeti en iOS**: se veía el banner/splash pero no el confeti. Las piezas
    partían fuera de pantalla y dependían de `var()` dentro de `@keyframes` (que
    Safari maneja mal) y de la animación (que "Reducir movimiento" neutraliza).
    Ahora las piezas se reparten **ya en pantalla** y la animación usa valores
    fijos → se ven aunque no animen.
  - **Splash festivo = PREVIA temporal**: el "¡Vamos España!" es una pantalla
    **antes** de la bienvenida original; al pulsar **Entrar** se llega a la
    **welcome de siempre** (no la sustituye). Fuera del modo festivo, arranca
    directo en la welcome original.

- **v1.43.0 · Modo festivo "¡Vamos España!" + Vercel Analytics:**
  - Decoración temporal (final del Mundial): **confeti animado**, **banderines** y
    **banner** en la Home, y **splash de arranque festivo** (balón + franjas de
    bandera + confeti). Respeta `prefers-reduced-motion`. `src/lib/festivo.ts` +
    `src/features/festivo/*`. Se muestra **solo hasta el 19-07-2026 23:00**; luego
    la app vuelve al aspecto normal sin rastro.
  - **Interruptor en Gestión → Configuración** (`festivo_campeones`, def. OFF):
    al activarlo el texto pasa a **"¡ESPAÑA CAMPEONES 2026!"** (sin la línea de la
    final) y la decoración se mantiene aunque haya pasado la fecha.
  - **Vercel Analytics** activado (`@vercel/analytics`, `<Analytics/>` en el arranque).

- **v1.42.0 · Crear mensajes paso a paso:**
  - El formulario de "Nuevo mensaje" (gestión) pasa a ser un **asistente paso a
    paso** (como reservas): tipo → título → mensaje → importancia (aviso/incidencia)
    → firma → opciones (caducidad + estilo) → **resumen y publicar**, con "Paso X
    de N" y barra Atrás/Siguiente. También se usa al **editar**.

- **v1.41.1 · Fix: barra del asistente de reserva tapada por el TabBar:**
  - El asistente de nueva reserva usaba `app-viewport` dentro del `<main>` y la
    barra Atrás/Siguiente quedaba **detrás del TabBar**. Ahora el layout es normal
    y la barra es **sticky** justo encima del TabBar (siempre visible y accesible).

- **v1.41.0 · Aviso push de reservas del jardín (permiso por rol):**
  - Nuevo permiso configurable **`avisar_reservas_jardin`** (mig. 0051): quien lo
    tenga **recibe una notificación** cuando alguien reserva el **jardín**
    (*"{vivienda} ha reservado el jardín para el {fecha}"*). Por defecto solo el
    **conserje** (editable en Panel → Permisos). Lo dispara `crearReserva` → Edge
    `notificar` (kind `reserva_jardin`), que comprueba en servidor si es el jardín
    y excluye a quien reservó.

- **v1.40.0 · Reservas rediseñadas (Mis reservas + asistente) y scroll de Mensajes:**
  - **Reservas**: al entrar se ven **directamente "Mis reservas"** con un botón
    **"Nueva reserva"** arriba. Ese botón abre un **asistente paso a paso** (una
    pregunta por pantalla: zona → día → horario → invitados → resumen), en vez del
    formulario largo de antes. `NuevaReservaPage` + `MisReservasLista`;
    `/reservas/mias` redirige a `/reservas`.
  - **Mensajes**: el scroll horizontal de las 4 pestañas de tipo ahora se queda
    **solo en esa fila** (antes desplazaba toda la pantalla).

- **v1.39.0 · Reservas por horas completas + arreglo del aviso de solicitudes:**
  - **Reservas por horas cerradas**: la hora se elige en **desplegables sin
    minutos** (antes el selector pedía minutos y confundía). El rango de horas sale
    de las franjas de las zonas y se mantiene la validación por zona.
  - **Arreglo push de nuevas solicitudes de acceso**: `solicitar-acceso` ahora
    **envía el aviso a la gestión directamente** en vez de llamar a otra función
    (`notificar-admin`). Desde que Supabase migró las claves a `sb_secret…`, el
    gateway rechazaba esa llamada función-a-función (401) y el aviso no se enviaba;
    ahora sí. (Diagnóstico confirmado con el botón "Probar notificación".)

## 2026-07-17

- **v1.38.0 · Diagnóstico de notificaciones push:**
  - Botón **"Probar notificación"** en Ajustes → Notificaciones (cuando están
    activas): envía una push de prueba a tu propio dispositivo y muestra el
    **detalle del intento** (si el servidor tiene VAPID, cuántas suscripciones y
    el **error exacto** por suscripción). Edge Function `probar-push`.
  - Objetivo: averiguar por qué no llegan las push (p. ej. clave pública del
    cliente que no casa con la del servidor → el servicio de push las rechaza en
    silencio, dejando las suscripciones intactas).

## 2026-07-16

- **v1.37.0 · Caché de lectura por secciones (menos llamadas a la BD):**
  - Navegar por la app ya **no repite** la misma consulta a la BD: cada sección se
    guarda en memoria unos minutos (`src/lib/cache.ts`, solo en modo Supabase).
    TTL: tablón 2 min, avisos/solicitudes 1 min, contactos/zonas 10 min, encuestas
    2 min. Aplicado a tablón, avisos, contactos, encuestas, zonas y al badge de
    Gestión.
  - **Invalidación** automática: al crear/editar/borrar/moderar/reservar/aprobar
    (se ve al instante), al volver la app a **primer plano** (avisos/solicitudes) y
    al **cerrar sesión** (se limpia todo). `refetch()` siempre trae datos frescos.

- **v1.36.0 · Badge en la pestaña Gestión + contador de mejoras:**
  - La pestaña **Gestión** (barra inferior) muestra un **número rojo** con las
    **solicitudes de acceso pendientes** (para quien puede aprobar altas; se
    refresca al navegar). Así se ve sin abrir la campana.
  - La pantalla **"Instalando actualización…"** muestra *"Esta app ha tenido N
    mejoras desde su creación"*, contando las versiones del CHANGELOG en el build
    (`__APP_MEJORAS__`).
  - **Bienvenida (instalar en iPhone)**: paso 4 nuevo — al terminar, cerrar la
    ventana y abrir la app desde su icono entre las apps del móvil.

- **v1.35.0 · Solicitudes de acceso en el feed de avisos (con contador):**
  - Las **solicitudes de acceso pendientes** aparecen ahora en el **feed de
    avisos** de la app (la campana de la Home) y suman en su **contador tipo
    WhatsApp**, para quien puede aprobar altas (la RLS de `access_requests` limita
    la visibilidad). Al tocar el aviso se abre el panel para aprobarla.
  - Motivo: el push del sistema operativo **no está garantizado** (puede no
    mostrarse si la app llevaba cerrada, por ahorro de batería, etc.). Este aviso
    in-app es el respaldo fiable. (El push a la gestión sigue enviándose igual.)

- **v1.34.0 · Auto-actualización de la app (sin cerrar del todo):**
  - Antes, con la app en segundo plano, los cambios no aparecían hasta cerrarla y
    reabrirla. Ahora el service worker está en modo `prompt` con registro manual
    (`src/lib/pwaUpdate.ts`): al **pulsar Inicio** o al **volver a primer plano**
    la app comprueba si hay versión nueva; si la hay, muestra la pantalla
    **"Instalando actualización…"** (`AutoUpdater`) y se **reinicia sola** con la
    versión nueva. Nota: la 1ª vez cada dispositivo aún migra con el mecanismo
    anterior; a partir de ahí el nuevo flujo funciona sin cerrar la app.

- **v1.33.2 · Reservas: limpiar canceladas:**
  - **Borradas** de producción las reservas **canceladas** (4 filas / 3 grupos;
    backup en `actas/backups/reservas-canceladas-20260716.json`).
  - En **"Mis reservas"**, a quien puede reservar para otras viviendas
    (`reservar_otras_viviendas`, p. ej. el conserje) se le **ocultan las canceladas
    y rechazadas** (evita que se le acumulen las de otros vecinos). El vecino
    normal sigue viendo el estado de las suyas.

- **v1.33.1 · Circulares: reserva de celebraciones y barbacoa:**
  - **Celebraciones**: la reserva de la zona se hace **desde la app**, o avisando
    al conserje para que la haga él en la app (siempre con ≥ 24 h; cancelación igual).
  - **Mobiliario**: nuevo punto sobre la **barbacoa** — solo dentro del círculo de
    arena del jardín (frente a los baños) para evitar incendios; no dejar carbón y
    limpiar la zona tras su uso.

- **v1.33.0 · Rol Inquilino + propietario/inquilino en el alta + contactos:**
  - Nuevo **rol `inquilino`** (9º rol; mig. 0048/0049): vecino recortado que por
    defecto **no ve Mi Comunidad, ni Sugerencias, ni Votaciones**; mantiene
    avisos/anuncios/incidencias, buzón y reservas. Permisos configurables como
    cualquier rol.
  - Al **darse de alta** (registro en la app e **Invitar vecino**) se elige
    **propietario o inquilino**; se guarda en `access_requests.es_inquilino` y la
    **aprobación prefija el rol** (editable). El desplegable de rol del panel ya
    incluye "Inquilino" (alta directa y cambio de rol). Edge `solicitar-acceso`,
    `aprobar-solicitud` y `gestionar-usuario` aceptan el nuevo rol.
  - **Dashboard de adopción**: los pisos ocupados por **inquilinos** ya **no
    cuentan** (ni dentro/por inscribir ni en los totales). `stats_acceso` y
    `stats_acceso_por_vivienda` excluyen inquilinos; nueva `viviendas_inquilino()`.
    Además, marca **`viviendas.es_inquilino`** (mig. 0050) para excluir pisos de
    inquilino ya **detectados aunque aún no tengan cuenta** (marcados 1º B Izqda y
    3º F Izqda). La exclusión es por marca de vivienda **o** cuenta de rol inquilino.
  - **Contactos**: en la categoría **Junta** el piso se **selecciona** del
    catálogo de viviendas (antes texto libre). SQL para fijar Presidente (2º D
    Izqda) y Vicepresidente (2º E Dcha) en `actas/apply-contactos-junta-pisos.sql`.

- **v1.32.1 · Textos: Circulares y Normas de uso al día:**
  - **Circulares** (Más → Circulares): contenido **unificado sin anexos por año**
    (cuando algo cambia se actualiza en su sección; fuera etiquetas "2026" y la
    nota de la Junta fechada). **Celebraciones**: fuera "autorización del
    Presidente"; ahora se **avisa al conserje** (formulario o app) con **≥ 24 h**
    de antelación, y la **cancelación** igual. **Mobiliario**: se ruega cuidarlo y
    se puede **reportar desperfectos** por la app o al conserje.
  - **Normas de uso** (primer acceso): "Sobre esta app" deja **solo la finalidad**
    (fuera "la creó un vecino… sin ánimo de lucro"). Normas revisadas y puestas al
    día: tablón con propuestas del vecino y fotos, buzón por canales, reservas de
    aprobación directa (anulables hasta 24 h antes) y notificaciones. `specs/15`
    reescrito acorde al estado actual.

- **v1.32.0 · Configuración general (feature flags) + analítica de instalación:**
  - Nueva pestaña **Gestión → Configuración** (solo app_admin) con ajustes que se
    cambian **en vivo, sin desplegar** (tabla `app_config`, mig. 0046):
    - **Pedir código al entrar**: reactiva la comprobación por código OTP
      (invierte `acceso_directo`). Pensado para reactivar el "password" cuando
      todos tengan la app instalada. El login lee el flag al arrancar.
    - **Aprobación de reservas**: si se activa, las reservas vuelven a nacer
      `pendiente` con **cola de aprobación** en el panel (la gestión aprueba); si
      no, siguen siendo de aprobación directa. No se borró el código de
      aprobación: se reactiva con el flag.
  - **Analítica de adopción**: el Dashboard de la app muestra ahora cuántos
    vecinos **han entrado** (desde el enlace) y cuántos tienen la **app instalada**
    en el móvil (se detecta el modo standalone y se sella `profiles.pwa_at`;
    mig. 0047).

## 2026-07-16

- **v1.31.1 · Auditoría de seguridad (endurecimiento RLS):**
  - **Reservas — `es_piso`**: se restaura el filtro que impide reservar a nombre
    de una vivienda "especial" (Conserje/Administrador/Tester); se había perdido
    al reescribir la política en la v1.26. Ahora se valida sobre la vivienda de la
    reserva (también al reservar para otros). Mig. 0045.
  - **Reservas — lectura**: `res_sel` ahora exige `es_activo()` (un suspendido/de
    baja con sesión aún válida ya no puede leer las reservas de su vivienda).
  - **`role_permissions`**: se retira la lectura con la clave anónima (solo la
    leen usuarios autenticados). Sin cambio funcional.
  - **Buzón → "Convertir en mensaje público"**: el selector de tipo ofrece solo
    los tipos que el rol puede publicar (antes ofrecía aviso/anuncio/incidencia
    fijos y el conserje recibía un error al elegir anuncio).
  - Docs al día (CLAUDE.md y specs 01/10/11/15/17) y tests RLS ampliados
    (visibilidad por tipo del conserje + `es_piso`).

## 2026-07-15

- **v1.31.0 · Agenda de reservas con colores por zona + eliminar cuenta
  definitivamente:**
  - **Agenda de reservas por zona**: el calendario mensual marca cada día con
    un **punto de color por zona** reservada ese día (con leyenda), en vez de un
    punto genérico. Componente compartido `AgendaMensual.tsx`.
  - **Agenda accesible desde el propio servicio de Reservas** (enlace "Agenda"
    junto a "Mis reservas", ruta `/reservas/agenda`), sin necesitar el panel de
    gestión. Nuevo permiso configurable **`ver_agenda_reservas`** (grupo
    Reservas; por defecto gestión + **conserje**), para que pueda ayudar a los
    vecinos a encontrar hueco libre. RLS actualizada (mig. 0044).
  - **Eliminar vecino definitivamente**: en el panel (Vecinos), una cuenta
    **suspendida o de baja** ahora se puede **borrar por completo** (no solo
    marcar como de baja) con el botón "Eliminar definitivamente" — pensado para
    limpiar cuentas de prueba (tester) sin actividad real. Si tiene actividad
    registrada (reservas, mensajes, votos…), se bloquea con un aviso claro en
    vez de forzar el borrado. Vía Edge `gestionar-usuario` (`accion: 'eliminar'`,
    borra el usuario de Auth; `profiles` cascada). Requiere
    `supabase functions deploy gestionar-usuario`.

- **v1.30.0 · Invitar vecino:** nueva opción en **Más → Invitar vecino** para que
  cualquier vecino activo (no el tester, que es solo lectura) dé de alta la
  solicitud de acceso de **otro** vecino de la comunidad — igual que si esa
  persona se registrara ella misma, pero la registra alguien más. La vivienda se
  elige del catálogo real de la finca (no admite direcciones externas, por
  privacidad); la solicitud queda **pendiente de aprobación** y avisa a la
  gestión, exactamente como una autoregistración. Reutiliza `crearSolicitud` /
  Edge `solicitar-acceso` — sin cambios de backend.

- **v1.29.3 · Estilos "Warning" y "Problem":** dos estilos de post-it nuevos con
  la misma estructura que las temporadas — **Warning** (amarillo, triángulo con
  admiración) y **Problem** (rojo, círculo con aspa). Solo interfaz, sin BD.

- **v1.29.2 · Post-its sin nombre de temporada:** se retira el texto del nombre de
  la temporada del post-it (pie del tablón/visor y chip de la tarjeta de gestión,
  que ahora es solo el icono). La temporada se reconoce por el papel, el motivo de
  la cabecera y la marca de agua. El pie solo muestra IMPORTANTE/URGENTE.

- **v1.29.1 · Firma "Developer":** se añade "Developer" a las firmas elegibles del
  formulario de mensajes (el "atte." del post-it).

- **v1.29.0 · Post-its de temporada + importancia:** los mensajes del tablón
  pueden llevar un **estilo estacional** opcional (Primavera, Verano, Otoño,
  Halloween, Navidad, S. Valentín, Carnaval, S. Santa): papel de temporada, cinta
  washi, marca de agua y nombre de temporada, en los 3 sitios (Home, visor y
  tarjeta de gestión). Avisos e incidencias añaden **importancia** (Normal /
  **IMPORTANTE** / **URGENTE**), con sello y, en urgente, cinta y marco rojos. Sin
  estilo, el post-it queda como siempre con su icono de tipo (⚠️/aspa). Campos
  cosméticos `estilo` e `importancia` (mig. 0043); sin cambios de RLS.

- **v1.28.1 · Fix notificaciones del tablón por tipo:** la Edge Function
  `notificar` seguía comprobando el permiso retirado `publicar_mensajes`, así que
  un aviso/incidencia publicado por el **conserje** no mandaba push a los vecinos.
  Ahora autoriza por `publicar_<tipo>` y **envía solo a quien puede ver ese tipo**
  (`ver_<tipo>`), no a todos. Requiere `supabase functions deploy notificar`.

- **v1.28.0 · Mi Comunidad configurable + anuncios en Inicio:**
  - **Mi Comunidad** deja de ser solo del desarrollador: ahora la visibilidad la
    controla el permiso configurable **`ver_mi_comunidad`** (grupo "Mi Comunidad"
    en el panel). Por defecto lo ven **todos menos el conserje y el administrador
    de finca**. La RLS de `comunidad_datos` pasa a exigir ese permiso. Mig. 0041.
  - **Anuncios/avisos en el tablón de Inicio:** si tienen **caducidad** se muestran
    **hasta que caducan**; si no, solo mientras son recientes. Al **editar** un
    mensaje **reaparece** en Inicio (nueva columna `mensajes.updated_at` + trigger,
    mig. 0042).

- **v1.27.0 · Circulares:** nuevo apartado en **Más → Circulares** con las normas
  de uso de la **piscina y zonas comunes** (temporada y horario 2026 + normas por
  bloques). Contenido público, sin datos personales. Ver `specs/20`.

- **v1.26.0 · Permisos por tipo y reservas de aprobación directa:**
  - **Permisos reorganizados** en grupos (Tablón · Reservas · Buzón · Encuestas ·
    Gestión) en el panel del app_admin, para que escale al crecer.
  - **Tablón por tipo:** ver y publicar/editar se controlan **por cada tipo**
    (aviso/anuncio/incidencia/sugerencia) y por rol. Por defecto el **conserje**
    ve y publica solo **avisos e incidencias** (no ve anuncios ni sugerencias).
    Retirado el permiso único `publicar_mensajes`. Migraciones 0038 y 0040.
  - **Reservas de aprobación directa:** se elimina la cola de aprobación; la
    reserva queda confirmada al crearse. Nuevo permiso **"reservar para otras
    viviendas"** (p. ej. el conserje elige el piso). El servicio de Reservas se
    **oculta** a quien no tenga permiso (antes salía el botón deshabilitado).
    Migración 0039 (pendientes → aprobadas; retirado `aprobar_reservas`).
  - **Gating de servicios:** Votaciones y Reservas se ocultan en Inicio y en
    Servicios (y el hero de encuesta) según el permiso del rol.

- **v1.25.0 · "Mi Comunidad" (dashboard económico, en pruebas):** nuevo apartado
  que resume las cuentas de la comunidad a partir de las actas: presupuesto del
  año y variación, **en qué se gasta** (por destino), **si sube o baja** cada
  capítulo, **derramas** (importe/cuota/periodo, sin detallar quién paga),
  cuentas de cierre (impagados solo como total agregado) y **decisiones de las
  juntas** (aprobado/rechazado con la votación; Junta Rectora solo por cargos).
  Cada capítulo de "¿sube o baja?" tiene una **"i" con el motivo** del cambio, y
  el panel muestra un **aviso** de que es solo informativo (ante dudas, consultar
  las actas en PDF).
  Comparativa 2025↔2026. **Solo visible para `app_admin` (developer)** mientras
  se decide si se abre a los vecinos. Datos en tabla `comunidad_datos` con **RLS
  de solo lectura para app_admin** (migración 0037); la migración no lleva datos
  y el seed va **fuera de git** por ser el repo/web públicos.

## 2026-07-11

- **v1.24.0 · Fotos también en anuncios:** el adjuntar 1–2 fotos (mismo flujo
  optimizado y privado que las incidencias) se habilita también en los anuncios
  de vecinos (p. ej. “vendo bici” con foto).
- **v1.23.0 · Fotos en las incidencias:** al reportar una incidencia (Buzón →
  Publicar → Incidencia) se pueden adjuntar **1–2 fotos**. Se **optimizan en el
  propio móvil** antes de subir (WebP, lado máx. 1600px, ≤~800 KB) y se les
  **borra el EXIF/geolocalización**. Se guardan en un bucket **privado** y se
  muestran con URL firmada de caducidad corta en el tablón, en "Mis
  publicaciones" y en el panel de moderación. Al borrar la incidencia se borran
  también las fotos (cascade + trigger a Storage). Migración 0036.
- **v1.22.0 · Avisos de moderación y reservas:** al **crear una reserva** ahora
  llega **push a los aprobadores** (`aprobar_reservas`); al **rechazar** una
  publicación, el **autor recibe push** ("Tu incidencia/anuncio/sugerencia no se
  ha publicado"). Y una publicación **ya enviada a aprobar (pendiente) deja de
  ser editable** por el autor: solo la tocan los moderadores (puede retirarla
  borrándola). Migración 0035; Edge `notificar` con kinds `reserva_nueva` y
  `publicacion_rechazada`.
- **v1.21.0 · Auditoría integral (código muerto, RLS y coherencia):** revisión
  completa de la app con arreglos: **RLS endurecida** (mig. 0034: el tester vuelve
  a ser solo lectura en mensajes/likes; el autor no puede borrar su publicación ya
  publicada; quitar un "me gusta" lo puede hacer cualquier cuenta de la vivienda;
  los moderadores ven la cola aunque no tengan permiso `panel`). `notificar`
  autoriza también a los aprobadores (el push de "publicado" ya no se pierde),
  etiqueta bien las sugerencias y solo anuncia lo realmente publicado. La campana
  muestra la cola de reservas solo a quien tiene `aprobar_reservas` (antes, a
  cualquier rol ≠ vecino). **Limpieza de código muerto**: retirados el formulario
  y la Edge Function `enviar-sugerencia` (el feedback va por el chat del buzón;
  el histórico sigue legible en el Dashboard), `ocupacionZonaDia`, `listCesiones`,
  `puedeUsarBuzon`, `Fab` y tipos sin uso. **Tests RLS ampliados** (publicaciones,
  auto-aprobación, likes por vivienda, tester, grants de profiles). Specs y
  CHANGELOG reestructurados y puestos al día.
- **v1.20.2 · Sugerencias:** el texto introductorio pasa a ser una nota de
  ayuda (sin recuadro ni icono) para no confundirse con una sugerencia más.
- **v1.20.1 · Sugerencias:** el botón de alta pasa a la cabecera (“+ Nueva”),
  como en Mensajes.
- **v1.20.0 · "Sugerencias" pasa a ser el tablón de la comunidad:** la pantalla
  de Sugerencias ya no es el formulario de feedback al desarrollador (eso ahora
  se hace por el chat del buzón). Ahora **lista las sugerencias aprobadas** con su
  autor y un botón de **me gusta** (uno por vivienda), y el **administrador**
  (permiso `publicar_mensajes`) puede **añadir una nueva** directamente publicada.
  Los vecinos siguen proponiendo desde el buzón (Publicar → Sugerencia, moderado).
- **v1.19.1 · Arreglos de coherencia (mensajes/campana):** al tocar una
  notificación de mensaje ahora abre el **tablón** (Home, los post-its), no la
  pantalla Mensajes. La campana solo muestra mensajes **publicados y para todos**
  (ya no cuela borradores/pendientes ni los privados a administración) y etiqueta
  bien las **sugerencias**. La pantalla Mensajes de gestión añade pestaña
  **Sugerencias** (solo lectura; se aprueban en Gestión → Publicaciones).
- **v1.19.0 · Sugerencias de la comunidad (autor + likes):** nueva clase de
  mensaje "sugerencia" (Buzón → Publicar → Sugerencia), con el **autor visible**
  y **likes (1 por vivienda)**. Mismo flujo de moderación que incidencias/
  anuncios; el tablón muestra un botón de me gusta en el visor. Migraciones
  0032/0033 (tipo + tabla `mensaje_likes`). No se toca la pantalla privada de
  "Comentarios y sugerencias" (feedback al desarrollador).
- **v1.18.0 · Publicaciones de vecinos (incidencias/anuncios con moderación):**
  desde el Buzón, sección "Publicar", el vecino reporta una incidencia o publica
  un anuncio (con fechas, máx. 2 meses) y elige si va **para todos** (pendiente
  de aprobar → tablón) o **solo a administración** (privado). Se guarda en
  `mensajes` con estado (borrador/pendiente/publicado/rechazado) y destino
  (migración 0031). Nueva pestaña **"Publicaciones"** en el panel para
  aprobar/rechazar (permisos `aprobar_incidencias`/`aprobar_anuncios`).
- **v1.17.0 · Notificaciones y limpieza:** la campana pasa a llamarse
  **"Notificaciones"**; las ya vistas se muestran en gris (leído) y las nuevas
  resaltadas con etiqueta **"Nuevo"**. El icono 💬 de la cabecera muestra un
  **punto rojo** cuando hay un mensaje de buzón sin leer. **Reciclaje** sale de
  Servicios y pasa al menú **Más**.
- **v1.16.1 · Limpieza de Servicios (Home):** fuera **Buzón** (duplicado: ya está
  arriba en la cabecera como 💬) y **Mensajes** para quien no publica (el vecino
  ya lo lee en el tablón).
- **v1.16.0 · Purga de cesiones de parking:** las cesiones canceladas o ya
  pasadas quedan como histórico y se **borran automáticamente a los 10 días**
  (job diario `pg_cron`, migración 0030). Aviso en la UI.
- **v1.15.1 · Firma "Vecinos":** nueva opción de firma en los mensajes del
  tablón (junto a Administrador/Conserje/la Junta y los pisos).
- **v1.15.0 · Auditoría de seguridad y correcciones:** revisadas RLS, grants y
  Edge Functions. Cerrada la **escalada de privilegios**: solo el app_admin puede
  asignar/crear roles de gestión (antes cualquiera con `aprobar_altas` podía
  fabricar un `app_admin`); `notificar-admin` deja de ser anónimo; `notificar`
  exige permiso/visibilidad; `grupoId` validado como UUID; `log_audit` sin
  EXECUTE público (migración 0029). Ver `specs/11`.
- **v1.14.1 · Botón "Gestión" en el footer:** los roles con panel ven la barra
  inferior como **Inicio / Gestión / Más**; el resto sigue con Inicio y Más.
- **v1.14.0 · Avisos vistos en BD + seguridad:** la última visita a la campana
  se guarda en el perfil (`avisos_vistos_at`) → el contador de avisos nuevos es
  el mismo en el móvil y en la web. De paso, **cerrado un agujero de seguridad**:
  el UPDATE de `profiles` queda limitado a nombre/normas/avisos (antes permitía
  a un usuario cambiarse su propio rol). Migración 0028.
- **v1.13.1 · Guía de instalación en iPhone corregida:** 3 pasos reales del
  Safari actual — tres puntos (⋯) abajo a la derecha → Compartir → bajar hasta
  "Añadir a pantalla de inicio". Flecha animada apuntando al botón ⋯.
- **v1.13.0 · La gestión escribe a los vecinos:** nuevo permiso configurable
  `escribir_vecinos` (desarrollador/administrador/conserje por defecto). Botón
  "Escribir a un vecino" en el buzón con buscador; el chat se crea en el canal
  del rol (RLS, mig. 0027) y al vecino le llega **push + correo a los correos
  registrados de su piso**.
- **v1.12.0 · Sugerencias guardadas y visibles:** cada sugerencia se guarda en
  BD (tabla `sugerencias`, mig. 0026) y el app_admin las lee en **Dashboard →
  Sugerencias**. Antes solo viajaban en el push/correo y podían perderse (bug).
- **v1.11.0 · Alta directa con invitación:** al dar de alta a alguien desde el
  panel se le envía un correo de **invitación en español** con botón "Entrar en
  la app" (enlace directo a la app). Plantilla de invitación personalizada.
- **v1.10.0 · Gadget de reserva en la Home:** si la vivienda tiene una reserva
  vigente aparece bajo el parking (zonas, fecha/hora, estado → Mis reservas).
  El hueco libre se reparte entre tablón, parking/reserva y servicios; sin
  parking ni reserva queda aire y los servicios abajo.
- **v1.9.1 · Home:** post-its con tope de altura, espacio repartido y servicios
  con aire sobre el footer.
- **v1.9.0 · Home rediseñada como panel de gadgets (sin scroll):** el tablón
  pasa a **una línea** (un post-it grande deslizable; al tocarlo, **visor a
  pantalla completa** que se pasa con el dedo; orden incidencias → avisos →
  anuncios) y es **elástico**: crece o se comprime según la pantalla y según
  haya encuesta/parking. **Servicios** queda como pieza clave pegada al footer,
  siempre visible. La barra inferior queda con **solo Inicio y Más**, y "Más"
  solo contiene lo que no está en la Home. Retirados TablonBoard/PostItNote/
  PostItPadModal.
- **v1.8.0 · Buzón:** Administración y Conserje aparecen como contactos **pausados (solo lectura)**; al tocarlos, aviso de que la función está pausada hasta aprobar el uso completo de la app.
- **v1.7.3 · Buzón:** descripción de uso al entrar (chat privado para contactar con la comunidad) + rótulo "Contactar con".
- **v1.7.2 · Textos de sugerencias:** la sección pasa a **"Comentarios y
  sugerencias"** (comentario / sugerencia / mejora, no solo mejoras). Añadida
  una 4ª opción ("Es muy difícil de usar") a la encuesta de satisfacción.

## 2026-07-10

- **v1.7.0 · Acceso directo (temporal) + bienvenida en 2 pasos:** los vecinos ya
  aprobados entran **solo con su correo, sin código** (flag `ACCESO_DIRECTO`;
  Edge `acceso-directo` genera sesión sin enviar correo), para no liar a la gente
  mayor. Reversible poniendo el flag a `false`. La **bienvenida** añade un
  segundo paso que invita a **instalar la app** en el móvil.
- **v1.7.1 · Recordar el correo:** el login prefija el último correo usado
  (no hay que reescribirlo cada vez).
- **v1.6.0 · Adopción por piso: entrado vs sin entrar:** la tabla de Adopción
  marca en cada vivienda con cuenta si **ha entrado** (ya inició sesión) o está
  **sin entrar** (aprobada pero no ha accedido — típicamente correo en spam).
  Función `stats_acceso_por_vivienda` (mig. 0025). Aclara que "con cuenta" no es
  lo mismo que "ha entrado".
- **v1.5.0 · Adopción + normas:** el Dashboard → Adopción muestra ahora
  **cuántas cuentas han conseguido entrar** alguna vez (`stats_acceso`, mig.
  0024). La pantalla de **normas** (primer acceso) fija el botón "Acepto" abajo,
  siempre visible, arreglando el problema de scroll en Android.
- **v1.5.1 · Aviso de spam (login):** también en el paso de escribir el correo.
- **v1.4.1 · Aviso de spam:** la pantalla de bienvenida y el paso del código de
  acceso recuerdan revisar la carpeta de spam si el correo no llega.
- **v1.4.0 · Dashboard de la app:** el menú "Adopción" pasa a **Dashboard** (solo
  app_admin) con dos secciones: **Adopción** (la de antes) y **Reservas**
  (estadísticas: aprobadas mes/año, canceladas año, total año y ranking de quién
  ha reservado y cuántas veces este año).
- **v1.3.2 · Sin vivienda soportado:** una cuenta puede no tener piso (p. ej. un
  tester). Opción "Sin vivienda" en el alta/edición; el servidor la guarda como
  null; se muestra como "Sin vivienda" y no afecta a parking ni conteos.
- **v1.3.1 · Fix:** el buscador de Vecinos ya no falla ("null is not an object")
  cuando un vecino tiene la vivienda/nombre sin rellenar; además busca por
  piso, nombre y correo.
- **v1.3.0 · Viviendas especiales + permisos votar/reservar:** el alta directa
  ofrece además Conserje/Administrador/Tester como "vivienda" (`es_piso=false`,
  migración 0023) para cuentas que no son un piso; **no cuentan** en votaciones,
  censo ni parking. Dos permisos configurables nuevos en el panel: **Votar en
  encuestas** y **Realizar reservas** (RLS `puede_votar_encuestas` /
  `puede_hacer_reservas`; por defecto todos menos tester).
- **v1.2.0 · Gestión unificada + rol Tester:** la pestaña "Vecinos" une las
  altas de acceso (arriba del todo, se aprueban primero) con la gestión de
  vecinos; **alta directa** por el admin sin registro ("Añadir vecino": crea la
  cuenta y la persona entra con su código). Nuevo **rol `tester`** de solo
  lectura (RLS + UI) cuya única acción es **chatear por el buzón**; nuevo
  permiso configurable **`usar_buzon`** (migraciones 0021/0022).
- **Solo vertical en móvil:** manifest `portrait` + overlay "gira el móvil" si
  se usa en horizontal.
- **Versionado visible:** cada subida incrementa la versión (`package.json`) y
  se muestra en pequeño al pie de la pantalla de bienvenida (v1.1.0).
- **Escritorio:** scroll normal de la ventana (sin barra interna); la Sidebar
  queda pegajosa. El modo app-fijada es solo móvil.
- **Buzón estilo WhatsApp:** la bandeja es una lista de contactos/chats (hoy
  solo "Desarrollador de la app"); tocar el contacto abre directamente el chat
  (sin asunto ni formulario; el hilo se crea con el primer mensaje). Staff ve
  sección "Vecinos" con un chat por vecino.
- **Encuesta protagonista en la Home** (handoff `encuesta.zip`, 2a): tarjeta
  hero azul antes del tablón con participación y "Votar ahora"; ámbar urgente a
  ≤3 días; desaparece al votar. Sustituye a la fila discreta.
- **Auto-arreglo del layout:** tocar cualquier pestaña del menú cierra el
  teclado y re-sincroniza el viewport (si algo quedó descuadrado, Inicio lo
  recompone).
- **Sin zoom** (pellizco/doble toque): interfaz mobile-first
  (`user-scalable=no` + `touch-action: manipulation`).
- **Campana de avisos:** ordenados del más nuevo al más antiguo y **contador
  rojo de no vistos** en la campana de la Home (se limpia al abrirla).
- **Fix iOS teclado (general):** la app sigue al viewport visible también en su
  **desplazamiento** (`--vv-top`), no solo en altura. Clase `.app-viewport` en el
  shell, el chat del buzón y todos los modales con formulario (hoja scrollable):
  al escribir ya no se descuadra la pantalla ni se oculta lo escrito
  (`specs/10`, `specs/18`).
- **Reservas · anulación:** solo hasta **24 h antes** del inicio (trigger
  `reservas_anulacion_24h`, migración 0020; la gestión puede siempre). La UI
  oculta el botón y lo explica.
- **Reservas · archivo:** las aprobadas ya terminadas se muestran como
  **"Celebrada"** (Mis reservas y agenda de gestión): queda el historial de
  quién usó cada zona y cuándo.
- **Ver como (app_admin):** previsualizar la app con otro rol y volver con la
  barra "Viendo como…".
- **Adopción de la app (app_admin):** gráfico + tabla por piso (dentro / por
  inscribir).
- **Correos de notificación desactivados** (flag `CORREOS_NOTIFICACION`): los
  avisos van por push (solicitudes, reservas, sugerencias → push al app_admin).
  Se mantienen el código de login y la invitación de alta.
- **Buzón:** borrar conversación (migración 0019); en pruebas solo el canal
  "Desarrollador de la app"; aviso automático para activar notificaciones; push
  al recibir nuevas solicitudes de acceso.
- **Layout app-shell general:** la app se fija al viewport visible (`--app-h`
  vía VisualViewport); cabecera y TabBar siempre fijos, solo scrollea el
  contenido. Arregla el desplazamiento de toda la pantalla con el teclado en iOS.
- **Buzón · canal "Desarrollador de la app"** → lo atiende el `app_admin`
  (migración 0018). Ya existían Administración/Presidencia/Conserje.
- **Buzón por canales privados dirigidos** (migración 0017): el vecino elige a
  quién escribe (Administración → administrador_finca; Presidencia → presidente+
  vicepresidente; Conserje → conserje). Privado por rol; ni el app_admin husmea
  otros canales. Push dirigido al canal. Ver `specs/17`.
- **Rol nuevo `conserje`** (migración 0016), asignable y configurable como el resto.
- **Mensajes:** firma seleccionable (Administrador/Conserje/la Junta + viviendas;
  migración 0015) que aparece en el post-it; fecha de caducidad opcional
  prefijada a mañana con papelera para quitarla (migración 0014).
- **Rediseño de Inicio (diseño 2a):** "Tablón de la comunidad" con post-its
  pinchados por tipo; pila con contador que abre un bloc de post-its (gesto de
  despegar hoja). Strip de parking contextual (solo ≤7 días antes / durante /
  cuenta atrás ≤3). Servicios en círculo. Fuente manuscrita Caveat.
- **Instalar app:** Android con instalador nativo (botón); iPhone con guía
  animada (solo Safari). Icono de mensajes junto a la campana → buzón.

## 2026-07-09 — 07-08

- **Mensajería (mensajes públicos + buzón):** modelo unificado de "mensajes"
  (tipo aviso/anuncio/incidencia) que publica solo la gestión; buzón privado
  vecino↔administración (migración 0012). **Retirado por completo** el sistema
  viejo de incidencias y anuncios creados por vecinos (código y BD, migración
  0013). Ver `specs/16`.
- **Permisos personalizables** (migración 0010): tabla `role_permissions`;
  el app_admin (SUPERADMIN) configura permisos por rol; los helpers RLS los leen.
- **Notificaciones push** (Web Push/VAPID, migración 0011) para reservas, mensajes
  y buzón. Correo (Gmail SMTP) para código de acceso, altas, reservas y sugerencias.
- **Gestión de vecinos:** editar (nombre/vivienda), suspender y **dar de baja**
  reversible (estado `baja`, migración 0009). Panel de gestión unificado.
- **Reservas multi-zona** (migraciones 0006/0008): una reserva puede abarcar
  varias zonas en el mismo horario (grupo); 1 reserva vigente por vivienda.
- **Incidencias con aprobación previa** (migración 0007) — luego retirado por el
  modelo de mensajes.
- **Login:** paso a **código OTP de 6 dígitos** por correo (sin Google ni enlace
  mágico). Sugerencias envían correo real (Edge Function + Gmail SMTP).

## 2026-07-06 — 07-07 · Base

- Esqueleto de la app (React+Vite+Supabase), esquema inicial, RLS, triggers,
  vistas y storage (migraciones 0001–0005). Módulos: incidencias, encuestas,
  reservas, parking, contactos, anuncios, sugerencias. Despliegue en Vercel +
  Supabase. Ver specs 01–15.
