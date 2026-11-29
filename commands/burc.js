import logger from '../lib/logger.js'
import { istanbulDay, loadDataset } from '../lib/dataset.js'
import { fnv1a } from '../lib/hash.js'
import { EN, t } from '../lib/dil.js'

const BURCLAR = {
  koç: '♈', boğa: '♉', ikizler: '♊', yengeç: '♋', aslan: '♌', başak: '♍',
  terazi: '♎', akrep: '♏', yay: '♐', oğlak: '♑', kova: '♒', balık: '♓',
}

// Türkçe klavyesi olmayan da yazabilsin.
const ESANLAM = {
  koc: 'koç', boga: 'boğa', yengec: 'yengeç', basak: 'başak', oglak: 'oğlak', balik: 'balık',
  // İngilizce adlar iki dilde de çalışır (Faz 97).
  aries: 'koç', taurus: 'boğa', gemini: 'ikizler', cancer: 'yengeç', leo: 'aslan', virgo: 'başak',
  libra: 'terazi', scorpio: 'akrep', sagittarius: 'yay', capricorn: 'oğlak', aquarius: 'kova', pisces: 'balık',
}
const INGILIZCE = Object.fromEntries(Object.entries(ESANLAM).slice(6).map(([en, tr]) => [tr, en]))
const burcAdi = (burc) => (EN ? INGILIZCE[burc] : burc)

function yildiz(tohum) {
  const puan = 1 + (fnv1a(tohum) % 5)
  return '★'.repeat(puan) + '☆'.repeat(5 - puan)
}

export default {
  name: 'burç',
  en: 'horoscope',
  aliases: ['burc', 'horoskop', 'zodiac'],
  description: t('Burcunun günlük yorumu — gün boyunca değişmez', 'Your sign\'s daily horoscope — stays the same all day'),
  usage: t('.burç akrep', '.horoscope scorpio'),
  details: t([
    'Burçlar: koç, boğa, ikizler, yengeç, aslan, başak, terazi, akrep, yay, oğlak, kova, balık',
    'Yorum Türkiye saatiyle gün boyunca aynıdır, gece yarısı değişir.',
    'Eğlence içindir 🙂',
  ], [
    'Signs: aries, taurus, gemini, cancer, leo, virgo, libra, scorpio, sagittarius, capricorn, aquarius, pisces',
    'The reading stays the same all day (Turkey time) and changes at midnight.',
    'Just for fun 🙂',
  ]),
  category: 'eğlence',
  ownerOnly: false,

  async execute({ sock, msg, from, args }) {
    const istenen = (args[0] || '').toLocaleLowerCase('tr')
    const burc = ESANLAM[istenen] || istenen

    if (!BURCLAR[burc]) {
      await sock.sendMessage(
        from,
        { text: t(`🔮 Hangi burç? \`.burç akrep\`\n\n${Object.keys(BURCLAR).join(', ')}`, `🔮 Which sign? \`.horoscope scorpio\`\n\n${Object.values(INGILIZCE).join(', ')}`) },
        { quoted: msg },
      )
      return
    }

    let yorumlar
    try {
      yorumlar = await loadDataset('burclar.json')
    } catch (err) {
      logger.error({ err }, t('Burç havuzu okunamadı', 'Could not read horoscope pool'))
      await sock.sendMessage(
        from,
        { text: t('`data/burclar.json` okunamadı; dosya eksik, bozuk ya da boş olabilir.', 'Could not read `data/burclar.json`; the file may be missing, broken or empty.') },
        { quoted: msg },
      )
      return
    }

    // Burç + gün seed'i: aynı gün aynı burç hep aynı yorumu alır (bkz. .gününsözü).
    const tohum = `${burc}|${istanbulDay()}`
    const yorum = yorumlar[fnv1a(tohum) % yorumlar.length]
    const sansliSayi = 1 + (fnv1a(`sayı|${tohum}`) % 99)

    await sock.sendMessage(
      from,
      {
        text: [
          `${BURCLAR[burc]} *${EN ? burcAdi(burc).toUpperCase() : burc.toLocaleUpperCase('tr')}* — ${t('bugün', 'today')}`,
          '',
          yorum,
          '',
          `❤️ ${t('Aşk  ', 'Love  ')} ${yildiz(`aşk|${tohum}`)}`,
          `💰 ${t('Para ', 'Money ')} ${yildiz(`para|${tohum}`)}`,
          `💪 ${t('Sağlık', 'Health')} ${yildiz(`sağlık|${tohum}`)}`,
          `🍀 ${t('Şanslı sayı', 'Lucky number')}: ${sansliSayi}`,
        ].join('\n'),
      },
      { quoted: msg },
    )
  },
}
