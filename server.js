import http from 'node:http'
import { readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { formulieren, KiFehler, schluesselGeaendert } from './ki.js'
import { bereit, erkennen } from './diktat.js'

const hier = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT || 4321)
const ENV = path.join(hier, '.env')
const MODELL = path.join(hier, 'modell')
if (existsSync(ENV)) process.loadEnvFile(ENV)

const TYPEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.docx': 'application/octet-stream' }
const schrift = 'node_modules/@fontsource-variable/nunito-sans/files/nunito-sans-latin-wght-normal.woff2'
const EXTRA = { '/': 'web/index.html', '/vorlage.docx': 'vorlage/vorlage.docx', '/jszip.js': 'node_modules/jszip/dist/jszip.min.js', '/schrift.woff2': schrift }
const HOSTS = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`])

function json(res, status, daten) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(daten))
}

async function koerper(req, max) {
  const teile = []
  let groesse = 0
  for await (const t of req) {
    if ((groesse += t.length) > max) throw Object.assign(new Error('Zu groß'), { status: 413 })
    teile.push(t)
  }
  return Buffer.concat(teile)
}

const api = {
  'GET /api/status': async () => ({ ki: Boolean(process.env.ANTHROPIC_API_KEY), diktat: bereit(MODELL) }),

  'POST /api/formulieren': async req => {
    const d = JSON.parse(await koerper(req, 200_000))
    for (const k of ['abschnitt', 'vorgabe', 'stichworte']) {
      if (typeof d[k] !== 'string' || !d[k].trim()) throw Object.assign(new Error('Ungültige Anfrage'), { status: 400 })
    }
    if (!process.env.ANTHROPIC_API_KEY) throw new KiFehler('Die KI ist noch nicht eingerichtet.')
    return formulieren({ ...d, bisher: typeof d.bisher === 'string' ? d.bisher : '' })
  },

  // Ton als 32-Bit-Float, mono, 16 kHz; höchstens rund 10 Minuten
  'POST /api/diktat': async req => {
    if (!bereit(MODELL)) throw Object.assign(new Error('Das Diktat ist noch nicht eingerichtet.'), { status: 503 })
    const b = await koerper(req, 16000 * 4 * 620)
    const ton = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3)))
    return { text: await erkennen(MODELL, ton) }
  },

  'POST /api/schluessel': async req => {
    const { schluessel } = JSON.parse(await koerper(req, 2000))
    if (schluessel !== '' && !/^sk-ant-[\w-]{20,}$/.test(schluessel ?? '')) throw Object.assign(new Error('Das sieht nicht wie ein Schlüssel aus. Er beginnt mit „sk-ant-“.'), { status: 400 })
    const alt = existsSync(ENV) ? await readFile(ENV, 'utf8') : ''
    const zeilen = alt.split('\n').filter(z => z.trim() && !z.startsWith('ANTHROPIC_API_KEY='))
    await writeFile(ENV, [...zeilen, ...(schluessel ? [`ANTHROPIC_API_KEY=${schluessel}`] : []), ''].join('\n'), { mode: 0o600 })
    if (schluessel) process.env.ANTHROPIC_API_KEY = schluessel
    else delete process.env.ANTHROPIC_API_KEY
    schluesselGeaendert()
    return { ok: true }
  },
}

const server = http.createServer(async (req, res) => {
  // Nur diese Website auf diesem Computer darf zugreifen
  const herkunft = req.headers.origin
  if (!HOSTS.has(req.headers.host) || (herkunft && !HOSTS.has(herkunft.replace('http://', '')))) return json(res, 403, { fehler: 'Nicht erlaubt' })
  const pfad = new URL(req.url, 'http://localhost').pathname
  const aktion = api[`${req.method} ${pfad}`]
  if (aktion) {
    try {
      json(res, 200, await aktion(req))
    } catch (e) {
      if (!(e instanceof KiFehler) && !e.status) console.error('Fehler:', pfad, e.name)
      json(res, e.status ?? (e instanceof KiFehler ? 502 : 500), { fehler: e instanceof KiFehler || e.status ? e.message : 'Das hat leider nicht geklappt.' })
    }
    return
  }
  if (req.method !== 'GET') return json(res, 405, { fehler: 'Nicht erlaubt' })
  const datei = EXTRA[pfad] ?? (/^\/[\w-]+\.(js|css|svg)$/.test(pfad) ? `web${pfad}` : null)
  try {
    if (!datei) throw new Error()
    const inhalt = await readFile(path.join(hier, datei))
    res.writeHead(200, {
      'Content-Type': TYPEN[path.extname(datei)],
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'",
    })
    res.end(inhalt)
  } catch {
    json(res, 404, { fehler: 'Nicht gefunden' })
  }
})

function oeffnen(url) {
  // Unter Windows bevorzugt Firefox, sonst den Standardbrowser
  const firefox = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA]
    .filter(Boolean).map(p => path.join(p, 'Mozilla Firefox', 'firefox.exe')).find(p => existsSync(p))
  if (process.platform === 'win32' && firefox) return void spawn(firefox, [url], { stdio: 'ignore', detached: true }).on('error', () => {}).unref()
  const [befehl, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]]
  spawn(befehl, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref()
}

const adresse = `http://localhost:${PORT}`
server.on('error', e => {
  if (e.code !== 'EADDRINUSE') throw e
  console.log('Der Berichts-Helfer läuft bereits.')
  if (process.argv.includes('--oeffnen')) oeffnen(adresse)
})
server.listen(PORT, '127.0.0.1', () => {
  console.log(`Der Berichts-Helfer läuft: ${adresse}\nDieses Fenster bitte offen lassen.`)
  if (process.argv.includes('--oeffnen')) oeffnen(adresse)
})
