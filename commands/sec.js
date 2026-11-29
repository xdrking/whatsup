import { t } from '../lib/dil.js'
export default {
  name: 'seç',
  en: 'choose',
  aliases: ['sec', 'karar', 'pick'],
  description: t('Yazılan seçeneklerden birini rastgele seçer', 'Picks one of the given options at random'),
  usage: t('.seç pizza | döner | lahmacun', '.choose pizza | burger | tacos'),
  details: t([
    'Seçenekleri `|` ya da virgülle ayır:',
    '`.seç çay, kahve`  •  `.seç sinema | maç | evde kal`',
  ], [
    'Separate the options with `|` or commas:',
    '`.choose tea, coffee`  •  `.choose cinema | match | stay home`',
  ]),
  category: 'eğlence',
  ownerOnly: false,

  async execute({ sock, msg, from, text }) {
    // "|" yoksa virgülle de ayrılabilir: ".seç çay, kahve".
    const ayirici = text.includes('|') ? '|' : ','
    const secenekler = text
      .split(ayirici)
      .map((s) => s.trim())
      .filter(Boolean)

    if (secenekler.length < 2) {
      await sock.sendMessage(
        from,
        { text: t('🎯 En az iki seçenek yaz: `.seç pizza | döner | lahmacun`', '🎯 Give at least two options: `.choose pizza | burger | tacos`') },
        { quoted: msg },
      )
      return
    }

    const secim = secenekler[Math.floor(Math.random() * secenekler.length)]

    await sock.sendMessage(from, { text: t(`🎯 Benim seçimim: *${secim}*`, `🎯 I pick: *${secim}*`) }, { quoted: msg })
  },
}
