// Hoja de acciones de una tarjeta (botón ⋯ de Gestión → Mensajes, v1.61.0).
// ---------------------------------------------------------------------------
// Sustituye al lápiz y la papelera sueltos: con el ojo y el popup eran cinco
// iconos de 30 px por tarjeta y no cabían en móvil (decisión del usuario,
// 2026-11-26). Se abre desde abajo, con interruptores para lo que es un ESTADO
// (visible, popup) y «Borrar…» separado y en rojo.
//
// Va con createPortal a <body>: el post-it lleva `transform`, y un `fixed`
// dentro de un ancestro transformado queda encerrado en él (v1.58.1).
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Pencil, Eye, MessageSquareWarning, CircleCheck, Trash2 } from 'lucide-react'
import { cx } from '@/components/ui'
import { lecturaPopup } from '@/lib/api'
import type { Mensaje } from '@/types'
import { TIPO_META } from './MensajeCard'
import type { AccionesMensaje } from './accionesMensaje'

export function MenuAccionesMensaje({ m, acciones, abierta, onCerrarMenu, onEditar, onVisible, onPopup, onCerrarIncidencia, onBorrar }: {
  m: Mensaje
  acciones: AccionesMensaje
  /** La tarjeta sigue en el tablón (no caducada/cerrada): si no, no hay popup. */
  abierta: boolean
  onCerrarMenu: () => void
  onEditar: () => void
  onVisible: (visible: boolean) => Promise<void>
  onPopup: (popup: boolean) => Promise<void>
  onCerrarIncidencia: () => void
  onBorrar: () => void
}) {
  const visible = m.activo !== false
  const [ocupado, setOcupado] = useState(false)
  const [lectura, setLectura] = useState<string | null>(null)

  // Escape cierra (teclado / escritorio).
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onCerrarMenu() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onCerrarMenu])

  // Contador «leído por N de M»: solo si el popup está puesto y puedo verlo.
  useEffect(() => {
    if (!acciones.popup || !m.popup) { setLectura(null); return }
    let vivo = true
    lecturaPopup(m.id)
      .then((r) => { if (vivo) setLectura(`Leído por ${r.personas_leido} de ${r.personas_total} personas · ${r.pisos_leido} de ${r.pisos_total} pisos`) })
      .catch(() => { if (vivo) setLectura(null) })
    return () => { vivo = false }
  }, [acciones.popup, m.id, m.popup])

  const alternar = async (fn: () => Promise<void>) => {
    if (ocupado) return
    setOcupado(true)
    try { await fn() } finally { setOcupado(false) }
  }

  // El popup solo tiene sentido si el mensaje se ve y sigue vigente.
  const popupBloqueado = !visible || !abierta
  const subPopup = !visible ? 'Está oculto: no sale como popup'
    : !abierta ? 'Ya no está en el tablón: no sale como popup'
    : m.popup ? (lectura ?? 'Sale al entrar hasta que pulsen «Entendido»')
    : 'Sale al entrar hasta que cada vecino pulse «Entendido»'

  return createPortal(
    <div className="app-viewport z-50 flex items-end justify-center bg-black/40" onClick={onCerrarMenu} role="presentation">
      <div role="dialog" aria-modal="true" aria-label={`Acciones de «${m.titulo}»`}
        className="w-full max-w-[520px] rounded-t-[22px] bg-surface px-3.5 pb-[max(16px,env(safe-area-inset-bottom))] pt-2.5 shadow-xl"
        onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-border" />
        <p className="mx-1 mb-1.5 truncate text-[12.5px] font-bold text-muted">{TIPO_META[m.tipo].label} · {m.titulo}</p>

        {acciones.editar && (
          <Fila icono={<Pencil size={19} />} titulo="Editar" onClick={() => { onCerrarMenu(); onEditar() }} />
        )}

        {acciones.visibilidad && (
          <Fila icono={<Eye size={19} />} titulo="Visible para los vecinos"
            sub={visible ? 'Si lo apagas, deja de verse en el tablón' : 'Oculto: los vecinos no lo ven'}
            interruptor={{ on: visible, disabled: ocupado }}
            onClick={() => void alternar(() => onVisible(!visible))} />
        )}

        {acciones.popup && (
          <Fila icono={<MessageSquareWarning size={19} />} titulo="Mostrar como popup" sub={subPopup}
            interruptor={{ on: !!m.popup && !popupBloqueado, disabled: ocupado || popupBloqueado }}
            onClick={() => { if (!popupBloqueado) void alternar(() => onPopup(!m.popup)) }} />
        )}

        {acciones.cerrar && (
          <Fila icono={<CircleCheck size={19} />} titulo="Marcar como cerrada" sub="Deja de verse en el tablón, pero no se borra"
            onClick={() => { onCerrarMenu(); onCerrarIncidencia() }} />
        )}

        {acciones.borrar && (
          <>
            <div className="mx-1 my-1.5 h-px bg-border" />
            <Fila peligro icono={<Trash2 size={19} />} titulo="Borrar…" onClick={() => { onCerrarMenu(); onBorrar() }} />
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}

function Fila({ icono, titulo, sub, interruptor, peligro, onClick }: {
  icono: React.ReactNode
  titulo: string
  sub?: string
  interruptor?: { on: boolean; disabled: boolean }
  peligro?: boolean
  onClick: () => void
}) {
  const desactivada = interruptor?.disabled
  return (
    <button type="button" onClick={onClick}
      role={interruptor ? 'switch' : undefined} aria-checked={interruptor ? interruptor.on : undefined}
      aria-disabled={desactivada || undefined}
      className={cx('flex min-h-[52px] w-full items-center gap-3 rounded-[12px] px-2 py-1.5 text-left hover:bg-surface-2',
        peligro ? 'text-danger' : 'text-ink', desactivada && 'opacity-50')}>
      <span className="shrink-0">{icono}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">{titulo}</span>
        {sub && <span className="block text-[12px] font-medium text-muted">{sub}</span>}
      </span>
      {interruptor && (
        <span className={cx('relative h-[23px] w-10 shrink-0 rounded-full transition-colors', interruptor.on ? 'bg-[#2EAE7D]' : 'bg-[#cfd6de]')}>
          <span className={cx('absolute top-[3px] h-[17px] w-[17px] rounded-full bg-white transition-all', interruptor.on ? 'left-[20px]' : 'left-[3px]')} />
        </span>
      )}
    </button>
  )
}
