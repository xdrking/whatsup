import { requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import { binlik } from '../lib/sayi.js'
import { botHesabiMi, tefeciCevap, tefeciDurumu, tefeciOde, tefeciTeklif } from '../lib/stats.js'
import { mentionOf, resolveTargets } from '../lib/target.js'
import { AZAMI_FAIZ, AZAMI_VADE_SAATI, MIN_TEFECI, TEKLIF_SURESI_MS } from '../lib/tefeci.js'
import { trLower } from '../lib/turkishWords.js'
import { sureYaz } from './cark.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

const KAPALI = t('🦈 Tefeci şu an kapalı, sonra dene.', '🦈 The loan shark is out right now, try later.')
const KULLANIM = t('Kullanım: `.tefeci ver @kişi <miktar> <faiz %> <saat>`', 'Usage: `.loanshark lend @user <amount> <interest %> <hours>`')

export default {
  name: 'tefeci',
  aliases: ['tefecilik', 'faizliborç', 'faizliborc'],
  en: 'loanshark',
  description: t('Üyeler birbirine faizli borç verir', 'Members lend each other XP with interest'),
  usage: t('.tefeci  —  .tefeci ver @kişi <miktar> <faiz> <saat>  —  .tefeci kabul|red  —  .tefeci öde <miktar|hepsi>', '.loanshark  —  .loanshark lend @user <amount> <interest> <hours>  —  .loanshark accept|decline  —  .loanshark pay <amount|all>'),
  details: t([
    '`.tefeci ver @kişi 100000 20 12` → 100.000 XP, %20 faizle (120.000 geri), 12 saat vadeli teklif.',
    `Borç alan ${TEKLIF_SURESI_MS / 60_000} dk içinde \`.tefeci kabul\` ya da \`.tefeci red\` yazar, kabulde para geçer.`,
    `Faiz tek seferliktir, en çok %${AZAMI_FAIZ}. Vade 1-${AZAMI_VADE_SAATI} saat. En az ${binlik(MIN_TEFECI)} XP.`,
    'Vade dolunca borç cüzdandan ve bankadan otomatik alınır. Yetmezse kalan borç sonradan gelen paradan kesilir.',
    'Kişinin aynı anda tek tefeci borcu olur. `.devret` tefeci borcundan etkilenmez. Kredi borcu olan borç veremez.',
  ], [
    '`.loanshark lend @user 100000 20 12` → an offer of 100,000 XP at 20% interest (120,000 back), due in 12 hours.',
    `The borrower types \`.loanshark accept\` or \`.loanshark decline\` within ${TEKLIF_SURESI_MS / 60_000} min, the money moves on accept.`,
    `Interest is one-time, at most ${AZAMI_FAIZ}%. Term 1-${AZAMI_VADE_SAATI} hours. At least ${binlik(MIN_TEFECI)} XP.`,
    'When due, the debt is taken automatically from the wallet and bank. If short, the rest is taken from money that comes in later.',
    'A person can owe one loan shark at a time. `.transfer` is not affected by loan-shark debt. Someone with a bank loan can\'t lend.',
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
      const now = Date.now()

      if (['ver', 'teklif', 'borçver', 'borcver', 'lend', 'offer'].includes(islem)) {
        const [hedef] = resolveTargets(parsed)
        const sayilar = args.slice(1).filter((a) => /^\d+$/.test(a)).map(Number)
        const [miktar, faiz, saat] = sayilar.slice(-3)
        if (!hedef || sayilar.length < 3) return await yaz(`🦈 ${KULLANIM}`)

        const borclu = uyeKimligiBul(metadata, hedef)
        if (!borclu) return await yaz(t('❌ Bu kişi grupta bulunamadı.', '❌ That person is not in the group.'))
        if (borclu === sender) return await yaz(t('🦈 Kendine borç veremezsin 🙃', '🦈 You can\'t lend to yourself 🙃'))
        if (botHesabiMi(borclu)) return await yaz(t('🤖 Bot borç almaz.', '🤖 The bot doesn\'t borrow.'))
        if (miktar < MIN_TEFECI) return await yaz(t(`🦈 En az ${binlik(MIN_TEFECI)} XP borç verilir.`, `🦈 The minimum loan is ${binlik(MIN_TEFECI)} XP.`))
        if (faiz > AZAMI_FAIZ) return await yaz(t(`🦈 Faiz en çok %${AZAMI_FAIZ} olabilir.`, `🦈 Interest can be at most ${AZAMI_FAIZ}%.`))
        if (saat < 1 || saat > AZAMI_VADE_SAATI) return await yaz(t(`🦈 Vade 1-${AZAMI_VADE_SAATI} saat olmalı.`, `🦈 The term must be 1-${AZAMI_VADE_SAATI} hours.`))

        const s = tefeciTeklif({ chatJid: from, alacakli: sender, borclu, miktar, faiz, saat, now })
        if (!s) return await yaz(KAPALI)
        if (s.borcVar) return await yaz(t(`🦈 ${mentionOf(borclu)} zaten birine borçlu.`, `🦈 ${mentionOf(borclu)} already owes someone.`), [borclu])
        if (s.teklifVar) return await yaz(t(`🦈 ${mentionOf(borclu)} için bekleyen bir teklif var.`, `🦈 There is already a pending offer for ${mentionOf(borclu)}.`), [borclu])
        if (s.borclu) return await yaz(t('🦈 Kredi borcun ya da eksi bakiyen varken borç veremezsin.', '🦈 You can\'t lend with a bank loan or a negative balance.'))
        if (s.yetersiz) return await yaz(t(`🦈 O kadar XP'n yok. XP'n: ${binlik(s.xp)}`, `🦈 You don\'t have that much XP. Your XP: ${binlik(s.xp)}`))

        return await yaz([
          t(`🦈 ${mentionOf(sender)}, ${mentionOf(borclu)} kişisine borç teklif ediyor:`, `🦈 ${mentionOf(sender)} offers ${mentionOf(borclu)} a loan:`),
          t(`💵 ${binlik(miktar)} XP  •  📈 %${faiz} faiz  •  ⏰ ${saat} saat`, `💵 ${binlik(miktar)} XP  •  📈 ${faiz}% interest  •  ⏰ ${saat} hours`),
          t(`💸 Geri ödenecek: ${binlik(s.borc)} XP`, `💸 To pay back: ${binlik(s.borc)} XP`),
          '',
          t(`${mentionOf(borclu)}: \`.tefeci kabul\` ya da \`.tefeci red\` (${TEKLIF_SURESI_MS / 60_000} dk)`, `${mentionOf(borclu)}: \`.loanshark accept\` or \`.loanshark decline\` (${TEKLIF_SURESI_MS / 60_000} min)`),
        ].join('\n'), [sender, borclu])
      }

      if (['kabul', 'evet', 'red', 'ret', 'hayır', 'hayir', 'accept', 'yes', 'decline', 'no'].includes(islem)) {
        const kabul = ['kabul', 'evet', 'accept', 'yes'].includes(islem)
        const s = tefeciCevap({ chatJid: from, borclu: sender, kabul, now })
        if (!s) return await yaz(KAPALI)
        if (s.yok) return await yaz(t('🦈 Bekleyen bir borç teklifin yok.', '🦈 You have no pending loan offer.'))
        if (s.reddedildi) return await yaz(t(`🦈 ${mentionOf(s.alacakli)}, teklifin reddedildi.`, `🦈 ${mentionOf(s.alacakli)}, your offer was declined.`), [s.alacakli])
        if (s.alacakliYetersiz) return await yaz(t(`🦈 ${mentionOf(s.alacakli)} artık bu parayı veremiyor, teklif düştü.`, `🦈 ${mentionOf(s.alacakli)} can\'t cover this money anymore, the offer fell through.`), [s.alacakli])
        return await yaz([
          t(`🦈 Anlaşma tamam. ${mentionOf(s.alacakli)} → ${mentionOf(sender)}: ${binlik(s.anapara)} XP`, `🦈 Deal done. ${mentionOf(s.alacakli)} → ${mentionOf(sender)}: ${binlik(s.anapara)} XP`),
          t(`💸 Borç: ${binlik(s.borc)} XP  •  ⏰ Vade: ${sureYaz(s.vade - now)}`, `💸 Debt: ${binlik(s.borc)} XP  •  ⏰ Due in: ${sureYaz(s.vade - now)}`),
          `👛 ${t('Cüzdan', 'Wallet')}: ${binlik(s.xp)} XP`,
        ].join('\n'), [s.alacakli, sender])
      }

      if (['öde', 'ode', 'pay'].includes(islem)) {
        const arg = trLower(args[1] || 'hepsi')
        const miktar = ['hepsi', 'tamamı', 'tamami', 'all'].includes(arg) ? null : Number(arg)
        if (miktar !== null && !(Number.isSafeInteger(miktar) && miktar > 0)) {
          return await yaz(t('🦈 Kullanım: `.tefeci öde <miktar|hepsi>`', '🦈 Usage: `.loanshark pay <amount|all>`'))
        }
        const s = tefeciOde({ chatJid: from, borclu: sender, miktar, now })
        if (!s) return await yaz(KAPALI)
        if (s.yok) return await yaz(t('🦈 Tefeci borcun yok.', '🦈 You don\'t owe a loan shark.'))
        if (s.yetersiz) return await yaz(t(`🦈 Cüzdanında yeterli XP yok. XP'n: ${binlik(s.xp)}`, `🦈 Your wallet doesn\'t have enough XP. Your XP: ${binlik(s.xp)}`))
        return await yaz([
          t(`🦈 ${mentionOf(s.alacakli)} kişisine ${binlik(s.odenen)} XP ödendi.`, `🦈 ${binlik(s.odenen)} XP paid to ${mentionOf(s.alacakli)}.`),
          s.kalan > 0 ? t(`💸 Kalan borç: ${binlik(s.kalan)} XP`, `💸 Debt left: ${binlik(s.kalan)} XP`) : t('✅ Borç bitti.', '✅ The debt is paid off.'),
        ].join('\n'), [s.alacakli])
      }

      if (islem) return await yaz(`🦈 ${KULLANIM}`)

      const d = tefeciDurumu({ chatJid: from, userJid: sender, now })
      if (!d) return await yaz(KAPALI)
      const lines = [t('🦈 *Tefeci defterin*', '🦈 *Your loan-shark ledger*'), '']
      const mentions = []
      if (d.borc?.durum === 'acik') {
        const gecikti = d.borc.vade <= now
        lines.push(t(`💸 ${mentionOf(d.borc.alacakli)} kişisine borcun: ${binlik(d.borc.borc)} XP`, `💸 You owe ${mentionOf(d.borc.alacakli)}: ${binlik(d.borc.borc)} XP`))
        lines.push(gecikti ? t('⚠️ Vade geçti, gelen paran borca kesiliyor.', '⚠️ Past due, incoming money is going to the debt.') : t(`⏰ Vadeye ${sureYaz(d.borc.vade - now)}`, `⏰ Due in ${sureYaz(d.borc.vade - now)}`))
        mentions.push(d.borc.alacakli)
      } else if (d.borc?.durum === 'teklif') {
        lines.push(t(`📨 ${mentionOf(d.borc.alacakli)} sana ${binlik(d.borc.anapara)} XP teklif etti (geri: ${binlik(d.borc.borc)}).`, `📨 ${mentionOf(d.borc.alacakli)} offered you ${binlik(d.borc.anapara)} XP (back: ${binlik(d.borc.borc)}).`))
        lines.push(t('`.tefeci kabul` ya da `.tefeci red`', '`.loanshark accept` or `.loanshark decline`'))
        mentions.push(d.borc.alacakli)
      } else {
        lines.push(t('💸 Kimseye borcun yok.', '💸 You don\'t owe anyone.'))
      }
      lines.push('')
      if (d.alacaklar.length) {
        lines.push(t('💰 *Alacakların*', '💰 *Owed to you*'))
        for (const a of d.alacaklar) {
          lines.push(`• ${mentionOf(a.borclu)}: ${binlik(a.borc)} XP${a.vade <= now ? t(' (vadesi geçti)', ' (past due)') : ` (${sureYaz(a.vade - now)})`}`)
          mentions.push(a.borclu)
        }
      } else {
        lines.push(t('💰 Alacağın yok.', '💰 Nobody owes you.'))
      }
      await yaz(lines.join('\n'), mentions)
    } catch (err) {
      logger.error({ err, from }, t('.tefeci başarısız', '.tefeci failed'))
      await yaz(t('🦈 Bir şeyler ters gitti.', '🦈 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.tefeci hata mesajı gönderilemedi', '.tefeci could not send error message')),
      )
    }
  },
}
