# 03 · Autenticación, roles y flujo de acceso

## Login (sin contraseña) — código OTP de 6 dígitos

El acceso es con un **código de un solo uso de 6 dígitos** enviado por correo
(Supabase Auth, `signInWithOtp` con `shouldCreateUser:false` → solo entran
vecinos **ya aprobados**). El vecino introduce su correo, recibe el código y lo
teclea para entrar. El campo usa `autocomplete="one-time-code"` para que el móvil
lo ofrezca automáticamente.

> No hay contraseñas propias, ni Google, ni enlace mágico (se retiraron). La
> sesión se recuerda en el dispositivo (persistente). Emisor de correo: SMTP de
> Gmail de la comunidad (`cdelarioja25@gmail.com`).

> **Acceso directo (flag EN VIVO `app_config.acceso_directo`, editable en
> Gestión → Configuración):** con `true` (por defecto), si el correo es de un
> vecino **ya aprobado y activo**, la app le da sesión **directamente sin código**
> (Edge `acceso-directo`: genera un token de magic link sin enviar correo y lo
> canjea por sesión) — login por correo como único factor, para facilitar la
> entrada a vecinos mayores. Con `false` vuelve al **código OTP de 6 dígitos**.
> El app_admin lo cambia **sin desplegar** (la app lee el flag al arrancar, incluso
> sin sesión). `ACCESO_DIRECTO_DEFAULT` en `session.ts` es solo el valor semilla.

## Configuración general (`app_config`, mig. 0046)

Tabla clave→valor de **feature flags** que el app_admin cambia en vivo desde
**Gestión → Configuración** (pestaña visible solo para app_admin):
- **`acceso_directo`** (bool, def. `true`): código al entrar sí/no (arriba).
- **`reservas_requieren_aprobacion`** (bool, def. `false`): ver `specs/07`.

Lectura **pública** (los flags no son sensibles y el login los necesita sin
sesión); escritura solo app_admin (RLS). La app los carga al arrancar
(`store.config`).

## Autenticado ≠ autorizado

Tener sesión no da acceso: lo concede la gestión al aprobar la solicitud. Estado
en `profiles.estado`:

- `pendiente` — ha solicitado pero no está aprobado.
- `activo` — aprobado; accede según su rol y permisos.
- `suspendido` — acceso revocado (sanción temporal).
- `baja` — dado de baja (reversible): no accede, sale del directorio y **libera
  la plaza** de su vivienda, pero conserva su historial (migración 0009).

**Regla de oro (RLS):** todo acceso a datos exige `estado = 'activo'`
(helper `es_activo()`). Suspendido/baja quedan bloqueados.

**Borrado DEFINITIVO (irreversible):** desde el panel (Vecinos), una cuenta
**suspendida o de baja** (nunca activa) se puede **eliminar por completo** con el
botón "Eliminar definitivamente" — no solo marcarla, desaparece de la BD. Vía
Edge `gestionar-usuario` (`accion: 'eliminar'`): borra el usuario de **Auth**
(`profiles.id references auth.users(id) on delete cascade` se lleva el
`profile` por delante). Si la cuenta tiene actividad real en tablas sin cascada
(reservas, encuestas, mensajes del buzón…), la propia FK bloquea el borrado y se
informa con un mensaje claro — pensado sobre todo para limpiar **cuentas de
prueba (tester)** sin uso real. `src/lib/db/admin.ts::eliminarVecinoDefinitivo`.

## Alta de vecinos

- El vecino **solicita acceso** (formulario: **nombre o alias** —sin apellidos—,
  vivienda, **propietario/inquilino** y correo; sin comentario), vía Edge Function
  `solicitar-acceso` (captcha + rate-limit + service_role). La elección
  propietario/inquilino se guarda en `access_requests.es_inquilino` (mig. 0049) y
  la aprobación **prefija el rol** (`inquilino` si marcó inquilino, editable).
  Avisa a la gestión por **push** (`notificar-admin`) **y además** aparece en el
  **feed de avisos de la app** (la campana de la Home, con contador tipo badge):
  `listAvisos` incluye las solicitudes **pendientes** para quien puede aprobar
  altas (la RLS de `access_requests` limita esa visibilidad). Así el aviso no
  depende solo del push (que el sistema operativo no garantiza).
