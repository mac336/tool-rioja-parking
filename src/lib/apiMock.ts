// Capa de acceso a datos. Por defecto usa datos mock en memoria (interactivos)
// para poder ver y navegar la app sin backend. Con VITE_DATA_SOURCE=supabase se
// conmutaría al backend real (RLS ya verificada). El wiring completo a Supabase
// de cada endpoint queda como paso posterior — ver todo.md.

import type {
  Profile, Role,
  Encuesta, EncuestaFormato, EncuestaTipo, ZonaComun, Reserva, ReservaGrupo, CrearReservaInput,
  JuntaParticipacion, JuntaResultado, JuntaDetalleRealFila, JuntaParticipanteFila,
  Mensaje, MensajeTipo, Hilo, HiloMensaje, HiloCanal,
  Contact, AccessRequest, ParkingCesion, CesionTipo, ParkingQuincena,
  EventoCalendario, TipoEvento,
} from '@/types'
import * as mock from '@/mock/data'
import { PISOS, proximasQuincenas, proximosTurnos } from '@/lib/parking'
import { iniciales, fechaCorta, claveDia } from '@/lib/format'
import { permisosPorDefecto, puedeVerTipo, puedeAprobarAltas, puedeGestionarMensajesAjenos } from '@/lib/roles'

const delay = <T>(v: T, ms = 160): Promise<T> => new Promise((r) => setTimeout(() => r(v), ms))
const uid = (() => { let n = 1000; return () => `gen_${n++}` })()
const now = () => new Date().toISOString()
// 'YYYY-MM-DD' relativo a hoy (Europe/Madrid), para que el evento de demo del
// calendario ("Cierre de la piscina") siempre enseñe el recordatorio de la Home.
const fechaDemo = (offsetDias: number) => claveDia(new Date(Date.now() + offsetDias * 864e5).toISOString())

// ---- Estado en memoria (semilla desde mock; mutable para demo) ---------------
const db = {
  profiles: structuredClone(mock.MOCK_VECINOS) as Profile[],
  encuestas: structuredClone(mock.MOCK_ENCUESTAS) as Encuesta[],
  zonas: structuredClone(mock.MOCK_ZONAS) as ZonaComun[],
  reservas: structuredClone(mock.MOCK_RESERVAS) as Reserva[],
  contactos: structuredClone(mock.MOCK_CONTACTS) as Contact[],
  requests: structuredClone(mock.MOCK_ACCESS_REQUESTS) as AccessRequest[],
  mensajes: [
    { id: 'msg-1', tipo: 'aviso', titulo: 'Corte de agua el martes', cuerpo: 'El martes de 9:00 a 13:00 habrá corte de agua por mantenimiento. Llena garrafas por si acaso.', activo: true, popup: true, importancia: 'alta', firma: 'Administrador', expira_at: new Date(Date.now() + 3 * 864e5).toISOString(), created_at: now() },
    { id: 'msg-2', tipo: 'anuncio', titulo: 'Piscina abierta', cuerpo: 'Ya ha abierto la temporada de piscina. Recuerda ducharte antes de entrar.', activo: true, created_at: now() },
    { id: 'msg-3', tipo: 'incidencia', titulo: 'Ascensor B averiado', cuerpo: 'El ascensor del portal B está averiado. El técnico viene mañana.', activo: true, created_at: now() },
  ] as Mensaje[],
  hilos: [] as Hilo[],
  hiloMensajes: [] as HiloMensaje[],
  cesiones: [] as ParkingCesion[],
  likes: [] as { mensaje_id: string; vivienda: string }[],
  leidos: [] as { mensaje_id: string; user_id: string; vivienda: string }[],
  // 3 festivos reales de 2026 (misma fuente que la mig. 0056) + 1 evento de
  // comunidad relativo a hoy, para que la demo siempre enseñe el recordatorio
  // de la Home (specs/21 § Datos, caché y demo).
  eventos: [
    { id: 'cal-1', tipo: 'festivo', titulo: 'Fiesta Nacional de España', nota: null, fecha: '2026-10-12', fecha_fin: null, fuente: 'Decreto 75/2025, de 24 de septiembre (BOCM nº 229, 25-09-2025) · consultado 2026-09-05', created_by: null, created_at: now(), updated_at: now() },
    { id: 'cal-2', tipo: 'festivo', titulo: 'Inmaculada Concepción', nota: null, fecha: '2026-12-08', fecha_fin: null, fuente: 'Decreto 75/2025, de 24 de septiembre (BOCM nº 229, 25-09-2025) · consultado 2026-09-05', created_by: null, created_at: now(), updated_at: now() },
    { id: 'cal-3', tipo: 'festivo', titulo: 'Natividad del Señor', nota: null, fecha: '2026-12-25', fecha_fin: null, fuente: 'Decreto 75/2025, de 24 de septiembre (BOCM nº 229, 25-09-2025) · consultado 2026-09-05', created_by: null, created_at: now(), updated_at: now() },
    { id: 'cal-4', tipo: 'comunidad', titulo: 'Cierre de la piscina', nota: 'Cierre por mantenimiento de temporada.', fecha: fechaDemo(2), fecha_fin: fechaDemo(9), fuente: null, created_by: null, created_at: now(), updated_at: now() },
  ] as EventoCalendario[],
}

// ---- Sesión ------------------------------------------------------------------
let currentUser: Profile = structuredClone(mock.MOCK_USER)
export function getUser(): Profile { return currentUser }
export function setUserRole(rol: Role) { currentUser = { ...currentUser, rol } }
export function actualizarNombre(nombre: string): Promise<Profile> {
  currentUser = { ...currentUser, nombre, iniciales: iniciales(nombre) }
  return delay(currentUser)
}
const esGestionActual = () => currentUser.rol !== 'vecino'

