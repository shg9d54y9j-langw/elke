// Vorführversion als Artifact auf claude.ai: KI, Diktat und Download kommen von der Plattform.
import { ANWEISUNG, auftrag } from './anweisung.js'

const nutzen = name => globalThis.claude?.use ? claude.use(name).catch(() => null) : Promise.resolve(null)
let ki, diktat, downloads

export const HINWEIS = 'Das ist die Version zum Ausprobieren. Bitte nur erfundene Angaben eintragen.'
export const schluesselSpeichern = null
export const fehlt = s => [
  !s.ki && 'Die KI ist hier gerade nicht verfügbar. Alles andere lässt sich ausprobieren.',
  !s.diktat && 'Das Diktat geht in dieser Version nur am Computer in Chrome oder Edge oder in der Claude-App.',
].filter(Boolean)

export async function status(spaeter) {
  const alles = Promise.all([
    nutzen('sample').then(x => { ki = x }),
    nutzen('dictation').then(x => { diktat = x; if (x) horchen(x) }),
    nutzen('downloads').then(x => { downloads = x }),
  ])
  const stand = () => ({ ki: Boolean(ki), diktat: Boolean(diktat) })
  let fertig = false
  alles.then(() => { if (fertig) spaeter(stand()) })
  await Promise.race([alles, new Promise(r => setTimeout(r, 2500))])
  fertig = true
  return stand()
}

export async function vorlageDaten() {
  const antwort = await fetch('vorlage.json')
  if (!antwort.ok) throw new Error('Die Word-Vorlage fehlt.')
  const zip = new JSZip()
  for (const { pfad, text, base64 } of await antwort.json()) zip.file(pfad, text ?? base64, { base64: text === undefined })
  return zip.generateAsync({ type: 'arraybuffer' })
}

const MELDUNGEN = {
  not_granted: 'Die KI wurde nicht erlaubt. Die Stichworte lassen sich so übernehmen.',
  rate_limited: 'Das Nutzungslimit ist gerade erreicht. Bitte später noch einmal versuchen.',
  refused: 'Dazu konnte kein Text geschrieben werden. Bitte die Stichworte etwas anders formulieren.',
}

export async function formulieren(d) {
  const eingabe = `${ANWEISUNG}\n\nAntworte nur mit einem JSON-Objekt in dieser Form: {"text": "der fertige Berichtstext", "rueckfragen": ["höchstens zwei Fragen"]}\n\n${auftrag(d)}`
  let e
  try {
    e = await ki.json(eingabe, { cache: false })
  } catch (fehler) {
    console.error('KI:', fehler?.code)
    throw new Error(MELDUNGEN[fehler?.code] ?? 'Das hat nicht geklappt. Die Stichworte bleiben erhalten, bitte noch einmal versuchen.')
  }
  if (typeof e?.text !== 'string' || !e.text.trim()) throw new Error(MELDUNGEN.refused)
  return { text: e.text.trim(), rueckfragen: Array.isArray(e.rueckfragen) ? e.rueckfragen.filter(x => typeof x === 'string').slice(0, 2) : [] }
}

let lauf = null
function horchen(d) {
  d.onPartial(({ text }) => { if (lauf) { lauf.rest = text; lauf.pegel(0.3 + Math.random() * 0.5) } })
  d.onFinal(({ text }) => { if (lauf) { lauf.saetze.push(text.trim()); lauf.rest = ''; lauf.pegel(0) } })
  d.onState(({ state }) => { if (state === 'idle' && lauf?.an) lauf.ende(); else if (lauf && state === 'listening') lauf.an = true })
}

export async function aufnehmen({ pegel, ende }) {
  const l = lauf = { saetze: [], rest: '', pegel, ende, an: false }
  try {
    await diktat.start() // muss unmittelbar aus dem Klick heraus passieren
  } catch (e) {
    lauf = null
    throw Object.assign(new Error('Diktat nicht gestartet'), { name: e?.code === 'not_granted' ? 'NotAllowedError' : 'Error' })
  }
  return {
    async text() {
      l.an = false
      await diktat.stop()
      lauf = null
      return [...l.saetze, l.rest.trim()].filter(Boolean).join(' ')
    },
  }
}

export async function sichern(datei, name) {
  if (!downloads) return 'Das Herunterladen geht in dieser Ansicht nicht. Bitte die Seite am Computer im Browser öffnen.'
  try {
    await downloads.save({ filename: name, data: datei })
    return 'Das Word-Dokument wurde gespeichert.'
  } catch (e) {
    if (e?.code === 'declined') return 'Das Dokument wurde nicht gespeichert.'
    if (e?.code === 'host_unavailable') return 'Diese App kann keine Dateien speichern. Bitte die Seite am Computer im Browser öffnen.'
    throw e
  }
}
