// 3D blackjack masası: yarım ay çuha, deri kenar, kart ayakkabısı, krupiyenin fiş rafı, bahis halkası.
// El sunucudadır; sahne her hamlede `.kece`'deki kartları okur ve eskisiyle eşler: masada kalan kart yerinde
// durur, açılan kapalı kart çevrilir, bölünen kart kayar, yeni kart ayakkabıdan uçarak gelir. Sonuçta fişler
// krupiyeden oyuncuya ya da oyuncudan rafa gider. Kurala dokunmaz, yalnızca oynatır.
import {
  AdditiveBlending, AmbientLight, BoxGeometry, CircleGeometry, Color, CylinderGeometry, DirectionalLight, Group,
  Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, Sprite, SpriteMaterial,
  TorusGeometry, Vector3,
} from 'three'
import { azGuc, bekle, Gorunum, Kivilcim, kanvasDokusu, motorAl, parlamaDokusu, rastgele, sesler, uyandir } from './motor.js'

const KART = { w: 0.5, h: 0.7, d: 0.006 }
const MASA_R = 2.55
const MASA_MERKEZ_Z = -1.3
const KRUPIYE_Z = -0.62
const OYUNCU_Z = 0.5
const FIS_Z = 1.05
const AYAKKABI = new Vector3(1.62, 0.16, -1.02)
const RAF = new Vector3(0, 0.05, -1.18)
const ATIK = new Vector3(-1.65, 0.05, -0.95)
const KRUPIYE_ARA = 0.4
const OYUNCU_ARA = 0.27
const UCUS = 0.42 // bir kartın ayakkabıdan masaya uçuşu (sn)
const ARALIK = 0.36 // iki kartın dağıtılması arası (sn)
const FIS_RENK = [0xb3202c, 0x1f4fb3, 0x168049, 0x16181c, 0x6d2bb3]
const L = (tr, en) => (self.PANEL_EN ? en : tr)

const yumusak = (s) => 1 - (1 - s) ** 3

function yuvarlakDortgen(x, a, b, w, h, r) {
  x.beginPath()
  x.moveTo(a + r, b)
  x.arcTo(a + w, b, a + w, b + h, r)
  x.arcTo(a + w, b + h, a, b + h, r)
  x.arcTo(a, b + h, a, b, r)
  x.arcTo(a, b, a + w, b, r)
  x.closePath()
}

function cuhaDokusu() {
  const S = azGuc ? 1024 : 2048
  const c = document.createElement('canvas')
  c.width = c.height = S
  const x = c.getContext('2d')
  const g = x.createRadialGradient(S / 2, S / 2, S * 0.05, S / 2, S / 2, S * 0.7)
  g.addColorStop(0, '#1c7a47')
  g.addColorStop(0.7, '#0f5732')
  g.addColorStop(1, '#073019')
  x.fillStyle = g
  x.fillRect(0, 0, S, S)
  const veri = x.getImageData(0, 0, S, S)
  for (let i = 0; i < veri.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 12
    veri.data[i] += n
    veri.data[i + 1] += n
    veri.data[i + 2] += n
  }
  x.putImageData(veri, 0, 0)
  // CircleGeometry düzlemsel UV verir: dünya (X, Z) kanvasta (merkez + X, merkez + (Z - masa merkezi)).
  const px = (X) => ((X / MASA_R + 1) / 2) * S
  const py = (Z) => ((1 + (Z - MASA_MERKEZ_Z) / MASA_R) / 2) * S
  const yay = (metin, r, boyut, renk) => {
    x.save()
    x.font = `700 ${boyut}px Georgia, "Times New Roman", serif`
    x.fillStyle = renk
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    const R = (r / MASA_R) * (S / 2)
    const harfler = [...metin]
    const genislik = harfler.reduce((a, h) => a + x.measureText(h).width * 1.08, 0)
    let aci = Math.PI / 2 + genislik / R / 2
    for (const harf of harfler) {
      const w = x.measureText(harf).width * 1.08
      aci -= w / R / 2
      x.save()
      x.translate(S / 2 + Math.cos(aci) * R, S / 2 + Math.sin(aci) * R)
      x.rotate(aci - Math.PI / 2)
      x.fillText(harf, 0, 0)
      x.restore()
      aci -= w / R / 2
    }
    x.restore()
  }
  yay(L("BLACKJACK 3'E 2 ÖDER", 'BLACKJACK PAYS 3 TO 2'), 1.42, Math.round(S * 0.034), 'rgba(242,200,90,.92)')
  yay(L("KRUPİYE 17'DE DURUR · SİGORTA 2'YE 1", 'DEALER STANDS ON 17 · INSURANCE PAYS 2 TO 1'), 1.2, Math.round(S * 0.019), 'rgba(235,245,238,.7)')
  x.strokeStyle = 'rgba(242,200,90,.75)'
  x.lineWidth = S * 0.004
  x.beginPath()
  x.arc(px(0), py(FIS_Z), (0.2 / MASA_R) * (S / 2), 0, Math.PI * 2)
  x.stroke()
  x.strokeStyle = 'rgba(235,245,238,.25)'
  x.lineWidth = S * 0.002
  x.strokeRect(px(-0.95), py(KRUPIYE_Z - 0.42), px(0.95) - px(-0.95), py(KRUPIYE_Z + 0.42) - py(KRUPIYE_Z - 0.42))
  return kanvasDokusu(c)
}