// ---- Viviendas ---------------------------------------------------------------
export const listViviendas = () => delay(PISOS)

// ---- Encuestas ---------------------------------------------------------------
export const listEncuestas = () => delay(db.encuestas.slice())
export const getEncuesta = (id: string) => delay(db.encuestas.find((e) => e.id === id) ?? null)

export function votarPregunta(encuestaId: string, preguntaId: string, opcionIds: string[]): Promise<Encuesta> {
  const e = db.encuestas.find((x) => x.id === encuestaId)!
  const q = e.preguntas.find((p) => p.id === preguntaId)!
  const antesTotal = e.preguntas.reduce((n, p) => n + p.mi_voto_opcion_ids.length, 0)
  q.mi_voto_opcion_ids.forEach((oid) => { const o = q.opciones.find((o) => o.id === oid); if (o) o.votos-- })
  opcionIds.forEach((oid) => { const o = q.opciones.find((o) => o.id === oid); if (o) o.votos++ })
  q.mi_voto_opcion_ids = opcionIds
  const despuesTotal = e.preguntas.reduce((n, p) => n + p.mi_voto_opcion_ids.length, 0)
  if (antesTotal === 0 && despuesTotal > 0) e.viviendas_votantes++
  if (antesTotal > 0 && despuesTotal === 0) e.viviendas_votantes--
  return delay(e)
}

export function crearEncuesta(input: {
  titulo: string; descripcion?: string; cierre: string; formato: EncuestaFormato
  preguntas: { texto: string; tipo: EncuestaTipo; opciones: string[] }[]
}): Promise<Encuesta> {
  const e: Encuesta = {
    id: uid(), titulo: input.titulo, descripcion: input.descripcion, formato: input.formato,
    apertura: now(), cierre: input.cierre, estado: 'abierta', creada_por_nombre: currentUser.nombre,
    total_viviendas: 41, viviendas_votantes: 0,
    preguntas: input.preguntas.map((p) => ({
      id: uid(), texto: p.texto, tipo: p.tipo, mi_voto_opcion_ids: [],
      opciones: p.opciones.map((t) => ({ id: uid(), texto: t, votos: 0 })),
    })),
  }
  db.encuestas.unshift(e)
  return delay(e)
}

export function cerrarEncuesta(id: string): Promise<void> {
  const e = db.encuestas.find((x) => x.id === id)
  if (e) { e.estado = 'cerrada'; e.cierre = now() }
  return delay(undefined)
}
export function borrarEncuesta(id: string): Promise<void> {
  db.encuestas = db.encuestas.filter((e) => e.id !== id)
  return delay(undefined)
}

// ---- Encuestas de tipo JUNTA (demo) ------------------------------------------
const juntaPart = new Map<string, JuntaParticipacion>()
const jpKey = (encuestaId: string) => `${encuestaId}:${currentUser.vivienda}`
export function crearEncuestaJunta(input: { titulo: string; descripcion?: string; cierre: string; puntos: string[] }): Promise<Encuesta> {
  const e: Encuesta = {
    id: uid(), titulo: input.titulo, descripcion: input.descripcion, formato: 'multi',
    apertura: now(), cierre: input.cierre, estado: 'abierta', creada_por_nombre: currentUser.nombre,
    total_viviendas: 41, viviendas_votantes: 0, es_junta: true,
    preguntas: input.puntos.map((texto) => ({
      id: uid(), texto, tipo: 'opcion_unica', mi_voto_opcion_ids: [],
      opciones: [{ id: uid(), texto: 'Aprobar', votos: 0 }, { id: uid(), texto: 'Rechazar', votos: 0 }],
    })),
  }
  db.encuestas.unshift(e)
  return delay(e)
}
export function getJuntaParticipacion(encuestaId: string): Promise<JuntaParticipacion | null> {
  return delay(juntaPart.get(jpKey(encuestaId)) ?? null)
}
export function setJuntaParticipacion(encuestaId: string, asiste: boolean, vota_app: boolean): Promise<void> {
  juntaPart.set(jpKey(encuestaId), { asiste, vota_app }); return delay(undefined)
}
export function juntaResultados(encuestaId: string): Promise<JuntaResultado[]> {
  const e = db.encuestas.find((x) => x.id === encuestaId)
  return delay((e?.preguntas ?? []).map((p, i) => ({
    punto_id: p.id, punto_texto: p.texto, orden: i,
    aprobar: p.opciones.find((o) => o.texto === 'Aprobar')?.votos ?? 0,
    rechazar: p.opciones.find((o) => o.texto === 'Rechazar')?.votos ?? 0,
  })))
}
export const juntaDetalleReal = (_id: string): Promise<JuntaDetalleRealFila[]> => delay([])
export const juntaParticipantes = (_id: string): Promise<JuntaParticipanteFila[]> => delay([])

// ---- Zonas y reservas (multi-zona: N filas comparten grupo_id) ---------------
export const listZonas = () => delay(db.zonas.filter((z) => z.activa))

const claveGrupo = (r: Reserva) => r.grupo_id ?? r.id
const solapa = (aIni: string, aFin: string, bIni: string, bFin: string) =>
  new Date(aIni).getTime() < new Date(bFin).getTime() && new Date(bIni).getTime() < new Date(aFin).getTime()

/** Colapsa filas de reservas en grupos (un grupo = un horario, 1..n zonas). */
function agrupar(rows: Reserva[]): ReservaGrupo[] {
  const porGrupo = new Map<string, Reserva[]>()
  for (const r of rows) {
    const k = claveGrupo(r)
    if (!porGrupo.has(k)) porGrupo.set(k, [])
    porGrupo.get(k)!.push(r)
  }
  return [...porGrupo.entries()].map(([grupo_id, rs]) => {
    const base = rs[0]
    return {
      grupo_id,
      ids: rs.map((r) => r.id),
      zonas: rs.map((r) => ({ id: r.zona_id, nombre: r.zona_nombre })),
      vivienda: base.vivienda,
      solicitada_por: base.solicitada_por,
      inicio: base.inicio,
      fin: base.fin,
      num_invitados: base.num_invitados,
      estado: base.estado,
      motivo_rechazo: base.motivo_rechazo,
      created_at: base.created_at,
    } as ReservaGrupo
  })
}

