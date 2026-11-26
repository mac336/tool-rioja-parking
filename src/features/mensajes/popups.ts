// Qué popups le salen a una persona al entrar en la app (mig. 0066, specs/16).
// ---------------------------------------------------------------------------
// Decisiones del usuario (2026-11-26, P-10):
//   · Sale hasta que la persona pulsa «Entendido» (registro por PERSONA, P-12).
//   · Deja de salir a todos con su fecha de fin, al apagarlo o al ocultarlo.
//   · No le sale a quien lo publicó.
//   · Varios a la vez: en cola, máximo 3, primero los urgentes.
//   · Cada uno ve solo los tipos que su rol puede ver (el inquilino, por
//     ejemplo, no ve sugerencias).
//   · «Ver como»: salen los del rol simulado, sin mirar autoría ni leídos, y el
//     «Entendido» no se guarda (es una vista previa).
import type { Mensaje } from '@/types'

export const MAX_POPUPS = 3

/** Cuenta el «leído» por persona (P-12). Si se decide por vivienda, cambiar
 *  aquí a 'vivienda': la RLS ya deja ver los leídos de la propia vivienda. */
export const LEIDO_POR: 'persona' | 'vivienda' = 'persona'

const PESO_IMPORTANCIA: Record<string, number> = { alta: 2, media: 1 }

export function seleccionarPopups(mensajes: Mensaje[], ctx: {
  userId: string
  /** Ids ya marcados como leídos (por mí o por mi vivienda, según LEIDO_POR). */
  leidos: Set<string>
  /** ¿Mi rol (o el simulado) puede ver este tipo? */
  veTipo: (tipo: Mensaje['tipo']) => boolean
  verComo: boolean
  ahora: number
}): Mensaje[] {
  return mensajes
    .filter((m) => m.popup && m.activo !== false)
    .filter((m) => !m.expira_at || new Date(m.expira_at).getTime() > ctx.ahora)
    .filter((m) => ctx.veTipo(m.tipo))
    .filter((m) => ctx.verComo || m.created_by !== ctx.userId)
    .filter((m) => ctx.verComo || !ctx.leidos.has(m.id))
    .sort((a, b) =>
      (PESO_IMPORTANCIA[b.importancia ?? ''] ?? 0) - (PESO_IMPORTANCIA[a.importancia ?? ''] ?? 0)
      || new Date(b.publica_at ?? b.created_at).getTime() - new Date(a.publica_at ?? a.created_at).getTime())
    .slice(0, MAX_POPUPS)
}
