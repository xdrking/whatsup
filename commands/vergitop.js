import { requireGroup } from '../lib/group.js'
import { binlik } from '../lib/sayi.js'
import { vergiSiralama } from '../lib/stats.js'
import { displayName } from '../lib/target.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

export default {
  name: 'vergitop',
  aliases: ['vergisıralama', 'vergisiralama'],
  en: 'taxtop',
  description: t('En çok vergi ödeyenler', 'Top taxpayers'),
  usage: t('.vergitop', '.taxtop'),
  category: 'ekonomi',
  ownerOnly: false,

  async execute({ sock, msg, from, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const liste = vergiSiralama(from)
      if (!liste.length) return await yaz(t('💸 Henüz kimse vergi ödemedi.', '💸 Nobody has paid tax yet.'))

      await yaz(
        [
          t('💸 *En Çok Vergi Ödeyenler*', '💸 *Top Taxpayers*'),
          '',
          ...liste.map((r, i) => `${i + 1}. ${displayName(r.user_jid)} — ${binlik(r.toplam)} XP`),
        ].join('\n'),
      )
    } catch (err) {
      logger.error({ err, from }, t('.vergitop başarısız', '.vergitop failed'))
      await yaz(t('💸 Bir şeyler ters gitti.', '💸 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.vergitop hata mesajı gönderilemedi', '.vergitop could not send error message')),
      )
    }
  },
}
