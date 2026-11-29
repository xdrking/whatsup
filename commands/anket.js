import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

// WhatsApp'ın anket sınırları: en az 2, en fazla 12 seçenek.
const MIN_SECENEK = 2
const MAX_SECENEK = 12

const KULLANIM = t([
  '📊 Kullanım: `.anket Soru | seçenek 1 | seçenek 2 | ...`',
  `En az ${MIN_SECENEK}, en fazla ${MAX_SECENEK} seçenek.`,
], [
  '📊 Usage: `.poll Question | option 1 | option 2 | ...`',
  `At least ${MIN_SECENEK}, at most ${MAX_SECENEK} options.`,
]).join('\n')

export default {
  name: 'anket',
  en: 'poll',
  aliases: ['oylama', 'vote'],
  description: t('Tek seçimli WhatsApp anketi açar', 'Opens a single-choice WhatsApp poll'),
  usage: t('.anket Soru | seçenek 1 | seçenek 2', '.poll Question | option 1 | option 2'),
  details: t([
    '`.anket Akşam ne yiyelim? | pizza | döner | lahmacun`',
    'İlk parça soru, `|` ile ayrılan diğerleri seçenek.',
    '2-12 seçenek, herkes tek seçim yapar. Oylar WhatsApp\'ın kendi anketinde sayılır.',
  ], [
    '`.poll What should we eat tonight? | pizza | burger | tacos`',
    'The first part is the question, the rest (split by `|`) are options.',
    '2-12 options, everyone picks one. Votes are counted in WhatsApp\'s own poll.',
  ]),
  category: 'grup',
  ownerOnly: false,
  cooldown: 10,

  async execute({ sock, msg, text, from }) {
    const [soru, ...secenekler] = text
      .split('|')
      .map((parca) => parca.trim())
      .filter(Boolean)

    if (!soru || secenekler.length < MIN_SECENEK || secenekler.length > MAX_SECENEK) {
      await sock.sendMessage(from, { text: KULLANIM }, { quoted: msg })
      return
    }

    // Aynı seçenek iki kez yazılırsa oylar ikiye bölünür, anlamsız olur.
    const tekil = new Set(secenekler.map((s) => s.toLocaleLowerCase('tr')))
    if (tekil.size !== secenekler.length) {
      await sock.sendMessage(from, { text: t('📊 Aynı seçenek birden fazla yazılmış.', '📊 The same option was written more than once.') }, { quoted: msg })
      return
    }

    try {
      await sock.sendMessage(from, {
        poll: { name: soru, values: secenekler, selectableCount: 1 },
      })
    } catch (err) {
      logger.error({ err, from }, t('Anket gönderilemedi', 'Could not send poll'))
      await sock.sendMessage(from, { text: t('📊 Anket açılamadı.', '📊 Could not open the poll.') }, { quoted: msg })
    }
  },
}
