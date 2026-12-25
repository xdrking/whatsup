// .çark ödül tablosu ve hak hesabı. Fonksiyonlar saftır; yazma lib/stats.js'tedir.
import { randomInt } from 'node:crypto'
import { oyunOlcegi } from './coin.js'
import { binlik } from './sayi.js'
import { t } from './dil.js'

export const UCRETSIZ_HAK = 2
export const HAK_PENCERESI_MS = 24 * 60 * 60 * 1000
// Ekstra ücreti coin kuru 2.300.000 iken geçerlidir, gerçek ücret kurOlcegi() ile büyür:
// oyunlar kurla ödül verdiği için sabit ücretle bonus bedavaya gelirdi.
export const EKSTRA_FIYATI = 2_500_000
// Günlük ekstra sınırı: bonus oyun ödülünü katladığı için sınırsız çevirme XP basardı.
export const EKSTRA_GUNLUK = 3
export const BONUS_SURESI_MS = 60 * 60 * 1000

// Tek çevirmenin beklenen XP'si ekstra ücretin altında kalmalı, yoksa çark XP basma makinesine
// döner (test/cark.test.js bunu denetler). Ağırlıkların toplamı 100: ağırlık = yüzde olasılık.
// XP ödülleri `taban`dır, oyun ödülleri gibi kurun kareköküyle büyür (`oyunOlcegi`); ücret kurla
// doğrusal büyüdüğü için beklenti kur arttıkça ücretin daha da altında kalır.
export const ODULLER = [
  { etiket: t('💨 Boş', '💨 Nothing'), agirlik: 25 },
  { ikon: '💰', agirlik: 36, taban: 20 },
  { ikon: '💰', agirlik: 12, taban: 100 },
  { ikon: '💎', agirlik: 4, taban: 300 },
  { ikon: '🏆', agirlik: 1, taban: 1000 },
  { ikon: '🎰', agirlik: 2, taban: 2500 },
  // bonus yüzdedir: 200 = 3 kat XP.
  { etiket: t('🚀 1 saat oyunlardan 3 kat XP', '🚀 3x game XP for 1 hour'), agirlik: 10, bonus: 200 },
  { etiket: t('🔥 1 saat oyunlardan 5 kat XP', '🔥 5x game XP for 1 hour'), agirlik: 7, bonus: 400 },
  { etiket: t('👑 1 saat oyunlardan 10 kat XP', '👑 10x game XP for 1 hour'), agirlik: 3, bonus: 900 },
]
for (const o of ODULLER) if (o.taban) o.etiket = `${o.ikon} XP`

/** Ödülün o kurdaki XP'si; testlerin verdiği sahte ödül `xp`'yi doğrudan taşır. */
export const carkXp = (odul, kur, seviye) => (odul.taban ? oyunOlcegi(odul.taban, kur, seviye) : odul.xp || 0)

/** Ödülün o kurdaki yazısı: `💰 +1.234.000 XP`. */
export const carkEtiketi = (odul, kur, seviye) => (odul.taban ? `${odul.ikon} +${binlik(carkXp(odul, kur, seviye))} XP` : odul.etiket)

const TOPLAM_AGIRLIK = ODULLER.reduce((t, o) => t + o.agirlik, 0)

export function carkCevir(rnd = randomInt) {
  let r = rnd(TOPLAM_AGIRLIK)
  for (const odul of ODULLER) {
    if (r < odul.agirlik) return odul
    r -= odul.agirlik
  }
  return ODULLER[0]
}

/**
 * Pencere, 24 saatteki ilk ücretsiz çevirmeyle başlar. Takvim günü kullanılmaz:
 * o zaman gece yarısının iki yanında 2 dakikada 4 hak kullanılabilirdi.
 *
 * @returns {{ kalan: number, yenilenme: number | null }}  `yenilenme` ms zaman damgası
 */
export function hakDurumu(kayit, now, ucretsiz = UCRETSIZ_HAK) {
  const acik = Boolean(kayit?.window_start) && now - kayit.window_start < HAK_PENCERESI_MS
  return {
    kalan: ucretsiz - (acik ? kayit.spins : 0),
    yenilenme: acik ? kayit.window_start + HAK_PENCERESI_MS : null,
  }
}

/** Süresi geçmemiş bonus; yoksa null. */
export function aktifBonus(kayit, now) {
  return kayit?.bonus_until > now ? { yuzde: kayit.bonus_percent, bitis: kayit.bonus_until } : null
}

/** Tam sayı XP: küsuratlı yüzde kalırsa yukarı yuvarlanır. */
export function bonusluXp(miktar, yuzde) {
  return Math.ceil((miktar * (100 + yuzde)) / 100)
}
