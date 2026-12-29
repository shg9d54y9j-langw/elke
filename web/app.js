import { aktiveThemen, alsBericht, dateiname, datumText, offen, satzText, sichtbar } from './themen.js'
import { ANTWORTEN } from './antworten.js'
import { verbergen } from './namen.js'
import { vorlageLaden } from './dokument.js'
import * as plattform from './plattform.js'

const SPEICHER = 'bericht', PROFIL = 'trainerin'
const TAGE = 14 // so lange bleibt ein Entwurf höchstens gespeichert
const $ = s => document.querySelector(s)
const buehne = $('#buehne')
const MIKRO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5v3"/></svg>'

const status = { ki: false, diktat: false }
let vorlage, d = {}, ort = 'start'
let aufnahme = null // laufendes Diktat: { knopf, abbrechen }

/** Kleiner Helfer zum Erzeugen von Elementen. */
function el(name, attr = {}, ...kinder) {
  const e = document.createElement(name)
  for (const [k, v] of Object.entries(attr)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v)
    else if (k in e && k !== 'list') e[k] = v
    else e.setAttribute(k, v)
  }
  e.append(...kinder.filter(k => k !== null && k !== undefined && k !== false))
  return e
}

// ---------- Speichern ----------

function laden() {
  try {
    const alt = JSON.parse(gemerkt(SPEICHER))
    if (alt && Date.now() - (alt.zeit ?? 0) > TAGE * 86_400_000) { loeschen(); return null }
    return alt
  } catch { return null }
}
function loeschen() {
  clearTimeout(speicherUhr)
  d = {}
  try { localStorage.removeItem(SPEICHER) } catch { /* kein Speicher, nichts zu löschen */ }
}
function gemerkt(name) {
  try { return localStorage.getItem(name) } catch { return null }
}
let speicherUhr, anzeigeUhr
function speichern() {
  clearTimeout(speicherUhr)
  speicherUhr = setTimeout(jetztSpeichern, 250)
}
function jetztSpeichern() {
  clearTimeout(speicherUhr)
  if (ort === 'start') return
  try {
    localStorage.setItem(SPEICHER, JSON.stringify({ d, ort, zeit: Date.now() }))
    if (d.trainerin) localStorage.setItem(PROFIL, d.trainerin)
    $('#gespeichert').textContent = 'Gespeichert'
    $('#gespeichert').classList.add('da')
    clearTimeout(anzeigeUhr)
    anzeigeUhr = setTimeout(() => $('#gespeichert').classList.remove('da'), 1600)
  } catch {
    $('#gespeichert').textContent = 'Speichern nicht möglich'
    $('#gespeichert').classList.add('da')
  }
}
addEventListener('pagehide', jetztSpeichern)

// ---------- Diktat ----------

function anfuegen(feld, text) {
  if (!text) return
  const alt = feld.value.trimEnd()
  feld.value = alt ? `${alt}${feld.tagName === 'TEXTAREA' ? '\n' : ' '}${text}` : text
  feld.dispatchEvent(new Event('input', { bubbles: true }))
}

