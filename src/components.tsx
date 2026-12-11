import type { ReactNode } from 'react'
import { useStore } from './store'

/** Auswahl Projekt (gruppiert nach Kunde), Unterprojekt und Tätigkeit. */
export function ZuordnungFelder(props: {
  projektId: string
  unterprojektId?: string
  taetigkeitId: string
  onChange: (w: { projektId: string; unterprojektId?: string; taetigkeitId: string }) => void
}) {
  const { daten } = useStore()
  const ups = daten.unterprojekte.filter((u) => u.projektId === props.projektId)
  const set = (teil: Partial<{ projektId: string; unterprojektId?: string; taetigkeitId: string }>) =>
    props.onChange({
      projektId: props.projektId,
      unterprojektId: props.unterprojektId,
      taetigkeitId: props.taetigkeitId,
      ...teil,
    })

  return (
    <>
      <label>
        Projekt
        <select
          value={props.projektId}
          onChange={(e) => set({ projektId: e.target.value, unterprojektId: undefined })}
        >
          <option value="">– bitte wählen –</option>
          {daten.kunden.map((k) => (
            <optgroup key={k.id} label={k.name}>
              {daten.projekte
                .filter((p) => p.kundeId === k.id && p.aktiv)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nummer} · {p.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      {ups.length > 0 && (
        <label>
          Unterprojekt
          <select
            value={props.unterprojektId ?? ''}
            onChange={(e) => set({ unterprojektId: e.target.value || undefined })}
          >
            <option value="">– keins –</option>
            {ups.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Tätigkeit
        <select value={props.taetigkeitId} onChange={(e) => set({ taetigkeitId: e.target.value })}>
          <option value="">– bitte wählen –</option>
          {daten.taetigkeiten.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
              {t.abrechenbar ? '' : ' (nicht abrechenbar)'}
            </option>
          ))}
        </select>
      </label>
    </>
  )
}

/** Lesbare Bezeichnung "Kunde › Projekt › Unterprojekt" */
export function useZuordnungText() {
  const { daten } = useStore()
  return (projektId: string, unterprojektId?: string) => {
    const p = daten.projekte.find((x) => x.id === projektId)
    const k = daten.kunden.find((x) => x.id === p?.kundeId)
    const u = daten.unterprojekte.find((x) => x.id === unterprojektId)
    return [k?.name, p?.name, u?.name].filter(Boolean).join(' › ')
  }
}

export function Karte({ titel, children, aktion }: { titel?: string; children: ReactNode; aktion?: ReactNode }) {
  return (
    <section className="karte">
      {(titel || aktion) && (
        <div className="karte-kopf">
          {titel && <h2>{titel}</h2>}
          {aktion}
        </div>
      )}
      {children}
    </section>
  )
}
