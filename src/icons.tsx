// Einheitliche Linien-Icons im Stil der SF Symbols; im aktiven Tab gefüllt (tab-bars.md › Best practices).

type P = { gefuellt?: boolean; groesse?: number }

function Rahmen({ groesse = 24, children }: { groesse?: number; children: React.ReactNode }) {
  return (
    <svg width={groesse} height={groesse} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

const fuell = (g?: boolean) => (g ? { fill: 'currentColor', fillOpacity: 0.22 } : {})

export const IconHeute = ({ gefuellt, groesse }: P) => (
  <Rahmen groesse={groesse}>
    <circle cx="12" cy="13" r="8" {...fuell(gefuellt)} />
    <path d="M12 9v4l2.5 2.5M10 2h4M12 2v3" />
  </Rahmen>
)

export const IconZeiten = ({ gefuellt, groesse }: P) => (
  <Rahmen groesse={groesse}>
    <rect x="3.5" y="4" width="17" height="16" rx="3" {...fuell(gefuellt)} />
    <path d="M7.5 9h9M7.5 13h9M7.5 17h5" />
  </Rahmen>
)

export const IconAuswertung = ({ gefuellt, groesse }: P) => (
  <Rahmen groesse={groesse}>
    <rect x="4" y="12" width="4" height="8" rx="1" {...fuell(gefuellt)} />
    <rect x="10" y="7" width="4" height="13" rx="1" {...fuell(gefuellt)} />
    <rect x="16" y="3.5" width="4" height="16.5" rx="1" {...fuell(gefuellt)} />
  </Rahmen>
)

export const IconAbrechnung = ({ gefuellt, groesse }: P) => (
  <Rahmen groesse={groesse}>
    <path d="M6 3h9l4 4v14H6z" {...fuell(gefuellt)} />
    <path d="M15 3v4h4M14.5 11.5a3 3 0 1 0 0 4M9.5 13h4M9.5 14.5h4" />
  </Rahmen>
)

export const IconStammdaten = ({ gefuellt, groesse }: P) => (
  <Rahmen groesse={groesse}>
    <circle cx="12" cy="12" r="3" />
    <path
      d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"
      {...fuell(gefuellt)}
    />
  </Rahmen>
)

export const IconChevron = () => (
  <svg className="chevron" width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M1.5 1.5 6.5 7l-5 5.5" />
  </svg>
)

export const IconPlay = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
    <path d="M3 1.8v10.4a.6.6 0 0 0 .9.5l8.6-5.2a.6.6 0 0 0 0-1L3.9 1.3a.6.6 0 0 0-.9.5z" fill="currentColor" />
  </svg>
)

export const IconPlayGross = () => (
  <svg width="56" height="56" viewBox="0 0 14 14" aria-hidden="true">
    <path d="M3.5 1.8v10.4a.6.6 0 0 0 .9.5l8.1-5.2a.6.6 0 0 0 0-1L4.4 1.3a.6.6 0 0 0-.9.5z" fill="currentColor" />
  </svg>
)

export const IconPauseGross = () => (
  <svg width="48" height="48" viewBox="0 0 14 14" aria-hidden="true">
    <rect x="2.5" y="1.5" width="3.2" height="11" rx="0.8" fill="currentColor" />
    <rect x="8.3" y="1.5" width="3.2" height="11" rx="0.8" fill="currentColor" />
  </svg>
)

export const IconStopp = () => (
  <svg width="16" height="16" viewBox="0 0 14 14" aria-hidden="true">
    <rect x="2" y="2" width="10" height="10" rx="1.5" fill="currentColor" />
  </svg>
)
