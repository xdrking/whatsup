// .mülk: coinle alınan, kira getiren varlıklar. Fiyat coindir, kira günün coin kuruna
// bağlıdır: XP enflasyonda erirken kira da onunla büyür. Yeni mülk = bir satır.
import { trLower } from './turkishWords.js'
import { t } from './dil.js'

export const KIRA_AZAMI_SAAT = 24

const SATILIK = [
  { kod: 'araba', ad: t('🚗 Araba', '🚗 Car'), fiyat: 9, kiraYuzde: 0, adlar: t(['araba', 'car'], ['car', 'araba']) },
  { kod: 'ev', ad: t('🏠 Ev', '🏠 House'), fiyat: 15, kiraYuzde: 2, adlar: t(['ev', 'house', 'home'], ['house', 'home', 'ev']) },
  { kod: 'dukkan', ad: t('🏪 Dükkan', '🏪 Shop'), fiyat: 45, kiraYuzde: 2.5, adlar: t(['dükkan', 'dukkan', 'shop'], ['shop', 'dükkan', 'dukkan']) },
  { kod: 'villa', ad: t('🏰 Villa', '🏰 Villa'), fiyat: 120, kiraYuzde: 3, adlar: ['villa'] },
  { kod: 'genelev', ad: t('💋 Genelev', '💋 Brothel'), fiyat: 150, kiraYuzde: 4, adlar: t(['genelev', 'brothel'], ['brothel', 'genelev']) },
  { kod: 'tarla', ad: t('🌾 Tarla', '🌾 Farmland'), fiyat: 200, kiraYuzde: 5, adlar: t(['tarla', 'farmland', 'farm', 'field'], ['farmland', 'farm', 'field', 'tarla']) },
  { kod: 'otel', ad: t('🏨 Otel', '🏨 Hotel'), fiyat: 250, kiraYuzde: 7, adlar: t(['otel', 'hotel'], ['hotel', 'otel']) },
  // Faz 108: coin fazlası için pahalı mülkler. Kira yüzdesi yavaş artar: kira hazineden ödenir, yetmezse basılır.
  { kod: 'yat', ad: t('🛥️ Yat', '🛥️ Yacht'), fiyat: 400, kiraYuzde: 6, adlar: t(['yat', 'yacht'], ['yacht', 'yat']) },
  { kod: 'avm', ad: t('🛍️ AVM', '🛍️ Mall'), fiyat: 600, kiraYuzde: 7.5, adlar: t(['avm', 'mall'], ['mall', 'avm']) },
  { kod: 'fabrika', ad: t('🏭 Fabrika', '🏭 Factory'), fiyat: 900, kiraYuzde: 8, adlar: t(['fabrika', 'factory'], ['factory', 'fabrika']) },
  { kod: 'kumarhane', ad: t('🎰 Kumarhane', '🎰 Casino'), fiyat: 1200, kiraYuzde: 8.5, adlar: t(['kumarhane', 'casino'], ['casino', 'kumarhane']) },
  { kod: 'gokdelen', ad: t('🏙️ Gökdelen', '🏙️ Skyscraper'), fiyat: 1800, kiraYuzde: 9, adlar: t(['gökdelen', 'gokdelen', 'skyscraper'], ['skyscraper', 'gökdelen', 'gokdelen']) },
  { kod: 'stadyum', ad: t('🏟️ Stadyum', '🏟️ Stadium'), fiyat: 2500, kiraYuzde: 9.5, adlar: t(['stadyum', 'stadium'], ['stadium', 'stadyum']) },
  { kod: 'ada', ad: t('🏝️ Özel Ada', '🏝️ Private Island'), fiyat: 5000, kiraYuzde: 10, adlar: t(['ada', 'özelada', 'ozelada', 'island'], ['island', 'ada', 'özelada', 'ozelada']) },
  { kod: 'uzay', ad: t('🛰️ Uzay İstasyonu', '🛰️ Space Station'), fiyat: 10000, kiraYuzde: 10, adlar: t(['uzay', 'istasyon', 'space', 'station'], ['space', 'station', 'uzay', 'istasyon']) },
]

// Efsanevi mülk satılmaz, yalnızca yükseltmeyle (`.mülk yükselt`) çıkar (bot sahibinin kararı). YUKSELTME_ADEDI
// tane aynı mülk konursa kesin, daha azı konursa adet / YUKSELTME_ADEDI olasılıkla gelir, gelmezse konanlar yanar.
// Değeri (fiyatı) konan 4 mülke eşittir, kira yüzdesi EFSANE_KIRA_KATI katıdır: dükkanın %2,5'i efsanevide %7,5.
// Böylece yükseltmenin beklenen satış değeri konanlarla aynı kalır, kazancı yalnızca kiradır. Kirasız arabaya
// EFSANE_ARABA_KIRASI verilir, yoksa yükseltmenin anlamı olmazdı.
export const YUKSELTME_ADEDI = 4
export const EFSANE_KIRA_KATI = 3
const EFSANE_ARABA_KIRASI = 1

const efsanevi = (m) => {
  const [emoji, ...ad] = m.ad.split(' ')
  return {
    kod: `${m.kod}_efsane`,
    ad: t(`${emoji}✨ Efsanevi ${ad.join(' ')}`, `${emoji}✨ Legendary ${ad.join(' ')}`),
    fiyat: m.fiyat * YUKSELTME_ADEDI,
    kiraYuzde: m.kiraYuzde * EFSANE_KIRA_KATI || EFSANE_ARABA_KIRASI,
    adlar: m.adlar.flatMap((a) => t([`efsane${a}`, `efsanevi${a}`, `legendary${a}`], [`legendary${a}`, `efsane${a}`, `efsanevi${a}`])),
    efsane: true,
    taban: m.kod,
  }
}

// `kod` veritabanına yazılır, değiştirilmez. Satılık olanlar önce gelir.
export const MULKLER = [...SATILIK, ...SATILIK.map(efsanevi)]

/** Tabanın efsanevi sürümü. */
export const efsaneviMulk = (taban) => MULKLER.find((m) => m.taban === taban.kod) ?? null

/** Yükseltmenin tutma olasılığı (yüzde). */
export const yukseltmeSansi = (adet) => Math.round((Math.min(adet, YUKSELTME_ADEDI) * 100) / YUKSELTME_ADEDI)

export function mulkBul(ad) {
  const a = trLower(ad || '')
  return MULKLER.find((m) => m.adlar.includes(a)) ?? null
}

/** Kelimelerden mülkü bulur: "efsane dükkan" ya da "efsanedükkan" efsanevi dükkandır. */
export function mulkCoz(kelimeler) {
  const k = kelimeler.map((x) => trLower(x || ''))
  const efsaneIste = k.some((x) => ['efsane', 'efsanevi', 'legendary', 'legend'].includes(x))
  const mulk = k.map(mulkBul).find(Boolean)
  if (!mulk || !efsaneIste || mulk.efsane) return mulk ?? null
  return efsaneviMulk(mulk)
}

/**
 * Toplama yapılmazsa kira KIRA_AZAMI_SAAT'te durur. `deger` tanesinin coin değeridir (Faz 123'ten beri anlık
 * fiyat, `mulkAnlik`); verilmezse taban fiyat.
 */
export function kiraHesapla(mulk, adet, saat, kur, deger = mulk.fiyat) {
  const gecen = Math.min(Math.max(0, saat), KIRA_AZAMI_SAAT)
  return Math.floor((adet * deger * kur * mulk.kiraYuzde * gecen) / 100)
}