function mikrofon(feld, breit) {
  if (!status.diktat) return []
  const wort = el('span', {}, 'Diktieren')
  const meldung = el('span', { className: 'meldung', role: 'status' })
  const knopf = el('button', { type: 'button', className: breit ? 'mikro breit' : 'mikro', 'aria-label': 'Diktieren', title: 'Diktieren', 'aria-pressed': 'false' })
  knopf.innerHTML = MIKRO
  if (breit) knopf.append(wort)
  const zeigen = (an, text, info = '', fehler = false) => {
    knopf.classList.toggle('an', an)
    knopf.setAttribute('aria-pressed', an)
    knopf.setAttribute('aria-label', text)
    wort.textContent = text
    meldung.textContent = info
    meldung.classList.toggle('fehler', fehler)
  }
  let lauf = null
  const beenden = async () => {
    if (!lauf) return
    const l = lauf
    lauf = null
    aufnahme = null
    knopf.disabled = true
    zeigen(false, 'Einen Moment', 'Wird in Text umgewandelt')
    try {
      const text = await l.text()
      anfuegen(feld, text)
      zeigen(false, 'Diktieren', text ? '' : 'Es war nichts zu hören. Bitte noch einmal versuchen.')
    } catch (e) {
      console.error(e)
      zeigen(false, 'Diktieren', 'Das Diktat hat nicht geklappt. Bitte noch einmal versuchen.', true)
    }
    knopf.disabled = false
  }
  knopf.addEventListener('click', async () => {
    if (lauf) return beenden()
    if (aufnahme) await aufnahme.beenden()
    knopf.disabled = true
    try {
      lauf = await plattform.aufnehmen({ pegel: p => knopf.style.setProperty('--pegel', p), ende: beenden })
      aufnahme = { beenden }
      zeigen(true, 'Fertig', 'Ich höre zu')
    } catch (e) {
      const info = e.name === 'NotAllowedError' ? 'Bitte das Mikrofon im Browser erlauben.' : e.name === 'NotFoundError' ? 'Es ist kein Mikrofon angeschlossen.' : 'Das Mikrofon lässt sich nicht starten.'
      zeigen(false, 'Diktieren', info, true)
    }
    knopf.disabled = false
  })
  return [knopf, meldung]
}

// ---------- Felder ----------

function wachsen(t) {
  t.style.height = 'auto'
  t.style.height = `${t.scrollHeight + 4}px`
}

function setzen(key, wert) {
  d[key] = wert
  speichern()
}

let nr = 0
function feldBauen(f, neu) {
  if (f.gruppe) return el('div', { className: 'gruppe' }, f.gruppe)
  const id = `f${++nr}`
  const huelle = (...inhalt) => el('div', { className: `feld${f.halb ? ' halb' : ''}` }, f.titel && el('label', { htmlFor: id }, f.titel), f.hilfe && el('p', { className: 'hilfe' }, f.hilfe), ...inhalt)
  const name = f.titel || neu.titel

  if (f.art === 'text' || f.art === 'datum') {
    const e = el('input', { id, type: f.art === 'datum' ? 'date' : 'text', value: d[f.key] ?? '', placeholder: f.platz ?? '', autocomplete: 'off', oninput: () => setzen(f.key, e.value) })
    if (!f.mikro || !status.diktat) return huelle(e)
    const [knopf, meldung] = mikrofon(e)
    return huelle(el('div', { className: 'mit-mikro' }, e, knopf), meldung)
  }
  if (f.art === 'lang') {
    const e = el('textarea', { id, value: d[f.key] ?? '', 'aria-label': name, oninput: () => { setzen(f.key, e.value); wachsen(e); neu.knoepfe() } })
    return huelle(e, status.diktat && el('div', { className: 'werkzeug' }, ...mikrofon(e, true)), antwortKnoepfe(f, neu, {
      leer: () => !d[f.key]?.trim(),
      aktuell: () => d[f.key],
      waehlen: satz => { e.value = satz; setzen(f.key, satz); wachsen(e); return true },
    }))
  }
  if (f.art === 'haken') {
    const e = el('input', { type: 'checkbox', checked: Boolean(d[f.key]), onchange: () => { setzen(f.key, e.checked); neu.bauen() } })
    return el('div', { className: 'feld' }, el('label', { className: 'schalter' }, e, el('span', {}, f.titel, f.hilfe && el('small', {}, f.hilfe))))
  }
  if (f.art === 'mehrfach') {
    const gewaehlt = () => d[f.key] ?? []
    return el('fieldset', { className: 'feld', 'aria-label': name }, f.titel && el('legend', {}, f.titel), el('div', { className: 'pillen' }, ...f.optionen.map(o => pille('checkbox', id, o, gewaehlt().includes(o), an => {
      setzen(f.key, f.optionen.filter(x => x === o ? an : gewaehlt().includes(x)))
      neu.bauen()
    }))))
  }
  if (f.art === 'janein') {
    const bei = f.grund && d[f.key] === f.grund
    return el('fieldset', { className: 'feld janein', 'aria-label': f.titel }, el('b', {}, f.titel),
      el('div', { className: 'pillen' }, ...['ja', 'nein'].map(o => pille('radio', id, o === 'ja' ? 'Ja' : 'Nein', d[f.key] === o, () => { setzen(f.key, o); neu.bauen() }))),
      bei && liste(`grund_${f.key}`, 'Warum? Bitte auswählen', `Grund: ${f.titel}`, id))
  }
  if (f.art === 'wahl') {
    const optionen = vorlage.optionen(f.key)
    if (optionen.length > 6) return huelle(liste(f.key, f.leer ?? 'Bitte auswählen', '', id, neu))
    const alle = f.leer ? ['', ...optionen] : optionen
    return el('fieldset', { className: 'feld' }, el('legend', {}, f.titel), el('div', { className: 'pillen' }, ...alle.map(o => pille('radio', id, o || f.leer, (d[f.key] ?? '') === o, () => { setzen(f.key, o); neu.bauen() }))))
  }
  return satzFeld(f, neu, id)
}

