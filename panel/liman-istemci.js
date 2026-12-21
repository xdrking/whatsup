// Sisli Liman (Faz 107, Faz 134): masa sunucudadır, bu betik yalnızca onu canlı tutar. Masa değişince sunucu
// /oyun/liman/akis (SSE) üzerinden yeni sürüm numarasını yollar, betik kendi görünümünü /oyun/liman/durum'dan
// alır ve `#liman`'ı yerinde değiştirir. Akış kurulamazsa 2 sn'de bir sorulur. İskeledeki karaktere dokunmak
// gece eylemini ya da gündüz oyunu gönderir. Yazılmakta olan mesaj, açık bölümler ve sohbet kaydırması korunur.
;(() => {
  const L = (tr, en) => (self.PANEL_EN ? en : tr)
  let fark = 0
  let sorguda = false
  let tekrarSor = false
  let zamanlayici = null
  let akis = null
  let akisAcik = false

  const bolum = () => document.getElementById('liman')
  const hareketsiz = matchMedia('(prefers-reduced-motion: reduce)')
  // `faz-gecti` geçiş animasyonunun sınıfıdır, faz değildir: karışırsa her yenilemede geçiş oynuyordu.
  const fazi = (kok) => [...kok.classList].find((c) => c.startsWith('faz-') && c !== 'faz-gecti')

  /** Masadaki oyuncuların o anki hali: kim canlı, kaç oy almış, rolü açık mı, balonunda ne yazıyor. */
  function oyuncuHali(kok) {
    const hal = new Map()
    for (const li of kok.querySelectorAll('.oyuncu[data-jid]')) {
      hal.set(li.dataset.jid, { canli: li.dataset.canli === '1', oy: Number(li.dataset.oy) || 0, rolAcik: Boolean(li.querySelector('.rol:not(.gizli)')) })
    }
    for (const g of kok.querySelectorAll('.arena-genis .kisi[data-jid]')) {
      const h = hal.get(g.dataset.jid)
      if (h) h.balon = g.querySelector('.balon text')?.textContent ?? ''
    }
    return hal
  }

  function sesCal(tur) {
    const s = window.KumarhaneSes
    if (!s) return
    try {
      if (tur === 'gece') {
        s.ton(196, 1.1, { tip: 'sine', guc: 0.07, kayma: 98 })
        s.ton(147, 1.4, { tip: 'sine', guc: 0.05, gecikme: 0.25 })
      } else if (tur === 'gunduz') {
        ;[392, 494, 587, 784].forEach((f, i) => s.ton(f, 0.35, { tip: 'triangle', guc: 0.07, gecikme: i * 0.12 }))
      } else if (tur === 'yargi') {
        s.ton(110, 0.5, { tip: 'square', guc: 0.05 })
        s.ton(110, 0.5, { tip: 'square', guc: 0.05, gecikme: 0.6 })
      } else if (tur === 'olum') {
        s.hisirti(0.5, { guc: 0.25, filtre: 500 })
        s.ton(110, 0.8, { tip: 'sawtooth', guc: 0.05, gecikme: 0.1, kayma: 55 })
      } else if (tur === 'tik') {
        s.ton(660, 0.08, { tip: 'triangle', guc: 0.05 })
      } else if (tur === 'balon') {
        s.ton(880, 0.06, { tip: 'sine', guc: 0.025 })
      } else if (tur === 'zafer') {
        s.sesler.kazan(10)
      } else if (tur === 'yenilgi') {
        s.sesler.kaybet()
      }
    } catch (err) {
      console.error(L('Liman sesi çalınamadı', 'Could not play harbor sound'), err)
    }
  }

  function duyur(baslik, alt, tur) {
    if (hareketsiz.matches) return
    const kap = document.querySelector('.liman-kap') ?? document.body
    kap.querySelector('.liman-duyuru')?.remove()
    const kutu = document.createElement('div')
    kutu.className = `liman-duyuru d-${tur}`
    kutu.setAttribute('role', 'status')
    const b = document.createElement('strong')
    b.textContent = baslik
    kutu.append(b)
    if (alt) {
      const a = document.createElement('span')
      a.textContent = alt
      kutu.append(a)
    }
    kutu.addEventListener('animationend', () => kutu.remove())
    kap.append(kutu)
  }

  /**
   * Sonsuz döngüdeki animasyonlar (nefes alma, göz kırpma, halka) her yenilemede baştan başlamasın:
   * hepsinin başlangıcı belgenin zaman çizelgesinin sıfırına çekilir, sınıflardaki gecikmeler çeşitliliği verir.
   */
  function ritmiKoru(kok) {
    if (!kok.getAnimations) return
    for (const a of kok.getAnimations({ subtree: true })) {
      if (a.effect?.getTiming?.().iterations === Infinity && !a.effect.target?.closest?.('.yeni-olu')) a.startTime = 0
    }
  }

  /** Masa değişince olanı canlandırır: faz duyurusu, ölen oyuncu, açılan rol, artan oy, yeni balon. */
  function canlandir(eskiKok, yeni, eskiHal) {
    const sahne = document.querySelector('.liman-sahne')
    if (sahne && yeni.dataset.sahne) sahne.className = `liman-sahne ${yeni.dataset.sahne}`
    const eskiFaz = fazi(eskiKok)
    const yeniFaz = fazi(yeni)
    const yeniHal = oyuncuHali(yeni)
    const olenler = []
    let yeniBalon = false
    for (const [jid, h] of yeniHal) {
      const once = eskiHal.get(jid)
      const li = yeni.querySelector(`.oyuncu[data-jid="${CSS.escape(jid)}"]`)
      const kisiler = yeni.querySelectorAll(`.kisi[data-jid="${CSS.escape(jid)}"]`)
      // Aynı balon yeniden açılmasın; yalnızca yeni yazılan balon zıplar.
      if (h.balon && once?.balon === h.balon) kisiler.forEach((k) => k.querySelector('.balon')?.classList.add('sabit'))
      else if (h.balon) yeniBalon = true
      if (once?.canli && !h.canli) {
        olenler.push(li?.dataset.ad ?? '')
        li?.classList.add('yeni-olu')
        kisiler.forEach((k) => k.classList.add('yeni-olu'))
      }
      if (!hareketsiz.matches && once && !once.rolAcik && h.rolAcik) {
        li?.querySelector('.rol')?.animate([{ transform: 'rotateY(90deg)', opacity: 0 }, { transform: 'rotateY(0)', opacity: 1 }], { duration: 650, delay: 250 + olenler.length * 90, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' })
      }
      if (!hareketsiz.matches && once && h.oy > once.oy) {
        kisiler.forEach((k) => k.querySelector('.r-oy')?.classList.add('zipla'))
      }
    }
    if (eskiFaz === yeniFaz) {
      if (olenler.length) sesCal('olum')
      else if (yeniBalon) sesCal('balon')
      return
    }
    const gun = Number(yeni.dataset.gun) || 0
    const sanik = yeni.querySelector('.kisi.sanik')?.dataset.jid
    const sanikAd = sanik ? yeni.querySelector(`.oyuncu[data-jid="${CSS.escape(sanik)}"]`)?.dataset.ad ?? '' : ''
    if (yeniFaz === 'faz-gece') {
      const alt = eskiFaz === 'faz-lobi'
        ? L('🎭 Roller dağıtıldı. Liman uyuyor…', '🎭 Roles are dealt. The harbor sleeps…')
        : olenler.length ? L(`🪢 ${olenler.join(', ')} asıldı`, `🪢 ${olenler.join(', ')} was hanged`) : L('Sis çöküyor…', 'The fog rolls in…')
      duyur(L(`🌙 ${gun}. gece`, `🌙 Night ${gun}`), alt, olenler.length ? 'olum' : 'gece')
      sesCal(olenler.length ? 'olum' : 'gece')
      if (eskiFaz === 'faz-lobi' && !hareketsiz.matches) {
        yeni.querySelector('.rol-kart')?.animate([{ transform: 'perspective(600px) rotateY(90deg)', opacity: 0 }, { transform: 'perspective(600px) rotateY(0)', opacity: 1 }], { duration: 900, delay: 600, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' })
      }
    } else if (yeniFaz === 'faz-gunduz') {
      const alt = olenler.length ? L(`💀 Bu gece ${olenler.join(', ')} gitti`, `💀 ${olenler.join(', ')} died in the night`) : L('Bu gece kimse ölmedi', 'No one died tonight')
      duyur(L(`☀️ ${gun}. gün`, `☀️ Day ${gun}`), alt, olenler.length ? 'olum' : 'gunduz')
      sesCal(olenler.length ? 'olum' : 'gunduz')
    } else if (yeniFaz === 'faz-savunma') {
      duyur(L('⚖️ Mahkeme', '⚖️ Trial'), L(`${sanikAd} kürsüde`, `${sanikAd} takes the stand`), 'yargi')
      sesCal('yargi')
    } else if (yeniFaz === 'faz-yargi') {
      duyur(L('⚖️ Karar', '⚖️ Verdict'), L('Asılsın mı, bırakılsın mı?', 'Hang or spare?'), 'yargi')
    } else if (yeniFaz === 'faz-bitti') {
      const sonuc = yeni.querySelector('.liman-sonuc strong')?.textContent ?? ''
      const ben = yeni.querySelector('.oyuncu.ben .liman-odul')
      duyur(sonuc, olenler.length ? L(`Son giden: ${olenler.join(', ')}`, `Last to fall: ${olenler.join(', ')}`) : '', 'zafer')
      sesCal(ben ? 'zafer' : 'yenilgi')
      if (!hareketsiz.matches) {
        yeni.querySelectorAll('.oyuncu .rol').forEach((r, i) => r.animate([{ transform: 'rotateY(90deg)', opacity: 0 }, { transform: 'rotateY(0)', opacity: 1 }], { duration: 600, delay: 400 + i * 110, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }))
      }
    }
  }

  function sayacGuncelle() {
    for (const s of document.querySelectorAll('#liman .geri-sayim')) {
      const kalan = Math.max(0, Number(s.dataset.bitis) - (Date.now() + fark))
      const sn = Math.ceil(kalan / 1000)
      s.textContent = `⏱️ ${Math.floor(sn / 60)}:${String(sn % 60).padStart(2, '0')}`
      s.classList.toggle('az', sn <= 10)
    }
  }

  function sohbetAltta(kok) {
    const m = kok?.querySelector('.mesajlar')
    return !m || m.scrollHeight - m.scrollTop - m.clientHeight < 40
  }

  function hazirla(ilk = false, altaKaydir = true) {
    const kok = bolum()
    if (!kok) return
    fark = Number(kok.dataset.simdi || Date.now()) - Date.now()
    const m = kok.querySelector('.mesajlar')
    if (m && (ilk || altaKaydir)) m.scrollTop = m.scrollHeight
    sayacGuncelle()
  }

  /** Yeni masa HTML'ini koyar; yazılan mesaj, odak, açık bölümler ve okunan sohbet yeri kalır. */
  function degistir(html) {
    const eski = bolum()
    if (!eski) return
    const alan = eski.querySelector('input[name="metin"]')
    const yazi = alan?.value ?? ''
    const odakta = alan && document.activeElement === alan
    const fisilti = eski.querySelector('.fisilti input')?.checked
    const altta = sohbetAltta(eski)
    const eskiKaydirma = eski.querySelector('.mesajlar')?.scrollTop ?? 0
    const eskiHal = oyuncuHali(eski)
    const acik = new Map([...eski.querySelectorAll('details[class]')].map((d) => [d.className, d.open]))
    const sablon = document.createElement('template')
    sablon.innerHTML = html.trim()
    const yeni = sablon.content.firstElementChild
    if (!yeni) return
    // Kullanıcının açıp kapattığı bölümler yerinde kalır (sunucu varsayılanı yalnızca ilk açılış içindir).
    for (const d of yeni.querySelectorAll('details[class]')) if (acik.has(d.className)) d.open = acik.get(d.className)
    eski.replaceWith(yeni)
    const yeniAlan = yeni.querySelector('input[name="metin"]')
    if (yeniAlan && yazi) yeniAlan.value = yazi
    if (yeniAlan && odakta) yeniAlan.focus({ preventScroll: true })
    const yeniFisilti = yeni.querySelector('.fisilti input')
    if (yeniFisilti && fisilti) yeniFisilti.checked = true
    if (!altta) {
      const m = yeni.querySelector('.mesajlar')
      if (m) m.scrollTop = eskiKaydirma
    }
    hazirla(false, altta)
    if (fazi(eski) !== fazi(yeni)) {
      yeni.classList.add('faz-gecti')
      if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(60)
    }
    try {
      canlandir(eski, yeni, eskiHal)
    } catch (err) {
      console.error(L('Liman animasyonu oynatılamadı', 'Could not play the harbor animation'), err)
    }
    ritmiKoru(yeni)
  }

  async function sor() {
    const kok = bolum()
    if (!kok) return
    if (sorguda) {
      tekrarSor = true
      return
    }
    sorguda = true
    try {
      const adres = `/oyun/liman/durum?grup=${encodeURIComponent(kok.dataset.grup)}&v=${encodeURIComponent(kok.dataset.surum)}`
      const yanit = await fetch(adres, { credentials: 'same-origin', cache: 'no-store' })
      if (yanit.status === 200) {
        const veri = await yanit.json()
        if (veri.html) degistir(veri.html)
      } else if (yanit.status === 403) {
        location.href = '/oyun'
      }
    } catch (err) {
      console.error(L('Masa durumu alınamadı', 'Could not fetch table state'), err)
    } finally {
      sorguda = false
      if (tekrarSor) {
        tekrarSor = false
        sor()
      }
    }
  }

  /** Akış açıksa yedek sorgu seyrek, değilse 2 sn'de bir. */
  function dongu() {
    clearTimeout(zamanlayici)
    const ms = document.hidden ? 10000 : akisAcik ? 12000 : 2000
    zamanlayici = setTimeout(async () => {
      await sor()
      dongu()
    }, ms)
  }

  function akisKur() {
    const kok = bolum()
    if (!kok || !window.EventSource || akis) return
    akis = new EventSource(`/oyun/liman/akis?grup=${encodeURIComponent(kok.dataset.grup)}`)
    akis.addEventListener('open', () => {
      akisAcik = true
      dongu()
    })
    akis.addEventListener('message', (olay) => {
      if (String(olay.data) !== bolum()?.dataset.surum) sor()
    })
    akis.addEventListener('error', () => {
      // Tarayıcı kendisi yeniden bağlanır; bu arada sık sorguya dönülür.
      akisAcik = false
      dongu()
    })
  }

  async function gonder(veri, { metinMi = false } = {}) {
    try {
      const yanit = await fetch('/oyun/liman', { method: 'POST', body: veri, credentials: 'same-origin', headers: { 'X-Liman': '1' } })
      const sonuc = await yanit.json()
      if (sonuc.git) {
        location.href = sonuc.git
        return
      }
      if (sonuc.html) degistir(sonuc.html)
      if (metinMi) {
        bolum()?.querySelector('input[name="metin"]')?.focus({ preventScroll: true })
        const m = bolum()?.querySelector('.mesajlar')
        if (m) m.scrollTop = m.scrollHeight
      }
    } catch (err) {
      console.error(L('İşlem gönderilemedi', 'Could not send the action'), err)
      location.reload()
    }
  }

  document.addEventListener('submit', async (olay) => {
    const form = olay.target
    if (!(form instanceof HTMLFormElement) || !form.hasAttribute('data-liman')) return
    olay.preventDefault()
    if (form.dataset.gidiyor) return
    form.dataset.gidiyor = '1'
    const veri = new URLSearchParams(new FormData(form))
    const metinMi = veri.get('islem') === 'yaz'
    if (metinMi) {
      const alan = form.querySelector('input[name="metin"]')
      if (alan) alan.value = ''
    } else {
      sesCal('tik')
    }
    try {
      await gonder(veri, { metinMi })
    } finally {
      delete form.dataset.gidiyor
    }
  })

  /** İskeledeki karaktere dokunuş: gece eylemi ya da gündüz oyu. */
  let karakterGidiyor = false
  async function karakterSec(kisi) {
    const kok = bolum()
    if (!kok || karakterGidiyor) return
    karakterGidiyor = true
    sesCal('tik')
    navigator.vibrate?.(15)
    const veri = new URLSearchParams({ grup: kok.dataset.grup, islem: kisi.dataset.islem, hedef: kisi.dataset.hedef })
    try {
      await gonder(veri)
    } finally {
      karakterGidiyor = false
    }
  }
  document.addEventListener('click', (olay) => {
    const kisi = olay.target instanceof Element ? olay.target.closest('#liman .kisi[data-islem]') : null
    if (kisi) karakterSec(kisi)
  })
  document.addEventListener('keydown', (olay) => {
    if (olay.key !== 'Enter' && olay.key !== ' ') return
    const kisi = olay.target instanceof Element ? olay.target.closest('#liman .kisi[data-islem]') : null
    if (!kisi) return
    olay.preventDefault()
    karakterSec(kisi)
  })

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && bolum()) {
      sor()
      dongu()
    }
  })

  function basla() {
    if (!bolum()) return
    hazirla(true)
    ritmiKoru(bolum())
    setInterval(sayacGuncelle, 1000)
    akisKur()
    dongu()
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', basla)
  else basla()
})()
