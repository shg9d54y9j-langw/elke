// Nimmt auf und lässt den Ton vom eigenen Computer in Text umwandeln.
const RATE = 16000
const HOECHSTENS = 10 * 60 * 1000

export async function aufnehmen({ pegel, ende }) {
  if (!navigator.mediaDevices) throw new Error('Kein Mikrofonzugriff')
  const strom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } })
  const kontext = new AudioContext()
  const messer = kontext.createAnalyser()
  messer.fftSize = 512
  kontext.createMediaStreamSource(strom).connect(messer)
  const werte = new Uint8Array(messer.fftSize)
  let laeuft = true
  const messen = () => {
    if (!laeuft) return
    messer.getByteTimeDomainData(werte)
    pegel(Math.min(1, Math.max(...werte.map(w => Math.abs(w - 128))) / 50))
    requestAnimationFrame(messen)
  }
  messen()

  const recorder = new MediaRecorder(strom)
  const teile = []
  recorder.ondataavailable = e => teile.push(e.data)
  const fertig = new Promise(r => { recorder.onstop = r })
  recorder.start()
  const frist = setTimeout(() => ende(), HOECHSTENS)

  const schliessen = async () => {
    laeuft = false
    clearTimeout(frist)
    if (recorder.state !== 'inactive') recorder.stop()
    await fertig
    strom.getTracks().forEach(t => t.stop())
  }
  return {
    async abbrechen() { await schliessen(); await kontext.close() },
    async text() {
      await schliessen()
      const ton = await kontext.decodeAudioData(await new Blob(teile, { type: recorder.mimeType }).arrayBuffer())
      await kontext.close()
      const um = new OfflineAudioContext(1, Math.ceil(ton.duration * RATE), RATE)
      const quelle = um.createBufferSource()
      quelle.buffer = ton
      quelle.connect(um.destination)
      quelle.start()
      const mono = (await um.startRendering()).getChannelData(0)
      const antwort = await fetch('/api/diktat', { method: 'POST', body: mono })
      const daten = await antwort.json()
      if (!antwort.ok) throw new Error(daten.fehler)
      return daten.text
    },
  }
}
