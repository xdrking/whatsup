// Kumarhanenin 3D katmanının ortak parçaları: tek WebGL çizicisi, kare döngüsü, görünüm, parçacık sürüleri.
// Sayfada tek bir <canvas> ve tek bir WebGL bağlamı vardır: oyun.js her hamlede <main>'i değiştirdiği için
// her seferinde yeni bağlam açılsaydı tarayıcının bağlam sınırı (~16) dolar, en eskisi kaybolurdu. Tuval
// yeni kaba taşınır, bağlam aynı kalır.
import {
  ACESFilmicToneMapping, AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry,
  DynamicDrawUsage, Euler, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, MeshStandardMaterial,
  PerspectiveCamera, PMREMGenerator, Points, PointsMaterial, Quaternion, RingGeometry, Scene, SRGBColorSpace, Vector3,
  WebGLRenderer, DoubleSide, Mesh,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

export const L = (tr, en) => (self.PANEL_EN ? en : tr)

// Zayıf cihazda (az çekirdek ya da az bellek) parçacık bütçesi yarıya iner, kenar yumuşatma ve parlama kapanır.
export const azGuc = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 8) <= 3
export const sesler = () => window.KumarhaneSes ?? null

let motor = null
let bozuk = false

/** Tek çizici. WebGL yoksa ya da bağlam kaybolduysa null döner, çağıran 2D hale düşer. */
export function motorAl() {
  if (motor || bozuk) return motor
  try {
    const tuval = document.createElement('canvas')
    tuval.className = 'k3d-tuval'
    tuval.setAttribute('aria-hidden', 'true')
    const cizici = new WebGLRenderer({ canvas: tuval, antialias: !azGuc, alpha: true, powerPreference: 'high-performance' })
    cizici.toneMapping = ACESFilmicToneMapping
    cizici.toneMappingExposure = 1.05
    cizici.setPixelRatio(Math.min(window.devicePixelRatio || 1, azGuc ? 1.5 : 2))
    // Metal (altın, krom) yansıyacak bir ortam ister; dosya indirilmesin diye oda sahnesinden üretilir.
    const pmrem = new PMREMGenerator(cizici)
    const ortam = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    pmrem.dispose()
    tuval.addEventListener('webglcontextlost', (olay) => {
      olay.preventDefault()
      console.warn(L('3D bağlamı kayboldu, 2D görünüme dönülüyor', '3D context lost, falling back to 2D'))
      bozuk = true
      motor = null
      tuval.remove()
    })
    motor = { cizici, tuval, ortam, son: null }
  } catch (err) {
    console.warn(L('WebGL açılamadı, 3D kapalı', 'WebGL is unavailable, 3D is off'), err)
    bozuk = true
  }
  return motor
}

export const hazir = () => Boolean(motorAl())

// --- Kare döngüsü: yalnızca etkin görünüm çizilir. Görünüm bir şey oynatmıyorsa döngü durur. ---
let etkin = null
let rafNo = 0
let zamanlayici = 0
let onceki = 0

function sonrakiKare(bostaMs = 0) {
  if (rafNo || zamanlayici) return
  if (bostaMs) zamanlayici = setTimeout(() => { zamanlayici = 0; sonrakiKare() }, bostaMs)
  else rafNo = requestAnimationFrame(kare)
}

function kare(simdi) {
  rafNo = 0
  const g = etkin
  if (!g || !motor || !g.kap?.isConnected) return
  if (document.hidden) return
  const dt = Math.min(0.05, Math.max(0, (simdi - onceki) / 1000) || 0.016)
  onceki = simdi
  g.boyutla()
  const durum = g.guncelle(dt, simdi / 1000)
  g.ciz()
  if (durum === 'canli') sonrakiKare()
  else if (durum === 'bosta') sonrakiKare(66)
}

export function uyandir() {
  clearTimeout(zamanlayici)
  zamanlayici = 0
  if (!rafNo) onceki = performance.now()
  sonrakiKare()
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) uyandir()
})

/** Bir sahne, kamerası ve tuvalin takılacağı kap. */
export class Gorunum {
  constructor({ fov = 35, saydam = true } = {}) {
    this.sahne = new Scene()
    this.kamera = new PerspectiveCamera(fov, 1, 0.1, 100)
    this.saydam = saydam
    this.w = 0
    this.h = 0
    this.kap = null
  }

  /** Tuvali kaba takar ve bu görünümü etkin yapar. WebGL yoksa false. */
  bagla(kap) {
    const m = motorAl()
    if (!m) return false
    this.kap = kap
    if (m.tuval.parentNode !== kap) kap.append(m.tuval)
    this.sahne.environment = m.ortam
    etkin = this
    m.son = null
    this.boyutla()
    uyandir()
    return true
  }

  get etkin() { return etkin === this && Boolean(this.kap?.isConnected) }

  boyutla() {
    const m = motor
    if (!m || !this.kap) return
    const w = Math.round(this.kap.clientWidth)
    const h = Math.round(this.kap.clientHeight)
    if (!w || !h) return
    if (w === this.w && h === this.h && m.son === this) return
    this.w = w
    this.h = h
    m.son = this
    m.cizici.setSize(w, h, false)
    this.kamera.aspect = w / h
    this.kamera.updateProjectionMatrix()
    this.yenidenBoyut?.(w, h)
  }

