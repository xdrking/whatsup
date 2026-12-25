// Coin, XP'nin üstündeki değerli para birimidir: XP TL ise coin altındır.
// Kur üyelerin toplam parasına bağlıdır, XP şişince coin pahalanır.
// Yeni ürün = COIN_URUNLERI'ne bir satır.
import { t } from './dil.js'
export const COIN_TABAN = 1_000_000
export const BOZDURMA_YUZDESI = 90
const COIN_BOLEN = 100
const KUR_ADIMI = 100_000

export const HACIZ_BANKA_YUZDESI = 45
export const HACIZ_CUZDAN_YUZDESI = 50
// Coin paradan değerlidir, daha azı alınır (bot sahibinin kararı).
export const HACIZ_COIN_YUZDESI = 15
// Faz 125: kişi başı 12 saatte bir `.hacizall`; parası olan da hakkı dolmadan kullanamaz (bot sahibinin kararı).
export const HACIZ_BEKLEME_MS = 12 * 60 * 60 * 1000

const GUN_MS = 24 * 60 * 60 * 1000

// Etki alanları .market key ödülleriyle aynıdır: soygunHakki, kalkanMs, bonus, unvan.
export const COIN_URUNLERI = [
  { ad: t('🥷 3 fazladan soygun hakkı', '🥷 3 extra robbery attempts'), fiyat: 3, soygunHakki: 3 },
  { ad: t('💣 Toplu soygun: `.soygun herkes`', '💣 Mass robbery: `.rob everyone`'), fiyat: 6, topluHak: 1 },
  { ad: t('🛡️ 7 günlük soygun kalkanı', '🛡️ 7-day robbery shield'), fiyat: 9, kalkanMs: 7 * GUN_MS },
  { ad: t('🌟 1 saat oyunlardan 30 kat XP', '🌟 30x XP from games for 1 hour'), fiyat: 30, bonus: 2900 },
  { ad: t('☂️ 3 günlük haciz sigortası (`.hacizall` işlemez)', '☂️ 3-day seizure insurance (`.seizeall` won\'t work on you)'), fiyat: 30, sigortaMs: 3 * GUN_MS },
  { ad: t('🪙 Unvan: Altın Babası', '🪙 Title: Gold Daddy'), fiyat: 30, unvan: t('🪙 Altın Babası', '🪙 Gold Daddy') },
  { ad: t('🏦 Unvan: Merkez Bankası Başkanı', '🏦 Title: Central Bank Governor'), fiyat: 75, unvan: t('🏦 Merkez Bankası Başkanı', '🏦 Central Bank Governor') },
  { ad: t(`⚖️ \`.hacizall\`: herkesin bankasının %${HACIZ_BANKA_YUZDESI}'i, cüzdanının %${HACIZ_CUZDAN_YUZDESI}'si, coininin %${HACIZ_COIN_YUZDESI}'i`, `⚖️ \`.seizeall\`: ${HACIZ_BANKA_YUZDESI}% of everyone's bank, ${HACIZ_CUZDAN_YUZDESI}% of their wallet, ${HACIZ_COIN_YUZDESI}% of their coins`), fiyat: 4500, topluHaciz: true },
  { ad: t('🌌 Unvan: Ekonominin Efendisi', '🌌 Title: Master of the Economy'), fiyat: 150, unvan: t('🌌 Ekonominin Efendisi', '🌌 Master of the Economy') },
  // Faz 108: coinle kumar coin fazlası yarattı, yeni ürünler coin yakar (bot sahibinin isteği). Numara kaymasın diye sona eklenir.
  { ad: t('🥷 10 fazladan soygun hakkı', '🥷 10 extra robbery attempts'), fiyat: 9, soygunHakki: 10 },
  { ad: t('💣 3 toplu soygun hakkı', '💣 3 mass robbery attempts'), fiyat: 16, topluHak: 3 },
  { ad: t('🛡️ 30 günlük soygun kalkanı', '🛡️ 30-day robbery shield'), fiyat: 32, kalkanMs: 30 * GUN_MS },
  { ad: t('☂️ 14 günlük haciz sigortası', '☂️ 14-day seizure insurance'), fiyat: 120, sigortaMs: 14 * GUN_MS },
  { ad: t('🔥 1 saat oyunlardan 50 kat XP', '🔥 50x XP from games for 1 hour'), fiyat: 60, bonus: 4900 },
  { ad: t('🎡 5 ücretsiz çark hakkı', '🎡 5 free wheel spins'), fiyat: 12, carkHakki: 5 },
  { ad: t('🔓 Hapisten anında çıkış', '🔓 Instant jail release'), fiyat: 20, hapisAf: true },
  { ad: t('🎰 Günlük kumar tavanını sıfırla', '🎰 Reset the daily gambling cap'), fiyat: 40, kumarAf: true },
  { ad: t('🔑 Anahtar seti: her kasadan birer anahtar', '🔑 Key set: one key for every case'), fiyat: 80, anahtarSeti: true },
  { ad: t('💎 Unvan: Coin Kralı', '💎 Title: Coin King'), fiyat: 250, unvan: t('💎 Coin Kralı', '💎 Coin King') },
  { ad: t('🐋 Unvan: Balina', '🐋 Title: Whale'), fiyat: 500, unvan: t('🐋 Balina', '🐋 Whale') },
  { ad: t('👑 Unvan: Sultan', '👑 Title: Sultan'), fiyat: 1000, unvan: t('👑 Sultan', '👑 Sultan') },
  { ad: t('🚀 Unvan: Uzay Baronu', '🚀 Title: Space Baron'), fiyat: 2500, unvan: t('🚀 Uzay Baronu', '🚀 Space Baron') },
  { ad: t('🏛️ Unvan: Darphane Sahibi', '🏛️ Title: Owner of the Mint'), fiyat: 5000, unvan: t('🏛️ Darphane Sahibi', '🏛️ Owner of the Mint') },
  { ad: t('♾️ Unvan: Sonsuz Servet', '♾️ Title: Infinite Fortune'), fiyat: 10000, unvan: t('♾️ Sonsuz Servet', '♾️ Infinite Fortune') },
  // Faz 124: `.hacizall delici` ile kullanıldığı an düşer, saklanmaz. Fiyat delinen her sigortalı başınadır.
  { ad: t('🗡️ Sigorta delici: `.hacizall delici`, delinen her sigortalı başına', '🗡️ Insurance breaker: `.seizeall breaker`, per insured member seized'), fiyat: 25000, sigortaDelici: true },
]

