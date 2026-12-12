// 3D rulet: ahşap kase, eğimli pist, saptırıcı elmaslar, numaralı dönen çark, cepler arası metal bölmeler, altın taret.
// Sonucu sunucu belirler: top sayfadaki `.rulet-sayi`'dan okunan cebe oturur. Top çarkın tersine döner,
// pistte yavaşlar, saptırıcıların bölgesine düşer, bölmelere çarpa çarpa sekip cebe girer.
// Kinematik elle yazılmıştır (fizik motoru yok): son bölümde topun çarka göre açısı sabit yavaşlamayla
// tam hedef cebe varacak şekilde seçilir, böylece sonuç hep sunucununkidir.
import {
  AdditiveBlending, AmbientLight, BoxGeometry, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide,
  Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  OctahedronGeometry, PlaneGeometry, PointLight, RingGeometry, SphereGeometry, TorusGeometry, Vector2,
} from 'three'
import { azGuc, bekle, Gorunum, Kivilcim, kanvasDokusu, motorAl, parlamaDokusu, rastgele, sesler, uyandir } from './motor.js'

// Avrupa ruletinin gerçek cep sırası, sıfırdan saat yönünde (panel/oyunSayfalari.js ile aynı).
const SIRA = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26]
const KIRMIZI = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36])
const N = SIRA.length
const TAM = Math.PI * 2
const DILIM = TAM / N

// Ölçüler (birim ~ çarkın yarıçapı).
const R_SAYI = 1.0 // numara halkasının dışı
const R_CEP_DIS = 0.86
const R_CEP_IC = 0.68
const R_CEP = 0.77 // topun cepte durduğu yarıçap
const R_PIST = 1.37 // topun pistte döndüğü yarıçap
const TOP_R = 0.04
const Y_PIST_ZEMIN = 0.166
const Y_PIST = Y_PIST_ZEMIN + TOP_R
const Y_CEP = -0.035 + TOP_R

// Açı kuralı: dünya açısı a, konum (r cos a, y, -r sin a). Çarkın rotation.y'si θ olunca yerel a açısı θ + a olur.
const konumAyarla = (v, r, a, y) => v.set(r * Math.cos(a), y, -r * Math.sin(a))

function ahsapDokusu(koyu = false) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 128
  const x = c.getContext('2d')
  x.fillStyle = koyu ? '#2a1307' : '#5a2c10'
  x.fillRect(0, 0, 1024, 128)
  for (let i = 0; i < 90; i += 1) {
    const y = Math.random() * 128
    x.strokeStyle = `rgba(${koyu ? '90,45,18' : '150,82,36'},${rastgele(0.08, 0.3)})`
    x.lineWidth = rastgele(0.6, 2.4)
    x.beginPath()
    x.moveTo(0, y)
    // Doku kasenin çevresine sarılır: dalga tam sayı periyotlu olmalı, yoksa uçlar birleşmez, dikiş görünür.
    const periyot = Math.round(rastgele(3, 9))
    const genlik = rastgele(1, 5)
    for (let k = 0; k <= 1024; k += 32) x.lineTo(k, y + Math.sin((k / 1024) * Math.PI * 2 * periyot + i) * genlik)
    x.stroke()
  }
  return kanvasDokusu(c)
}

