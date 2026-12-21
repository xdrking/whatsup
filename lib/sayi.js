import { EN, YEREL } from './dil.js'

const bicim = new Intl.NumberFormat(YEREL)

// Para tavanı (Faz 105, bot sahibinin isteği): 999 desilyon (Faz 123; önceden 999 sekstilyon). Piyasa buna ulaşınca otomatik reborn oylaması
// başlar (lib/paraTavani.js). Yazılabilen en büyük tutar da budur. JS 9 katrilyonun üstündeki tam sayıları
// tam tutamaz, son haneler yuvarlanır: oyun parası için kabul edildi (bot sahibinin kararı).
export const PARA_TAVANI = 999e33
export const AZAMI_TUTAR = PARA_TAVANI

// JS 1e21 ve üstünü String()'de "1e+21" yazar, rakam bekleyen her yer (/^\d+$/, parseInt, form değeri) onu
// okuyamaz. Tutar metne rakam olarak dönecekse `rakam()` kullanılır.
const rakamBicimi = new Intl.NumberFormat('en-US', { useGrouping: false, maximumFractionDigits: 0 })
/** 1e21 → "1000000000000000000000"; küçük sayılarda String() ile aynı. */
export const rakam = (n) => (Number.isFinite(n) && Math.abs(n) >= 1e21 ? rakamBicimi.format(n) : String(n))

/** Elle yazılmış tutar geçerli mi: tam sayı ve AZAMI_TUTAR'ın içinde (eksi de olabilir, `.xpver`). */
export const tutarGecerli = (n) => Number.isInteger(n) && Math.abs(n) <= AZAMI_TUTAR

/** 2000000 → "2.000.000" (İngilizcede "2,000,000"). Mesajlardaki XP tutarları için. */
export const binlik = (n) => bicim.format(n)

// Okunuş (bot sahibinin isteği): kentilyonlu tutarlar rakamla okunmuyordu. 1 milyar ve üstü sayı,
// en büyük birimle ve tek ondalıkla, küsurat atılarak (yuvarlanmaz) yazılır: 16.523.… → "16,5 kentilyon".
const OKUNUS_BIRIMLERI = [
  [1e33, 'desilyon', 'decillion'], [1e30, 'nonilyon', 'nonillion'], [1e27, 'oktilyon', 'octillion'],
  [1e24, 'septilyon', 'septillion'], [1e21, 'sekstilyon', 'sextillion'], [1e18, 'kentilyon', 'quintillion'],
  [1e15, 'katrilyon', 'quadrillion'], [1e12, 'trilyon', 'trillion'], [1e9, 'milyar', 'billion'],
]
export const OKUNUS_ESIGI = 1e9
const okunusSayisi = new Intl.NumberFormat(YEREL, { maximumFractionDigits: 1 })

/** 16523000000000000000 → "16,5 kentilyon"; 1 milyarın altında null. */
export function okunus(n) {
  if (!Number.isFinite(n) || Math.abs(n) < OKUNUS_ESIGI) return null
  const [bolen, tr, en] = OKUNUS_BIRIMLERI.find(([b]) => Math.abs(n) >= b)
  const deger = Math.trunc((n / bolen) * 10) / 10
  return `${okunusSayisi.format(deger)} ${EN ? en : tr}`
}

const kompakt = new Intl.NumberFormat(YEREL, { notation: 'compact', maximumFractionDigits: 1 })
const KISA_ADLAR = [[1e33, 'Des', 'Dc'], [1e30, 'Non', 'No'], [1e27, 'Okt', 'Oc'], [1e24, 'Sep', 'Sp'], [1e21, 'Sek', 'Sx'], [1e18, 'Ken', 'Qi'], [1e15, 'Kat', 'Qa']]

/** Dar yerler için kısa tutar: "2,5 Mr", "3,2 Ken". Intl trilyonda durup "3.023.931 Tn" yazıyordu. */
export function kisaTutar(n) {
  const birim = KISA_ADLAR.find(([b]) => Math.abs(n) >= b)
  return birim ? `${okunusSayisi.format(Math.trunc((n / birim[0]) * 10) / 10)} ${EN ? birim[2] : birim[1]}` : kompakt.format(n)
}

// Mesajdaki binlik ayırıcılı sayılar: önünde ve arkasında başka rakam ya da ondalık yok.
const AYRILMIS_SAYI = EN ? /(?<![\d.,])-?\d{1,3}(?:,\d{3})+(?![\d]|[.,]\d)/g : /(?<![\d.,])-?\d{1,3}(?:\.\d{3})+(?![\d]|[.,]\d)/g

/**
 * Metnin her satırındaki 1 milyar ve üstü tutarların okunuşunu satırın altına yazar. Botun gönderdiği
 * her metin buradan geçer (lib/outgoing.js), komutlar ayrıca bir şey çağırmaz.
 */
