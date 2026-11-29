import logger from '../lib/logger.js'
import { getJson } from '../lib/http.js'
import { t, YEREL } from '../lib/dil.js'

// Frankfurter: Avrupa Merkez Bankası'nın günlük referans kurları, API key yok.
// Anlık piyasa kuru değildir; iş günlerinde bir kez güncellenir.
const KUR_URL = 'https://api.frankfurter.app/latest'

const PARALAR = {
  USD: { ad: t('Dolar', 'US dollar'), bayrak: '🇺🇸' },
  EUR: { ad: 'Euro', bayrak: '🇪🇺' },
  GBP: { ad: t('Sterlin', 'British pound'), bayrak: '🇬🇧' },
  CHF: { ad: t('İsviçre frangı', 'Swiss franc'), bayrak: '🇨🇭' },
  JPY: { ad: t('Japon yeni', 'Japanese yen'), bayrak: '🇯🇵' },
}

// ".döviz 100 dolar" gibi Türkçe yazımlar da çalışsın.
const ESANLAM = {
  dolar: 'USD', usd: 'USD', euro: 'EUR', avro: 'EUR', eur: 'EUR',
  sterlin: 'GBP', pound: 'GBP', gbp: 'GBP', frank: 'CHF', franc: 'CHF', chf: 'CHF', yen: 'JPY', jpy: 'JPY',
  dollar: 'USD', dollars: 'USD',
}

const tl = new Intl.NumberFormat(YEREL, { minimumFractionDigits: 2, maximumFractionDigits: 4 })
const TL = t('TL', 'TRY')

/** Her para birimi için 1 birimin TL karşılığı. Kurlar EUR tabanlı gelir, TL'ye çevrilir. */
async function tlKurlari() {
  const kodlar = Object.keys(PARALAR).filter((k) => k !== 'EUR')
  const { date, rates } = await getJson(`${KUR_URL}?from=EUR&to=TRY,${kodlar.join(',')}`)

  const kurlar = { EUR: rates.TRY }
  for (const kod of kodlar) kurlar[kod] = rates.TRY / rates[kod]

  return { tarih: date, kurlar }
}

export default {
  name: 'döviz',
  en: 'currency',
  aliases: ['doviz', 'kur', 'dolar', 'euro'],
  description: t('Dolar, euro, sterlin… TL karşılığı; tutar verirsen çevirir', 'Dollar, euro, pound… in Turkish lira; converts an amount if given'),
  usage: t('.döviz  —  .döviz 100 dolar', '.currency  —  .currency 100 dollar'),
  details: t([
    '`.döviz` → başlıca para birimlerinin TL karşılığı.',
    '`.döviz 100 dolar`  •  `.döviz 50 euro`  •  `.döviz 20 sterlin` → TL\'ye çevirir.',
    'Kurlar Avrupa Merkez Bankası\'nın günlük referans kurudur; anlık piyasa kuru değildir.',
  ], [
    '`.currency` → major currencies in Turkish lira (TRY).',
    '`.currency 100 dollar`  •  `.currency 50 euro`  •  `.currency 20 pound` → converts to TRY.',
    'Rates are the European Central Bank\'s daily reference rates, not live market rates.',
  ]),
  category: 'araç',
  ownerOnly: false,
  // Dış servis: hız sınırına takılmayalım.
  cooldown: 10,

  async execute({ sock, msg, from, args }) {
    const tutar = Number.parseFloat((args[0] || '').replace(',', '.'))
    const kod = ESANLAM[(args[1] || '').toLocaleLowerCase('tr')]

    if (args.length && (!Number.isFinite(tutar) || tutar <= 0 || !kod)) {
      await sock.sendMessage(
        from,
        { text: t('💱 Kullanım: `.döviz` ya da `.döviz 100 dolar` (dolar, euro, sterlin, frank, yen)', '💱 Usage: `.currency` or `.currency 100 dollar` (dollar, euro, pound, franc, yen)') },
        { quoted: msg },
      )
      return
    }

    let veri
    try {
      veri = await tlKurlari()
    } catch (err) {
      logger.error({ err }, t('Döviz kurları alınamadı', 'Could not fetch exchange rates'))
      await sock.sendMessage(from, { text: t('💱 Kur servisi şu an cevap vermiyor.', '💱 The exchange rate service is not answering right now.') }, { quoted: msg })
      return
    }

    const kaynak = t(`_${veri.tarih} tarihli ECB kuru_`, `_ECB rate of ${veri.tarih}_`)

    if (kod) {
      const p = PARALAR[kod]
      await sock.sendMessage(
        from,
        { text: `💱 ${p.bayrak} ${tl.format(tutar)} ${kod} = *${tl.format(tutar * veri.kurlar[kod])} ${TL}*\n${kaynak}` },
        { quoted: msg },
      )
      return
    }

    const satirlar = Object.entries(PARALAR).map(
      ([k, p]) => `${p.bayrak} ${p.ad}: *${tl.format(veri.kurlar[k])} ${TL}*`,
    )

    await sock.sendMessage(
      from,
      { text: [t('💱 *Döviz kurları*', '💱 *Exchange rates*'), '', ...satirlar, '', kaynak].join('\n') },
      { quoted: msg },
    )
  },
}
