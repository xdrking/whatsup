import { binlik } from '../lib/sayi.js'
import { requireGroup } from '../lib/group.js'
import { gorevTopla } from '../lib/stats.js'
import { t } from '../lib/dil.js'

export default {
  name: 'görev',
  en: 'quests',
  aliases: ['gorev', 'görevler', 'gorevler', 'quest'],
  description: t('Günlük görevleri gösterir, tamamlananların XP\'sini verir', 'Shows the daily quests and pays out the finished ones'),
  usage: t('.görev', '.quests'),
  details: t([
    'Her gün 3 görev çıkar; görevler gün gün değişir, gruptaki herkese aynıdır.',
    'Ödül otomatik gelmez: görevi bitirince `.görev` yazarak alırsın.',
    'Gün Türkiye saatiyle 00:00\'da yenilenir, alınmamış ödül yanar.',
  ], [
    '3 quests a day; they change daily and are the same for everyone in the group.',
    'Rewards are not automatic: type `.quests` after finishing to collect.',
    'The day resets at 00:00 Turkey time; unclaimed rewards are lost.',
  ]),
  category: 'ekonomi',
  ownerOnly: false,

  async execute({ sock, msg, from, sender, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    const s = gorevTopla({ chatJid: from, userJid: sender })
    if (!s) {
      await sock.sendMessage(from, { text: t('📋 Görevler şu an kullanılamıyor.', '📋 Quests are not available right now.') }, { quoted: msg })
      return
    }

    const lines = [
      t('📋 *Günlük Görevler*', '📋 *Daily Quests*'),
      '',
      ...s.gorevler.map(
        (g) => `${g.tamam ? '✅' : '⬜'} ${g.etiket} (${g.sayac}/${g.hedef}) — ${binlik(g.odul)} XP`,
      ),
    ]
    if (s.kazanilan) lines.push('', t(`🎁 *+${binlik(s.kazanilan)} XP* aldın!`, `🎁 You got *+${binlik(s.kazanilan)} XP*!`))

    await sock.sendMessage(from, { text: lines.join('\n') }, { quoted: msg })
  },
}
