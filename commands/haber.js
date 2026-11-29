import { pickRandom } from '../lib/dataset.js'
import logger from '../lib/logger.js'
import { trUpper } from '../lib/turkishWords.js'
import { EN, t } from '../lib/dil.js'

// WhatsApp'ta küçük yazı yok, en yakını üst simge harfler.
const PARODI_ETIKETI = t('ᵖᵃʳᵒᵈⁱʰᵃᵇᵉʳ', 'ᵖᵃʳᵒᵈʸ ⁿᵉʷˢ')

export function haberMetni(haber) {
  return `*${EN ? haber.toUpperCase() : trUpper(haber)}*\n\n${PARODI_ETIKETI}`
}

export default {
  name: 'haber',
  aliases: [],
  en: 'news',
  description: t('Rastgele bir parodi haber verir', 'Gives a random parody news headline'),
  usage: t('.haber', '.news'),
  category: 'eğlence',
  ownerOnly: false,

  async execute({ sock, msg, from }) {
    try {
      const haber = await pickRandom('haberler.json', from)
      if (!haber) {
        await sock.sendMessage(from, { text: t('📰 Haber havuzu şu an boş.', '📰 The news pool is empty right now.') }, { quoted: msg })
        return
      }
      await sock.sendMessage(from, { text: haberMetni(haber) }, { quoted: msg })
    } catch (err) {
      logger.error({ err }, t('.haber gönderilemedi', 'Could not send .news'))
      await sock.sendMessage(from, { text: t('📰 Haber servisi şu an çalışmıyor.', '📰 The news service is not working right now.') }, { quoted: msg })
    }
  },
}