function pille(art, gruppe, text, an, wechsel) {
  const e = el('input', { type: art, name: gruppe, checked: an, onchange: () => wechsel(e.checked) })
  return el('label', { className: 'pille' }, e, el('span', {}, text))
}

function liste(key, leer, name, id, neu) {
  const e = el('select', { id, onchange: () => { setzen(key, e.value); neu?.bauen() } }, el('option', { value: '' }, leer), ...vorlage.optionen(key).map(o => el('option', { value: o }, o)))
  if (name) e.setAttribute('aria-label', name)
  e.value = d[key] ?? ''
  return e
}

// ---------- Vorgefertigte Antworten ----------

/** Knöpfe unter dem Textfeld. `waehlen` liefert true, wenn es danach von selbst weitergeht. */
function antwortKnoepfe(f, neu, { leer, aktuell, waehlen }) {
  const liste = ANTWORTEN[f.key]
  if (!liste) return null
  const knoepfe = liste.map(([titel, satz, nurLeer]) => {
    const b = el('button', { type: 'button', className: 'antwort', onclick: () => {
      if (neu.gesperrt()) return
      const an = aktuell() === satz
      const los = waehlen(an ? '' : satz)
      neu.knoepfe()
      if (los && !an) neu.gleichWeiter()
    } }, titel)
    return { b, satz, nurLeer }
  })
  const kasten = el('div', { className: 'antworten', role: 'group', 'aria-label': 'Fertige Antworten' }, el('p', { className: 'hilfe' }, 'Oder eine fertige Antwort anklicken'), el('div', { className: 'pillen' }, ...knoepfe.map(k => k.b)))
  neu.antworten.push(() => {
    for (const { b, satz, nurLeer } of knoepfe) {
      const an = aktuell() === satz
      b.setAttribute('aria-pressed', an)
      b.hidden = Boolean(nurLeer) && !an && !leer()
    }
    kasten.hidden = knoepfe.every(k => k.b.hidden)
  })
  return kasten
}

// ---------- Stichworte -> ganze Sätze ----------

function namen() {
  return [d.vorname, d.nachname, d.trainerin, d.amsberater, d.weitere, d.k_kinder, (d.k_kontakt ?? '').replace(/[\d+/-]+/g, ' ')]
}

function kiEingabe(f) {
  const auswahl = f.auswahl && d[f.auswahl]?.length ? `Ausgewählt: ${d[f.auswahl].join('; ')}\n` : ''
  const w = d[f.key] ?? {}
  return verbergen(auswahl + [w.antwort, w.stich?.trim()].filter(Boolean).join('\n'), namen())
}
const grundlage = f => JSON.stringify([d[f.key]?.stich?.trim() ?? '', f.auswahl ? d[f.auswahl] ?? [] : []])
const hatStoff = f => Boolean(d[f.key]?.stich?.trim())
const veraltet = f => Boolean(d[f.key]?.text) && d[f.key].aus !== grundlage(f)
const brauchtText = f => status.ki && hatStoff(f) && (!d[f.key]?.text || veraltet(f)) && d[f.key]?.wortlaut !== grundlage(f)

