// 3D NFT serisinin görsellerini üretir: `node scripts/nft3d.js [ad]` → lib/nft3d/<ad>.png (saydam zemin).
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

// Yarım heykel: başın solu krom, sağı küplerden kurulu ve küpler kopup uçuyor. `ZAMAN` 0-1 arası döner, sonu başına bağlanır.
let ZAMAN = 0
const zar = (n) => { const k = sin(n * 127.1 + 311.7) * 43758.5453; return k - Math.floor(k) }
const KUP = 0.15
const oyuk = (g, s, k) => -kaynas(-g, s, k)

function bas(x, y, z) {
  const ax = abs(x)
  let g = kaynas(elips(x, y - 0.4, z + 0.1, 0.62, 0.62, 0.7), elips(x, y - 0.02, z - 0.1, 0.47, 0.64, 0.52), 0.2)
  g = kaynas(g, elips(x, y + 0.52, z - 0.32, 0.2, 0.14, 0.2), 0.2)
  g = oyuk(g, elips(ax - 0.215, y - 0.13, z - 0.66, 0.17, 0.12, 0.17), 0.12)
  g = kaynas(g, elips(ax - 0.33, y + 0.08, z - 0.4, 0.14, 0.1, 0.14), 0.16)
  g = kaynas(g, kol(x, y, z, [0, 0.2, 0.56], [0, -0.1, 0.7], 0.045, 0.075), 0.09)
  g = kaynas(g, elips(ax - 0.05, y + 0.13, z - 0.63, 0.055, 0.045, 0.06), 0.05)
  g = kaynas(g, elips(x, y + 0.285, z - 0.555, 0.15, 0.035, 0.07), 0.04)
  g = kaynas(g, elips(x, y + 0.355, z - 0.545, 0.12, 0.04, 0.07), 0.04)
  return kaynas(g, kol(x, y, z, [0, -0.4, -0.12], [0, -1.3, -0.16], 0.27, 0.3), 0.14)
}

const kupRengi = (ton) => karRenk([1, 0.2, 0.06], ton > 0.5 ? [1, 0.52, 0.06] : [0.75, 0.06, 0.6], abs(ton - 0.5) * 1.7)

// Hangi küp var: başın yüzeyine yakın hücreler; sağa ve yukarı gittikçe seyrelir.
const KUPLER = new Array(12 * 32 * 32)
const kupNo = (i, j, k) => ((i + 1) * 32 + j + 16) * 32 + k + 16
for (let i = 0; i < 7; i++) for (let j = -9; j < 9; j++) for (let k = -7; k < 8; k++) {
  const [x, y, z] = [(i + 0.5) * KUP, (j + 0.5) * KUP, (k + 0.5) * KUP]
  const d = bas(x, y, z)
  const sans = zar(i * 31 + j * 7 + k * 101)
  if (d > 0.02 || d < -0.2 || y < -1.05 || sans < max(0, x - 0.2) * 0.55 + max(0, y - 0.35) * 0.35) continue
  const goz = hypot(x - 0.215, y - 0.13, (z - 0.55) * 0.6) < 0.12
  KUPLER[kupNo(i, j, k)] = { yari: KUP * (0.42 - 0.1 * zar(i + j * 13 + k * 57)), boya: goz ? isik([1, 0.55, 0.08]) : { renk: kupRengi(zar(i * 3 + j * 17 + k)), metal: 0.35 } }
}
// Kopan küpler: başın sağından çıkıp küçülerek uzaklaşır.
const KOPAN = Array.from({ length: 17 }, (_, i) => {
  const a = -0.9 + 2.3 * zar(i + 1)
  const b = -1 + 2.2 * zar(i + 40)
  return { yon: birim([0.75 + 0.3 * zar(i + 7), sin(a) * 0.9 + 0.12, b * 0.6]), faz: i / 17, boy: 0.05 + 0.04 * zar(i + 90), boya: zar(i + 5) > 0.6 ? isik([1, 0.42, 0.06]) : { renk: kupRengi(zar(i + 5)), metal: 0.35 } }
})

const kup3 = (a, b, c, r) => {
  const enBuyuk = a > b ? (a > c ? a : c) : b > c ? b : c
  if (enBuyuk <= 0) return enBuyuk - r
  const [p, q, s] = [a > 0 ? a : 0, b > 0 ? b : 0, c > 0 ? c : 0]
  return sqrt(p * p + q * q + s * s) - r
}

