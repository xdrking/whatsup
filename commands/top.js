import { requireGroup } from '../lib/group.js'
import { getLeaderboard, seviye } from '../lib/stats.js'
import { displayName } from '../lib/target.js'
import { t, YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)
const MADALYA = ['🥇', '🥈', '🥉']
const VARSAYILAN_LIMIT = 10
const MAX_LIMIT = 25

export default {
  name: 'top',
  en: 'top',
  aliases: ['sıralama', 'siralama', 'liderlik', 'leaderboard'],
  description: t('Gruptaki en yüksek XP\'ye sahip kullanıcıları sıralar', 'Ranks the users with the most XP in the group'),
  usage: '.top  —  .top 5',
  details: t([
    '`.top` → ilk 10, `.top 5` → ilk 5 (en fazla 25).',
    'Sıralama XP\'ye göredir ve her grupta ayrıdır.',
  ], [
    '`.top` → top 10, `.top 5` → top 5 (at most 25).',
    'The ranking is by XP and separate per group.',
  ]),
  category: 'istatistik',
  ownerOnly: false,

  async execute({ sock, msg, from, args, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    const istenen = Number.parseInt(args[0], 10)
    const limit = Number.isInteger(istenen) && istenen > 0
      ? Math.min(istenen, MAX_LIMIT)
      : VARSAYILAN_LIMIT

    const sira = getLeaderboard(from, limit)

    if (!sira.length) {
      await sock.sendMessage(
        from,
        { text: t('Henüz XP kaydı yok. Biraz sohbet edin, tablo dolmaya başlar.', 'No XP recorded yet. Chat a bit and the table fills up.') },
        { quoted: msg },
      )
      return
    }

    const lines = sira.map((row, index) => {
      const isaret = MADALYA[index] || `${index + 1}.`
      return `${isaret} ${displayName(row.user_jid)} — ${sayi.format(row.xp)} XP ` +
        `(${t('Sv', 'Lv')} ${seviye(row.xp)})`
    })

    await sock.sendMessage(
      from,
      {
        text: [t(`🏆 *XP Sıralaması* (ilk ${sira.length})`, `🏆 *XP Ranking* (top ${sira.length})`), '', ...lines].join('\n'),
      },
      { quoted: msg },
    )
  },
}