export const misReservas = (): Promise<ReservaGrupo[]> =>
  delay(agrupar(db.reservas.filter((r) => r.solicitada_por === currentUser.id))
    .sort((a, b) => b.inicio.localeCompare(a.inicio)))

/** Grupo de reserva vigente de la vivienda (pendiente/aprobada, fin>=ahora). */
export function reservaVigente(): Promise<ReservaGrupo | null> {
  const t = Date.now()
  const vivas = db.reservas.filter((r) => r.vivienda === currentUser.vivienda
    && (r.estado === 'pendiente' || r.estado === 'aprobada') && new Date(r.fin).getTime() >= t)
  const grupos = agrupar(vivas).sort((a, b) => a.inicio.localeCompare(b.inicio))
  return delay(grupos[0] ?? null)
}

/** Ocupación de TODAS las zonas en un día (para validar varias zonas a la vez). */
export function ocupacionDia(fechaISO: string): Promise<{ zona_id: string; inicio: string; fin: string; estado: 'pendiente' | 'aprobada' }[]> {
  const dia = fechaISO.slice(0, 10)
  const franjas = db.reservas
    .filter((r) => (r.estado === 'pendiente' || r.estado === 'aprobada') && r.inicio.slice(0, 10) === dia)
    .map((r) => ({ zona_id: r.zona_id, inicio: r.inicio, fin: r.fin, estado: r.estado as 'pendiente' | 'aprobada' }))
  return delay(franjas)
}

export function crearReserva(input: CrearReservaInput): Promise<ReservaGrupo> {
  if (input.zonaIds.length === 0) return Promise.reject(new Error('Selecciona al menos una zona.'))
  // Valida solape por zona (emula el constraint reservas_no_solapan de la BD).
  const ocupadas: string[] = []
  for (const zonaId of input.zonaIds) {
    const choca = db.reservas.some((r) => r.zona_id === zonaId
      && (r.estado === 'pendiente' || r.estado === 'aprobada')
      && solapa(input.inicio, input.fin, r.inicio, r.fin))
    if (choca) ocupadas.push(db.zonas.find((z) => z.id === zonaId)?.nombre ?? zonaId)
  }
  if (ocupadas.length > 0) {
    return Promise.reject(new Error(`Ese horario ya está ocupado en: ${ocupadas.join(', ')}.`))
  }
  const grupo_id = uid()
  const filas = input.zonaIds.map((zonaId) => {
    const zona = db.zonas.find((z) => z.id === zonaId)!
    const r: Reserva = {
      id: uid(), grupo_id, zona_id: zonaId, zona_nombre: zona.nombre, vivienda: input.viviendaObjetivo?.trim() || currentUser.vivienda,
      solicitada_por: currentUser.id, inicio: input.inicio, fin: input.fin, num_invitados: input.numInvitados,
      estado: appConfig.reservas_requieren_aprobacion ? 'pendiente' : 'aprobada', created_at: now(),
    }
    db.reservas.push(r)
    return r
  })
  return delay(agrupar(filas)[0])
}

/** Cancela un grupo entero (todas sus zonas). */
export function cancelarReserva(grupoId: string): Promise<void> {
  for (const r of db.reservas) if (claveGrupo(r) === grupoId) r.estado = 'cancelada'
  return delay(undefined)
}

export interface EstadisticasReservas { aprobadasMes: number; aprobadasAnio: number; canceladasAnio: number; totalAnio: number; ranking: { nombre: string; veces: number }[] }
export function estadisticasReservas(): Promise<EstadisticasReservas> {
  const ahora = new Date(); const anio = ahora.getFullYear(); const mes = ahora.getMonth()
  const grupos = new Map<string, { vivienda: string; inicio: string; estado: string }>()
  for (const r of db.reservas) { const k = claveGrupo(r); if (!grupos.has(k)) grupos.set(k, { vivienda: r.vivienda, inicio: r.inicio, estado: r.estado }) }
  let aprobadasMes = 0, aprobadasAnio = 0, canceladasAnio = 0, totalAnio = 0
  const veces = new Map<string, number>()
  for (const g of grupos.values()) {
    if (new Date(g.inicio).getFullYear() !== anio) continue
    totalAnio++
    if (g.estado === 'cancelada') canceladasAnio++
    if (g.estado === 'aprobada') { aprobadasAnio++; if (new Date(g.inicio).getMonth() === mes) aprobadasMes++ }
    if (g.estado !== 'cancelada' && g.vivienda) veces.set(g.vivienda, (veces.get(g.vivienda) ?? 0) + 1)
  }
  const ranking = [...veces.entries()].map(([vivienda, n]) => ({ nombre: vivienda, veces: n })).sort((a, b) => b.veces - a.veces)
  return delay({ aprobadasMes, aprobadasAnio, canceladasAnio, totalAnio, ranking })
}

// Agenda mensual de gestión: reservas (pendientes + aprobadas) del rango.
export const reservasGestion = (desdeISO: string, hastaISO: string): Promise<ReservaGrupo[]> =>
  delay(agrupar(db.reservas.filter((r) =>
    (r.estado === 'pendiente' || r.estado === 'aprobada') && r.inicio >= desdeISO && r.inicio < hastaISO))
    .map((g) => ({ ...g, nombre: nombreDe(g.solicitada_por) }))
    .sort((a, b) => a.inicio.localeCompare(b.inicio)))

