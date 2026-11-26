import { useState } from 'react'
import { Plus, Archive } from 'lucide-react'
import { Page } from '@/components/layout/AppShell'
import { EmptyState, ErrorState, SkeletonList, cx } from '@/components/ui'
import { useAsync } from '@/lib/useAsync'
import { TTL } from '@/lib/cache'
import { useApp } from '@/store'
import { puedePublicarTipo, tiposQueVe, esAppAdmin, puedeGestionarMensajesAjenos } from '@/lib/roles'
import { listMensajes, listMensajesGestion, borrarMensaje, cerrarMensaje, cambiarVisibilidad, cambiarPopup } from '@/lib/api'
import type { Mensaje, MensajeTipo } from '@/types'
import { MensajeCard } from './MensajeCard'
import { AsistenteMensaje } from './AsistenteMensaje'
import { esActividadDeTablon } from './actividadTablon'
import { accionesMensaje, algunaAccion } from './accionesMensaje'
import { MenuAccionesMensaje } from './MenuAccionesMensaje'

// Orden fijo de las pestañas. Las visibles y las creables dependen de los
// PERMISOS POR TIPO del rol. El alta y la edición las lleva AsistenteMensaje,
// el mismo asistente que usan el buzón y Sugerencias (v1.54.0).
const ORDEN: MensajeTipo[] = ['aviso', 'anuncio', 'incidencia', 'sugerencia']
const SECCION: Record<MensajeTipo, string> = { aviso: 'Avisos', anuncio: 'Anuncios', incidencia: 'Incidencias', sugerencia: 'Sugerencias' }

// Pestaña extra SOLO para el app_admin: lo que ya no se ve en el tablón
// (caducado o cerrado). Es donde se limpia de verdad, porque borrar la tarjeta
// se lleva por delante sus comentarios y sus fotos (cascade). v1.56.0.
const CADUCADOS = '__caducados' as const
type Tab = MensajeTipo | typeof CADUCADOS

