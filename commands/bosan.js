import { requireGroup } from '../lib/group.js'
import { NAFAKA_YUZDESI } from '../lib/evlilik.js'
import { binlik } from '../lib/sayi.js'
import { bosan } from '../lib/stats.js'
import { mentionOf } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

export default {
  name: 'boşan',
  aliases: ['bosan', 'boşanma', 'bosanma'],
  en: 'divorce',
  description: t('Evliliği bitirir, nafakayı isteyen öder', 'End your marriage, whoever asks pays alimony'),
  usage: t('.boşan  —  .boşan onay', '.divorce  —  .divorce confirm'),
  details: t([
    `Cüzdan ve bankanın toplamının %${NAFAKA_YUZDESI}'si eşine geçer, önce cüzdandan alınır.`,
    '`.boşan` tutarı gösterir, `.boşan onay` uygular. Açık kredi ya da eksi cüzdanla boşanılamaz.',
  ], [
    `${NAFAKA_YUZDESI}% of your wallet and bank goes to your spouse, taken from the wallet first.`,
    '`.divorce` shows the amount, `.divorce confirm` does it. You can\'t divorce with an open loan or a negative wallet.',
  ]),
  category: 'toplum',
  ownerOnly: false,

  async execute({ sock, msg, args, from, sender, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const s = bosan({ chatJid: from, userJid: sender, onay: ['onay', 'confirm', 'yes'].includes(trLower(args[0] || '')) })
      if (!s) return await yaz(t('⚖️ Mahkeme şu an kapalı, sonra dene.', '⚖️ The court is closed right now, try later.'))
      if (s.kilitli) return await yaz(t('Banka hesabına erişilemiyor.', 'Bank account unavailable.'))
      if (s.bekar) return await yaz(t('💍 Zaten bekârsın.', '💍 You are already single.'))
      if (s.borclu) return await yaz(t('⚖️ Borçluyken boşanamazsın, önce borcunu kapat.', '⚖️ You can\'t divorce while in debt, pay it off first.'))
      if (s.onayGerek) {
        return await yaz(
          t(`⚖️ ${mentionOf(s.es)} kişisine *${binlik(s.nafaka)} XP* nafaka ödersin.\nEminsen: \`.boşan onay\``, `⚖️ You will pay ${mentionOf(s.es)} *${binlik(s.nafaka)} XP* alimony.\nIf you are sure: \`.divorce confirm\``),
          [s.es],
        )
      }

      await yaz(
        [
          t('💔 *BOŞANDINIZ*', '💔 *YOU ARE DIVORCED*'),
          t(`💸 ${mentionOf(s.es)} kişisine ${binlik(s.nafaka)} XP nafaka ödendi.`, `💸 ${binlik(s.nafaka)} XP alimony paid to ${mentionOf(s.es)}.`),
          t(`💰 Cüzdanın: ${binlik(s.xp)} XP`, `💰 Your wallet: ${binlik(s.xp)} XP`),
        ].join('\n'),
        [s.es],
      )
    } catch (err) {
      logger.error({ err, from }, t('.boşan başarısız', '.boşan failed'))
      await yaz(t('⚖️ Bir şeyler ters gitti.', '⚖️ Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.boşan hata mesajı gönderilemedi', '.boşan could not send error message')),
      )
    }
  },
}