const kartOnbellek = new Map()
const kirmiziMi = (ad) => /[♥♦]/.test(ad)

/** Kartın yüzü: köşelerde değer ve renk, ortada büyük simge ya da resimli kartın harfi. */
function kartYuzu(ad) {
  if (kartOnbellek.has(ad)) return kartOnbellek.get(ad)
  const W = 256
  const H = 358
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const x = c.getContext('2d')
  x.fillStyle = '#e9e4d8'
  x.fillRect(0, 0, W, H)
  yuvarlakDortgen(x, 3, 3, W - 6, H - 6, 18)
  x.fillStyle = '#fbf9f3'
  x.fill()
  const simge = ad.slice(-1)
  const deger = ad.slice(0, -1)
  const renk = kirmiziMi(ad) ? '#c0182b' : '#15171b'
  x.fillStyle = renk
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  const kose = (dondur) => {
    x.save()
    if (dondur) {
      x.translate(W, H)
      x.rotate(Math.PI)
    }
    x.font = '700 50px Georgia, "Times New Roman", serif'
    x.fillText(deger, 34, 40)
    x.font = '40px "Segoe UI Symbol","DejaVu Sans",sans-serif'
    x.fillText(simge, 34, 84)
    x.restore()
  }
  kose(false)
  kose(true)
  if (['J', 'Q', 'K'].includes(deger)) {
    x.strokeStyle = renk
    x.lineWidth = 4
    x.strokeRect(62, 62, W - 124, H - 124)
    x.fillStyle = kirmiziMi(ad) ? 'rgba(192,24,43,.08)' : 'rgba(21,23,27,.07)'
    x.fillRect(64, 64, W - 128, H - 128)
    x.fillStyle = renk
    x.font = '700 120px Georgia, "Times New Roman", serif'
    x.fillText(deger, W / 2, H / 2 - 18)
    x.font = '58px "Segoe UI Symbol","DejaVu Sans",sans-serif'
    x.fillText(simge, W / 2, H / 2 + 74)
  } else {
    x.font = `${deger === 'A' ? 150 : 120}px "Segoe UI Symbol","DejaVu Sans",sans-serif`
    x.fillText(simge, W / 2, H / 2 + 6)
  }
  const m = new MeshStandardMaterial({ map: kanvasDokusu(c), roughness: 0.42 })
  kartOnbellek.set(ad, m)
  return m
}

let sirtMalzeme = null
function kartSirti() {
  if (sirtMalzeme) return sirtMalzeme
  const W = 256
  const H = 358
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const x = c.getContext('2d')
  x.fillStyle = '#efeae0'
  x.fillRect(0, 0, W, H)
  yuvarlakDortgen(x, 12, 12, W - 24, H - 24, 14)
  x.fillStyle = '#8e1424'
  x.fill()
  x.save()
  x.clip()
  x.strokeStyle = 'rgba(255,220,200,.35)'
  x.lineWidth = 3
  for (let i = -H; i < W + H; i += 16) {
    x.beginPath()
    x.moveTo(i, 0)
    x.lineTo(i + H, H)
    x.moveTo(i + H, 0)
    x.lineTo(i, H)
    x.stroke()
  }
  x.restore()
  x.strokeStyle = 'rgba(255,230,200,.8)'
  x.lineWidth = 4
  yuvarlakDortgen(x, 24, 24, W - 48, H - 48, 10)
  x.stroke()
  sirtMalzeme = new MeshStandardMaterial({ map: kanvasDokusu(c), roughness: 0.5 })
  return sirtMalzeme
}

