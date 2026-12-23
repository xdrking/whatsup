// Tombala (Faz 139): klasik 90 numaralı tombala. Kartı bot tutar, çıkan numara kendiliğinden işaretlenir: kimse
// "çinko" demeyi kaçırdı diye kaybetmez. Çekiliş sırası masa açılırken karılır ve çıkana kadar hiçbir yere verilmez.
// Kim ne kazandı saklanmaz, kartlardan ve sıradan her bakışta hesaplanır.
import { randomInt } from 'node:crypto'
import { havuz, ortakMasa } from './ortakTur.js'

export const LOBI_MS = 90_000
export const ARALIK_MS = 2500
export const AZAMI_KART = 4
export const AZAMI_KISI = 20
/** Havuzun payları: birinci çinko, ikinci çinko, tombala. Küsurat tombalanındır. */
export const PAYLAR = [0.2, 0.25, 0.55]
const SUTUN = 9
const SATIR_SAYISI = 5

function karistir(dizi, rnd) {
  const k = [...dizi]
  for (let i = k.length - 1; i > 0; i -= 1) {
    const j = rnd(i + 1)
    ;[k[i], k[j]] = [k[j], k[i]]
  }
  return k
}

/** Çekiliş sırası: 1-90 karışık. */
export const cekilisKur = (rnd = randomInt) => karistir(Array.from({ length: 90 }, (_, i) => i + 1), rnd)

/** Kart: 3 satır × 9 sütun, satırda 5 numara, boş kutu 0. Sütun c onlar basamağıdır (ilk 1-9, son 80-90). */
export function kartKur(rnd = randomInt) {
  let satirlar
  do {
    satirlar = Array.from({ length: 3 }, () => new Set(karistir([...Array(SUTUN).keys()], rnd).slice(0, SATIR_SAYISI)))
  } while (![...Array(SUTUN).keys()].every((c) => satirlar.some((s) => s.has(c))))
  const kart = Array.from({ length: 3 }, () => Array(SUTUN).fill(0))
  for (let c = 0; c < SUTUN; c += 1) {
    const ilk = c === 0 ? 1 : c * 10
    const son = c === 8 ? 90 : c * 10 + 9
    const dolu = [0, 1, 2].filter((r) => satirlar[r].has(c))
    const sayilar = karistir(Array.from({ length: son - ilk + 1 }, (_, i) => ilk + i), rnd).slice(0, dolu.length).sort((a, b) => a - b)
    dolu.forEach((r, i) => { kart[r][c] = sayilar[i] })
  }
  return kart
}

/** Kartın birinci, ikinci ve üçüncü satırının dolduğu çekiliş sırası (1'den başlar). */
function kartAnlari(kart, yer) {
  return kart.map((satir) => Math.max(...satir.filter(Boolean).map((n) => yer.get(n)))).sort((a, b) => a - b)
}

/**
 * Üç ödülün çekiliş sırası, kazananları ve payları. Aynı numarada tamamlayan kartlar ödülü bölüşür.
 * @returns {{ sira: number, kazananlar: { user: string, kart: number, pay: number }[] }[]}
 */
export function oduller(cekilis, biletler) {
  const yer = new Map(cekilis.map((n, i) => [n, i + 1]))
  const kartlar = biletler.flatMap((b) => b.veri.map((kart, i) => ({ user: b.user_jid, kart: i, anlar: kartAnlari(kart, yer) })))
  const toplam = havuz(biletler)
  let kalan = toplam
  return PAYLAR.map((oran, i) => {
    const sira = Math.min(...kartlar.map((k) => k.anlar[i]))
    const tutan = kartlar.filter((k) => k.anlar[i] === sira)
    const odul = i === 2 ? kalan : Math.floor(toplam * oran)
    const birim = Math.floor(odul / tutan.length)
    // Bölünmeyen artık sonraki ödüle kalır, tombalada ilk kazanana.
    const artik = i === 2 ? odul - birim * tutan.length : 0
    kalan -= birim * tutan.length + artik
    return { sira, kazananlar: tutan.map((k, j) => ({ user: k.user, kart: k.kart, pay: birim + (j === 0 ? artik : 0) })) }
  })
}

const masa = ortakMasa('tombala', {
  lobiMs: LOBI_MS, enAz: 2, azami: AZAMI_KISI, azamiAdet: AZAMI_KART,
  kur: () => ({ cekilis: cekilisKur() }),
  bilet: (adet) => Array.from({ length: adet }, () => kartKur()),
  bitti(tur, biletler, now) {
    const o = oduller(tur.veri.cekilis, biletler)
    const bitis = tur.baslangic + o[2].sira * ARALIK_MS
    if (now < bitis) return null
    const odemeler = new Map()
    for (const { user, pay } of o.flatMap((x) => x.kazananlar)) odemeler.set(user, (odemeler.get(user) ?? 0) + pay)
    return { bitis, odemeler }
  },
})
export const { katil: tombalaKatil, baslat: tombalaBaslat } = masa

/**
 * Görülebilen durum: çıkmış numaralar, açılmış ödüller, kartlar. Sıradaki numaralar dönmez.
 * @returns {{ faz: string, id: number, acan: string, fiyat: number, baslangic: number, bitis: number, havuz: number, cikan: number[], oduller: object[], biletler: object[] }}
 */
export function tombalaDurumu(chatJid, now = Date.now()) {
  const { veri, ...tur } = masa.oku(chatJid, now)
  const oynandi = tur.faz === 'oyun' || tur.faz === 'bitti'
  const hepsi = oynandi ? oduller(veri.cekilis, tur.biletler) : []
  const adet = tur.faz === 'bitti' ? hepsi[2].sira : oynandi ? Math.min(hepsi[2].sira, Math.floor((now - tur.baslangic) / ARALIK_MS)) : 0
  const cikan = oynandi ? veri.cekilis.slice(0, adet) : []
  const set = new Set(cikan)
  return {
    ...tur, havuz: havuz(tur.biletler), cikan,
    oduller: PAYLAR.map((_, i) => (hepsi[i] && hepsi[i].sira <= adet ? hepsi[i] : null)),
    // Kalan: kişinin en iyi kartında tombalaya eksik numara sayısı.
    biletler: tur.biletler.map((b) => ({ ...b, kalan: Math.min(...b.veri.map((k) => k.flat().filter((n) => n && !set.has(n)).length)) })),
  }
}
