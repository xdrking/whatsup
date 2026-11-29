import { requireGroup } from '../lib/group.js'
import { btcFiyati, ONDALIK, SATIS_KESINTI, SULY, sulyCoz, sulyDegeri, sulyFiyati, sulyYaz } from '../lib/kripto.js'
import { binlik, xpButcesi } from '../lib/sayi.js'
import { getStats, kriptoAl, kriptoDurumu, kriptoSat } from '../lib/stats.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { HEPSI, t, YEREL } from '../lib/dil.js'

const dolar = new Intl.NumberFormat(YEREL, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const KAPALI = t('🟠 Kripto piyasası şu an kapalı, sonra dene.', '🟠 The crypto market is closed right now, try later.')
const FIYAT_YOK = t('🟠 Bitcoin fiyatı şu an alınamıyor, alım satım yapılamaz. Biraz sonra dene.', '🟠 The Bitcoin price can\'t be fetched right now, no trading. Try again soon.')

/** `.kripto al suly 0.001` → "0.001". Ham metinden okunur: handler "0.001"i binlik sanıp 1 yapardı. */
export function miktarMetni(text) {
  const parcalar = String(text || '').trim().split(/\s+/).slice(1)
  if (SULY.adlar.includes(trLower(parcalar[0] || ''))) parcalar.shift()
  return trLower(parcalar[0] || '')
}

export default {
  name: 'kripto',
  aliases: ['kriptopara', 'crypto'],
  en: 'crypto',
  description: t('Bitcoin fiyatına endeksli Suly al, sat, piyasayı gör', 'Buy and sell Suly, tied to the Bitcoin price, see the market'),
  usage: t('.kripto  —  .kripto al suly <miktar|XP xp|hepsi>  —  .kripto sat suly <miktar|hepsi>', '.crypto  —  .crypto buy suly <amount|XP xp|all>  —  .crypto sell suly <amount|all>'),
  details: t([
    '1 Suly, gerçek Bitcoin\'in anlık dolar fiyatına endekslidir. XP karşılığı coin kuruyla büyür, enflasyonda değerini korur.',
    `Ondalıklı alınır: \`.kripto al suly 12,46\` ya da \`.kripto al suly 0.001\` (en çok ${ONDALIK} basamak).`,
    '`.kripto al suly 1 milyar xp` 1 milyar XP\'nin aldığı kadar küsuratlı Suly alır, `.kripto al suly hepsi` bütün cüzdanla.',
    `\`.kripto sat suly hepsi\` değerin %${100 - SATIS_KESINTI}'ini öder, %${SATIS_KESINTI} hazineye gider. Ödenen XP yanar, satınca geri basılır.`,
    'Suly soyulmaz, `.hacizall` ve bakanlar alamaz. Yalnızca bot sahibinin `.haciz`\'i alabilir. Darbede destek vermeyenin %60\'ı yanar.',
    'Borçluyken alınamaz, elinde Suly varken `.iflas` edilemez.',
  ], [
    '1 Suly is pegged to the live dollar price of real Bitcoin. Its XP value grows with the coin rate, it holds its value through inflation.',
    `It can be bought in fractions: \`.crypto buy suly 12.46\` or \`.crypto buy suly 0.001\` (at most ${ONDALIK} decimals).`,
    '`.crypto buy suly 1 billion xp` buys as much Suly as 1 billion XP gets, `.crypto buy suly all` uses your whole wallet.',
    `\`.crypto sell suly all\` pays ${100 - SATIS_KESINTI}% of the value, ${SATIS_KESINTI}% goes to the treasury. XP paid is burned and printed back when you sell.`,
    'Suly can\'t be robbed, `.seizeall` and ministers can\'t take it. Only the bot owner\'s `.seize` can. In a coup, 60% of non-supporters\' Suly goes to the bot.',
    'You can\'t buy while in debt, and you can\'t go `.bankrupt` while holding Suly.',
  ]),
  category: 'ekonomi',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, text, parsed }) {
    const yaz = (metin) => sock.sendMessage(from, { text: metin }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const islem = trLower(args[0] || '')
      const miktarHam = miktarMetni(text)

      if (['al', 'satınal', 'satinal', 'buy'].includes(islem)) {
        const KULLANIM = t('🟠 Kaç Suly? `.kripto al suly 0,5` ya da XP ile: `.kripto al suly 1 milyar xp`', '🟠 How much Suly? `.crypto buy suly 0.5` or with XP: `.crypto buy suly 1 billion xp`')
        // XP bütçesi `args`'tan okunur ("1 milyar" orada rakamdır), Suly miktarı ham metinden.
        const butce = xpButcesi(args.slice(1), getStats(from, sender).xp)
        if (butce?.hata) return await yaz(KULLANIM)
        const birim = butce ? null : sulyCoz(miktarHam)
        if (!butce && !birim) return await yaz(KULLANIM)

        const fiyat = await btcFiyati()
        if (!fiyat) return await yaz(FIYAT_YOK)

        const s = kriptoAl({ chatJid: from, userJid: sender, ...(butce ? { xpButce: butce.butce } : { birim }), usd: fiyat.usd })
        if (!s) return await yaz(KAPALI)
        if (s.borclu) return await yaz(t('🟠 Borçluyken Suly alamazsın. Önce `.kredi öde`.', '🟠 You can\'t buy Suly while in debt. First `.loan pay`.'))
        if (s.azXp) return await yaz(t('🟠 O para Suly\'nin en küçük biriminin bile altında.', '🟠 That money is below even the smallest unit of Suly.'))
        if (s.yetersiz) return await yaz(t(`🟠 ${binlik(s.ucret)} XP gerekiyor. Senin XP'n: ${binlik(s.xp)}`, `🟠 You need ${binlik(s.ucret)} XP. You have: ${binlik(s.xp)}`))
        return await yaz([
          t(`🟠 *${sulyYaz(s.alinan)} Suly* aldın, ${binlik(s.ucret)} XP ödedin.`, `🟠 You bought *${sulyYaz(s.alinan)} Suly* for ${binlik(s.ucret)} XP.`),
          `₿ 1 Suly = $${dolar.format(fiyat.usd)}`,
          t(`💰 Suly: ${sulyYaz(s.birim)}  •  XP'n: ${binlik(s.xp)}`, `💰 Suly: ${sulyYaz(s.birim)}  •  Your XP: ${binlik(s.xp)}`),
        ].join('\n'))
      }

      if (['sat', 'boz', 'bozdur', 'sell'].includes(islem)) {
        const hepsi = HEPSI.has(miktarHam)
        const birim = hepsi ? null : sulyCoz(miktarHam)
        if (!hepsi && !birim) return await yaz(t('🟠 Kaç Suly? `.kripto sat suly 0,5` ya da `.kripto sat suly hepsi`', '🟠 How much Suly? `.crypto sell suly 0.5` or `.crypto sell suly all`'))

        const fiyat = await btcFiyati()
        if (!fiyat) return await yaz(FIYAT_YOK)

        const s = kriptoSat({ chatJid: from, userJid: sender, birim, usd: fiyat.usd })
        if (!s) return await yaz(KAPALI)
        if (s.yetersiz) return await yaz(t(`🟠 O kadar Suly'n yok: ${sulyYaz(s.birim)}`, `🟠 You don\'t have that much Suly: ${sulyYaz(s.birim)}`))
        return await yaz([
          t(`🟠 *${sulyYaz(s.satilan)} Suly* sattın: +${binlik(s.kazanc)} XP (kesinti ${binlik(s.kesinti)} XP)`, `🟠 You sold *${sulyYaz(s.satilan)} Suly*: +${binlik(s.kazanc)} XP (fee ${binlik(s.kesinti)} XP)`),
          `₿ 1 Suly = $${dolar.format(fiyat.usd)}`,
          t(`💰 Suly: ${sulyYaz(s.birim)}  •  XP'n: ${binlik(s.xp)}`, `💰 Suly: ${sulyYaz(s.birim)}  •  Your XP: ${binlik(s.xp)}`),
        ].join('\n'))
      }

      const fiyat = await btcFiyati()
      const d = kriptoDurumu({ chatJid: from, userJid: sender })
      if (!d) return await yaz(KAPALI)

      const usd = fiyat?.usd ?? d.fiyat?.usd
      const satirlar = [t('🟠 *Kripto Piyasası*', '🟠 *Crypto Market*'), '']
      if (usd) {
        satirlar.push(t(`${SULY.ad} — $${dolar.format(usd)}  •  Alış: 1 Suly = ${binlik(Math.ceil(sulyFiyati(usd, d.alisKur)))} XP  •  Değer: ${binlik(Math.floor(sulyFiyati(usd, d.kur)))} XP`, `${SULY.ad} — $${dolar.format(usd)}  •  Buy: 1 Suly = ${binlik(Math.ceil(sulyFiyati(usd, d.alisKur)))} XP  •  Value: ${binlik(Math.floor(sulyFiyati(usd, d.kur)))} XP`))
        if (!fiyat) satirlar.push(t('_(Bitcoin fiyatı şu an alınamadı, son bilinen fiyat. Alım satım kapalı.)_', '_(The Bitcoin price couldn\'t be fetched, this is the last known price. Trading is closed.)_'))
      } else {
        satirlar.push(t(`${SULY.ad} — fiyat şu an alınamıyor`, `${SULY.ad} — price unavailable right now`))
      }
      satirlar.push(
        '',
        `💰 Suly: ${sulyYaz(d.birim)}${d.birim && usd ? ` ≈ ${binlik(sulyDegeri(d.birim, usd, d.kur))} XP` : ''}  •  ${t('XP\'n', 'Your XP')}: ${binlik(getStats(from, sender).xp)}`,
        '',
        t('Almak için `.kripto al suly <miktar>` (ör. `0,001`)', 'To buy: `.crypto buy suly <amount>` (e.g. `0.001`)'),
        t('Satmak için `.kripto sat suly <miktar|hepsi>`', 'To sell: `.crypto sell suly <amount|all>`'),
      )
      await yaz(satirlar.join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('.kripto başarısız', '.kripto failed'))
      await yaz(t('🟠 Bir şeyler ters gitti.', '🟠 Something went wrong.')).catch((e) => logger.error({ err: e }, t('.kripto hata mesajı gönderilemedi', '.kripto could not send error message')))
    }
  },
}