- **Invitar vecino** (Más → Invitar vecino, para cualquier usuario activo salvo
  `tester`): un vecino ya dentro de la app da de alta la solicitud de **otro**
  vecino en su nombre — mismos datos y mismo circuito (`solicitar-acceso` →
  `access_requests` pendiente → aviso a la gestión). La vivienda se elige del
  catálogo real de la finca (mismo desplegable que la autoregistración) para no
  admitir direcciones ajenas a la comunidad. `src/features/misc/InvitarVecinoPage.tsx`.
- La gestión con permiso `aprobar_altas` la **aprueba** asignando **vivienda** y
  **rol** (Edge `aprobar-solicitud`, crea el usuario + profile activo + correo).
  Da igual si la solicitud llegó por autoregistro o por invitación de un vecino.
- **Máx. 2 cuentas por vivienda** (estados activo/pendiente). **1 voto/postura
  por vivienda** en encuestas y parking.

## Roles (9)

`app_admin` (SUPERADMIN), `presidente`, `vicepresidente`, `administrador_finca`,
`junta`, `conserje`, `vecino`, `inquilino` y `tester` (solo lectura, ver abajo).

## Rol `inquilino` (vecino recortado)

Vecino que **no es propietario**. Ve la app como un vecino normal pero con acceso
recortado por defecto: **no** ve **Mi Comunidad** (`ver_mi_comunidad`), ni las
**sugerencias** (`ver_sugerencia`), ni las **votaciones** (`votar_encuestas`). Sí
mantiene avisos/anuncios/incidencias del tablón, buzón y reservas de zonas
comunes. Como cualquier rol, sus permisos son **configurables** por el app_admin
(migraciones 0048/0049). Los inquilinos **no cuentan** en el dashboard de adopción
(ver abajo).

## Rol `tester` (solo lectura)

Cuenta de pruebas (migraciones 0021/0022): ve la app como un vecino pero **no
puede ejecutar acciones** — reservar, votar, ceder plaza y sugerir están
bloqueados **en RLS** (`es_tester()`) y ocultos/deshabilitados en la interfaz.
Única acción permitida: **chatear por el buzón** (permiso `usar_buzon`).

## Permisos personalizables (por rol)

Los permisos **no son fijos**: el `app_admin` los activa/desactiva por rol desde
**Panel → Permisos**. Viven en `role_permissions` y los **helpers RLS los leen en
vivo** (migración 0010): un permiso quitado se aplica de verdad en el servidor,
no solo en la interfaz.

