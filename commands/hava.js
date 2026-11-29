import logger from '../lib/logger.js'
import { getJson } from '../lib/http.js'
import { EN, t } from '../lib/dil.js'

// Open-Meteo: ücretsiz, API key istemez.
const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const HAVA_URL = 'https://api.open-meteo.com/v1/forecast'

// WMO hava durumu kodları (Open-Meteo `weather_code`).
const DURUMLAR = [
  [[0], '☀️', t('Açık', 'Clear')],
  [[1, 2], '🌤️', t('Parçalı bulutlu', 'Partly cloudy')],
  [[3], '☁️', t('Kapalı', 'Overcast')],
  [[45, 48], '🌫️', t('Sisli', 'Foggy')],
  [[51, 53, 55, 56, 57], '🌦️', t('Çisenti', 'Drizzle')],
  [[61, 63, 65, 66, 67, 80, 81, 82], '🌧️', t('Yağmurlu', 'Rainy')],
  [[71, 73, 75, 77, 85, 86], '❄️', t('Karlı', 'Snowy')],
  [[95, 96, 99], '⛈️', t('Fırtına', 'Thunderstorm')],
]

function durum(kod) {
  const bulunan = DURUMLAR.find(([kodlar]) => kodlar.includes(kod))
  return bulunan ? { emoji: bulunan[1], ad: bulunan[2] } : { emoji: '🌡️', ad: t('Bilinmiyor', 'Unknown') }
}

/**
 * Şehir adını koordinata çevirir. Aynı adlı küçük köyler ilk sırada
 * gelebildiği için ("Kadıköy" → Yalova'da bir köy) ilk 5 sonuçtan nüfusu en
 * büyük olan seçilir.
 */
async function konumBul(sehir) {
  const url = `${GEO_URL}?${new URLSearchParams({ name: sehir, count: '5', language: EN ? 'en' : 'tr' })}`
  const { results } = await getJson(url)
  if (!results?.length) return null

  return results.reduce((en, r) => ((r.population || 0) > (en.population || 0) ? r : en))
}

export default {
  name: 'hava',
  en: 'weather',
  aliases: ['havadurumu'],
  description: t('Şehrin anlık hava durumu ve günün en düşük/en yüksek sıcaklığı', 'Current weather in a city and today\'s low/high'),
  usage: t('.hava İstanbul', '.weather London'),
  details: t([
    'Örnekler: `.hava İzmir`  •  `.hava Kadıköy`  •  `.hava Berlin`',
    'Anlık sıcaklık ve hissedilen, günün en düşük/en yüksek sıcaklığı, nem, rüzgâr, yağış ihtimali.',
    'Aynı adlı birden fazla yer varsa en kalabalık olanı seçilir.',
  ], [
    'Examples: `.weather London`  •  `.weather Brooklyn`  •  `.weather Berlin`',
    'Current and feels-like temperature, today\'s low/high, humidity, wind, chance of rain.',
    'If several places share the name, the most populated one is picked.',
  ]),
  category: 'araç',
  ownerOnly: false,
  // Dış servis: hız sınırına takılmayalım.
  cooldown: 10,

  async execute({ sock, msg, from, text }) {
    const sehir = text.trim()
    if (!sehir) {
      await sock.sendMessage(from, { text: t('Hangi şehir? Örnek: `.hava İzmir`', 'Which city? Example: `.weather London`') }, { quoted: msg })
      return
    }

    try {
      const konum = await konumBul(sehir)
      if (!konum) {
        await sock.sendMessage(from, { text: t(`"${sehir}" diye bir yer bulamadım.`, `I could not find a place called "${sehir}".`) }, { quoted: msg })
        return
      }

      const params = new URLSearchParams({
        latitude: String(konum.latitude),
        longitude: String(konum.longitude),
        current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m',
        daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max',
        timezone: 'auto',
        forecast_days: '1',
      })
      const { current, daily } = await getJson(`${HAVA_URL}?${params}`)
      const d = durum(current.weather_code)
      const yer = [konum.name, konum.admin1, konum.country].filter(Boolean).join(', ')

      await sock.sendMessage(
        from,
        {
          text: [
            `${d.emoji} *${yer}*`,
            '',
            `${d.ad}, ${Math.round(current.temperature_2m)}°C (${t('hissedilen', 'feels like')} ${Math.round(current.apparent_temperature)}°C)`,
            `🔻 ${Math.round(daily.temperature_2m_min[0])}°C  🔺 ${Math.round(daily.temperature_2m_max[0])}°C`,
            t(`💧 Nem %${current.relative_humidity_2m}  •  💨 ${Math.round(current.wind_speed_10m)} km/sa`, `💧 Humidity ${current.relative_humidity_2m}%  •  💨 ${Math.round(current.wind_speed_10m)} km/h`),
            t(`☔ Yağış ihtimali %${daily.precipitation_probability_max[0] ?? 0}`, `☔ Chance of rain ${daily.precipitation_probability_max[0] ?? 0}%`),
          ].join('\n'),
        },
        { quoted: msg },
      )
    } catch (err) {
      logger.error({ err, sehir }, t('Hava durumu alınamadı', 'Could not fetch weather'))
      await sock.sendMessage(
        from,
        { text: t('🌡️ Hava durumu servisi şu an cevap vermiyor.', '🌡️ The weather service is not answering right now.') },
        { quoted: msg },
      )
    }
  },
}
