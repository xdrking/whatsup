// 3D slot makinesi: üç gerçek silindir makara, altın çerçeve, cam, yanıp sönen ampuller, kazançta para fıskiyesi.
// Sonucu sunucu belirler: makara sonucu sayfadaki şeridin son sembolünden okur, yalnızca oynatır.
// Bekleme kutusunda dönmeye başlayan makaralar sonuç gelince aynı sahnede yavaşlar: sahne tektir, tuval taşınır.
import {
  AdditiveBlending, AmbientLight, BufferAttribute, BufferGeometry, Color, DirectionalLight, ExtrudeGeometry,
  InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  PlaneGeometry, PointLight, Shape, SphereGeometry, TorusGeometry,
} from 'three'
import { azGuc, bekle, EMOJI_YAZI, Gorunum, Kivilcim, kanvasDokusu, motorAl, para, rastgele, sesler, Suru, uyandir } from './motor.js'

const SEMBOLLER = ['🍒', '🍋', '🍇', '🔔', '⭐', '💎']
const N = 12 // makara başına sembol: her sembol iki kez
const R = 1 // makara yarıçapı
const W = 0.88 // makara genişliği
const ARA = 0.12
const DILIM = (Math.PI * 2) / N
const PENCERE = { w: 3.06, h: 1.62 }
const PANEL = { w: 4.05, h: 3.8 }
const DONME_HIZI = 17 // rad/sn, saniyede ~32 sembol

export function yuvarlak(sekil, w, h, r) {
  const x = -w / 2
  const y = -h / 2
  sekil.moveTo(x + r, y)
  sekil.lineTo(x + w - r, y)
  sekil.quadraticCurveTo(x + w, y, x + w, y + r)
  sekil.lineTo(x + w, y + h - r)
  sekil.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  sekil.lineTo(x + r, y + h)
  sekil.quadraticCurveTo(x, y + h, x, y + h - r)
  sekil.lineTo(x, y + r)
  sekil.quadraticCurveTo(x, y, x + r, y)
  return sekil
}

function cerceveGeo(dis, ic, derinlik, egim) {
  const s = yuvarlak(new Shape(), dis.w, dis.h, dis.r)
  s.holes.push(yuvarlak(new Shape(), ic.w, ic.h, ic.r))
  return new ExtrudeGeometry(s, { depth: derinlik, bevelEnabled: true, bevelThickness: egim, bevelSize: egim, bevelSegments: azGuc ? 2 : 4, curveSegments: azGuc ? 6 : 12 })
}

/** Silindir yüzeyi, ekseni X. Doku v'si açıyla artar: önde yukarı doğru. */
function makaraGeo() {
  const dilim = azGuc ? 48 : 96
  const konum = []
  const normal = []
  const uv = []
  const sira = []
  for (let i = 0; i <= dilim; i += 1) {
    const a = (i / dilim) * Math.PI * 2
    for (const s of [0, 1]) {
      konum.push((s - 0.5) * W, R * Math.sin(a), R * Math.cos(a))
      normal.push(0, Math.sin(a), Math.cos(a))
      uv.push(s, i / dilim)
    }
  }
  for (let i = 0; i < dilim; i += 1) {
    const a = i * 2
    sira.push(a, a + 1, a + 3, a, a + 3, a + 2)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(new Float32Array(konum), 3))
  geo.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3))
  geo.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  geo.setIndex(sira)
  return geo
}

/**
 * Makara şeridi: k. sembol dokunun altından sayılır (flipY), açısı (k + 0,5) dilimdir.
 * `bulanik`: dönerken kullanılan, sembolleri dikeyde iz bırakan kopya.
 */
