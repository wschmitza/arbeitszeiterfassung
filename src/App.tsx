import { useState } from 'react'
import { StoreProvider, useIch, useStore } from './store'
import { Heute } from './screens/Heute'
import { Zeiten } from './screens/Zeiten'
import { Stammdaten } from './screens/Stammdaten'
import { Auswertung } from './screens/Auswertung'
import { Abrechnung } from './screens/Abrechnung'

type Seite = 'heute' | 'zeiten' | 'auswertung' | 'abrechnung' | 'stammdaten'

const SEITEN: Array<{ id: Seite; text: string; symbol: string; nurAbrechner?: boolean }> = [
  { id: 'heute', text: 'Heute', symbol: '⏱' },
  { id: 'zeiten', text: 'Zeiten', symbol: '☰' },
  { id: 'auswertung', text: 'Auswertung', symbol: '▤', nurAbrechner: true },
  { id: 'abrechnung', text: 'Abrechnung', symbol: '€', nurAbrechner: true },
  { id: 'stammdaten', text: 'Stammdaten', symbol: '⚙', nurAbrechner: true },
]

function Rahmen() {
  const { daten, sitzung, setSitzung } = useStore()
  const ich = useIch()
  const [seite, setSeite] = useState<Seite>('heute')
  const erlaubt = SEITEN.filter((s) => !s.nurAbrechner || ich.rolle === 'abrechner')
  const aktiv = erlaubt.some((s) => s.id === seite) ? seite : 'heute'

  return (
    <div className="app">
      <header className="kopf">
        <h1>Zeiterfassung</h1>
        <label className="nutzer" title="Simulierter Login: Person wechseln">
          <select value={sitzung.mitarbeiterId} onChange={(e) => setSitzung({ mitarbeiterId: e.target.value })}>
            {daten.mitarbeiter.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.rolle === 'abrechner' ? 'Abrechner' : 'Mitarbeiter'})
              </option>
            ))}
          </select>
        </label>
      </header>

      <nav className="navigation">
        {erlaubt.map((s) => (
          <button key={s.id} className={aktiv === s.id ? 'aktiv' : ''} onClick={() => setSeite(s.id)}>
            <span className="symbol">{s.symbol}</span>
            <span>{s.text}</span>
          </button>
        ))}
      </nav>

      <main className="inhalt">
        {aktiv === 'heute' && <Heute />}
        {aktiv === 'zeiten' && <Zeiten />}
        {aktiv === 'auswertung' && <Auswertung />}
        {aktiv === 'abrechnung' && <Abrechnung />}
        {aktiv === 'stammdaten' && <Stammdaten />}
      </main>
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Rahmen />
    </StoreProvider>
  )
}
