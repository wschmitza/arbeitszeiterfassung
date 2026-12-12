import { useEffect, useLayoutEffect, useRef, type KeyboardEvent } from 'react'
import { einrasten, klick, tonFreigeben } from './haptik'

export const ZEILE = 44 // Höhe einer Zeile, zugleich Mindest-Tippfläche nach HIG
const SICHTBAR = 5

export type DrehradEintrag = { id: string; text: string; eingerueckt?: boolean }

/**
 * Drehrad nach dem Vorbild des iOS-Pickers: senkrecht wischen, die Zeile in der Mitte ist gewählt.
 * Antippen einer Zeile oder die Pfeiltasten drehen ebenfalls.
 */
export function Drehrad(props: { label: string; eintraege: DrehradEintrag[]; wert: string; onChange: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const timeout = useRef<number | undefined>(undefined)
  const index = Math.max(0, props.eintraege.findIndex((e) => e.id === props.wert))
  const letzte = useRef(index)
  const bild = useRef(0)

  // Walzen-Effekt: jede Zeile wird je nach Abstand zur Mitte nach hinten gekippt und abgedunkelt
  const walze = () => {
    const el = ref.current
    if (!el) return
    const mitte = el.scrollTop / ZEILE
    Array.from(el.children).forEach((kind, i) => {
      const d = Math.max(-2.6, Math.min(2.6, i - mitte))
      const k = kind.firstElementChild as HTMLElement // nur der Inhalt kippt, die Einrast-Box bleibt gerade
      k.style.transform = `perspective(300px) rotateX(${-d * 22}deg)`
      k.style.opacity = String(Math.max(0.2, 1 - Math.abs(d) * 0.32))
    })
    // Einrasten spüren, sobald eine neue Zeile die Mitte erreicht
    const naechste = Math.round(mitte)
    if (naechste !== letzte.current) {
      letzte.current = naechste
      einrasten()
      klick()
    }
  }
  useLayoutEffect(() => {
    const el = ref.current
    if (el) el.scrollTop = index * ZEILE
    letzte.current = index
    walze()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.eintraege.length])

  // Von außen geänderten Wert (z. B. Tipp auf „Zuletzt“) ins Bild drehen
  useEffect(() => {
    const el = ref.current
    if (el && Math.round(el.scrollTop / ZEILE) !== index) el.scrollTo({ top: index * ZEILE, behavior: 'smooth' })
  }, [index])

  const gescrollt = () => {
    cancelAnimationFrame(bild.current)
    bild.current = requestAnimationFrame(walze)
    window.clearTimeout(timeout.current)
    timeout.current = window.setTimeout(() => {
      const el = ref.current
      if (!el) return
      const i = Math.min(props.eintraege.length - 1, Math.max(0, Math.round(el.scrollTop / ZEILE)))
      const e = props.eintraege[i]
      if (e && e.id !== props.wert) props.onChange(e.id)
    }, 90)
  }

  const gehe = (i: number) => {
    const e = props.eintraege[Math.min(props.eintraege.length - 1, Math.max(0, i))]
    if (!e) return
    props.onChange(e.id)
    ref.current?.scrollTo({ top: props.eintraege.indexOf(e) * ZEILE, behavior: 'smooth' })
  }

  const taste = (ev: KeyboardEvent) => {
    if (ev.key === 'ArrowDown') { ev.preventDefault(); gehe(index + 1) }
    if (ev.key === 'ArrowUp') { ev.preventDefault(); gehe(index - 1) }
  }

  return (
    <div className="drehrad" style={{ height: ZEILE * SICHTBAR }}>
      <div className="drehrad-band" aria-hidden="true" style={{ top: ZEILE * 2, height: ZEILE }} />
      <div
        ref={ref}
        className="drehrad-rolle"
        role="listbox"
        aria-label={props.label}
        aria-activedescendant={`dr-${props.label}-${index}`}
        tabIndex={0}
        onScroll={gescrollt}
        onPointerDown={tonFreigeben}
        onTouchStart={tonFreigeben}
        onWheel={tonFreigeben}
        onKeyDown={taste}
        style={{ paddingBlock: ZEILE * 2 }}
      >
        {props.eintraege.map((e, i) => (
          <div
            key={e.id}
            id={`dr-${props.label}-${i}`}
            role="option"
            aria-selected={i === index}
            className={`drehrad-zeile${i === index ? ' gewaehlt' : ''}${e.eingerueckt ? ' eingerueckt' : ''}`}
            style={{ height: ZEILE }}
            onClick={() => gehe(i)}
          >
            <span className="drehrad-text">{e.text}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
