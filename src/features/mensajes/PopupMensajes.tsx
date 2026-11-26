// Popup al entrar (mig. 0066, specs/16 · v1.61.0).
// ---------------------------------------------------------------------------
// Muestra, uno detrás de otro («1 de 2»), los mensajes que la gestión marcó
// como popup y que esta persona aún no ha leído. Solo se cierra con
// «Entendido» (ni cruz ni toque fuera): es para leerlo sí o sí. Las reglas de
// qué sale están en `seleccionarPopups` (popups.ts).
//
// «Ver como»: salen los del rol simulado y el «Entendido» NO se guarda.
// Va por debajo del splash de bienvenida (z-[100]) para salir después de él.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useApp } from '@/store'
import { cachedCall, TTL } from '@/lib/cache'
import { listMensajes, popupsLeidos, marcarPopupLeido } from '@/lib/api'
import { puedeVerTipo } from '@/lib/roles'
import { fechaCorta } from '@/lib/format'
import { cx } from '@/components/ui'
import type { Mensaje } from '@/types'
import { TIPO_META } from './MensajeCard'
import { TEMPORADAS, IMPORTANCIA_COLOR, pastelHex } from './postit'
import { seleccionarPopups, LEIDO_POR } from './popups'

export function PopupMensajes() {
  const { user, rolReal, authStatus, msgColors, toast } = useApp()
  const verComo = !!rolReal
  const [cola, setCola] = useState<Mensaje[]>([])
  const [i, setI] = useState(0)
  const [guardando, setGuardando] = useState(false)
  const vistosPreview = useRef(new Set<string>())

  useEffect(() => {
    if (authStatus !== 'active') { setCola([]); return }
    if (!verComo) vistosPreview.current.clear()
    let vivo = true
    void (async () => {
      try {
        const todos = await cachedCall('mensajes', TTL.mensajes, listMensajes)
        const candidatos = todos.filter((m) => m.popup)
        const leidos = verComo || candidatos.length === 0 ? new Set<string>()
          : await popupsLeidos(candidatos.map((m) => m.id), LEIDO_POR === 'vivienda')
        const sel = seleccionarPopups(candidatos, {
          userId: user.id, leidos, verComo, ahora: Date.now(),
          veTipo: (t) => puedeVerTipo(user.rol, t),
        }).filter((m) => !vistosPreview.current.has(m.id))
        if (vivo) { setCola(sel); setI(0) }
      } catch { /* sin popup: nunca bloquea la entrada */ }
    })()
    return () => { vivo = false }
  }, [authStatus, user.id, user.rol, verComo])

  const m = cola[i]
  if (!m) return null

  const entendido = async () => {
    if (guardando) return
    setGuardando(true)
    try {
      if (verComo) vistosPreview.current.add(m.id)
      else await marcarPopupLeido(m.id)
    } catch { toast('No se pudo guardar; volverá a salir la próxima vez', 'error') }
    finally { setGuardando(false); setI((n) => n + 1) }
  }

  const t = m.estilo ? TEMPORADAS[m.estilo] : null
  const fondo = pastelHex(m.color) ?? (t ? t.paper : msgColors[m.tipo])
  const imp = (m.tipo === 'aviso' || m.tipo === 'incidencia') ? (m.importancia ?? null) : null
  const impColor = imp === 'alta' ? IMPORTANCIA_COLOR.alta : imp === 'media' ? IMPORTANCIA_COLOR.media : null
  const { label, Icon } = TIPO_META[m.tipo]
  const deParteDe = m.firma || m.autor_nombre

  return createPortal(
    <div className="app-viewport z-[90] flex items-center justify-center bg-[rgba(10,20,25,0.55)] p-4">
      <div role="alertdialog" aria-modal="true" aria-labelledby="popup-titulo" aria-describedby="popup-cuerpo"
        className="flex max-h-full w-full max-w-[440px] flex-col rounded-[22px] p-5 text-[#172323] shadow-2xl"
        style={{ background: fondo }}>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-pill bg-black/10 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide">
            <Icon size={13} /> {label}
          </span>
          {impColor && (
            <span className="rounded-pill bg-white px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide"
              style={{ color: impColor, border: `1.5px solid ${impColor}` }}>{imp === 'alta' ? 'Urgente' : 'Importante'}</span>
          )}
          {cola.length > 1 && <span className="ml-auto text-[12px] font-bold text-[#172323]/60">{i + 1} de {cola.length}</span>}
        </div>
        <h2 id="popup-titulo" className="mt-3 font-display text-[20px] font-extrabold leading-snug">{m.titulo}</h2>
        <p id="popup-cuerpo" className="mt-2 min-h-0 overflow-y-auto whitespace-pre-wrap text-[15px] leading-relaxed text-[#172323]/90">{m.cuerpo}</p>
        <p className="mt-3 text-[12.5px] font-semibold text-[#172323]/60">
          {deParteDe ? `— ${deParteDe} · ` : ''}{fechaCorta(m.publica_at ?? m.created_at)}
        </p>
        <button type="button" autoFocus onClick={() => void entendido()} disabled={guardando}
          className="mt-4 flex min-h-[52px] w-full items-center justify-center rounded-pill bg-[#14262B] text-[16px] font-extrabold text-white disabled:opacity-60">
          Entendido
        </button>
        {cola.length > 1 && (
          <div className="mt-2.5 flex justify-center gap-1.5" aria-hidden>
            {cola.map((x, j) => <span key={x.id} className={cx('h-[7px] w-[7px] rounded-full', j === i ? 'bg-[#172323]/70' : 'bg-[#172323]/20')} />)}
          </div>
        )}
        <p className="mt-2.5 text-center text-[11.5px] text-[#172323]/60">
          {verComo ? 'Vista previa («Ver como»): tu «Entendido» no se guarda.' : 'Al pulsar «Entendido» no vuelve a salirte. Sigue en el tablón como siempre.'}
        </p>
      </div>
    </div>,
    document.body,
  )
}
