import { describe, it, expect } from 'vitest'
import { esActividadDeTablon, fechaActividad } from '@/features/mensajes/actividadTablon'
import type { Mensaje, MensajeTipo } from '@/types'

// Fábrica de Mensaje con defaults (solo los campos que importan al filtro).
let n = 0
function mkMensaje(over: Partial<Mensaje> & Pick<Mensaje, 'tipo' | 'created_at'>): Mensaje {
  n += 1
  return {
    id: `msg-${n}`,
    titulo: 'Título',
    cuerpo: 'Cuerpo',
    activo: true,
    ...over,
  }
}

const AHORA = new Date('2026-09-06T12:00:00Z').getTime()
const haceDias = (d: number) => new Date(AHORA - d * 864e5).toISOString()

describe('fechaActividad', () => {
  it('sin updated_at → usa created_at', () => {
    const m = mkMensaje({ tipo: 'sugerencia', created_at: haceDias(5) })
    expect(fechaActividad(m)).toBe(new Date(m.created_at).getTime())
  })

  it('con updated_at posterior → usa updated_at (resucita)', () => {
    const creado = haceDias(40)
    const editado = haceDias(1)
    const m = mkMensaje({ tipo: 'sugerencia', created_at: creado, updated_at: editado })
    expect(fechaActividad(m)).toBe(new Date(editado).getTime())
  })
})

describe('esActividadDeTablon', () => {
  it('sugerencia de hoy → true', () => {
    const m = mkMensaje({ tipo: 'sugerencia', created_at: haceDias(0) })
    expect(esActividadDeTablon(m, AHORA)).toBe(true)
  })

  it('sugerencia SIN fecha de fin de 31 días → true (ya no hay regla del mes, v1.60.0)', () => {
    const m = mkMensaje({ tipo: 'sugerencia', created_at: haceDias(31) })
    expect(esActividadDeTablon(m, AHORA)).toBe(true)
  })

  it('sugerencia SIN fecha de fin de 2 años → true (no desaparece nunca)', () => {
    const m = mkMensaje({ tipo: 'sugerencia', created_at: haceDias(730) })
    expect(esActividadDeTablon(m, AHORA)).toBe(true)
  })

  it('sugerencia con fecha de fin HOY a las 23:59:59 → true (se ve todo ese día)', () => {
    const m = mkMensaje({ tipo: 'sugerencia', created_at: haceDias(5), expira_at: '2026-09-06T23:59:59Z' })
    expect(esActividadDeTablon(m, AHORA)).toBe(true)
  })

  it('sugerencia con fecha de fin FUTURA → true aunque tenga 60 días (v1.60.0)', () => {
    const m = mkMensaje({ tipo: 'sugerencia', created_at: haceDias(60), expira_at: new Date(AHORA + 3 * 864e5).toISOString() })
    expect(esActividadDeTablon(m, AHORA)).toBe(true)
  })

  it('sugerencia con fecha de fin PASADA → false aunque se editara ayer', () => {
    const m = mkMensaje({ tipo: 'sugerencia', created_at: haceDias(10), updated_at: haceDias(1), expira_at: haceDias(2) })
    expect(esActividadDeTablon(m, AHORA)).toBe(false)
  })

  it('incidencia CERRADA (expira_at en el pasado) → false, sale del tablón', () => {
    const m = mkMensaje({ tipo: 'incidencia', created_at: haceDias(3), expira_at: haceDias(1) })
    expect(esActividadDeTablon(m, AHORA)).toBe(false)
  })

  it('incidencia con expira_at futuro → true (sigue abierta)', () => {
    const m = mkMensaje({ tipo: 'incidencia', created_at: haceDias(3), expira_at: new Date(AHORA + 864e5).toISOString() })
    expect(esActividadDeTablon(m, AHORA)).toBe(true)
  })

  it('incidencia de 6 meses → true (siempre, sin límite de antigüedad)', () => {
    const m = mkMensaje({ tipo: 'incidencia', created_at: haceDias(182) })
    expect(esActividadDeTablon(m, AHORA)).toBe(true)
  })

  it('aviso caducado (expira_at en el pasado) → false', () => {
    const m = mkMensaje({ tipo: 'aviso', created_at: haceDias(10), expira_at: haceDias(1) })
    expect(esActividadDeTablon(m, AHORA)).toBe(false)
  })

  it('aviso con expira_at futuro → true (vigente aunque sea antiguo)', () => {
    const m = mkMensaje({ tipo: 'aviso', created_at: haceDias(60), expira_at: new Date(AHORA + 5 * 864e5).toISOString() })
    expect(esActividadDeTablon(m, AHORA)).toBe(true)
  })

  it('anuncio de 3 días sin caducidad → false (fuera de la ventana de 2 días)', () => {
    const m = mkMensaje({ tipo: 'anuncio', created_at: haceDias(3) })
    expect(esActividadDeTablon(m, AHORA)).toBe(false)
  })

  it('anuncio de 1 día sin caducidad → true (reciente)', () => {
    const m = mkMensaje({ tipo: 'anuncio', created_at: haceDias(1) })
    expect(esActividadDeTablon(m, AHORA)).toBe(true)
  })

  it('tipo desconocido/otro cae en la regla de "reciente" (2 días)', () => {
    const reciente = mkMensaje({ tipo: 'anuncio' as MensajeTipo, created_at: haceDias(1) })
    const viejo = mkMensaje({ tipo: 'anuncio' as MensajeTipo, created_at: haceDias(5) })
    expect(esActividadDeTablon(reciente, AHORA)).toBe(true)
    expect(esActividadDeTablon(viejo, AHORA)).toBe(false)
  })
})
