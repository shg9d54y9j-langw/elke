// Lädt einmalig das Sprachmodell für das Diktat (ca. 490 MB). Danach läuft die Erkennung ohne Internet.
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { createWriteStream, existsSync, mkdirSync, renameSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const NAME = 'sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8'
const URL_ = `https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/${NAME}.tar.bz2`
const SHA256 = '45894326b0394a80b928be7f80dad937e94275acd0ebbd8de356c95f4d539f9d'
const wurzel = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const ziel = path.join(wurzel, 'modell')

if (existsSync(ziel)) {
  console.log('Das Sprachmodell ist bereits vorhanden.')
  process.exit(0)
}
const tmp = path.join(wurzel, 'modell-download')
rmSync(tmp, { recursive: true, force: true })
mkdirSync(tmp)
try {
  console.log('Das Sprachmodell für das Diktat wird geladen. Das passiert nur einmal.')
  const antwort = await fetch(URL_)
  if (!antwort.ok) throw new Error(`Download fehlgeschlagen (${antwort.status})`)
  const gesamt = Number(antwort.headers.get('content-length'))
  const hash = createHash('sha256')
  const datei = createWriteStream(path.join(tmp, 'modell.tar.bz2'))
  let geladen = 0, gemeldet = 0
  for await (const teil of antwort.body) {
    hash.update(teil)
    if (!datei.write(teil)) await new Promise(r => datei.once('drain', r))
    geladen += teil.length
    const prozent = gesamt ? Math.floor(geladen / gesamt * 10) * 10 : 0
    if (prozent > gemeldet) console.log(`  ${gemeldet = prozent} %`)
  }
  await new Promise((r, f) => datei.end(e => e ? f(e) : r()))
  if (hash.digest('hex') !== SHA256) throw new Error('Die Datei ist beschädigt. Bitte noch einmal versuchen.')
  console.log('Wird entpackt ...')
  const tar = spawnSync('tar', ['-xjf', 'modell.tar.bz2'], { cwd: tmp, stdio: 'inherit' })
  if (tar.status !== 0) throw new Error('Entpacken fehlgeschlagen.')
  renameSync(path.join(tmp, NAME), ziel)
  console.log('Fertig.')
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
} finally {
  rmSync(tmp, { recursive: true, force: true })
}