// Cola de pendientes por aprobar (vacía si la aprobación está desactivada).
export const reservasPendientesGestion = (): Promise<ReservaGrupo[]> =>
  delay(agrupar(db.reservas.filter((r) => r.estado === 'pendiente'))
    .map((g) => ({ ...g, nombre: nombreDe(g.solicitada_por) }))
    .sort((a, b) => a.inicio.localeCompare(b.inicio)))

export function resolverReserva(grupoId: string, aprobar: boolean, motivo?: string): Promise<void> {
  for (const r of db.reservas) {
    if (claveGrupo(r) !== grupoId) continue
    r.estado = aprobar ? 'aprobada' : 'rechazada'
    r.motivo_rechazo = motivo
    r.aprobada_por = currentUser.id
  }
  return delay(undefined)
}

const nombreDe = (id: string) => db.profiles.find((p) => p.id === id)?.nombre ?? '—'

// ---- Parking -----------------------------------------------------------------
export function parkingProximas(n = 5): Promise<ParkingQuincena[]> { return delay(proximasQuincenas(n)) }
export function parkingMisTurnos(): Promise<ReturnType<typeof proximosTurnos>> {
  return delay(proximosTurnos(currentUser.vivienda))
}
// SUSPENDIDO 2026-09-06 (CESIONES_ACTIVAS en ParkingPage.tsx): la UI ya no
// llama a estas funciones (Parte 2 de specs/08 apagada). NO BORRAR — ver
// 70-impact-2.md §9 y src/lib/db/parking.ts (equivalente real, con la misma nota).
export const misCesiones = () => delay(db.cesiones.filter((c) => c.vivienda === currentUser.vivienda))
export const cesionesActivas = () => delay(db.cesiones.filter((c) => c.estado === 'activa'))

export function crearCesion(input: { tipo: CesionTipo; desde: string; hasta: string; nota?: string }): Promise<ParkingCesion> {
  const c: ParkingCesion = {
    id: uid(), vivienda: currentUser.vivienda, tipo: input.tipo, desde: input.desde, hasta: input.hasta,
    nota: input.nota, estado: 'activa', created_at: now(),
  }
  db.cesiones.push(c)
  return delay(c)
}
export function cancelarCesion(id: string): Promise<void> {
  const c = db.cesiones.find((c) => c.id === id)
  if (c && c.estado === 'activa') c.estado = 'cancelada'
  return delay(undefined)
}
export function reasignarCesion(id: string, viviendaDestino: string): Promise<void> {
  const c = db.cesiones.find((c) => c.id === id)
  if (c && c.estado === 'activa') { c.estado = 'reasignada'; c.reasignada_a = viviendaDestino; c.gestionada_por = currentUser.id }
  return delay(undefined)
}
export function demandaParking(): Promise<{ necesitan: number; ceden: number }> {
  const necesitan = new Set(db.cesiones.filter((c) => c.tipo === 'necesita' && c.estado === 'activa').map((c) => c.vivienda)).size
  const ceden = new Set(db.cesiones.filter((c) => c.tipo !== 'necesita' && c.estado === 'activa').map((c) => c.vivienda)).size
  return delay({ necesitan, ceden })
}

// ---- Contactos (CRUD admin) --------------------------------------------------
export const listContactos = () => delay(db.contactos.slice().sort((a, b) => a.orden - b.orden))
export function crearContacto(input: Omit<Contact, 'id'>): Promise<Contact> {
  const c: Contact = { id: uid(), ...input }
  db.contactos.push(c)
  return delay(c)
}
export function editarContacto(id: string, input: Partial<Omit<Contact, 'id'>>): Promise<void> {
  const c = db.contactos.find((c) => c.id === id)
  if (c) Object.assign(c, input)
  return delay(undefined)
}
export function borrarContacto(id: string): Promise<void> {
  db.contactos = db.contactos.filter((c) => c.id !== id)
  return delay(undefined)
}

// ---- Solicitudes de acceso ---------------------------------------------------
export const listAccessRequests = () => delay(db.requests.filter((r) => r.estado === 'pendiente'))
export function resolverSolicitud(id: string, aprobar: boolean, _vivienda?: string, _rol?: Role): Promise<void> {
  const r = db.requests.find((r) => r.id === id)
  if (r) r.estado = aprobar ? 'aprobada' : 'rechazada'
  return delay(undefined)
}
export function crearSolicitud(input: { nombre: string; email: string; vivienda: string; comentario?: string; esInquilino?: boolean }): Promise<void> {
  const { esInquilino, ...rest } = input
  db.requests.push({ id: uid(), ...rest, es_inquilino: !!esInquilino, estado: 'pendiente', created_at: now() })
  return delay(undefined)
}

// ---- Vecinos (gestión de usuarios) -------------------------------------------
export const listVecinos = () => delay(db.profiles.slice())
export const viviendasInquilino = () =>
  delay([...new Set(db.profiles.filter((p) => p.rol === 'inquilino' && p.estado === 'activo' && p.vivienda).map((p) => p.vivienda))])
export const contarSolicitudesPendientes = () =>
  delay(puedeAprobarAltas(currentUser.rol) ? db.requests.filter((r) => r.estado === 'pendiente').length : 0)
