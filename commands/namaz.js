import logger from '../lib/logger.js'
import { getJson } from '../lib/http.js'
import { t, YEREL } from '../lib/dil.js'

// Aladhan: ücretsiz, API key yok. method=13 Diyanet İşleri Başkanlığı hesabıdır.
const VAKIT_URL = 'https://api.aladhan.com/v1/timingsByAddress'
const DIYANET = '13'

// Aladhan tarihi İngilizce verir ("31 Oct 2026"); gösterimde Türkçe kullanılır.
const tarihBicimi = new Intl.DateTimeFormat(YEREL, {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

// Diyanet'te imsak, sabah namazı vaktinin (Fajr) kendisidir. Aladhan'ın ayrıca
// verdiği "Imsak" alanı 10 dk ihtiyat payı eklenmiş haldir, kullanılmaz.
const VAKITLER = [
  ['Fajr', t('İmsak', 'Fajr')],
  ['Sunrise', t('Güneş', 'Sunrise')],
  ['Dhuhr', t('Öğle', 'Dhuhr')],
  ['Asr', t('İkindi', 'Asr')],
  ['Maghrib', t('Akşam', 'Maghrib')],
  ['Isha', t('Yatsı', 'Isha')],
]

export default {
  name: 'namaz',
  en: 'prayer',
  aliases: ['vakit', 'ezan', 'namazvakti', 'prayertimes'],
  description: t('Şehrin bugünkü namaz vakitleri (Diyanet hesabı)', 'Today\'s prayer times for a city (Diyanet method)'),
  usage: t('.namaz İstanbul', '.prayer London'),
  details: t([
    'Örnekler: `.namaz Ankara`  •  `.namaz Kadıköy, İstanbul`  •  `.namaz Berlin`',
    'Vakitler Diyanet hesap yöntemiyle, o şehrin yerel saatine göredir.',
  ], [
    'Examples: `.prayer London`  •  `.prayer Brooklyn, New York`  •  `.prayer Berlin`',
    'Times use the Diyanet calculation method, in the city\'s local time.',
  ]),
  category: 'araç',
  ownerOnly: false,
  // Dış servis: hız sınırına takılmayalım.
  cooldown: 10,

  async execute({ sock, msg, from, text }) {
    const yer = text.trim()
    if (!yer) {
      await sock.sendMessage(from, { text: t('🕌 Hangi şehir? Örnek: `.namaz Bursa`', '🕌 Which city? Example: `.prayer London`') }, { quoted: msg })
      return
    }

    let data
    try {
      const params = new URLSearchParams({ address: yer, method: DIYANET })
      ;({ data } = await getJson(`${VAKIT_URL}?${params}`, { timeoutMs: 10_000 }))
    } catch (err) {
      // Aladhan bulamadığı adres için 400 döner; servis çökmesinden ayrı söylenir.
      if (err.status === 400) {
        await sock.sendMessage(from, { text: t(`🕌 "${yer}" diye bir yer bulamadım.`, `🕌 I could not find a place called "${yer}".`) }, { quoted: msg })
        return
      }
      logger.error({ err, yer }, t('Namaz vakitleri alınamadı', 'Could not fetch prayer times'))
      await sock.sendMessage(from, { text: t('🕌 Namaz vakti servisi şu an cevap vermiyor.', '🕌 The prayer time service is not answering right now.') }, { quoted: msg })
      return
    }

    // Saatler "05:51 (+03)" biçiminde gelebilir; yalnızca saat kısmı gösterilir.
    const saat = (v) => String(data.timings[v] || '').split(' ')[0]
    // timestamp o günün öğlesine denk gelir; UTC ile biçimlemek günü kaydırmaz.
    const tarih = tarihBicimi.format(new Date(Number(data.date.timestamp) * 1000))
    const satirlar = VAKITLER.map(([alan, ad]) => `${ad.padEnd(7, ' ')}  *${saat(alan)}*`)

    await sock.sendMessage(
      from,
      {
        text: [`🕌 *${yer}* — ${tarih}`, '', ...satirlar, '', t('_Diyanet hesabı (Aladhan)_', '_Diyanet method (Aladhan)_')].join('\n'),
      },
      { quoted: msg },
    )
  },
}