function seritDokusu(serit, bulanik) {
  const gen = 256
  const boy = Math.round((gen * (R * DILIM)) / W)
  const c = document.createElement('canvas')
  c.width = gen
  c.height = boy * N
  const x = c.getContext('2d')
  const zemin = x.createLinearGradient(0, 0, gen, 0)
  zemin.addColorStop(0, '#e6dfd0')
  zemin.addColorStop(0.5, '#fffdf7')
  zemin.addColorStop(1, '#e6dfd0')
  x.fillStyle = zemin
  x.fillRect(0, 0, gen, c.height)
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.font = `${Math.round(boy * 0.66)}px ${EMOJI_YAZI}`
  serit.forEach((sembol, k) => {
    const ust = c.height - (k + 1) * boy
    x.fillStyle = 'rgba(80,60,40,.12)'
    x.fillRect(0, ust, gen, 2)
    // Chrome renkli emojiyi fillStyle'ın saydamlığıyla çizer: çizgi rengi sembolü soldurmasın.
    x.fillStyle = '#000000'
    if (bulanik) {
      x.globalAlpha = 0.22
      for (let j = -3; j <= 3; j += 1) x.fillText(sembol, gen / 2, ust + boy / 2 + j * boy * 0.12)
      x.globalAlpha = 1
    } else {
      x.shadowColor = 'rgba(60,30,0,.35)'
      x.shadowOffsetY = boy * 0.03
      x.shadowBlur = boy * 0.04
      x.fillText(sembol, gen / 2, ust + boy / 2)
      x.shadowColor = 'transparent'
    }
  })
  return kanvasDokusu(c)
}

function yaziDokusu(metin, zemin) {
  const gen = 1024
  const boy = 200
  const c = document.createElement('canvas')
  c.width = gen
  c.height = boy
  const x = c.getContext('2d')
  const g = x.createLinearGradient(0, 0, 0, boy)
  zemin.forEach((r, i) => g.addColorStop(i / (zemin.length - 1), r))
  x.fillStyle = g
  x.fillRect(0, 0, gen, boy)
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.font = `900 ${Math.round(boy * 0.62)}px Georgia, "Times New Roman", serif`
  x.shadowColor = '#ff9d2e'
  x.shadowBlur = boy * 0.18
  x.fillStyle = '#ffe08a'
  x.fillText(metin, gen / 2, boy / 2 + boy * 0.04)
  x.shadowBlur = 0
  x.lineWidth = boy * 0.02
  x.strokeStyle = 'rgba(120,50,0,.8)'
  x.strokeText(metin, gen / 2, boy / 2 + boy * 0.04)
  return kanvasDokusu(c)
}

/** Pencerenin üstü ve altı kararır: makaranın kıvrımı ve içerinin derinliği. */
function golgeDokusu() {
  const c = document.createElement('canvas')
  c.width = 4
  c.height = 256
  const x = c.getContext('2d')
  const g = x.createLinearGradient(0, 0, 0, 256)
  g.addColorStop(0, 'rgba(10,2,14,.92)')
  g.addColorStop(0.22, 'rgba(10,2,14,.25)')
  g.addColorStop(0.42, 'rgba(10,2,14,0)')
  g.addColorStop(0.58, 'rgba(10,2,14,0)')
  g.addColorStop(0.78, 'rgba(10,2,14,.25)')
  g.addColorStop(1, 'rgba(10,2,14,.92)')
  x.fillStyle = g
  x.fillRect(0, 0, 4, 256)
  return kanvasDokusu(c)
}

function haleDokusu() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 160
  const x = c.getContext('2d')
  x.shadowColor = '#ffd84a'
  x.shadowBlur = 24
  x.strokeStyle = '#fff4b0'
  x.lineWidth = 9
  x.beginPath()
  if (x.roundRect) x.roundRect(22, 22, 212, 116, 18)
  else x.rect(22, 22, 212, 116)
  x.stroke()
  x.stroke()
  return kanvasDokusu(c)
}

function arkaPlanDokusu() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const x = c.getContext('2d')
  const g = x.createRadialGradient(128, 110, 10, 128, 128, 190)
  g.addColorStop(0, '#3a1250')
  g.addColorStop(0.55, '#1a0828')
  g.addColorStop(1, '#07020c')
  x.fillStyle = g
  x.fillRect(0, 0, 256, 256)
  return kanvasDokusu(c)
}

