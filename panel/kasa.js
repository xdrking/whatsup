// Kasa açılışı ve çark dönüşü (Faz 89). Sonuç sunucuda çoktan belli olur; burada yalnızca oynatılır.
// Kasa: sandık sallanıp açılır, ödül şeridi hızla kayar, yavaşlar, çoğu zaman hedefi biraz geçip geri süzülür ve
// kazanan kutu ortadaki altın çizgide durur; geçen her kutuda tık sesi. Sonra sonuç kartı ışınlarla döne döne açılır.
// Çark: tekerlek altı tur dönüp kazanan dilimi tepedeki oka getirir. Hareketler Web Animations API ile, yalnızca
// transform ve opacity; parçacıklar Şeker Fırtınası'nın kanvas motorundadır (window.SekerEfekt), sesler oyun.js'ten
// (window.KumarhaneSes). Satır içi stil yazılmaz. Betik yoksa sonuç düz görünür.
;(() => {
  // Dil sunucudan gelir (lib/dil.js:betikDili): betik dil.js'i okuyamaz.
  const L = (tr, en) => (self.PANEL_EN ? en : tr)
  const azHareket = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const RENK = { mavi: '#4b69ff', mor: '#8847ff', pembe: '#d32ce6', kirmizi: '#eb4b4b', altin: '#ffd700' }
  const SIRA = ['mavi', 'mor', 'pembe', 'kirmizi', 'altin']

  /** Kazanılan rengin sesi: nadirlik arttıkça uzun ve parlak. */
  function bitisSesi(ses, renk) {
    if (!ses) return
    const derece = SIRA.indexOf(renk)
    if (derece <= 0) return ses.sesler.para()
    ses.sesler.kazan(derece >= 3 ? 10 : derece === 2 ? 4 : 2)
    if (derece >= 3) {
      ses.sesler.patla(0.05)
      for (let i = 0; i < 5; i += 1) ses.ton(880 * 2 ** (i / 4), 0.3, { tip: 'triangle', guc: 0.09, gecikme: 0.7 + i * 0.12 })
    }
  }

  /** Sandık sahnesi: sandık iner, gittikçe sertleşerek sallanır, kapağı fırlar, içinden ışık patlar. */
  async function sandikAc(kutu, sahne, ses, hizli) {
    const sandik = sahne.querySelector('.sandik')
    const kapak = sahne.querySelector('.sandik-kapak')
    const isik = sahne.querySelector('.sahne-isik')
    const sure = (ms) => (hizli() ? 0 : ms)
    await sandik.animate([
      { transform: 'translateY(-70px) scale(.7)', opacity: 0 },
      { transform: 'translateY(6px) scale(1.05)', opacity: 1, offset: 0.7 },
      { transform: 'translateY(0) scale(1)', opacity: 1 },
    ], { duration: sure(420), easing: 'ease-out', fill: 'forwards' }).finished
    ses?.ton(95, 0.16, { tip: 'sine', guc: 0.22 })
    // Üç sallantı, her biri öncekinden sert: kilit zorlanıyor.
    for (let i = 0; i < 3; i += 1) {
      const a = 4 + i * 4
      ses?.ton(120 + i * 30, 0.09, { tip: 'triangle', guc: 0.12 })
      await sandik.animate([
        { transform: 'rotate(0)' }, { transform: `rotate(${-a}deg) translateX(-3px)` },
        { transform: `rotate(${a}deg) translateX(3px)` }, { transform: 'rotate(0)' },
      ], { duration: sure(200 - i * 30), easing: 'ease-in-out' }).finished
      await new Promise((r) => setTimeout(r, sure(120 - i * 30)))
    }
    ses?.hisirti(0.35, { guc: 0.3, filtre: 2400 })
    ses?.ton(300, 0.4, { tip: 'sine', guc: 0.08, kayma: 1400 })
    kapak.animate([
      { transform: 'translateY(0) rotate(0)', opacity: 1 },
      { transform: 'translateY(-46px) rotate(-32deg)', opacity: 0 },
    ], { duration: sure(380), easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' })
    isik.animate([
      { transform: 'scale(.2) rotate(0)', opacity: 0 },
      { transform: 'scale(1.1) rotate(40deg)', opacity: 1, offset: 0.5 },
      { transform: 'scale(1.6) rotate(80deg)', opacity: 0 },
    ], { duration: sure(700), easing: 'ease-out', fill: 'forwards' })
    await sandik.animate([
      { transform: 'scale(1)', opacity: 1 },
      { transform: 'scale(1.15)', opacity: 1, offset: 0.4 },
      { transform: 'scale(1.5)', opacity: 0 },
    ], { duration: sure(520), easing: 'ease-in', fill: 'forwards' }).finished
  }

  function kasaAc(kutu) {
    const pencere = kutu.querySelector('.serit-pencere')
    const serit = kutu.querySelector('.serit')
    const kutular = [...(serit?.children ?? [])]
    const kazanan = kutular[Number(kutu.dataset.kazanan)]
    const gec = kutu.querySelector('.kasa-gec')
    if (!pencere || !kazanan || azHareket || !serit.animate) return 0
    return kasaOynat({ kutu, pencere, serit, kutular, kazanan, gec })
  }

  async function kasaOynat({ kutu, pencere, serit, kutular, kazanan, gec }) {
    // Sunucu sayfayı yeni bakiyeyle çizer; ödül şeritte durmadan coin satırı artmasın.
    const coinYazi = document.querySelector('.kasa-coin[data-eski]')
    const yeniCoin = coinYazi?.textContent
    if (coinYazi) coinYazi.textContent = coinYazi.dataset.eski

    const ses = window.KumarhaneSes
    const renk = kutu.dataset.renk
    const derece = Math.max(0, SIRA.indexOf(renk))
    const sahne = kutu.querySelector('.kasa-sahne')
    const hizEl = kutu.querySelector('.serit-hiz')
    const isaret = kutu.querySelector('.serit-isaret')
    const sonuc = kutu.querySelector('.kasa-sonuc')
    const isin = kutu.querySelector('.sonuc-isin')

    // "Geç" bütün sahneyi atlar: süren hareket biter, sonrakiler süresiz oynar.
    let atla = false
    let kay = null
    const hizli = () => atla
    kutu.classList.add('oynuyor')
    gec.hidden = false
    gec.addEventListener('click', () => {
      atla = true
      kutu.getAnimations({ subtree: true }).forEach((a) => {
        if (a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity) a.finish()
      })
    }, { once: true })

    if (sahne && sahne.animate) {
      kutu.classList.add('giris')
      await sandikAc(kutu, sahne, ses, hizli)
      kutu.classList.remove('giris')
    }

    const efekt = window.SekerEfekt?.(pencere) ?? null
    const adim = kutular[1].offsetLeft - kutular[0].offsetLeft
    const merkez = pencere.clientWidth / 2
    const genislik = kazanan.offsetWidth
    // Kutunun ortasına değil biraz yanına durur: her açılış aynı görünmesin, gerilim kalsın.
    const sapma = (Math.random() - 0.5) * genislik * 0.7
    const hedef = -(kazanan.offsetLeft + genislik / 2 - merkez + sapma)
    // Şerit çoğu zaman hedefin biraz ötesine kayar, sonra geri süzülür: bazen komşu kutuya geçip geri döner.
    const asim = Math.random() < 0.3 ? genislik * 0.04 : genislik * (0.12 + Math.random() * 0.38)
    const sure = atla ? 0 : 7600

    pencere.animate([{ transform: 'scale(.9)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: atla ? 0 : 380, easing: 'ease-out' })
    ses?.ton(900, 0.5, { tip: 'sine', guc: 0.05, kayma: 200 })
    kay = serit.animate([
      { transform: 'translateX(0)', easing: 'cubic-bezier(.06,.55,.12,1)' },
      { transform: `translateX(${hedef - asim}px)`, offset: 0.88, easing: 'cubic-bezier(.45,0,.3,1)' },
      { transform: `translateX(${hedef}px)` },
    ], { duration: sure, fill: 'forwards' })
    if (atla) kay.finish()

    // Hız izi: şerit hızlıyken üstüne çizgiler biner; opaklığı duraklatılmış bir animasyonun zamanıyla sürülür
    // (satır içi stil yazılmaz).
    const iz = hizEl?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1000, fill: 'both' })
    iz?.pause()

    // Ortadaki çizgiden her kutu geçişinde bir tık: yavaşladıkça seyrekleşir, çizgi tıkla birlikte seker.
    let son = -1
    let bitti = false
    let oncekiX = null
    let oncekiZ = performance.now()
    const tikle = (z) => {
      if (bitti) return
      const tx = new DOMMatrixReadOnly(getComputedStyle(serit).transform).m41
      if (oncekiX !== null && z > oncekiZ && iz) {
        const hiz = Math.abs(tx - oncekiX) / (z - oncekiZ)
        iz.currentTime = Math.min(1000, Math.max(0, (hiz - 0.6) * 380))
      }
      oncekiX = tx
      oncekiZ = z
      const sira = Math.floor((merkez - tx - kutular[0].offsetLeft) / adim)
      if (sira !== son) {
        son = sira
        ses?.ton(1500 + Math.random() * 300, 0.025, { guc: 0.05 })
        isaret?.animate([{ transform: 'scaleY(1.12)', opacity: 1 }, { transform: 'scaleY(1)', opacity: 0.85 }], { duration: 120 })
      }
      requestAnimationFrame(tikle)
    }
    requestAnimationFrame(tikle)

    try {
      await kay.finished
    } catch (err) {
      // Sayfa açılış bitmeden değişirse animasyon iptal olur.
      bitti = true
      console.debug(L('Kasa açılışı yarıda kaldı', 'Case opening was interrupted'), err)
      return
    }
    bitti = true
    iz?.cancel()
    gec.hidden = true

    // Durdu: kazanan öne çıkar, ötekiler söner.
    kazanan.classList.add('kazandi')
    kutu.classList.add('durdu')
    ses?.ton(220, 0.2, { tip: 'triangle', guc: 0.14, kayma: 110 })
    isaret?.animate([{ transform: 'scaleY(1.3)', opacity: 1 }, { transform: 'scaleY(1)', opacity: 1 }], { duration: 400, easing: 'ease-out' })
    kazanan.animate([
      { transform: 'scale(1) translateY(0)' },
      { transform: `scale(${1.12 + derece * 0.03}) translateY(-6px)`, offset: 0.45 },
      { transform: 'scale(1.1) translateY(-4px)' },
    ], { duration: 600, easing: 'cubic-bezier(.2,1.4,.4,1)', fill: 'forwards' })

    const r = pencere.getBoundingClientRect()
    const k = kazanan.getBoundingClientRect()
    const x = k.left - r.left + k.width / 2
    const y = k.top - r.top + k.height / 2
    const renkKodu = RENK[renk] ?? '#ffffff'
    if (efekt) {
      efekt.patlat(x, y, renkKodu, derece * 2 + 3)
      efekt.halka(x, y, renkKodu, 90, 0.6)
      if (derece >= 2) setTimeout(() => efekt.halka(x, y, '#ffffff', 130, 0.7), 160)
      if (derece >= 3) {
        efekt.flas(renkKodu, 0.75)
        efekt.yagmur(derece === 4 ? 110 : 60, [renkKodu, '#ffffff', '#f5c542'])
        setTimeout(() => efekt.patlat(x, y, renkKodu, 9), 350)
      }
    }
    // Kırmızı ve altında kart sarsılır.
    if (derece >= 3) {
      const g = derece === 4 ? 9 : 5
      kutu.animate([
        { transform: 'translate(0,0)' }, { transform: `translate(${-g}px,${g / 2}px)` }, { transform: `translate(${g}px,${-g / 2}px)` },
        { transform: `translate(${-g / 2}px,${-g / 2}px)` }, { transform: `translate(${g / 2}px,${g / 2}px)` }, { transform: 'translate(0,0)' },
      ], { duration: 450, easing: 'ease-out' })
    }

    // Sonuç kartı döne döne açılır, arkasında nadirlik renginde ışınlar döner.
    await new Promise((res) => setTimeout(res, derece >= 3 ? 650 : 420))
    kutu.classList.remove('oynuyor')
    kutu.classList.add('bitti')
    bitisSesi(ses, renk)
    isin?.animate([
      { transform: 'scale(.2)', opacity: 0 },
      { transform: 'scale(1)', opacity: 1 },
    ], { duration: 700, easing: 'ease-out' })
    const acilis = sonuc?.animate([
      { transform: 'perspective(700px) rotateY(90deg) scale(.6)', opacity: 0 },
      { transform: 'perspective(700px) rotateY(-12deg) scale(1.08)', opacity: 1, offset: 0.65 },
      { transform: 'perspective(700px) rotateY(0) scale(1)', opacity: 1 },
    ], { duration: 650, easing: 'ease-out' })
    if (coinYazi) {
      coinYazi.textContent = yeniCoin
      coinYazi.animate?.([{ transform: 'scale(1.4)' }, { transform: 'scale(1)' }], { duration: 500, easing: 'ease-out' })
    }
    await acilis?.finished.catch(() => {})
  }

  function cevir(kutu) {
    const don = kutu.querySelector('.cark-don')
    const aci = Number(kutu.dataset.donus)
    if (!don || !Number.isFinite(aci) || azHareket || !don.animate) return 0
    const ses = window.KumarhaneSes
    const tur = 6
    const sure = 5200
    kutu.classList.add('oynuyor')
    // Teker (svg içindeki grup) sonuca dönük çizilir; dış kap ondan geri sarılıp sıfıra döner, yani görünen tekerlek
    // 0'dan başlayıp sonuçta durur.
    const anim = don.animate([{ transform: `rotate(${-(tur * 360 + aci)}deg)` }, { transform: 'rotate(0deg)' }], {
      duration: sure, easing: 'cubic-bezier(.12,.6,.12,1)',
    })
    let son = null
    let bitti = false
    const dilim = 360 / 9
    const tikle = () => {
      if (bitti) return
      const m = new DOMMatrixReadOnly(getComputedStyle(don).transform)
      const derece = (Math.atan2(m.b, m.a) * 180) / Math.PI
      const sira = Math.floor((derece + 360) / dilim)
      if (son !== null && sira !== son) ses?.sesler.tak()
      son = sira
      requestAnimationFrame(tikle)
    }
    requestAnimationFrame(tikle)
    return anim.finished.then(() => {
      bitti = true
      kutu.classList.remove('oynuyor')
      kutu.classList.add('bitti')
      const bos = kutu.querySelector('.cark-sonuc')?.textContent.includes(L('Boş', 'Nothing'))
      if (bos) ses?.sesler.kaybet()
      else bitisSesi(ses, 'pembe')
      const efekt = window.SekerEfekt?.(kutu.querySelector('.cark-sahne'))
      if (efekt && !bos) {
        const s = kutu.querySelector('.cark-sahne')
        efekt.patlat(s.clientWidth / 2, 30, '#f5c542', 6)
      }
    }, () => {})
  }

  window.KasaAcilis = { oynat: kasaAc, cevir }
})()