/** Çarkın yukarıdan görünüşü: renkli cepler ve dışa doğru okunan numaralar. RingGeometry düzlemsel UV verir. */
function carkDokusu() {
  const S = azGuc ? 1024 : 2048
  const c = document.createElement('canvas')
  c.width = c.height = S
  const x = c.getContext('2d')
  const m = S / 2
  const px = (r) => (r / R_SAYI) * m
  // Kanvasta açı -a'dır (kanvasın y'si aşağı): bkz. konumAyarla.
  SIRA.forEach((n, i) => {
    const bas = -(i * DILIM) - DILIM / 2
    x.beginPath()
    x.arc(m, m, px(R_SAYI), bas, bas + DILIM)
    x.arc(m, m, px(R_CEP_IC * 0.98), bas + DILIM, bas, true)
    x.closePath()
    x.fillStyle = n === 0 ? '#0f7a3e' : KIRMIZI.has(n) ? '#a3141f' : '#121416'
    x.fill()
  })
  // Cep tabanını numara halkasından ayıran altın çizgi, cep dibinde gölge.
  x.strokeStyle = '#d8b25a'
  x.lineWidth = S / 300
  x.beginPath()
  x.arc(m, m, px(R_CEP_DIS), 0, TAM)
  x.stroke()
  const golge = x.createRadialGradient(m, m, px(R_CEP_IC), m, m, px(R_CEP_DIS))
  golge.addColorStop(0, 'rgba(0,0,0,.4)')
  golge.addColorStop(0.5, 'rgba(0,0,0,0)')
  golge.addColorStop(1, 'rgba(0,0,0,.3)')
  x.fillStyle = golge
  x.beginPath()
  x.arc(m, m, px(R_CEP_DIS), 0, TAM)
  x.arc(m, m, px(R_CEP_IC * 0.98), 0, TAM, true)
  x.fill()
  x.fillStyle = '#fff'
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.font = `700 ${Math.round(S * 0.034)}px Georgia, "Times New Roman", serif`
  SIRA.forEach((n, i) => {
    const a = -(i * DILIM)
    x.save()
    x.translate(m + Math.cos(a) * px((R_SAYI + R_CEP_DIS) / 2), m + Math.sin(a) * px((R_SAYI + R_CEP_DIS) / 2))
    x.rotate(a + Math.PI / 2)
    x.fillText(String(n), 0, 0)
    x.restore()
  })
  const d = kanvasDokusu(c)
  d.anisotropy = 8
  return d
}

function cuhaDokusu() {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const x = c.getContext('2d')
  const g = x.createRadialGradient(256, 240, 30, 256, 256, 360)
  g.addColorStop(0, '#11482a')
  g.addColorStop(0.55, '#0a3019')
  g.addColorStop(1, '#03140a')
  x.fillStyle = g
  x.fillRect(0, 0, 512, 512)
  const veri = x.getImageData(0, 0, 512, 512)
  for (let i = 0; i < veri.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 14
    veri.data[i] += n
    veri.data[i + 1] += n
    veri.data[i + 2] += n
  }
  x.putImageData(veri, 0, 0)
  return kanvasDokusu(c)
}