export function okunusEkle(metin) {
  if (typeof metin !== 'string' || !metin) return metin
  return metin.split('\n').map((satir) => {
    const okunuslar = (satir.match(AYRILMIS_SAYI) ?? [])
      .map((m) => okunus(Number(m.replace(/[.,]/g, ''))))
      .filter(Boolean)
    if (!okunuslar.length) return satir
    return `${satir}\n   ↳ ${[...new Set(okunuslar)].join('  •  ')}`
  }).join('\n')
}

// Ayrı yazılabilen birimler. Tek harfliler ("50m", "2k") yalnızca sayıya bitişik kabul edilir,
// ayrı "m" ya da "k" başka bir şey olabilir.
// İngilizce birimler her iki dilde de kabul edilir (Faz 97). "b" milyar, "t" trilyondur (İngilizce kısaltma).
const BIRIMLER = {
  bin: 1e3, milyon: 1e6, milyar: 1e9, trilyon: 1e12, katrilyon: 1e15, kentilyon: 1e18, sekstilyon: 1e21,
  septilyon: 1e24, oktilyon: 1e27, nonilyon: 1e30, desilyon: 1e33,
  thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12, quadrillion: 1e15, quintillion: 1e18, sextillion: 1e21,
  septillion: 1e24, octillion: 1e27, nonillion: 1e30, decillion: 1e33,
}
const KISA_BIRIMLER = { k: 1e3, m: 1e6, b: 1e9, bn: 1e9, t: 1e12 }

// Binlik ayırıcı dile göredir: Türkçede 50.000.000, İngilizcede 50,000,000.
const AYIRICI = EN ? ',' : '.'
const BINLIK_NOKTALI = EN ? /^\d{1,3}(?:,\d{3})+$/ : /^\d{1,3}(?:\.\d{3})+$/
const SAYI_BIRIM = /^(\d+(?:[.,]\d+)?)([a-zçğıöşü]*)$/

/**
 * "1,5" × 1e9 → 1500000000; küsurat aşağı yuvarlanır. Birimler 10'un kuvveti olduğu için rakamlar metin olarak
 * kaydırılır: 3 × 1e30 kayan noktada 3,0000000000000003e30 çıkıyordu.
 */
function carp(sayi, birim) {
  const [tam, kusur = ''] = sayi.replace(',', '.').split('.')
  const hane = Math.round(Math.log10(birim))
  return Number(`${tam}${kusur.padEnd(hane, '0').slice(0, hane)}`)
}

const birimOf = (arg) => BIRIMLER[arg?.toLocaleLowerCase('tr')]

/**
 * Komut argümanlarındaki yazılı tutarları düz sayıya çevirir: "50 milyon", "50milyon", "1,5 milyar",
 * "50m", "50.000.000" → "50000000". Komutlar bu sayede yalnızca rakam okur. Birimsiz ondalık
 * ("0,25", "2.5") olduğu gibi kalır: `.faizkararı` ve `.crash` onu kendisi okur.
 */
export function miktarlariCoz(args) {
  const sonuc = []
  for (let i = 0; i < args.length; i++) {
    const ham = args[i]
    const a = ham.toLocaleLowerCase('tr')

    const noktali = BINLIK_NOKTALI.test(a)
    const m = noktali ? [a, a.replaceAll(AYIRICI, ''), ''] : SAYI_BIRIM.exec(a)
    const bitisik = m?.[2]
    const birim = m && (bitisik ? (BIRIMLER[bitisik] ?? KISA_BIRIMLER[bitisik]) : birimOf(args[i + 1]))
    const n = birim ? carp(m[1], birim) : noktali ? Number(m[1]) : null

    // Sınırı aşan tutar çevrilmez, komut onu geçersiz sayar.
    if (!tutarGecerli(n)) {
      sonuc.push(ham)
      continue
    }

    sonuc.push(rakam(n))
    if (birim && !bitisik) i++
  }
  return sonuc
}

/**
 * Alımda XP bütçesi: "1000000000 xp", "1000xp" ya da "hepsi" (cüzdanın tamamı). `xp` kelimesi ve `hepsi` yoksa
 * null döner, komut kelimeyi adet sayar. Kelimeler handler'dan geçmiş `args`'tır: "1 milyar" çoktan rakamdır.
 *
 * @returns {{ butce: number } | { hata: true } | null}
 */
export function xpButcesi(kelimeler, cuzdan) {
  const k = kelimeler.map((x) => String(x).toLocaleLowerCase('tr'))
  if (k.some((x) => ['hepsi', 'tümü', 'tumu'].includes(x))) return { butce: Math.max(0, cuzdan) }
  if (!k.some((x) => x === 'xp' || /^\d+xp$/.test(x))) return null
  const n = Number(k.map((x) => x.replace(/xp$/, '')).find((x) => /^\d+$/.test(x)))
  return tutarGecerli(n) && n > 0 ? { butce: n } : { hata: true }
}
