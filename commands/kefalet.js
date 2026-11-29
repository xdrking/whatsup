import { requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import { binlik } from '../lib/sayi.js'
import { kefaletOde } from '../lib/stats.js'
import { mentionOf, resolveTargets } from '../lib/target.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

export default {
  name: 'kefalet',
  aliases: ['bail'],
  en: 'bail',
  description: t('Kendini ya da bir arkadaşını hapisten çıkarır', 'Get yourself or a friend out of jail'),
  usage: t('.kefalet  —  .kefalet @kişi', '.bail  —  .bail @user'),
  details: t([
    'Tutar, hapse girenin yakalanma anındaki cüzdan ve banka toplamının %20\'sidir, en az 100 XP.',
    'Ödeyenin cüzdanından alınır, botun bankasına gider.',
    'Eşin kefaletini yarı fiyata ödersin.',
  ], [
    'The amount is 20% of the prisoner\'s wallet and bank at the time of arrest, at least 100 XP.',
    'It is taken from the payer\'s wallet and goes to the bot\'s bank.',
    'You pay half price for your spouse.',
  ]),
  category: 'toplum',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
      if (!metadata) return

      const [hedef] = resolveTargets(parsed, { includeSender: true })
      const mahkum = hedef === sender ? sender : uyeKimligiBul(metadata, hedef)
      if (!mahkum) return await yaz(t('❌ Bu kişi grupta bulunamadı.', '❌ That person is not in the group.'))

      const s = kefaletOde({ chatJid: from, odeyen: sender, mahkum })
      if (!s) return await yaz(t('🚔 Adliye şu an kapalı, sonra dene.', '🚔 The courthouse is closed right now, try later.'))
      if (s.yok) return await yaz(t(`🚔 ${mentionOf(mahkum)} hapiste değil.`, `🚔 ${mentionOf(mahkum)} is not in jail.`), [mahkum])
      if (s.yetersiz) return await yaz(t(`🚔 Kefalet ${binlik(s.ucret)} XP, cüzdanında ${binlik(s.xp)} XP var.`, `🚔 Bail is ${binlik(s.ucret)} XP, your wallet has ${binlik(s.xp)} XP.`))

      await yaz(
        [
          t(`🔓 ${mentionOf(mahkum)} serbest!`, `🔓 ${mentionOf(mahkum)} is free!`),
          t(`💸 Kefalet: ${binlik(s.ucret)} XP${s.es ? ' (eş indirimi)' : ''}  •  💰 ${binlik(s.xp)} XP`, `💸 Bail: ${binlik(s.ucret)} XP${s.es ? ' (spouse discount)' : ''}  •  💰 ${binlik(s.xp)} XP`),
        ].join('\n'),
        [mahkum],
      )
    } catch (err) {
      logger.error({ err, from }, t('.kefalet başarısız', '.kefalet failed'))
      await yaz(t('🚔 Bir şeyler ters gitti.', '🚔 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.kefalet hata mesajı gönderilemedi', '.kefalet could not send error message')),
      )
    }
  },
}
