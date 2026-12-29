// Füllt die Word-Vorlage im Browser aus. Es wird nichts verschickt.
const NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const XML = 'http://www.w3.org/XML/1998/namespace'

const alle = (k, n) => [...k.getElementsByTagNameNS(NS, n)]
const kind = (k, n) => [...k.children].find(c => c.localName === n && c.namespaceURI === NS)
const wert = e => e.getAttributeNS(NS, 'val')

export async function vorlageLaden() {
  const antwort = await fetch('/vorlage.docx')
  if (!antwort.ok) throw new Error('Die Word-Vorlage fehlt.')
  const daten = await antwort.arrayBuffer()
  return new Vorlage(daten, await xmlLesen(await JSZip.loadAsync(daten)))
}

async function xmlLesen(zip) {
  return new DOMParser().parseFromString(await zip.file('word/document.xml').async('string'), 'application/xml')
}

class Vorlage {
  constructor(daten, xml) {
    this.daten = daten
    this.listen = {}
    for (const f of alle(xml, 'ffData')) {
      const l = kind(f, 'ddList')
      if (l) this.listen[wert(kind(f, 'name'))] = alle(l, 'listEntry').map(wert)
    }
  }

  /** Auswahlmöglichkeiten eines Feldes, ohne „bitte wählen“ und Leereinträge. */
  optionen(name) {
    return this.listen[name].map(o => o.replace(/^,\s*/, '').trim()).filter(o => o && !/^bitte /.test(o))
  }

  async ausfuellen(bericht) {
    const zip = await JSZip.loadAsync(this.daten)
    const xml = await xmlLesen(zip)
    const f = new Fueller(xml)
    for (const name of Object.keys(this.listen)) f.wahl(name, bericht.wahl[name], this.listen[name])
    for (const [name, an] of Object.entries(bericht.haken)) f.haken(name, an)
    for (const [name, text] of Object.entries(bericht.text)) f.text(name, text)
    f.absatz('x_datum', bericht.datum)
    f.absatz('x_verlauf', bericht.verlauf)
    f.weg('h_verlauf')
    for (const [name, text] of Object.entries(bericht.abschnitte)) f.abschnitt(name, text)
    for (const [name, zeilen] of Object.entries(bericht.bedingt)) f.einblenden(name, zeilen)
    zip.file('word/document.xml', new XMLSerializer().serializeToString(xml))
    return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
  }
}

class Fueller {
  constructor(xml) {
    this.xml = xml
    this.felder = new Map(alle(xml, 'ffData').map(f => [wert(kind(f, 'name')), f]))
    this.marken = new Map(alle(xml, 'bookmarkStart').map(m => [m.getAttributeNS(NS, 'name'), m]))
  }

  neu(name, attr = {}, ...kinder) {
    const e = this.xml.createElementNS(NS, `w:${name}`)
    for (const [k, v] of Object.entries(attr)) e.setAttributeNS(NS, `w:${k}`, v)
    e.append(...kinder)
    return e
  }

  /** Ein Textlauf; Zeilenumbrüche und Tabulatoren werden übernommen. */
  lauf(text, format) {
    const r = this.neu('r')
    if (format) {
      const f = format.cloneNode(true)
      const sprache = kind(f, 'lang')
      if (sprache) sprache.setAttributeNS(NS, 'w:val', 'de-AT')
      r.append(f)
    }
    // Steuerzeichen sind in XML nicht erlaubt
    const sauber = text.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    for (const teil of sauber.split(/(\n|\t)/)) {
      if (teil === '\n') r.append(this.neu('br'))
      else if (teil === '\t') r.append(this.neu('tab'))
      else if (teil) {
        const t = this.neu('t', {}, teil)
        t.setAttributeNS(XML, 'xml:space', 'preserve')
        r.append(t)
      }
    }
    return r
  }

  feld(name) {
    const f = this.felder.get(name)
    if (!f) throw new Error(`Feld „${name}“ fehlt in der Vorlage`)
    return f
  }

  wahl(name, auswahl, liste) {
    const gleich = o => o.replace(/^,\s*/, '').trim()
    let nr = auswahl ? liste.findIndex(o => gleich(o) === auswahl) : liste.findIndex(o => !o.trim())
    if (auswahl && nr < 0) throw new Error(`„${auswahl}“ gibt es in der Vorlage nicht`)
    if (nr < 0) nr = 0
    const l = kind(this.feld(name), 'ddList')
    kind(l, 'result')?.remove()
    l.prepend(this.neu('result', { val: String(nr) }))
  }

  haken(name, an) {
    const c = kind(this.feld(name), 'checkBox')
    kind(c, 'checked')?.remove()
    if (an) c.append(this.neu('checked'))
  }