export function suspenderVecino(id: string, suspender: boolean): Promise<void> {
  const p = db.profiles.find((p) => p.id === id)
  if (p) p.estado = suspender ? 'suspendido' : 'activo'
  return delay(undefined)
}
export function cambiarRolVecino(id: string, rol: Role): Promise<void> {
  const p = db.profiles.find((p) => p.id === id)
  if (p) p.rol = rol
  return delay(undefined)
}
export function editarVecino(id: string, patch: { nombre?: string; vivienda?: string }): Promise<void> {
  const p = db.profiles.find((p) => p.id === id)
  if (p) {
    if (patch.nombre !== undefined) { p.nombre = patch.nombre; p.iniciales = iniciales(patch.nombre) }
    if (patch.vivienda !== undefined) p.vivienda = patch.vivienda
  }
  return delay(undefined)
}
export interface Sugerencia { id: string; nombre: string; vivienda: string | null; texto: string; created_at: string }
const sugerenciasDemo: Sugerencia[] = []
export function listSugerencias(): Promise<Sugerencia[]> { return delay(sugerenciasDemo.slice()) }
export function statsAcceso(): Promise<{ creados: number; entrados: number; instalados: number }> {
  const activos = db.profiles.filter((p) => p.estado === 'activo').length
  return delay({ creados: activos, entrados: activos, instalados: Math.round(activos / 2) })
}
export function registrarPwa(): Promise<void> { return delay(undefined) }
export function registrarVersion(): Promise<void> { return delay(undefined) }
export function avisarActualizacion(): Promise<{ desactualizados: number; dispositivos: number; enviados: number }> {
  return delay({ desactualizados: 0, dispositivos: 0, enviados: 0 })
}
export function statsAccesoPorVivienda(): Promise<{ vivienda: string; cuentas: number; entrados: number }[]> {
  const m = new Map<string, { cuentas: number; entrados: number }>()
  for (const p of db.profiles) {
    if (p.estado !== 'activo' || !p.vivienda) continue
    const e = m.get(p.vivienda) ?? { cuentas: 0, entrados: 0 }
    e.cuentas++; e.entrados++ // demo: se asume que han entrado
    m.set(p.vivienda, e)
  }
  return delay([...m.entries()].map(([vivienda, v]) => ({ vivienda, ...v })))
}
export function crearVecinoDirecto(input: { nombre: string; email: string; vivienda: string; rol: Role }): Promise<void> {
  db.profiles.push({
    id: uid(), nombre: input.nombre, email: input.email, vivienda: input.vivienda,
    rol: input.rol, estado: 'activo', iniciales: iniciales(input.nombre),
    normas_aceptadas_at: now(),
  } as Profile)
  return delay(undefined)
}
export function darDeBajaVecino(id: string): Promise<void> {
  const p = db.profiles.find((p) => p.id === id)
  if (p) p.estado = 'baja'
  return delay(undefined)
}
export function eliminarVecinoDefinitivo(id: string): Promise<void> {
  const p = db.profiles.find((p) => p.id === id)
  if (p && p.estado !== 'baja' && p.estado !== 'suspendido') {
    return Promise.reject(new Error('Solo se puede eliminar definitivamente una cuenta suspendida o de baja.'))
  }
  db.profiles = db.profiles.filter((x) => x.id !== id)
  return delay(undefined)
}

// ---- Permisos por rol (personalizables) --------------------------------------
const permisosSet = new Set<string>(permisosPorDefecto().map((x) => `${x.rol}|${x.permiso}`))
export function listRolePermisos(): Promise<{ rol: Role; permiso: string }[]> {
  return delay([...permisosSet].map((k) => { const [rol, permiso] = k.split('|'); return { rol: rol as Role, permiso } }))
}
export function setRolePermiso(rol: Role, permiso: string, on: boolean): Promise<void> {
  const k = `${rol}|${permiso}`
  if (on) permisosSet.add(k); else permisosSet.delete(k)
  return delay(undefined)
}

// ---- Push (demo: no persiste nada) -------------------------------------------
export function guardarSuscripcionPush(_sub: PushSubscriptionJSON, _ua: string): Promise<void> {
  return delay(undefined)
}
export function quitarSuscripcionPush(_endpoint: string): Promise<void> {
  return delay(undefined)
}
export function probarPush(): Promise<Record<string, unknown>> {
  return delay({ configurado: false, totalSuscripciones: 0, enviadas: 0, resultados: [], nota: 'demo' })
}

// ---- Mensajes públicos (demo) ------------------------------------------------
export const listMensajes = (): Promise<Mensaje[]> => mensajesDemo(false)
export const listMensajesGestion = (): Promise<Mensaje[]> => mensajesDemo(true)
const mensajesDemo = (incluirOcultos: boolean): Promise<Mensaje[]> => delay(
  db.mensajes.filter((m) => (incluirOcultos || m.activo) && (m.estado ?? 'publicado') === 'publicado' && (m.destino ?? 'todos') === 'todos'
    && puedeVerTipo(currentUser.rol, m.tipo))
    .slice().sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((m) => m.tipo !== 'sugerencia' ? m : {
      ...m,
      autor_nombre: nombreDe(m.created_by ?? ''),
      autor_vivienda: db.profiles.find((p) => p.id === m.created_by)?.vivienda ?? '',
      likes: db.likes.filter((l) => l.mensaje_id === m.id).length,
      yo_like: db.likes.some((l) => l.mensaje_id === m.id && l.vivienda === currentUser.vivienda),
    }))
