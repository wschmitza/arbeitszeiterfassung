import { dauer } from './format'
import type { KontingentStand } from './kontingent'

/** Fortschrittsbalken „noch X von Y“; gelb ab 80 %, rot bei Überschreitung. */
export function KontingentBalken({ stand, kompakt }: { stand: KontingentStand; kompakt?: boolean }) {
  const stufe = stand.anteil > 1 ? 'ueber' : stand.anteil >= 0.8 ? 'knapp' : 'ok'
  const text =
    stand.restMin >= 0
      ? `noch ${dauer(stand.restMin)} von ${dauer(stand.kontingentMin)}`
      : `${dauer(-stand.restMin)} über ${dauer(stand.kontingentMin)}`
  return (
    <span className={`kontingent ${stufe}${kompakt ? ' kompakt' : ''}`}>
      <span className="kontingent-balken" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(stand.anteil * 100)} aria-label="Stundenkontingent">
        <span style={{ width: `${Math.min(100, stand.anteil * 100)}%` }} />
      </span>
      <span className="kontingent-text">{text}</span>
    </span>
  )
}