  guncelle() { return false }

  ciz() {
    const c = motor.cizici
    c.setClearColor(0x000000, 0)
    c.render(this.sahne, this.kamera)
  }
}

// --- Dokular ---

/** Ortası beyaz, kenarı saydam yuvarlak ışık lekesi (kıvılcım ve hale). */
export const parlamaDokusu = (() => {
  let doku = null
  return () => {
    if (doku) return doku
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const x = c.getContext('2d')
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.25, 'rgba(255,255,255,.85)')
    g.addColorStop(0.6, 'rgba(255,255,255,.18)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    x.fillStyle = g
    x.fillRect(0, 0, 64, 64)
    doku = new CanvasTexture(c)
    doku.colorSpace = SRGBColorSpace
    return doku
  }
})()

export function kanvasDokusu(c) {
  const d = new CanvasTexture(c)
  d.colorSpace = SRGBColorSpace
  d.anisotropy = 4
  return d
}

/** Emoji yazı tipi her sistemde aynı değil: sıralı aile listesi. */
export const EMOJI_YAZI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif'

/** Paranın yüzü: kabartmalı halka ve yıldız. */
function paraYuzu() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const x = c.getContext('2d')
  const g = x.createRadialGradient(100, 90, 10, 128, 128, 128)
  g.addColorStop(0, '#fff6c8')
  g.addColorStop(0.45, '#f3c54a')
  g.addColorStop(1, '#a8740f')
  x.fillStyle = g
  x.fillRect(0, 0, 256, 256)
  x.strokeStyle = 'rgba(120,70,0,.55)'
  x.lineWidth = 10
  x.beginPath()
  x.arc(128, 128, 104, 0, Math.PI * 2)
  x.stroke()
  x.strokeStyle = 'rgba(255,250,210,.7)'
  x.lineWidth = 4
  x.beginPath()
  x.arc(128, 128, 96, 0, Math.PI * 2)
  x.stroke()
  x.save()
  x.translate(128, 132)
  x.beginPath()
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 ? 30 : 70
    const a = (i * Math.PI) / 5 - Math.PI / 2
    x.lineTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  x.closePath()
  x.fillStyle = '#ffe58a'
  x.shadowColor = 'rgba(90,50,0,.6)'
  x.shadowOffsetX = 4
  x.shadowOffsetY = 5
  x.shadowBlur = 6
  x.fill()
  x.restore()
  return kanvasDokusu(c)
}

let paraParcalari = null
/** Altın para: kenarı metal, yüzü kabartmalı. Bütün sahneler aynı geometri ve malzemeyi paylaşır. */
export function para() {
  if (paraParcalari) return paraParcalari
  const geo = new CylinderGeometry(1, 1, 0.16, azGuc ? 20 : 32)
  const yuz = paraYuzu()
  const kenar = new MeshStandardMaterial({ color: 0xe9b43a, metalness: 1, roughness: 0.32 })
  const ust = new MeshStandardMaterial({ map: yuz, metalness: 1, roughness: 0.26, color: 0xffffff })
  paraParcalari = { geo, malzeme: [kenar, ust, ust] }
  return paraParcalari
}

// --- Parçacıklar ---
const gM = new Matrix4()
const gQ = new Quaternion()
const gE = new Euler()
const gP = new Vector3()
const gS = new Vector3()

/**
 * Tek InstancedMesh'te çizilen, yerçekimli ve dönen nesneler (para, şeker kırığı, folyo tozu).
 * Saydamlık örnek başına verilemediği için ömrünün son çeyreğinde küçülerek kaybolur.
 */
export class Suru {
  constructor(geo, malzeme, kapasite, { renkli = false } = {}) {
    this.kapasite = kapasite
    this.mesh = new InstancedMesh(geo, malzeme, kapasite)
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    this.mesh.frustumCulled = false
    this.mesh.count = 0
    if (renkli) {
      this.mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(kapasite * 3), 3)
      this.mesh.instanceColor.setUsage(DynamicDrawUsage)
    }
    this.p = []
  }

  ekle(o) {
    if (this.p.length >= this.kapasite) this.p.shift()
    this.p.push({
      x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6,
      wx: 0, wy: 0, wz: 0, s: 1, sx: 1, sy: 1, sz: 1, g: 0, surt: 0, omur: 1, yas: 0, zemin: null, sekme: 0.4,
      renk: null, ...o,
    })
  }

  get bos() { return this.p.length === 0 }

  guncelle(dt) {
    const kalan = []
    let i = 0
    for (const p of this.p) {
      p.yas += dt
      if (p.yas >= p.omur) continue
      p.vy -= p.g * dt
      if (p.surt) {
        const k = Math.max(0, 1 - p.surt * dt)
        p.vx *= k
        p.vz *= k
      }
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
      if (p.zemin !== null && p.y < p.zemin && p.vy < 0) {
        p.y = p.zemin
        p.vy = -p.vy * p.sekme
        p.vx *= 0.7
        p.vz *= 0.7
        p.wx *= 0.6
        p.wz *= 0.6
        if (Math.abs(p.vy) < 0.4) p.vy = 0
      }
      p.rx += p.wx * dt
      p.ry += p.wy * dt
      p.rz += p.wz * dt
      const oran = p.yas / p.omur
      const sonme = oran > 0.75 ? 1 - (oran - 0.75) / 0.25 : Math.min(1, p.yas * 12)
      gE.set(p.rx, p.ry, p.rz)
      gQ.setFromEuler(gE)
      gP.set(p.x, p.y, p.z)
      gS.set(p.s * p.sx * sonme, p.s * p.sy * sonme, p.s * p.sz * sonme)
      gM.compose(gP, gQ, gS)
      this.mesh.setMatrixAt(i, gM)
      if (this.mesh.instanceColor && p.renk) this.mesh.setColorAt(i, p.renk)
      i += 1
      kalan.push(p)
    }
    this.p = kalan
    this.mesh.count = i
    this.mesh.instanceMatrix.needsUpdate = true
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true
    return i > 0
  }
}

