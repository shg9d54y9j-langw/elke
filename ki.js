import Anthropic from '@anthropic-ai/sdk'
import { betaJSONSchemaOutputFormat } from '@anthropic-ai/sdk/helpers/beta/json-schema'
import { ANWEISUNG, auftrag } from './web/anweisung.js'

const MODELL = process.env.KI_MODELL || 'claude-opus-5-6'

const FORMAT = betaJSONSchemaOutputFormat({
  type: 'object',
  properties: {
    text: { type: 'string', description: 'Der fertige Berichtstext' },
    rueckfragen: { type: 'array', items: { type: 'string' } },
  },
  required: ['text', 'rueckfragen'],
  additionalProperties: false,
})

export class KiFehler extends Error {}

let client
export function schluesselGeaendert() { client = undefined }

export async function formulieren({ abschnitt, vorgabe, stichworte, bisher }) {
  client ??= new Anthropic({ timeout: 90_000, maxRetries: 2 })
  try {
    const antwort = await client.beta.messages.parse({
      model: MODELL,
      max_tokens: 16000,
      system: ANWEISUNG,
      messages: [{ role: 'user', content: auftrag({ abschnitt, vorgabe, stichworte, bisher }) }],
      output_config: { effort: 'low', format: FORMAT },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    })
    const e = antwort.parsed_output
    if (antwort.stop_reason !== 'end_turn' || typeof e?.text !== 'string' || !e.text.trim()) {
      throw new KiFehler('Dazu konnte kein Text geschrieben werden. Bitte die Stichworte etwas anders formulieren.')
    }
    return { text: e.text.trim(), rueckfragen: (e.rueckfragen ?? []).slice(0, 2) }
  } catch (e) {
    if (e instanceof KiFehler) throw e
    // Nur Art und Status protokollieren, nie Inhalte
    console.error('KI-Fehler:', e?.constructor?.name, e?.status ?? '')
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
      throw new KiFehler('Der KI-Schlüssel wird nicht angenommen. Bitte in den Einstellungen prüfen.')
    }
    if (e instanceof Anthropic.RateLimitError) throw new KiFehler('Gerade ist viel los. Bitte in einer Minute noch einmal versuchen.')
    if (e instanceof Anthropic.APIConnectionError) throw new KiFehler('Keine Verbindung zum Internet. Die Stichworte bleiben erhalten.')
    throw new KiFehler('Das hat nicht geklappt. Die Stichworte bleiben erhalten, bitte noch einmal versuchen.')
  }
}