function satzFeld(f, neu, id) {
  const w = d[f.key] ??= { stich: '', text: '' }
  const eingabe = el('textarea', {
    id, className: 'gross', value: w.stich, placeholder: 'Stichworte genügen', 'aria-label': f.titel || 'Stichworte',
    oninput: () => { w.stich = eingabe.value; speichern(); wachsen(eingabe); neu.knoepfe() },
  })
  const [knopf, meldung] = mikrofon(eingabe, true)
  const unten = el('div')
  const knoepfe = antwortKnoepfe(f, neu, {
    leer: () => !w.stich.trim() && (!w.text || w.text === w.antwort) && !(f.auswahl && d[f.auswahl]?.length),
    aktuell: () => w.antwort,
    waehlen: satz => {
      if (!satz) {
        // Noch einmal angeklickt: Antwort zurücknehmen
        if (w.text === w.antwort) w.text = ''
        w.antwort = ''
        speichern()
        zeichnen()
        return false
      }
      const unberuehrt = !w.stich.trim() && (!w.text || w.text === w.antwort)
      if (unberuehrt && !(f.auswahl && d[f.auswahl]?.length)) {
        Object.assign(w, { text: satz, antwort: satz, fragen: [], aus: grundlage(f) })
        speichern()
        zeichnen()
        return true
      }
      // Schon etwas geschrieben: Antwort dazunehmen, nichts überschreiben
      w.stich = [w.stich.trim() || (w.text === w.antwort ? w.antwort : w.text), satz].filter(Boolean).join('\n')
      w.antwort = ''
      eingabe.value = w.stich
      wachsen(eingabe)
      if (!status.ki) w.text = ''
      speichern()
      if (status.ki) { neu.schreiben(f); return false }
      zeichnen()
      return true
    },
  })
  const zeichnen = () => {
    if (!w.text) return unten.replaceChildren()
    const text = el('textarea', { value: w.text, 'aria-label': 'Fertiger Text', oninput: () => { w.text = text.value; speichern(); wachsen(text) } })
    unten.replaceChildren(el('div', { className: 'ergebnis' },
      el('h2', {}, 'So steht es im Bericht'), text,
      w.fragen?.length ? el('div', { className: 'fragen' }, el('b', {}, 'Vielleicht noch ergänzen:'), el('ul', {}, ...w.fragen.map(x => el('li', {}, x)))) : null,
      el('div', { className: 'reihe' }, el('p', { className: 'hilfe' }, 'Bitte kurz durchlesen. Der Text lässt sich direkt ändern.'),
        el('button', { type: 'button', className: 'zweit', disabled: !status.ki, onclick: () => neu.schreiben(f, true) }, 'Anders formulieren'))))
    wachsen(text)
  }
  neu.saetze.push({ f, unten, zeichnen, eingabe })
  queueMicrotask(zeichnen)
  const gesendet = el('pre')
  return el('div', { className: 'feld' }, f.titel && el('label', { htmlFor: id }, f.titel), eingabe,
    status.diktat && el('div', { className: 'werkzeug' }, knopf, meldung),
    status.ki && el('details', { ontoggle: e => { if (e.target.open) gesendet.textContent = kiEingabe(f).text || 'Noch nichts eingegeben.' } }, el('summary', {}, 'Was sieht die KI?'), gesendet),
    knoepfe, unten)
}

async function formulieren(f, bisher) {
  const { text, einsetzen } = kiEingabe(f)
  const daten = await plattform.formulieren({ abschnitt: f.titel || aktiveThemen(d).find(t => t.felder.includes(f)).titel, vorgabe: f.vorgabe, stichworte: text, bisher: bisher ? verbergen(bisher, namen()).text : '' })
  const fertig = einsetzen(daten.text), fragen = daten.rueckfragen.map(einsetzen)
  if (/\[(PERSON|NUMMER)_\d+\]/.test(fertig)) fragen.unshift('Im Text steht noch ein Platzhalter in eckigen Klammern. Bitte durch den richtigen Namen ersetzen.')
  return { text: fertig, fragen }
}

// ---------- Fenster ----------

