// 3D kazı kazan kartı: gümüş folyo (fırçalı metal, gökkuşağı parıltısı, kazınan kenarda kıvrılan folyo), kartı kazıyan
// altın para, dökülen folyo tozu, eşleşen kutularda parlama. Oyuncu parmağıyla ya da fareyle de kazıyabilir.
// Sonucu sunucu belirler: semboller sayfadaki kazı ızgarasından okunur.
import {
  AdditiveBlending, AmbientLight, CanvasTexture, Color, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Raycaster, ShaderMaterial, Shape, Vector2,
} from 'three'
import { azGuc, bekle, EMOJI_YAZI, Gorunum, Kivilcim, kanvasDokusu, L, motorAl, para, rastgele, sesler, Suru, uyandir } from './motor.js'
import { yuvarlak } from './slot.js'

const KART = { w: 2.4, h: 3.2 }
const IZGARA = { w: 2.04, h: 2.04, y: -0.08 }
const YUZ = { w: 768, h: 1024 }
const OLCEK = YUZ.w / KART.w
const MASKE = 512
const HUCRE = MASKE / 3
const FIRCA = HUCRE * 0.2
const ON = 0.042 // kartın ön yüzü (derinlik + pah)

function kartYuzu(c, semboller) {
  const x = c.getContext('2d')
  const g = x.createLinearGradient(0, 0, YUZ.w, YUZ.h)
  g.addColorStop(0, '#4b1380')
  g.addColorStop(0.5, '#a0186e')
  g.addColorStop(1, '#3a0d63')
  x.fillStyle = g
  x.fillRect(0, 0, YUZ.w, YUZ.h)
  // Köşeden köşeye ince desen: basılı kart hissi.
  x.globalAlpha = 0.08
  x.strokeStyle = '#ffffff'
  x.lineWidth = 2
  for (let i = -YUZ.h; i < YUZ.w; i += 26) {
    x.beginPath()
    x.moveTo(i, 0)
    x.lineTo(i + YUZ.h, YUZ.h)
    x.stroke()
  }
  x.globalAlpha = 1
  x.strokeStyle = '#f5c542'
  x.lineWidth = 10
  x.strokeRect(22, 22, YUZ.w - 44, YUZ.h - 44)
  x.strokeStyle = 'rgba(255,240,180,.55)'
  x.lineWidth = 2
  x.strokeRect(38, 38, YUZ.w - 76, YUZ.h - 76)

  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.font = '900 92px Georgia, "Times New Roman", serif'
  x.shadowColor = '#ff8a00'
  x.shadowBlur = 22
  const baslik = x.createLinearGradient(0, 90, 0, 190)
  baslik.addColorStop(0, '#fff6c4')
  baslik.addColorStop(1, '#f2b631')
  x.fillStyle = baslik
  x.fillText(L('KAZI KAZAN', 'SCRATCH WIN'), YUZ.w / 2, 140)
  x.shadowBlur = 0
  x.font = '700 30px system-ui, sans-serif'
  x.fillStyle = 'rgba(255,255,255,.85)'
  x.fillText(L('3 AYNI SEMBOL = KAZANÇ', '3 OF A KIND WINS'), YUZ.w / 2, 925)

  const kenar = IZGARA.w * OLCEK
  const ox = YUZ.w / 2 - kenar / 2
  const oy = (KART.h / 2 - IZGARA.y) * OLCEK - kenar / 2
  x.fillStyle = 'rgba(20,0,30,.55)'
  x.fillRect(ox - 10, oy - 10, kenar + 20, kenar + 20)
  const hucre = kenar / 3
  x.font = `${Math.round(hucre * 0.58)}px ${EMOJI_YAZI}`
  for (let i = 0; i < 9; i += 1) {
    const cx = ox + (i % 3) * hucre
    const cy = oy + Math.floor(i / 3) * hucre
    const z = x.createRadialGradient(cx + hucre * 0.4, cy + hucre * 0.35, 4, cx + hucre / 2, cy + hucre / 2, hucre * 0.7)
    z.addColorStop(0, '#fffdf3')
    z.addColorStop(1, '#efe2c2')
    x.fillStyle = z
    x.beginPath()
    if (x.roundRect) x.roundRect(cx + 6, cy + 6, hucre - 12, hucre - 12, 14)
    else x.rect(cx + 6, cy + 6, hucre - 12, hucre - 12)
    x.fill()
    x.fillStyle = '#5a3b00'
    x.fillText(semboller?.[i] ?? '', cx + hucre / 2, cy + hucre / 2 + 4)
  }
}

