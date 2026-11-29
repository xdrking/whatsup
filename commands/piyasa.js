import { requireGroup } from '../lib/group.js'
import { OLAY_SAATI, OLAYLAR, piyasaOlayi } from '../lib/olay.js'
import { sureYaz } from './cark.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

export default {
  name: 'piyasa',
  aliases: ['olay', 'piyasaolayı', 'piyasaolayi'],
  en: 'events',
  description: t(`Şu anki piyasa olayını gösterir, ${OLAY_SAATI} saatte bir değişir`, `Shows the current market event, it changes every ${OLAY_SAATI} hours`),
  usage: t('.piyasa', '.events'),
  details: t([
    `Olay her grupta ${OLAY_SAATI} saatte bir değişir (00, 06, 12, 18). Maaş, kira, market, oyun ödülü ve yatırımı etkiler.`,
    `Olaylar: ${OLAYLAR.map((o) => o.ad).join(', ')}.`,
    'Coin kuru ve key fiyatları olaydan etkilenmez.',
  ], [
    `The event changes every ${OLAY_SAATI} hours in each group (00, 06, 12, 18). It affects salaries, rent, the shop, game rewards and investments.`,
    `Events: ${OLAYLAR.map((o) => o.ad).join(', ')}.`,
    'The coin rate and key prices are not affected.',
  ]),
  category: 'ekonomi',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const now = Date.now()
      const olay = piyasaOlayi(from, now)
      const sonraki = piyasaOlayi(from, olay.bitis)
      await yaz([
        t(`🌐 *Piyasa olayı:* ${olay.ad}`, `🌐 *Market event:* ${olay.ad}`),
        olay.aciklama,
        '',
        t(`⏳ Bitişine ${sureYaz(olay.bitis - now)} var.`, `⏳ Ends in ${sureYaz(olay.bitis - now)}.`),
        sonraki.kod === olay.kod ? '' : t('🔮 Sıradaki olay sürpriz.', '🔮 The next event is a surprise.'),
      ].filter(Boolean).join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('.piyasa başarısız', '.piyasa failed'))
      await yaz(t('🌐 Bir şeyler ters gitti.', '🌐 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.piyasa hata mesajı gönderilemedi', '.piyasa could not send error message')),
      )
    }
  },
}
