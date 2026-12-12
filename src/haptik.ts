// Kurzes haptisches "Einrasten".
// - Android/Chrome: Vibration API.
// - iPhone: Safari kennt keine Vibration API. Bis iOS 26.4 löst der Klick auf das Label eines
//   versteckten <input type="checkbox" switch> ein Taptic-Feedback aus; ab iOS 26.5 hat Apple das
//   unterbunden. Echte Haptik gibt es dann nur in der nativen App (SwiftUI-Picker rastet von selbst).
let label: HTMLLabelElement | null = null

function iosSchalter(): HTMLLabelElement {
  if (label) return label
  const input = document.createElement('input')
  input.type = 'checkbox'
  input.setAttribute('switch', '')
  input.id = 'haptik-schalter'
  input.tabIndex = -1
  input.setAttribute('aria-hidden', 'true')
  label = document.createElement('label')
  label.htmlFor = input.id
  label.setAttribute('aria-hidden', 'true')
  label.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden;left:-10px;top:0'
  label.appendChild(input)
  document.body.appendChild(label)
  return label
}

export function einrasten() {
  if (typeof navigator.vibrate === 'function') {
    navigator.vibrate(8)
    return
  }
  if (/iPhone|iPad/.test(navigator.userAgent)) iosSchalter().click()
}

// Klickgeräusch als Ersatz für die Haptik (abschaltbar unter Einstellungen › Startseite).
const KLICK = 'zeiterfassung-klick'
let ctx: AudioContext | null = null
let zuletzt = 0

export const klickAn = () => localStorage.getItem(KLICK) !== 'aus'
export const setzeKlick = (an: boolean) => localStorage.setItem(KLICK, an ? 'an' : 'aus')

/** Muss bei einer Berührung aufgerufen werden: iOS gibt Ton erst nach einer Nutzeraktion frei. */
export function tonFreigeben() {
  if (!klickAn()) return
  try {
    // "ambient": der Lautlos-Schalter des iPhones schaltet den Klick stumm
    const s = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
    if (s) s.type = 'ambient'
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch { /* kein Ton verfügbar */ }
}

export function klick() {
  if (!klickAn() || !ctx || ctx.state !== 'running') return
  const t = ctx.currentTime
  if (t - zuletzt < 0.03) return
  zuletzt = t
  // sehr kurzer, gedämpfter Rauschimpuls wie beim iOS-Picker
  const laenge = Math.floor(ctx.sampleRate * 0.012)
  const puffer = ctx.createBuffer(1, laenge, ctx.sampleRate)
  const d = puffer.getChannelData(0)
  for (let i = 0; i < laenge; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / laenge, 4)
  const quelle = ctx.createBufferSource()
  quelle.buffer = puffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 3200
  filter.Q.value = 1.2
  const lautst = ctx.createGain()
  lautst.gain.value = 0.35
  quelle.connect(filter).connect(lautst).connect(ctx.destination)
  quelle.start(t)
}
