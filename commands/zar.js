import { t } from '../lib/dil.js'
const YUZLER = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅']

export default {
  name: 'zar',
  en: 'dice',
  aliases: ['zaratt', 'roll'],
  description: t('1-6 arası zar atar', 'Rolls a die (1-6)'),
  usage: t('.zar', '.dice'),
  category: 'eğlence',
  ownerOnly: false,

  async execute({ sock, msg, from }) {
    const sonuc = 1 + Math.floor(Math.random() * 6)

    await sock.sendMessage(
      from,
      { text: `🎲 ${YUZLER[sonuc - 1]}  *${sonuc}*` },
      { quoted: msg },
    )
  },
}
