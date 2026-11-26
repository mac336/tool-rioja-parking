import { type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { TabBar } from './TabBar'
import { Sidebar } from './Sidebar'
import { Toaster } from './Toaster'
import { InstallPrompt } from '@/components/InstallPrompt'
import { NotificationsPrompt } from '@/components/NotificationsPrompt'
import { VerComoBar } from '@/components/VerComoBar'
import { PopupMensajes } from '@/features/mensajes/PopupMensajes'

/** Layout de nivel superior: altura fija de ventana; SOLO el contenido (main)
 *  scrollea. La cabecera (sticky dentro de main) y el menú (Sidebar/TabBar, fuera
 *  de main) no se mueven. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    // Móvil: fijada al viewport visible (.app-viewport) y SOLO scrollea <main>
    // (necesario por el teclado de iOS). Escritorio (md+): flujo normal — la
    // ventana scrollea (sin barra interna) y la Sidebar queda pegajosa.
    <div className="app-viewport flex overflow-hidden bg-bg md:!static md:!top-auto md:!h-auto md:min-h-dvh md:overflow-visible">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden md:overflow-visible">
        <main className="mx-auto w-full min-w-0 max-w-[720px] flex-1 overflow-y-auto overscroll-contain md:overflow-visible">{children}</main>
        <VerComoBar />
        <TabBar />
      </div>
      <InstallPrompt />
      <NotificationsPrompt />
      {/* Mensajes marcados como popup por la gestión (mig. 0066). */}
      <PopupMensajes />
      <Toaster />
    </div>
  )
}

/** Cabecera de subpágina con botón atrás (sin TabBar en móvil según diseño). */
export function SubHeader({ titulo, right }: { titulo: string; right?: ReactNode }) {
  const nav = useNavigate()
  return (
    <header className="sticky top-0 z-10 flex min-h-[62px] items-center gap-2 border-b border-border bg-surface/95 px-3 backdrop-blur safe-top">
      <button onClick={() => nav(-1)} aria-label="Atrás"
        className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface-2">
        <ChevronLeft size={24} />
      </button>
      <h1 className="flex-1 truncate font-display text-[19px] font-bold text-ink">{titulo}</h1>
      {right}
    </header>
  )
}

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={`px-4 py-4 ${className ?? ''}`}>{children}</div>
}
