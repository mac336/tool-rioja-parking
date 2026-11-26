// Implementación REAL de la capa de datos contra Supabase (supabase-js + RLS).
// Patrón: `export *` del mock como base (fallback) y re-exports EXPLÍCITOS por
// dominio que lo sobreescriben (un named export gana al export * del mismo nombre).
// Así se cablea de forma incremental sin romper el build.
export * from './apiMock'

// Overrides reales por dominio:
export {
  listEncuestas, getEncuesta, votarPregunta, crearEncuesta, cerrarEncuesta, borrarEncuesta,
  crearEncuestaJunta, getJuntaParticipacion, setJuntaParticipacion, juntaResultados, juntaDetalleReal, juntaParticipantes,
} from './db/encuestas'
export {
  listZonas, misReservas, reservaVigente, ocupacionDia, crearReserva, cancelarReserva,
  reservasGestion, reservasPendientesGestion, resolverReserva, estadisticasReservas,
} from './db/reservas'
export {
  parkingMisTurnos, misCesiones, cesionesActivas,
  crearCesion, cancelarCesion, reasignarCesion, demandaParking,
} from './db/parking'
export {
  listContactos, crearContacto, editarContacto, borrarContacto,
} from './db/contactos'
export {
  listAccessRequests, resolverSolicitud, crearSolicitud, listVecinos, suspenderVecino, cambiarRolVecino,
  editarVecino, darDeBajaVecino, eliminarVecinoDefinitivo, crearVecinoDirecto, statsAcceso, statsAccesoPorVivienda, viviendasInquilino, contarSolicitudesPendientes, registrarPwa, registrarVersion, avisarActualizacion, listAvisos,
} from './db/admin'
export { listRolePermisos, setRolePermiso } from './db/permisos'
export { listSugerencias } from './db/sugerencias'
export { guardarSuscripcionPush, quitarSuscripcionPush, probarPush } from './db/push'
export { listMensajes, listMensajesGestion, cambiarVisibilidad, cambiarPopup, popupsLeidos, marcarPopupLeido, lecturaPopup, crearMensaje, editarMensaje, borrarMensaje, cerrarMensaje, crearPublicacion, misPublicaciones, publicacionesGestion, moderarPublicacion, alternarLike } from './db/mensajes'
export { listComentarios, contarComentarios, crearComentario, borrarComentario, reportarComentario } from './db/comentarios'
export { listConsejos, listConsejosGestion, crearConsejo, editarConsejo, borrarConsejo } from './db/consejos'
export { listHilos, getHilo, crearHilo, crearHiloComoGestion, listDirectorio, responderHilo, cerrarHilo, borrarHilo, convertirEnMensaje } from './db/buzon'
export { actualizarNombre } from './db/perfil'
export { getComunidadDatos } from './db/comunidad'
export { getConfig, setConfig } from './db/config'
export { listEventos, crearEvento, editarEvento, borrarEvento } from './db/calendario'
