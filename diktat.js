// Spracherkennung auf diesem Computer. Die Aufnahme wird weder gespeichert noch verschickt.
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'

const RATE = 16000
const require = createRequire(import.meta.url)
let erkenner
let schlange = Promise.resolve()

export function bereit(ordner) { return existsSync(path.join(ordner, 'encoder.int8.onnx')) }

function laden(ordner) {
  if (erkenner) return erkenner
  const { OfflineRecognizer } = require('sherpa-onnx-node')
  const d = n => path.join(ordner, n)
  erkenner = new OfflineRecognizer({
    modelConfig: {
      transducer: { encoder: d('encoder.int8.onnx'), decoder: d('decoder.int8.onnx'), joiner: d('joiner.int8.onnx') },
      tokens: d('tokens.txt'), numThreads: 2, modelType: 'nemo_transducer',
    },
  })
  return erkenner
}

/** Teilt lange Aufnahmen an der leisesten Stelle zwischen 15 und 30 Sekunden. */
export function teilen(ton) {
  const teile = [], fenster = RATE / 10
  let start = 0
  while (ton.length - start > 30 * RATE) {
    let beste = start + 30 * RATE, leiseste = Infinity
    for (let i = start + 15 * RATE; i + fenster <= start + 30 * RATE; i += fenster) {
      let energie = 0
      for (let k = i; k < i + fenster; k++) energie += ton[k] * ton[k]
      if (energie <= leiseste) { leiseste = energie; beste = i + fenster / 2 }
    }
    teile.push(ton.subarray(start, beste))
    start = beste
  }
  teile.push(ton.subarray(start))
  return teile
}

export function erkennen(ordner, ton) {
  const lauf = schlange.then(async () => {
    const e = laden(ordner)
    const texte = []
    for (const teil of teilen(ton)) {
      if (teil.length < RATE / 5) continue
      const s = e.createStream()
      s.acceptWaveform({ samples: teil, sampleRate: RATE })
      await e.decodeAsync(s)
      texte.push(e.getResult(s).text.trim())
    }
    return texte.filter(Boolean).join(' ')
  })
  schlange = lauf.catch(() => {})
  return lauf
}
