// Faz 109: coin yakan prestij işleri (bot sahibinin isteği): mülk bakımı, isim rengi ve rozet, çete üssü, haftalık müzayede.
// Kurallar saftır, yazma lib/stats.js'in sonundaki prestij bölümündedir. `kod` alanları veritabanına yazılır, değiştirilmez.
import { t } from './dil.js'
import { fnv1a } from './hash.js'
import { haftaAnahtari, haftaBitisi } from './sezon.js'

const GUN_MS = 24 * 60 * 60 * 1000

// --- Mülk bakımı -----------------------------------------------------------------------------------------------
// Coin fiyatı BAKIM_ESIK ve üstü mülkler (yat ve üstü, büyük efsaneviler) günde fiyatının BAKIM_YUZDE'si coin ister.
// Bakım ödenmiş süre bitince bu mülklerin kirası durur, geçen saatlerin kirası yanar. Bot muaftır.
export const BAKIM_ESIK = 400
export const BAKIM_YUZDE = 2
export const BAKIM_AZAMI_GUN = 7
// Yeni alınan ya da yükseltmeyle gelen büyük mülkle bakım boşsa ilk gün bedavadır: alır almaz kira durmasın.
export const BAKIM_ILK_MS = GUN_MS
export const BAKIM_GUN_MS = GUN_MS

export const bakimli = (mulk) => mulk.fiyat >= BAKIM_ESIK

/** Bir tane mülkün günlük bakımı (coin). */
export const bakimUcreti = (mulk) => (bakimli(mulk) ? Math.ceil((mulk.fiyat * BAKIM_YUZDE) / 100) : 0)

/** @param {{ mulk: object, adet: number }[]} mulkler */
export const gunlukBakim = (mulkler) => mulkler.reduce((a, m) => a + bakimUcreti(m.mulk) * m.adet, 0)

// --- İsim rengi ve rozet ---------------------------------------------------------------------------------------
// Panelin sosyal bölümünde adın rengi ve yanındaki rozet. Renk CSS sınıfıdır (`renk-<kod>`, CSP satır içi stile kapalı).
export const RENKLER = [
  { kod: 'altin', ad: t('Altın', 'Gold'), fiyat: 100 },
  { kod: 'yakut', ad: t('Yakut', 'Ruby'), fiyat: 150 },
  { kod: 'zumrut', ad: t('Zümrüt', 'Emerald'), fiyat: 150 },
  { kod: 'safir', ad: t('Safir', 'Sapphire'), fiyat: 150 },
  { kod: 'ametist', ad: t('Ametist', 'Amethyst'), fiyat: 200 },
  { kod: 'neon', ad: 'Neon', fiyat: 300 },
  { kod: 'gokkusagi', ad: t('Gökkuşağı', 'Rainbow'), fiyat: 750 },
]

export const ROZETLER = [
  { kod: 'yildiz', emoji: '⭐', ad: t('Yıldız', 'Star'), fiyat: 100 },
  { kod: 'ates', emoji: '🔥', ad: t('Ateş', 'Fire'), fiyat: 150 },
  { kod: 'yonca', emoji: '🍀', ad: t('Yonca', 'Clover'), fiyat: 150 },
  { kod: 'elmas', emoji: '💎', ad: t('Elmas', 'Diamond'), fiyat: 300 },
  { kod: 'tac', emoji: '👑', ad: t('Taç', 'Crown'), fiyat: 500 },
  { kod: 'roket', emoji: '🚀', ad: t('Roket', 'Rocket'), fiyat: 500 },
  { kod: 'ejder', emoji: '🐉', ad: t('Ejder', 'Dragon'), fiyat: 1000 },
  { kod: 'balina', emoji: '🐋', ad: t('Balina', 'Whale'), fiyat: 1000 },
  { kod: 'sonsuz', emoji: '♾️', ad: t('Sonsuz', 'Infinity'), fiyat: 2500 },
]

