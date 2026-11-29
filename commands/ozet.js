import { requireGroup } from '../lib/group.js'
import { binlik } from '../lib/sayi.js'
import { haftaOzeti } from '../lib/stats.js'
import { displayName } from '../lib/target.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

const MADALYA = ['🥇', '🥈', '🥉']

export default {
  name: 'özet',
  aliases: ['ozet', 'haftaözeti', 'haftaozeti'],
  en: 'summary',
  description: t('Grubun son 7 gününün özeti', 'Summary of the group\'s last 7 days'),
  usage: t('.özet', '.summary'),
  details: t(['Mesaj sayıları son 7 günün, gece kuşu ve kumar sonuçları tüm zamanların verisidir.'], [
    'Message counts are from the last 7 days, night owl and gambling results are all-time.',
  ]),
  category: 'istatistik',
  cooldown: 30,
  ownerOnly: false,

  async execute({ sock, msg, from, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const o = haftaOzeti({ chatJid: from })
      if (!o) return await yaz(t('📰 Özet şu an çıkarılamıyor, sonra dene.', '📰 The summary can\'t be made right now, try later.'))

      const kisi = displayName

      const lines = [t('📰 *Haftanın Özeti*', '📰 *Weekly Summary*'), '', t(`💬 Son 7 günde ${binlik(o.toplamMesaj)} mesaj`, `💬 ${binlik(o.toplamMesaj)} messages in the last 7 days`)]
      o.yazanlar.forEach((y, i) => lines.push(t(`${MADALYA[i]} ${kisi(y.user_jid)} — ${binlik(y.mesaj)} mesaj`, `${MADALYA[i]} ${kisi(y.user_jid)} — ${binlik(y.mesaj)} messages`)))

      lines.push('')
      if (o.sezonLideri) lines.push(t(`🏆 Sezon lideri: ${kisi(o.sezonLideri.user_jid)}`, `🏆 Season leader: ${kisi(o.sezonLideri.user_jid)}`))
      if (o.baskan) lines.push(t(`🏛️ Başkan: ${kisi(o.baskan)}`, `🏛️ President: ${kisi(o.baskan)}`))
      if (o.hapiste) lines.push(t(`🚔 Hapiste ${o.hapiste} kişi`, `🚔 ${o.hapiste} people in jail`))

      lines.push('', t('*Tüm zamanlar*', '*All time*'))
      if (o.geceKusu) lines.push(t(`🦉 Gece kuşu: ${kisi(o.geceKusu.user_jid)} (${binlik(o.geceKusu.mesaj)} mesaj)`, `🦉 Night owl: ${kisi(o.geceKusu.user_jid)} (${binlik(o.geceKusu.mesaj)} messages)`))
      if (o.kumarKazanan) lines.push(t(`🎰 Kumarın kralı: ${kisi(o.kumarKazanan.user_jid)} (+${binlik(o.kumarKazanan.net)} XP)`, `🎰 King of gambling: ${kisi(o.kumarKazanan.user_jid)} (+${binlik(o.kumarKazanan.net)} XP)`))
      if (o.kumarKaybeden) lines.push(t(`🪦 Kumarın kurbanı: ${kisi(o.kumarKaybeden.user_jid)} (${binlik(o.kumarKaybeden.net)} XP)`, `🪦 Victim of gambling: ${kisi(o.kumarKaybeden.user_jid)} (${binlik(o.kumarKaybeden.net)} XP)`))

      await yaz(lines.join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('.özet başarısız', '.özet failed'))
      await yaz(t('📰 Bir şeyler ters gitti.', '📰 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.özet hata mesajı gönderilemedi', '.özet could not send error message')),
      )
    }
  },
}
