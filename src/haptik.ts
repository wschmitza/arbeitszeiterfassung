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
