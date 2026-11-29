import { AZAMI_DAVA_YUZDESI, DAVA_SURE_DK, MIN_DAVA, MIN_OY } from '../lib/dava.js'
import { requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import { binlik } from '../lib/sayi.js'
import { botHesabiMi, davaAc } from '../lib/stats.js'
import { mentionOf, resolveTargets } from '../lib/target.js'
import { getGame } from '../games/gameManager.js'
import { start } from '../games/dava.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

export default {
  name: 'dava',
  aliases: ['mahkeme', 'sue'],
  en: 'sue',
  description: t('Birini XP için dava et, karar grubun', 'Sue someone for XP, the group decides'),
  usage: t('.dava @kişi <miktar> <sebep>', '.sue @user <amount> <reason>'),
  details: t([
    `Grup ${DAVA_SURE_DK} dk boyunca botun mesajına \`haklı\` ya da \`haksız\` yazar. Taraflar oy veremez, kişi başı tek oy.`,
    'Kaybeden miktarı öder: davacı kaybederse aynı miktarı sanığa verir.',
    `En az ${MIN_OY} oy gerekir, berabere ya da az oyda dava düşer. %5 harç peşin alınır, iade edilmez.`,
    `Miktar en az ${MIN_DAVA} XP, en çok sanığın cüzdanının %${AZAMI_DAVA_YUZDESI}'idir. Borçlular mahkemelik olamaz.`,
  ], [
    `For ${DAVA_SURE_DK} min the group replies \`guilty\` or \`innocent\` to the bot's message. The parties can't vote, one vote per person.`,
    'The loser pays the amount: if the plaintiff loses, they pay the same amount to the defendant.',
    `At least ${MIN_OY} votes are needed; a tie or too few votes drops the case. A 5% court fee is taken up front and not refunded.`,
    `The amount is at least ${MIN_DAVA} XP, at most ${AZAMI_DAVA_YUZDESI}% of the defendant's wallet. People in debt can't go to court.`,
  ]),
  category: 'toplum',
  cooldown: 300,
  ownerOnly: false,

  async execute({ sock, msg, args, from, sender, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
      if (!metadata) return

      // `args` verilmez: miktar 8+ haneliyse elle yazılmış numara sanılırdı.
      const [hedef] = resolveTargets(parsed)
      const miktarArg = args.find((a) => /^\d+$/.test(a))
      const miktar = Number(miktarArg)
      if (!hedef || !Number.isSafeInteger(miktar)) return await yaz(t('Kullanım: `.dava @kişi <miktar> <sebep>`', 'Usage: `.sue @user <amount> <reason>`'))

      const sanik = uyeKimligiBul(metadata, hedef)
      if (!sanik) return await yaz(t('❌ Bu kişi grupta bulunamadı.', '❌ That person is not in the group.'))
      if (sanik === sender) return await yaz(t('Kendini dava edemezsin 🙃', 'You can\'t sue yourself 🙃'))
      if (botHesabiMi(sanik)) return await yaz(t('🤖 Bot dokunulmazlık sahibi.', '🤖 The bot has immunity.'))
      if (miktar < MIN_DAVA) return await yaz(t(`⚖️ En az ${MIN_DAVA} XP'lik dava açılır.`, `⚖️ A case must be at least ${MIN_DAVA} XP.`))
      if (getGame(from)) return await yaz(t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.'))

      const s = davaAc({ chatJid: from, davaci: sender, sanik, miktar })
      if (!s) return await yaz(t('⚖️ Mahkeme şu an kapalı, sonra dene.', '⚖️ The court is closed right now, try later.'))
      if (s.borclu) return await yaz(t(`⚖️ ${mentionOf(s.borclu)} borçlu, dava açılamaz.`, `⚖️ ${mentionOf(s.borclu)} is in debt, no case can be opened.`), [s.borclu])
      if (s.yetersiz) return await yaz(t(`⚖️ Kaybedersen ödeyeceğin miktar ve harç cüzdanında olmalı. XP'n: ${binlik(s.xp)}`, `⚖️ Your wallet must cover the amount you\'d pay if you lose plus the fee. Your XP: ${binlik(s.xp)}`))
      if (s.fazla) return await yaz(t(`⚖️ Bu sanığa en çok ${binlik(s.azami)} XP'lik dava açabilirsin.`, `⚖️ You can sue this defendant for at most ${binlik(s.azami)} XP.`))

      const sebep = args.filter((a) => a !== miktarArg && !a.startsWith('@')).join(' ').slice(0, 150)
      await start({ sock, msg, from, sender, sanik, miktar, harc: s.harc, sebep })
    } catch (err) {
      logger.error({ err, from }, t('.dava başarısız', '.dava failed'))
      await yaz(t('⚖️ Bir şeyler ters gitti.', '⚖️ Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.dava hata mesajı gönderilemedi', '.dava could not send error message')),
      )
    }
  },
}
