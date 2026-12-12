import { useState, type ComponentType } from 'react'
import { StoreProvider, useIch, useStore } from './store'
import { Sheet, UiProvider } from './ui'
import { Heute } from './screens/Heute'
import { Zeiten } from './screens/Zeiten'
import { Stammdaten } from './screens/Stammdaten'
import { Auswertung } from './screens/Auswertung'
import { Abrechnung } from './screens/Abrechnung'
import { DarstellungWahl } from './DarstellungWahl'
import { StartseiteWahl } from './StartseiteWahl'
import { IconAbrechnung, IconAuswertung, IconHeute, IconStammdaten, IconZeiten } from './icons'

type Seite = 'heute' | 'zeiten' | 'auswertung' | 'abrechnung' | 'stammdaten'

const SEITEN: Array<{ id: Seite; text: string; Icon: ComponentType<{ gefuellt?: boolean }>; nurAbrechner?: boolean }> = [
  { id: 'heute', text: 'Heute', Icon: IconHeute },
  { id: 'zeiten', text: 'Zeiten', Icon: IconZeiten },
  { id: 'auswertung', text: 'Auswertung', Icon: IconAuswertung, nurAbrechner: true },
  { id: 'abrechnung', text: 'Abrechnung', Icon: IconAbrechnung, nurAbrechner: true },
  { id: 'stammdaten', text: 'Stammdaten', Icon: IconStammdaten, nurAbrechner: true },
]

export const initialen = (name: string) =>
  name
    .split(' ')
    .map((t) => t[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

function Rahmen() {
  const { daten, setSitzung } = useStore()
  const ich = useIch()
  const [seite, setSeite] = useState<Seite>('heute')
  const [profilOffen, setProfilOffen] = useState(false)
  const erlaubt = SEITEN.filter((s) => !s.nurAbrechner || ich.rolle === 'abrechner')
  const aktiv = erlaubt.find((s) => s.id === seite) ?? erlaubt[0]

  return (
    <div className="app">
      <header className="kopf">
        <span className="app-name"><span className="mosaik" aria-hidden="true"><i /><i /><i /><i /></span>Zeiterfassung</span>
        <button className="profil" onClick={() => setProfilOffen(true)} aria-label={`Angemeldet als ${ich.name}. Person wechseln`}>
          {initialen(ich.name)}
        </button>
      </header>

      <nav className="navigation" aria-label="Bereiche">
        {erlaubt.map((s) => (
          <button
            key={s.id}
            className={aktiv.id === s.id ? 'aktiv' : ''}
            aria-current={aktiv.id === s.id ? 'page' : undefined}
            onClick={() => setSeite(s.id)}
          >
            <s.Icon gefuellt={aktiv.id === s.id} />
            <span>{s.text}</span>
          </button>
        ))}
      </nav>

      <main className="inhalt">
        <h1 className="grosser-titel">{aktiv.text}</h1>
        {aktiv.id === 'heute' && <Heute />}
        {aktiv.id === 'zeiten' && <Zeiten />}
        {aktiv.id === 'auswertung' && <Auswertung />}
        {aktiv.id === 'abrechnung' && <Abrechnung />}
        {aktiv.id === 'stammdaten' && <Stammdaten />}
      </main>

      {profilOffen && (
        <Sheet titel="Profil" onAbbrechen={() => setProfilOffen(false)}>
          <p className="leise">Die Demo hat keine Anmeldung. Wählen Sie, aus wessen Sicht Sie die App sehen.</p>
          <ul className="liste gruppe">
            {daten.mitarbeiter.map((m) => (
              <li key={m.id}>
                <button
                  className="zeilen-knopf"
                  onClick={() => {
                    setSitzung({ mitarbeiterId: m.id })
                    setProfilOffen(false)
                  }}
                >
                  <span className="profil klein-profil" aria-hidden="true">
                    {initialen(m.name)}
                  </span>
                  <span className="zeile-text">
                    <strong>{m.name}</strong>
                    <span className="leise">{m.rolle === 'abrechner' ? 'Abrechner' : 'Mitarbeiter'}</span>
                  </span>
                  {m.id === ich.id && (
                    <span className="haken" aria-label="ausgewählt">
                      ✓
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
          <h2 className="abschnitt">Darstellung</h2>
          <DarstellungWahl />
          <h2 className="abschnitt">Startseite</h2>
          <StartseiteWahl />
          <p className="leise zentriert version">Version vom {__STAND__}</p>
        </Sheet>
      )}
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <UiProvider>
        <Rahmen />
      </UiProvider>
    </StoreProvider>
  )
}
