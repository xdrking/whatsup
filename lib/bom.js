// Bom (Faz 139): elden ele dolaşan bomba. Elinde tuttuğun her saniye havuzdan pay kazandırır, ama bomba kimin elinde
// patlarsa o her şeyini kaybeder; hiç tutmayan da pay almaz. Fitil gizlidir, patlayana kadar hiçbir yere verilmez.
import { randomInt } from 'node:crypto'
import { havuz, ortakMasa } from './ortakTur.js'

export const LOBI_MS = 60_000
export const AZAMI_KISI = 10
/** Bomba alındıktan sonra atılana kadar en az bu kadar tutulur: iki kişi arasında ping pong olmasın. */
export const EN_AZ_TUT_MS = 1500
export const FITIL_EN_AZ = 12_000
const FITIL_ORTALAMA = 22_000
export const FITIL_EN_COK = 90_000

/** Fitil: ilk 12 sn güvenli, sonra her saniye aynı tehlikede (üstel dağılım), geçen süre ipucu vermez. */
export function fitilKur(rnd = randomInt) {
  const u = (rnd(1_000_000) + 1) / 1_000_000
  return Math.min(FITIL_EN_COK, Math.round(FITIL_EN_AZ - Math.log(u) * FITIL_ORTALAMA))
}

/** `an` anında herkesin bombayı tuttuğu toplam süre; bombayı tutanınki de işler. */
function sureler(tur, biletler, an) {
  const v = tur.veri
  const tutan = v.tutan ?? ilkTutan(tur, biletler)
  const alis = v.alis ?? tur.baslangic
  const s = Object.fromEntries(biletler.map((b) => [b.user_jid, v.sureler?.[b.user_jid] ?? 0]))
  s[tutan] += Math.max(0, an - alis)
  return { tutan, alis, sureler: s }
}
// İlk tutan masa açılırken çekilen zardan çıkar; katılan sayısı o an bilinmediği için kalanla bulunur.
const ilkTutan = (tur, biletler) => biletler[tur.veri.ilk % biletler.length].user_jid

/**
 * Havuz sağ kalanlara tutma sürelerine göre bölünür; bomba hiç el değiştirmediyse eşit. Artık en çok tutanındır.
 * @returns {Map<string, number>}
 */
export function paylar(toplam, kaybeden, tutmaSureleri) {
  const sag = Object.entries(tutmaSureleri).filter(([u]) => u !== kaybeden).sort((a, b) => b[1] - a[1])
  const toplamSure = sag.reduce((a, [, s]) => a + s, 0)
  const pay = new Map(sag.map(([u, s]) => [u, Math.floor(toplamSure ? toplam * (s / toplamSure) : toplam / sag.length)]))
  const artik = toplam - [...pay.values()].reduce((a, b) => a + b, 0)
  pay.set(sag[0][0], pay.get(sag[0][0]) + artik)
  return pay
}

const masa = ortakMasa('bom', {
  lobiMs: LOBI_MS, enAz: 2, azami: AZAMI_KISI,
  kur: () => ({ fitil: fitilKur(), ilk: randomInt(1000), sayac: 0 }),
  bilet: () => [1],
  bitti(tur, biletler, now) {
    const bitis = tur.baslangic + tur.veri.fitil
    if (now < bitis) return null
    const d = sureler(tur, biletler, bitis)
    return { bitis, odemeler: paylar(havuz(biletler), d.tutan, d.sureler) }
  },
})
export const { katil: bomKatil, baslat: bomBaslat } = masa

/**
 * Bombayı atar. `hedef` (kimlik ya da sıra numarası) yoksa rastgele biri. Bombayı sana atana geri atılmaz (iki kişi kaldıysa atılır).
 * @returns {{ yok?: true, degil?: string, erken?: number, geri?: true, bulunamadi?: true, kime?: string } | null}
 */
export function bomAt({ chatJid, userJid, hedef = null, now = Date.now(), rnd = randomInt }) {
  return masa.hamle(chatJid, now, (tur, biletler) => {
    const d = sureler(tur, biletler, now)
    if (!biletler.some((b) => b.user_jid === userJid)) return { yok: true }
    if (d.tutan !== userJid) return { degil: d.tutan }
    if (now - d.alis < EN_AZ_TUT_MS) return { erken: EN_AZ_TUT_MS - (now - d.alis) }
    const digerleri = biletler.filter((b) => b.user_jid !== userJid)
    const uygun = digerleri.length > 1 ? digerleri.filter((b) => b.user_jid !== tur.veri.onceki) : digerleri
    const kime = hedef === null ? uygun[rnd(uygun.length)] : digerleri.find((b) => b.user_jid === hedef || b.sira === hedef)
    if (!kime) return { bulunamadi: true }
    if (!uygun.includes(kime)) return { geri: true }
    return { kime: kime.user_jid, veri: { ...tur.veri, tutan: kime.user_jid, alis: now, onceki: userJid, sureler: d.sureler, sayac: tur.veri.sayac + 1 } }
  })
}

/** Görülebilen durum. Fitilin süresi yalnızca bitince `bitis`'ten anlaşılır. */
export function bomDurumu(chatJid, now = Date.now()) {
  const { veri, ...tur } = masa.oku(chatJid, now)
  const oynandi = tur.faz === 'oyun' || tur.faz === 'bitti'
  const bos = { tutan: '', alis: 0, onceki: '', sayac: 0, sureler: {} }
  const d = oynandi ? { ...sureler({ ...tur, veri }, tur.biletler, tur.faz === 'bitti' ? tur.bitis : now), onceki: veri.onceki ?? '', sayac: veri.sayac } : bos
  return { ...tur, havuz: havuz(tur.biletler), ...d }
}
