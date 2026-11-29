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
  { ad: t(`⚖️ \`.hacizall\`: herkesin bankasının %${HACIZ_BANKA_YUZDESI}'i, cüzdanının %${HACIZ_CUZDAN_YUZDESI}'si`, `⚖️ \`.seizeall\`: ${HACIZ_BANKA_YUZDESI}% of everyone's bank, ${HACIZ_CUZDAN_YUZDESI}% of their wallet`), fiyat: 90, topluHaciz: true },
  { ad: t('🌌 Unvan: Ekonominin Efendisi', '🌌 Title: Master of the Economy'), fiyat: 150, unvan: t('🌌 Ekonominin Efendisi', '🌌 Master of the Economy') },
]

/** Eksi cüzdandan alınacak bir şey yoktur. */
export function hacizPayi(banka, cuzdan) {
  return {
    banka: Math.floor((banka * HACIZ_BANKA_YUZDESI) / 100),
    cuzdan: Math.floor((Math.max(0, cuzdan) * HACIZ_CUZDAN_YUZDESI) / 100),
  }
}

/** Piyasadaki para 100 coin eder: 100 milyon XP'de 1 coin 1 milyon XP. */
export function coinKuru(arz) {
  return Math.max(COIN_TABAN, Math.ceil(arz / COIN_BOLEN / KUR_ADIMI) * KUR_ADIMI)
}

// .market fiyatları ve key ödülleri bu kurdaki XP olarak yazılır, kurla birlikte büyür.
export const REFERANS_KUR = 2_300_000

/** `tutar`ın `kur`daki karşılığı; bin XP'ye yuvarlanır, liste okunur kalsın. */
export function kurOlcegi(tutar, kur) {
  return Math.round((tutar * kur) / REFERANS_KUR / 1000) * 1000
}

// Oyun ödülleri küçük taban sayılardır, kurun karekökü kadar büyür: kur 2.300.000 iken 50 taban
// 230.000 XP eder, kur 4 katına çıkınca ödül 2 katına çıkar (bot sahibinin kararı). Doğrusal
// olsaydı ödül arzı, arz kuru, kur ödülü büyütür, enflasyon kendini besleyip hızlanırdı.
const OYUN_CARPANI = 4600

export function oyunOlcegi(tutar, kur) {
  return Math.round((tutar * OYUN_CARPANI * Math.sqrt(kur / REFERANS_KUR)) / 1000) * 1000
}

/** Coin ve mülk geri satışı: alış satış farkı, kuru kovalayıp XP basılmasın. */
export function bozdurmaDegeri(coin, kur) {
  return Math.floor((coin * kur * BOZDURMA_YUZDESI) / 100)
}
