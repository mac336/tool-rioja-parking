// Qué puede hacer cada persona con una tarjeta del tablón (Gestión → Mensajes).
// ---------------------------------------------------------------------------
// Espejo en la interfaz de la RLS de la mig. 0065 (la que manda es la BD):
//   · Mensajes de OTROS (editar, borrar, ojo, popup) → solo con el permiso
//     `gestionar_mensajes_ajenos` (hoy solo el app_admin).
//   · Lo PROPIO → editar y borrar si puede publicar ese tipo.
//   · El ojo y el popup son SIEMPRE de `gestionar_mensajes_ajenos`, también en
//     lo propio (decisión del usuario, 2026-11-26).
// «Ver como»: la identidad sigue siendo la del administrador, pero se simula
// OTRO rol; en ese modo nada cuenta como «mío», porque el vecino simulado no
// es autor de nada. Así la vista previa enseña lo que vería un vecino real.
import type { Mensaje, Role } from '@/types'
import { puedePublicarTipo, puedeGestionarMensajesAjenos } from '@/lib/roles'

export interface AccionesMensaje {
  editar: boolean
  borrar: boolean
  /** Interruptor «Visible para los vecinos» (columna `activo`). */
  visibilidad: boolean
  /** Interruptor «Mostrar como popup» + contador de leídos. */
  popup: boolean
  /** «Marcar como cerrada»: solo incidencias abiertas, mismas reglas que editar. */
  cerrar: boolean
}

export function accionesMensaje(m: Pick<Mensaje, 'tipo' | 'created_by'>, ctx: {
  rol: Role
  userId: string
  /** true mientras se usa «Ver como». */
  verComo: boolean
  /** La tarjeta sigue en el tablón (no caducada ni cerrada). */
  abierta: boolean
}): AccionesMensaje {
  const gestor = puedeGestionarMensajesAjenos(ctx.rol)
  const mio = !ctx.verComo && !!m.created_by && m.created_by === ctx.userId
  const propioEditable = mio && puedePublicarTipo(ctx.rol, m.tipo)
  const editar = gestor || propioEditable
  return {
    editar,
    borrar: editar,
    visibilidad: gestor,
    popup: gestor,
    cerrar: editar && m.tipo === 'incidencia' && ctx.abierta,
  }
}

export const algunaAccion = (a: AccionesMensaje) => a.editar || a.borrar || a.visibilidad || a.popup || a.cerrar
