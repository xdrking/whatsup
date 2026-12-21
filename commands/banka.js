import { sulyYaz } from '../lib/kripto.js'
import {
  CEKIM_KESINTI_YUZDESI, oranYaz, VERGI_DILIMLERI,
} from '../lib/banka.js'
import { requireGroup } from '../lib/group.js'
import { miktarCoz } from '../lib/kumar.js'
import { sureYaz } from './cark.js'
import { bankaCek, bankaDurumu, bankaYatir, faizDurumu } from '../lib/stats.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { t, YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)
const ondalik = new Intl.NumberFormat(YEREL, { maximumFractionDigits: 2 })

export default {
  name: 'banka',
  aliases: [],
  en: 'bank',
  description: t('XP\'ni soygun ve vergiden koru, saatlik faiz al', 'Keep your XP safe from robbery and tax, earn hourly interest'),
  usage: t('.banka  —  .banka yatır <miktar|hepsi|yarısı>  —  .banka çek <miktar|hepsi|yarısı>', '.bank  —  .bank deposit <amount|all|half>  —  .bank withdraw <amount|all|half>'),
  details: t([
    `Bankadaki XP soyulamaz ve her saat tüm bakiyeye faiz alır, oranı \`.banka\` gösterir. Yeni yatırılan para tam bir saat durmadan faiz almaz. Faiz \`.banka\` yazınca işlenir, en çok 7 günlük birikir.`,
    'Tutar `50 milyon`, `1,5 milyar`, `50m` ya da `50.000.000` diye yazılabilir: `.banka çek 50 milyon`.',
    `Çekerken %${CEKIM_KESINTI_YUZDESI} kesilir. Bankadaki XP'yle kumar oynanmaz, seviyeye ve \`.top\`'a sayılmaz.`,
    `Cüzdan ve banka birlikte, o günkü ilk mesajında artan oranlı vergilenir: 1 coin değerine kadar vergi yok, en yüksek dilim %${VERGI_DILIMLERI.at(-1).yuzde}.`,
  ], [
    `XP in the bank can't be robbed and earns interest on the whole balance every hour; \`.bank\` shows the rate. Newly deposited money earns interest only after a full hour. Interest is applied when you type \`.bank\`, at most 7 days of it.`,
    'Amounts can be written as `50 million`, `1.5 billion`, `50m` or `50,000,000`: `.bank withdraw 50 million`.',
    `Withdrawals cost ${CEKIM_KESINTI_YUZDESI}%. You can't gamble with banked XP, and it doesn't count for level or \`.top\`.`,
    `Wallet and bank together are taxed progressively with your first message of the day: no tax up to the value of 1 coin, the top bracket is ${VERGI_DILIMLERI.at(-1).yuzde}%.`,
  ]),
  category: 'ekonomi',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const durum = bankaDurumu({ chatJid: from, userJid: sender })
      if (!durum) return await yaz(t('🏦 Banka şu an kapalı, sonra dene.', '🏦 The bank is closed right now, try later.'))

      if (durum.kripto) return await sock.sendMessage(parsed.senderPn || sender,{text:t('🔒 Hesabınız kilitlendi · Kripto-Fidye','🔒 Account locked · Crypto Ransom')+'\n💎 '+sulyYaz(durum.kripto)+' Suly · '+sureYaz(durum.bitis-Date.now())+'\n'+t('.fidyeöde veya .antivirüs','.payransom or .antivirus')})
      const islem = trLower(args[0] || '')

      if (['yatır', 'yatir', 'koy', 'deposit', 'dep', 'put'].includes(islem)) {
        const c = miktarCoz(args[1], durum.xp)
        if (c.hata) return await yaz(`🏦 ${c.hata}`)

        const s = bankaYatir({ chatJid: from, userJid: sender, miktar: c.miktar })
        if (!s) return await yaz(t('🏦 Banka şu an kapalı, sonra dene.', '🏦 The bank is closed right now, try later.'))
        if (s.kripto) return await yaz(t('Hesap kilitli.', 'Account locked.'))
        if (s.yetersiz) return await yaz(t(`🏦 O kadar XP'n yok. Senin XP'n: ${sayi.format(s.xp)}`, `🏦 You don\'t have that much XP. You have: ${sayi.format(s.xp)}`))

        return await yaz([
          ...(s.krediOdeme
            ? [t(`💳 ${sayi.format(s.krediOdeme)} XP kredi borcuna kesildi, kalan borç ${sayi.format(Math.max(0, s.kalanBorc))} XP.`, `💳 ${sayi.format(s.krediOdeme)} XP went to your loan, ${sayi.format(Math.max(0, s.kalanBorc))} XP left to pay.`)]
            : []),
          ...(c.miktar > s.krediOdeme ? [t(`🏦 ${sayi.format(c.miktar - s.krediOdeme)} XP yatırıldı.`, `🏦 ${sayi.format(c.miktar - s.krediOdeme)} XP deposited.`)] : []),
          t(`💰 Hesap: ${sayi.format(s.bakiye)} XP  •  👛 ${t('Cüzdan', 'Wallet')}: ${sayi.format(s.xp)} XP`, `💰 Account: ${sayi.format(s.bakiye)} XP  •  👛 Wallet: ${sayi.format(s.xp)} XP`),
        ].join('\n'))
      }

      if (['çek', 'cek', 'al', 'withdraw', 'with', 'take'].includes(islem)) {
        if (durum.hayalet) return await yaz(t('Hesap bulunamadı.','Account not found.'))
        const c = miktarCoz(args[1], durum.bakiye)
        if (c.hata) return await yaz(`🏦 ${c.hata.replace('Senin XP\'n', 'Hesabın').replace('You have', 'Your account')}`)

        const s = bankaCek({ chatJid: from, userJid: sender, miktar: c.miktar })
        if (!s) return await yaz(t('🏦 Banka şu an kapalı, sonra dene.', '🏦 The bank is closed right now, try later.'))
        if (s.hayalet) return await yaz(t('Hesap bulunamadı.', 'Account not found.'))
        if (s.kilitli) return await yaz(t(`🔒 Bankan fidye yazılımıyla kilitli. ${sayi.format(s.fidye)} XP öde: \`.fidye öde\` ya da ${sureYaz(s.kilitli - Date.now())} bekle.`, `🔒 Your bank is locked by ransomware. Pay ${sayi.format(s.fidye)} XP: \`.ransom pay\` or wait ${sureYaz(s.kilitli - Date.now())}.`))
        if (s.kripto) return await yaz(t('Hesap kilitli.', 'Account locked.'))
        if (s.yetersiz) return await yaz(t(`🏦 Hesabında o kadar yok: ${sayi.format(s.bakiye)} XP`, `🏦 You don\'t have that much in your account: ${sayi.format(s.bakiye)} XP`))

        return await yaz([
          t(`🏦 ${sayi.format(c.miktar)} XP çekildi, kesinti ${sayi.format(s.kesinti)} XP.`, `🏦 ${sayi.format(c.miktar)} XP withdrawn, fee ${sayi.format(s.kesinti)} XP.`),
          ...(s.mantik ? [t(`💣 Sistemine mantık bombası kurulmuş! ${sayi.format(s.mantik)} XP bilinmeyen bir hesaba aktı.`, `💣 Someone planted a logic bomb in your system! ${sayi.format(s.mantik)} XP flowed to an unknown account.`)] : []),
          t(`💰 Hesap: ${sayi.format(s.bakiye)} XP  •  👛 ${t('Cüzdan', 'Wallet')}: ${sayi.format(s.xp)} XP`, `💰 Account: ${sayi.format(s.bakiye)} XP  •  👛 Wallet: ${sayi.format(s.xp)} XP`),
        ].join('\n'))
      }

      const lines = [
        t('🏦 *Banka*', '🏦 *Bank*'),
        '',
        t(`💰 Hesap: ${sayi.format(durum.bakiye)} XP`, `💰 Account: ${sayi.format(durum.bakiye)} XP`),
        t(`👛 ${t('Cüzdan', 'Wallet')}: ${sayi.format(durum.xp)} XP`, `👛 Wallet: ${sayi.format(durum.xp)} XP`),
      ]
      if (durum.faiz) lines.push(t(`${durum.faiz > 0 ? '📈' : '📉'} Yeni faiz: ${durum.faiz > 0 ? '+' : ''}${sayi.format(durum.faiz)} XP`, `${durum.faiz > 0 ? '📈' : '📉'} New interest: ${durum.faiz > 0 ? '+' : ''}${sayi.format(durum.faiz)} XP`))
      lines.push(t(`📈 Saatlik faiz: %${oranYaz(faizDurumu(from).banka)}`, `📈 Hourly interest: ${oranYaz(faizDurumu(from).banka)}%`))
      if (durum.sonVergi) lines.push(t(`💸 Son vergi: ${sayi.format(durum.sonVergi)} XP`, `💸 Last tax: ${sayi.format(durum.sonVergi)} XP`))
      if (durum.borc) lines.push(t(`💳 Kredi borcu: ${sayi.format(durum.borc)} XP`, `💳 Loan debt: ${sayi.format(durum.borc)} XP`))
      lines.push('', t('`.banka yatır 500`  •  `.banka çek 500`', '`.bank deposit 500`  •  `.bank withdraw 500`'))

      await yaz(lines.join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('.banka başarısız', '.banka failed'))
      await yaz(t('🏦 Bir şeyler ters gitti.', '🏦 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.banka hata mesajı gönderilemedi', '.banka could not send error message')),
      )
    }
  },
}
