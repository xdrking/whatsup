// .market'in haftalık vitrini: stoğu sınırlı, kişi başı haftada bir satılan ürün.
import { fnv1a } from './hash.js'
import { t } from './dil.js'

const SAAT_MS = 60 * 60 * 1000

// `odul`, key ödülleriyle aynı biçimdedir; lib/stats.js:kasaAc() yazar.
// `kart` numarası lib/kart.js'teki nadir karttır.
export const VITRIN = [
  { ad: t('👑 1 saat oyunlardan 10 kat XP', '👑 10x XP from games for 1 hour'), fiyat: 25_000_000, stok: 3, odul: { bonus: 900 } },
  { ad: t('🛡️ 7 gün soygun kalkanı', '🛡️ 7-day robbery shield'), fiyat: 18_000_000, stok: 2, odul: { kalkanMs: 7 * 24 * SAAT_MS } },
  { ad: t('🎡 3 ücretsiz çark hakkı', '🎡 3 free wheel spins'), fiyat: 5_000_000, stok: 5, odul: { carkHakki: 3 } },
  { ad: t('🥷 Bugünlük 3 soygun hakkı', '🥷 3 robbery attempts for today'), fiyat: 920_000, stok: 3, odul: { soygunHakki: 3 } },
  { ad: t('🃏 Nadir kart: ⭐ Göbeklitepe', '🃏 Rare card: ⭐ Göbekli Tepe'), fiyat: 3_450_000, stok: 2, odul: { kart: 12 } },
  { ad: t('🃏 Nadir kart: ⭐ Zümrüdüanka', '🃏 Rare card: ⭐ Simurgh'), fiyat: 11_500_000, stok: 1, odul: { kart: 18 } },
].map((u) => ({ ...u, tur: 'vitrin', odul: { ...u.odul, etiket: u.ad } }))

/** Vitrin haftaya göre döner; her grupta aynı ürün çıkar, stok grup başınadır. */
export function vitrinUrunu(hafta) {
  return VITRIN[fnv1a(hafta) % VITRIN.length]
}
