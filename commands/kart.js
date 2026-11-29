import { requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import { kartBul, SETLER } from '../lib/kart.js'
import { kartlariOku, kartVer, setOdulu, setTamamla } from '../lib/stats.js'
import { mentionOf, resolveTargets } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { t, YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)

function koleksiyon(sahip, chatJid) {
  return SETLER.flatMap((set, i) => {
    const toplanan = set.kartlar.filter((k) => sahip.get(k.no))
    return [
      '',
      `*${i + 1}. ${set.ad}* (${toplanan.length}/${set.kartlar.length})  •  ${sayi.format(setOdulu(chatJid, set))} XP`,
      ...set.kartlar.map((k) => {
        const adet = sahip.get(k.no)
        return adet ? `${k.no}. ${k.ad}${adet > 1 ? ` x${adet}` : ''}` : `${k.no}. ❔`
      }),
    ]
  })
}

export default {
  name: 'kart',
  aliases: ['kartlar', 'koleksiyon', 'cards'],
  en: 'cards',
  description: t('Key\'lerden çıkan kartları topla, seti bitirip XP al', 'Collect cards from keys, finish a set for XP'),
  usage: t('.kart  —  .kart @kişi  —  .kart ver @kişi <no>  —  .kart tamamla <set no>', '.cards  —  .cards @user  —  .cards give @user <no>  —  .cards complete <set no>'),
  details: t([
    'Kartlar `.market`\'teki random key\'lerden çıkar: Bronz-Gümüş 1. set, Altın-Platin 2. set, Elmas-Efsane 3. set.',
    'Seti bitirince `.kart tamamla 1` ödülü verir, kullanılan kartlardan birer tane gider. Set tekrar toplanabilir.',
    'Takas: `.kart ver @ali 7` kartı verir. Karşılığını `.devret` ile alırsın, bot arada durmaz.',
    '⭐ kartlar nadirdir. Set ödülü key fiyatları gibi kurla büyür, güncel tutar `.kart`\'ta yazar.',
  ], [
    'Cards come from the random keys in `.shop`: Bronze-Silver set 1, Gold-Platinum set 2, Diamond-Legendary set 3.',
    'When a set is finished, `.cards complete 1` pays the reward and one of each card used is removed. A set can be collected again.',
    'Trade: `.cards give @ali 7` gives the card. Get paid back with `.transfer`, the bot doesn\'t sit in between.',
    '⭐ cards are rare. The set reward grows with the rate like key prices, `.cards` shows the current amount.',
  ]),
  category: 'ekonomi',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
      if (!metadata) return

      const islem = trLower(args[0] || '')

      if (['tamamla', 'bitir', 'complete', 'finish'].includes(islem)) {
        const set = SETLER[Number(args[1]) - 1]
        if (!set) return await yaz(t(`🃏 Set numarası yaz: \`.kart tamamla 1\` (1-${SETLER.length})`, `🃏 Write a set number: \`.cards complete 1\` (1-${SETLER.length})`))

        const s = setTamamla({ chatJid: from, userJid: sender, set })
        if (!s) return await yaz(t('🃏 Kartlar şu an okunamıyor, sonra dene.', '🃏 Cards can\'t be read right now, try later.'))
        if (s.eksik) return await yaz(t(`🃏 Eksik kartlar: ${s.eksik.map((k) => k.ad).join(', ')}`, `🃏 Missing cards: ${s.eksik.map((k) => k.ad).join(', ')}`))

        return await yaz(t(`🎉 *${set.ad}* tamamlandı!\n💰 +${sayi.format(s.odul)} XP  •  XP'n: ${sayi.format(s.xp)}`, `🎉 *${set.ad}* completed!\n💰 +${sayi.format(s.odul)} XP  •  Your XP: ${sayi.format(s.xp)}`))
      }

      if (['ver', 'gönder', 'gonder', 'give', 'send'].includes(islem)) {
        const [hedefHam] = resolveTargets(parsed)
        const kart = kartBul(Number(args.slice(1).find((a) => /^\d{1,2}$/.test(a))))
        if (!hedefHam || !kart) return await yaz(t('Kullanım: `.kart ver @kişi <kart no>`', 'Usage: `.cards give @user <card no>`'))

        const hedef = uyeKimligiBul(metadata, hedefHam)
        if (!hedef) return await yaz(t('❌ Bu kişi grupta bulunamadı.', '❌ That person is not in the group.'))
        if (hedef === sender) return await yaz(t('Kendine kart veremezsin 🙃', 'You can\'t give a card to yourself 🙃'))

        const s = kartVer({ chatJid: from, kaynak: sender, hedef, no: kart.no })
        if (!s) return await yaz(t('🃏 Kartlar şu an okunamıyor, sonra dene.', '🃏 Cards can\'t be read right now, try later.'))
        if (s.yok) return await yaz(t(`🃏 Sende ${kart.ad} yok.`, `🃏 You don\'t have ${kart.ad}.`))

        return await yaz(`🃏 ${mentionOf(sender)} → ${mentionOf(hedef)}: *${kart.ad}*`, [sender, hedef])
      }

      const [hedefHam] = resolveTargets(parsed, { limit: 1, includeSender: true })
      const hedef = uyeKimligiBul(metadata, hedefHam) ?? hedefHam
      const sahip = new Map(kartlariOku(from, hedef).map((k) => [k.no, k.adet]))

      await yaz(
        [t(`🃏 *Koleksiyon*  ${mentionOf(hedef)}`, `🃏 *Collection*  ${mentionOf(hedef)}`), ...koleksiyon(sahip, from)].join('\n'),
        [hedef],
      )
    } catch (err) {
      logger.error({ err, from }, t('.kart başarısız', '.kart failed'))
      await yaz(t('🃏 Bir şeyler ters gitti.', '🃏 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.kart hata mesajı gönderilemedi', '.kart could not send error message')),
      )
    }
  },
}
