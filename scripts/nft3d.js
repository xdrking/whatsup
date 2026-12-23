// 3D NFT serisinin görsellerini üretir: `node scripts/nft3d.js [ad]` → lib/nft3d/<ad>.png (saydam zemin).
// `node scripts/nft3d.js opus hareket` hareketli sürümü üretir (.mp4 ve .webp).
// Küçük bir ışın izleyicidir (mesafe fonksiyonları); bot ve panel yalnızca hazır PNG'yi okur, burada çizim yapmaz.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { availableParallelism, tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Worker, isMainThread, workerData } from 'node:worker_threads'
import sharp from 'sharp'

const BOY = workerData?.boy ?? Number(process.env.BOY ?? 620)
const ORNEK = 2 // kenar yumuşatma: piksel başına ORNEK² ışın
const { abs, cos, exp, hypot, max, min, PI, sin, sqrt } = Math

const kis = (x, a = 0, b = 1) => max(a, min(b, x))
const kar = (a, b, k) => a + (b - a) * k
const karRenk = (a, b, k) => [kar(a[0], b[0], k), kar(a[1], b[1], k), kar(a[2], b[2], k)]
const birim = (v) => { const u = hypot(...v) || 1; return [v[0] / u, v[1] / u, v[2] / u] }
const carp = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const yumusak = (a, b, x) => { const k = kis((x - a) / (b - a)); return k * k * (3 - 2 * k) }
const hsl = (h, l = 0.55) => [0, 1, 2].map((i) => kis(l + 0.45 * cos(2 * PI * (h - i / 3))))

