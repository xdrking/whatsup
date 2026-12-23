// Roket sahnesi (Faz 138). Tur sunucudadır; betik /oyun/roket/akis'ten (SSE) kişinin paketini alır, çarpanı sunucu
// saatine göre kendi hesaplar (exp(hız × süre)) ve gökyüzünü tuvale çizer. Patlama noktasını tarayıcı ancak patlayınca
// öğrenir; çekişin çarpanını da sunucu belirler, ekrandaki sayı yalnızca gösterimdir.
;(() => {
  'use strict'
  const L = (tr, en) => (self.PANEL_EN ? en : tr)
  const kok = document.getElementById('roket')
  if (!kok) return

  const grup = encodeURIComponent(kok.dataset.grup)
  const sahne = kok.querySelector('.roket-sahne')
  const tuval = sahne.querySelector('canvas')
  const ctx = tuval.getContext('2d')
  const carpanYazi = sahne.querySelector('.roket-carpan')
  const altYazi = sahne.querySelector('.roket-alt')
  const hataKutusu = document.getElementById('roket-hata')
  const hareketsiz = matchMedia('(prefers-reduced-motion: reduce)')
  const zayif = (navigator.hardwareConcurrency || 4) <= 4
  const YEREL = self.PANEL_EN ? 'en-US' : 'tr-TR'
  const binlik = new Intl.NumberFormat(YEREL, { maximumFractionDigits: 0 })
  const carpanYaz = (x) => `${new Intl.NumberFormat(YEREL, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(x)}x`

  let p = JSON.parse(kok.dataset.paket)
  let fark = p.simdi - Date.now()
  let gonderiyor = false
  let sonTik = 0
  let patlamaAni = -1e9
  const yazilan = { miktar: '', hedef: '' }

  const simdi = () => Date.now() + fark
  const gecen = () => Math.max(0, simdi() - p.kalkis)
  const carpan = () => (p.faz === 'bitti' ? p.nokta : p.faz === 'ucus' ? Math.min(1000, Math.floor(Math.exp(p.hiz * gecen()) * 100) / 100) : 1)

  function ses(tur, x = 1) {
    const s = window.KumarhaneSes
    if (!s) return
    if (tur === 'tik') s.ton(260 + Math.min(900, Math.log(x) * 260), 0.06, { tip: 'triangle', guc: 0.05 })
    else if (tur === 'geri') s.ton(520, 0.09, { tip: 'square', guc: 0.05 })
    else if (tur === 'kalkis') s.hisirti(1.6, { guc: 0.3, filtre: 500 })
    else if (tur === 'patla') s.sesler.patla()
    else if (tur === 'cek') s.sesler.para()
  }

  // --- Paket ---

  function parcaYaz(id, html) {
    const kutu = document.getElementById(id)
    if (kutu.dataset.son === html) return
    const odak = kutu.contains(document.activeElement) ? document.activeElement.name : ''
    kutu.dataset.son = html
    kutu.innerHTML = html
    if (id !== 'roket-kumanda') return
    for (const c of kutu.querySelectorAll('.cipler')) c.hidden = false
    for (const [ad, deger] of Object.entries(yazilan)) {
      const alan = kutu.querySelector(`input[name="${ad}"]`)
      if (alan && deger) alan.value = deger
      if (alan && odak === ad) alan.focus()
    }
  }

  function bakiyeYaz(html) {
    const gecici = document.createElement('template')
    gecici.innerHTML = html
    const yeni = gecici.content.querySelector('.bakiye')
    const eski = document.querySelector('.kasa .bakiye')
    if (!yeni || !eski) return
    const once = Number(eski.querySelector('.bakiye-sayi')?.dataset.xp)
    const sonra = Number(yeni.querySelector('.bakiye-sayi')?.dataset.xp)
    if (once === sonra) return
    if (sonra > once) yeni.classList.add('artti')
    else yeni.classList.add('azaldi')
    setTimeout(() => yeni.classList.remove('artti', 'azaldi'), 900)
    eski.replaceWith(yeni)
  }

  function isle(yeni) {
    const eski = p
    // Akış ve form yanıtı yarışabilir: geç gelen eski paket turu geri sarmasın.
    if (yeni.simdi < eski.simdi) return
    p = yeni
    fark = yeni.simdi - Date.now()
    sahne.dataset.faz = p.faz
    bakiyeYaz(yeni.bakiye)
    parcaYaz('roket-gecmis', yeni.gecmis)
    parcaYaz('roket-kumanda', yeni.kumanda)
    parcaYaz('roket-yolcular', yeni.yolcular)
    if (eski.tur !== p.tur) {
      parasutler.length = 0
      parcaciklar.length = 0
    }
    if (p.faz === 'ucus' && eski.faz !== 'ucus') {
      sonTik = 1
      ses('kalkis')
    }
    const bilinen = eski.tur === p.tur ? eski.cekenler.length : 0
    if (p.cekenler.length > bilinen && (p.faz === 'ucus' || eski.faz === 'ucus')) {
      const onceki = new Set(eski.tur === p.tur ? eski.cekenler.map((c) => c.ad) : [])
      for (const c of p.cekenler) if (!onceki.has(c.ad)) parasutAc(c)
    }
    if (p.faz === 'bitti' && eski.faz === 'ucus' && eski.tur === p.tur) patlat()
  }

  // --- Çizim ---

  let en = 0
  let boy = 0
  function olcule() {
    const k = Math.min(devicePixelRatio || 1, zayif ? 1.5 : 2)
    en = sahne.clientWidth
    boy = sahne.clientHeight
    tuval.width = Math.round(en * k)
    tuval.height = Math.round(boy * k)
    ctx.setTransform(k, 0, 0, k, 0, 0)
  }
  new ResizeObserver(olcule).observe(sahne)
  olcule()

  const yildizlar = Array.from({ length: zayif ? 60 : 130 }, () => ({ x: Math.random(), y: Math.random(), d: 0.25 + Math.random() * 0.75 }))
  const parcaciklar = []
  const parasutler = []
  let roketYeri = { x: 0, y: 0, aci: 0 }
  let kayma = 0

  // Yükseldikçe gökyüzü: gündüz mavisi, alacakaranlık, uzay, derin uzay. Durak çarpanın logaritmasıdır.
  const GOK = [
    [0, [58, 120, 190], [150, 196, 226]], [0.7, [38, 48, 120], [214, 120, 120]],
    [1.6, [14, 12, 44], [62, 34, 110]], [3.2, [6, 5, 20], [26, 14, 58]], [6.9, [3, 2, 10], [52, 10, 60]],
  ]
  const karistir = (a, b, o) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * o)).join(' ')})`
  function gokRengi(log) {
    let i = 0
    while (i < GOK.length - 2 && log > GOK[i + 1][0]) i += 1
    const o = Math.min(1, (log - GOK[i][0]) / (GOK[i + 1][0] - GOK[i][0]))
    return [karistir(GOK[i][1], GOK[i + 1][1], o), karistir(GOK[i][2], GOK[i + 1][2], o)]
  }

  function kure(x, y, r, acik, koyu) {
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r)
    g.addColorStop(0, acik)
    g.addColorStop(1, koyu)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  /** Gök cismi: çarpanın logaritması `yer`e yaklaşınca yukarıdan girer, geçince aşağıdan çıkar. */
  function cisim(log, yer, x, ciz) {
    const o = (log - yer) / 0.75
    if (o > -1.3 && o < 1.3) ciz(en * x, boy * (0.38 + o * 0.6))
  }

  function roketCiz({ x, y, aci }, guc, boyut) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(aci)
    ctx.scale(boyut, boyut)
    if (guc > 0) {
      const u = (26 + Math.random() * 14) * guc
      const g = ctx.createLinearGradient(0, 18, 0, 18 + u)
      g.addColorStop(0, '#fff6d0')
      g.addColorStop(0.35, '#ffb52e')
      g.addColorStop(1, 'rgb(255 70 40 / 0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(-7, 17)
      ctx.quadraticCurveTo(-9, 18 + u * 0.4, 0, 18 + u)
      ctx.quadraticCurveTo(9, 18 + u * 0.4, 7, 17)
      ctx.fill()
    }
    ctx.fillStyle = '#c62f55'
    for (const yon of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(yon * 8, 4)
      ctx.quadraticCurveTo(yon * 19, 10, yon * 17, 23)
      ctx.lineTo(yon * 7, 16)
      ctx.fill()
    }
    const govde = ctx.createLinearGradient(-11, 0, 11, 0)
    govde.addColorStop(0, '#fdfdff')
    govde.addColorStop(0.55, '#d9dcec')
    govde.addColorStop(1, '#8d93b5')
    ctx.fillStyle = govde
    ctx.beginPath()
    ctx.moveTo(0, -30)
    ctx.bezierCurveTo(13, -16, 13, 6, 8, 18)
    ctx.lineTo(-8, 18)
    ctx.bezierCurveTo(-13, 6, -13, -16, 0, -30)
    ctx.fill()
    ctx.fillStyle = '#ff4d74'
    ctx.beginPath()
    ctx.moveTo(0, -30)
    ctx.quadraticCurveTo(7, -23, 9.2, -14)
    ctx.quadraticCurveTo(0, -10, -9.2, -14)
    ctx.quadraticCurveTo(-7, -23, 0, -30)
    ctx.fill()
    ctx.fillStyle = '#f5c542'
    ctx.beginPath()
    ctx.arc(0, -4, 5.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#23407a'
    ctx.beginPath()
    ctx.arc(0, -4, 4, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgb(255 255 255 / .75)'
    ctx.beginPath()
    ctx.arc(-1.4, -5.6, 1.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#5b607e'
    ctx.fillRect(-6, 16.5, 12, 3)
    ctx.restore()
  }

  function parasutAc({ ad, kat, ben }) {
    if (parasutler.length > 24) parasutler.shift()
    parasutler.push({ x: roketYeri.x, y: roketYeri.y, vx: -14 - Math.random() * 26, salla: Math.random() * 6, yas: 0, yazi: `${ad.slice(0, 14)} ${carpanYaz(kat)}`, ben })
    ses('cek')
  }

  function parasutCiz(q) {
    ctx.save()
    ctx.translate(q.x, q.y)
    ctx.rotate(Math.sin(q.yas * 2 + q.salla) * 0.16)
    ctx.globalAlpha = Math.max(0, Math.min(1, 5 - q.yas))
    ctx.fillStyle = q.ben ? '#f5c542' : '#4dff9a'
    ctx.beginPath()
    ctx.arc(0, 0, 13, Math.PI, 0)
    for (let i = 0; i < 3; i += 1) ctx.quadraticCurveTo(13 - i * 8.67 - 4.33, -4, 13 - (i + 1) * 8.67, 0)
    ctx.fill()
    ctx.strokeStyle = 'rgb(255 255 255 / .7)'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (const a of [-12, 0, 12]) {
      ctx.moveTo(a, 0)
      ctx.lineTo(0, 16)
    }
    ctx.stroke()
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(0, 18, 3.4, 0, Math.PI * 2)
    ctx.fill()
    ctx.font = '700 11px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(q.yazi, 0, 36)
    ctx.restore()
  }

  function patlat() {
    patlamaAni = performance.now()
    ses('patla')
    if (hareketsiz.matches) return
    const renkler = ['#fff6d0', '#ffb52e', '#ff6a3d', '#ff4d74', '#9aa0c0']
    for (let i = 0; i < (zayif ? 45 : 110); i += 1) {
      const a = Math.random() * Math.PI * 2
      const v = 40 + Math.random() * 260
      parcaciklar.push({ x: roketYeri.x, y: roketYeri.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.5 + Math.random() * 4, omur: 0.6 + Math.random() * 1.1, yas: 0, renk: renkler[i % renkler.length] })
    }
  }

  const dt0 = 1 / 60
  function ciz(ani, dt) {
    const x = carpan()
    const log = Math.log(x)
    const ucuyor = p.faz === 'ucus'
    const [ust, alt] = gokRengi(p.faz === 'bos' ? 0.9 : log)
    const zemin = ctx.createLinearGradient(0, 0, 0, boy)
    zemin.addColorStop(0, ust)
    zemin.addColorStop(1, alt)
    ctx.fillStyle = zemin
    ctx.fillRect(0, 0, en, boy)

    // Yıldızlar yükseldikçe belirir ve hızlanıp çizgiye döner.
    const hiz = ucuyor ? 0.05 + Math.min(1.3, log * 0.3) : 0.004
    kayma += hiz * dt
    const parlak = p.faz === 'bos' || p.faz === 'lobi' ? 0.25 : Math.min(1, 0.1 + log * 0.7)
    ctx.strokeStyle = '#fff'
    for (const s of yildizlar) {
      const y = ((s.y + kayma * s.d) % 1) * boy
      ctx.globalAlpha = parlak * s.d
      ctx.lineWidth = s.d * 1.8
      ctx.beginPath()
      ctx.moveTo(s.x * en, y)
      ctx.lineTo(s.x * en - hiz * 6 * s.d, y - 1.2 - hiz * 26 * s.d)
      ctx.stroke()
    }
    ctx.globalAlpha = 1

    cisim(log, 1.7, 0.2, (cx, cy) => {
      kure(cx, cy, 30, '#fdfbef', '#a8a698')
      ctx.fillStyle = 'rgb(120 118 108 / .4)'
      for (const [a, b, r] of [[-9, -6, 6], [8, 5, 8], [-4, 13, 4]]) {
        ctx.beginPath()
        ctx.arc(cx + a, cy + b, r, 0, Math.PI * 2)
        ctx.fill()
      }
    })
    cisim(log, 3.2, 0.82, (cx, cy) => {
      kure(cx, cy, 24, '#ffd9a0', '#b0622c')
      ctx.strokeStyle = 'rgb(255 226 170 / .75)'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.ellipse(cx, cy, 42, 10, -0.35, 0, Math.PI * 2)
      ctx.stroke()
    })
    cisim(log, 4.8, 0.24, (cx, cy) => kure(cx, cy, 36, '#9be7ff', '#24408f'))

    // Rampa: kalkınca aşağıda kalır.
    const yukseklik = p.faz === 'ucus' || p.faz === 'bitti' ? gecen() / 1000 : 0
    const yer = boy - 26 + yukseklik * yukseklik * 42
    if (yer < boy + 40) {
      ctx.fillStyle = '#16301f'
      ctx.beginPath()
      ctx.ellipse(en / 2, yer + 64, en * 0.85, 76, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#59607a'
      ctx.fillRect(en * 0.5 - 34, yer - 10, 68, 8)
      ctx.fillRect(en * 0.5 + 24, yer - 76, 6, 68)
      ctx.fillRect(en * 0.5 + 12, yer - 58, 14, 3)
    }

    const boyut = Math.max(1, Math.min(1.5, en / 420))
    // Roket ilk saniyelerde ekranın yukarısına varır, sonra dünya altından kayar.
    const cikis = Math.min(1, yukseklik / 4)
    const yumusak = 1 - (1 - cikis) ** 3
    const titreme = ucuyor ? Math.min(2.4, 0.4 + log * 0.35) : p.faz === 'lobi' && p.kalkis - simdi() < 3000 ? 0.9 : 0
    if (p.faz !== 'bitti') {
      roketYeri = {
        x: en / 2 + yumusak * en * 0.17 + Math.sin(ani / 900) * 5 * yumusak + (Math.random() - 0.5) * titreme,
        y: boy - 40 - 20 * boyut - yumusak * boy * 0.3 + (Math.random() - 0.5) * titreme,
        aci: yumusak * 0.24 + Math.sin(ani / 900) * 0.03 * yumusak,
      }
    }

    const isiniyor = p.faz === 'lobi' && p.kalkis - simdi() < 3000
    if (ucuyor || isiniyor) {
      const { x: rx, y: ry, aci } = roketYeri
      const adet = zayif ? 1 : 2
      for (let i = 0; i < adet; i += 1) {
        parcaciklar.push({
          x: rx - Math.sin(aci) * 24 * boyut + (Math.random() - 0.5) * 8, y: ry + Math.cos(aci) * 24 * boyut,
          vx: (Math.random() - 0.5) * (yukseklik < 2 ? 130 : 26) - Math.sin(aci) * 120, vy: yukseklik < 1.5 ? 20 + Math.random() * 30 : 150 + Math.random() * 120,
          r: 3 + Math.random() * 6, omur: 0.5 + Math.random() * 0.7, yas: 0, renk: i ? '#ffb27a' : '#d9d6e6', duman: true,
        })
      }
    }

    for (let i = parcaciklar.length - 1; i >= 0; i -= 1) {
      const q = parcaciklar[i]
      q.yas += dt
      if (q.yas >= q.omur) {
        parcaciklar.splice(i, 1)
        continue
      }
      q.x += q.vx * dt
      q.y += q.vy * dt
      if (!q.duman) q.vy += 90 * dt
      const o = 1 - q.yas / q.omur
      ctx.globalAlpha = o * (q.duman ? 0.35 : 1)
      ctx.fillStyle = q.renk
      ctx.beginPath()
      ctx.arc(q.x, q.y, q.duman ? q.r * (2 - o) : q.r * o, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    if (p.faz !== 'bitti') roketCiz(roketYeri, ucuyor ? 1 + Math.min(0.9, log * 0.2) : isiniyor ? 0.45 : 0, boyut)

    for (let i = parasutler.length - 1; i >= 0; i -= 1) {
      const q = parasutler[i]
      q.yas += dt
      q.x += q.vx * dt
      q.y += (24 + hiz * 18) * dt
      if (q.yas > 5 || q.y > boy + 40) parasutler.splice(i, 1)
      else parasutCiz(q)
    }

    const patlayali = (ani - patlamaAni) / 1000
    if (patlayali < 0.9) {
      ctx.globalAlpha = Math.max(0, 0.75 - patlayali * 2.4)
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, en, boy)
      ctx.globalAlpha = Math.max(0, 1 - patlayali / 0.9)
      ctx.strokeStyle = '#ffb52e'
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.arc(roketYeri.x, roketYeri.y, 12 + patlayali * 220, 0, Math.PI * 2)
      ctx.stroke()
      ctx.globalAlpha = 1
    }
  }

  // --- Yazılar ---

  const yaz = (dugum, metin) => {
    if (dugum.textContent !== metin) dugum.textContent = metin
  }
  let sonSaniye = 0

  function gostergeYaz() {
    if (p.faz === 'lobi') {
      const sn = Math.max(0, Math.ceil((p.kalkis - simdi()) / 1000))
      yaz(carpanYazi, String(sn))
      yaz(altYazi, L('saniye sonra kalkıyor', 'seconds to launch'))
      if (sn !== sonSaniye && sn <= 5 && sn > 0) ses('geri')
      sonSaniye = sn
    } else if (p.faz === 'ucus') {
      const x = carpan()
      yaz(carpanYazi, carpanYaz(x))
      yaz(altYazi, '')
      const tutar = kok.querySelector('.roket-tutar')
      if (tutar) yaz(tutar, `${binlik.format(Math.floor(p.miktar * x))} XP`)
      if (Math.floor(x * 2) > Math.floor(sonTik * 2) && x < 20) ses('tik', x)
      sonTik = x
    } else if (p.faz === 'bitti') {
      yaz(carpanYazi, carpanYaz(p.nokta))
      yaz(altYazi, L('patladı', 'exploded'))
    } else {
      yaz(carpanYazi, L('HAZIR', 'READY'))
      yaz(altYazi, L('ilk binen turu açar', 'first passenger opens the round'))
    }
  }

  let onceki = 0
  let durgunCizildi = ''
  function kare(ani) {
    requestAnimationFrame(kare)
    gostergeYaz()
    if (hareketsiz.matches) {
      // Hareketi azalt: sahne faz başına bir kez çizilir, sayı yine canlıdır.
      const anahtar = `${p.tur}|${p.faz}|${en}`
      if (durgunCizildi === anahtar) return
      durgunCizildi = anahtar
      parasutler.length = 0
      ciz(0, 0)
      return
    }
    const dt = Math.min(0.05, onceki ? (ani - onceki) / 1000 : dt0)
    // Yerdeyken 20 kare yeter, telefon ısınmasın.
    if ((p.faz === 'bos' || (p.faz === 'bitti' && ani - patlamaAni > 4000)) && ani - onceki < 50) return
    onceki = ani
    ciz(ani, dt)
  }
  requestAnimationFrame(kare)

  // --- Bağlantı ---

  async function sor() {
    const yanit = await fetch(`/oyun/roket/durum?grup=${grup}`, { credentials: 'same-origin' })
    if (yanit.status === 403 || yanit.redirected) return location.reload()
    if (yanit.ok) isle(await yanit.json())
  }
  const sorHatasi = (err) => console.warn(L('Roket durumu alınamadı', 'Could not fetch the rocket state'), err)

  let akisAcik = false
  const akis = new EventSource(`/oyun/roket/akis?grup=${grup}`)
  akis.onopen = () => { akisAcik = true }
  akis.onerror = () => { akisAcik = false }
  akis.onmessage = (olay) => isle(JSON.parse(olay.data))
  // Akış kopuksa (eski vekil sunucu, uyku) saniyede bir sorulur.
  setInterval(() => {
    if (!akisAcik && !document.hidden) sor().catch(sorHatasi)
  }, 1000)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) sor().catch(sorHatasi)
  })

  kok.addEventListener('input', (olay) => {
    if (olay.target.name in yazilan) yazilan[olay.target.name] = olay.target.value
  })
  kok.addEventListener('submit', async (olay) => {
    const form = olay.target
    if (!form.hasAttribute('data-roket')) return
    olay.preventDefault()
    if (gonderiyor) return
    gonderiyor = true
    const miktar = form.querySelector('input[name="miktar"]')
    if (miktar) yazilan.miktar = miktar.value
    try {
      const yanit = await fetch(form.action, { method: 'POST', body: new URLSearchParams(new FormData(form)), credentials: 'same-origin', headers: { 'X-Canli': '1' } })
      if (!yanit.ok || yanit.redirected) return location.reload()
      const veri = await yanit.json()
      hataKutusu.textContent = veri.hata ? `⚠️ ${veri.hata}` : ''
      hataKutusu.hidden = !veri.hata
      isle(veri)
    } catch (err) {
      console.error(L('İşlem gönderilemedi', 'Could not send the action'), err)
      hataKutusu.textContent = L('⚠️ Bağlantı koptu, yeniden dene.', '⚠️ Connection lost, try again.')
      hataKutusu.hidden = false
    } finally {
      gonderiyor = false
    }
  })
  for (const c of kok.querySelectorAll('.cipler')) c.hidden = false
})()
