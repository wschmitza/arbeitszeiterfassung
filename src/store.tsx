import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { get, set } from 'idb-keyval'
import type { AppDaten } from './types'
import { beispieldaten } from './beispieldaten'

// Alle Daten liegen als ein Objekt im IndexedDB-Speicher des Browsers.
const SCHLUESSEL = 'zeiterfassung-daten'
const SITZUNG = 'zeiterfassung-sitzung'

interface Sitzung {
  mitarbeiterId: string
}

interface StoreWert {
  daten: AppDaten
  aendern: (fn: (d: AppDaten) => AppDaten) => void
  ersetzen: (d: AppDaten) => void
  sitzung: Sitzung
  setSitzung: (s: Sitzung) => void
}

const Ctx = createContext<StoreWert | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [daten, setDaten] = useState<AppDaten | null>(null)
  const [sitzung, setSitzungState] = useState<Sitzung>(() => {
    const s = localStorage.getItem(SITZUNG)
    return s ? (JSON.parse(s) as Sitzung) : { mitarbeiterId: 'm1' }
  })
  const geladen = useRef(false)

  useEffect(() => {
    get<AppDaten>(SCHLUESSEL).then((d) => {
      setDaten(d ? { ...d, rechnungen: d.rechnungen ?? [] } : beispieldaten())
      geladen.current = true
    })
  }, [])

  useEffect(() => {
    if (geladen.current && daten) void set(SCHLUESSEL, daten)
  }, [daten])

  const aendern = useCallback((fn: (d: AppDaten) => AppDaten) => {
    setDaten((d) => (d ? fn(d) : d))
  }, [])

  const setSitzung = useCallback((s: Sitzung) => {
    localStorage.setItem(SITZUNG, JSON.stringify(s))
    setSitzungState(s)
  }, [])

  if (!daten) return <div className="laden">Lade Daten …</div>

  return (
    <Ctx.Provider value={{ daten, aendern, ersetzen: setDaten, sitzung, setSitzung }}>
      {children}
    </Ctx.Provider>
  )
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore außerhalb des StoreProvider')
  return v
}

/** Der aktuell gewählte Mitarbeiter (simulierter Login). */
export function useIch() {
  const { daten, sitzung } = useStore()
  return daten.mitarbeiter.find((m) => m.id === sitzung.mitarbeiterId) ?? daten.mitarbeiter[0]
}