let kenarMalzeme = null
let kartGeo = null
let fisGeo = null

function fisDokusu(renk) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const x = c.getContext('2d')
  x.fillStyle = new Color(renk).getStyle()
  x.beginPath()
  x.arc(64, 64, 64, 0, Math.PI * 2)
  x.fill()
  x.fillStyle = '#f5f1e6'
  for (let i = 0; i < 6; i += 1) {
    x.save()
    x.translate(64, 64)
    x.rotate((i * Math.PI) / 3)
    x.fillRect(-7, -64, 14, 18)
    x.restore()
  }
  x.strokeStyle = 'rgba(245,241,230,.85)'
  x.lineWidth = 3
  x.beginPath()
  x.arc(64, 64, 40, 0, Math.PI * 2)
  x.stroke()
  return kanvasDokusu(c)
}

const fisMalzeme = new Map()
function fisMalzemesi(renk) {
  if (!fisMalzeme.has(renk)) {
    const yuz = new MeshStandardMaterial({ map: fisDokusu(renk), roughness: 0.4 })
    const kenar = new MeshStandardMaterial({ color: renk, roughness: 0.45 })
    fisMalzeme.set(renk, [kenar, yuz, yuz])
  }
  return fisMalzeme.get(renk)
}

/** Değer rozeti: kartların üstünde süzülen yazı (".el small"ın metni). */
function rozetDokusu(metin) {
  const c = document.createElement('canvas')
  const x = c.getContext('2d')
  const font = '700 44px system-ui, "Segoe UI", sans-serif'
  x.font = font
  const w = Math.ceil(x.measureText(metin).width) + 56
  c.width = w
  c.height = 76
  x.font = font
  yuvarlakDortgen(x, 2, 2, w - 4, 72, 34)
  x.fillStyle = 'rgba(8,14,10,.82)'
  x.fill()
  x.strokeStyle = 'rgba(242,200,90,.8)'
  x.lineWidth = 3
  x.stroke()
  x.fillStyle = '#fdf3d0'
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillText(metin, w / 2, 40)
  return { doku: kanvasDokusu(c), oran: w / 76 }
}

/** `.kece`'den krupiye satırı ve oyuncu elleri. Kapalı kartın adı null'dır. */
function masaOku(kece) {
  const satirlar = []
  const oku = (el, tur) => {
    if (!el) return
    const kartlar = [...el.querySelectorAll('.oyun-kart')].map((k) => ({
      ad: k.classList.contains('kapali') ? null : k.getAttribute('aria-label'),
      sira: Number([...k.classList].find((s) => /^d\d+$/.test(s))?.slice(1)) || 9,
    }))
    const yazi = el.querySelector('small')?.textContent?.replace(/\s+/g, ' ').trim() ?? ''
    satirlar.push({ tur, kartlar, yazi, aktif: el.classList.contains('aktif'), cift: /ÇİFT|DOUBLE|2x/i.test(yazi) })
  }
  oku(kece.querySelector(':scope > .el'), 'krupiye')
  for (const el of kece.querySelectorAll('.eller > .el')) oku(el, 'oyuncu')
  return satirlar
}

const elMerkezi = (satir, n) => {
  const eller = n - 1
  return ((satir - 1) - (eller - 1) / 2) * (eller > 2 ? 1.05 : 1.45)
}

/** Satırdaki j. kartın masadaki yeri. */
function kartYeri(satir, j, satirlar) {
  const k = satirlar[satir].kartlar.length
  if (satir === 0) return new Vector3((j - (k - 1) / 2) * KRUPIYE_ARA, 0.004 + j * 0.0015, KRUPIYE_Z)
  // Gerçek masadaki gibi her kart bir öncekinin biraz sağına ve krupiyeye doğru biner.
  return new Vector3(elMerkezi(satir, satirlar.length) + (j - (k - 1) / 2) * OYUNCU_ARA, 0.004 + j * 0.0015, OYUNCU_Z - j * 0.07)
}

