import { t } from '../lib/dil.js'
export default {
  name: 'coin',
  en: 'flip',
  aliases: ['yazitura', 'yazıtura', 'para', 'coinflip'],
  description: t('Yazı tura atar', 'Flips a coin'),
  usage: t('.coin', '.flip'),
  category: 'eğlence',
  ownerOnly: false,

  async execute({ sock, msg, from }) {
    const sonuc = Math.random() < 0.5 ? t('Yazı', 'Heads') : t('Tura', 'Tails')

    await sock.sendMessage(from, { text: `🪙 *${sonuc}*` }, { quoted: msg })
  },
}
