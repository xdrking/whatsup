import { KASALAR } from './kasa.js'
import { t } from './dil.js'

// `fiyat` coin kuru 2.300.000 iken geçerlidir, gerçek fiyat kurOlcegi() ile büyür.
// .market ürünleri. XP'yi ekonomiden çıkaran ana yer burasıdır: çark ve görevler
// her gün XP basar, satın alınan XP ise yanar. Yeni ürün = bu listeye bir satır.
export const KALKAN_SURESI_MS = 24 * 60 * 60 * 1000


export const URUNLER = [
  { ad: t('🛡️ Soygun kalkanı (24 saat)', '🛡️ Robbery shield (24 hours)'), fiyat: 5_000_000, tur: 'kalkan' },
  { ad: t('🚀 1 saat oyunlardan 3 kat XP', '🚀 3x XP from games for 1 hour'), fiyat: 6_000_000, tur: 'bonus', bonus: 200 },
  { ad: t('🔥 1 saat oyunlardan 5 kat XP', '🔥 5x XP from games for 1 hour'), fiyat: 12_000_000, tur: 'bonus', bonus: 400 },
  { ad: t('🎲 Unvan: Kumarbaz', '🎲 Title: Gambler'), fiyat: 2_300_000, tur: 'unvan', unvan: t('🎲 Kumarbaz', '🎲 Gambler') },
  { ad: t('💼 Unvan: Patron', '💼 Title: Boss'), fiyat: 11_500_000, tur: 'unvan', unvan: t('💼 Patron', '💼 Boss') },
  { ad: t('👑 Unvan: Kral', '👑 Title: King'), fiyat: 57_500_000, tur: 'unvan', unvan: t('👑 Kral', '👑 King') },
  ...KASALAR,
]
