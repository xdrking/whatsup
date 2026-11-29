// Piyasa olayları: her grupta 6 saatte bir değişen ekonomi havası. Olay hash'le seçilir,
// saklanmaz: bot yeniden başlasa da aynı dilimde aynı olay çıkar.
// Etkiler yüzdedir (100 = etkisiz). Coin kuruna dokunulmaz: krizde ucuz alıp bozdurmak XP basardı.
// Key fiyatına da dokunulmaz: indirimde key beklentisi fiyatın üstüne çıkardı.
import { fnv1a } from './hash.js'
import { t } from './dil.js'

export const OLAY_SAATI = 6
const OLAY_MS = OLAY_SAATI * 60 * 60 * 1000
// Dilimler İstanbul saatiyle 00, 06, 12, 18'de başlasın (UTC+3, yaz saati yok).
const ISTANBUL_FARKI_MS = 3 * 60 * 60 * 1000

export const OLAYLAR = [
  { kod: 'sakin', ad: t('😐 Sakin piyasa', '😐 Calm market'), aciklama: t('Her şey normal.', 'Everything is normal.'), agirlik: 30 },
  { kod: 'boom', ad: t('📈 Ekonomik patlama', '📈 Economic boom'), aciklama: t('Maaş ve kira 1,5 kat, yatırımlar daha çok kazandırır.', 'Salaries and rent are 1.5x, investments pay more.'), agirlik: 12, maas: 150, kira: 150, yatirim: 120 },
  { kod: 'kriz', ad: t('📉 Ekonomik kriz', '📉 Economic crisis'), aciklama: t('Maaş ve kira %30 düşük, market %20 indirimli, yatırımlar daha az kazandırır.', 'Salaries and rent are 30% lower, the shop is 20% off, investments pay less.'), agirlik: 12, maas: 70, kira: 70, market: 80, yatirim: 80 },
  { kod: 'festival', ad: t('🎮 Oyun festivali', '🎮 Game festival'), aciklama: t('Oyun ödülleri 2 kat.', 'Game rewards are doubled.'), agirlik: 12, oyun: 200 },
  { kod: 'karacuma', ad: t('🛍️ Kara Cuma', '🛍️ Black Friday'), aciklama: t('Market ürünleri %30 indirimli (key hariç).', 'Shop items are 30% off (keys excluded).'), agirlik: 10, market: 70 },
  { kod: 'emlak', ad: t('🏠 Emlak patlaması', '🏠 Housing boom'), aciklama: t('Kira 2 kat.', 'Rent is doubled.'), agirlik: 10, kira: 200 },
  { kod: 'zam', ad: t('💸 Zam yağmuru', '💸 Price hikes'), aciklama: t('Market ürünleri %30 pahalı (key hariç).', 'Shop items are 30% pricier (keys excluded).'), agirlik: 8, market: 130 },
  { kod: 'grev', ad: t('✊ Genel grev', '✊ General strike'), aciklama: t('Maaşlar yarıya iner, oyun ödülleri 1,5 kat.', 'Salaries are halved, game rewards are 1.5x.'), agirlik: 6, maas: 50, oyun: 150 },
]
const TOPLAM = OLAYLAR.reduce((top, o) => top + o.agirlik, 0)

export function olayDilimi(now) {
  return Math.floor((now + ISTANBUL_FARKI_MS) / OLAY_MS)
}

/** @returns {object} olay + `bitis` (ms) */
export function piyasaOlayi(chatJid, now) {
  const dilim = olayDilimi(now)
  let r = fnv1a(`${chatJid}|olay|${dilim}`) % TOPLAM
  let secilen = OLAYLAR[0]
  for (const o of OLAYLAR) {
    if (r < o.agirlik) { secilen = o; break }
    r -= o.agirlik
  }
  return { ...secilen, bitis: (dilim + 1) * OLAY_MS - ISTANBUL_FARKI_MS }
}

/** `alan` (maas, kira, market, oyun, yatirim) için etkiyi uygular. */
export function olayUygula(olay, alan, tutar) {
  return Math.round((tutar * (olay[alan] ?? 100)) / 100)
}
