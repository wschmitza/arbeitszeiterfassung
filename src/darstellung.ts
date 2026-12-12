// Darstellung Hell/Dunkel. Standard ist "Automatisch" (folgt dem System), wie Apple es empfiehlt
// (dark-mode.md › Best practices); Hell und Dunkel sind auf Wunsch zusätzlich wählbar.

export type Darstellung = 'auto' | 'hell' | 'dunkel'

const SCHLUESSEL = 'zeiterfassung-darstellung'

export function ladeDarstellung(): Darstellung {
  const w = localStorage.getItem(SCHLUESSEL)
  return w === 'hell' || w === 'dunkel' ? w : 'auto'
}

export function setzeDarstellung(d: Darstellung) {
  localStorage.setItem(SCHLUESSEL, d)
  anwenden(d)
}

export function anwenden(d: Darstellung) {
  if (d === 'auto') delete document.documentElement.dataset.darstellung
  else document.documentElement.dataset.darstellung = d
  const dunkel = d === 'dunkel' || (d === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dunkel ? '#1b1e22' : '#ffffff')
}
