import { tutarGecerli } from '../lib/sayi.js'
import { requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import { MIN_ODUL, ODUL_KESINTI_YUZDESI } from '../lib/soygun.js'
import { odulKoy, odulListesi } from '../lib/stats.js'
import { mentionOf, resolveTargets } from '../lib/target.js'
import logger from '../lib/logger.js'
import { t, YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)

export default {
  name: 'ödül',
  aliases: ['odul', 'bounty'],
  en: 'bounty',
  description: t('Birinin başına XP koy, onu ilk soyan alır', 'Put XP on someone\'s head, whoever robs them first takes it'),
  usage: t('.ödül @kişi <miktar>  —  .ödül (aranan listesi)', '.bounty @user <amount>  —  .bounty (wanted list)'),
  details: t([
    'Örnek: `.ödül @ali 500` — Ali\'yi ilk başarıyla soyan ödülü de alır.',
    `En az ${MIN_ODUL} XP. Koyarken %${ODUL_KESINTI_YUZDESI}'u kesilir, koyulan XP geri gelmez.`,
    'Aynı kişiye koyulan ödüller birikir. Kalkanı olan kişi soyulamadığı için ödülü de alınamaz.',
  ], [
    'Example: `.bounty @ali 500` — whoever first robs Ali successfully also gets the bounty.',
    `At least ${MIN_ODUL} XP. ${ODUL_KESINTI_YUZDESI}% is taken when placing, placed XP doesn't come back.`,
    'Bounties on the same person add up. Someone with a shield can\'t be robbed, so their bounty can\'t be taken.',
  ]),
  category: 'ekonomi',
  cooldown: 10,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
      if (!metadata) return

      const [hedefHam] = resolveTargets(parsed)
      if (!hedefHam) {
        const liste = odulListesi(from)
        if (!liste.length) return await yaz(t('🎯 Aranan kimse yok. `.ödül @kişi 100` ile başlat.', '🎯 Nobody is wanted. Start with `.bounty @user 100`.'))
        return await yaz(
          [t('🎯 *ARANANLAR*', '🎯 *WANTED*'), '', ...liste.map((o) => `${mentionOf(o.user_jid)} — ${sayi.format(o.xp)} XP`)].join('\n'),
          liste.map((o) => o.user_jid),
        )
      }

      const miktar = Number(args.find((a) => /^\d+$/.test(a)))
      if (!tutarGecerli(miktar) || miktar < MIN_ODUL) {
        return await yaz(t(`Kullanım: \`.ödül @kişi <miktar>\` (en az ${MIN_ODUL} XP)`, `Usage: \`.bounty @user <amount>\` (at least ${MIN_ODUL} XP)`))
      }

      const hedef = uyeKimligiBul(metadata, hedefHam)
      if (!hedef) return await yaz(t('❌ Bu kişi grupta bulunamadı.', '❌ That person is not in the group.'))
      if (hedef === sender) return await yaz(t('Kendi başına ödül koyamazsın 🙃', 'You can\'t put a bounty on yourself 🙃'))

      const s = odulKoy({ chatJid: from, koyan: sender, hedef, miktar })
      if (!s) return await yaz(t('🎯 Şu an ödül koyulamıyor, sonra dene.', '🎯 Bounties can\'t be placed right now, try later.'))
      if (s.yetersiz) return await yaz(t(`🎯 O kadar XP'n yok. Senin XP'n: ${sayi.format(s.xp)}`, `🎯 You don\'t have that much XP. You have: ${sayi.format(s.xp)}`))

      await yaz(
        [
          t(`🎯 ${mentionOf(hedef)} *ARANIYOR*`, `🎯 ${mentionOf(hedef)} is *WANTED*`),
          t(`💰 Başındaki ödül: ${sayi.format(s.havuz)} XP`, `💰 Bounty: ${sayi.format(s.havuz)} XP`),
          t(`💸 Kesinti: ${sayi.format(s.kesinti)} XP  •  Kalan XP'n: ${sayi.format(s.xp)}`, `💸 Fee: ${sayi.format(s.kesinti)} XP  •  Your XP left: ${sayi.format(s.xp)}`),
        ].join('\n'),
        [hedef],
      )
    } catch (err) {
      logger.error({ err, from }, t('.ödül başarısız', '.ödül failed'))
      await yaz(t('🎯 Bir şeyler ters gitti.', '🎯 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.ödül hata mesajı gönderilemedi', '.ödül could not send error message')),
      )
    }
  },
}
