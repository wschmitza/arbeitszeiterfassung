import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { AppDaten, Rechnung, Zeiteintrag } from './types'
import { bewerte, positionen } from './abrechnung'
import { datumDE, dauer, euro } from './format'

const GRUEN: [number, number, number] = [31, 111, 92]
const zahl = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function speichernAls(blob: Blob, dateiname: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = dateiname
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

/** Briefkopf mit Absender, Empfänger und Titel. Gibt die y-Position danach zurück. */
function kopf(doc: jsPDF, daten: AppDaten, kundeId: string, titel: string, zeilen: string[]): number {
  const f = daten.einstellungen.firma
  const k = daten.kunden.find((x) => x.id === kundeId)
  doc.setFont('helvetica', 'bold').setFontSize(16).setTextColor(...GRUEN).text(f.name, 20, 22)
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(100).text(f.anschrift, 20, 28)

  doc.setFontSize(7).text(`${f.name} · ${f.anschrift}`, 20, 48)
  doc.setFontSize(11).setTextColor(0)
  doc.text(k?.name ?? '', 20, 55)
  doc.text((k?.anschrift ?? '').split(', '), 20, 61)

  doc.setFontSize(10)
  zeilen.forEach((z, i) => doc.text(z, 190, 55 + i * 6, { align: 'right' }))

  doc.setFont('helvetica', 'bold').setFontSize(14).text(titel, 20, 92)
  doc.setFont('helvetica', 'normal')
  return 100
}

function fusszeile(doc: jsPDF, daten: AppDaten) {
  const f = daten.einstellungen.firma
  const seiten = doc.getNumberOfPages()
  for (let i = 1; i <= seiten; i++) {
    doc.setPage(i)
    doc.setFontSize(8).setTextColor(120)
    doc.text(`${f.name} · USt-IdNr. ${f.ustId} · IBAN ${f.iban}`, 20, 287)
    doc.text(`Seite ${i} von ${seiten}`, 190, 287, { align: 'right' })
    doc.text('Demo – fiktive Daten', 105, 292, { align: 'center' })
  }
}

/** Leistungsnachweis: alle Einträge eines Kunden im Zeitraum, einzeln aufgeführt. */
export function leistungsnachweisPdf(daten: AppDaten, kundeId: string, von: string, bis: string, eintraege: Zeiteintrag[]) {
  const doc = new jsPDF()
  const y = kopf(doc, daten, kundeId, 'Leistungsnachweis', [
    `Zeitraum: ${datumDE(von)} – ${datumDE(bis)}`,
    `Erstellt am: ${datumDE(new Date().toISOString().slice(0, 10))}`,
  ])
  const sortiert = [...eintraege].sort((a, b) => a.datum.localeCompare(b.datum) || (a.beginn ?? '').localeCompare(b.beginn ?? ''))
  const name = (id: string) => daten.mitarbeiter.find((m) => m.id === id)?.name ?? ''
  const projekt = (e: Zeiteintrag) => {
    const p = daten.projekte.find((x) => x.id === e.projektId)
    const u = daten.unterprojekte.find((x) => x.id === e.unterprojektId)
    return `${p?.name ?? ''}${u ? ` › ${u.name}` : ''}`
  }
  const taetigkeit = (id: string) => daten.taetigkeiten.find((t) => t.id === id)?.name ?? ''
  let summeMin = 0
  let summeBetrag = 0
  const body = sortiert.map((e) => {
    const b = bewerte(daten, e)
    summeMin += b.minuten
    summeBetrag += b.betrag
    return [
      datumDE(e.datum),
      name(e.mitarbeiterId),
      projekt(e),
      `${taetigkeit(e.taetigkeitId)}${e.beschreibung ? `\n${e.beschreibung}` : ''}`,
      dauer(b.minuten),
      zahl(b.betrag),
    ]
  })
  autoTable(doc, {
    startY: y,
    head: [['Datum', 'Mitarbeiter', 'Projekt', 'Tätigkeit', 'Zeit', 'Betrag €']],
    body,
    foot: [['', '', '', 'Summe', dauer(summeMin), zahl(summeBetrag)]],
    styles: { fontSize: 8.5, cellPadding: 1.8 },
    headStyles: { fillColor: GRUEN },
    footStyles: { fillColor: [235, 242, 240], textColor: 0, fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 20 }, 4: { halign: 'right', cellWidth: 16 }, 5: { halign: 'right', cellWidth: 20 } },
    margin: { left: 20, right: 20, bottom: 25 },
  })
  doc.setFontSize(8).setTextColor(100)
  const endY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
  doc.text('Zeiten nach Taktung gerundet. Beträge netto.', 20, endY)
  fusszeile(doc, daten)
  const kunde = daten.kunden.find((k) => k.id === kundeId)?.name ?? 'Kunde'
  doc.save(`Leistungsnachweis ${kunde} ${von} bis ${bis}.pdf`)
}