function kupler(x, y, z, d) {
  if (d > 0.3 || x < -0.2) return [max(d - 0.17, -0.02 - x, 0.02), null]
  let en = KUP * 0.95
  let bulunan = null
  const i = Math.floor(x / KUP)
  const j = Math.floor(y / KUP)
  const k = Math.floor(z / KUP)
  for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (let c = k - 1; c <= k + 1; c++) {
    const kup = a < 0 ? null : KUPLER[kupNo(a, b, c)]
    if (!kup) continue
    const ic = kup.yari - 0.012
    const u = kup3(abs(x - (a + 0.5) * KUP) - ic, abs(y - (b + 0.5) * KUP) - ic, abs(z - (c + 0.5) * KUP) - ic, 0.012)
    if (u < en) [en, bulunan] = [u, kup]
  }
  return [en, bulunan]
}

// Karede sabit duran konumlar bir kez hesaplanır.
let kopanAni = -1
let kopanlar = []
function anlikKopan() {
  if (kopanAni === ZAMAN) return kopanlar
  kopanAni = ZAMAN
  kopanlar = KOPAN.map((k) => {
    const u = (k.faz + ZAMAN) % 1
    const r = 0.45 + u * 0.95
    return { x: k.yon[0] * r, y: 0.2 + k.yon[1] * r, z: k.yon[2] * r, b: k.boy * min(1, u * 6) * (1 - u) ** 0.7, c: cos(u * PI), s: sin(u * PI), boya: k.boya }
  })
  for (let i = 0; i < 6; i++) {
    const a = ((i + ZAMAN) / 6) * 2 * PI
    kopanlar.push({ x: cos(a) * 1.12, y: -0.55 + sin(a) * 0.14, z: sin(a) * 1.12, b: 0.034, c: 1, s: 0, boya: i % 2 ? ISIK_YESIL : ISIK_IC })
  }
  return kopanlar
}

const KROM = { renk: [0.82, 0.87, 1], metal: 1, yanar: 0.4 }
const ISIK_IC = isik([1, 0.4, 0.06])
const ISIK_GOZ = isik([0.04, 0.75, 1])
const ISIK_YESIL = isik([0.05, 0.9, 0.6])