function karistir(dizi) {
  const a = [...dizi]
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

let makaraGeometrisi = null

class Makara {
  constructor(x) {
    this.serit = karistir([...SEMBOLLER, ...SEMBOLLER])
    this.net = seritDokusu(this.serit, false)
    this.bulanik = seritDokusu(this.serit, true)
    this.malzeme = new MeshStandardMaterial({ map: this.net, color: 0xd9d6d0, roughness: 0.5, metalness: 0 })
    makaraGeometrisi ??= makaraGeo()
    this.mesh = new Mesh(makaraGeometrisi, this.malzeme)
    this.mesh.position.x = x
    // Başta rastgele bir sembol tam ortada dursun.
    this.aci = (Math.floor(Math.random() * N) + 0.5) * DILIM
    this.hiz = 0
    this.durum = 'dur'
    this.mesh.rotation.x = this.aci
  }

  baslat() {
    if (this.durum === 'don' || this.durum === 'hizlan') return
    this.bitti?.()
    this.bitti = null
    this.durum = 'hizlan'
  }

  /** `sembol` ortaya gelecek şekilde yavaşlar; durunca çözülen Promise döner. */
  durdur(sembol) {
    const adaylar = this.serit.map((s, k) => (s === sembol ? k : -1)).filter((k) => k >= 0)
    const k = adaylar[Math.floor(Math.random() * adaylar.length)] ?? 0
    const hedefAci = (k + 0.5) * DILIM
    const hiz = Math.max(this.hiz, 6)
    const enAz = this.aci + Math.max(Math.PI * 1.4, hiz * 0.45)
    this.hedef = hedefAci + Math.PI * 2 * Math.ceil((enAz - hedefAci) / (Math.PI * 2))
    this.asma = DILIM * 0.22
    this.bas = this.aci
    this.sure = Math.min(1.35, Math.max(0.55, (3 * (this.hedef + this.asma - this.aci)) / hiz))
    this.t = 0
    this.durum = 'yavas'
    return new Promise((tamam) => { this.bitti = tamam })
  }

  guncelle(dt) {
    if (this.durum === 'hizlan') {
      this.hiz = Math.min(DONME_HIZI, this.hiz + 45 * dt)
      if (this.hiz >= DONME_HIZI) this.durum = 'don'
      this.aci += this.hiz * dt
    } else if (this.durum === 'don') {
      this.aci += this.hiz * dt
    } else if (this.durum === 'yavas') {
      this.t += dt
      const u = Math.min(1, this.t / this.sure)
      const onceki = this.aci
      this.aci = this.bas + (this.hedef + this.asma - this.bas) * (1 - (1 - u) ** 3)
      this.hiz = (this.aci - onceki) / Math.max(dt, 1e-4)
      if (u >= 1) {
        this.durum = 'geri'
        this.t = 0
      }
    } else if (this.durum === 'geri') {
      // Fren tuttuktan sonra makara geriye yaylanıp oturur.
      this.t += dt
      const u = Math.min(1, this.t / 0.22)
      this.aci = this.hedef + this.asma * (1 - u) ** 2 * Math.cos(u * Math.PI * 0.5)
      this.hiz = 0
      if (u >= 1) {
        this.aci = this.hedef % (Math.PI * 2)
        this.durum = 'dur'
        this.bitti?.()
        this.bitti = null
      }
    }
    this.mesh.rotation.x = this.aci
    const map = Math.abs(this.hiz) > 7 ? this.bulanik : this.net
    if (this.malzeme.map !== map) {
      this.malzeme.map = map
      this.malzeme.needsUpdate = true
    }
    return this.durum !== 'dur'
  }

  /** Şu an tam ortadan geçen sembolün sırası (tıkırtı sesi için). */
  get sira() { return Math.floor(this.aci / DILIM) }
}

class SlotSahnesi {
  constructor() {
    this.gorunum = new Gorunum({ fov: 30, saydam: false })
    const { sahne } = this.gorunum
    this.gorunum.guncelle = (dt, t) => this.guncelle(dt, t)
    this.gorunum.yenidenBoyut = () => this.boyut()
    sahne.background = arkaPlanDokusu()

    sahne.add(new AmbientLight(0xffffff, 0.35))
    const anahtar = new DirectionalLight(0xfff1dc, 2.1)
    anahtar.position.set(1.5, 3, 6)
    sahne.add(anahtar)
    this.icIsik = new PointLight(0xffe2a8, 4, 4, 1.6)
    this.icIsik.position.set(0, 0.6, 1.9)
    sahne.add(this.icIsik)

    // Makine gövdesinin içi: makaraların arkası ve arası karanlık.
    const ic = new Mesh(new PlaneGeometry(4, 3), new MeshBasicMaterial({ color: 0x07030a }))
    ic.position.z = -1.1
    sahne.add(ic)

    const genislik = 3 * W + 2 * ARA
    this.makaralar = [0, 1, 2].map((i) => {
      const m = new Makara(-genislik / 2 + W / 2 + i * (W + ARA))
      sahne.add(m.mesh)
      return m
    })
    const krom = new MeshStandardMaterial({ color: 0xdfe3ea, metalness: 1, roughness: 0.18 })
    const jant = new TorusGeometry(R + 0.005, 0.028, 10, azGuc ? 48 : 96)
    for (const m of this.makaralar) {
      for (const s of [-1, 1]) {
        const j = new Mesh(jant, krom)
        j.rotation.y = Math.PI / 2
        j.position.x = m.mesh.position.x + (s * W) / 2
        sahne.add(j)
      }
    }

    // Pencere: içte gölge, ödeme çizgisi, önde kırmızı lake panel, altın çerçeve ve cam.
    const golge = new Mesh(new PlaneGeometry(PENCERE.w, PENCERE.h), new MeshBasicMaterial({ map: golgeDokusu(), transparent: true, depthWrite: false }))
    golge.position.z = 1.035
    sahne.add(golge)
    this.cizgi = new Mesh(new PlaneGeometry(PENCERE.w - 0.04, 0.024), new MeshBasicMaterial({ color: 0xff2d55, transparent: true, opacity: 0.55, toneMapped: false }))
    this.cizgi.position.z = 1.05
    sahne.add(this.cizgi)

    const lake = new MeshPhysicalMaterial({ color: 0x6e0b24, roughness: 0.38, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.12 })
    const panel = new Mesh(cerceveGeo({ ...PANEL, r: 0.32 }, { ...PENCERE, r: 0.12 }, 0.14, 0.03), lake)
    panel.position.z = 1.0
    sahne.add(panel)
    const altin = new MeshStandardMaterial({ color: 0xf2c14e, metalness: 1, roughness: 0.24 })
    const cerceve = new Mesh(cerceveGeo({ w: PENCERE.w + 0.34, h: PENCERE.h + 0.34, r: 0.2 }, { ...PENCERE, r: 0.12 }, 0.06, 0.04), altin)
    cerceve.position.z = 1.16
    sahne.add(cerceve)
    const cam = new Mesh(new PlaneGeometry(PENCERE.w, PENCERE.h), new MeshPhysicalMaterial({
      color: 0xffffff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.12, envMapIntensity: 2.2, depthWrite: false,
    }))
    cam.position.z = 1.2
    sahne.add(cam)

    // Ödeme çizgisinin iki ucunda altın oklar.
    const ok = new Shape()
    ok.moveTo(0, 0.11)
    ok.lineTo(0.15, 0)
    ok.lineTo(0, -0.11)
    ok.lineTo(0, 0.11)
    for (const s of [-1, 1]) {
      const m = new Mesh(new ExtrudeGeometry(ok, { depth: 0.04, bevelEnabled: false }), altin)
      m.position.set(s * (PENCERE.w / 2 + 0.3), 0, 1.24)
      if (s > 0) m.rotation.z = Math.PI
      sahne.add(m)
    }

    // Tepe tabelası ve para haznesi.
    const tabela = new Mesh(new PlaneGeometry(2.9, 0.58), new MeshBasicMaterial({ map: yaziDokusu('★ JACKPOT ★', ['#3b0617', '#170109']), toneMapped: false }))
    tabela.position.set(0, 1.42, 1.17)
    sahne.add(tabela)
    const tabelaCerceve = new Mesh(cerceveGeo({ w: 3.08, h: 0.76, r: 0.14 }, { w: 2.9, h: 0.58, r: 0.08 }, 0.04, 0.025), altin)
    tabelaCerceve.position.set(0, 1.42, 1.14)
    sahne.add(tabelaCerceve)
    const hazne = new Mesh(cerceveGeo({ w: 2.2, h: 0.5, r: 0.16 }, { w: 1.9, h: 0.24, r: 0.1 }, 0.1, 0.03), altin)
    hazne.position.set(0, -1.44, 1.14)
    sahne.add(hazne)
    const hazneIc = new Mesh(new PlaneGeometry(1.92, 0.26), new MeshBasicMaterial({ color: 0x050208 }))
    hazneIc.position.set(0, -1.44, 1.16)
    sahne.add(hazneIc)

    this.ampulKur()

    // Kazanan sembolün çevresinde parlayan çerçeve.
    const hale = haleDokusu()
    this.haleler = this.makaralar.map((m) => {
      const h = new Mesh(new PlaneGeometry(W * 1.06, R * DILIM * 1.25), new MeshBasicMaterial({
        map: hale, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0,
      }))
      h.position.set(m.mesh.position.x, 0, 1.06)
      h.visible = false
      sahne.add(h)
      return h
    })

    const p = para()
    this.paralar = new Suru(p.geo, p.malzeme, azGuc ? 60 : 140)
    sahne.add(this.paralar.mesh)
    this.kivilcim = new Kivilcim(azGuc ? 150 : 320, 0.16)
    sahne.add(this.kivilcim.nokta)

    // Bloom (UnrealBloomPass) bilerek yok: yazılım WebGL'de (SwiftShader) bütün sahneyi beyaza boğdu,
    // telefonda da kare maliyeti yüksek. Işıltıyı toplamalı (additive) haleler ve kıvılcımlar verir.

    this.ampulMod = 'kovala'
    this.kutlama = 0
    this.sonTik = 0
    this.sarsinti = 0
  }

  ampulKur() {
    const noktalar = []
    const w = PANEL.w - 0.22
    const h = PANEL.h - 0.22
    const aralik = 0.27
    const kenar = (x1, y1, x2, y2) => {
      const n = Math.round(Math.hypot(x2 - x1, y2 - y1) / aralik)
      for (let i = 0; i < n; i += 1) noktalar.push([x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n])
    }
    kenar(-w / 2, h / 2, w / 2, h / 2)
    kenar(w / 2, h / 2, w / 2, -h / 2)
    kenar(w / 2, -h / 2, -w / 2, -h / 2)
    kenar(-w / 2, -h / 2, -w / 2, h / 2)
    this.ampulNokta = noktalar
    const mesh = new InstancedMesh(new SphereGeometry(0.05, 12, 8), new MeshBasicMaterial({ toneMapped: false }), noktalar.length)
    mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(noktalar.length * 3), 3)
    const m = new Matrix4()
    noktalar.forEach(([x, y], i) => {
      m.makeTranslation(x, y, 1.2)
      mesh.setMatrixAt(i, m)
    })
    this.ampuller = mesh
    this.gorunum.sahne.add(mesh)
    this.ampulRenk = [new Color(0xfff2b8).multiplyScalar(2.2), new Color(0xff4d94).multiplyScalar(1.6), new Color(0x2a1020)]
  }

  ampulGuncelle(t) {
    const n = this.ampulNokta.length
    const hiz = this.ampulMod === 'yanip' ? 18 : this.ampulMod === 'hizli' ? 14 : 5
    const adim = Math.floor(t * hiz)
    for (let i = 0; i < n; i += 1) {
      const renk = this.ampulMod === 'yanip' ? this.ampulRenk[(adim + i) % 2] : this.ampulRenk[(i + adim) % 3]
      this.ampuller.setColorAt(i, renk)
    }
    this.ampuller.instanceColor.needsUpdate = true
  }

  /** Kamera paneli kabın oranına göre sığdırır: telefonda dar, bilgisayarda geniş kap. */
  boyut() {
    const k = this.gorunum.kamera
    const tan = Math.tan((k.fov * Math.PI) / 360)
    const d = Math.max((PANEL.h * 1.04) / 2 / tan, (PANEL.w * 1.04) / 2 / (tan * k.aspect))
    k.position.set(0, 0.22, 1.2 + d)
    k.lookAt(0, -0.02, 1.0)
  }

  get donuyor() { return this.makaralar.some((m) => m.durum !== 'dur') }

  baslat() {
    this.haleler.forEach((h) => { h.visible = false })
    this.kutlama = 0
    this.makaralar.forEach((m) => m.baslat())
    this.ampulMod = 'hizli'
    uyandir()
  }

  guncelle(dt, t) {
    let canli = false
    for (const m of this.makaralar) if (m.guncelle(dt)) canli = true
    // Tıkırtı: ortadan geçen her sembolde bir kez, saniyede en çok ~30.
    if (canli) {
      const sira = this.makaralar.reduce((a, m) => a + m.sira, 0)
      if (sira !== this.sonSira && t - this.sonTik > 0.034) {
        this.sonTik = t
        sesler()?.sesler.tik()
      }
      this.sonSira = sira
    }
    if (this.paralar.guncelle(dt)) canli = true
    if (this.kivilcim.guncelle(dt)) canli = true
    if (this.kutlama > 0) {
      this.kutlama = Math.max(0, this.kutlama - dt)
      const nabiz = 0.55 + 0.45 * Math.sin(t * 14)
      for (const h of this.haleler) {
        if (!h.visible) continue
        h.material.opacity = 0.2 + 0.45 * nabiz
        h.scale.setScalar(1 + 0.04 * Math.sin(t * 14))
      }
      this.cizgi.material.opacity = 0.5 + 0.5 * nabiz
      this.icIsik.intensity = 4 + 4 * nabiz
      if (this.kutlama === 0) {
        this.ampulMod = 'kovala'
        this.cizgi.material.opacity = 0.55
        this.icIsik.intensity = 4
      }
      canli = true
    }
    const k = this.gorunum.kamera
    if (this.sarsinti > 0) {
      this.sarsinti = Math.max(0, this.sarsinti - dt * 2.5)
      k.position.x = (Math.random() - 0.5) * 0.05 * this.sarsinti
      canli = true
    } else if (k.position.x) {
      k.position.x = 0
    }
    this.ampulGuncelle(t)
    return canli ? 'canli' : 'bosta'
  }

  /** Makaralar sırayla durur, kazançta kutlama yapılır; hepsi bitince çözülür. */
  async oyna(sonuc, { durum, kat }) {
    const zatenDonuyor = this.donuyor
    this.baslat()
    const aralar = zatenDonuyor ? [250, 400, 400] : [850, 400, 400]
    const duranlar = []
    for (let i = 0; i < 3; i += 1) {
      await bekle(aralar[i])
      duranlar.push(this.makaralar[i].durdur(sonuc[i]).then(() => {
        sesler()?.sesler.dur()
        navigator.vibrate?.(12)
      }))
    }
    await Promise.all(duranlar)
    this.ampulMod = 'kovala'
    if (durum === 'kazandi') await this.kutla(sonuc, kat)
    else if (durum === 'kaybetti') {
      sesler()?.sesler.kaybet()
      await bekle(300)
    } else {
      sesler()?.sesler.para()
      await bekle(250)
    }
  }

  async kutla(sonuc, kat) {
    const sayim = new Map()
    sonuc.forEach((s) => sayim.set(s, (sayim.get(s) ?? 0) + 1))
    const [enCok] = [...sayim.entries()].sort((a, b) => b[1] - a[1])
    sonuc.forEach((s, i) => { this.haleler[i].visible = enCok[1] >= 2 && s === enCok[0] })
    const buyuk = kat >= 10
    this.ampulMod = 'yanip'
    this.kutlama = buyuk ? 3.2 : 1.8
    this.sarsinti = buyuk ? 1 : 0.35
    sesler()?.sesler.kazan(kat)
    navigator.vibrate?.(buyuk ? [40, 50, 40, 50, 120] : [30, 40, 60])
    const adet = Math.round(Math.min(azGuc ? 60 : 140, 10 + kat * (azGuc ? 2 : 4)))
    const altin = new Color(0xffd36b)
    const dalga = (n) => {
      for (let i = 0; i < n; i += 1) {
        this.paralar.ekle({
          x: rastgele(-0.75, 0.75), y: -1.4, z: rastgele(1.3, 1.6),
          vx: rastgele(-1.6, 1.6), vy: rastgele(4.2, buyuk ? 7.6 : 6.2), vz: rastgele(0.6, 2.4),
          wx: rastgele(-12, 12), wy: rastgele(-4, 4), wz: rastgele(-12, 12), s: rastgele(0.11, 0.15), g: 9.5,
          omur: rastgele(2, 2.8), zemin: -1.62, sekme: 0.32,
        })
      }
      uyandir()
    }
    const kumeler = buyuk ? 4 : 2
    for (let k = 0; k < kumeler; k += 1) setTimeout(() => dalga(Math.round(adet / kumeler)), k * 260)
    for (const h of this.haleler) {
      if (!h.visible) continue
      for (let i = 0; i < (azGuc ? 14 : 28); i += 1) {
        const a = Math.random() * Math.PI * 2
        const v = rastgele(0.6, 2.2)
        this.kivilcim.ekle({ x: h.position.x, y: 0, z: 1.12, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rastgele(0.3, 1.5), renk: altin, omur: rastgele(0.6, 1.2), titrek: true })
      }
    }
    uyandir()
    await bekle(buyuk ? 2400 : 1300)
  }
}

