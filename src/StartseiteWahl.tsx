import { useState } from 'react'
import { klickAn, setzeKlick, tonFreigeben } from './haptik'
import { setzeStartseite, useStartseite, type Startseite } from './startseite'

const OPTIONEN: Array<[Startseite, string]> = [
  ['drehrad', 'Drehrad'],
  ['klassisch', 'Klassisch'],
]

/** Segmentierter Schalter für die Gestaltung der Seite „Heute“. */
export function StartseiteWahl() {
  const wert = useStartseite()
  const [klickt, setKlickt] = useState(klickAn)
  return (
    <div className="formular">
      <div className="umschalter" role="radiogroup" aria-label="Startseite">
        {OPTIONEN.map(([id, text]) => (
          <button key={id} role="radio" aria-checked={wert === id} className={wert === id ? 'aktiv' : ''} onClick={() => setzeStartseite(id)}>
            {text}
          </button>
        ))}
      </div>
      <p className="leise">„Klassisch“ ist die bisherige Seite „Heute“ mit Auswahllisten.</p>
      {wert === 'drehrad' && (
        <label className="schalter-zeile">
          <span>Klickgeräusch beim Drehen</span>
          <input
            type="checkbox"
            role="switch"
            className="schalter"
            checked={klickt}
            onChange={(e) => {
              setzeKlick(e.target.checked)
              setKlickt(e.target.checked)
              if (e.target.checked) tonFreigeben()
            }}
          />
        </label>
      )}
    </div>
  )
}