const SAHNELER = {
  opus: {
    genis: 2.9,
    kare: 48,
    don: () => [0.06, -0.08 + 0.42 * sin(2 * PI * ZAMAN)],
    harita(x, y, z) {
      // Başın kutusunun dışındaysa başa hiç bakılmaz: ışınların çoğu boşluktan geçer.
      const uzak = kutu(x, y + 0.13, z + 0.02, 0.72, 1.2, 0.85, 0)
      let en = 9
      let boya = KROM
      if (uzak > 0.12) en = uzak
      else {
        const d = bas(x, y, z)
        en = max(d, x - 0.02 - 0.03 * sin(y * 9), -1.15 - y) * 0.85
        const [ku, kup] = kupler(x, y, z, d)
        if (ku < en) { en = ku; boya = kup?.boya ?? ISIK_IC }
        // İçerideki ışık küplerin arasından sızar.
        const ic = max(elips(x - 0.1, y - 0.3, z + 0.02, 0.33, 0.42, 0.4), 0.05 - x)
        if (ic < en) { en = ic; boya = ISIK_IC }
        const goz = max(elips(x + 0.215, y - 0.13, z - 0.5, 0.115, 0.1, 0.1), x)
        if (goz < en) { en = goz; boya = ISIK_GOZ }
        const kulak = hypot(max(abs(x + 0.6) - 0.05, 0), max(hypot(y - 0.2, z + 0.08) - 0.14, 0)) - 0.03
        if (kulak < en) { en = kulak; boya = ALTIN }
        // 5 halka ve çevrede 6 ışık: 5.6
        if (y < -0.5) for (let i = 0; i < 5; i++) {
          const u = simit(x, y + 0.72 + i * 0.105, z + 0.14, 0.31 + i * 0.012, 0.03)
          if (u < en) { en = u; boya = ALTIN }
        }
      }
      for (const k of anlikKopan()) {
        const [px, py, pz] = [x - k.x, y - k.y, z - k.z]
        const kaba = sqrt(px * px + py * py + pz * pz) - 0.17
        if (kaba >= en) continue
        const u = kaba > 0.08 ? kaba : kup3(abs(px * k.c - py * k.s) - k.b, abs(px * k.s + py * k.c) - k.b, abs(pz) - k.b, 0.008)
        if (u < en) { en = u; boya = k.boya }
      }
      return [en, boya]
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

function ciz(sahne) {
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
    for (let i = 0; i < 28 && k < 2.5; i++) {
      const d = mesafe(ileri(p, y, k))
      if (d < 0.001) return 0
      g = min(g, (10 * d) / k)
      k += max(d, 0.02)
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
    let renk = m.renk
    if (m.yanar) renk = karRenk(renk, hsl(yuz * 1.1 + p[1] * 0.35, 0.62), m.yanar)
    const vurus = derin ? null : yuru(dis, yan, 4, 60)
    const yansi = vurus === null ? ortam(yan) : boya(ileri(dis, yan, vurus), yan, 1)
    const parlak = max(0, carp(yan, ISIK)) ** 60 * (anaIsik > 0 ? 1.3 : 0)
    const dagilan = (1 - m.metal * 0.75) * (0.24 * kapali + 0.95 * anaIsik + 0.28 * max(0, carp(n, DOLGU)))
    const gucu = kar(0.12, 0.95, m.metal)
    return [0, 1, 2].map((i) => renk[i] * dagilan
      + yansi[i] * kar(renk[i], 1, kenar) * (gucu + (1 - gucu) * kenar * 0.7) * kapali
      + parlak + (m.hale ? m.hale[i] * kenar * 0.9 : 0))
  }

  const [ex, ey] = typeof sahne.don === 'function' ? sahne.don() : sahne.don
  const dondur = ([x, y, z]) => {
    const [y1, z1] = [y * cos(ex) + z * sin(ex), z * cos(ex) - y * sin(ex)]
    return [x * cos(ey) + z1 * sin(ey), y1, z1 * cos(ey) - x * sin(ey)]
  }
  const genis = sahne.genis ?? 2.72 // sahnenin kareye sığan genişliği
  const goz = dondur([0, 0, 5.2])
  const cikti = Buffer.alloc(BOY * BOY * 4)
  for (let py = 0; py < BOY; py++) {
    for (let px = 0; px < BOY; px++) {
      const t = [0, 0, 0, 0]
      for (let o = 0; o < ORNEK * ORNEK; o++) {
        const sx = ((px + ((o % ORNEK) + 0.5) / ORNEK) / BOY - 0.5) * genis
        const sy = (0.5 - (py + (Math.floor(o / ORNEK) + 0.5) / ORNEK) / BOY) * genis
        const yon = birim(dondur([sx, sy, -5.2]))
        const k = yuru(ileri(goz, yon, 3), yon, 4.6)
        if (k === null) continue
        const r = boya(ileri(goz, yon, 3 + k), yon, 0)
        for (let i = 0; i < 3; i++) t[i] += (1 - exp(-1.55 * r[i])) ** (1 / 1.75)
        t[3]++
      }
      if (!t[3]) continue
      const j = (py * BOY + px) * 4
      for (let i = 0; i < 3; i++) cikti[j + i] = kis(t[i] / t[3]) * 255
      cikti[j + 3] = (t[3] / (ORNEK * ORNEK)) * 255
    }
  }
  return cikti
}

const png = (ad) => sharp(ciz(SAHNELER[ad]), { raw: { width: BOY, height: BOY, channels: 4 } }).png({ compressionLevel: 9 })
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
  const [a, b] = SAHNELER[ad].zemin ?? ['#2effc3', '#04122e'] // Hologram zemini (lib/nftResim.js:ZEMIN)
  const zemin = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480"><defs><linearGradient id="z" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="480" height="480" fill="url(#z)"/></svg>`)
  for (let i = sira; i < SAHNELER[ad].kare; i += n) {
    ZAMAN = i / SAHNELER[ad].kare
    await sharp(zemin).composite([{ input: await png(ad).toBuffer() }]).png().toFile(join(gecici, `${String(i).padStart(3, '0')}.png`))
  }
} else {
  mkdirSync(klasor, { recursive: true })
  const [istenen, kip] = process.argv.slice(2)
  for (const ad of istenen ? [istenen] : Object.keys(SAHNELER)) {
    if (kip === 'hareket') await hareketli(ad)
    else await png(ad).toFile(`${klasor}${ad}.png`)
    console.log(ad)
  }
}