/** Değer rozetinin yeri: krupiyede kartların solunda, oyuncuda elin fiş yığınının solunda. */
function rozetYeri(satir, satirlar) {
  const k = Math.max(1, satirlar[satir].kartlar.length)
  if (satir === 0) return new Vector3(-((k - 1) / 2) * KRUPIYE_ARA - KART.w / 2 - 0.36, 0.14, KRUPIYE_Z)
  return new Vector3(elMerkezi(satir, satirlar.length) - 0.44, 0.12, FIS_Z - 0.02)
}

const fisYeri = (satir, n, sira) => new Vector3(elMerkezi(satir, n), 0.013 + sira * 0.027, FIS_Z)

class BlackjackSahnesi {
  constructor() {
    kenarMalzeme = new MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.6 })
    kartGeo = new BoxGeometry(KART.w, KART.d, KART.h)
    fisGeo = new CylinderGeometry(0.11, 0.11, 0.026, azGuc ? 18 : 28)
    this.gorunum = new Gorunum({ fov: 34, saydam: false })
    const { sahne } = this.gorunum
    this.gorunum.guncelle = (dt) => this.guncelle(dt)
    this.gorunum.yenidenBoyut = () => this.boyut()
    sahne.background = new Color(0x07100b)

    sahne.add(new AmbientLight(0xffffff, 0.5))
    const tepe = new DirectionalLight(0xfff2dc, 2)
    tepe.position.set(-0.8, 4, 2.4)
    sahne.add(tepe)
    const lamba = new PointLight(0xffe0b0, 5, 7, 1.4)
    lamba.position.set(0, 2.2, 0)
    sahne.add(lamba)

    const zemin = new Mesh(new PlaneGeometry(20, 20), new MeshStandardMaterial({ color: 0x0a0605, roughness: 1 }))
    zemin.rotation.x = -Math.PI / 2
    zemin.position.y = -0.2
    sahne.add(zemin)
    // Yarım ay çuha: krupiye düz kenarda, oyuncu yuvarlak kenarda.
    const cuha = new Mesh(new CircleGeometry(MASA_R, azGuc ? 48 : 96, Math.PI, Math.PI), new MeshStandardMaterial({ map: cuhaDokusu(), roughness: 0.96 }))
    cuha.rotation.x = -Math.PI / 2
    cuha.position.z = MASA_MERKEZ_Z
    sahne.add(cuha)
    const kenar = new Mesh(new TorusGeometry(MASA_R + 0.1, 0.12, 14, azGuc ? 48 : 96, Math.PI), new MeshPhysicalMaterial({ color: 0x2b130a, roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.3 }))
    kenar.rotation.x = Math.PI / 2
    kenar.position.set(0, 0.04, MASA_MERKEZ_Z)
    sahne.add(kenar)
    const arka = new Mesh(new BoxGeometry(MASA_R * 2 + 0.44, 0.14, 0.22), new MeshPhysicalMaterial({ color: 0x3a1c0c, roughness: 0.4, clearcoat: 0.8 }))
    arka.position.set(0, 0.03, MASA_MERKEZ_Z - 0.08)
    sahne.add(arka)

    // Kart ayakkabısı: eğik kutu, ağzında sırtı görünen kart.
    const ayakkabi = new Group()
    ayakkabi.add(new Mesh(new BoxGeometry(0.62, 0.22, 0.86), new MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.7, metalness: 0.1 })))
    const agiz = new Mesh(new BoxGeometry(KART.w, 0.01, KART.h * 0.6), [kenarMalzeme, kenarMalzeme, kartSirti(), kartSirti(), kenarMalzeme, kenarMalzeme])
    agiz.position.set(0, 0.112, 0.2)
    ayakkabi.add(agiz)
    ayakkabi.position.copy(AYAKKABI)
    ayakkabi.rotation.set(-0.12, -0.5, 0)
    sahne.add(ayakkabi)

    // Krupiyenin fiş rafı.
    const raf = new Mesh(new BoxGeometry(1.5, 0.06, 0.3), new MeshPhysicalMaterial({ color: 0x1a0d06, roughness: 0.4, clearcoat: 0.7 }))
    raf.position.set(RAF.x, 0.02, RAF.z)
    sahne.add(raf)
    for (let i = 0; i < 6; i += 1) {
      for (let k = 0; k < 8; k += 1) {
        const f = new Mesh(fisGeo, fisMalzemesi(FIS_RENK[i % FIS_RENK.length]))
        f.rotation.x = Math.PI / 2
        f.position.set(RAF.x - 0.6 + i * 0.24, 0.13, RAF.z - 0.1 + k * 0.027)
        sahne.add(f)
      }
    }

    // Sıradaki elin altında yanan ışık (bölünmüş elde).
    this.parlama = new Mesh(new PlaneGeometry(1.3, 1.1), new MeshBasicMaterial({
      map: parlamaDokusu(), color: 0xffe08a, transparent: true, blending: AdditiveBlending, depthWrite: false, opacity: 0, toneMapped: false,
    }))
    this.parlama.rotation.x = -Math.PI / 2
    this.parlama.visible = false
    sahne.add(this.parlama)

    this.kivilcim = new Kivilcim(azGuc ? 120 : 260, 0.12)
    sahne.add(this.kivilcim.nokta)

    this.kartlar = [] // { ad, mesh, satir, j }
    this.fisler = [] // { mesh, satir }
    this.rozetler = []
    this.hareketler = []
    this.bitmis = true
    this.zaman = 0
    this.bekleyenler = []
  }

  /**
   * Süren bütün hareketler bitince çözülür. Kare süresi kırpıldığı için yavaş cihazda animasyon saatten geri
   * kalabilir; sabit süre beklenseydi sonuç yazısı kartlar havadayken açılırdı. Sekme gizlenince kare döngüsü
   * durduğu için en geç `azami` ms sonra yine çözülür.
   */
  hareketBitti(azami) {
    if (!this.hareketler.length) return Promise.resolve()
    return Promise.race([new Promise((tamam) => this.bekleyenler.push(tamam)), bekle(azami)])
  }

  boyut() {
    const k = this.gorunum.kamera
    const tan = Math.tan((k.fov * Math.PI) / 360)
    const d = Math.max(1.3 / tan, 1.9 / (tan * k.aspect))
    k.position.set(0, d * 0.84, 0.3 + d * 0.54)
    k.lookAt(0, 0, -0.05)
  }

  /** Bir nesneyi yay çizerek taşır. */
  tasi(nesne, { p, rz = nesne.rotation.z, ry = nesne.rotation.y, sure = UCUS, gecikme = 0, yay = 0.25, bas = null, bitince = null }) {
    this.hareketler = this.hareketler.filter((h) => h.nesne !== nesne)
    this.hareketler.push({ nesne, gecikme, sure, yay, t: 0, bas, p0: new Vector3(), p1: p.clone(), rz0: 0, rz1: rz, ry0: 0, ry1: ry, bitince })
  }

  /** Süren hareketleri sonuna atlatır (oyuncu animasyon bitmeden yeni hamle yaptıysa). */
  bitir() {
    const liste = this.hareketler
    this.hareketler = []
    for (const h of liste) {
      h.nesne.visible = true
      h.nesne.position.copy(h.p1)
      h.nesne.rotation.z = h.rz1
      h.nesne.rotation.y = h.ry1
      h.bitince?.()
    }
  }

  kartYap(ad) {
    const m = new Mesh(kartGeo, [kenarMalzeme, kenarMalzeme, ad ? kartYuzu(ad) : kartSirti(), kartSirti(), kenarMalzeme, kenarMalzeme])
    m.position.copy(AYAKKABI).add(new Vector3(-0.1, 0.14, 0.25))
    m.rotation.set(0, -0.5, Math.PI)
    m.visible = false
    this.gorunum.sahne.add(m)
    return m
  }

  fisEkle(satir, renkNo, baslangic) {
    const f = new Mesh(fisGeo, fisMalzemesi(FIS_RENK[renkNo % FIS_RENK.length]))
    f.position.copy(baslangic)
    f.visible = false
    this.gorunum.sahne.add(f)
    const kayit = { mesh: f, satir }
    this.fisler.push(kayit)
    return kayit
  }

  /** Masadaki her şeyi atığa ve rafa süpürür (yeni el). */
  supur(canli) {
    this.bitir()
    const sahne = this.gorunum.sahne
    for (const k of this.kartlar) {
      if (!canli) sahne.remove(k.mesh)
      else this.tasi(k.mesh, { p: ATIK.clone().add(new Vector3(rastgele(-0.05, 0.05), 0.01, rastgele(-0.05, 0.05))), rz: Math.PI, sure: 0.35, yay: 0.12, bitince: () => sahne.remove(k.mesh) })
    }
    for (const f of this.fisler) {
      if (!canli) sahne.remove(f.mesh)
      else this.tasi(f.mesh, { p: RAF.clone().add(new Vector3(rastgele(-0.5, 0.5), 0.08, 0)), sure: 0.35, yay: 0.2, bitince: () => sahne.remove(f.mesh) })
    }
    this.kartlar = []
    this.fisler = []
    this.rozetleriSil()
  }

  rozetleriSil() {
    for (const r of this.rozetler) {
      this.gorunum.sahne.remove(r)
      r.material.map.dispose()
      r.material.dispose()
    }
    this.rozetler = []
    this.parlama.visible = false
  }

  rozetleriYaz(satirlar) {
    this.rozetleriSil()
    satirlar.forEach((s, i) => {
      if (!s.yazi) return
      const { doku, oran } = rozetDokusu(s.yazi)
      const r = new Sprite(new SpriteMaterial({ map: doku, depthTest: false, transparent: true }))
      const boy = 0.16
      r.scale.set(boy * oran, boy, 1)
      r.renderOrder = 10
      r.position.copy(rozetYeri(i, satirlar))
      this.gorunum.sahne.add(r)
      this.rozetler.push(r)
    })
    const aktif = satirlar.findIndex((s, i) => i > 0 && s.aktif)
    if (satirlar.length > 2 && aktif > 0) {
      this.parlama.visible = true
      this.parlama.position.set(elMerkezi(aktif, satirlar.length), 0.003, OYUNCU_Z - 0.05)
    }
  }

  /** Yeni masa durumunu uygular. `canli` false ise (sayfa ilk açıldı) her şey yerine konur. */
  async guncelleMasa(satirlar, { canli = true } = {}) {
    this.bitir()
    const n = satirlar.length
    const ilkOyuncu = satirlar[1]?.kartlar[0]?.ad ?? ''
    // Krupiyenin açık kartı ve oyuncunun ilk kartı değiştiyse yeni eldir; bitmiş el de yeni ele süpürülür.
    const anahtar = `${satirlar[0].kartlar[0]?.ad ?? ''}|${ilkOyuncu}`
    if (this.bitmis || anahtar !== this.anahtar) this.supur(canli && this.kartlar.length > 0)
    const taze = !this.kartlar.length
    this.bitmis = false
    this.anahtar = anahtar

    const kullanildi = new Set()
    const yeniListe = []
    const dagitilacak = []
    let hareket = false
    satirlar.forEach((s, i) => s.kartlar.forEach((k, j) => {
      const p = kartYeri(i, j, satirlar)
      const rz = k.ad ? 0 : Math.PI
      let o = this.kartlar.find((e) => !kullanildi.has(e) && e.satir === i && e.j === j && (e.ad === k.ad || e.ad === null))
      // Bölünen el: ikinci kart yeni ele kayar.
      o ??= i > 0 ? this.kartlar.find((e) => !kullanildi.has(e) && e.satir > 0 && e.ad === k.ad) : undefined
      if (o) {
        kullanildi.add(o)
        const cevir = o.ad === null && k.ad
        if (cevir) o.mesh.material[2] = kartYuzu(k.ad)
        if (cevir || o.mesh.position.distanceTo(p) > 0.001) {
          hareket = true
          if (canli) this.tasi(o.mesh, { p, rz, ry: 0, sure: cevir ? 0.5 : 0.35, yay: cevir ? 0.18 : 0.06, bas: cevir ? () => sesler()?.sesler.kart() : null })
          else {
            o.mesh.position.copy(p)
            o.mesh.rotation.set(0, 0, rz)
          }
        }
        yeniListe.push({ ad: k.ad, mesh: o.mesh, satir: i, j })
      } else {
        const kayit = { ad: k.ad, mesh: this.kartYap(k.ad), satir: i, j }
        yeniListe.push(kayit)
        dagitilacak.push({ kayit, p, rz, sira: taze ? k.sira * 10 + j : 1000 + yeniListe.length })
      }
    }))
    for (const e of this.kartlar) if (!kullanildi.has(e)) this.gorunum.sahne.remove(e.mesh)
    this.kartlar = yeniListe

    // Fişler: her elin bahis halkasında yığın; çift alınan elde iki katı. Bölünen el yeni yığın alır.
    const gecikmeBas = taze && canli ? 0.35 : 0
    for (let i = 1; i < n; i += 1) {
      const istenen = satirlar[i].cift ? 6 : 3
      const elde = this.fisler.filter((f) => f.satir === i)
      for (let k = elde.length; k < istenen; k += 1) {
        const f = this.fisEkle(i, i + k, new Vector3(elMerkezi(i, n) + rastgele(-0.3, 0.3), 0.6, 2.2))
        if (!canli) {
          f.mesh.visible = true
          f.mesh.position.copy(fisYeri(i, n, k))
        } else {
          hareket = true
          this.tasi(f.mesh, { p: fisYeri(i, n, k), sure: 0.32, gecikme: (k - elde.length) * 0.07, yay: 0.2, bas: () => sesler()?.ton(2600 + Math.random() * 500, 0.03, { tip: 'triangle', guc: 0.05 }) })
        }
      }
    }
    // El sayısı değişince yığınlar yeni yerlerine kayar.
    for (let i = 1; i < n; i += 1) {
      this.fisler.filter((f) => f.satir === i).forEach((f, k) => {
        const p = fisYeri(i, n, k)
        if (this.hareketler.some((h) => h.nesne === f.mesh) || f.mesh.position.distanceTo(p) < 0.01) return
        if (canli) this.tasi(f.mesh, { p, sure: 0.3, yay: 0.05 })
        else f.mesh.position.copy(p)
      })
    }

    dagitilacak.sort((a, b) => a.sira - b.sira)
    dagitilacak.forEach((d, i) => {
      const m = d.kayit.mesh
      if (!canli) {
        m.visible = true
        m.position.copy(d.p)
        m.rotation.set(0, 0, d.rz)
        return
      }
      this.tasi(m, {
        p: d.p, rz: d.rz, ry: rastgele(-0.03, 0.03), sure: UCUS, gecikme: gecikmeBas + i * ARALIK, yay: 0.32,
        bas: () => {
          m.visible = true
          sesler()?.sesler.kart()
        },
      })
    })
    this.rozetleriSil()
    uyandir()
    if (!canli || (!dagitilacak.length && !hareket)) {
      this.rozetleriYaz(satirlar)
      return
    }
    const sure = gecikmeBas + Math.max(0, dagitilacak.length - 1) * ARALIK + UCUS + 0.6
    await this.hareketBitti(sure * 4000)
    this.rozetleriYaz(satirlar)
  }

  /** El bitti: fişler kazanana gider. */
  async sonuc(durum, kat, n) {
    this.bitmis = true
    const s = sesler()?.sesler
    if (durum === 'kazandi') {
      for (let i = 1; i < n; i += 1) {
        const elde = this.fisler.filter((f) => f.satir === i).length
        const adet = Math.min(9, Math.ceil(elde * Math.max(1, kat - 1)))
        for (let k = 0; k < adet; k += 1) {
          const f = this.fisEkle(i, i + k + 2, RAF.clone().add(new Vector3(rastgele(-0.5, 0.5), 0.12, 0)))
          const p = fisYeri(i, n, k)
          p.x += 0.26
          this.tasi(f.mesh, { p, sure: 0.45, gecikme: k * 0.08, yay: 0.35, bas: () => { f.mesh.visible = true; sesler()?.ton(2400 + Math.random() * 600, 0.03, { tip: 'triangle', guc: 0.05 }) } })
        }
      }
      uyandir()
      await this.hareketBitti(4000)
      s?.kazan(kat)
      navigator.vibrate?.(kat >= 2.5 ? [40, 50, 120] : [30, 40, 60])
      const altin = new Color(0xffd36b)
      for (let i = 0; i < (azGuc ? 50 : 110) * (kat >= 2.5 ? 2 : 1); i += 1) {
        const a = Math.random() * Math.PI * 2
        const v = rastgele(0.4, kat >= 2.5 ? 2.6 : 1.5)
        this.kivilcim.ekle({ x: rastgele(-0.4, 0.4), y: 0.2, z: OYUNCU_Z, vx: Math.cos(a) * v, vy: rastgele(0.8, 2.6), vz: Math.sin(a) * v * 0.6, g: 3, renk: altin, omur: rastgele(0.7, 1.4), titrek: true })
      }
      uyandir()
      await bekle(kat >= 2.5 ? 1400 : 800)
    } else if (durum === 'kaybetti') {
      const sahne = this.gorunum.sahne
      this.fisler.forEach((f, i) => {
        this.tasi(f.mesh, { p: RAF.clone().add(new Vector3(rastgele(-0.55, 0.55), 0.1, 0)), sure: 0.5, gecikme: i * 0.05, yay: 0.3, bitince: () => sahne.remove(f.mesh) })
      })
      this.fisler = []
      uyandir()
      s?.kaybet()
      await bekle(700)
    } else {
      s?.para()
      await bekle(300)
    }
  }

  guncelle(dt) {
    this.zaman += dt
    let canli = false
    const kalan = []
    for (const h of this.hareketler) {
      canli = true
      if (h.gecikme > 0) {
        h.gecikme -= dt
        kalan.push(h)
        continue
      }
      if (h.t === 0) {
        h.bas?.()
        h.nesne.visible = true
        h.p0.copy(h.nesne.position)
        h.rz0 = h.nesne.rotation.z
        h.ry0 = h.nesne.rotation.y
      }
      h.t += dt
      const s = Math.min(1, h.t / h.sure)
      const e = yumusak(s)
      h.nesne.position.lerpVectors(h.p0, h.p1, e)
      h.nesne.position.y += Math.sin(s * Math.PI) * h.yay
      h.nesne.rotation.z = h.rz0 + (h.rz1 - h.rz0) * e
      h.nesne.rotation.y = h.ry0 + (h.ry1 - h.ry0) * e
      if (s < 1) kalan.push(h)
      else h.bitince?.()
    }
    this.hareketler = kalan
    if (!kalan.length && this.bekleyenler.length) {
      for (const tamam of this.bekleyenler.splice(0)) tamam()
    }
    if (this.parlama.visible) {
      this.parlama.material.opacity = 0.25 + 0.15 * Math.sin(this.zaman * 4)
      canli = true
    }
    if (this.kivilcim.guncelle(dt)) canli = true
    return canli ? 'canli' : 'bosta'
  }
}