const katla = (s) => String(s || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i')

/** "renk altın", "rozet 👑", "rozet tac" → { tur, oge }. */
export function susBul(tur, ad) {
  const liste = tur === 'renk' ? RENKLER : tur === 'rozet' ? ROZETLER : null
  if (!liste) return null
  const a = katla(ad)
  return liste.find((o) => o.kod === a || katla(o.ad) === a || o.emoji === ad) ?? null
}

/** "renk"/"color", "rozet"/"badge" → tur. */
export function susTuru(kelime) {
  const k = katla(kelime)
  if (['renk', 'color', 'colour'].includes(k)) return 'renk'
  if (['rozet', 'badge'].includes(k)) return 'rozet'
  return null
}

export const rozetEmojisi = (kod) => ROZETLER.find((r) => r.kod === kod)?.emoji ?? ''

// --- Çete üssü -------------------------------------------------------------------------------------------------
// Seviye başına güç baskında hem saldırıya hem savunmaya eklenir; savunan üssün seviyesi kasasından alınan payı düşürür.
// `fiyat` o seviyeye çıkmanın coin bedelidir, üyelerden kim öderse onun coininden yanar.
export const US_SEVIYELERI = [
  { seviye: 1, ad: t('🏚️ Depo', '🏚️ Warehouse'), fiyat: 50, guc: 10, koruma: 2 },
  { seviye: 2, ad: t('🏠 Sığınak', '🏠 Hideout'), fiyat: 150, guc: 25, koruma: 4 },
  { seviye: 3, ad: t('🏢 Karargâh', '🏢 Headquarters'), fiyat: 400, guc: 45, koruma: 6 },
  { seviye: 4, ad: t('🏰 Kale', '🏰 Fortress'), fiyat: 1000, guc: 70, koruma: 8 },
  { seviye: 5, ad: t('🌋 Yeraltı Üssü', '🌋 Underground Base'), fiyat: 2500, guc: 100, koruma: 10 },
]

export const usBilgisi = (seviye) => US_SEVIYELERI.find((u) => u.seviye === seviye) ?? null
export const usGucu = (seviye) => usBilgisi(seviye)?.guc ?? 0
/** Savunanın kasasından alınan yüzde; üs korudukça düşer. */
export const ganimetYuzdesi = (taban, seviye) => Math.max(0, taban - (usBilgisi(seviye)?.koruma ?? 0))

// --- Müzayede --------------------------------------------------------------------------------------------------
// Her hafta (pazartesi başlar) tek lot: yalnızca müzayededen çıkan bir unvan. Teklif coinle verilir ve hemen alınır,
// geçilen teklif sahibine iade edilir. Hafta bitince en yüksek teklif sahibi unvanı alır, coin yanar.
export const MUZAYEDE_ACILIS = 100
export const MUZAYEDE_ARTIS = 10

export const LOTLAR = [
  { kod: 'imparator', unvan: t('🏺 Kadim İmparator', '🏺 Ancient Emperor') },
  { kod: 'golge', unvan: t('🌑 Gölge Lordu', '🌑 Shadow Lord') },
  { kod: 'firtina', unvan: t('🌪️ Fırtınanın Sahibi', '🌪️ Master of the Storm') },
  { kod: 'efsane', unvan: t('🦄 Yaşayan Efsane', '🦄 Living Legend') },
  { kod: 'kahin', unvan: t('🔮 Piyasa Kâhini', '🔮 Market Oracle') },
  { kod: 'ejderha', unvan: t('🐲 Ejderha Terbiyecisi', '🐲 Dragon Tamer') },
  { kod: 'zaman', unvan: t('⏳ Zamanın Bekçisi', '⏳ Keeper of Time') },
  { kod: 'kuzey', unvan: t('🌌 Kuzey Işığı', '🌌 Northern Light') },
]

export const lotBul = (kod) => LOTLAR.find((l) => l.kod === kod) ?? null

/** Haftanın lotu grup ve haftadan hash'le çıkar, saklanmaz. */
export function haftaninLotu(chatJid, hafta) {
  return LOTLAR[fnv1a(`muzayede|${chatJid}|${hafta}`) % LOTLAR.length]
}

/** Geçerli en düşük teklif. */
export const asgariTeklif = (mevcut, kat = 1) => (mevcut ? Math.ceil((mevcut * (100 + MUZAYEDE_ARTIS)) / 100) : Math.ceil(MUZAYEDE_ACILIS * kat))

export { haftaAnahtari, haftaBitisi }