/** Eksi cüzdandan alınacak bir şey yoktur. */
export function hacizPayi(banka, cuzdan, coin = 0) {
  return {
    banka: Math.floor((banka * HACIZ_BANKA_YUZDESI) / 100),
    cuzdan: Math.floor((Math.max(0, cuzdan) * HACIZ_CUZDAN_YUZDESI) / 100),
    coin: Math.floor((Math.max(0, coin) * HACIZ_COIN_YUZDESI) / 100),
  }
}

// Ekonomi seviyesi (Faz 140, bot sahibinin isteği): yeni grup küçük rakamlarla başlar, her reborn bir seviye
// yükseltir. Değer o seviyedeki en düşük kurdur; son seviye Faz 140'tan önceki ekonominin aynısıdır.
export const SEVIYE_TABANLARI = [200, 2_000, 20_000, 200_000, COIN_TABAN]
export const SON_SEVIYE = SEVIYE_TABANLARI.length - 1
export const kurTabani = (seviye = SON_SEVIYE) => SEVIYE_TABANLARI[seviye] ?? COIN_TABAN

/** Piyasadaki para 100 coin eder: 100 milyon XP'de 1 coin 1 milyon XP. Kur seviyenin tabanının altına inmez. */
export function coinKuru(arz, seviye = SON_SEVIYE) {
  const taban = kurTabani(seviye)
  const adim = taban / (COIN_TABAN / KUR_ADIMI)
  return Math.max(taban, Math.ceil(arz / COIN_BOLEN / adim) * adim)
}

