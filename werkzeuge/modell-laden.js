// Lädt einmalig das Sprachmodell für das Diktat (ca. 490 MB). Danach läuft die Erkennung ohne Internet.
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { createReadStream, createWriteStream, existsSync, mkdirSync, renameSync, rmSync } from 'node:fs'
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
  // Schon von Hand heruntergeladen und in den Ordner gelegt?
  const lokal = path.join(wurzel, `${NAME}.tar.bz2`)
  let quelle, gesamt = 0
  if (existsSync(lokal)) quelle = createReadStream(lokal)
  else {
    const antwort = await fetch(URL_).catch(() => null)
    if (!antwort?.ok) throw new Error(`Der Download ist hier nicht möglich. Das Diktat fehlt vorerst, alles andere funktioniert.\nSo geht es von Hand: diese Adresse im Browser öffnen und die Datei in den Ordner Berichts-Helfer legen:\n${URL_}`)
    quelle = antwort.body
    gesamt = Number(antwort.headers.get('content-length'))
  }
  const hash = createHash('sha256')
  const datei = createWriteStream(path.join(tmp, 'modell.tar.bz2'))
  let geladen = 0, gemeldet = 0
  for await (const teil of quelle) {
    hash.update(teil)
    if (!datei.write(teil)) await new Promise(r => datei.once('drain', r))
    geladen += teil.length
    const prozent = gesamt ? Math.floor(geladen / gesamt * 10) * 10 : 0
    if (prozent > gemeldet) console.log(`  ${gemeldet = prozent} %`)
  }
  await new Promise((r, f) => datei.end(e => e ? f(e) : r()))
  if (hash.digest('hex') !== SHA256) throw new Error('Die Datei ist beschädigt. Bitte noch einmal versuchen.')
  console.log('Wird entpackt ...')
  const befehl = process.platform === 'win32' ? path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe') : 'tar'
  const tar = spawnSync(befehl, ['-xjf', 'modell.tar.bz2'], { cwd: tmp, stdio: 'inherit' })
  if (tar.status !== 0) throw new Error('Entpacken fehlgeschlagen.')
  renameSync(path.join(tmp, NAME), ziel)
  console.log('Fertig.')
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
} finally {
  rmSync(tmp, { recursive: true, force: true })
}