// Ojo y popup (mig. 0065/0066): como en la BD, sin el permiso no cambia nada.
export function cambiarVisibilidad(id: string, visible: boolean): Promise<void> {
  if (!puedeGestionarMensajesAjenos(currentUser.rol)) return Promise.reject(new Error('Sin permiso para cambiar la visibilidad'))
  const m = db.mensajes.find((x) => x.id === id); if (m) m.activo = visible
  return delay(undefined)
}
export function cambiarPopup(id: string, popup: boolean): Promise<void> {
  if (!puedeGestionarMensajesAjenos(currentUser.rol)) return Promise.reject(new Error('Sin permiso para cambiar el popup'))
  const m = db.mensajes.find((x) => x.id === id); if (m) m.popup = popup
  return delay(undefined)
}
export function popupsLeidos(ids: string[], porVivienda: boolean): Promise<Set<string>> {
  return delay(new Set(db.leidos.filter((l) => ids.includes(l.mensaje_id)
    && (porVivienda ? l.vivienda === currentUser.vivienda : l.user_id === currentUser.id)).map((l) => l.mensaje_id)))
}
export function marcarPopupLeido(id: string): Promise<void> {
  if (!db.leidos.some((l) => l.mensaje_id === id && l.user_id === currentUser.id))
    db.leidos.push({ mensaje_id: id, user_id: currentUser.id, vivienda: currentUser.vivienda ?? '' })
  return delay(undefined)
}
export function lecturaPopup(id: string): Promise<{ personas_leido: number; personas_total: number; pisos_leido: number; pisos_total: number }> {
  const m = db.mensajes.find((x) => x.id === id)
  const publico = db.profiles.filter((p) => p.estado === 'activo' && p.rol !== 'tester' && p.id !== m?.created_by && m && puedeVerTipo(p.rol, m.tipo))
  const leido = publico.filter((p) => db.leidos.some((l) => l.mensaje_id === id && l.user_id === p.id))
  const pisos = (xs: Profile[]) => new Set(xs.map((p) => p.vivienda).filter((v) => v && PISOS.includes(v))).size
  return delay({ personas_leido: leido.length, personas_total: publico.length, pisos_leido: pisos(leido), pisos_total: pisos(publico) })
}
export function alternarLike(mensajeId: string, dar: boolean): Promise<void> {
  const viv = currentUser.vivienda ?? ''
  if (dar) { if (!db.likes.some((l) => l.mensaje_id === mensajeId && l.vivienda === viv)) db.likes.push({ mensaje_id: mensajeId, vivienda: viv }) }
  else { db.likes = db.likes.filter((l) => !(l.mensaje_id === mensajeId && l.vivienda === viv)) }
  return delay(undefined)
}
// --- Consejos de convivencia (mig. 0064) — versión demo en memoria ---------
const _consejos: import('@/types').Consejo[] = [
  { id: 'k1', texto_corto: 'Respeta aparcamiento en las plazas exteriores.',
    texto_largo: 'Las plazas exteriores van por turnos quincenales. Aparcar en la de otro deja a alguien sin sitio.',
    icono: 'Car', orden: 10, activo: true, visible_desde: null, visible_hasta: null },
  { id: 'k2', texto_corto: 'Cuidado al abrir la puerta a desconocidos.',
    texto_largo: null, icono: 'ShieldAlert', orden: 20, activo: true, visible_desde: null, visible_hasta: null },
]
export function listConsejos(): Promise<import('@/types').Consejo[]> { return delay(_consejos.filter((c) => c.activo)) }
export function listConsejosGestion(): Promise<import('@/types').Consejo[]> { return delay(_consejos) }
export function crearConsejo(i: Record<string, unknown>): Promise<void> {
  _consejos.push({ id: `k${_consejos.length + 1}`, ...i } as import('@/types').Consejo); return delay(undefined)
}
export function editarConsejo(id: string, i: Record<string, unknown>): Promise<void> {
  const c = _consejos.find((x) => x.id === id); if (c) Object.assign(c, i); return delay(undefined)
}
export function borrarConsejo(id: string): Promise<void> {
  const j = _consejos.findIndex((x) => x.id === id); if (j >= 0) _consejos.splice(j, 1); return delay(undefined)
}

// --- Comentarios del tablón (mig. 0063) — versión demo en memoria ----------
const _comentarios: import('@/types').Comentario[] = []
export function listComentarios(mensajeId: string): Promise<import('@/types').Comentario[]> {
  return Promise.resolve(_comentarios.filter((c) => c.mensaje_id === mensajeId))
}
export function contarComentarios(ids: string[]): Promise<Record<string, number>> {
  const out: Record<string, number> = {}
  for (const c of _comentarios) if (ids.includes(c.mensaje_id)) out[c.mensaje_id] = (out[c.mensaje_id] ?? 0) + 1
  return Promise.resolve(out)
}
export function crearComentario(mensajeId: string, cuerpo: string): Promise<void> {
  _comentarios.push({
    id: `c${_comentarios.length + 1}`, mensaje_id: mensajeId, cuerpo: cuerpo.trim(),
    created_by: 'demo', created_at: new Date().toISOString(),
    autor_nombre: 'Vecino demo', autor_vivienda: 'Bajo C', reportes: 0, yo_reporte: false,
  })
  return Promise.resolve()
}
export function borrarComentario(id: string): Promise<void> {
  const i = _comentarios.findIndex((c) => c.id === id)
  if (i >= 0) _comentarios.splice(i, 1)
  return Promise.resolve()
}
export function reportarComentario(id: string): Promise<void> {
  const c = _comentarios.find((x) => x.id === id)
  if (c) { c.reportes = (c.reportes ?? 0) + 1; c.yo_reporte = true }
  return Promise.resolve()
}

export function cerrarMensaje(id: string): Promise<void> {
  const m = db.mensajes.find((x) => x.id === id)
  if (m) { const d = new Date(); d.setDate(d.getDate() - 1); m.expira_at = d.toISOString() }
  return delay(undefined)
}

