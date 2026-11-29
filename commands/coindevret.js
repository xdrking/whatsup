import { ambargoMesaji } from '../lib/devlet.js'
import { requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import { botHesabiMi, coinDevret } from '../lib/stats.js'
import { mentionOf, resolveTargets } from '../lib/target.js'
import logger from '../lib/logger.js'
import { etiketSirasi } from './devret.js'
import { t } from '../lib/dil.js'

const KULLANIM = t('Kullanım: `.coindevret @kişi <adet>`\nÖrnek: `.coindevret @ali 5`', 'Usage: `.cointransfer @user <amount>`\nExample: `.cointransfer @ali 5`')

export default {
  name: 'coindevret',
  aliases: ['coingönder', 'coingonder', 'cointransfer'],
  en: 'cointransfer',
  description: t('Kendi coininden başkasına gönderir', 'Send some of your coins to someone'),
  usage: t('.coindevret @kişi <adet>  —  bir mesajı yanıtlayarak .coindevret <adet>', '.cointransfer @user <amount>  —  replying to a message .cointransfer <amount>'),
  details: t([
    'Örnek: `.coindevret @ali 5` — senden 5 coin düşer, Ali\'ye 5 coin geçer.',
    'Kredi borcun ya da eksi cüzdanın varken coin gönderilemez. Bota coin gönderilmez.',
  ], [
    'Example: `.cointransfer @ali 5` — 5 coins leave you, Ali gets 5 coins.',
    'You can\'t send coins with a loan or a negative wallet. Coins can\'t be sent to the bot.',
  ]),
  category: 'ekonomi',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, args, text, from, sender, parsed, isOwner }) {
    const yaz = (metin, mentions = []) => sock.sendMessage(from, { text: metin, mentions }, { quoted: msg })

    try {
      const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
      if (!metadata) return

      const adet = Number(args.find((a) => /^\d+$/.test(a)))
      // `args` verilmez: adet 8+ haneliyse elle yazılmış numara sanılırdı.
      const etiketler = etiketSirasi(text, resolveTargets({ ...parsed, quoted: null }, { limit: 3 }))
      if (etiketler.length >= 2 && !isOwner) return await yaz(t('❌ Yalnızca kendi coinini gönderebilirsin.', '❌ You can only send your own coins.'))

      const [hedefHam] = etiketler.length ? etiketler.slice(-1) : resolveTargets(parsed)
      if (etiketler.length > 2 || !hedefHam || !Number.isSafeInteger(adet) || adet <= 0) return await yaz(KULLANIM)

      // Sahip `.coindevret @a @b <adet>` ile a'nın coinini b'ye taşır (`.devret` gibi), bot da a olabilir.
      const hedef = uyeKimligiBul(metadata, hedefHam)
      const kaynak = etiketler.length === 2 ? uyeKimligiBul(metadata, etiketler[0]) : sender
      if (!hedef || !kaynak) return await yaz(t('❌ Bu kişi grupta bulunamadı.', '❌ That person is not in the group.'))
      if (hedef === kaynak) return await yaz(t('❌ Aynı kişiye coin gönderilemez.', '❌ Coins can\'t be sent to the same person.'))
      // Sonuç mesajı iki bakiyeyi de yazar, botunki gizlidir; sahip görebilir.
      if (botHesabiMi(hedef) && !isOwner) return await yaz(t('🤖 Bota coin gönderilemez.', '🤖 Coins can\'t be sent to the bot.'))

      const s = coinDevret({ chatJid: from, kaynak, hedef, adet, sahipDevri: isOwner && kaynak !== sender })
      if (!s) return await yaz(t('❌ Coin şu an gönderilemiyor.', '❌ Coins can\'t be sent right now.'))
      if (s.ambargo) return await yaz(ambargoMesaji(s.ambargo))
      if (s.borclu) return await yaz(t('💳 Kredi borcun ya da eksi cüzdanın varken coin gönderilemez.', '💳 You can\'t send coins with a loan or a negative wallet.'))
      if (s.yetersiz) {
        return await yaz(
          kaynak === sender ? t(`❌ O kadar coinin yok. Coinin: ${s.bakiye}`, `❌ You don\'t have that many coins. You have: ${s.bakiye}`) : t(`❌ ${mentionOf(kaynak)} kişisinde o kadar coin yok. Coini: ${s.bakiye}`, `❌ ${mentionOf(kaynak)} doesn\'t have that many coins. They have: ${s.bakiye}`),
          [kaynak],
        )
      }

      await yaz(
        [
          t(`🪙 ${mentionOf(kaynak)} → ${mentionOf(hedef)}: *${adet} coin*`, `🪙 ${mentionOf(kaynak)} → ${mentionOf(hedef)}: *${adet} coins*`),
          t(`${mentionOf(kaynak)}: ${s.kaynakBakiye} coin`, `${mentionOf(kaynak)}: ${s.kaynakBakiye} coins`),
          t(`${mentionOf(hedef)}: ${s.hedefBakiye} coin`, `${mentionOf(hedef)}: ${s.hedefBakiye} coins`),
        ].join('\n'),
        [kaynak, hedef],
      )
    } catch (err) {
      logger.error({ err, from }, t('.coindevret başarısız', '.coindevret failed'))
      await yaz(t('❌ Bir şeyler ters gitti.', '❌ Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.coindevret hata mesajı gönderilemedi', '.coindevret could not send error message')),
      )
    }
  },
}