async function wechseln(ziel, zurueck = false) {
  if (aufnahme) await aufnahme.beenden()
  const alt = buehne.firstElementChild
  if (alt) {
    alt.inert = true
    alt.classList.toggle('zurueck', zurueck)
    alt.classList.add('geht')
    await new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 160))
  }
  ort = ziel
  if (ziel !== 'start') speichern()
  const themen = aktiveThemen(d)
  let fenster
  if (ziel === 'start') fenster = startFenster()
  else if (ziel === 'fertig') fenster = fertigFenster()
  else {
    if (!themen.some(t => t.id === ziel)) ort = themen[0].id
    fenster = themenFenster(themen.find(t => t.id === ort))
  }
  fenster.classList.toggle('zurueck', zurueck)
  buehne.replaceChildren(fenster)
  kopfZeigen()
  fenster.querySelectorAll('textarea').forEach(wachsen)
  scrollTo({ top: 0, behavior: 'instant' })
  const h = fenster.querySelector('h1')
  h.tabIndex = -1
  h.focus({ preventScroll: true })
}

function kopfZeigen() {
  $('#kopf').hidden = ort === 'start'
  const themen = aktiveThemen(d), i = themen.findIndex(t => t.id === ort)
  const anteil = ort === 'fertig' ? 1 : Math.max(0, i) / themen.length
  $('#wo').textContent = ort === 'fertig' ? '' : `${i + 1} von ${themen.length}`
  $('#thema-name').textContent = ort === 'fertig' ? 'Fertig' : themen[i]?.titel ?? ''
  $('#fortschritt').style.setProperty('--anteil', anteil)
  $('#fortschritt').setAttribute('aria-valuenow', Math.round(anteil * 100))
}

function weiter(id, schritt) {
  const themen = aktiveThemen(d), i = themen.findIndex(t => t.id === id) + schritt
  wechseln(i < 0 ? 'start' : themen[i]?.id ?? 'fertig', schritt < 0)
}