- **`app_admin` = SUPERADMIN**: siempre todos los permisos, no editable.
- Catálogo (agrupado en el panel: Tablón · Reservas · Buzón · Encuestas · Gestión ·
  Mi Comunidad · Calendario):
  - **Tablón — por tipo** (mig. 0038/0040, ver `specs/16`):
    - `ver_<tipo>` — ver ese tipo en el tablón (`ver_aviso`, `ver_anuncio`,
      `ver_incidencia`, `ver_sugerencia`).
    - `publicar_<tipo>` — publicar ese tipo y editar/borrar **lo suyo**
      (`publicar_aviso`, …). Desde v1.61.0 **no** da tocar mensajes de otros.
      ⚠️ **Publica DIRECTO, saltándose la aprobación**: la RLS `msg_ins` acepta
      `estado='publicado'` cuando `puede_publicar_tipo()` es cierto, y quien lo
      tiene ve la celda **Mensajes** en Servicios (`soloPublica` en la Home). Sin
      este permiso, lo que el vecino escriba desde el buzón queda **pendiente**.
      El texto del panel de Permisos lo dice explícitamente (v1.54.1): antes
      ponía solo «Crear y editar», que no dejaba ver la consecuencia.
    - `aprobar_incidencias` / `aprobar_anuncios` — moderar las que envían vecinos
      (aprobar/rechazar lo **pendiente**; desde la 0065 ya no da editar ni borrar
      lo publicado).
    - `gestionar_mensajes_ajenos` — **«Editar y borrar mensajes de otros»** (mig.
      0065): editar, borrar, ocultar con el ojo y poner en popup los mensajes de
      OTRAS personas, en los cuatro tipos. **Solo app_admin** (implícito); la
      migración no lo da a ningún rol. Ver `specs/16`.
  - **Reservas** (ver `specs/07`):
    - `realizar_reservas` — reservar zonas comunes.
    - `reservar_otras_viviendas` — reservar a nombre de otra vivienda (p. ej. conserje).
    - `ver_agenda_reservas` — ver la agenda de reservas de todas las viviendas y
      zonas desde el propio servicio de Reservas, sin acceso al panel (por
      defecto gestión + conserje).
    - `avisar_reservas_jardin` — **recibir** una notificación push cuando alguien
      reserva el **jardín** (por defecto solo el **conserje**; app_admin siempre).
      No habilita ninguna acción, solo decide quién recibe el aviso.
  - **Buzón**: `usar_buzon` (por defecto TODOS, tester incluido); `escribir_vecinos`
    — iniciar chats con cualquier vecino en su canal (ver `specs/17`).
  - **Encuestas**: `votar_encuestas` — votar y ver el módulo de votaciones.
  - **Gestión**: `panel` — acceder al panel; `aprobar_altas` — aprobar altas y
    gestionar vecinos.
  - **Mi Comunidad**: `ver_mi_comunidad` — ver el panel económico (por defecto
    todos menos conserje y administrador de finca; ver `specs/19`).
  - **Calendario** (mig. 0056): `gestionar_calendario` — crear, editar y borrar
    eventos del calendario (fechas de la comunidad y festivos). Por defecto
    **presidente, vicepresidente, administrador_finca y junta** (app_admin
    implícito; **conserje no**; el tester **nunca** escribe aunque se le diera).
    **Ver** el calendario no requiere permiso: lo lee cualquier cuenta activa
    (inquilino y tester incluidos). Sin vía «el autor edita lo suyo»: quien
    pierde el permiso deja de editar también lo que creó. Ver `specs/21`.
- Semilla por defecto: la gestión (presidente/vicepresidente/administrador_finca/
  junta) ve y publica los cuatro tipos, tiene `panel`, modera y vota/reserva;
  `aprobar_altas` = presidente/administrador_finca/app_admin. El **conserje** ve y
  publica **avisos e incidencias** (no anuncios ni sugerencias), reserva (incl.
  `reservar_otras_viviendas`), usa el buzón y escribe a vecinos. El **inquilino** =
  como el vecino **menos** `ver_mi_comunidad`, `ver_sugerencia` y `votar_encuestas`.
  `gestionar_calendario` = presidente/vicepresidente/administrador_finca/junta
  (mig. 0056). `gestionar_mensajes_ajenos` = nadie (solo app_admin, implícito;
  mig. 0065). Ya **no** existen `publicar_mensajes` ni `aprobar_reservas`
  (retirados en v1.26.0).

> Operaciones sensibles (rol, estado, alta) → **Edge Functions con service_role**
> que comprueban el permiso. El cliente nunca escribe rol/estado. Ocultar botones
> en la interfaz **no** es seguridad: cada regla vive también en la RLS.

## Panel de gestión

Acceso con permiso `panel` (o app_admin). Cabecera **fija y compacta** (icono +
"Panel de gestión" + pestañas **Vecinos / Reservas / Publicaciones / Permisos**);
solo el contenido scrollea. Los usuarios de
gestión tienen además un acceso **"Gestión"** en la barra inferior (en
medio: Inicio / Gestión / Más, que sigue en "Más"). Pestañas:

