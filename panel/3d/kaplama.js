// Şeker Fırtınası ve Yıldırım Kalesi'nin üstündeki 3D efekt katmanı: tahta DOM'da kalır (oyunun kendisi),
// patlamada parlak şeker ya da kristal kırıkları ekrana doğru saçılır, büyük kazançta altın paralar yağıp
// makinenin dibinde zıplar, kürelerden çarpana enerji topu akar. Kamera piksel ölçülüdür: (x, y) makineye göre
// CSS pikselidir, z ekrana doğrudur.
import {
  AdditiveBlending, AmbientLight, Color, ConeGeometry, DirectionalLight, IcosahedronGeometry, MeshPhysicalMaterial,
  MeshStandardMaterial, OctahedronGeometry, PointLight, SphereGeometry, Sprite, SpriteMaterial,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { azGuc, Gorunum, Halkalar, Kivilcim, motorAl, para, parlamaDokusu, rastgele, Suru, uyandir } from './motor.js'

const YERCEKIMI = 1500 // px/sn²

function sekerGeo() {
  const govde = new SphereGeometry(1, 16, 12)
  govde.scale(1.25, 1, 1)
  const sag = new ConeGeometry(0.62, 0.75, 12)
  sag.rotateZ(Math.PI / 2)
  sag.translate(1.55, 0, 0)
  const sol = new ConeGeometry(0.62, 0.75, 12)
  sol.rotateZ(-Math.PI / 2)
  sol.translate(-1.55, 0, 0)
  return mergeGeometries([govde, sag, sol])
}

class Kaplama {
  constructor(tema) {
    this.tema = tema
    this.gorunum = new Gorunum({ fov: 40, saydam: true })
    const { sahne } = this.gorunum
    this.gorunum.guncelle = (dt) => this.guncelle(dt)
    this.gorunum.yenidenBoyut = (w, h) => this.boyut(w, h)
    sahne.add(new AmbientLight(0xffffff, 0.9))
    const anahtar = new DirectionalLight(0xffffff, 2.2)
    anahtar.position.set(-0.6, 1, 1.4)
    sahne.add(anahtar)
    this.isik = new PointLight(tema === 'seker' ? 0xffb3dc : 0x9fd4ff, 0, 0, 0)
    sahne.add(this.isik)

    const Parlak = azGuc ? MeshStandardMaterial : MeshPhysicalMaterial
    const cila = azGuc ? {} : { clearcoat: 1, clearcoatRoughness: 0.06 }
    const kirikMalzeme = tema === 'seker'
      ? new Parlak({ roughness: 0.14, metalness: 0, flatShading: true, ...cila })
      : new MeshStandardMaterial({ roughness: 0.12, metalness: 0.55, flatShading: true, emissive: 0x16264a })
    const kirikGeo = tema === 'seker' ? new IcosahedronGeometry(1, 0) : new OctahedronGeometry(1, 0)
    this.kirik = new Suru(kirikGeo, kirikMalzeme, azGuc ? 120 : 300, { renkli: true })
    sahne.add(this.kirik.mesh)

    const p = para()
    this.paralar = new Suru(p.geo, p.malzeme, azGuc ? 60 : 150)
    sahne.add(this.paralar.mesh)
    if (tema === 'seker') {
      this.sekerler = new Suru(sekerGeo(), new Parlak({ roughness: 0.2, ...cila }), azGuc ? 40 : 90, { renkli: true })
      sahne.add(this.sekerler.mesh)
    }
    this.kivilcim = new Kivilcim(azGuc ? 220 : 500, 9)
    sahne.add(this.kivilcim.nokta)
    this.halkalar = new Halkalar(sahne, 8)
    this.toplar = []
    this.isikGuc = 0
    this.w = 1
    this.h = 1
    this.d = 1
  }

  boyut(w, h) {
    this.w = w
    this.h = h
    const k = this.gorunum.kamera
    const d = h / 2 / Math.tan((k.fov * Math.PI) / 360)
    k.near = d / 20
    k.far = d * 4
    k.position.set(0, 0, d)
    k.lookAt(0, 0, 0)
    k.updateProjectionMatrix()
    this.d = d
  }

  /** Makineye göre CSS pikselini sahneye çevirir. */
  yer(x, y) { return [x - this.w / 2, this.h / 2 - y] }

  get olcek() { return Math.min(this.w, 560) / 560 }

  /** Patlayan şekerden ya da sembolden parlak kırıklar ve kıvılcım saçılır. `guc` 0-10. */
  patlat(x, y, renk, guc = 2) {
    const [px, py] = this.yer(x, y)
    const c = new Color(renk)
    const adet = Math.round((azGuc ? 2 : 4) + guc * (azGuc ? 0.5 : 1))
    const olcek = this.olcek
    for (let i = 0; i < adet; i += 1) {
      const a = Math.random() * Math.PI * 2
      const v = rastgele(220, 520) * olcek + guc * 25
      this.kirik.ekle({
        x: px, y: py, z: rastgele(0, 30), vx: Math.cos(a) * v, vy: Math.sin(a) * v + 220, vz: rastgele(120, Math.min(560, this.d * 0.6)),
        wx: rastgele(-14, 14), wy: rastgele(-14, 14), wz: rastgele(-10, 10), s: rastgele(5, 10) * (0.7 + olcek * 0.6),
        g: YERCEKIMI, omur: rastgele(0.7, 1.1), renk: c.clone().offsetHSL(0, 0, rastgele(-0.08, 0.12)),
      })
    }
    for (let i = 0; i < (azGuc ? 5 : 10) + guc; i += 1) {
      const a = Math.random() * Math.PI * 2
      const v = rastgele(120, 420)
      this.kivilcim.ekle({ x: px, y: py, z: 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rastgele(0, 200), g: 300, surt: 2.2, omur: rastgele(0.35, 0.7), renk: new Color(0xfff6d0), titrek: true })
    }
    this.isikPatlat(px, py, renk, 0.6 + guc * 0.15)
    uyandir()
  }

  /** Eğik şok halkası: tahtanın üstünde yere yayılan dalga gibi görünür. */
  halka(x, y, renk, yaricap, omur = 0.7) {
    const [px, py] = this.yer(x, y)
    this.halkalar.ekle({ x: px, y: py, z: 10, renk, yaricap: yaricap * 1.3, omur, egim: -0.95 })
    uyandir()
  }

  isikPatlat(x, y, renk, guc) {
    this.isik.color.set(renk)
    this.isik.position.set(x, y, 120)
    this.isikGuc = Math.max(this.isikGuc, guc)
  }

  /** Tepeden altın paralar yağar, makinenin dibinde zıplar. */
  paraYagmuru(adet) {
    const n = azGuc ? Math.round(adet / 2) : adet
    const olcek = this.olcek
    for (let i = 0; i < n; i += 1) {
      this.paralar.ekle({
        x: rastgele(-this.w / 2, this.w / 2), y: this.h / 2 + rastgele(20, this.h * 0.9), z: rastgele(-80, 220),
        vx: rastgele(-60, 60), vy: rastgele(-260, -60), wx: rastgele(-10, 10), wy: rastgele(-3, 3), wz: rastgele(-10, 10),
        s: rastgele(11, 17) * (0.6 + olcek * 0.5), g: YERCEKIMI * 0.8, omur: rastgele(2.6, 3.6), zemin: -this.h / 2 + 14, sekme: 0.42,
      })
    }
    uyandir()
  }

  /** Bedava dönüşte renkli şekerler (Şeker Fırtınası) ya da kristaller (Yıldırım Kalesi) yağar. */
  sekerYagmuru(adet, renkler) {
    const n = azGuc ? Math.round(adet / 2) : adet
    const olcek = this.olcek
    const suru = this.sekerler ?? this.kirik
    for (let i = 0; i < n; i += 1) {
      suru.ekle({
        x: rastgele(-this.w / 2, this.w / 2), y: this.h / 2 + rastgele(20, this.h * 0.8), z: rastgele(-60, 200),
        vx: rastgele(-80, 80), vy: rastgele(-260, -40), wx: rastgele(-6, 6), wy: rastgele(-6, 6), wz: rastgele(-6, 6),
        s: (this.sekerler ? rastgele(10, 15) : rastgele(6, 12)) * (0.6 + olcek * 0.5), g: YERCEKIMI * 0.7, omur: rastgele(2.2, 3.2),
        zemin: -this.h / 2 + 12, sekme: this.sekerler ? 0.5 : 0.35, renk: new Color(renkler[i % renkler.length]),
      })
    }
    uyandir()
  }

  /** Ortadan dışa patlama: büyük kazanç ve bedava dönüş girişi. */
  merkezPatlama(renkler) {
    renkler.forEach((r, i) => {
      setTimeout(() => this.halka(this.w / 2, this.h / 2, r, Math.max(this.w, this.h) * (0.35 + i * 0.12), 1.1), i * 110)
    })
    const adet = azGuc ? 18 : 40
    for (let i = 0; i < adet; i += 1) {
      const a = Math.random() * Math.PI * 2
      const v = rastgele(300, 760)
      this.kirik.ekle({
        x: 0, y: 0, z: 40, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 200, vz: rastgele(100, Math.min(600, this.d * 0.6)),
        wx: rastgele(-12, 12), wy: rastgele(-12, 12), wz: rastgele(-12, 12), s: rastgele(7, 13), g: YERCEKIMI * 0.8,
        omur: rastgele(1, 1.5), renk: new Color(renkler[i % renkler.length]),
      })
    }
    this.isikPatlat(0, 0, renkler[0], 2)
    uyandir()
  }

  /** (x1, y1)'den (x2, y2)'ye yay çizen, kuyruklu enerji topu; varınca çözülür. */
  enerji(x1, y1, x2, y2, renk, sure = 0.45) {
    const [ax, ay] = this.yer(x1, y1)
    const [bx, by] = this.yer(x2, y2)
    const sprite = new Sprite(new SpriteMaterial({ map: parlamaDokusu(), color: new Color(renk).multiplyScalar(1.6), blending: AdditiveBlending, depthWrite: false, transparent: true }))
    const boy = Math.max(34, Math.min(this.w, this.h) * 0.12)
    sprite.scale.set(boy, boy, 1)
    this.gorunum.sahne.add(sprite)
    const kx = (ax + bx) / 2 + rastgele(-60, 60)
    const ky = Math.max(ay, by) + rastgele(60, 140)
    return new Promise((tamam) => {
      this.toplar.push({ sprite, ax, ay, bx, by, kx, ky, t: 0, sure, renk: new Color(renk), tamam })
      uyandir()
    })
  }

  guncelle(dt) {
    let canli = false
    if (this.kirik.guncelle(dt)) canli = true
    if (this.paralar.guncelle(dt)) canli = true
    if (this.sekerler?.guncelle(dt)) canli = true
    if (this.kivilcim.guncelle(dt)) canli = true
    if (this.halkalar.guncelle(dt)) canli = true
    const kalan = []
    for (const o of this.toplar) {
      o.t += dt / o.sure
      const t = Math.min(1, o.t)
      const u = 1 - t
      const x = u * u * o.ax + 2 * u * t * o.kx + t * t * o.bx
      const y = u * u * o.ay + 2 * u * t * o.ky + t * t * o.by
      const z = Math.sin(t * Math.PI) * 160
      o.sprite.position.set(x, y, z)
      for (let i = 0; i < (azGuc ? 1 : 3); i += 1) {
        this.kivilcim.ekle({ x: x + rastgele(-6, 6), y: y + rastgele(-6, 6), z, vx: rastgele(-40, 40), vy: rastgele(-40, 40), omur: rastgele(0.25, 0.5), renk: o.renk, titrek: true })
      }
      if (t >= 1) {
        this.gorunum.sahne.remove(o.sprite)
        o.sprite.material.dispose()
        this.isikPatlat(o.bx, o.by, o.renk.getHex(), 1.2)
        o.tamam()
      } else kalan.push(o)
      canli = true
    }
    this.toplar = kalan
    if (this.isikGuc > 0.01) {
      this.isikGuc *= Math.max(0, 1 - dt * 6)
      this.isik.intensity = this.isikGuc * 2.5
      canli = true
    } else if (this.isik.intensity) this.isik.intensity = 0
    return canli ? 'canli' : false
  }
}

const kaplamalar = new Map()

/**
 * Makinenin üstüne 3D katmanı takar; WebGL yoksa null döner, oyun 2D efektlerle sürer.
 * Katman kabı her makinede yenidir, sahne tema başına bir kez kurulur.
 */
export function kaplama(makine, tema) {
  if (!makine || !motorAl()) return null
  let kap = makine.querySelector(':scope > .k3d-kaplama')
  if (!kap) {
    kap = document.createElement('div')
    kap.className = 'k3d-kaplama'
    kap.setAttribute('aria-hidden', 'true')
    makine.append(kap)
  }
  let k = kaplamalar.get(tema)
  if (!k) {
    k = new Kaplama(tema)
    kaplamalar.set(tema, k)
  }
  if (!k.gorunum.bagla(kap)) return null
  return k
}