function themenFenster(thema) {
  const felder = el('div', { className: 'felder' })
  const fehler = el('p', { className: 'meldung fehler', role: 'alert' })
  const haupt = el('button', { type: 'button', className: 'haupt' })
  const wortlaut = el('button', { type: 'button', className: 'zweit' }, 'Stichworte so übernehmen')
  let beschaeftigt = false, uhr = 0
  const zustand = {
    titel: thema.titel, saetze: [], antworten: [],
    gesperrt: () => beschaeftigt || Boolean(uhr),
    /** Kurz zeigen, was gewählt wurde, dann zum nächsten Thema. */
    gleichWeiter() {
      haupt.textContent = 'Übernommen'
      uhr = setTimeout(() => { uhr = 0; if (fenster.isConnected && ort === thema.id) weiter(thema.id, 1) }, 750)
    },
    bauen() {
      const vorher = new Map([...felder.children].map(e => [e.dataset.feld, e]))
      // Unveränderte Felder bleiben stehen, damit nichts springt und Eingaben den Fokus behalten
      const liste = thema.felder.filter(f => sichtbar(f, d)).map(f => {
        const key = f.key ?? f.gruppe
        const stand = f.art === 'janein' ? `${key}|${d[f.key]}` : key
        const da = vorher.get(stand)
        if (da) { da.classList.add('ruhig'); return da }
        const e = feldBauen(f, zustand)
        e.dataset.feld = stand
        return e
      })
      const aktiv = document.activeElement?.closest?.('[data-feld]')?.dataset.feld?.split('|')[0]
      for (const e of [...felder.children]) if (!liste.includes(e)) e.remove()
      liste.forEach((e, i) => { if (felder.children[i] !== e) felder.insertBefore(e, felder.children[i] ?? null) })
      if (aktiv && !felder.contains(document.activeElement)) felder.querySelector(`[data-feld^="${aktiv}|"] input:checked`)?.focus({ preventScroll: true })
      zustand.knoepfe()
      if (felder.isConnected) kopfZeigen()
    },
    knoepfe() {
      if (beschaeftigt || uhr) return
      zustand.antworten.forEach(a => a())
      const s = zustand.saetze.find(x => brauchtText(x.f))
      haupt.textContent = s ? (veraltet(s.f) ? 'Text neu schreiben' : 'Text schreiben') : 'Weiter'
      wortlaut.hidden = !s
      wortlaut.textContent = s && veraltet(s.f) ? 'Text so lassen' : 'Stichworte so übernehmen'
    },
    async schreiben(f, anders = false) {
      const s = zustand.saetze.find(x => x.f === f), w = d[f.key]
      if (beschaeftigt) return
      beschaeftigt = true
      if (aufnahme) await aufnahme.beenden()
      const aus = grundlage(f)
      fehler.textContent = ''
      haupt.disabled = true
      wortlaut.hidden = true
      haupt.textContent = 'Wird geschrieben'
      s.unten.replaceChildren(el('div', { className: 'ergebnis' }, el('h2', {}, 'Der Text entsteht'), el('div', { className: 'schreibt' }, el('i'), el('i'), el('i'))))
      s.unten.scrollIntoView({ block: 'center', behavior: 'smooth' })
      const bericht = d
      try {
        const { text, fragen } = await formulieren(f, anders ? w.text : '')
        Object.assign(w, { text, fragen, aus })
        if (bericht === d) speichern()
      } catch (e) {
        fehler.textContent = e.message
      }
      s.zeichnen()
      beschaeftigt = false
      haupt.disabled = false
      zustand.knoepfe()
    },
  }
  // Wer inzwischen etwas anderes tut, wird nicht weitergeschickt
  const anhalten = () => { if (uhr) { clearTimeout(uhr); uhr = 0; zustand.knoepfe() } }
  haupt.addEventListener('click', async () => {
    if (aufnahme) { await aufnahme.beenden(); zustand.knoepfe() }
    const s = zustand.saetze.find(x => brauchtText(x.f))
    if (s) zustand.schreiben(s.f)
    else weiter(thema.id, 1)
  })
  wortlaut.addEventListener('click', () => {
    for (const { f } of zustand.saetze) {
      const w = d[f.key]
      if (veraltet(f)) w.aus = grundlage(f)
      else if (!w.text) w.wortlaut = grundlage(f)
    }
    weiter(thema.id, 1)
  })
  zustand.bauen()
  const fenster = el('section', { className: 'fenster', oninput: anhalten, onpointerdown: anhalten },
    el('div', { className: 'kopftext' }, el('h1', {}, thema.frage), thema.hilfe && el('p', {}, thema.hilfe)),
    felder, fehler,
    el('div', { className: 'reihe' }, el('button', { type: 'button', className: 'zweit', onclick: () => weiter(thema.id, -1) }, 'Zurück'), el('div', { className: 'rechts' }, wortlaut, haupt)))
  return fenster
}

function neuerBericht() {
  const heute = new Date()
  heute.setMinutes(heute.getMinutes() - heute.getTimezoneOffset())
  d = { datum: heute.toISOString().slice(0, 10), trainerin: gemerkt(PROFIL) ?? '' }
  wechseln('bericht')
}

function startFenster() {
  const alt = laden()
  const wer = alt && [alt.d.vorname, alt.d.nachname].filter(Boolean).join(' ')
  const neu = async () => {
    if (alt && !await fragen('Neuen Bericht beginnen?', `Der Bericht${wer ? ` von ${wer}` : ''} wird aus dem Berichts-Helfer gelöscht. Heruntergeladene Word-Dateien bleiben erhalten.`, 'Neu beginnen')) return
    loeschen()
    neuerBericht()
  }
  return el('section', { className: 'fenster start' },
    el('div', { className: 'kopftext' }, el('h1', {}, 'Einen Bericht schreiben'), el('p', {}, 'Thema für Thema ein paar Stichworte eingeben oder diktieren. Daraus wird der fertige Bericht als Word-Dokument.')),
    el('div', { className: 'knoepfe' },
      alt && el('button', { type: 'button', className: 'haupt', onclick: () => { d = alt.d; wechseln(alt.ort) } }, wer ? `Weiter mit ${wer}` : 'Weiterschreiben'),
      el('button', { type: 'button', className: alt ? 'zweit' : 'haupt', onclick: neu }, 'Neuer Bericht')),
    plattform.HINWEIS && el('p', { className: 'fragen' }, plattform.HINWEIS),
    plattform.schluesselSpeichern && kiKasten(),
    ...plattform.fehlt(status).map(t => el('p', { className: 'hilfe' }, t)))
}