class RuletSahnesi {
  constructor() {
    this.gorunum = new Gorunum({ fov: 32, saydam: false })
    const { sahne } = this.gorunum
    this.gorunum.guncelle = (dt, t) => this.guncelle(dt, t)
    this.gorunum.yenidenBoyut = () => this.boyut()
    sahne.background = new Color(0x050a07)

    sahne.add(new AmbientLight(0xffffff, 0.45))
    const tepe = new DirectionalLight(0xfff4e0, 2.2)
    tepe.position.set(-1.2, 4, 2.2)
    sahne.add(tepe)
    const lamba = new PointLight(0xffe2b0, 6, 6, 1.5)
    lamba.position.set(0.4, 1.6, 0.6)
    sahne.add(lamba)

    const cuha = new Mesh(new CircleGeometry(4.2, 64), new MeshStandardMaterial({ map: cuhaDokusu(), roughness: 0.95 }))
    cuha.rotation.x = -Math.PI / 2
    cuha.position.y = -0.12
    sahne.add(cuha)

    // Kase: saptırıcı eğimi, düz pist bandı (top burada koşar), pist duvarı, dış ahşap kenar.
    const ahsap = new MeshPhysicalMaterial({ map: ahsapDokusu(), roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.2 })
    // Lathe yüzleri dışa bakar; kasenin içi yukarıdan görüldüğü için iki yüz çizilir.
    const bolum = azGuc ? 64 : 128
    const lathe = (noktalar, malzeme) => sahne.add(new Mesh(new LatheGeometry(noktalar.map(([a, b]) => new Vector2(a, b)), bolum), malzeme))
    const koyu = new MeshPhysicalMaterial({ map: ahsapDokusu(true), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06, side: DoubleSide })
    // Saptırıcı eğimi ve topun koştuğu cilalı pist (koyu), pist duvarı ve dış kenar (açık ahşap).
    lathe([[1.02, -0.06], [1.04, 0.02], [1.18, 0.07], [1.29, 0.15], [1.31, Y_PIST_ZEMIN], [1.45, Y_PIST_ZEMIN], [1.47, 0.22]], koyu)
    lathe([[1.47, 0.22], [1.49, 0.33], [1.62, 0.34], [1.7, 0.3], [1.72, -0.1]],
      new MeshPhysicalMaterial({ map: ahsapDokusu(), roughness: 0.38, clearcoat: 0.9, clearcoatRoughness: 0.15, side: DoubleSide }))
    const sirt = new Mesh(new TorusGeometry(1.6, 0.012, 8, bolum), new MeshStandardMaterial({ color: 0xe8c062, metalness: 1, roughness: 0.25 }))
    sirt.rotation.x = Math.PI / 2
    sirt.position.y = 0.338
    sahne.add(sirt)

    const altin = new MeshStandardMaterial({ color: 0xe8c062, metalness: 1, roughness: 0.22 })
    const krom = new MeshStandardMaterial({ color: 0xe6e9ef, metalness: 1, roughness: 0.16 })
    // Saptırıcılar: pistin altındaki eğimde sekiz elmas, sırayla dikey ve yatay.
    for (let i = 0; i < 8; i += 1) {
      const a = (i * TAM) / 8 + DILIM / 2
      const e = new Mesh(new OctahedronGeometry(0.045), krom)
      konumAyarla(e.position, 1.16, a, 0.085)
      e.rotation.y = a
      e.scale.set(i % 2 ? 1.6 : 0.8, 0.5, i % 2 ? 0.6 : 1.4)
      sahne.add(e)
    }

    // Dönen çark.
    this.cark = new Group()
    sahne.add(this.cark)
    const yuz = new Mesh(new RingGeometry(R_CEP_IC * 0.98, R_SAYI, azGuc ? 74 : 148, 1), new MeshStandardMaterial({ map: carkDokusu(), roughness: 0.5 }))
    yuz.rotation.x = -Math.PI / 2
    yuz.position.y = -0.035
    this.cark.add(yuz)
    const duvar = new Mesh(new CylinderGeometry(R_SAYI + 0.02, R_SAYI + 0.02, 0.09, azGuc ? 64 : 128, 1, true), ahsap)
    duvar.position.y = -0.07
    this.cark.add(duvar)
    const halka = new Mesh(new RingGeometry(R_SAYI, R_SAYI + 0.025, azGuc ? 64 : 128), altin)
    halka.rotation.x = -Math.PI / 2
    halka.position.y = -0.03
    this.cark.add(halka)
    // Cepleri ayıran metal bölmeler: topun çarparak sektiği yerler.
    const bolmeler = new InstancedMesh(new BoxGeometry(R_CEP_DIS - R_CEP_IC + 0.02, 0.045, 0.012), krom, N)
    const m = new Matrix4()
    const r = new Matrix4()
    for (let i = 0; i < N; i += 1) {
      const a = i * DILIM + DILIM / 2
      const orta = (R_CEP_DIS + R_CEP_IC) / 2
      m.makeTranslation(orta * Math.cos(a), -0.015, -orta * Math.sin(a))
      r.makeRotationY(a)
      bolmeler.setMatrixAt(i, m.multiply(r))
    }
    this.cark.add(bolmeler)
    // Orta koni (ahşap) ve altın taret.
    const koni = new Mesh(new LatheGeometry([
      new Vector2(R_CEP_IC, -0.03), new Vector2(0.6, 0.0), new Vector2(0.4, 0.06), new Vector2(0.2, 0.1), new Vector2(0.001, 0.11),
    ], azGuc ? 48 : 96), new MeshPhysicalMaterial({ map: ahsapDokusu(), roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.12 }))
    this.cark.add(koni)
    const taret = new Mesh(new CylinderGeometry(0.05, 0.09, 0.16, 24), altin)
    taret.position.y = 0.18
    this.cark.add(taret)
    const tepeTop = new Mesh(new SphereGeometry(0.06, 20, 14), altin)
    tepeTop.position.y = 0.28
    this.cark.add(tepeTop)
    for (let i = 0; i < 4; i += 1) {
      const k = new Group()
      k.rotation.y = (i * Math.PI) / 2
      const kol = new Mesh(new CylinderGeometry(0.018, 0.012, 0.34, 10), altin)
      kol.rotation.z = Math.PI / 2
      kol.position.set(0.17, 0.2, 0)
      const uc = new Mesh(new SphereGeometry(0.028, 12, 8), altin)
      uc.position.set(0.34, 0.2, 0)
      k.add(kol, uc)
      this.cark.add(k)
    }

    // Kazanan cebin parıltısı: çarkın çocuğu, cebin yerine taşınır.
    this.hale = new Mesh(new PlaneGeometry(0.34, 0.34), new MeshBasicMaterial({
      map: parlamaDokusu(), color: 0xffe9a0, transparent: true, blending: AdditiveBlending, depthWrite: false, opacity: 0, toneMapped: false,
    }))
    this.hale.rotation.x = -Math.PI / 2
    this.hale.visible = false
    this.cark.add(this.hale)

    this.top = new Mesh(new SphereGeometry(TOP_R, 24, 16), new MeshPhysicalMaterial({ color: 0xfbf8f0, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }))
    sahne.add(this.top)
    this.golge = new Mesh(new CircleGeometry(TOP_R * 1.3, 16), new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }))
    this.golge.rotation.x = -Math.PI / 2
    sahne.add(this.golge)

    this.kivilcim = new Kivilcim(azGuc ? 120 : 260, 0.1)
    sahne.add(this.kivilcim.nokta)

    this.tw = 0 // çark açısı
    this.ww = 0 // çark açısal hızı
    this.ta = 0 // topun dünya açısı (pist ve düşüş evresinde)
    this.wa = 0 // topun açısal hızı
    this.evre = 'dur' // pist | yavas | dusus | cep | dur
    this.topCep = 0 // cepteyken çarka göre açı
    this.sonTik = 0
    this.topYerlestir(R_CEP, 0, Y_CEP)
  }

  boyut() {
    const k = this.gorunum.kamera
    const tan = Math.tan((k.fov * Math.PI) / 360)
    const yaricap = 1.62
    const d = Math.max(yaricap / tan, yaricap / (tan * k.aspect)) * 0.92
    k.position.set(0, d * 0.88, d * 0.5)
    k.lookAt(0, -0.05, 0.04)
  }

  topYerlestir(r, a, y) {
    konumAyarla(this.top.position, r, a, y)
    this.golge.position.set(this.top.position.x, y - TOP_R + 0.004, this.top.position.z)
  }

  /** Bekleme: çark döner, top pistte hızla ters yönde koşar. */
  baslat() {
    this.hale.visible = false
    this.ww = 1.3
    if (this.evre !== 'pist') {
      this.ta = this.tw + rastgele(0, TAM)
      this.wa = -8.5
      this.evre = 'pist'
    }
    uyandir()
  }

  /** Hedef sayı belli: top yavaşlar, düşer, sekip cebe girer. Bitince çözülür. */
  oyna(sayi) {
    if (this.evre !== 'pist') {
      this.ta = this.tw + rastgele(0, TAM)
      this.wa = -8.5
      this.ww = 1.3
    }
    this.hale.visible = false
    this.hedef = SIRA.indexOf(sayi)
    this.evre = 'yavas'
    this.evreT = 0
    this.yavasSure = rastgele(2.0, 2.6)
    this.waBas = this.wa
    uyandir()
    return new Promise((tamam) => { this.bitti = tamam })
  }

  guncelle(dt, t) {
    let canli = false
    // Çark oyun boyunca yavaşça hız kaybeder, top cebe oturduktan sonra birkaç saniyede durur.
    this.ww *= Math.max(0, 1 - dt * (this.evre === 'dur' ? 0.55 : 0.05))
    if (Math.abs(this.ww) < 0.004) this.ww = 0
    this.tw += this.ww * dt
    this.cark.rotation.y = this.tw
    if (this.ww) canli = true

    const ses = sesler()
    if (this.evre === 'pist') {
      this.ta += this.wa * dt
      this.topYerlestir(R_PIST, this.ta, Y_PIST)
      if (t - this.sonTik > 0.07) {
        this.sonTik = t
        ses?.ton(380 + Math.random() * 60, 0.04, { tip: 'sine', guc: 0.012 })
      }
      canli = true
    } else if (this.evre === 'yavas') {
      this.evreT += dt
      const s01 = Math.min(1, this.evreT / this.yavasSure)
      this.wa = this.waBas + (-2.6 - this.waBas) * (1 - (1 - s01) ** 2)
      this.ta += this.wa * dt
      this.topYerlestir(R_PIST - 0.03 * s01, this.ta, Y_PIST)
      if (t - this.sonTik > 0.06 + 0.12 * s01) {
        this.sonTik = t
        ses?.ton(360 + Math.random() * 60, 0.04, { tip: 'sine', guc: 0.012 + 0.01 * s01 })
      }
      if (s01 >= 1) {
        this.evre = 'dusus'
        this.evreT = 0
        this.carpti = false
      }
      canli = true
    } else if (this.evre === 'dusus') {
      // Merkezkaç kuvveti azalınca top eğimden aşağı yuvarlanır, bir saptırıcıya çarpıp zıplar.
      this.evreT += dt
      const s01 = Math.min(1, this.evreT / 0.62)
      this.ta += this.wa * dt
      const r = R_PIST - 0.03 + (R_CEP_DIS + 0.03 - R_PIST + 0.03) * (s01 * s01 * (3 - 2 * s01))
      const zipla = s01 > 0.35 ? Math.sin(Math.min(1, (s01 - 0.35) / 0.5) * Math.PI) * 0.07 : 0
      const y = Y_PIST + (0.02 + TOP_R - Y_PIST) * s01 + zipla
      this.topYerlestir(r, this.ta, y)
      if (s01 > 0.35 && !this.carpti) {
        this.carpti = true
        ses?.sesler.tak()
        navigator.vibrate?.(8)
      }
      if (s01 >= 1) this.cepeGir()
      canli = true
    } else if (this.evre === 'cep') {
      this.evreT += dt
      const u = Math.min(this.evreT, this.cepSure)
      // Çarka göre sabit yavaşlama: φ(t) = φ0 + v0 t + ½ α t²; t = D'de tam hedef cebe varır.
      const phi = this.phi0 + this.v0 * u + 0.5 * this.alfa * u * u
      const s01 = u / this.cepSure
      // Bölmelere çarptıkça azalan sekmeler, giderek cebin dibine iner.
      const sekme = Math.abs(Math.sin(s01 * Math.PI * 5.5)) * 0.07 * (1 - s01) ** 1.6
      const r = R_CEP_DIS + 0.03 + (R_CEP - R_CEP_DIS - 0.03) * Math.min(1, s01 * 1.8)
      const y = Y_CEP + 0.025 * (1 - Math.min(1, s01 * 2)) + sekme
      this.topYerlestir(r, this.tw + phi, y)
      const bolme = Math.floor((phi + DILIM / 2) / DILIM)
      if (bolme !== this.sonBolme) {
        this.sonBolme = bolme
        if (s01 < 0.92 && t - this.sonTik > 0.05) {
          this.sonTik = t
          ses?.sesler.tak()
        }
      }
      if (this.evreT >= this.cepSure) {
        this.topCep = phi
        this.evre = 'dur'
        ses?.sesler.dur()
        navigator.vibrate?.(15)
        const tamam = this.bitti
        this.bitti = null
        tamam?.()
      }
      canli = true
    } else {
      this.topYerlestir(R_CEP, this.tw + this.topCep, Y_CEP)
    }

    if (this.hale.visible) {
      this.hale.material.opacity = 0.55 + 0.35 * Math.sin(t * 7)
      canli = true
    }
    if (this.kivilcim.guncelle(dt)) canli = true
    return canli ? 'canli' : 'bosta'
  }

  /** Düşüşün sonunda çarka göre açı ve hız bilinir; hedef cebe sabit yavaşlamayla varacak tur seçilir. */
  cepeGir() {
    const phi0 = this.ta - this.tw
    const v0 = this.wa - this.ww // çarka göre açısal hız: eksi, top ters döner
    const hedefAci = this.hedef * DILIM
    let enIyi = null
    for (let k = -8; k <= 8; k += 1) {
      const phiT = hedefAci + k * TAM
      const D = (2 * (phiT - phi0)) / v0
      if (D < 1.4 || D > 3.2) continue
      if (!enIyi || Math.abs(D - 2.1) < Math.abs(enIyi.D - 2.1)) enIyi = { phiT, D }
    }
    if (!enIyi) {
      const phiT = hedefAci + Math.floor((phi0 - hedefAci) / TAM) * TAM
      enIyi = { phiT, D: 2 }
    }
    this.phi0 = phi0
    this.cepSure = enIyi.D
    this.v0 = (2 * (enIyi.phiT - phi0)) / enIyi.D
    this.alfa = -this.v0 / enIyi.D
    this.sonBolme = Math.floor((phi0 + DILIM / 2) / DILIM)
    this.evre = 'cep'
    this.evreT = 0
  }

  async kutla(durum, kat) {
    konumAyarla(this.hale.position, R_CEP, this.hedef * DILIM, -0.005)
    this.hale.visible = true
    setTimeout(() => { this.hale.visible = false }, 5000)
    const s = sesler()?.sesler
    if (durum === 'kazandi') {
      s?.kazan(kat)
      navigator.vibrate?.(kat >= 10 ? [40, 50, 120] : [30, 40, 60])
      const altin = new Color(0xffd36b)
      const p = this.top.position
      for (let i = 0; i < (azGuc ? 40 : 90) * (kat >= 10 ? 2 : 1); i += 1) {
        const a = Math.random() * TAM
        const v = rastgele(0.4, kat >= 10 ? 2.4 : 1.4)
        this.kivilcim.ekle({ x: p.x, y: p.y + 0.02, z: p.z, vx: Math.cos(a) * v, vy: rastgele(0.6, 2.2), vz: Math.sin(a) * v, g: 3, renk: altin, omur: rastgele(0.6, 1.3), titrek: true })
      }
      uyandir()
      await bekle(kat >= 10 ? 1800 : 1000)
    } else if (durum === 'kaybetti') {
      s?.kaybet()
      await bekle(350)
    } else {
      s?.para()
      await bekle(250)
    }
  }
}