let slot = null
const slotAl = () => (slot ??= new SlotSahnesi())

function alanKur(makine) {
  makine.classList.add('k3d')
  let alan = makine.querySelector('.k3d-alan')
  if (!alan) {
    alan = document.createElement('div')
    alan.className = 'k3d-alan'
    makine.prepend(alan)
  }
  return alan
}

/** Bekleme kutusu: makaralar sonsuz döner. Sahne kurulamazsa false. */
export function slotBekle(makine) {
  if (!motorAl()) return false
  const s = slotAl()
  if (!s.gorunum.bagla(alanKur(makine))) return false
  s.baslat()
  return true
}

/** Sonuç kartının makinesini 3D oynatır; bitince çözülen Promise ya da (3D yoksa) null. */
export function slotOynat(kutu) {
  const makine = kutu.querySelector('.slot-makine')
  if (!makine || !motorAl()) return null
  const sonuc = [...makine.querySelectorAll('.makara')].map((m) => m.querySelector('.serit span:last-child')?.textContent?.trim())
  if (sonuc.length !== 3 || sonuc.some((s) => !s)) return null
  const s = slotAl()
  if (!s.gorunum.bagla(alanKur(makine))) {
    makine.classList.remove('k3d')
    makine.querySelector('.k3d-alan')?.remove()
    return null
  }
  kutu.classList.add('k3d-oyun', 'oynuyor')
  return s.oyna(sonuc, { durum: kutu.dataset.durum, kat: Number(kutu.dataset.carpan) || 0 }).finally(() => {
    kutu.classList.remove('oynuyor')
    kutu.classList.add('bitti')
  })
}