/** Die KI arbeitet erst, wenn ein Schlüssel eingetragen ist. */
function kiKasten() {
  const meldung = el('p', { className: 'meldung fehler', role: 'alert' })
  const neu = () => kasten.replaceWith(kiKasten())
  const versuchen = async schluessel => {
    try { await plattform.schluesselSpeichern(schluessel) } catch (fehler) { meldung.textContent = fehler.message; return }
    status.ki = Boolean(schluessel)
    neu()
  }
  let kasten
  if (status.ki) {
    kasten = el('div', { className: 'einrichten' }, el('p', {}, 'Die KI ist eingeschaltet. Stichworte gehen mit Platzhaltern statt Namen an Anthropic.'), meldung,
      el('div', {}, el('button', { type: 'button', className: 'zweit', onclick: () => versuchen('') }, 'KI ausschalten')))
    return kasten
  }
  const feld = el('input', { type: 'password', 'aria-label': 'KI-Schlüssel', placeholder: 'sk-ant-...', autocomplete: 'off' })
  kasten = el('div', { className: 'einrichten' }, el('h2', {}, 'KI einschalten'),
    el('p', {}, 'Damit aus Stichworten ganze Sätze werden, einmal den Schlüssel einfügen. Die Stichworte gehen dann an Anthropic in den USA. Namen werden ersetzt, Angaben etwa zur Gesundheit aber nicht.'),
    el('form', { onsubmit: e => { e.preventDefault(); versuchen(feld.value.trim()) } },
      feld, el('button', { type: 'submit', className: 'haupt' }, 'Einschalten')), meldung)
  return kasten
}

function anzeige(f) {
  if (f.art === 'satz') return satzText(f, d)
  const w = d[f.key]
  if (f.art === 'datum') return datumText(w)
  if (f.art === 'haken') return w ? 'Ja' : ''
  if (f.art === 'janein') return w ? `${w === 'ja' ? 'Ja' : 'Nein'}${w === f.grund && d[`grund_${f.key}`] ? `, ${d[`grund_${f.key}`]}` : ''}` : ''
  if (Array.isArray(w)) return w.join(', ')
  return w ?? ''
}

