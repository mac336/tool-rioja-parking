// Filtro de "Actividad reciente" del tablón de la HOME (solo Inicio; specs/16).
// Extraído de HomePage.tsx para poder testearlo sin montar la pantalla y para
// que quede claro que NO es el mismo filtro que usa Servicios → Sugerencias
// (SugerenciasPage.tsx lista TODAS las sugerencias, sin límite de antigüedad;
// tiene su propio filtro por tipo, no importa nada de aquí).
import type { Mensaje } from '@/types'

const DIA_MS = 864e5
export const DOS_DIAS_MS = 2 * DIA_MS

// Sugerencias (decisión del usuario, 2026-11-22, v1.60.0): se RETIRA la regla
// del mes (30 días desde la actividad, 2026-09-06). Sin fecha de fin la
// sugerencia NO desaparece nunca del tablón de Inicio; con fecha de fin
// (`expira_at`, 23:59:59 de ese día) deja de salir cuando se pasa.

/** Fecha de actividad = la más reciente entre creación y edición (mig. 0042):
 *  al editar un mensaje "resucita" en el tablón de Inicio. */
export function fechaActividad(m: Pick<Mensaje, 'created_at' | 'updated_at'>): number {
  return Math.max(new Date(m.created_at).getTime(), m.updated_at ? new Date(m.updated_at).getTime() : 0)
}

/** ¿Cuenta este mensaje como "actividad reciente" del tablón de Inicio?
 *  - incidencia: SIEMPRE (sin cambios).
 *  - sugerencia: con fecha de fin (`expira_at`) → hasta ese día; sin ella,
 *    SIEMPRE. Pasada la fecha se oculta AQUÍ (sigue en Servicios →
 *    Sugerencias, con sus votos).
 *  - aviso/anuncio: con `expira_at` → hasta que caduca; sin caducidad → solo
 *    mientras son recientes (2 días).
 *  - resto: recientes (2 días). */
export function esActividadDeTablon(m: Mensaje, ahora: number): boolean {
  // Incidencia: visible SIEMPRE mientras esté abierta. Al pulsar «Cerrada»
  // (v1.56.0) se le pone `expira_at` en el pasado y desaparece del tablón —
  // antes no había forma de retirar una incidencia resuelta salvo borrarla.
  if (m.tipo === 'incidencia') {
    return m.expira_at ? new Date(m.expira_at).getTime() >= ahora : true
  }
  // Sugerencia: con fecha de fin (`expira_at`, editable desde Gestión →
  // Mensajes, v1.60.0) se ve hasta ese día; sin ella, siempre.
  if (m.tipo === 'sugerencia') {
    return m.expira_at ? new Date(m.expira_at).getTime() >= ahora : true
  }

  const reciente = ahora - fechaActividad(m) <= DOS_DIAS_MS
  if (m.tipo === 'aviso' || m.tipo === 'anuncio') {
    return m.expira_at ? new Date(m.expira_at).getTime() >= ahora : reciente
  }
  return reciente
}
