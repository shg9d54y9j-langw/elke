import test from 'node:test'
import assert from 'node:assert/strict'
import { ANWEISUNG } from '../web/anweisung.js'

test('Die KI soll sich im fertigen Dokument nie selbst erwähnen', () => {
  assert.match(ANWEISUNG, /Erwähne nie, dass er von einer KI/)
})