let bj = null
const bjAl = () => (bj ??= new BlackjackSahnesi())

function alanKur(kece) {
  kece.classList.add('k3d')
  let alan = kece.querySelector(':scope > .k3d-alan')
  if (!alan) {
    alan = document.createElement('div')
    alan.className = 'k3d-alan'
    kece.prepend(alan)
  }
  return alan
}

/**
 * Açık elin (`#acik-el`) ya da sonucun (`#sonuc`) masasını 3D çizer. `canli` false ise (sayfa ilk açıldı)
 * kartlar yerine konur. Bitince çözülen Promise döner; 3D yoksa null.
 */
export function blackjackOynat(kutu, { canli = true } = {}) {
  const kece = kutu?.querySelector('.kece')
  if (!kece || !motorAl()) return null
  const satirlar = masaOku(kece)
  if (satirlar.length < 2 || !satirlar[0].kartlar.length) return null
  const b = bjAl()
  if (!b.gorunum.bagla(alanKur(kece))) {
    kece.classList.remove('k3d')
    kece.querySelector(':scope > .k3d-alan')?.remove()
    return null
  }
  if (kutu.id !== 'sonuc') return b.guncelleMasa(satirlar, { canli })
  kutu.classList.add('k3d-oyun', 'oynuyor')
  const { durum } = kutu.dataset
  const kat = Number(kutu.dataset.carpan) || 0
  return b.guncelleMasa(satirlar, { canli })
    .then(() => (canli ? b.sonuc(durum, kat, satirlar.length) : (b.bitmis = true)))
    .finally(() => {
      kutu.classList.remove('oynuyor')
      kutu.classList.add('bitti')
    })
}