// .market fiyatları ve key ödülleri bu kurdaki XP olarak yazılır, kurla birlikte büyür.
export const REFERANS_KUR = 2_300_000

/** `tutar`ın `kur`daki karşılığı; bin XP'ye yuvarlanır, liste okunur kalsın. Düşük seviyede tam XP'ye yuvarlanır. */
export function kurOlcegi(tutar, kur) {
  const adim = kur >= COIN_TABAN ? 1000 : 1
  return Math.round((tutar * kur) / REFERANS_KUR / adim) * adim
}

// Oyun ödülleri küçük taban sayılardır, kurun karekökü kadar büyür: kur 2.300.000 iken 50 taban
// 230.000 XP eder, kur 4 katına çıkınca ödül 2 katına çıkar (bot sahibinin kararı). Doğrusal
// olsaydı ödül arzı, arz kuru, kur ödülü büyütür, enflasyon kendini besleyip hızlanırdı.
const OYUN_CARPANI = 4600

// Ara seviyelerde aynı eğri küçültülür (kur tabandayken 50 taban: 304, 3.040, 30.400, 152.000 XP).
// Hiç reborn görmemiş grupta (seviye 0) taban sayının kendisidir, kurla büyümez.
export function oyunOlcegi(tutar, kur, seviye = SON_SEVIYE) {
  if (seviye === 0) return tutar
  const oran = kurTabani(seviye) / COIN_TABAN
  const adim = Math.max(1, 1000 * oran)
  return Math.round((tutar * OYUN_CARPANI * oran * Math.sqrt(kur / oran / REFERANS_KUR)) / adim) * adim
}

// Seviye 0'da oyun, görev ve günlük ödülleri 30-50 XP arasındadır (bot sahibinin isteği): taban 30 → 30, 250 → 50.
export const ILK_ODUL = { en: 30, cok: 50, tabanEn: 30, tabanCok: 250 }

/** Oyun, görev ve günlük ödülü. Seviye 0'da 30-50 bandına sıkışır (zor oyun yine fazla verir), sonra `oyunOlcegi`. */
export function odulOlcegi(tutar, kur, seviye = SON_SEVIYE) {
  if (seviye !== 0) return oyunOlcegi(tutar, kur, seviye)
  const { en, cok, tabanEn, tabanCok } = ILK_ODUL
  if (tutar <= tabanEn) return tutar
  const oran = Math.log(tutar / tabanEn) / Math.log(tabanCok / tabanEn)
  return Math.min(cok, Math.round(en + (cok - en) * oran))
}

/** Coin ve mülk geri satışı: alış satış farkı, kuru kovalayıp XP basılmasın. */
export function bozdurmaDegeri(coin, kur) {
  return Math.floor((coin * kur * BOZDURMA_YUZDESI) / 100)
}

// Coin fiyat katı (Faz 110, bot sahibinin şikâyeti: coinle kumar coini bollaştırınca ürünler ve mülkler bedava kaldı).
// En zengin COIN_ZENGIN üyenin (bot hariç) ortalama coin serveti (coin + mülklerin taban coin fiyatı) COIN_REFERANS
// iken taban fiyat geçer. Kat servetin karekökü kadar büyür: coin biriktiren yine daha çok alır, ama ürünler bedava kalmaz.
export const COIN_ZENGIN = 10
export const COIN_REFERANS = 100

/** Onda bire yuvarlanmış kat, en az 1. `servetler` üyelerin coin servetidir (bot hariç, sırasız). */
export function coinKati(servetler) {
  const ilk = [...servetler].filter((s) => s > 0).sort((a, b) => b - a).slice(0, COIN_ZENGIN)
  const ortalama = ilk.reduce((t, s) => t + s, 0) / COIN_ZENGIN
  return Math.round(Math.max(1, Math.sqrt(ortalama / COIN_REFERANS)) * 10) / 10
}

/** Taban coin fiyatının o andaki karşılığı, tam coin. */
export const katliCoin = (fiyat, kat = 1) => Math.ceil(Math.round(fiyat * kat * 10) / 10)
