import { binlik } from '../lib/sayi.js'
import { claimDaily, getStats, seviye } from '../lib/stats.js'

export default {
  name: 'günlük',
  aliases: ['gunluk', 'daily'],
  description: 'Günde bir kez XP ödülü — her gün üst üste alırsan büyür',
  usage: '.günlük',
  details: [
    'Günde bir kez XP verir; gün Türkiye saatiyle 00:00\'da yenilenir.',
    'Üst üste her gün alırsan ödül büyür: 1. gün 20, 2. gün 25 … 7. günden itibaren 50 XP.',
    'Bir gün kaçırırsan seri 1\'den başlar. Seri her grupta ayrı tutulur.',
  ],
  category: 'ekonomi',
  ownerOnly: false,

  async execute({ sock, msg, from, sender }) {
    const once = getStats(from, sender).xp
    const sonuc = claimDaily({ chatJid: from, userJid: sender })

    if (!sonuc) {
      await sock.sendMessage(from, { text: '🎁 Günlük ödül şu an kullanılamıyor.' }, { quoted: msg })
      return
    }

    if (!sonuc.alindi) {
      await sock.sendMessage(
        from,
        {
          text: [
            '🎁 Bugünkü ödülünü zaten aldın.',
            `🔥 Seri: ${sonuc.seri} gün  •  Yarın: +${binlik(sonuc.yarin)} XP`,
          ].join('\n'),
        },
        { quoted: msg },
      )
      return
    }

    const lines = [
      `🎁 *+${binlik(sonuc.miktar)} XP*`,
      `🔥 Seri: ${sonuc.seri} gün`,
    ]

    const yeniSeviye = seviye(once + sonuc.miktar)
    if (yeniSeviye > seviye(once)) lines.push(`🆙 Seviye ${yeniSeviye} oldun!`)

    lines.push('', 'Yarın da gel, seri bozulmasın.')

    await sock.sendMessage(from, { text: lines.join('\n') }, { quoted: msg })
  },
}