type MensajeInput = { tipo: MensajeTipo; titulo: string; cuerpo: string; expira_at?: string | null; firma?: string | null; estilo?: string | null; importancia?: string | null; grado?: number | null; color?: string | null; fotos?: Blob[] }
export function crearMensaje(input: MensajeInput): Promise<Mensaje> {
  const m: Mensaje = { id: uid(), tipo: input.tipo, titulo: input.titulo, cuerpo: input.cuerpo, expira_at: input.expira_at ?? null, firma: input.firma ?? null, estilo: (input.estilo ?? null) as Mensaje['estilo'], importancia: (input.importancia ?? null) as Mensaje['importancia'], grado: input.grado ?? null, color: input.color ?? null, created_by: currentUser.id, activo: true, created_at: now(), updated_at: now() }
  db.mensajes.unshift(m)
  return delay(m)
}
export function editarMensaje(id: string, input: MensajeInput): Promise<void> {
  const m = db.mensajes.find((x) => x.id === id)
  if (m) Object.assign(m, { ...input, expira_at: input.expira_at ?? null, firma: input.firma ?? null, updated_at: now() })
  return delay(undefined)
}
export function borrarMensaje(id: string): Promise<void> {
  db.mensajes = db.mensajes.filter((m) => m.id !== id)
  return delay(undefined)
}
type PublicacionInput = { tipo: 'incidencia' | 'anuncio' | 'sugerencia'; titulo: string; cuerpo: string; destino: 'todos' | 'administracion'; publica_at?: string | null; expira_at?: string | null; borrador?: boolean; fotos?: Blob[] }
export function crearPublicacion(input: PublicacionInput): Promise<Mensaje> {
  const estado = input.destino === 'administracion' ? 'publicado' : (input.borrador ? 'borrador' : 'pendiente')
  const adjuntos = (input.fotos ?? []).slice(0, 2).map((b) => URL.createObjectURL(b))
  const m: Mensaje = { id: uid(), tipo: input.tipo, titulo: input.titulo, cuerpo: input.cuerpo, destino: input.destino, estado, publica_at: input.publica_at ?? now(), expira_at: input.expira_at ?? null, created_by: currentUser.id, activo: true, created_at: now(), adjuntos: adjuntos.length ? adjuntos : undefined }
  db.mensajes.unshift(m)
  return delay(m)
}
export const misPublicaciones = (): Promise<Mensaje[]> =>
  delay(db.mensajes.filter((m) => m.created_by === currentUser.id).slice().sort((a, b) => b.created_at.localeCompare(a.created_at)))
export interface ColaPublicaciones { pendientes: Mensaje[]; reportes: Mensaje[] }
export const publicacionesGestion = (): Promise<ColaPublicaciones> => delay({
  pendientes: db.mensajes.filter((m) => m.estado === 'pendiente').map((m) => ({ ...m, autor_nombre: nombreDe(m.created_by ?? ''), autor_vivienda: db.profiles.find((p) => p.id === m.created_by)?.vivienda ?? '' })),
  reportes: db.mensajes.filter((m) => m.destino === 'administracion').map((m) => ({ ...m, autor_nombre: nombreDe(m.created_by ?? ''), autor_vivienda: db.profiles.find((p) => p.id === m.created_by)?.vivienda ?? '' })),
})
export function moderarPublicacion(id: string, aprobar: boolean): Promise<void> {
  const m = db.mensajes.find((x) => x.id === id)
  if (m) { m.estado = aprobar ? 'publicado' : 'rechazado'; m.activo = true; if (aprobar) m.publica_at = now() }
  return delay(undefined)
}

// ---- Buzón privado por canales (demo) ----------------------------------------
const ROLES_CANAL: Record<HiloCanal, Role[]> = {
  administrador: ['administrador_finca'],
  presidencia: ['presidente', 'vicepresidente'],
  conserje: ['conserje'],
  desarrollador: ['app_admin'],
}
const atiendeCanal = (canal: HiloCanal) => ROLES_CANAL[canal].includes(currentUser.rol)
const veoHilo = (h: Hilo) => h.vecino_id === currentUser.id || atiendeCanal(h.canal)

export const listHilos = () => delay(
  db.hilos.filter(veoHilo).map((h) => ({ ...h, vecino_nombre: nombreDe(h.vecino_id), vecino_vivienda: db.profiles.find((p) => p.id === h.vecino_id)?.vivienda ?? '' }))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at)))

export function getHilo(id: string): Promise<{ hilo: Hilo; mensajes: HiloMensaje[] } | null> {
  const hilo = db.hilos.find((h) => h.id === id)
  if (!hilo || !veoHilo(hilo)) return delay(null)
  const soyDueño = hilo.vecino_id === currentUser.id
  if (soyDueño) hilo.no_leido_vecino = false; else hilo.no_leido_gestion = false
  const mensajes = db.hiloMensajes.filter((m) => m.hilo_id === id).map((m) => ({ ...m, autor_nombre: nombreDe(m.autor_id) }))
  return delay({ hilo, mensajes })
}
export function crearHilo(input: { asunto: string; texto: string; canal: HiloCanal }): Promise<string> {
  const id = uid()
  db.hilos.unshift({ id, vecino_id: currentUser.id, asunto: input.asunto, canal: input.canal, estado: 'abierto', no_leido_gestion: true, no_leido_vecino: false, created_at: now(), updated_at: now() })
  db.hiloMensajes.push({ id: uid(), hilo_id: id, autor_id: currentUser.id, de_gestion: false, texto: input.texto, created_at: now() })
  return delay(id)
}
export function responderHilo(hiloId: string, texto: string): Promise<void> {
  const h = db.hilos.find((x) => x.id === hiloId)
  const delCanal = !!h && h.vecino_id !== currentUser.id // lo escribe el canal, no el dueño
  db.hiloMensajes.push({ id: uid(), hilo_id: hiloId, autor_id: currentUser.id, de_gestion: delCanal, texto, created_at: now() })
  if (h) { h.updated_at = now(); h.estado = 'abierto'; if (delCanal) h.no_leido_vecino = true; else h.no_leido_gestion = true }
  return delay(undefined)
}
export function cerrarHilo(hiloId: string, cerrar = true): Promise<void> {
  const h = db.hilos.find((x) => x.id === hiloId)
  if (h) h.estado = cerrar ? 'cerrado' : 'abierto'
  return delay(undefined)
}
export function crearHiloComoGestion(input: { vecinoId: string; texto: string; canal: HiloCanal }): Promise<string> {
  const id = uid()
  db.hilos.unshift({ id, vecino_id: input.vecinoId, asunto: 'Mensaje de la gestión', canal: input.canal, estado: 'abierto', no_leido_gestion: false, no_leido_vecino: true, created_at: now(), updated_at: now() })
  db.hiloMensajes.push({ id: uid(), hilo_id: id, autor_id: currentUser.id, de_gestion: true, texto: input.texto, created_at: now() })
  return delay(id)
}
export const listDirectorio = (): Promise<{ id: string; nombre: string; vivienda: string | null }[]> =>
  delay(db.profiles.filter((p) => p.estado === 'activo').map((p) => ({ id: p.id, nombre: p.nombre, vivienda: p.vivienda ?? null })))
