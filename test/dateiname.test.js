import test from 'node:test'
import assert from 'node:assert/strict'
import { dateiname } from '../web/themen.js'

const d = { angebot: 'M 843351 Beratung.Betreuung', veranstaltung: 'V 1', svnr: '1234 010190', vorname: 'Anna', nachname: 'Muster' }
const name = art => `843351_V1_1234010190_TNKB_${art}_BBEV_BM_Anna_Muster_DFL`

test('Das Kürzel folgt der Berichtsart', () => {
  assert.equal(dateiname({ ...d, typ: 'Zwischenbericht' }), name('ZB'))
  assert.equal(dateiname({ ...d, typ: 'Kurzbericht' }), name('KB'))
  assert.equal(dateiname(d), name('ART'))
})

test('Auch ein von Hand geänderter Name bekommt das richtige Kürzel', () => {
  assert.equal(dateiname({ typ: 'Kurzbericht', dateiname: `${name('ZB')}_neu` }), `${name('KB')}_neu`)
  assert.equal(dateiname({ typ: 'Kurzbericht', dateiname: 'Mein Bericht' }), 'Mein Bericht')
})