  text(name, text) {
    const laeufe = alle(this.xml, 'r')
    let i = laeufe.findIndex(r => r.contains(this.feld(name)))
    let tiefe = 0, mitte, ende
    for (; i < laeufe.length && !ende; i++) {
      for (const z of alle(laeufe[i], 'fldChar')) {
        const art = z.getAttributeNS(NS, 'fldCharType')
        if (art === 'begin') tiefe++
        else if (art === 'separate' && tiefe === 1) mitte = laeufe[i]
        else if (art === 'end' && --tiefe === 0) ende = laeufe[i]
      }
    }
    const absatz = mitte.parentNode, letzter = ende.parentNode
    let format = kind(mitte, 'rPr')
    for (let n = mitte.nextSibling; n && n !== ende;) {
      const naechster = n.nextSibling
      if (n.localName === 'r' && alle(n, 't').length) format = kind(n, 'rPr') ?? format
      n.remove()
      n = naechster
    }
    if (letzter !== absatz) {
      // Der Hilfstext ging über mehrere Absätze: alles bis zum Feldende entfernen
      while (absatz.nextSibling !== letzter) absatz.nextSibling.remove()
      absatz.append(ende)
      letzter.remove()
    }
    // Blocksatz würde Zeilen vor einem Umbruch auseinanderziehen
    const pPr = kind(absatz, 'pPr'), satz = pPr && kind(pPr, 'jc')
    if (satz && text?.includes('\n')) satz.setAttributeNS(NS, 'w:val', 'left')
    ende.before(this.lauf(text?.trim() || '\u2002'.repeat(5), format))
  }

  absatzVon(name) {
    const m = this.marken.get(name)
    if (!m) throw new Error(`Stelle „${name}“ fehlt in der Vorlage`)
    return m.parentNode
  }

  weg(name) { this.absatzVon(name).remove() }

  absatz(name, text) {
    const p = this.absatzVon(name)
    const format = alle(p, 'r').map(r => kind(r, 'rPr')).find(Boolean)
    for (const zeile of (text || '').split(/\n+/)) {
      const n = this.neu('p')
      if (kind(p, 'pPr')) n.append(kind(p, 'pPr').cloneNode(true))
      n.append(this.lauf(zeile, format))
      p.before(n)
    }
    p.remove()
  }

  /** Freier Abschnitt mit Überschrift; ohne Text entfällt er ganz. */
  abschnitt(name, text) {
    for (const marke of [...this.marken.keys()]) if (new RegExp(`^h_${name}\\d?$`).test(marke)) this.weg(marke)
    if (text) this.absatz(`x_${name}`, text)
    else { this.weg(`t_${name}`); this.weg(`x_${name}`) }
  }

  /** Zeilen: { titel } für Überschriften oder { name, text }. */
  einblenden(name, zeilen) {
    const p = this.absatzVon(name)
    // Den eingeblendeten Abschnitt in Word bearbeitbar lassen
    if (zeilen.length) {
      const danach = alle(this.xml, 'sectPr').find(s => p.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING)
      const schutz = danach && kind(danach, 'formProt')
      const eigene = alle(this.xml, 'ffData').some(f => (p.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING) && (danach.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_PRECEDING))
      if (schutz && !eigene) schutz.setAttributeNS(NS, 'w:val', 'false')
    }
    const format = (fett, titel) => {
      const f = this.neu('rPr', {}, this.neu('rFonts', { ascii: 'Tahoma', hAnsi: 'Tahoma', cs: 'Tahoma' }))
      if (fett) f.append(this.neu('b'), this.neu('bCs'))
      f.append(this.neu('color', { val: titel ? '000080' : '000000' }), this.neu('lang', { val: 'de-AT' }))
      return f
    }
    for (const z of zeilen) {
      const pPr = this.neu('pPr', {}, this.neu('pStyle', { val: 'Normal' }))
      if (z.titel) pPr.append(this.neu('keepNext'))
      pPr.append(this.neu('spacing', { before: z.titel ? '160' : '20', after: '40', line: '280', lineRule: 'atLeast' }))
      if (z.haken !== undefined) pPr.append(this.neu('ind', { left: '426', hanging: '426' }))
      const n = this.neu('p', {}, pPr)
      if (z.titel) n.append(this.lauf(z.titel, format(true, true)))
      if (z.haken !== undefined) {
        const kasten = format(false)
        for (const a of ['ascii', 'hAnsi', 'cs', 'eastAsia']) kind(kasten, 'rFonts').setAttributeNS(NS, `w:${a}`, 'Segoe UI Symbol')
        n.append(this.lauf(z.haken ? '☒' : '☐', kasten), this.lauf(` ${z.text}`, format(false)))
      } else {
        if (z.name) n.append(this.lauf(`${z.name} `, format(true)))
        if (z.text) n.append(this.lauf(z.text, format(false)))
      }
      p.before(n)
    }
    p.remove()
  }
}
