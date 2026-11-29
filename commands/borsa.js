import { HISSELER, hisseBul, hisseKodu, IFLAS_FIYATI, KOMISYON_YUZDESI } from '../lib/borsa.js'
import { requireGroup } from '../lib/group.js'
import { miktarCoz } from '../lib/kumar.js'
import { borsaAl, borsaDurumu, borsaSat } from '../lib/stats.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { t, YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)
const ondalik = new Intl.NumberFormat(YEREL, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const KAPALI = t('📈 Borsa şu an kapalı, sonra dene.', '📈 The stock market is closed right now, try later.')
const KODLAR = HISSELER.map((h) => hisseKodu(h.kod)).join(', ')

function degisim({ fiyat, onceki }) {
  const yuzde = ((fiyat - onceki) / onceki) * 100
  if (Math.abs(yuzde) < 0.05) return '➖'
  return t(`${yuzde > 0 ? '🟢' : '🔴'} %${ondalik.format(Math.abs(yuzde))}`, `${yuzde > 0 ? '🟢' : '🔴'} ${ondalik.format(Math.abs(yuzde))}%`)
}

export default {
  name: 'borsa',
  aliases: ['hisse', 'stock'],
  en: 'stocks',
  description: t('Uydurma hisselerde XP ile al sat yap', 'Buy and sell made-up stocks with XP'),
  usage: t('.borsa  —  .borsa al <hisse> <miktar|hepsi|yarısı>  —  .borsa sat <hisse> <miktar|hepsi|yarısı>', '.stocks  —  .stocks buy <stock> <amount|all|half>  —  .stocks sell <stock> <amount|all|half>'),
  details: t([
    `Hisseler: ${KODLAR}. Her 15 dakika borsada bir gün gibidir: fiyatlar sert oynar, sağdakiler daha da sert.`,
    'Piyasa sakin ya da fırtınalı olabilir, hisseler çoğu zaman birlikte hareket eder, haberler fiyatı sıçratır. Hiçbiri yönü önceden söylemez.',
    'Örnek: `.borsa al kedi 500` 500 XP\'lik alır, `.borsa sat kedi hepsi` tamamını satar.',
    `Alışta ve satışta %${KOMISYON_YUZDESI} komisyon kesilir.`,
    `Fiyatı ${IFLAS_FIYATI} XP'nin altına düşen hisse batar: elindekiler silinir, hisse 100 XP'den yeniden açılır.`,
  ], [
    `Stocks: ${KODLAR}. Every 15 minutes is like a trading day: prices swing hard, the ones on the right even harder.`,
    'The market can be calm or stormy, stocks mostly move together and news makes prices jump. None of it tells you the direction in advance.',
    'Example: `.stocks buy cat 500` buys 500 XP worth, `.stocks sell cat all` sells all of it.',
    `A ${KOMISYON_YUZDESI}% fee is taken when buying and selling.`,
    `A stock that falls below ${IFLAS_FIYATI} XP goes bust: holdings are wiped and it reopens at 100 XP.`,
  ]),
  category: 'ekonomi',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const durum = borsaDurumu({ chatJid: from, userJid: sender })
      if (!durum) return await yaz(KAPALI)

      const islem = trLower(args[0] || '')

      if (['al', 'buy'].includes(islem)) {
        const hisse = hisseBul(args[1])
        if (!hisse) return await yaz(t(`📈 Hisse yaz: ${KODLAR}\nÖrnek: \`.borsa al kedi 500\``, `📈 Write a stock: ${KODLAR}\nExample: \`.stocks buy cat 500\``))

        const c = miktarCoz(args[2], durum.xp)
        if (c.hata) return await yaz(`📈 ${c.hata}`)

        const s = borsaAl({ chatJid: from, userJid: sender, hisse, miktar: c.miktar })
        if (!s) return await yaz(KAPALI)
        if (s.yetersiz) return await yaz(t(`📈 O kadar XP'n yok. Senin XP'n: ${sayi.format(s.xp)}`, `📈 You don\'t have that much XP. You have: ${sayi.format(s.xp)}`))

        return await yaz([
          t(`📈 *${hisse.ad}* alındı: ${sayi.format(c.miktar)} XP`, `📈 Bought *${hisse.ad}*: ${sayi.format(c.miktar)} XP`),
          t(`🏷️ Fiyat: ${ondalik.format(s.fiyat)} XP  •  💸 Komisyon: ${sayi.format(s.komisyon)} XP`, `🏷️ Price: ${ondalik.format(s.fiyat)} XP  •  💸 Fee: ${sayi.format(s.komisyon)} XP`),
          t(`💰 XP'n: ${sayi.format(s.xp)}`, `💰 Your XP: ${sayi.format(s.xp)}`),
        ].join('\n'))
      }

      if (['sat', 'sell'].includes(islem)) {
        const hisse = hisseBul(args[1])
        if (!hisse) return await yaz(t(`📈 Hisse yaz: ${KODLAR}\nÖrnek: \`.borsa sat kedi hepsi\``, `📈 Write a stock: ${KODLAR}\nExample: \`.stocks sell cat all\``))

        const pozisyon = durum.portfoy.find((p) => p.kod === hisse.kod)
        if (!pozisyon) return await yaz(t(`📈 Elinde ${hisse.ad} yok.`, `📈 You don\'t own ${hisse.ad}.`))

        // `hepsi` miktar sınırına takılmasın: değeri 10 XP'nin altına düşen pay da satılabilmeli.
        const hepsi = ['hepsi', 'all'].includes(trLower(args[2] || ''))
        const c = hepsi ? { miktar: null } : miktarCoz(args[2], pozisyon.deger)
        if (c.hata) return await yaz(`📈 ${c.hata.replace('Senin XP\'n', 'Payının değeri').replace('You have', 'Your holding is worth')}`)

        const s = borsaSat({ chatJid: from, userJid: sender, hisse, miktar: c.miktar })
        if (!s) return await yaz(KAPALI)
        if (s.yetersiz) return await yaz(t(`📈 Payının değeri: ${sayi.format(s.deger)} XP`, `📈 Your holding is worth: ${sayi.format(s.deger)} XP`))

        return await yaz([
          t(`📉 *${hisse.ad}* satıldı: ${sayi.format(s.satilan)} XP`, `📉 Sold *${hisse.ad}*: ${sayi.format(s.satilan)} XP`),
          t(`💸 Komisyon: ${sayi.format(s.komisyon)} XP  •  ${s.kar >= 0 ? '🟢 Kâr' : '🔴 Zarar'}: ${sayi.format(Math.abs(s.kar))} XP`, `💸 Fee: ${sayi.format(s.komisyon)} XP  •  ${s.kar >= 0 ? '🟢 Profit' : '🔴 Loss'}: ${sayi.format(Math.abs(s.kar))} XP`),
          t(`💰 XP'n: ${sayi.format(s.xp)}`, `💰 Your XP: ${sayi.format(s.xp)}`),
        ].join('\n'))
      }

      const lines = [
        t('📈 *Borsa*', '📈 *Stock Market*'),
        t(`Piyasa: ${durum.hava}`, `Market: ${durum.hava}`),
        '',
        ...durum.hisseler.map((h) =>
          `${h.ad} (\`${hisseKodu(h.kod)}\`) — ${ondalik.format(h.fiyat)} XP ${degisim(h)}`,
        ),
      ]
      if (durum.haberler.length) {
        lines.push('', t('📰 *Haberler*', '📰 *News*'), ...durum.haberler.map((h) => `• ${h}`))
      }
      if (durum.portfoy.length) {
        lines.push('', t('💼 *Portföyün*', '💼 *Your portfolio*'))
        for (const p of durum.portfoy) {
          lines.push(t(`${p.ad}: ${sayi.format(p.deger)} XP (maliyet ${sayi.format(p.maliyet)})`, `${p.ad}: ${sayi.format(p.deger)} XP (cost ${sayi.format(p.maliyet)})`))
        }
      }
      lines.push('', t(`💰 XP'n: ${sayi.format(durum.xp)}`, `💰 Your XP: ${sayi.format(durum.xp)}`), t('`.borsa al kedi 500`  •  `.borsa sat kedi hepsi`', '`.stocks buy cat 500`  •  `.stocks sell cat all`'))

      await yaz(lines.join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('.borsa başarısız', '.borsa failed'))
      await yaz(t('📈 Bir şeyler ters gitti.', '📈 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.borsa hata mesajı gönderilemedi', '.borsa could not send error message')),
      )
    }
  },
}
