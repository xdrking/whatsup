import { KACIS_CEZA_KATI, KACIS_YUZDESI } from '../lib/banka.js'
import { requireGroup } from '../lib/group.js'
import { HAPIS_SAATI } from '../lib/hapis.js'
import { binlik } from '../lib/sayi.js'
import { vergiKacirPlani } from '../lib/stats.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

function sonDeneme(sonuc, tutar) {
  if (sonuc === 'kacti') return [t(`🕶️ Son denemede ${binlik(tutar)} XP vergiden kaçtın.`, `🕶️ Last time you dodged ${binlik(tutar)} XP of tax.`)]
  if (sonuc === 'yakalandi') return [t(`🚔 Son denemede yakalandın, ${binlik(tutar)} XP ceza ödedin.`, `🚔 Last time you got caught and paid a ${binlik(tutar)} XP fine.`)]
  return []
}

export default {
  name: 'vergikaçır',
  aliases: ['vergikacir', 'vergikaçak', 'vergikacak'],
  en: 'evadetax',
  description: t('Bir sonraki vergini kaçırmayı dener', 'Try to dodge your next tax'),
  usage: t('.vergikaçır', '.evadetax'),
  details: t([
    'Bugünkü vergi ilk mesajında kesildiği için plan bir sonraki vergine işler.',
    `%${KACIS_YUZDESI} şansla hiç ödemezsin. Yakalanırsan verginin ${KACIS_CEZA_KATI} katını öder, ${HAPIS_SAATI} saat hapse girersin.`,
    'Plan iptal edilmez. Sonucu `.vergikaçır` yazınca görürsün.',
  ], [
    'Today\'s tax was already taken with your first message, so the plan applies to your next tax.',
    `With a ${KACIS_YUZDESI}% chance you pay nothing. If caught you pay ${KACIS_CEZA_KATI}x the tax and go to jail for ${HAPIS_SAATI} hours.`,
    'The plan can\'t be cancelled. Type `.evadetax` to see the result.',
  ]),
  category: 'ekonomi',
  ownerOnly: false,

  async execute({ sock, msg, from, sender, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const s = vergiKacirPlani({ chatJid: from, userJid: sender })
      if (!s) return await yaz(t('🕶️ Muhasebeci şu an yok, sonra dene.', '🕶️ The accountant is out, try later.'))

      await yaz([
        ...sonDeneme(s.sonuc, s.tutar),
        s.zatenVar
          ? t('🕶️ Planın zaten hazır, bir sonraki vergide işleyecek.', '🕶️ Your plan is already set, it applies to your next tax.')
          : t(`🕶️ Plan hazır. Bir sonraki vergide %${KACIS_YUZDESI} şansla kaçarsın, yakalanırsan ${KACIS_CEZA_KATI} kat ceza ve ${HAPIS_SAATI} saat hapis.`, `🕶️ Plan set. On your next tax you escape with a ${KACIS_YUZDESI}% chance; if caught, a ${KACIS_CEZA_KATI}x fine and ${HAPIS_SAATI} hours in jail.`),
      ].join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('.vergikaçır başarısız', '.vergikaçır failed'))
      await yaz(t('🕶️ Bir şeyler ters gitti.', '🕶️ Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.vergikaçır hata mesajı gönderilemedi', '.vergikaçır could not send error message')),
      )
    }
  },
}
