import { binlik } from '../lib/sayi.js'
import { requireGroup, senderIsAdmin } from '../lib/group.js'
import { piyangoCek } from '../lib/stats.js'
import { mentionOf } from '../lib/target.js'
import logger from '../lib/logger.js'
import { agirlikliSec } from './piyango.js'
import { t } from '../lib/dil.js'

export default {
  name: 'çekiliş',
  aliases: ['cekilis', 'draw'],
  en: 'draw',
  description: t('Piyango çekilişini yapar (grup admini veya bot sahibi)', 'Draws the lottery (group admin or bot owner)'),
  usage: t('.çekiliş', '.draw'),
  category: 'kumar',
  ownerOnly: false,

  async execute({ sock, msg, from, sender, parsed, isOwner }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      // Herkes çekebilseydi havuzun çoğunu yatıran kişi tam o anda çekerdi.
      if (!isOwner && !(await senderIsAdmin(sock, from, sender))) {
        return await yaz(t('🎫 Çekilişi yalnızca grup admini ya da bot sahibi yapabilir.', '🎫 Only a group admin or the bot owner can draw.'))
      }

      const s = piyangoCek({ chatJid: from, sec: agirlikliSec })
      if (!s) return await yaz(t('🎫 Piyango şu an kapalı, sonra dene.', '🎫 The lottery is closed right now, try later.'))
      if (s.yetersiz) return await yaz(t('🎫 Çekiliş için en az 2 kişi bilet almalı.', '🎫 At least 2 people need tickets for a draw.'))

      await yaz(
        [t('🎉 *ÇEKİLİŞ*', '🎉 *DRAW*'), '', t(`🏆 ${mentionOf(s.kazanan)} kazandı: *+${binlik(s.havuz)} XP*`, `🏆 ${mentionOf(s.kazanan)} won: *+${binlik(s.havuz)} XP*`), t(`👥 ${s.kisi} kişi katıldı.`, `👥 ${s.kisi} people took part.`)].join('\n'),
        [s.kazanan],
      )
    } catch (err) {
      logger.error({ err, from }, t('.çekiliş başarısız', '.çekiliş failed'))
      await yaz(t('🎫 Bir şeyler ters gitti.', '🎫 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.çekiliş hata mesajı gönderilemedi', '.çekiliş could not send error message')),
      )
    }
  },
}