const FOLYO_VERTEX = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

// Folyo: maskenin eğiminden sahte normal çıkar, kazınan kenar ışık alıp kıvrılmış görünür.
const FOLYO_FRAGMENT = `
uniform sampler2D uMaske;
uniform float uZaman;
uniform vec2 uIsik;
varying vec2 vUv;
float rnd(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  float m = texture2D(uMaske, vUv).r;
  if (m < 0.03) discard;
  float e = 1.5 / ${MASKE}.0;
  float mx = texture2D(uMaske, vUv + vec2(e, 0.0)).r - texture2D(uMaske, vUv - vec2(e, 0.0)).r;
  float my = texture2D(uMaske, vUv + vec2(0.0, e)).r - texture2D(uMaske, vUv - vec2(0.0, e)).r;
  vec3 n = normalize(vec3(-mx * 2.5, -my * 2.5, 1.0));
  vec3 l = normalize(vec3(uIsik, 1.0));
  float dif = max(dot(n, l), 0.0);
  float spek = pow(max(dot(reflect(-l, n), vec3(0.0, 0.0, 1.0)), 0.0), 28.0);
  float fircha = (rnd(vec2(floor(vUv.y * 420.0), 1.0)) - 0.5) * 0.07;
  float bant = sin((vUv.x * 1.3 + vUv.y) * 8.0 + uIsik.x * 7.0 + uIsik.y * 5.0 + uZaman * 0.5) * 0.5 + 0.5;
  vec3 gokkusagi = 0.5 + 0.5 * cos(6.2831 * (bant + vec3(0.0, 0.33, 0.67)));
  vec2 d = abs(fract(vUv * 7.0) - 0.5);
  float desen = smoothstep(0.47, 0.49, d.x + d.y) * 0.06;
  float parilti = step(0.996, rnd(floor(vUv * 160.0) + floor(uZaman * 5.0))) * 0.9;
  vec3 renk = mix(vec3(0.60, 0.62, 0.67), vec3(0.90, 0.92, 0.95), dif) + fircha + desen;
  renk += gokkusagi * 0.09 + spek * 0.55 + parilti;
  float kenar = smoothstep(0.03, 0.45, m);
  renk *= mix(0.55, 1.0, kenar);
  gl_FragColor = vec4(renk, kenar);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

function haleDokusu() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const x = c.getContext('2d')
  x.shadowColor = '#ffd84a'
  x.shadowBlur = 18
  x.strokeStyle = '#fff3a8'
  x.lineWidth = 7
  x.beginPath()
  if (x.roundRect) x.roundRect(16, 16, 96, 96, 14)
  else x.rect(16, 16, 96, 96)
  x.stroke()
  x.stroke()
  return kanvasDokusu(c)
}

function golgeDokusu() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const x = c.getContext('2d')
  const g = x.createRadialGradient(64, 64, 10, 64, 64, 64)
  g.addColorStop(0, 'rgba(0,0,0,.55)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  x.fillStyle = g
  x.fillRect(0, 0, 128, 128)
  return kanvasDokusu(c)
}

/** Kazınacak yol: her kutuda soldan sağa zikzak, kutu sırası d1…d9 (satır satır). */
function kaziYolu() {
  const yol = []
  const zikzak = [[-0.4, -0.32], [0.4, -0.18], [-0.4, -0.02], [0.4, 0.14], [-0.4, 0.3], [0.4, 0.36]]
  for (let i = 0; i < 9; i += 1) {
    const cx = ((i % 3) + 0.5) * HUCRE
    const cy = (Math.floor(i / 3) + 0.5) * HUCRE
    zikzak.forEach(([dx, dy], j) => yol.push({ x: cx + dx * HUCRE, y: cy + dy * HUCRE, kutu: i, son: j === zikzak.length - 1 }))
  }
  return yol
}

// Biraz taşıp oturan yumuşama (giriş animasyonu).
const yaylan = (u) => 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2

class KaziSahnesi {
  constructor() {
    this.gorunum = new Gorunum({ fov: 30, saydam: true })
    const { sahne } = this.gorunum
    this.gorunum.guncelle = (dt, t) => this.guncelle(dt, t)
    this.gorunum.yenidenBoyut = () => this.boyut()

    sahne.add(new AmbientLight(0xffffff, 0.7))
    const anahtar = new DirectionalLight(0xffffff, 1.7)
    anahtar.position.set(-2, 3, 5)
    sahne.add(anahtar)

    this.golge = new Mesh(new PlaneGeometry(3.2, 4), new MeshBasicMaterial({ map: golgeDokusu(), transparent: true, depthWrite: false }))
    this.golge.position.set(0.12, -0.25, -0.35)
    sahne.add(this.golge)

    this.kart = new Group()
    sahne.add(this.kart)
    this.yuzTuval = document.createElement('canvas')
    this.yuzTuval.width = YUZ.w
    this.yuzTuval.height = YUZ.h
    kartYuzu(this.yuzTuval, null)
    this.yuz = kanvasDokusu(this.yuzTuval)
    // ExtrudeGeometry kapağın UV'sini dünya koordinatından verir: doku kart ölçüsüne eşlenir.
    this.yuz.repeat.set(1 / KART.w, 1 / KART.h)
    this.yuz.offset.set(0.5, 0.5)
    const govde = new ExtrudeGeometry(yuvarlak(new Shape(), KART.w, KART.h, 0.14), {
      depth: 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 10,
    })
    govde.translate(0, 0, -0.012)
    this.kart.add(new Mesh(govde, [
      new MeshStandardMaterial({ map: this.yuz, roughness: 0.55, metalness: 0, envMapIntensity: 0.3 }),
      new MeshStandardMaterial({ color: 0xf1e6c8, roughness: 0.6 }),
    ]))

    this.maskeTuval = document.createElement('canvas')
    this.maskeTuval.width = this.maskeTuval.height = MASKE
    this.maske = new CanvasTexture(this.maskeTuval)
    this.folyo = new Mesh(new PlaneGeometry(IZGARA.w, IZGARA.h), new ShaderMaterial({
      uniforms: { uMaske: { value: this.maske }, uZaman: { value: 0 }, uIsik: { value: new Vector2(-0.3, 0.4) } },
      vertexShader: FOLYO_VERTEX, fragmentShader: FOLYO_FRAGMENT, transparent: true, depthWrite: false,
    }))
    this.folyo.position.set(0, IZGARA.y, ON + 0.003)
    this.kart.add(this.folyo)

    const hale = haleDokusu()
    const hucre = IZGARA.w / 3
    this.haleler = Array.from({ length: 9 }, (_, i) => {
      const m = new Mesh(new PlaneGeometry(hucre * 1.08, hucre * 1.08), new MeshBasicMaterial({
        map: hale, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0,
      }))
      m.position.set(-IZGARA.w / 2 + hucre * ((i % 3) + 0.5), IZGARA.y + IZGARA.h / 2 - hucre * (Math.floor(i / 3) + 0.5), ON + 0.01)
      m.visible = false
      this.kart.add(m)
      return m
    })

    const p = para()
    this.kazici = new Mesh(p.geo, p.malzeme)
    this.kazici.scale.setScalar(0.2)
    this.kazici.visible = false
    this.kart.add(this.kazici)

    this.toz = new Suru(new PlaneGeometry(1, 1), new MeshStandardMaterial({ color: 0xc9ced8, metalness: 0.85, roughness: 0.35, side: DoubleSide }), azGuc ? 160 : 400)
    this.kart.add(this.toz.mesh)
    this.paralar = new Suru(p.geo, p.malzeme, azGuc ? 50 : 110)
    this.kart.add(this.paralar.mesh)
    this.kivilcim = new Kivilcim(azGuc ? 150 : 300, 0.14)
    this.kart.add(this.kivilcim.nokta)

    this.isin = new Raycaster()
    this.egim = new Vector2()
    this.hedefEgim = new Vector2()
    this.giris = 1
    this.yol = null
    this.parlama = 0
    this.bekliyordu = false
    this.maskeDoldur()
  }

  maskeDoldur() {
    const x = this.maskeTuval.getContext('2d')
    x.fillStyle = '#ffffff'
    x.fillRect(0, 0, MASKE, MASKE)
    this.maske.needsUpdate = true
  }

  boyut() {
    const k = this.gorunum.kamera
    const tan = Math.tan((k.fov * Math.PI) / 360)
    const d = Math.max((KART.h * 1.12) / 2 / tan, (KART.w * 1.12) / 2 / (tan * k.aspect))
    k.position.set(0, 0, d)
    k.lookAt(0, 0, 0)
  }

  /** Kap her hamlede yenidir: kazıma ve eğme dinleyicileri yeni kaba kurulur. */
  dinle(kap) {
    if (kap.dataset.dinleniyor) return
    kap.dataset.dinleniyor = '1'
    const nokta = (olay) => {
      const r = kap.getBoundingClientRect()
      return new Vector2(((olay.clientX - r.left) / r.width) * 2 - 1, -((olay.clientY - r.top) / r.height) * 2 + 1)
    }
    let basili = false
    let son = null
    const kazi = (olay) => {
      this.isin.setFromCamera(nokta(olay), this.gorunum.kamera)
      const [vurus] = this.isin.intersectObject(this.folyo)
      if (!vurus?.uv) {
        son = null
        return
      }
      const p = { x: vurus.uv.x * MASKE, y: (1 - vurus.uv.y) * MASKE }
      this.firca(son ?? p, p, FIRCA * 0.7)
      this.tozSac(vurus.uv, 2)
      son = p
      uyandir()
    }
    kap.addEventListener('pointerdown', (olay) => {
      basili = true
      son = null
      kazi(olay)
    })
    kap.addEventListener('pointermove', (olay) => {
      const n = nokta(olay)
      if (olay.pointerType === 'mouse') this.hedefEgim.set(n.y * 0.14, n.x * 0.2)
      uyandir()
      if (basili) kazi(olay)
    })
    for (const ad of ['pointerup', 'pointercancel', 'pointerleave']) {
      kap.addEventListener(ad, () => {
        basili = false
        son = null
        if (ad === 'pointerleave') this.hedefEgim.set(0, 0)
      })
    }
  }

  /** Maskeye iki nokta arasında pürüzlü fırça çizer (siyah = kazındı). */
  firca(a, b, r) {
    const x = this.maskeTuval.getContext('2d')
    x.fillStyle = '#000000'
    const boy = Math.hypot(b.x - a.x, b.y - a.y)
    const adim = Math.max(1, Math.ceil(boy / 4))
    for (let i = 0; i <= adim; i += 1) {
      const t = i / adim
      const px = a.x + (b.x - a.x) * t
      const py = a.y + (b.y - a.y) * t
      x.beginPath()
      x.arc(px + rastgele(-2, 2), py + rastgele(-2, 2), r * rastgele(0.82, 1.04), 0, Math.PI * 2)
      x.fill()
      if (Math.random() < 0.3) {
        x.beginPath()
        x.arc(px + rastgele(-r, r) * 1.15, py + rastgele(-r, r) * 1.15, rastgele(1.5, 4), 0, Math.PI * 2)
        x.fill()
      }
    }
    this.maske.needsUpdate = true
  }

  /** Kutunun ortası tamamen açılır, kenarlarda pürüzlü folyo kalır. */
  kutuAc(i) {
    const x = this.maskeTuval.getContext('2d')
    const k = HUCRE * 0.1
    x.fillStyle = '#000000'
    x.beginPath()
    if (x.roundRect) x.roundRect((i % 3) * HUCRE + k, Math.floor(i / 3) * HUCRE + k, HUCRE - 2 * k, HUCRE - 2 * k, 10)
    else x.rect((i % 3) * HUCRE + k, Math.floor(i / 3) * HUCRE + k, HUCRE - 2 * k, HUCRE - 2 * k)
    x.fill()
    this.maske.needsUpdate = true
  }

  uvYer(u, v) {
    return [(u - 0.5) * IZGARA.w, IZGARA.y + (v - 0.5) * IZGARA.h]
  }

  tozSac(uv, adet) {
    const [x, y] = this.uvYer(uv.x, uv.y)
    for (let i = 0; i < adet; i += 1) {
      this.toz.ekle({
        x: x + rastgele(-0.05, 0.05), y: y + rastgele(-0.05, 0.05), z: ON + 0.02,
        vx: rastgele(-0.7, 0.7), vy: rastgele(-0.1, 0.7), vz: rastgele(0.3, 1.2), g: 3.4,
        wx: rastgele(-14, 14), wy: rastgele(-14, 14), wz: rastgele(-8, 8), s: rastgele(0.014, 0.032), omur: rastgele(0.6, 1.1),
      })
    }
  }

  /** Kart aşağıdan dönerek gelir. */
  girisYap() {
    this.giris = 0
    uyandir()
  }

  baglaKap(kap) {
    if (!this.gorunum.bagla(kap)) return false
    this.dinle(kap)
    return true
  }

  hazirla(semboller) {
    kartYuzu(this.yuzTuval, semboller)
    this.yuz.needsUpdate = true
    this.maskeDoldur()
    this.haleler.forEach((h) => { h.visible = false })
    this.parlama = 0
  }

  /** Para yol boyunca kazır; bitince çözülür. */
  kazi() {
    this.yol = { noktalar: kaziYolu(), i: 0, onceki: null, acilan: new Set() }
    this.kazici.visible = true
    uyandir()
    return new Promise((tamam) => { this.yol.bitti = tamam })
  }

  yolGuncelle(dt) {
    const y = this.yol
    if (!y) return false
    let kalan = MASKE * 7.5 * dt // ~2 sn'de dokuz kutu
    let p = y.onceki ?? { ...y.noktalar[0] }
    while (kalan > 0 && y.i < y.noktalar.length) {
      const hedef = y.noktalar[y.i]
      const d = Math.hypot(hedef.x - p.x, hedef.y - p.y)
      if (d <= kalan) {
        this.firca(p, hedef, FIRCA)
        p = { x: hedef.x, y: hedef.y }
        kalan -= d
        if (hedef.son && !y.acilan.has(hedef.kutu)) {
          y.acilan.add(hedef.kutu)
          this.kutuAc(hedef.kutu)
        }
        y.i += 1
      } else {
        const t = kalan / d
        const q = { x: p.x + (hedef.x - p.x) * t, y: p.y + (hedef.y - p.y) * t }
        this.firca(p, q, FIRCA)
        p = q
        kalan = 0
      }
    }
    y.onceki = p
    const u = p.x / MASKE
    const v = 1 - p.y / MASKE
    const [x, yy] = this.uvYer(u, v)
    this.kazici.position.set(x + 0.05, yy - 0.06, ON + 0.1)
    this.kazici.rotation.set(1.15 + Math.sin(performance.now() / 60) * 0.06, 0, -0.5)
    this.tozSac({ x: u, y: v }, azGuc ? 1 : 3)
    if (Math.random() < 0.5) sesler()?.hisirti(0.05, { guc: 0.05, filtre: 5200 })
    if (y.i >= y.noktalar.length) {
      this.yol = null
      this.kazici.visible = false
      y.bitti()
    }
    return true
  }

  /** Eşleşen kutular parlar, kazançta paralar karttan fırlar. */
  async sonuc(eslesen, durum, kat) {
    const altin = new Color(0xffd36b)
    eslesen.forEach((e, i) => {
      if (!e) return
      const h = this.haleler[i]
      h.visible = true
      for (let j = 0; j < (azGuc ? 10 : 22); j += 1) {
        const a = Math.random() * Math.PI * 2
        const v = rastgele(0.4, 1.6)
        this.kivilcim.ekle({ x: h.position.x, y: h.position.y, z: ON + 0.05, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rastgele(0.2, 1.2), renk: altin, omur: rastgele(0.5, 1.1), titrek: true })
      }
    })
    uyandir()
    if (durum === 'kazandi') {
      this.parlama = kat >= 10 ? 3 : 1.8
      sesler()?.sesler.kazan(kat)
      navigator.vibrate?.(kat >= 10 ? [40, 50, 40, 50, 120] : [30, 40, 60])
      const adet = Math.round(Math.min(azGuc ? 50 : 110, 8 + kat * (azGuc ? 2 : 5)))
      for (let i = 0; i < adet; i += 1) {
        const a = Math.random() * Math.PI * 2
        const v = rastgele(0.8, 2.6)
        this.paralar.ekle({
          x: rastgele(-0.3, 0.3), y: IZGARA.y + rastgele(-0.3, 0.3), z: ON + 0.1,
          vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1.6, vz: rastgele(1, 3.2), g: 5,
          wx: rastgele(-12, 12), wy: rastgele(-6, 6), wz: rastgele(-12, 12), s: rastgele(0.09, 0.13), omur: rastgele(1.4, 2.2),
        })
      }
      await bekle(kat >= 10 ? 1900 : 1200)
    } else if (durum === 'kaybetti') {
      sesler()?.sesler.kaybet()
      await bekle(450)
    } else {
      sesler()?.sesler.para()
      await bekle(350)
    }
  }

  guncelle(dt, t) {
    let canli = false
    if (this.giris < 1) {
      this.giris = Math.min(1, this.giris + dt / 0.6)
      canli = true
    }
    const g = yaylan(this.giris)
    this.egim.lerp(this.hedefEgim, Math.min(1, dt * 6))
    const salinim = Math.sin(t * 0.9) * 0.025
    this.kart.rotation.set(-0.1 + this.egim.x + (1 - g) * -1.3, this.egim.y + salinim, (1 - g) * 0.25)
    this.kart.position.set(0, (1 - g) * -3.2 + Math.sin(t * 1.3) * 0.02, 0)
    this.golge.material.opacity = Math.max(0, Math.min(1, g))
    const u = this.folyo.material.uniforms
    u.uZaman.value = t
    u.uIsik.value.set(-0.35 + this.kart.rotation.y * 3, 0.45 - this.kart.rotation.x * 3)
    if (this.yolGuncelle(dt)) canli = true
    if (this.toz.guncelle(dt)) canli = true
    if (this.paralar.guncelle(dt)) canli = true
    if (this.kivilcim.guncelle(dt)) canli = true
    if (this.parlama > 0) {
      this.parlama = Math.max(0, this.parlama - dt)
      const nabiz = 0.55 + 0.45 * Math.sin(t * 12)
      for (const h of this.haleler) if (h.visible) h.material.opacity = Math.min(1, this.parlama + 0.4) * nabiz
      canli = true
    } else {
      for (const h of this.haleler) if (h.visible) h.material.opacity = 0.65
    }
    return canli ? 'canli' : 'bosta'
  }
}

let kazi = null
const kaziAl = () => (kazi ??= new KaziSahnesi())

function alanKur(yer, onune) {
  let alan = yer.querySelector('.kazi-3d')
  if (!alan) {
    alan = document.createElement('div')
    alan.className = 'kazi-3d'
    if (onune) onune.before(alan)
    else yer.append(alan)
  }
  return alan
}

/** Bekleme kutusu: folyosu sağlam yeni kart aşağıdan gelir. */
export function kaziBekle(yer) {
  if (!motorAl()) return false
  const s = kaziAl()
  const alan = alanKur(yer, null)
  if (!s.baglaKap(alan)) {
    alan.remove()
    return false
  }
  s.hazirla(null)
  s.girisYap()
  s.bekliyordu = true
  return true
}

/** Sonuç kartını 3D kazır; bitince çözülen Promise ya da (3D yoksa) null. */
export function kaziOynat(kutu) {
  const izgara = kutu.querySelector('.kazi')
  if (!izgara || !motorAl()) return null
  const hucreler = [...izgara.querySelectorAll('.hucre')]
  if (hucreler.length !== 9) return null
  const semboller = hucreler.map((h) => h.textContent.trim())
  const eslesen = hucreler.map((h) => h.classList.contains('eslesen'))
  const s = kaziAl()
  // Bekleme kartından geliyorsa kart zaten masada: yeniden uçarak gelmez.
  const ilk = !s.bekliyordu
  s.bekliyordu = false
  const alan = alanKur(izgara.parentElement, izgara)
  if (!s.baglaKap(alan)) {
    alan.remove()
    return null
  }
  izgara.classList.add('k3d-gizli')
  alan.classList.add('kaziyor')
  kutu.classList.add('k3d-oyun', 'oynuyor')
  s.hazirla(semboller)
  if (ilk) s.girisYap()
  return (async () => {
    await bekle(ilk ? 550 : 120)
    await s.kazi()
    alan.classList.remove('kaziyor')
    await s.sonuc(eslesen, kutu.dataset.durum, Number(kutu.dataset.carpan) || 0)
  })().finally(() => {
    kutu.classList.remove('oynuyor')
    kutu.classList.add('bitti')
  })
}
