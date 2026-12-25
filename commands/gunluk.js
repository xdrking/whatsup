import { binlik } from '../lib/sayi.js'
import { claimDaily, getStats, seviye } from '../lib/stats.js'
import { t } from '../lib/dil.js'

export default {
  name: 'günlük',
  en: 'daily',
  aliases: ['gunluk'],
  description: t('Günde bir kez XP ödülü — her gün üst üste alırsan büyür', 'XP reward once a day — grows if you claim it every day'),
  usage: t('.günlük', '.daily'),
  details: t([
    'Günde bir kez XP verir; gün Türkiye saatiyle 00:00\'da yenilenir.',
    'Üst üste her gün alırsan ödül 7. güne kadar büyür; yeni grupta 30-50 XP, grup reborn gördükçe büyür.',
    'Bir gün kaçırırsan seri 1\'den başlar. Seri her grupta ayrı tutulur.',
  ], [
    'Gives XP once a day; the day resets at 00:00 Turkey time.',
    'Claim it every day and the reward grows until day 7; 30-50 XP in a new group, bigger after each reborn.',
    'Miss a day and the streak starts again from 1. Streaks are separate per group.',
  ]),
  category: 'ekonomi',
  ownerOnly: false,

  async execute({ sock, msg, from, sender }) {
    const once = getStats(from, sender).xp
    const sonuc = claimDaily({ chatJid: from, userJid: sender })

    if (!sonuc) {
      await sock.sendMessage(from, { text: t('🎁 Günlük ödül şu an kullanılamıyor.', '🎁 The daily reward is not available right now.') }, { quoted: msg })
      return
    }

    if (!sonuc.alindi) {
      await sock.sendMessage(
        from,
        {
          text: [
            t('🎁 Bugünkü ödülünü zaten aldın.', '🎁 You already claimed today\'s reward.'),
            t(`🔥 Seri: ${sonuc.seri} gün  •  Yarın: +${binlik(sonuc.yarin)} XP`, `🔥 Streak: ${sonuc.seri} days  •  Tomorrow: +${binlik(sonuc.yarin)} XP`),
          ].join('\n'),
        },
        { quoted: msg },
      )
      return
    }

    const lines = [
      `🎁 *+${binlik(sonuc.miktar)} XP*`,
      t(`🔥 Seri: ${sonuc.seri} gün`, `🔥 Streak: ${sonuc.seri} days`),
    ]

    const yeniSeviye = seviye(once + sonuc.miktar)
    if (yeniSeviye > seviye(once)) lines.push(t(`🆙 Seviye ${yeniSeviye} oldun!`, `🆙 You reached level ${yeniSeviye}!`))

    lines.push('', t('Yarın da gel, seri bozulmasın.', 'Come back tomorrow to keep the streak.'))

    await sock.sendMessage(from, { text: lines.join('\n') }, { quoted: msg })
  },
}
