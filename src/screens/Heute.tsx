import { useStartseite } from '../startseite'
import { HeuteDrehrad } from './HeuteDrehrad'
import { HeuteKlassisch } from './HeuteKlassisch'

/** Seite „Heute“ in der gewählten Gestaltung (Einstellungen › Startseite). */
export function Heute() {
  return useStartseite() === 'klassisch' ? <HeuteKlassisch /> : <HeuteDrehrad />
}