export function MensajesPage() {
  const { user, rolReal, msgColors, toast } = useApp()
  const tabsVisibles = ORDEN.filter((t) => tiposQueVe(user.rol).includes(t))
  const creables = ORDEN.filter((t) => t !== 'sugerencia' && puedePublicarTipo(user.rol, t))
  // Quien gestiona mensajes ajenos ve también lo OCULTO con el ojo (atenuado).
  const gestor = puedeGestionarMensajesAjenos(user.rol)
  const { data, state, refetch } = useAsync(gestor ? listMensajesGestion : listMensajes, [gestor],
    { key: gestor ? 'mensajes-gestion' : 'mensajes', ttlMs: TTL.mensajes })
  const [menuDe, setMenuDe] = useState<string | null>(null)

  const verCaducados = esAppAdmin(user.rol)
  const [tab, setTab] = useState<Tab>(tabsVisibles[0] ?? 'aviso')
  const [asistente, setAsistente] = useState<{ edicion?: Mensaje } | null>(null)

  const borrar = async (m: Mensaje) => {
    if (!window.confirm(`¿Borrar "${m.titulo}"?`)) return
    try { await borrarMensaje(m.id); toast('Mensaje borrado', 'info'); refetch() }
    catch { toast('No se pudo borrar el mensaje', 'error') }
  }

  const cerrar = async (m: Mensaje) => {
    if (!window.confirm(`¿Marcar "${m.titulo}" como cerrada? Deja de verse en el tablón, pero no se borra.`)) return
    try { await cerrarMensaje(m.id); toast('Incidencia cerrada', 'ok'); refetch() }
    catch { toast('No se pudo cerrar', 'error') }
  }

  const ahora = Date.now()
  const fueraDelTablon = (m: Mensaje) => !esActividadDeTablon(m, ahora)
  const accionesDe = (m: Mensaje) => accionesMensaje(m, { rol: user.rol, userId: user.id, verComo: !!rolReal, abierta: !fueraDelTablon(m) })

  const visibilidad = async (m: Mensaje, visible: boolean) => {
    try { await cambiarVisibilidad(m.id, visible); toast(visible ? 'Visible para los vecinos' : 'Oculto: los vecinos ya no lo ven', 'ok'); refetch() }
    catch { toast('No se pudo cambiar la visibilidad', 'error') }
  }
  const popup = async (m: Mensaje, on: boolean) => {
    try { await cambiarPopup(m.id, on); toast(on ? 'Saldrá como popup al entrar' : 'Ya no sale como popup', 'ok'); refetch() }
    catch { toast('No se pudo cambiar el popup', 'error') }
  }
  const mensajeMenu = menuDe ? (data ?? []).find((x) => x.id === menuDe) ?? null : null
  const caducados = (data ?? []).filter(fueraDelTablon)
  const conteo = (t: Tab) => t === CADUCADOS ? caducados.length : (data ?? []).filter((m) => m.tipo === t).length
  const items = tab === CADUCADOS ? caducados : (data ?? []).filter((m) => m.tipo === tab)

  return (
    <div className="min-h-full bg-bg">
      <header className="sticky top-0 z-10 border-b border-border bg-surface/95 backdrop-blur safe-top">
        <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-3.5">
          <h1 className="font-display text-[22px] font-extrabold text-ink">Mensajes</h1>
          {tab !== CADUCADOS && creables.includes(tab as MensajeTipo) && (
            <button onClick={() => setAsistente({})} className="flex h-10 items-center gap-1.5 rounded-pill bg-primary px-3.5 text-[14px] font-bold text-white shadow-primary">
              <Plus size={18} /> Nuevo
            </button>
          )}
        </div>
        {/* Pestañas por tipo con contador. El scroll horizontal se queda SOLO en
            esta fila (overflow-x-auto + nowrap + shrink-0), no en toda la pantalla. */}
        <div className="flex gap-2 overflow-x-auto px-4 pb-2.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[...tabsVisibles, ...(verCaducados ? [CADUCADOS] : [])].map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={cx('inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-pill px-3.5 py-1.5 text-[13px] font-bold transition-colors',
                tab === t ? 'bg-primary text-white' : 'bg-surface-2 text-muted')}>
              {t === CADUCADOS ? <><Archive size={13} /> Caducados</> : SECCION[t]}
              <span className={cx('inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[11px] font-extrabold',
                tab === t ? 'bg-white/25 text-white' : 'bg-black/10 text-muted')}>{conteo(t)}</span>
            </button>
          ))}
        </div>
      </header>

      <Page className="flex flex-col gap-2.5">
        {state === 'loading' && <SkeletonList n={3} />}
        {state === 'error' && <ErrorState onRetry={refetch} />}
        {tab === 'sugerencia' && items.length > 0 && (
          <p className="rounded-[12px] bg-surface-2 px-3 py-2 text-[12.5px] text-muted">
            Las sugerencias las publican los vecinos desde el buzón. Para aprobarlas o rechazarlas ve a <b>Gestión → Publicaciones</b>.
            {gestor && <>Desde el botón ⋯ puedes <b>editarlas</b> (título, texto, fecha de fin y prioridad) sin que pierdan sus me gusta.</>}
          </p>
        )}
        {tab === CADUCADOS && items.length > 0 && (
          <p className="rounded-[12px] bg-warn-soft px-3 py-2 text-[12.5px] text-warn-ink">
            Estas tarjetas ya <b>no se ven en el tablón</b> (caducaron o se cerraron). Al borrarlas se van
            también <b>sus comentarios y sus fotos</b>, y eso no tiene vuelta atrás.
          </p>
        )}
        {state !== 'loading' && state !== 'error' && items.length === 0 && (
          <EmptyState titulo={tab === CADUCADOS ? 'Nada caducado' : `Sin ${SECCION[tab as MensajeTipo].toLowerCase()}`}
            texto={tab === CADUCADOS ? 'Aquí aparecerán las tarjetas que dejen de verse en el tablón, para poder borrarlas.'
              : tab === 'sugerencia' ? 'Las sugerencias las envían los vecinos desde el buzón y se aprueban en Publicaciones.'
              : creables.includes(tab as MensajeTipo) ? 'Pulsa “Nuevo” para publicar uno.' : 'No hay nada por ahora.'} />
        )}
        {/* Acciones en el botón ⋯ de cada tarjeta (v1.61.0). Mensajes de OTROS:
            solo con `gestionar_mensajes_ajenos`; lo PROPIO, si puede publicar
            ese tipo (mig. 0065). En «Ver como» nada cuenta como propio. */}
        {items.map((m) => (
          <MensajeCard key={m.id} m={m} color={msgColors[m.tipo]}
            onMenu={algunaAccion(accionesDe(m)) ? (x) => setMenuDe(x.id) : undefined} />
        ))}
      </Page>
      {mensajeMenu && (
        <MenuAccionesMensaje m={mensajeMenu} acciones={accionesDe(mensajeMenu)} abierta={!fueraDelTablon(mensajeMenu)}
          onCerrarMenu={() => setMenuDe(null)}
          /* Editar es un UPDATE del mismo mensaje (mismo id): en una sugerencia
             conserva sus likes, que cuelgan de ese id (v1.60.0). */
          onEditar={() => setAsistente({ edicion: mensajeMenu })}
          onVisible={(v) => visibilidad(mensajeMenu, v)}
          onPopup={(on) => popup(mensajeMenu, on)}
          /* «Cerrada»: solo incidencias ABIERTAS; no caducan solas (v1.56.0). */
          onCerrarIncidencia={() => void cerrar(mensajeMenu)}
          onBorrar={() => void borrar(mensajeMenu)} />
      )}
      {/* Alta y edición: el asistente ÚNICO, compartido con Buzón y Sugerencias. */}
      {asistente && (
        <AsistenteMensaje
          origen="gestion"
          tipos={creables}
          edicion={asistente.edicion}
          onCerrar={() => setAsistente(null)}
          onHecho={refetch} />
      )}
    </div>
  )
}
