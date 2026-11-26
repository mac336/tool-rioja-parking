import { describe, it, expect, afterEach } from 'vitest'
import { accionesMensaje, algunaAccion } from '@/features/mensajes/accionesMensaje'
import { seleccionarPopups, MAX_POPUPS } from '@/features/mensajes/popups'
import { setPermisosActuales } from '@/lib/roles'
import type { Mensaje } from '@/types'

// Permisos como en PRODUCCIÓN (copia del 24-09): el vecino tiene los 4 «Publicar».
const VECINO_PROD = ['ver_aviso', 'ver_anuncio', 'ver_incidencia', 'ver_sugerencia',
  'publicar_aviso', 'publicar_anuncio', 'publicar_incidencia', 'publicar_sugerencia', 'comentar']
afterEach(() => setPermisosActuales(null))

const ADMIN = 'u-admin', ANA = 'u-ana', BEA = 'u-bea'
const msg = (over: Partial<Mensaje>): Mensaje => ({
  id: over.id ?? Math.random().toString(36).slice(2), tipo: 'aviso', titulo: 't', cuerpo: 'c', activo: true,
  created_at: '2026-11-20T10:00:00Z', ...over,
})

describe('accionesMensaje (espejo de la RLS de la mig. 0065)', () => {
  it('admin: todo en mensajes ajenos (editar, borrar, ojo, popup)', () => {
    const a = accionesMensaje(msg({ created_by: ANA }), { rol: 'app_admin', userId: ADMIN, verComo: false, abierta: true })
    expect(a).toMatchObject({ editar: true, borrar: true, visibilidad: true, popup: true })
  })

  it('vecino con «Publicar»: NADA en mensajes de otros', () => {
    setPermisosActuales(VECINO_PROD)
    const a = accionesMensaje(msg({ created_by: ANA }), { rol: 'vecino', userId: BEA, verComo: false, abierta: true })
    expect(algunaAccion(a)).toBe(false)
  })

  it('vecino con «Publicar»: edita y borra lo SUYO, pero sin ojo ni popup', () => {
    setPermisosActuales(VECINO_PROD)
    const a = accionesMensaje(msg({ tipo: 'incidencia', created_by: BEA }), { rol: 'vecino', userId: BEA, verComo: false, abierta: true })
    expect(a).toEqual({ editar: true, borrar: true, visibilidad: false, popup: false, cerrar: true })
  })

  it('vecino SIN «Publicar» ese tipo: tampoco edita lo suyo publicado', () => {
    setPermisosActuales(['ver_aviso'])
    const a = accionesMensaje(msg({ created_by: BEA }), { rol: 'vecino', userId: BEA, verComo: false, abierta: true })
    expect(algunaAccion(a)).toBe(false)
  })

  it('moderador (presidente con aprobar_*): no edita lo publicado de otros', () => {
    setPermisosActuales(['panel', 'aprobar_incidencias', 'aprobar_anuncios', 'publicar_aviso', 'publicar_incidencia'])
    const a = accionesMensaje(msg({ created_by: ANA }), { rol: 'presidente', userId: BEA, verComo: false, abierta: true })
    expect(algunaAccion(a)).toBe(false)
  })

  it('«Ver como → Vecino»: sin acciones, ni siquiera en lo que publicó el admin', () => {
    setPermisosActuales(VECINO_PROD)
    const a = accionesMensaje(msg({ created_by: ADMIN }), { rol: 'vecino', userId: ADMIN, verComo: true, abierta: true })
    expect(algunaAccion(a)).toBe(false)
  })

  it('«Marcar como cerrada» solo en incidencias abiertas', () => {
    const ctx = { rol: 'app_admin' as const, userId: ADMIN, verComo: false }
    expect(accionesMensaje(msg({ tipo: 'aviso' }), { ...ctx, abierta: true }).cerrar).toBe(false)
    expect(accionesMensaje(msg({ tipo: 'incidencia' }), { ...ctx, abierta: false }).cerrar).toBe(false)
    expect(accionesMensaje(msg({ tipo: 'incidencia' }), { ...ctx, abierta: true }).cerrar).toBe(true)
  })
})

describe('seleccionarPopups (mig. 0066)', () => {
  const AHORA = new Date('2026-11-26T12:00:00Z').getTime()
  const base = { userId: BEA, leidos: new Set<string>(), veTipo: () => true, verComo: false, ahora: AHORA }

  it('solo los marcados como popup y visibles', () => {
    const r = seleccionarPopups([msg({ id: 'a', popup: true }), msg({ id: 'b' }), msg({ id: 'c', popup: true, activo: false })], base)
    expect(r.map((m) => m.id)).toEqual(['a'])
  })

  it('deja de salir al pasar su fecha de fin', () => {
    const r = seleccionarPopups([
      msg({ id: 'vencido', popup: true, expira_at: '2026-11-25T23:59:59Z' }),
      msg({ id: 'vigente', popup: true, expira_at: '2026-11-26T23:59:59Z' }),
    ], base)
    expect(r.map((m) => m.id)).toEqual(['vigente'])
  })

  it('no sale a quien lo publicó ni a quien ya pulsó «Entendido»', () => {
    const r = seleccionarPopups([msg({ id: 'mio', popup: true, created_by: BEA }), msg({ id: 'leido', popup: true }), msg({ id: 'nuevo', popup: true })],
      { ...base, leidos: new Set(['leido']) })
    expect(r.map((m) => m.id)).toEqual(['nuevo'])
  })

  it('respeta los tipos que el rol puede ver (inquilino sin sugerencias)', () => {
    const r = seleccionarPopups([msg({ id: 's', tipo: 'sugerencia', popup: true }), msg({ id: 'a', popup: true })],
      { ...base, veTipo: (t) => t !== 'sugerencia' })
    expect(r.map((m) => m.id)).toEqual(['a'])
  })

  it(`cola de máximo ${MAX_POPUPS}, urgentes primero y luego los más recientes`, () => {
    const r = seleccionarPopups([
      msg({ id: 'viejo', popup: true, created_at: '2026-11-01T10:00:00Z' }),
      msg({ id: 'reciente', popup: true, created_at: '2026-11-25T10:00:00Z' }),
      msg({ id: 'importante', popup: true, importancia: 'media', created_at: '2026-11-02T10:00:00Z' }),
      msg({ id: 'urgente', popup: true, importancia: 'alta', created_at: '2026-11-03T10:00:00Z' }),
    ], base)
    expect(r.map((m) => m.id)).toEqual(['urgente', 'importante', 'reciente'])
  })

  it('«Ver como»: salen aunque sean del admin o ya los haya leído', () => {
    const r = seleccionarPopups([msg({ id: 'del-admin', popup: true, created_by: BEA })], { ...base, leidos: new Set(['del-admin']), verComo: true })
    expect(r.map((m) => m.id)).toEqual(['del-admin'])
  })
})
