import { ambargoMesaji } from '../lib/devlet.js'
import { binlik, tutarGecerli } from '../lib/sayi.js'
import { requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import { botHesabiMi, getStats, xpDevret } from '../lib/stats.js'
import { digitsOf, mentionOf, resolveTargets } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

const KULLANIM = t('Kullanım: `.devret @kişi <miktar|hepsi|yarısı>`\nÖrnek: `.devret @ali 100`, `.devret @ali 50 milyon`', 'Usage: `.transfer @someone <amount|all|half>`\nExample: `.transfer @ali 100`, `.transfer @ali 50 million`')
const TUMU = new Set(['hepsi', 'all', 'hep', 'allin', 'tümü', 'tumu'])
const YARISI = new Set(['yarısı', 'yarisi', 'yarı', 'yari', 'half'])

/**
 * Etiketleri metindeki sıraya dizer. `mentionedJid` dizisinin sırası garanti
 * değil; `.devret @a @b 50` için sıra XP'nin yönünü belirler.
 */
export function etiketSirasi(metin, jidler) {
  const konum = (jid) => {
    const i = metin.indexOf(`@${digitsOf(jid)}`)
    return i === -1 ? metin.length : i
  }
  return [...jidler].sort((a, b) => konum(a) - konum(b))
}

export default {
  name: 'devret',
  aliases: ['xpdevret', 'give', 'send'],
  en: 'transfer',
  description: t('Kendi XP\'nden başkasına devreder', 'Transfers your XP to someone else'),
  usage: t('.devret @kişi <miktar|hepsi|yarısı>  —  bir mesajı yanıtlayarak .devret <miktar>', '.transfer @someone <amount|all|half>  —  reply to a message with .transfer <amount>'),
  details: t([
    'Örnek: `.devret @ali 100` — senden 100 XP düşer, Ali\'ye 100 XP geçer.',
    '`.devret @ali hepsi` cüzdanının tamamını, `yarısı` yarısını gönderir. Tutar `50 milyon`, `1,5 milyar`, `50m` diye de yazılabilir.',
    'Yalnızca kendi XP\'ni devredebilirsin. XP her grupta ayrıdır.',
  ], [
    'Example: `.transfer @ali 100` — 100 XP leaves you and goes to Ali.',
    '`.transfer @ali all` sends your whole wallet, `half` sends half. Amounts can also be written as `50 million`, `1.5 billion`, `50m`.',
    'You can only transfer your own XP. XP is separate per group.',
  ]),
  category: 'ekonomi',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, args, text, from, sender, parsed, isOwner }) {
    const yaz = (metin, mentions = []) =>
      sock.sendMessage(from, { text: metin, mentions }, { quoted: msg })

    try {
      const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
      if (!metadata) return

      // `args` verilmez: miktar 8+ haneliyse elle yazılmış numara sanılırdı.
      const etiketler = etiketSirasi(text, resolveTargets({ ...parsed, quoted: null }, { limit: 3 }))

      if (etiketler.length >= 2 && !isOwner) {
        await yaz(t('❌ Yalnızca kendi XP\'ni devredebilirsin.', '❌ You can only transfer your own XP.'))
        return
      }

      const miktarArg = trLower(args.find((a) => /^\d+$/.test(a) || TUMU.has(trLower(a)) || YARISI.has(trLower(a))) ?? '')
      const [hedefHam] = etiketler.length ? etiketler.slice(-1) : resolveTargets(parsed)

      if (etiketler.length > 2 || !hedefHam || !miktarArg) {
        await yaz(KULLANIM)
        return
      }

      // XP, üyenin istatistik anahtarına yazılmalı; gruptan olmayan birine
      // giden XP kaybolur.
      const hedef = uyeKimligiBul(metadata, hedefHam)
      const kaynak = etiketler.length === 2 ? uyeKimligiBul(metadata, etiketler[0]) : sender
      if (!hedef || !kaynak) {
        await yaz(t('❌ Bu kişi grupta bulunamadı.', '❌ That person is not in the group.'))
        return
      }

      if (kaynak === hedef) {
        await yaz(t('❌ Aynı kişiye devir yapılamaz.', '❌ You can\'t transfer to the same person.'))
        return
      }

      // "hepsi" kaynağın o anki cüzdanıdır; arada değişirse xpDevret yetersiz der.
      const cuzdan = () => getStats(from, kaynak).xp
      const miktar = TUMU.has(miktarArg) ? cuzdan()
        : YARISI.has(miktarArg) ? Math.floor(cuzdan() / 2)
          : Number(miktarArg)

      if (!tutarGecerli(miktar) || miktar <= 0) {
        await yaz(/^\d+$/.test(miktarArg) ? KULLANIM : t('❌ Devredecek XP yok.', '❌ There is no XP to transfer.'))
        return
      }

      // Sonuç mesajı iki bakiyeyi de yazar, botunki yalnızca .top'ta görünür.
      if (botHesabiMi(hedef) && !isOwner) {
        await yaz(t('🤖 Bota XP gönderilemez.', '🤖 You can\'t send XP to the bot.'))
        return
      }

      const sonuc = xpDevret({ chatJid: from, kaynak, hedef, miktar, sahipDevri: isOwner && kaynak !== sender })
      if (!sonuc) {
        await yaz(t('❌ XP şu an devredilemiyor.', '❌ XP can\'t be transferred right now.'))
        return
      }

      if (sonuc.ambargo) {
        await yaz(kaynak === sender ? ambargoMesaji(sonuc.ambargo) : t(`🌍 ${mentionOf(kaynak)} ambargoda.`, `🌍 ${mentionOf(kaynak)} is under embargo.`), [kaynak])
        return
      }

      if (sonuc.kredili) {
        await yaz(t('💳 Kredi borcu varken XP devredilemez.', '💳 You can\'t transfer XP while you have a loan.'))
        return
      }

      if (sonuc.yetersiz) {
        await yaz(
          kaynak === sender
            ? t(`❌ O kadar XP'n yok. Senin XP'n: ${binlik(sonuc.xp)}`, `❌ You don\'t have that much XP. You have: ${binlik(sonuc.xp)}`)
            : t(`❌ ${mentionOf(kaynak)} kişisinde o kadar XP yok. XP'si: ${binlik(sonuc.xp)}`, `❌ ${mentionOf(kaynak)} doesn\'t have that much XP. They have: ${binlik(sonuc.xp)}`),
          [kaynak],
        )
        return
      }

      await yaz(
        [
          `🤝 ${mentionOf(kaynak)} → ${mentionOf(hedef)}: *${binlik(miktar)} XP*`,
          `💰 ${mentionOf(kaynak)}: ${binlik(sonuc.kaynakXp)} XP`,
          `💰 ${mentionOf(hedef)}: ${binlik(sonuc.hedefXp)} XP`,
        ].join('\n'),
        [kaynak, hedef],
      )
    } catch (err) {
      logger.error({ err, from }, t('.devret başarısız', '.devret failed'))
      await yaz(t('❌ Bir şeyler ters gitti.', '❌ Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.devret hata mesajı gönderilemedi', '.devret could not send error message')),
      )
    }
  },
}
