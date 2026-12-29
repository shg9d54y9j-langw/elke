import test from 'node:test'
import assert from 'node:assert/strict'
import { alsBericht, THEMEN } from '../web/themen.js'

test('Angaben der AMS-Beraterin werden nicht abgefragt und bleiben im Dokument leer', () => {
  const felder = THEMEN.flatMap(t => t.felder.map(f => f.key))
  for (const k of ['amsvereinbarung', 'foerderung']) {
    assert.ok(!felder.includes(k))
    // auch wenn ein älterer Entwurf noch etwas enthält
    assert.equal(alsBericht({ [k]: 'alt' }).text[k], '')
  }
})
