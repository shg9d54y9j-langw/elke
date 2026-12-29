import test from 'node:test'
import assert from 'node:assert/strict'
import { namensteile, verbergen } from '../web/namen.js'
import { teilen } from '../diktat.js'

const NAMEN = ['Anna', 'Muster-Lang', 'Mag. Eva Probe', 'Lukas 2019, Mia (2021)']

test('Namen, Genitiv, Kleinschreibung und Doppelnamen verschwinden und kommen zurück', () => {
  const ein = 'Anna Muster-Lang war motiviert. Annas Sohn lukas, Frau MUSTER, Eva Probe.'
  const { text, einsetzen } = verbergen(ein, NAMEN)
  assert.doesNotMatch(text, /anna|muster|lang|lukas|eva|probe/i)
  assert.equal(einsetzen(text), ein)
})

test('Gewöhnliche Wörter, die auch Namen sind, bleiben nach dem Einsetzen unverändert', () => {
  const ein = 'Sie war lange krank, drei Jahre lang. Frau Lang kam pünktlich.'
  const { text, einsetzen } = verbergen(ein, NAMEN)
  assert.match(text, /lange krank/)
  assert.equal(einsetzen(text), ein)
})

test('SV-Nummer, Telefon und E-Mail werden ersetzt, Kursnummern und Daten nicht', () => {
  const { text } = verbergen('1234 010190, +43 664 1234567, 05572 123456, a.b@test.at, M 843329 am 01.03.2026, 20 Stunden', [])
  assert.doesNotMatch(text, /010190|1234567|123456|test\.at/)
  assert.match(text, /M 843329 am 01\.03\.2026, 20 Stunden/)
})

test('Titel und Jahreszahlen sind keine Namen', () => {
  assert.deepEqual(namensteile(['Mag. Eva Probe', 'Mia 2021']).sort(), ['Eva', 'Mia', 'Probe'])
})

test('Lange Aufnahmen werden vollständig geteilt', () => {
  const ton = new Float32Array(16000 * 95).fill(0.1)
  const teile = teilen(ton)
  assert.ok(teile.every(t => t.length <= 16000 * 30))
  assert.equal(teile.reduce((n, t) => n + t.length, 0), ton.length)
})

test('Nicht eingetragene Namen nach einer Anrede werden ersetzt', () => {
  const ein = 'Gespräch mit Frau Berger und Herrn Dr. Huber-Moser, Frau und Mann'
  const { text, einsetzen } = verbergen(ein, [])
  assert.doesNotMatch(text, /Berger|Huber|Moser/)
  assert.match(text, /Frau und Mann/)
  assert.equal(einsetzen(text), ein)
})