export function borrarHilo(hiloId: string): Promise<void> {
  db.hilos = db.hilos.filter((x) => x.id !== hiloId)
  db.hiloMensajes = db.hiloMensajes.filter((m) => m.hilo_id !== hiloId)
  return delay(undefined)
}
export function convertirEnMensaje(_hiloId: string, input: { tipo: MensajeTipo; titulo: string; cuerpo: string }): Promise<void> {
  db.mensajes.unshift({ id: uid(), tipo: input.tipo, titulo: input.titulo, cuerpo: input.cuerpo, created_by: currentUser.id, activo: true, created_at: now() })
  return delay(undefined)
}

// ---- Avisos (feed para la campana) -------------------------------------------
// `ts` (ISO) ordena el feed (más nuevo arriba) y alimenta el contador de "no
// vistos" de la campana (comparado con la última visita a /avisos).
export interface Aviso { id: string; texto: string; cuando: string; to: string; ts: string }
export function listAvisos(): Promise<Aviso[]> {
  const avisos: Aviso[] = []
  const abierta = db.encuestas.find((e) => e.estado === 'abierta')
  if (abierta) avisos.push({ id: 'av-enc', texto: `Votación abierta: ${abierta.titulo}`, cuando: 'Ahora', to: `/votaciones/${abierta.id}`, ts: abierta.apertura })
  const ETIQ: Record<string, string> = { aviso: 'Aviso', anuncio: 'Anuncio', incidencia: 'Incidencia', sugerencia: 'Sugerencia' }
  const publicados = db.mensajes.filter((x) => x.activo && (x.estado ?? 'publicado') === 'publicado' && (x.destino ?? 'todos') === 'todos')
  for (const m of publicados.slice(0, 3)) {
    avisos.push({ id: `av-msg-${m.id}`, texto: `${ETIQ[m.tipo] ?? 'Mensaje'}: ${m.titulo}`, cuando: fechaCorta(m.created_at), to: '/', ts: m.created_at })
  }
  const miReserva = db.reservas.find((r) => r.solicitada_por === currentUser.id && r.estado === 'aprobada')
  if (miReserva) avisos.push({ id: 'av-res', texto: `Tu reserva de ${miReserva.zona_nombre} está aprobada`, cuando: fechaCorta(miReserva.inicio), to: '/reservas', ts: miReserva.created_at })
  // Solicitudes de acceso pendientes (solo para quien puede aprobar altas).
  if (puedeAprobarAltas(currentUser.rol)) {
    for (const s of db.requests.filter((r) => r.estado === 'pendiente')) {
      avisos.push({ id: `alta-${s.id}`, texto: `Nueva solicitud de acceso: ${s.nombre} (${s.vivienda ?? '—'})`, cuando: fechaCorta(s.created_at), to: '/admin', ts: s.created_at })
    }
  }
  return delay(avisos.sort((a, b) => b.ts.localeCompare(a.ts)))
}

// ---- Configuración general (feature flags) -----------------------------------
const appConfig = { acceso_directo: true, reservas_requieren_aprobacion: false }
export function getConfig(): Promise<typeof appConfig> {
  return delay({ ...appConfig })
}
export function setConfig(clave: keyof typeof appConfig, valor: boolean): Promise<void> {
  appConfig[clave] = valor
  return delay(undefined)
}

// ---- Mi Comunidad (dashboard económico) --------------------------------------
// En modo demo no hay datos reales (viven en Supabase con RLS de app_admin). Se
// devuelve vacío → la pantalla muestra su estado "sin datos".
export function getComunidadDatos(): Promise<import('./db/comunidad').ComunidadDatos> {
  return delay({ finanzas: null, comparativa: null, acuerdos: null })
}

// ---- Calendario (festivos + fechas de la comunidad, specs/21) ---------------
export const listEventos = (): Promise<EventoCalendario[]> => delay(
  db.eventos.slice().sort((a, b) => a.fecha === b.fecha ? a.titulo.localeCompare(b.titulo) : a.fecha.localeCompare(b.fecha)),
)
type EventoCalendarioInput = { tipo: TipoEvento; titulo: string; fecha: string; fecha_fin?: string | null; nota?: string | null; fuente?: string | null }
export function crearEvento(input: EventoCalendarioInput): Promise<EventoCalendario> {
  const e: EventoCalendario = {
    id: uid(), tipo: input.tipo, titulo: input.titulo, fecha: input.fecha,
    fecha_fin: input.fecha_fin ?? null, nota: input.nota ?? null, fuente: input.fuente ?? null,
    created_by: currentUser.id, created_at: now(), updated_at: now(),
  }
  db.eventos.push(e)
  return delay(e)
}
export function editarEvento(id: string, patch: Partial<EventoCalendarioInput>): Promise<void> {
  const e = db.eventos.find((x) => x.id === id)
  if (e) Object.assign(e, patch, { updated_at: now() })
  return delay(undefined)
}
export function borrarEvento(id: string): Promise<void> {
  db.eventos = db.eventos.filter((e) => e.id !== id)
  return delay(undefined)
}

export { iniciales }
