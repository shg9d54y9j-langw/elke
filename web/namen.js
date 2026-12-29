// Ersetzt Namen und Nummern durch Platzhalter, bevor ein Text an die KI geht, und setzt sie danach wieder ein.

const NUMMERN = [
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g,                    // E-Mail
  /(?<!\d)\d{4}[ /-]?\d{2}\.?\d{2}\.?\d{2}(?!\d)/g,  // SV-Nummer mit Geburtsdatum
  /(?<![\d.])(?:\+|00?)\d{1,3}(?:[ /-]?\d{2,}){2,}/g, // Telefon
]
const TITEL = new Set(['frau', 'herr', 'mag', 'dr', 'dipl', 'ing', 'msc', 'bsc', 'von', 'van', 'der', 'den', 'und', 'geb', 'geboren'])

const ANREDE = /(?<!\p{L})((?:Frau|Herrn?|Familie|Dr\.|Mag\.|DI|Ing\.)(?:\s+(?:Dr\.|Mag\.|DI|Ing\.))*\s+)(\p{Lu}[\p{L}'’-]+)/gu

const sicher = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Zerlegt "Mag. Anna Muster-Huber" in alle Bestandteile, die ersetzt werden sollen. */
export function namensteile(namen) {
  const teile = new Set()
  for (const n of namen) {
    const ganz = (n ?? '').trim()
    if (!ganz) continue
    for (const wort of ganz.split(/[\s,;/()]+/)) {
      for (const teil of [wort, ...wort.split('-')]) {
        const t = teil.replace(/[.\d:]+/g, '')
        if (t.length >= 2 && /^\p{L}[\p{L}'’-]*$/u.test(t) && !TITEL.has(t.toLowerCase())) teile.add(t)
      }
    }
  }
  return [...teile].sort((a, b) => b.length - a.length)
}

export function verbergen(text, namen) {
  const zurueck = new Map(), schon = new Map()
  let person = 0, nummer = 0
  const platz = (original, art) => {
    if (!schon.has(original)) {
      const p = art === 'P' ? `[PERSON_${++person}]` : `[NUMMER_${++nummer}]`
      schon.set(original, p)
      zurueck.set(p, original)
    }
    return schon.get(original)
  }
  // Auch nicht eingetragene Namen, wenn eine Anrede davorsteht
  text = text.replace(ANREDE, (m, anrede, name) => anrede + name.replace(/\p{L}[\p{L}'’-]*/gu, n => TITEL.has(n.toLowerCase()) ? n : platz(n, 'P')))
  for (const muster of NUMMERN) text = text.replace(muster, m => platz(m, 'N'))
  const teile = namensteile(namen)
  if (teile.length) {
    // Groß-/Kleinschreibung egal, auch mit Genitiv-s: "annas" wird ebenso erkannt
    const muster = new RegExp(`(?<![\\p{L}_])(${teile.map(sicher).join('|')})(?=(?:s|'|’)?(?![\\p{L}_]))`, 'giu')
    text = text.replace(muster, m => platz(m, 'P'))
  }
  return { text, einsetzen: t => t.replace(/\[(?:PERSON|NUMMER)_\d+\]/g, p => zurueck.get(p) ?? p) }
}
