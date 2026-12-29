// Alles, was von der Umgebung abhängt. Diese Fassung spricht mit dem Server auf dem eigenen Computer.
// Die Vorführversion ersetzt nur diese Datei (siehe vorfuehrung/plattform.js).
import { aufnehmen as aufzeichnen } from './diktat.js'

async function api(pfad, inhalt) {
  const antwort = await fetch(`/api/${pfad}`, inhalt && { method: 'POST', body: inhalt })
    .catch(() => { throw new Error('Der Berichts-Helfer antwortet nicht. Bitte neu starten.') })
  const daten = await antwort.json()
  if (!antwort.ok) throw new Error(daten.fehler)
  return daten
}

export const HINWEIS = ''
export const status = () => api('status')
export const fehlt = s => s.diktat ? [] : ['Das Diktat ist noch nicht eingerichtet. Eintippen funktioniert.']
export const formulieren = auftrag => api('formulieren', JSON.stringify(auftrag))
export const schluesselSpeichern = schluessel => api('schluessel', JSON.stringify({ schluessel }))
export const aufnehmen = optionen => aufzeichnen(optionen, async ton => (await api('diktat', ton)).text)

export async function vorlageDaten() {
  const antwort = await fetch('/vorlage.docx')
  if (!antwort.ok) throw new Error('Die Word-Vorlage fehlt. Bitte die Anleitung (README) ansehen.')
  return antwort.arrayBuffer()
}

export async function sichern(datei, name) {
  const url = URL.createObjectURL(datei)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return 'Das Word-Dokument liegt jetzt bei den Downloads.'
}
