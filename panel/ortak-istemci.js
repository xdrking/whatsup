// Tombala ve Bom sayfası (Faz 139). Masa sunucudadır; betik /oyun/<oyun>/akis'ten (SSE) kişinin paketini alır, değişen
// parçaları yerine koyar, geri sayımı ve tutma saniyelerini sunucu saatine göre işletir. Sıradaki numara ve fitilin
// süresi pakette yoktur, tarayıcı onları ancak olunca öğrenir.
;(() => {
  'use strict'
  const L = (tr, en) => (self.PANEL_EN ? en : tr)
  const kok = document.getElementById('ortak')
  if (!kok) return

  const { oyun } = kok.dataset
  const grup = encodeURIComponent(kok.dataset.grup)
  const hataKutusu = document.getElementById('ortak-hata')
  const hareketsiz = matchMedia('(prefers-reduced-motion: reduce)')
  const ondalik = new Intl.NumberFormat(self.PANEL_EN ? 'en-US' : 'tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

  let p = JSON.parse(kok.dataset.paket)
  let fark = p.simdi - Date.now()
  let gonderiyor = false
  const yazilan = { miktar: '', adet: '' }
  const son = {}
  const simdi = () => Date.now() + fark

  const ses = (ad, ...v) => window.KumarhaneSes?.sesler[ad]?.(...v)
  const ton = (...v) => window.KumarhaneSes?.ton(...v)

  function parcaYaz(ad, html) {
    if (son[ad] === html) return false
    son[ad] = html
    const kutu = document.getElementById(`ortak-${ad}`)
    const odak = kutu.contains(document.activeElement) ? document.activeElement.name : ''
    kutu.innerHTML = html
    for (const c of kutu.querySelectorAll('.cipler')) c.hidden = false
    for (const [alanAdi, deger] of Object.entries(yazilan)) {
      const alan = kutu.querySelector(`[name="${alanAdi}"]`)
      if (alan && deger) alan.value = deger
      // Kart sayısı seçeneği kalmadıysa seçim boş kalır, ilkine dönülür.
      if (alan instanceof HTMLSelectElement && alan.selectedIndex < 0) alan.selectedIndex = 0
      if (alan && odak === alanAdi) alan.focus()
    }
    return true
  }

  function bakiyeYaz(html) {
    const gecici = document.createElement('template')
    gecici.innerHTML = html
    const yeni = gecici.content.querySelector('.bakiye')
    const eski = document.querySelector('.kasa .bakiye')
    const once = Number(eski?.querySelector('.bakiye-sayi')?.dataset.xp)
    const sonra = Number(yeni?.querySelector('.bakiye-sayi')?.dataset.xp)
    if (!yeni || !eski || once === sonra) return
    yeni.classList.add(sonra > once ? 'artti' : 'azaldi')
    setTimeout(() => yeni.classList.remove('artti', 'azaldi'), 900)
    eski.replaceWith(yeni)
  }

  const bombaYeri = () => {
    const b = kok.querySelector('.bm-bomba')
    return b ? [Number(b.dataset.x), Number(b.dataset.y)] : null
  }
  /** Bomba eski elden yenisine yay çizerek uçar; içteki grup oynatılır, dıştakinin yeri özniteliktedir. */
  function bombaUcur(eski) {
    const bomba = kok.querySelector('.bm-bomba')
    const yeni = bombaYeri()
    if (!eski || !yeni || hareketsiz.matches) return
    const dx = eski[0] - yeni[0]
    const dy = eski[1] - yeni[1]
    if (Math.abs(dx) + Math.abs(dy) < 2) return
    bomba.firstElementChild.animate([
      { transform: `translate(${dx}px, ${dy}px) rotate(0deg)` },
      { transform: `translate(${dx / 2}px, ${dy / 2 - 46}px) rotate(220deg) scale(1.35)` },
      { transform: 'translate(0px, 0px) rotate(360deg)' },
    ], { duration: 420, easing: 'cubic-bezier(.4, 0, .3, 1)' })
  }

  function isle(yeni) {
    // Akış ve form yanıtı yarışabilir: geç gelen eski paket masayı geri sarmasın.
    if (yeni.simdi < p.simdi) return
    const eski = p
    const yer = bombaYeri()
    p = yeni
    fark = yeni.simdi - Date.now()
    bakiyeYaz(yeni.bakiye)
    // Bom sahnesi geri sayım ve saniye taşır; yalnızca başka bir şey değişince yeniden çizilir.
    const iz = [yeni.tur, yeni.faz, yeni.sayac, yeni.kumanda, yeni.yan].join('|')
    if (son.iz !== iz) {
      son.iz = iz
      parcaYaz('sahne', yeni.sahne)
    }
    parcaYaz('kumanda', yeni.kumanda)
    parcaYaz('yan', yeni.yan)

    const ayni = eski.tur === p.tur
    if (p.faz === 'oyun' && eski.faz !== 'oyun') ses('para')
    if (oyun === 'tombala') {
      if (ayni && p.sayac > eski.sayac) {
        ses('tak')
        if (kok.querySelector('.tb-kart .yeni')) ton(880, 0.12, { tip: 'triangle', guc: 0.09, gecikme: 0.12 })
        if (p.oduller > eski.oduller && p.oduller < 3) ses('kazan', 2)
      }
      if (ayni && p.faz === 'bitti' && eski.faz === 'oyun') ses('kazan', p.kazandim ? 10 : 2)
      return
    }
    if (ayni && p.sayac > eski.sayac) {
      bombaUcur(yer)
      ton(300, 0.3, { tip: 'sine', guc: 0.09, kayma: 700 })
      if (p.tutan === p.ben) navigator.vibrate?.([60, 40, 60])
    }
    if (ayni && p.faz === 'bitti' && eski.faz === 'oyun') {
      ses('patla')
      if (p.kazandim) ses('kazan', 4, 0.6)
      navigator.vibrate?.(p.kazandim ? 60 : 250)
      if (!hareketsiz.matches) document.getElementById('ortak-sahne').animate([{ transform: 'none' }, { transform: 'translate(9px, -7px)' }, { transform: 'translate(-8px, 6px)' }, { transform: 'translate(5px, 4px)' }, { transform: 'none' }], { duration: 420 })
    }
  }

  let sonSaniye = -1
  let sonTik = 0
  setInterval(() => {
    if (p.faz === 'lobi') {
      const sn = Math.max(0, Math.ceil((p.baslangic - simdi()) / 1000))
      const sayac = kok.querySelector('.ortak-sayac')
      if (sayac && sayac.textContent !== String(sn)) sayac.textContent = String(sn)
      if (sn !== sonSaniye && sn > 0 && sn <= 5) ton(520, 0.09, { tip: 'square', guc: 0.05 })
      sonSaniye = sn
    } else if (oyun === 'bom' && p.faz === 'oyun') {
      const eldeki = Math.max(0, simdi() - p.alis)
      for (const [sira, ms] of p.sureler) {
        const yazi = kok.querySelector(`.bm-sure[data-kim="${sira}"]`)
        if (yazi) yazi.textContent = `${ondalik.format((ms + (sira === p.tutan ? eldeki : 0)) / 1000)} ${L('sn', 's')}`
      }
      // Tıkırtı yalnızca tutma süresiyle hızlanır, fitilden haber vermez.
      if (Date.now() - sonTik > Math.max(220, 700 - eldeki / 25)) {
        sonTik = Date.now()
        ton(p.tutan === p.ben ? 1200 : 760, 0.035, { tip: 'square', guc: p.tutan === p.ben ? 0.07 : 0.03 })
      }
    }
  }, 100)

  // --- Bağlantı ---

  async function sor() {
    const yanit = await fetch(`/oyun/${oyun}/durum?grup=${grup}`, { credentials: 'same-origin' })
    if (yanit.status === 403 || yanit.redirected) return location.reload()
    if (yanit.ok) isle(await yanit.json())
  }
  const sorHatasi = (err) => console.warn(L('Masa durumu alınamadı', 'Could not fetch the table state'), err)

  let akisAcik = false
  const akis = new EventSource(`/oyun/${oyun}/akis?grup=${grup}`)
  akis.onopen = () => { akisAcik = true }
  akis.onerror = () => { akisAcik = false }
  akis.onmessage = (olay) => isle(JSON.parse(olay.data))
  setInterval(() => {
    if (!akisAcik && !document.hidden) sor().catch(sorHatasi)
  }, 1000)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) sor().catch(sorHatasi)
  })

  const alanNotu = (olay) => {
    if (olay.target.name in yazilan) yazilan[olay.target.name] = olay.target.value
  }
  kok.addEventListener('input', alanNotu)
  kok.addEventListener('change', alanNotu)
  // Sahnedeki kişiye dokunmak, aşağıdaki düğmesine basmaktır.
  kok.addEventListener('click', (olay) => {
    const kisi = olay.target.closest('.bm-kisi[data-hedef]')
    if (kisi) kok.querySelector(`.bm-at button[value="${kisi.dataset.hedef}"]`)?.click()
  })
  kok.addEventListener('submit', async (olay) => {
    const form = olay.target
    if (!form.hasAttribute('data-canli')) return
    olay.preventDefault()
    if (gonderiyor) return
    gonderiyor = true
    const veri = new FormData(form)
    if (olay.submitter?.name) veri.set(olay.submitter.name, olay.submitter.value)
    const miktar = form.querySelector('input[name="miktar"]')
    if (miktar) yazilan.miktar = miktar.value
    try {
      const yanit = await fetch(form.action, { method: 'POST', body: new URLSearchParams(veri), credentials: 'same-origin', headers: { 'X-Canli': '1' } })
      if (!yanit.ok || yanit.redirected) return location.reload()
      const { hata, ...paket } = await yanit.json()
      hataKutusu.textContent = hata ? `⚠️ ${hata}` : ''
      hataKutusu.hidden = !hata
      yazilan.adet = ''
      isle(paket)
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
