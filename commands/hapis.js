import { sureYaz } from './cark.js'
import { requireGroup } from '../lib/group.js'
import { HAPIS_SAATI } from '../lib/hapis.js'
import { binlik } from '../lib/sayi.js'
import { hapistekiler } from '../lib/stats.js'
import { mentionOf } from '../lib/target.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

export default {
  name: 'hapis',
  aliases: ['hapishane', 'cezaevi'],
  en: 'jail',
  description: t('Hapistekileri ve kefaletlerini gösterir', 'Shows who is in jail and their bail'),
  usage: t('.hapis', '.jail'),
  details: t([
    `\`.soygun\`'da yakalanan ${HAPIS_SAATI} saat hapse girer. Hapisteyken soygun, kumar ve \`.çalış\` kapalıdır.`,
    'Süre dolunca kendiliğinden çıkılır, erken çıkmak için `.kefalet`.',
  ], [
    `Anyone caught in \`.rob\` goes to jail for ${HAPIS_SAATI} hours. While in jail, robbery, gambling and \`.work\` are closed.`,
    'You get out when time is up, use `.bail` to leave early.',
  ]),
  category: 'toplum',
  ownerOnly: false,

  async execute({ sock, msg, from, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const liste = hapistekiler(from)
      if (!liste.length) return await yaz(t('🚔 Hapishane boş.', '🚔 The jail is empty.'))

      await yaz(
        [
          t('🚔 *Hapishane*', '🚔 *Jail*'),
          '',
          ...liste.map((h) => t(`⛓️ ${mentionOf(h.user_jid)} — ${sureYaz(h.bitis - Date.now())}, kefalet ${binlik(h.kefalet)} XP`, `⛓️ ${mentionOf(h.user_jid)} — ${sureYaz(h.bitis - Date.now())}, bail ${binlik(h.kefalet)} XP`)),
        ].join('\n'),
        liste.map((h) => h.user_jid),
      )
    } catch (err) {
      logger.error({ err, from }, t('.hapis başarısız', '.hapis failed'))
      await yaz(t('🚔 Bir şeyler ters gitti.', '🚔 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.hapis hata mesajı gönderilemedi', '.hapis could not send error message')),
      )
    }
  },
}
