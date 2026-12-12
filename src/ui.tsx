import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

/*
 * Bausteine nach Apples Human Interface Guidelines:
 * - Sheet: Eingabemasken als von unten einfahrendes Blatt, "Abbrechen" links, "Sichern" rechts (sheets.md › Mobile)
 * - Dialog: Alert mit klar benannten Knöpfen statt "OK", "Abbrechen" links (alerts.md › Buttons)
 * - Hinweis: kurze Rückmeldung in der Oberfläche, optional mit "Widerrufen" (feedback.md › Best practices)
 */

interface DialogOptionen {
  titel: string
  text?: string
  /** Beschriftung der Aktion, z. B. "Löschen" – nie "OK" */
  aktion: string
  destruktiv?: boolean
}

interface Hinweis {
  id: number
  text: string
  aktion?: { text: string; ausfuehren: () => void }
}

interface UiWert {
  bestaetigen: (o: DialogOptionen) => Promise<boolean>
  melden: (text: string, aktion?: Hinweis['aktion']) => void
}

const Ctx = createContext<UiWert | null>(null)

export function UiProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<(DialogOptionen & { antwort: (b: boolean) => void }) | null>(null)
  const [hinweis, setHinweis] = useState<Hinweis | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const bestaetigen = useCallback(
    (o: DialogOptionen) => new Promise<boolean>((resolve) => setDialog({ ...o, antwort: resolve })),
    [],
  )

  const melden = useCallback((text: string, aktion?: Hinweis['aktion']) => {
    window.clearTimeout(timer.current)
    setHinweis({ id: Date.now(), text, aktion })
    timer.current = window.setTimeout(() => setHinweis(null), aktion ? 6000 : 3000)
  }, [])

  const schliessen = (b: boolean) => {
    dialog?.antwort(b)
    setDialog(null)
  }

  useEffect(() => {
    if (!dialog) return
    const taste = (e: KeyboardEvent) => e.key === 'Escape' && schliessen(false)
    window.addEventListener('keydown', taste)
    return () => window.removeEventListener('keydown', taste)
  })

  return (
    <Ctx.Provider value={{ bestaetigen, melden }}>
      {children}
      {dialog && (
        <div className="abdunkeln dialog-hg" onClick={() => schliessen(false)}>
          <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dialog-titel" onClick={(e) => e.stopPropagation()}>
            <div className="dialog-text">
              <h2 id="dialog-titel">{dialog.titel}</h2>
              {dialog.text && <p>{dialog.text}</p>}
            </div>
            <div className="dialog-knoepfe">
              <button onClick={() => schliessen(false)}>Abbrechen</button>
              <button className={dialog.destruktiv ? 'destruktiv' : 'fett'} onClick={() => schliessen(true)} autoFocus>
                {dialog.aktion}
              </button>
            </div>
          </div>
        </div>
      )}
      {hinweis && (
        <div className="hinweis-toast" role="status" key={hinweis.id}>
          <span>{hinweis.text}</span>
          {hinweis.aktion && (
            <button
              onClick={() => {
                hinweis.aktion?.ausfuehren()
                setHinweis(null)
              }}
            >
              {hinweis.aktion.text}
            </button>
          )}
        </div>
      )}
    </Ctx.Provider>
  )
}

export function useUi() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useUi außerhalb des UiProvider')
  return v
}

/**
 * Sheet mit Werkzeugleiste: "Abbrechen" links, Titel Mitte, "Sichern" rechts.
 * Schließt mit Escape, Tipp auf den Hintergrund und der Zurück-Taste des Browsers.
 */
export function Sheet(props: {
  titel: string
  onAbbrechen: () => void
  onSichern?: () => void
  sichernAktiv?: boolean
  sichernText?: string
  children: ReactNode
}) {
  const abbrechen = useRef(props.onAbbrechen)
  useEffect(() => {
    abbrechen.current = props.onAbbrechen
  })

  useEffect(() => {
    // Zurück-Taste des Browsers schließt das Sheet, statt die App zu verlassen
    history.pushState({ sheet: true }, '')
    const zurueck = () => abbrechen.current()
    const taste = (e: KeyboardEvent) => e.key === 'Escape' && history.back()
    window.addEventListener('popstate', zurueck)
    window.addEventListener('keydown', taste)
    document.body.classList.add('sheet-offen')
    return () => {
      window.removeEventListener('popstate', zurueck)
      window.removeEventListener('keydown', taste)
      document.body.classList.remove('sheet-offen')
      if (history.state?.sheet) history.back()
    }
  }, [])

  return (
    <div className="abdunkeln" onClick={props.onAbbrechen}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-titel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-griff" aria-hidden="true" />
        <div className="sheet-leiste">
          {props.onSichern ? (
            <button className="text-knopf" onClick={props.onAbbrechen}>
              Abbrechen
            </button>
          ) : (
            <span className="platzhalter" />
          )}
          <h2 id="sheet-titel">{props.titel}</h2>
          {props.onSichern ? (
            <button className="text-knopf fett" disabled={props.sichernAktiv === false} onClick={props.onSichern}>
              {props.sichernText ?? 'Sichern'}
            </button>
          ) : (
            <button className="text-knopf fett" onClick={props.onAbbrechen}>
              Fertig
            </button>
          )}
        </div>
        <div className="sheet-inhalt">{props.children}</div>
      </div>
    </div>
  )
}