/** Toplamalı karışımlı ışık noktaları; rengi ömrüyle söner (toplamalı karışımda koyu renk saydamdır). */
export class Kivilcim {
  constructor(kapasite, boyut) {
    this.kapasite = kapasite
    this.konum = new Float32Array(kapasite * 3)
    this.renkler = new Float32Array(kapasite * 3)
    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(this.konum, 3).setUsage(DynamicDrawUsage))
    geo.setAttribute('color', new BufferAttribute(this.renkler, 3).setUsage(DynamicDrawUsage))
    geo.setDrawRange(0, 0)
    this.malzeme = new PointsMaterial({
      size: boyut, map: parlamaDokusu(), vertexColors: true, transparent: true, depthWrite: false,
      blending: AdditiveBlending, sizeAttenuation: true,
    })
    this.nokta = new Points(geo, this.malzeme)
    this.nokta.frustumCulled = false
    this.p = []
  }

  ekle(o) {
    if (this.p.length >= this.kapasite) this.p.shift()
    this.p.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, surt: 1.2, omur: 0.8, yas: 0, renk: new Color(1, 1, 1), titrek: false, ...o })
  }

  get bos() { return this.p.length === 0 }

  guncelle(dt) {
    const kalan = []
    let i = 0
    for (const p of this.p) {
      p.yas += dt
      if (p.yas >= p.omur) continue
      p.vy -= p.g * dt
      const k = Math.max(0, 1 - p.surt * dt)
      p.vx *= k
      p.vy *= k
      p.vz *= k
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
      let parlak = 1 - p.yas / p.omur
      if (p.titrek) parlak *= 0.55 + Math.random() * 0.45
      this.konum[i * 3] = p.x
      this.konum[i * 3 + 1] = p.y
      this.konum[i * 3 + 2] = p.z
      this.renkler[i * 3] = p.renk.r * parlak
      this.renkler[i * 3 + 1] = p.renk.g * parlak
      this.renkler[i * 3 + 2] = p.renk.b * parlak
      i += 1
      kalan.push(p)
    }
    this.p = kalan
    const geo = this.nokta.geometry
    geo.setDrawRange(0, i)
    geo.attributes.position.needsUpdate = true
    geo.attributes.color.needsUpdate = true
    return i > 0
  }
}

/** Genişleyip sönen şok halkaları; her halka kendi saydamlığını taşıdığı için küçük bir havuzdur. */
export class Halkalar {
  constructor(sahne, adet = 8) {
    this.havuz = []
    const geo = new RingGeometry(0.82, 1, azGuc ? 32 : 64)
    for (let i = 0; i < adet; i += 1) {
      const mesh = new Mesh(geo, new MeshBasicMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide }))
      mesh.visible = false
      sahne.add(mesh)
      this.havuz.push({ mesh, yas: 0, omur: 0, yaricap: 1 })
    }
  }

  ekle({ x, y, z = 0, renk, yaricap, omur = 0.7, egim = 0 }) {
    const h = this.havuz.find((o) => !o.mesh.visible) ?? this.havuz[0]
    h.mesh.visible = true
    h.mesh.position.set(x, y, z)
    h.mesh.rotation.set(egim, 0, 0)
    h.mesh.material.color.set(renk)
    h.yaricap = yaricap
    h.yas = 0
    h.omur = omur
  }

  guncelle(dt) {
    let canli = false
    for (const h of this.havuz) {
      if (!h.mesh.visible) continue
      h.yas += dt
      const t = h.yas / h.omur
      if (t >= 1) {
        h.mesh.visible = false
        continue
      }
      canli = true
      const r = Math.max(0.01, h.yaricap * (1 - (1 - t) ** 3))
      h.mesh.scale.set(r, r, r)
      h.mesh.material.opacity = (1 - t) ** 1.5
    }
    return canli
  }
}

export const rastgele = (a, b) => a + Math.random() * (b - a)
export const bekle = (ms) => new Promise((tamam) => setTimeout(tamam, ms))
