import { useState } from 'react'
import { ladeDarstellung, setzeDarstellung, type Darstellung } from './darstellung'

const OPTIONEN: Array<[Darstellung, string]> = [
  ['auto', 'Automatisch'],
  ['hell', 'Hell'],
  ['dunkel', 'Dunkel'],
]

/** Segmentierter Schalter für die Darstellung. */
export function DarstellungWahl() {
  const [wert, setWert] = useState<Darstellung>(ladeDarstellung)
  return (
    <div className="formular">
      <div className="umschalter" role="radiogroup" aria-label="Darstellung">
        {OPTIONEN.map(([id, text]) => (
          <button
            key={id}
            role="radio"
            aria-checked={wert === id}
            className={wert === id ? 'aktiv' : ''}
            onClick={() => {
              setzeDarstellung(id)
              setWert(id)
            }}
          >
            {text}
          </button>
        ))}
      </div>
      <p className="leise">„Automatisch“ folgt der Einstellung von iPhone oder Mac.</p>
    </div>
  )
}