/** Rechnung mit den Pflichtangaben nach § 14 Abs. 4 UStG (vereinfachte Demo). */
export function rechnungPdf(daten: AppDaten, r: Rechnung) {
  const doc = new jsPDF()
  const k = daten.kunden.find((x) => x.id === r.kundeId)
  const zeilen = [`Rechnungsnummer: ${r.nummer}`, `Rechnungsdatum: ${datumDE(r.datum)}`, `Leistungszeitraum: ${datumDE(r.von)} – ${datumDE(r.bis)}`]
  if (k?.ustId) zeilen.push(`Ihre USt-IdNr.: ${k.ustId}`)
  const y = kopf(doc, daten, r.kundeId, `Rechnung ${r.nummer}`, zeilen)

  doc.setFontSize(10).text('Für die im Leistungszeitraum erbrachten Leistungen berechnen wir:', 20, y)
  const eintraege = daten.eintraege.filter((e) => r.eintragIds.includes(e.id))
  const pos = positionen(daten, eintraege)
  autoTable(doc, {
    startY: y + 5,
    head: [['Pos.', 'Leistung', 'Stunden', 'Satz €/h', 'Betrag €']],
    body: pos.map((p, i) => [String(i + 1), p.text, zahl(p.stunden), zahl(p.satz), zahl(p.betrag)]),
    foot: [
      ['', 'Summe netto', '', '', zahl(r.netto)],
      ['', `zzgl. ${r.ustSatz} % USt`, '', '', zahl(r.ust)],
      ['', 'Rechnungsbetrag', '', '', zahl(r.brutto)],
    ],
    styles: { fontSize: 9, cellPadding: 2 },
    headStyles: { fillColor: GRUEN },
    footStyles: { fillColor: [235, 242, 240], textColor: 0, fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 12 }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } },
    margin: { left: 20, right: 20, bottom: 25 },
  })
  const endY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10
  doc.setFontSize(10).setTextColor(0)
  doc.text(
    doc.splitTextToSize(
      `Bitte überweisen Sie den Betrag von ${euro(r.brutto)} innerhalb von 14 Tagen unter Angabe der Rechnungsnummer auf das unten genannte Konto. Der Leistungsnachweis liegt als Anlage bei.`,
      170,
    ),
    20,
    endY,
  )
  fusszeile(doc, daten)
  doc.save(`Rechnung ${r.nummer}.pdf`)
}

/* ---------- CSV ---------- */

function csv(zeilen: Array<Array<string | number>>): Blob {
  const feld = (v: string | number) => {
    const s = typeof v === 'number' ? zahl(v) : v
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  // BOM, damit Excel die Umlaute richtig liest; Semikolon als deutsches Trennzeichen
  return new Blob(['﻿' + zeilen.map((z) => z.map(feld).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
}

/** Alle Zeiteinträge mit Bewertung. */
export function zeitenCsv(daten: AppDaten, eintraege: Zeiteintrag[], dateiname: string) {
  const kopfzeile = ['Datum', 'Beginn', 'Ende', 'Mitarbeiter', 'Kunde', 'Projektnummer', 'Projekt', 'Unterprojekt', 'Tätigkeit', 'Beschreibung', 'Minuten', 'Minuten getaktet', 'Satz €/h', 'Betrag €', 'Status']
  const rows = [...eintraege]
    .sort((a, b) => a.datum.localeCompare(b.datum))
    .map((e) => {
      const p = daten.projekte.find((x) => x.id === e.projektId)
      const b = bewerte(daten, e)
      return [
        datumDE(e.datum),
        e.beginn ?? '',
        e.ende ?? '',
        daten.mitarbeiter.find((m) => m.id === e.mitarbeiterId)?.name ?? '',
        daten.kunden.find((k) => k.id === p?.kundeId)?.name ?? '',
        p?.nummer ?? '',
        p?.name ?? '',
        daten.unterprojekte.find((u) => u.id === e.unterprojektId)?.name ?? '',
        daten.taetigkeiten.find((t) => t.id === e.taetigkeitId)?.name ?? '',
        e.beschreibung,
        String(e.minuten),
        String(b.minuten),
        b.satz,
        b.betrag,
        e.status,
      ]
    })
  speichernAls(csv([kopfzeile, ...rows]), dateiname)
}

/**
 * Rechnungsausgangsbuch als CSV, vorbereitet für die Buchhaltung.
 * Vereinfachte Spaltenfolge in Anlehnung an den DATEV-Buchungsstapel (SKR03: 8400 Erlöse 19 % USt).
 * Kein offizielles DATEV-Format; Debitorennummern sind Platzhalter (10000 + laufende Kundennummer).
 */
export function rechnungsausgangCsv(daten: AppDaten, rechnungen: Rechnung[]) {
  const kopfzeile = ['Umsatz (brutto)', 'Soll/Haben', 'Konto (Debitor)', 'Gegenkonto (Erlöse)', 'BU-Schlüssel', 'Belegdatum', 'Belegfeld 1', 'Buchungstext', 'Netto', 'USt']
  const rows = rechnungen.flatMap((r) => {
    const idx = daten.kunden.findIndex((k) => k.id === r.kundeId)
    const kunde = daten.kunden[idx]?.name ?? ''
    const konto = String(10000 + idx + 1)
    const zeile = [r.brutto, 'S', konto, '8400', '', datumDE(r.datum), r.nummer, `${kunde} ${r.nummer}`.slice(0, 60), r.netto, r.ust]
    // Storno als Gegenbuchung, die Originalrechnung bleibt erhalten
    const storno = [r.brutto, 'H', konto, '8400', '', datumDE(r.datum), r.nummer, `Storno ${r.nummer}`, -r.netto, -r.ust]
    return r.storniert ? [zeile, storno] : [zeile]
  })
  speichernAls(csv([kopfzeile, ...rows]), `Rechnungsausgang ${new Date().toISOString().slice(0, 10)}.csv`)
}

