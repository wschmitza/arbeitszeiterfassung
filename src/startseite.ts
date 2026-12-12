// Wahl der Startseite: "drehrad" (neu, nach Skizze) oder "klassisch" (Stand 12.12.2026).
import { useEffect, useState } from 'react'

export type Startseite = 'drehrad' | 'klassisch'

const SCHLUESSEL = 'zeiterfassung-startseite'
const EREIGNIS = 'startseite-geaendert'

export function ladeStartseite(): Startseite {
  return localStorage.getItem(SCHLUESSEL) === 'klassisch' ? 'klassisch' : 'drehrad'
}

export function setzeStartseite(s: Startseite) {
  localStorage.setItem(SCHLUESSEL, s)
  window.dispatchEvent(new Event(EREIGNIS))
}

export function useStartseite(): Startseite {
  const [wert, setWert] = useState<Startseite>(ladeStartseite)
  useEffect(() => {
    const neu = () => setWert(ladeStartseite())
    window.addEventListener(EREIGNIS, neu)
    return () => window.removeEventListener(EREIGNIS, neu)
  }, [])
  return wert
}