function fertigFenster() {
  const fehlt = offen(d), themen = aktiveThemen(d)
  const name = el('input', { type: 'text', id: 'dateiname', value: dateiname(d), autocomplete: 'off', oninput: () => setzen('dateiname', name.value) })
  const meldung = el('p', { className: 'meldung', role: 'status' })
  const knopf = el('button', { type: 'button', className: 'haupt', onclick: async () => {
    knopf.disabled = true
    try {
      const datei = await vorlage.ausfuellen(alsBericht(d))
      meldung.className = 'meldung'
      meldung.textContent = await plattform.sichern(datei, `${name.value.trim().replace(/[\\/:*?"<>|]/g, '-').replace(/\.docx?$/i, '') || 'Bericht'}.docx`)
    } catch (e) {
      console.error(e)
      meldung.className = 'meldung fehler'
      meldung.textContent = 'Das Dokument konnte nicht erstellt werden. Die Angaben sind gespeichert.'
    }
    knopf.disabled = false
  } }, 'Als Word herunterladen')
  const weg = el('button', { type: 'button', className: 'zweit', onclick: async () => {
    if (!await fragen('Bericht hier löschen?', 'Alle Angaben zu diesem Bericht werden aus dem Berichts-Helfer gelöscht. Bitte vorher prüfen, ob das Word-Dokument gespeichert ist.', 'Löschen')) return
    ort = 'start'
    loeschen()
    wechseln('start', true)
  } }, 'Bericht löschen')
  return el('section', { className: 'fenster' },
    el('div', { className: 'kopftext' }, el('h1', {}, fehlt.length ? 'Fast geschafft' : 'Der Bericht ist fertig'), el('p', {}, 'Bitte noch einmal durchlesen und dann herunterladen.')),
    fehlt.length ? el('div', { className: 'offen' }, el('b', {}, 'Hier fehlt noch etwas'), el('div', { className: 'pillen' }, ...fehlt.map(x => el('button', { type: 'button', onclick: () => wechseln(x.thema.id, true) }, x.titel)))) : null,
    el('div', { className: 'feld' }, el('label', { htmlFor: 'dateiname' }, 'Dateiname'), name),
    el('div', { className: 'reihe' }, el('button', { type: 'button', className: 'zweit', onclick: () => wechseln(themen.at(-1).id, true) }, 'Zurück'), el('div', { className: 'rechts' }, el('button', { type: 'button', className: 'zweit', onclick: () => { jetztSpeichern(); wechseln('start', true) } }, 'Zur Startseite'), knopf)),
    meldung,
    el('div', { className: 'reihe' }, el('p', { className: 'hilfe' }, `Word-Dokument gespeichert? Dann den Entwurf hier löschen. Sonst verschwindet er nach ${TAGE} Tagen, sobald der Berichts-Helfer wieder geöffnet wird.`), weg),
    el('div', { className: 'vorschau' }, ...themen.map(t => {
      const zeilen = t.felder.filter(f => f.key && sichtbar(f, d)).map(f => [f.titel, anzeige(f)]).filter(z => z[1])
      return zeilen.length ? el('section', {}, el('h2', {}, t.titel), el('button', { type: 'button', 'aria-label': `${t.titel} ändern`, onclick: () => wechseln(t.id, true) }, 'Ändern'),
        el('dl', {}, ...zeilen.map(([titel, w]) => el('div', {}, titel && el('dt', {}, titel), el('dd', {}, w))))) : null
    }).filter(Boolean)))
}

// ---------- Dialoge ----------

function fragen(titel, text, ja) {
  const k = $('#frage')
  k.querySelector('h2').textContent = titel
  k.querySelector('p').textContent = text
  const [a, b] = k.querySelectorAll('button')
  a.textContent = 'Abbrechen'
  b.textContent = ja
  k.returnValue = ''
  a.onclick = b.onclick = e => k.close(e.target.value)
  k.showModal()
  return new Promise(r => k.addEventListener('close', () => r(k.returnValue === 'ja'), { once: true }))
}

$('#uebersicht-auf').addEventListener('click', () => {
  const k = $('#uebersicht'), fehlt = new Set(offen(d).map(x => x.thema.id))
  const themen = [...aktiveThemen(d), { id: 'fertig', titel: 'Durchlesen und herunterladen' }]
  k.querySelector('ol').replaceChildren(...themen.map((t, i) => {
    const b = el('button', { type: 'button', onclick: () => { k.close(); const jetzt = themen.findIndex(x => x.id === ort); if (t.id !== ort) wechseln(t.id, i < jetzt) } }, el('span', {}, t.titel), fehlt.has(t.id) && el('small', {}, 'offen'))
    if (t.id === ort) b.setAttribute('aria-current', 'step')
    return el('li', {}, b)
  }))
  k.showModal()
})
$('#uebersicht [data-zu]').addEventListener('click', () => $('#uebersicht').close())
for (const k of document.querySelectorAll('dialog')) k.addEventListener('click', e => { if (e.target === k) k.close() })

// ---------- Start ----------

try {
  // Der Status kann später noch dazukommen, dann wird die Startseite aufgefrischt
  const spaeter = neu => {
    Object.assign(status, neu)
    if (vorlage && ort === 'start') buehne.replaceChildren(startFenster())
  }
  const [v, s] = await Promise.all([vorlageLaden(), plattform.status(spaeter)])
  vorlage = v
  Object.assign(status, s)
  await wechseln('start')
} catch (e) {
  console.error(e)
  buehne.replaceChildren(el('section', { className: 'fenster start' }, el('div', { className: 'kopftext' }, el('h1', {}, 'Der Berichts-Helfer kann nicht starten'), el('p', {}, e.message))))
}
