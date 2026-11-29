import {
  CEKIM_KESINTI_YUZDESI, oranYaz, VERGI_DILIMLERI,
} from '../lib/banka.js'
import { requireGroup } from '../lib/group.js'
import { miktarCoz } from '../lib/kumar.js'
import { sureYaz } from './cark.js'
import { bankaCek, bankaDurumu, bankaYatir, faizDurumu } from '../lib/stats.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)
const ondalik = new Intl.NumberFormat(YEREL, { maximumFractionDigits: 2 })

export default {
  name: 'banka',
  aliases: ['bank'],
  description: 'XP\'ni soygun ve vergiden koru, saatlik faiz al',
  usage: '.banka  —  .banka yatır <miktar|hepsi|yarısı>  —  .banka çek <miktar|hepsi|yarısı>',
  details: [
    `Bankadaki XP soyulamaz ve her saat tüm bakiyeye faiz alır, oranı \`.banka\` gösterir. Yeni yatırılan para tam bir saat durmadan faiz almaz. Faiz \`.banka\` yazınca işlenir, en çok 7 günlük birikir.`,
    'Tutar `50 milyon`, `1,5 milyar`, `50m` ya da `50.000.000` diye yazılabilir: `.banka çek 50 milyon`.',
    `Çekerken %${CEKIM_KESINTI_YUZDESI} kesilir. Bankadaki XP'yle kumar oynanmaz, seviyeye ve \`.top\`'a sayılmaz.`,
    `Cüzdan ve banka birlikte, o günkü ilk mesajında artan oranlı vergilenir: 1 coin değerine kadar vergi yok, en yüksek dilim %${VERGI_DILIMLERI.at(-1).yuzde}.`,
  ],
  category: 'ekonomi',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const durum = bankaDurumu({ chatJid: from, userJid: sender })
      if (!durum) return await yaz('🏦 Banka şu an kapalı, sonra dene.')

      const islem = trLower(args[0] || '')

      if (['yatır', 'yatir', 'koy'].includes(islem)) {
        const c = miktarCoz(args[1], durum.xp)
        if (c.hata) return await yaz(`🏦 ${c.hata}`)

        const s = bankaYatir({ chatJid: from, userJid: sender, miktar: c.miktar })
        if (!s) return await yaz('🏦 Banka şu an kapalı, sonra dene.')
        if (s.yetersiz) return await yaz(`🏦 O kadar XP'n yok. Senin XP'n: ${sayi.format(s.xp)}`)

        return await yaz([
          ...(s.krediOdeme
            ? [`💳 ${sayi.format(s.krediOdeme)} XP kredi borcuna kesildi, kalan borç ${sayi.format(Math.max(0, s.kalanBorc))} XP.`]
            : []),
          ...(c.miktar > s.krediOdeme ? [`🏦 ${sayi.format(c.miktar - s.krediOdeme)} XP yatırıldı.`] : []),
          `💰 Hesap: ${sayi.format(s.bakiye)} XP  •  👛 Cüzdan: ${sayi.format(s.xp)} XP`,
        ].join('\n'))
      }

      if (['çek', 'cek', 'al'].includes(islem)) {
        const c = miktarCoz(args[1], durum.bakiye)
        if (c.hata) return await yaz(`🏦 ${c.hata.replace('Senin XP\'n', 'Hesabın')}`)

        const s = bankaCek({ chatJid: from, userJid: sender, miktar: c.miktar })
        if (!s) return await yaz('🏦 Banka şu an kapalı, sonra dene.')
        if (s.kilitli) return await yaz(`🔒 Bankan fidye yazılımıyla kilitli. ${sayi.format(s.fidye)} XP öde: \`.fidye öde\` ya da ${sureYaz(s.kilitli - Date.now())} bekle.`)
        if (s.yetersiz) return await yaz(`🏦 Hesabında o kadar yok: ${sayi.format(s.bakiye)} XP`)

        return await yaz([
          `🏦 ${sayi.format(c.miktar)} XP çekildi, kesinti ${sayi.format(s.kesinti)} XP.`,
          ...(s.mantik ? [`💣 Sistemine mantık bombası kurulmuş! ${sayi.format(s.mantik)} XP bilinmeyen bir hesaba aktı.`] : []),
          `💰 Hesap: ${sayi.format(s.bakiye)} XP  •  👛 Cüzdan: ${sayi.format(s.xp)} XP`,
        ].join('\n'))
      }

      const lines = [
        '🏦 *Banka*',
        '',
        `💰 Hesap: ${sayi.format(durum.bakiye)} XP`,
        `👛 Cüzdan: ${sayi.format(durum.xp)} XP`,
      ]
      if (durum.faiz) lines.push(`${durum.faiz > 0 ? '📈' : '📉'} Yeni faiz: ${durum.faiz > 0 ? '+' : ''}${sayi.format(durum.faiz)} XP`)
      lines.push(`📈 Saatlik faiz: %${oranYaz(faizDurumu(from).banka)}`)
      if (durum.sonVergi) lines.push(`💸 Son vergi: ${sayi.format(durum.sonVergi)} XP`)
      if (durum.borc) lines.push(`💳 Kredi borcu: ${sayi.format(durum.borc)} XP`)
      lines.push('', '`.banka yatır 500`  •  `.banka çek 500`')

      await yaz(lines.join('\n'))
    } catch (err) {
      logger.error({ err, from }, '.banka başarısız')
      await yaz('🏦 Bir şeyler ters gitti.').catch((e) =>
        logger.error({ err: e }, '.banka hata mesajı gönderilemedi'),
      )
    }
  },
}