- **Vecinos** (unifica el antiguo "Acceso") — arriba del todo las **solicitudes
  de acceso pendientes** (se aprueban primero); botón **"Añadir vecino"** para
  **alta directa sin registro** (nombre, correo, vivienda y rol; crea Auth +
  perfil activo vía `gestionar-usuario` accion `crear` y envía una **invitación
  por correo** con un enlace que abre la app — plantilla "invite" en español,
  `redirectTo=APP_ORIGIN` — útil para cuentas de prueba con rol **Tester**). En el alta directa —y **solo
  ahí**— el desplegable de vivienda ofrece además tres **viviendas especiales**
  (Conserje / Administrador / Tester) para cuentas que **no** representan un piso:
  `es_piso=false`, **no cuentan** como vivienda en votaciones, censo de vecinos
  ni parking (migración 0023). Después
  **buscador por piso/nombre** y por vecino: **editar**, **cambiar rol**,
  **suspender/reactivar** y **dar de baja** (papelera) **/reactivar**.
  Requiere `aprobar_altas`.
- **Reservas** — cola de pendientes + **agenda mensual** (ver `specs/07`).
- **Permisos** — editor de permisos por rol (solo app_admin).

**Ver como** (en "Más", **solo app_admin**): previsualiza la interfaz con otro rol
(vecino, presidente, etc.). Es **solo de interfaz** — cambia el rol efectivo en el
cliente (`store.verComo`) y recalcula los permisos de ese rol; tu identidad/JWT
sigue siendo la real (la RLS del servidor no cambia). Una **barra fija** ("Viendo
como…") permite **volver a administrador** (`salirVerComo` → `refreshAuth`). Se
sale también al recargar o al refrescarse la sesión.

**Dashboard de la app** (menú en "Más", **solo app_admin**; ruta `/dashboard`):
selector de dos secciones:
- **Adopción** — donut de **viviendas dentro vs por inscribir** y tabla **por
  piso** (un piso "está dentro" si tiene ≥1 cuenta activa; `listViviendas` +
  `listVecinos`). Los pisos ocupados por **inquilinos** quedan **fuera** de la
  adopción (ni dentro ni por inscribir, ni en los totales): `stats_acceso` y
  `stats_acceso_por_vivienda` excluyen `rol='inquilino'` y `viviendas_inquilino()`
  los quita del denominador (mig. 0049) + **cuántas cuentas han conseguido entrar** alguna vez
  (`stats_acceso`, migración 0024). En la tabla por piso, cada vivienda con
  cuenta marca **"Ha entrado"** (ya inició sesión) o **"Sin entrar"** (cuenta
  aprobada pero aún no ha accedido) — `stats_acceso_por_vivienda`, migración
  0025. "Dentro/Con cuenta" = cuenta aprobada; NO implica haber entrado.
- **Reservas** — estadísticas de gestión (`estadisticasReservas`): reservas
  **aprobadas este mes** y **este año**, **canceladas este año**, **total del
  año** y **ranking** de quién ha reservado y cuántas veces este año. Cuenta por
  grupo (una reserva multi-zona = 1); RLS `es_gestion` ve todas.

## Buzón por canales (roles con canal propio)

Aparte de los permisos, ciertos roles atienden **canales privados del buzón**:
administrador_finca → Administración; presidente/vicepresidente → Presidencia;
conserje → Conserje; app_admin → Desarrollador de la app. Ver `specs/17`.

## Primer acceso y normas

En el primer acceso se muestran las **normas de uso** (ver `specs/15`) y se
guarda `normas_aceptadas_at`; mientras sea `null`, la app vuelve a esa pantalla. La pantalla fija el botón **"Acepto las normas"** abajo (siempre visible; el texto scrollea en el centro) para que sea accesible también en Android.

## Sesiones

Sesión gestionada por Supabase (JWT + refresh); logout siempre disponible.
Cambiar rol/estado/permiso surte efecto al refrescar: la RLS lee `profiles` y
`role_permissions` en vivo.
