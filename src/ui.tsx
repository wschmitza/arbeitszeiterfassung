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

  // Herunterziehen zum Schließen, wie bei iOS-Sheets: am Anfasser/Kopf oder im Inhalt, wenn er oben steht
  const sheetRef = useRef<HTMLDivElement>(null)
  const hgRef = useRef<HTMLDivElement>(null)
  const inhaltRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const sheet = sheetRef.current
    const inhalt = inhaltRef.current
    if (!sheet || !inhalt) return
    let start: { y: number; t: number } | null = null
    let dy = 0
    const setze = (y: number, animiert: boolean) => {
      sheet.style.transition = animiert ? 'transform 0.22s cubic-bezier(0.2, 0.9, 0.3, 1)' : 'none'
      sheet.style.transform = y ? `translateY(${y}px)` : ''
      if (hgRef.current) hgRef.current.style.backgroundColor = `rgb(0 0 0 / ${0.35 * Math.max(0, 1 - y / sheet.offsetHeight)})`
    }
    const beginn = (y: number) => {
      start = { y, t: performance.now() }
      dy = 0
    }
    const bewegen = (y: number) => {
      if (!start) return false
      dy = Math.max(0, y - start.y)
      setze(dy, false)
      return dy > 0
    }
    const ende = () => {
      if (!start) return
      const tempo = dy / Math.max(1, performance.now() - start.t)
      start = null
      if (dy > sheet.offsetHeight * 0.25 || (dy > 30 && tempo > 0.6)) {
        setze(sheet.offsetHeight, true)
        window.setTimeout(() => abbrechen.current(), 200)
      } else setze(0, true)
    }
    // Kopf: Finger über Touch-Ereignisse (zuverlässig in iOS-Safari), Maus über Zeigerereignisse
    const kopf = sheet.querySelector<HTMLElement>('.sheet-kopf')
    const kStart = (e: TouchEvent) => {
      if ((e.target as HTMLElement).closest('button')) return
      beginn(e.touches[0].clientY)
    }
    const kMove = (e: TouchEvent) => {
      if (!start) return
      e.preventDefault()
      bewegen(e.touches[0].clientY)
    }
    const pDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || (e.target as HTMLElement).closest('button')) return
      kopf?.setPointerCapture(e.pointerId)
      beginn(e.clientY)
    }
    const pMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') bewegen(e.clientY)
    }
    const pUp = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') ende()
    }
    kopf?.addEventListener('touchstart', kStart, { passive: true })
    kopf?.addEventListener('touchmove', kMove, { passive: false })
    kopf?.addEventListener('touchend', ende)
    kopf?.addEventListener('touchcancel', ende)
    kopf?.addEventListener('pointerdown', pDown)
    kopf?.addEventListener('pointermove', pMove)
    kopf?.addEventListener('pointerup', pUp)
    // Inhalt: nur wenn er ganz oben steht und nach unten gezogen wird
    let ziehtInhalt = false
    const tStart = (e: TouchEvent) => {
      ziehtInhalt = inhalt.scrollTop <= 0
      if (ziehtInhalt) beginn(e.touches[0].clientY)
    }
    const tMove = (e: TouchEvent) => {
      if (!ziehtInhalt || !start) return
      if (e.touches[0].clientY - start.y <= 0 && dy === 0) {
        ziehtInhalt = false
        start = null
        return
      }
      if (bewegen(e.touches[0].clientY)) e.preventDefault()
    }
    const tEnde = () => {
      if (ziehtInhalt) ende()
      ziehtInhalt = false
    }
    const hg = hgRef.current
    const hgMove = (e: TouchEvent) => {
      if (e.target === hg) e.preventDefault()
    }
    hg?.addEventListener('touchmove', hgMove, { passive: false })
    inhalt.addEventListener('touchstart', tStart, { passive: true })
    inhalt.addEventListener('touchmove', tMove, { passive: false })
    inhalt.addEventListener('touchend', tEnde)
    inhalt.addEventListener('touchcancel', tEnde)
    return () => {
      kopf?.removeEventListener('touchstart', kStart)
      kopf?.removeEventListener('touchmove', kMove)
      kopf?.removeEventListener('touchend', ende)
      kopf?.removeEventListener('touchcancel', ende)
      kopf?.removeEventListener('pointerdown', pDown)
      kopf?.removeEventListener('pointermove', pMove)
      kopf?.removeEventListener('pointerup', pUp)
      hg?.removeEventListener('touchmove', hgMove)
      inhalt.removeEventListener('touchstart', tStart)
      inhalt.removeEventListener('touchmove', tMove)
      inhalt.removeEventListener('touchend', tEnde)
      inhalt.removeEventListener('touchcancel', tEnde)
    }
  }, [])

  return (
    <div className="abdunkeln" ref={hgRef} onClick={props.onAbbrechen}>
      <div className="sheet" ref={sheetRef} role="dialog" aria-modal="true" aria-labelledby="sheet-titel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-kopf">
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
        </div>
        <div className="sheet-inhalt" ref={inhaltRef}>{props.children}</div>
      </div>
    </div>
  )
}
