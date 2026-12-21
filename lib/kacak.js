// .kaçak: Suly ile mal alıp şehre yollama. Kurallar burada saftır, yazma lib/stats.js'in sonundaki kaçak mal
// bölümündedir. `kod` alanları veritabanına yazılır, değiştirilmez; yeni mal ve şehir sona eklenir.
import { fnv1a } from './hash.js'
import { trLower } from './turkishWords.js'
import { t } from './dil.js'

const SAAT_MS = 60 * 60 * 1000

// `fiyat` taban Suly'dir, satışta SulyMarket katıyla çarpılır.
export const MALLAR = [
  { kod: 'cay', ad: t('🍵 Kaçak çay', '🍵 Smuggled tea'), fiyat: 3 },
  { kod: 'peynir', ad: t('🧀 Eski kaşar', '🧀 Aged cheese'), fiyat: 5 },
  { kod: 'parfum', ad: t('🌸 Parfüm', '🌸 Perfume'), fiyat: 8 },
  { kod: 'ayakkabi', ad: t('👟 Spor ayakkabı', '👟 Sneakers'), fiyat: 20 },
  { kod: 'saat', ad: t('⌚ Kol saati', '⌚ Wristwatches'), fiyat: 40 },
  { kod: 'konsol', ad: t('🎮 Oyun konsolu', '🎮 Game consoles'), fiyat: 50 },
  { kod: 'telefon', ad: t('📱 Telefon', '📱 Phones'), fiyat: 60 },
  { kod: 'kolye', ad: t('📿 Altın kolye', '📿 Gold necklaces'), fiyat: 90 },
]

export const SEHIRLER = [
  { kod: 'bursa', ad: 'Bursa', saat: 1, kar: 15 },
  { kod: 'ankara', ad: 'Ankara', saat: 3, kar: 45 },
  { kod: 'berlin', ad: 'Berlin', saat: 6, kar: 100 },
]

export const GUNLUK_MAL = 4
// Bir seferin en büyük mal bedeli (taban Suly). VPN ve rüşvetin sağladığı kazanç bununla sınırlıdır.
export const KAMYON_AZAMI = 500
// Yardımsız seferin beklenen dönüşü (yüzde). Risk kârdan türetilir, 100'ü geçerse Suly basılır.
export const BEKLENEN_DONUS = 93
export const VPN_RISK_PUANI = 3
// Kamyona konan rüşvet çantası yalnızca yakalanınca harcanır, mal bedelinin bu yüzdesi geri döner.
export const RUSVET_IADE = 35

export const malKoduyla = (kod) => MALLAR.find((m) => m.kod === kod) ?? null
export const sehirKoduyla = (kod) => SEHIRLER.find((s) => s.kod === kod) ?? null
export const sehirBul = (ad) => sehirKoduyla(trLower(ad || '').trim())
export const seferMs = (sehir) => sehir.saat * SAAT_MS

/** Günün malları ve kâr çarpanları (%70-130); grup ve günden hash'le çıkar, saklanmaz. */
export function gununMallari(chatJid, gun) {
  const h = (m, ek) => fnv1a(`kacak|${ek}|${m.kod}|${chatJid}|${gun}`)
  return [...MALLAR].sort((a, b) => h(a, 'sira') - h(b, 'sira')).slice(0, GUNLUK_MAL)
    .sort((a, b) => a.fiyat - b.fiyat)
    .map((m) => ({ ...m, carpan: 70 + (h(m, 'kar') % 61) }))
}

/** Seferin kârı ve yakalanma riski (yüzde). Çok kazandıran sefer hep daha risklidir. */
export function seferOrani(mal, sehir, vpn = false) {
  const kar = Math.round((sehir.kar * mal.carpan) / 100)
  const risk = Math.ceil(100 - (BEKLENEN_DONUS * 100) / (100 + kar))
  return { kar, risk: Math.max(1, risk - (vpn ? VPN_RISK_PUANI : 0)) }
}