let rulet = null
const ruletAl = () => (rulet ??= new RuletSahnesi())

function alanKur(kutu) {
  kutu.classList.add('k3d')
  let alan = kutu.querySelector('.k3d-alan')
  if (!alan) {
    alan = document.createElement('div')
    alan.className = 'k3d-alan'
    kutu.prepend(alan)
  }
  return alan
}

/** Bekleme kutusu: çark döner, top pistte koşar. Sahne kurulamazsa false. */
export function ruletBekle(kutu) {
  if (!motorAl()) return false
  const r = ruletAl()
  if (!r.gorunum.bagla(alanKur(kutu))) return false
  r.baslat()
  return true
}

/** Sonuç kartının çarkını 3D oynatır; bitince çözülen Promise ya da (3D yoksa) null. */
export function ruletOynat(kutu) {
  const cark = kutu.querySelector('.rulet')
  const sayi = Number(kutu.querySelector('.rulet-sayi')?.textContent?.trim())
  if (!cark || !Number.isInteger(sayi) || sayi < 0 || sayi > 36 || !motorAl()) return null
  const r = ruletAl()
  if (!r.gorunum.bagla(alanKur(cark))) {
    cark.classList.remove('k3d')
    cark.querySelector('.k3d-alan')?.remove()
    return null
  }
  kutu.classList.add('k3d-oyun', 'oynuyor')
  const { durum } = kutu.dataset
  const kat = Number(kutu.dataset.carpan) || 0
  return r.oyna(sayi).then(() => r.kutla(durum, kat)).finally(() => {
    kutu.classList.remove('oynuyor')
    kutu.classList.add('bitti')
  })
}
