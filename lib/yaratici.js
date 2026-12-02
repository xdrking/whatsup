// Yaratıcı adı (Faz 100, bot sahibinin isteği): grupta yaratıcının adı geçince bot mesaja ❤️ bırakır ve
// "X benim yaratıcımdır, biat edin" diye yanıtlar. Ad koda yazılmaz (depo herkese açık), `.env`'deki
// YARATICI_ADI'dan okunur; boşsa özellik kapalıdır.
import { t } from './dil.js'

export const KALP = '❤️'
// Herkes adı yazarak botu konuşturabildiği için yazılı yanıt grup başına 10 dakikada birdir, tepki 3 sn'de bir:
// sınırsız olsaydı arka arkaya ad yazan biri botu spam'e, numarayı ban riskine sokardı. Bu sınır kaldırılmaz.
export const YANIT_ARALIGI_MS = 10 * 60_000
export const TEPKI_ARALIGI_MS = 3_000

const KATLAMA = { ç: 'c', ğ: 'g', ı: 'i', i̇: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' }

/** Türkçe küçük harf, aksansız, noktalamasız: "Aciroğlu'na" → "aciroglu na". */
export function katla(metin) {
  return String(metin || '')
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşüâîû]/g, (h) => KATLAMA[h])
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

/**
 * Tetikleyen sözcükler. YARATICI_KELIMELER (virgülle) verilmişse onlar; yoksa tam ad ve soyad.
 * Ad tek başına varsayılan değildir: "Emre" gibi yaygın bir ad her başka kişide de tetiklerdi.
 */
export function tetikleyiciler(ad = process.env.YARATICI_ADI, kelimeler = process.env.YARATICI_KELIMELER) {
  const tam = katla(ad)
  if (!tam) return []
  const elle = String(kelimeler || '').split(',').map(katla).filter(Boolean)
  if (elle.length) return [...new Set(elle)]
  const parca = tam.split(' ')
  const soyad = parca.length > 1 && parca.at(-1).length >= 4 ? parca.at(-1) : null
  return [...new Set([tam, soyad].filter(Boolean))]
}

/** Metinde tetikleyici bütün sözcük olarak geçiyor mu? "Emreler" "emre"yi tetiklemez. */
export function adGeciyor(metin, liste) {
  if (!liste.length) return false
  const katli = ` ${katla(metin)} `
  return liste.some((k) => katli.includes(` ${k} `))
}

const sonTepki = new Map()
const sonYanit = new Map()

/**
 * Mesaja ne yapılacağını söyler: `{ tepki: bool, yanit: metin|null }` ya da ad geçmiyorsa null.
 * Saat yalnızca gerçekten yapılacak iş için ilerler.
 */
export function yaraticiKontrol({ chatJid, metin, now = Date.now(), ad = process.env.YARATICI_ADI, kelimeler = process.env.YARATICI_KELIMELER }) {
  if (!adGeciyor(metin, tetikleyiciler(ad, kelimeler))) return null
  const tepki = now - (sonTepki.get(chatJid) ?? -Infinity) >= TEPKI_ARALIGI_MS
  if (tepki) sonTepki.set(chatJid, now)
  let yanit = null
  if (now - (sonYanit.get(chatJid) ?? -Infinity) >= YANIT_ARALIGI_MS) {
    sonYanit.set(chatJid, now)
    const isim = String(ad).trim()
    yanit = t(`${isim} benim yaratıcımdır, biat edin 🙇`, `${isim} is my creator, bow down 🙇`)
  }
  if (!tepki && !yanit) return null
  return { tepki, yanit }
}

/** Testler için. */
export function yaraticiSifirla() {
  sonTepki.clear()
  sonYanit.clear()
}