// Mesafe fonksiyonları
const kure = (x, y, z, r) => hypot(x, y, z) - r
const elips = (x, y, z, a, b, c) => { const k = hypot(x / a, y / b, z / c); return k < 1e-4 ? -min(a, b, c) : (k * (k - 1)) / hypot(x / a / a, y / b / b, z / c / c) }
const simit = (x, y, z, R, r) => hypot(hypot(x, z) - R, y) - r
const kutu = (x, y, z, a, b, c, r) => { const q = [abs(x) - a, abs(y) - b, abs(z) - c]; return hypot(max(q[0], 0), max(q[1], 0), max(q[2], 0)) + min(max(...q), 0) - r }
/** a'dan b'ye uzanan, yarıçapı ra'dan rb'ye incelen kapsül. */
const kol = (x, y, z, a, b, ra, rb = ra) => {
  const [bx, by, bz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const k = kis(((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz))
  return (hypot(x - a[0] - bx * k, y - a[1] - by * k, z - a[2] - bz * k) - kar(ra, rb, k)) * 0.9
}
const kaynas = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25 }
const enYakin = (...ciftler) => ciftler.reduce((a, b) => (b[0] < a[0] ? b : a))

const ALTIN = { renk: [1, 0.72, 0.2], metal: 0.9 }
const SIYAH = { renk: [0.02, 0.02, 0.05], metal: 0.35 }
const BEYAZ = { renk: [0.95, 0.96, 1], metal: 0.12 }
const isik = (renk) => ({ renk, metal: 0.1, isima: 1 })

const dugum = Array.from({ length: 150 }, (_, i) => {
  const a = (i / 150) * 2 * PI
  return [(sin(a) + 2 * sin(2 * a)) * 0.34, (cos(a) - 2 * cos(2 * a)) * 0.34, -sin(3 * a) * 0.36]
})

const zar = (n) => { const k = sin(n * 127.1 + 311.7) * 43758.5453; return k - Math.floor(k) }

// Kendini çizen robot (Opus 5.6): tuvaldeki resim sahnenin kendisidir, kamera içine girer ve döngü başa bağlanır.
// `ZAMAN` 0-1 arası döner. Tuval kameraya dik bir karedir: yaklaşınca ekranı tam doldurur.
let ZAMAN = 0
const TUVAL = { x: 0.66, y: 0.36, boy: 1.7 }
const UZAK = 6 // kameranın baştaki uzaklığı
const GENIS = 4 // o uzaklıkta görünen genişlik
const YAKINLIK = TUVAL.boy / GENIS

/** `an` 0'da bütün oda, 1'de yalnızca tuval görünür; yakınlaşma hızı sabit olduğu için dönüş yeri belli olmaz. */
const kamera = (an) => {
  const k = YAKINLIK ** an
  const pay = (1 - k) / (1 - YAKINLIK)
  return { goz: [TUVAL.x * pay, TUVAL.y * pay, UZAK * k], genis: GENIS * k }
}

const TURUNCU = { renk: [0.95, 0.3, 0.1], metal: 0.22 }
const KREM = { renk: [1, 0.93, 0.82], metal: 0.14 }
const BERE = { renk: [0.75, 0.03, 0.2], metal: 0.02 }
const AHSAP = { renk: [0.5, 0.24, 0.1], metal: 0.08 }
const KROM = { renk: [0.8, 0.86, 1], metal: 1, yanar: 0.5 }
const ISIK_GOZ = isik([0.05, 0.85, 1])
const TUVAL_BOYASI = { ...isik([0.35, 0.4, 0.6]), tuval: true }
const BOYALAR = [[1, 0.15, 0.2], [1, 0.65, 0.05], [0.1, 0.85, 0.45], [0.1, 0.5, 1], [0.7, 0.2, 1]].map((renk) => ({ renk, metal: 0.25 }))
const AMPUL = [isik([1, 0.75, 0.25]), isik([1, 0.35, 0.5]), isik([0.2, 0.95, 0.8])]

// Robotun pozu karede sabittir, bir kez hesaplanır.
let pozAni = -1
let poz
function robotPozu() {
  if (pozAni === ZAMAN) return poz
  pozAni = ZAMAN
  const z = ZAMAN
  const boyar = yumusak(0.04, 0.17, z) * (1 - yumusak(0.5, 0.64, z))
  const vurus = 2 * PI * z * 5
  const el = [
    kar(-0.52, 0.3 + 0.2 * sin(vurus * 0.4), boyar),
    kar(-0.28, -0.24 + 0.14 * sin(vurus), boyar) + 0.03 * sin(2 * PI * z),
    kar(0.95, 0.42, boyar),
  ]
  const kirp = min(...[0.1, 0.36, 0.7, 0.96].map((a) => yumusak(0.008, 0.028, abs(z - a))))
  const don = kar(-0.02, 1.05, boyar)
  poz = {
    el, kirp, mutlu: z > 0.7 && z < 0.96,
    uc: [el[0] + 0.1, el[1] + kar(0.3, 0.1, boyar), el[2] - kar(0.1, 0.38, boyar)],
    sap: [el[0] - 0.05, el[1] - kar(0.16, 0.06, boyar), el[2] + 0.1],
    boya: BOYALAR[Math.floor(z * 10) % 5],
    c: cos(don), s: sin(don), egik: 0.07 * sin(2 * PI * z * 2), zipla: 0.025 * sin(2 * PI * z * 2),
  }
  return poz
}

const ROBOT = [-1.02, 0, 0.6]
function robot(X, Y, Z) {
  const p = robotPozu()
  const [x, y, z] = [X - ROBOT[0], Y - p.zipla, Z - ROBOT[2]]
  let en = 9
  let boya = KREM
  const dene = (u, b) => { if (u < en) { en = u; boya = b } }
  // Gövde ve bacaklar
  dene(kaynas(elips(x, y + 0.78, z, 0.4, 0.46, 0.36), elips(x, y + 0.42, z, 0.26, 0.2, 0.24), 0.12), TURUNCU)
  dene(kol(abs(x), Y, z, [0.18, -1.15, 0], [0.19, -1.6, 0.03], 0.085), SIYAH)
  dene(elips(abs(x) - 0.2, Y + 1.63, z - 0.09, 0.16, 0.12, 0.24), KREM)
  dene(elips(x, y + 0.72, z - 0.34, 0.11, 0.11, 0.05), ISIK_GOZ)
  dene(simit(x, z - 0.345, y + 0.72, 0.125, 0.022), ALTIN)
  // Baş: kendi ekseninde döner
  const [a, b, c] = [x * p.c - z * p.s, y - 0.12 - x * p.egik, z * p.c + x * p.s]
  const ax = abs(a)
  dene(kutu(a, b, c, 0.34, 0.24, 0.24, 0.15), KREM)
  dene(kutu(a, b + 0.02, c - 0.37, 0.29, 0.18, 0.005, 0.06), SIYAH)
  if (p.mutlu) dene(max(simit(ax - 0.16, c - 0.44, b - 0.0, 0.075, 0.024), -(b - 0.0)), ISIK_GOZ)
  else dene(elips(ax - 0.16, b - 0.03, c - 0.435, 0.062, 0.012 + 0.085 * p.kirp, 0.022), ISIK_GOZ)
  dene(max(simit(a, c - 0.44, b + 0.09, 0.06, 0.014), b + 0.105), ISIK_GOZ)
  dene(hypot(max(abs(ax - 0.52) - 0.03, 0), max(hypot(b, c) - 0.1, 0)) - 0.025, ALTIN)
  const [ba, bb] = [a * 0.97 + (b - 0.42) * 0.24, (b - 0.42) * 0.97 - a * 0.24]
  dene(kaynas(elips(ba + 0.05, bb - 0.05, c, 0.47, 0.15, 0.43), kol(ba, bb, c, [0, 0.15, 0], [0.03, 0.27, 0], 0.035, 0.028), 0.06), BERE)
  // Kollar, fırça ve palet
  dene(kol(X, Y, Z, [-0.72, -0.55, 0.68], [(p.el[0] - 0.72) / 2 - 0.02, (p.el[1] - 0.55) / 2 - 0.16, (p.el[2] + 0.68) / 2 + 0.06], 0.07), SIYAH)
  dene(kol(X, Y, Z, [(p.el[0] - 0.72) / 2 - 0.02, (p.el[1] - 0.55) / 2 - 0.16, (p.el[2] + 0.68) / 2 + 0.06], p.el, 0.07), SIYAH)
  dene(kure(X - p.el[0], Y - p.el[1], Z - p.el[2], 0.105), KREM)
  dene(kol(X, Y, Z, p.sap, p.uc, 0.022, 0.026), ALTIN)
  dene(kure(X - p.uc[0], Y - p.uc[1], Z - p.uc[2], 0.05), p.boya)
  dene(kol(X, Y, Z, [-1.32, -0.55, 0.68], [-1.5, -0.8, 0.95], 0.07), SIYAH)
  dene(kure(X + 1.48, Y + 0.8, Z - 1, 0.105), KREM)
  const [u, v, w] = [X + 1.42, (Y + 0.7) * 0.75 - (Z - 1.12) * 0.66, (Z - 1.12) * 0.75 + (Y + 0.7) * 0.66]
  dene(max(hypot(u / 1.25, v) - 0.23, abs(w) - 0.018) * 0.8, AHSAP)
  for (let i = 0; i < 5; i++) { // 5 boya, duvarda 6 ampul: 5.6
    const k = 0.35 + i * 1.15
    dene(elips(u - 0.2 * cos(k), v - 0.15 * sin(k), w - 0.02, 0.05, 0.05, 0.035), BOYALAR[i])
  }
  return [en * 0.92, boya]
}

function sehpa(X, Y, Z) {
  const [x, y] = [X - TUVAL.x, Y - TUVAL.y]
  const y2 = TUVAL.boy / 2
  const tuval = kutu(x, y, Z + 0.04, y2, y2, 0.04, 0)
  const cita = max(abs(max(abs(x), abs(y)) - y2 - 0.055) - 0.055, abs(Z + 0.01) - 0.06)
  let ayak = kol(abs(x), Y, Z, [0.25, 1.3, -0.14], [0.72, -1.72, -0.02], 0.045)
  ayak = min(ayak, kol(x, Y, Z, [0, 1.3, -0.16], [0, -1.72, -1.1], 0.045), kutu(x, Y + 0.66, Z - 0.02, 0.8, 0.02, 0.09, 0.02))
  return enYakin([tuval, TUVAL_BOYASI], [cita, ALTIN], [ayak, AHSAP])
}

const DUVAR = -1.7
const ZEMIN = -1.74
const HALI_R = (x, z) => hypot(x + 0.3, (z - 0.4) * 1.3)
// `renkli`: rengi yere göre değişen yüzey; renk yalnızca boyanırken hesaplanır.
const DUVAR_BOYASI = {
  metal: 0,
  renkli(x, y, z) {
    const zemin = karRenk([0.05, 0.3, 0.42], [0.2, 0.1, 0.42], kis(y * 0.3 + 0.45))
    const parilti = 1.5 * exp(-3.2 * max(0, neon(x, y, z)))
    return [zemin[0] + parilti, zemin[1] + parilti * 0.32, zemin[2] + parilti * 0.12]
  },
}
const TAHTA = {
  metal: 0.2,
  renkli(x) {
    const no = x / 0.42
    return abs(no - Math.round(no)) < 0.02 ? [0.08, 0.03, 0.05] : karRenk([0.4, 0.17, 0.12], [0.5, 0.24, 0.15], zar(Math.floor(no) + 9))
  },
}
const HALI = { metal: 0, renkli: (x, y, z) => (HALI_R(x, z) > 1.4 ? [1, 0.7, 0.25] : [0.1, 0.45, 0.45]) }

/** Duvardaki neon "5.6". */
const NEON = isik([1, 0.3, 0.1])
const BES = [[0.2, 0.36], [-0.17, 0.36], [-0.2, 0.05]] // 5'in köşeleri, sonra karnının yayı
for (let i = 0; i <= 10; i++) { const a = 2.3 - i * 0.46; BES.push([-0.03 + 0.23 * cos(a), -0.12 + 0.23 * sin(a)]) }
function neon(X, Y, Z) {
  const [x, y, z] = [X + 1.45, Y - 1.62, Z - DUVAR - 0.1]
  const cizgi = (u, a, b) => kol(u, y, z, [...a, 0], [...b, 0], 0.035)
  let en = min(hypot(x, y + 0.32, z) - 0.06, hypot(hypot(x - 0.42, y + 0.12) - 0.23, z) - 0.035, cizgi(x - 0.42, [-0.22, -0.06], [0.1, 0.4]))
  for (let i = 1; i < BES.length; i++) en = min(en, cizgi(x + 0.42, BES[i - 1], BES[i]))
  return en
}

function oda(x, y, z) {
  let sonuc = [z - DUVAR, DUVAR_BOYASI]
  if (y - ZEMIN < sonuc[0]) sonuc = [y - ZEMIN, TAHTA]
  const hali = max(HALI_R(x, z) - 1.55, y - ZEMIN - 0.03) * 0.75
  return hali < sonuc[0] ? [hali, HALI] : sonuc
}

const ampulYeri = (i) => [-2.1 + i * 0.86, 2.36 - 0.16 * sin((i + 0.5) * 1.9) ** 2, DUVAR + 0.45]

const SAHNELER = {
  opus: {
    kare: 64,
    harita(x, y, z) {
      let en = oda(x, y, z)
      // Uzaktaki parçalara tek tek bakılmaz, kutularının uzaklığı yeter.
      const parca = (kaba, ciz) => {
        if (kaba >= en[0]) return
        const u = kaba > 0.3 ? [kaba, KREM] : ciz(x, y, z)
        if (u[0] < en[0]) en = u
      }
      parca(kutu(x + 0.55, y + 0.5, z - 0.65, 1.35, 1.28, 0.68, 0), robot)
      parca(kutu(x - TUVAL.x, y + 0.2, z + 0.5, 1, 1.6, 0.72, 0), sehpa)
      parca(kutu(x + 1.45, y - 1.62, z - DUVAR - 0.1, 0.75, 0.5, 0.05, 0), (a, b, c) => [neon(a, b, c), NEON])
      const kediBoyu = 0.3
      parca(kure(x - 1.5, y + 1.42, z - 0.75, 0.46), (a, b, c) => {
        const [d, boya] = SAHNELER.kedi.harita(((a - 1.5) * 0.85 + (c - 0.75) * 0.5) / kediBoyu, (b + 1.4) / kediBoyu, ((c - 0.75) * 0.85 - (a - 1.5) * 0.5) / kediBoyu)
        return [d * kediBoyu, boya]
      })
      for (let i = 0; i < 6; i++) {
        const [a, b, c] = ampulYeri(i)
        const d = kure(x - a, y - b, z - c, 0.085)
        if (d < en[0]) en = [d, AMPUL[i % 3]]
        if (i && d < 0.9) {
          const kablo = kol(x, y, z, ampulYeri(i - 1), [a, b, c], 0.012)
          if (kablo < en[0]) en = [kablo, SIYAH]
        }
      }
      return en
    },
  },
  kedi: {
    don: [0.12, -0.42],
    genis: 2.95,
    harita(x, y, z) {
      const ax = abs(x)
      let g = kaynas(elips(x, y + 0.56, z + 0.05, 0.56, 0.62, 0.5), elips(x, y - 0.33, z - 0.08, 0.6, 0.5, 0.5), 0.12)
      g = kaynas(g, kol(ax, y, z, [0.36, 0.6, 0.05], [0.45, 0.93, 0.03], 0.21, 0.07), 0.08)
      g = kaynas(g, kol(ax, y, z, [0.24, -0.4, 0.34], [0.24, -1.02, 0.48], 0.15, 0.17), 0.08)
      g = kaynas(g, kol(x, y, z, [0.35, -1, -0.3], [0.95, -0.85, -0.25], 0.13, 0.12), 0.1)
      g = kaynas(g, kol(x, y, z, [0.95, -0.85, -0.25], [1.05, -0.2, -0.2], 0.12, 0.1), 0.12)
      g = kaynas(g, kaynas(elips(ax - 0.1, y - 0.18, z - 0.55, 0.13, 0.1, 0.09), 9, 0.01), 0.06)
      return enYakin(
        [g, { renk: [0.8, 0.86, 1], metal: 1, yanar: 0.55 }],
        [elips(ax - 0.24, y - 0.4, z - 0.5, 0.125, 0.155, 0.09), isik([0.1, 0.95, 1])],
        [elips(ax - 0.235, y - 0.4, z - 0.575, 0.035, 0.12, 0.04), SIYAH],
        [elips(x, y - 0.26, z - 0.63, 0.06, 0.042, 0.04), isik([1, 0.3, 0.65])],
        [simit(x, y + 0.13, z - 0.03, 0.43, 0.065), { renk: [1, 0.12, 0.35], metal: 0.4 }],
        [kure(x, y + 0.27, z - 0.5, 0.13), ALTIN],
      )
    },
  },
  gezegen: {
    don: [0.32, -0.3],
    harita(x, y, z) {
      const [c, s] = [cos(0.42), sin(0.42)]
      const [u, v] = [x * c + y * s, y * c - x * s]
      const r = hypot(u, z)
      const dal = v * 9 + 0.55 * sin(u * 5 + z * 3) + 0.3 * sin(z * 9 - u * 4)
      const bant = karRenk([0.45, 0.12, 0.95], [1, 0.32, 0.6], 0.5 + 0.5 * sin(dal))
      const halka = max(abs(v) - 0.018, abs(r - 1.12) - 0.2) * 0.8
      return enYakin(
        [kure(x, y, z, 0.74), { renk: karRenk(bant, [1, 0.75, 0.3], yumusak(0.55, 0.95, sin(dal * 0.5 + 1))), metal: 0.18, hale: [0.6, 0.4, 1] }],
        [halka, { renk: karRenk([0.2, 0.9, 1], [1, 0.8, 0.3], 0.5 + 0.5 * sin(r * 52)), metal: 0.6 }],
        [kure(x - 0.82, y - 0.78, z - 0.25, 0.17), { renk: [0.85, 0.9, 1], metal: 0.15 }],
        [kure(x + 0.88, y + 0.72, z - 0.45, 0.11), isik([0.15, 1, 0.75])],
        [kure(x + 0.72, y - 0.92, z, 0.055), ALTIN],
        [kure(x - 0.75, y + 0.9, z - 0.2, 0.06), ALTIN],
      )
    },
  },
  roket: {
    don: [0.18, -0.5],
    genis: 2.95,
    harita(X, Y, z) {
      const [c, s] = [cos(-0.42), sin(-0.42)]
      const [x, y] = [X * c - Y * s, X * s + Y * c]
      const cap = 0.42 * sqrt(max(0, 1 - ((y - 0.02) / 1.12) ** 2)) + 0.02
      const govde = max((hypot(x, z) - cap) * 0.62, -(y + 0.68), y - 1.14)
      const aci = Math.round(Math.atan2(z, x) / (2 * PI / 3)) * (2 * PI / 3)
      const [fx, fz] = [x * cos(aci) + z * sin(aci), z * cos(aci) - x * sin(aci)]
      const kanat = max(kutu(fx - 0.48, y + 0.62 + (fx - 0.3) * 0.75, fz, 0.23, 0.2, 0.025, 0.03), 0.2 - fx) * 0.75
      const alev = (r, boy) => elips(x, y + 0.82, z, r, boy, r)
      return enYakin(
        [govde, y > 0.62 ? { renk: [1, 0.12, 0.25], metal: 0.35 } : abs(y + 0.42) < 0.05 ? ALTIN : BEYAZ],
        [kanat, { renk: [0.45, 0.15, 1], metal: 0.45 }],
        [hypot(hypot(x, y - 0.24) - 0.17, z - 0.41) - 0.05, ALTIN],
        [elips(x, y - 0.24, z - 0.36, 0.16, 0.16, 0.09), { renk: [0.1, 0.65, 1], metal: 0.7 }],
        [simit(x, y + 0.72, z, 0.22, 0.07), { renk: [0.3, 0.33, 0.42], metal: 0.9 }],
        [alev(0.2, 0.46), isik(y < -1.0 ? [1, 0.45, 0.08] : [1, 0.85, 0.25])],
      )
    },
  },
  kurukafa: {
    don: [0.08, -0.42],
    harita(x, y, z) {
      const ax = abs(x)
      let g = kaynas(elips(x, y - 0.25, z + 0.08, 0.82, 0.78, 0.86), kutu(x, y + 0.5, z - 0.28, 0.32, 0.26, 0.24, 0.12), 0.22)
      g = kaynas(g, elips(ax - 0.5, y + 0.14, z - 0.45, 0.2, 0.15, 0.24), 0.12)
      g = max(g, -elips(ax - 0.32, y - 0.07, z - 0.78, 0.225, 0.235, 0.3))
      g = max(g, -kol(ax, y, z, [0.05, -0.12, 0.82], [0.09, -0.27, 0.8], 0.04, 0.07))
      const dis = abs(((ax + 0.08) % 0.16) - 0.08)
      g = max(g, -kutu(dis - 0.08, y + 0.63, z - 0.72, 0.008, 0.17, 0.16, 0.012))
      g = max(g, -kutu(x, y + 0.62, z - 0.74, 0.42, 0.006, 0.16, 0.012))
      return enYakin(
        [g * 0.85, { renk: [0.62, 0.9, 1], metal: 0.85, yanar: 0.7, kristal: true }],
        [kure(ax - 0.31, y - 0.06, z - 0.56, 0.115), isik([1, 0.15, 0.7])],
      )
    },
  },
  dugum: {
    don: [0.22, -0.35],
    harita(x, y, z) {
      let [d, en] = [9, 0]
      for (let i = 0; i < 150; i++) {
        const [px, py, pz] = dugum[i]
        const u = (x - px) ** 2 + (y - py) ** 2 + (z - pz) ** 2
        if (u < d) [d, en] = [u, i]
      }
      return [(sqrt(d) - 0.2) * 0.9, { renk: hsl((en / 150) * 2), metal: 0.72, yanar: 0.35 }]
    },
  },
}

const ISIK = birim([-0.55, 0.8, 0.75])
const DOLGU = birim([0.9, 0.1, 0.35])

/** Yansımada görünen stüdyo: koyu mor oda, üstte ve yanda ışık kutuları. */
function ortam([x, y, z]) {
  const r = karRenk([0.05, 0.03, 0.13], [0.35, 0.42, 0.75], yumusak(-0.6, 0.9, y))
  const kutuIsik = (a, b, g) => yumusak(g, g * 0.6, abs(a)) * yumusak(g, g * 0.6, abs(b))
  const ust = y > 0 ? kutuIsik(x + 0.45, z - 0.4, 0.42) * 1.9 : 0
  const sag = x > 0 ? kutuIsik(y - 0.05, z - 0.25, 0.5) : 0
  const sol = x < 0 ? kutuIsik(y + 0.25, z - 0.1, 0.4) : 0
  return [r[0] + ust + sag * 1.1 + sol * 0.1, r[1] + ust + sag * 0.35 + sol * 0.75, r[2] + ust + sag * 0.9 + sol * 1.1]
}

/** Işın izler; `kam` verilirse sahnenin içinden bakar ve tuvale düşen pikselleri `bosluk`'ta ayrıca döner. */
function ciz(sahne, kam) {
  const { harita } = sahne
  const mesafe = (p) => harita(p[0], p[1], p[2])[0]
  const ileri = (o, y, k) => [o[0] + y[0] * k, o[1] + y[1] * k, o[2] + y[2] * k]
  const yuru = (o, y, son, adim = 110) => {
    let k = 0.001
    for (let i = 0; i < adim && k < son; i++) {
      const d = mesafe(ileri(o, y, k))
      if (d < 0.0012) return k
      k += d
    }
    return null
  }
  const normal = (p) => {
    const e = 0.0015
    return birim([0, 1, 2].map((i) => { const a = [...p]; const b = [...p]; a[i] += e; b[i] -= e; return mesafe(a) - mesafe(b) }))
  }
  const golge = (p, y) => {
    let [k, g] = [0.03, 1]
    for (let i = 0; i < (kam ? 60 : 28) && k < 2.5; i++) {
      const d = mesafe(ileri(p, y, k))
      if (d < 0.001) return 0
      g = min(g, (10 * d) / k)
      k += max(kam ? d * 0.7 : d, 0.02)
    }
    return g
  }
  const boya = (p, bakis, derin) => {
    const m = harita(...p)[1]
    if (m.isima) {
      const yuz = kis(-carp(normal(p), bakis))
      return m.renk.map((c) => c * (0.75 + 0.45 * yuz) + 0.35 * yuz ** 6)
    }
    let n = normal(p)
    // Kristal: normal yönü ızgaraya oturtulur, yüzey elmas gibi düz yüzeylere bölünür.
    if (m.kristal) n = birim(n.map((c) => Math.round(c * 2.6) / 2.6 + c * 0.12))
    const dis = ileri(p, n, 0.006)
    const kapali = kis(1 - 2.2 * (0.12 - mesafe(ileri(p, n, 0.12))), 0.25, 1)
    const nl = max(0, carp(n, ISIK))
    const anaIsik = nl > 0 ? nl * golge(dis, ISIK) : 0
    const yuz = kis(-carp(n, bakis))
    const kenar = (1 - yuz) ** 4
    const yan = birim(ileri(bakis, n, -2 * carp(n, bakis)))
    let renk = m.renkli ? m.renkli(...p) : m.renk
    if (m.yanar) renk = karRenk(renk, hsl(yuz * 1.1 + p[1] * 0.35, 0.62), m.yanar)
    const vurus = derin || m.metal < 0.1 ? null : yuru(dis, yan, 4, 60)
    const yansi = vurus === null ? ortam(yan) : boya(ileri(dis, yan, vurus), yan, 1)
    const parlak = max(0, carp(yan, ISIK)) ** 60 * (anaIsik > 0 ? 1.3 : 0)
    const dagilan = (1 - m.metal * 0.75) * (0.24 * kapali + 0.95 * anaIsik + 0.28 * max(0, carp(n, DOLGU)))
    const gucu = kar(0.12, 0.95, m.metal)
    return [0, 1, 2].map((i) => renk[i] * dagilan
      + yansi[i] * kar(renk[i], 1, kenar) * (gucu + (1 - gucu) * kenar * 0.7) * kapali
      + parlak + (m.hale ? m.hale[i] * kenar * 0.9 : 0))
  }

  const [ex, ey] = sahne.don ?? [0, 0]
  const dondur = ([x, y, z]) => {
    const [y1, z1] = [y * cos(ex) + z * sin(ex), z * cos(ex) - y * sin(ex)]
    return [x * cos(ey) + z1 * sin(ey), y1, z1 * cos(ey) - x * sin(ey)]
  }
  const genis = kam?.genis ?? sahne.genis ?? 2.72 // sahnenin kareye sığan genişliği
  const goz = kam?.goz ?? dondur([0, 0, 5.2])
  const [derinlik, bas, son] = kam ? [goz[2], max(0.2, goz[2] - 1.7), 9] : [5.2, 3, 4.6]
  const bosluk = kam && new Float32Array(BOY * BOY)
  const cikti = Buffer.alloc(BOY * BOY * 4)
  for (let py = 0; py < BOY; py++) {
    for (let px = 0; px < BOY; px++) {
      const t = [0, 0, 0, 0]
      for (let o = 0; o < ORNEK * ORNEK; o++) {
        const sx = ((px + ((o % ORNEK) + 0.5) / ORNEK) / BOY - 0.5) * genis
        const sy = (0.5 - (py + (Math.floor(o / ORNEK) + 0.5) / ORNEK) / BOY) * genis
        const yon = birim(dondur([sx, sy, -derinlik]))
        const k = yuru(ileri(goz, yon, bas), yon, son)
        if (k === null) continue
        const p = ileri(goz, yon, bas + k)
        if (kam && harita(...p)[1].tuval) { bosluk[py * BOY + px] += 1 / ORNEK ** 2; continue }
        const r = boya(p, yon, 0)
        for (let i = 0; i < 3; i++) t[i] += (1 - exp(-1.55 * r[i])) ** (1 / 1.75)
        t[3]++
      }
      if (!t[3]) continue
      const j = (py * BOY + px) * 4
      for (let i = 0; i < 3; i++) cikti[j + i] = kis(t[i] / t[3]) * 255
      cikti[j + 3] = (t[3] / (ORNEK * ORNEK)) * 255
    }
  }
  return kam ? { cikti, bosluk } : cikti
}

/** Tuvaldeki boşluğa `resim`'i yerleştirir, opak RGB döner. */
async function tuvaleKoy({ cikti, bosluk }, kam, resim) {
  const kenar = min(BOY, Math.round((TUVAL.boy / kam.genis) * BOY))
  const kucuk = await sharp(resim, { raw: { width: BOY, height: BOY, channels: 3 } }).resize(kenar, kenar).raw().toBuffer()
  const sonuc = Buffer.alloc(BOY * BOY * 3)
  const yer = (piksel, merkez, yon) => merkez + yon * ((piksel + 0.5) / BOY - 0.5) * kam.genis
  const olcek = (u) => kis(u * kenar - 0.5, 0, kenar - 1)
  for (let py = 0; py < BOY; py++) for (let px = 0; px < BOY; px++) {
    const i = py * BOY + px
    const w = bosluk[i]
    const dolu = cikti[i * 4 + 3] / 255
    let ic = [0, 0, 0]
    if (w) {
      const a = olcek((yer(px, kam.goz[0], 1) - TUVAL.x) / TUVAL.boy + 0.5)
      const b = olcek(0.5 - (yer(py, kam.goz[1], -1) - TUVAL.y) / TUVAL.boy)
      const [x0, y0] = [Math.floor(a), Math.floor(b)]
      const [x1, y1] = [min(x0 + 1, kenar - 1), min(y0 + 1, kenar - 1)]
      const al = (x, y, k) => kucuk[(y * kenar + x) * 3 + k]
      ic = ic.map((_, k) => kar(kar(al(x0, y0, k), al(x1, y0, k), a - x0), kar(al(x0, y1, k), al(x1, y1, k), a - x0), b - y0))
    }
    for (let k = 0; k < 3; k++) sonuc[i * 3 + k] = cikti[i * 4 + k] * dolu + ic[k] * w
  }
  return sonuc
}

/** Kendini çizen sahnenin `ZAMAN` anındaki karesi: tuvalde odanın o anki hali, onun tuvalinde yine oda… */
async function icIce(sahne) {
  const uzaktan = kamera(0)
  const odaResmi = ciz(sahne, uzaktan)
  let resim = Buffer.alloc(BOY * BOY * 3, 60)
  for (let i = 0; i < 7; i++) resim = await tuvaleKoy(odaResmi, uzaktan, resim)
  if (!ZAMAN) return resim
  const yakin = kamera(ZAMAN)
  return tuvaleKoy(ciz(sahne, yakin), yakin, resim)
}

const RAW = (channels) => ({ raw: { width: BOY, height: BOY, channels } })
async function png(ad) {
  if (ad !== 'opus') return sharp(ciz(SAHNELER[ad]), RAW(4)).png({ compressionLevel: 9 })
  const yuvarlak = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${BOY}" height="${BOY}"><rect width="${BOY}" height="${BOY}" rx="${BOY * 0.05}"/></svg>`)
  return sharp(await icIce(SAHNELER[ad]), RAW(3)).ensureAlpha().composite([{ input: yuvarlak, blend: 'dest-in' }]).png({ compressionLevel: 9 })
}
const klasor = fileURLToPath(new URL('../lib/nft3d/', import.meta.url))

/** Hareketli sürüm: kareler iş parçacıklarında çizilir; WhatsApp için .mp4, panel için .webp. ffmpeg gerekir. */
async function hareketli(ad) {
  const gecici = mkdtempSync(join(tmpdir(), 'nft3d-'))
  try {
    const n = availableParallelism()
    await Promise.all(Array.from({ length: n }, (_, sira) => new Promise((bitti, hata) => {
      new Worker(new URL(import.meta.url), { workerData: { ad, sira, n, gecici, boy: 440 } }).on('error', hata).on('exit', bitti)
    })))
    const girdi = ['-v', 'error', '-y', '-framerate', '16', '-i', join(gecici, '%03d.png')]
    execFileSync('ffmpeg', [...girdi, '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${klasor}${ad}.mp4`])
    execFileSync('ffmpeg', [...girdi, '-vf', 'scale=320:320', '-c:v', 'libwebp_anim', '-quality', '72', '-loop', '0', `${klasor}${ad}.webp`])
  } finally {
    rmSync(gecici, { recursive: true, force: true })
  }
}

if (!isMainThread) {
  const { ad, sira, n, gecici } = workerData
  for (let i = sira; i < SAHNELER[ad].kare; i += n) {
    ZAMAN = i / SAHNELER[ad].kare
    await sharp(await icIce(SAHNELER[ad]), RAW(3)).png().toFile(join(gecici, `${String(i).padStart(3, '0')}.png`))
  }
} else {
  mkdirSync(klasor, { recursive: true })
  const [istenen, kip] = process.argv.slice(2)
  for (const ad of istenen ? [istenen] : Object.keys(SAHNELER)) {
    if (kip === 'hareket') await hareketli(ad)
    else await (await png(ad)).toFile(`${klasor}${ad}.png`)
    console.log(ad)
  }
}
