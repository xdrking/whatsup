// Sisli Liman (Faz 107): masa sunucudadır, bu betik yalnızca onu canlı tutar. Durum 2 sn'de bir sorulur
// (sekme arkadaysa 8 sn), sürüm değiştiyse `#liman` yeni HTML ile değişir. Formlar sayfa yenilemeden gider.
// Yazılmakta olan mesaj ve sohbetin kaydırması korunur. Betik yoksa formlar normal gönderilir.
;(() => {
  const L = (tr, en) => (self.PANEL_EN ? en : tr)
  let fark = 0
  let sorguda = false
  let zamanlayici = null

  const bolum = () => document.getElementById('liman')
  const hareketsiz = matchMedia('(prefers-reduced-motion: reduce)')
  // `faz-gecti` geçiş animasyonunun sınıfıdır, faz değildir: karışırsa her yenilemede geçiş oynuyordu.
  const fazi = (kok) => [...kok.classList].find((c) => c.startsWith('faz-') && c !== 'faz-gecti')

  /** Masadaki oyuncuların o anki hali: kim canlı, kaç oy almış, rolü açık mı. */
  function oyuncuHali(kok) {
    const hal = new Map()
    for (const li of kok.querySelectorAll('.oyuncu[data-jid]')) {
      hal.set(li.dataset.jid, { canli: li.dataset.canli === '1', oy: Number(li.dataset.oy) || 0, rolAcik: Boolean(li.querySelector('.rol:not(.gizli)')) })
    }
    return hal
  }

  function sesCal(tur) {
    const s = window.KumarhaneSes
    if (!s) return
    if (tur === 'gece') {
      s.ton(196, 1.1, { tip: 'sine', guc: 0.07, kayma: 98 })
      s.ton(147, 1.4, { tip: 'sine', guc: 0.05, gecikme: 0.25 })
    } else if (tur === 'gunduz') {
      ;[392, 494, 587, 784].forEach((f, i) => s.ton(f, 0.35, { tip: 'triangle', guc: 0.07, gecikme: i * 0.12 }))
    } else if (tur === 'olum') {
      s.hisirti(0.5, { guc: 0.25, filtre: 500 })
      s.ton(110, 0.8, { tip: 'sawtooth', guc: 0.05, gecikme: 0.1, kayma: 55 })
    } else if (tur === 'zafer') {
      s.sesler.kazan(10)
    } else if (tur === 'yenilgi') {
      s.sesler.kaybet()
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

  /** Masa değişince olanı canlandırır: faz duyurusu, ölen oyuncu, açılan rol, artan oy. */
  function canlandir(eskiKok, yeni, eskiHal) {
    const sahne = document.querySelector('.liman-sahne')
    if (sahne && yeni.dataset.sahne) sahne.className = `liman-sahne ${yeni.dataset.sahne}`
    const eskiFaz = fazi(eskiKok)
    const yeniFaz = fazi(yeni)
    const yeniHal = oyuncuHali(yeni)
    const olenler = []
    for (const [jid, h] of yeniHal) {
      const once = eskiHal.get(jid)
      const li = yeni.querySelector(`.oyuncu[data-jid="${CSS.escape(jid)}"]`)
      if (!li) continue
      if (once?.canli && !h.canli) {
        olenler.push(li.dataset.ad)
        li.classList.add('yeni-olu')
        if (!hareketsiz.matches) {
          li.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 480, easing: 'ease-out' })
        }
      }
      if (!hareketsiz.matches && once && !once.rolAcik && h.rolAcik) {
        li.querySelector('.rol')?.animate([{ transform: 'rotateY(90deg)', opacity: 0 }, { transform: 'rotateY(0)', opacity: 1 }], { duration: 650, delay: 250 + olenler.length * 90, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' })
      }
      if (!hareketsiz.matches && once && h.oy > once.oy) {
        li.querySelector('.oy-sayi')?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.45)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' })
      }
    }
    if (eskiFaz === yeniFaz) {
      if (olenler.length) sesCal('olum')
      return
    }
    const gun = Number(yeni.dataset.gun) || 0
    if (yeniFaz === 'faz-gece') {
      const alt = eskiFaz === 'faz-lobi'
        ? L('🎭 Roller dağıtıldı. Liman uyuyor…', '🎭 Roles are dealt. The harbor sleeps…')
        : olenler.length ? L(`⚖️ ${olenler.join(', ')} asıldı`, `⚖️ ${olenler.join(', ')} was hanged`) : L('Kimse asılmadı. Sis çöküyor…', 'No one was hanged. The fog rolls in…')
      duyur(L(`🌙 ${gun}. gece`, `🌙 Night ${gun}`), alt, olenler.length ? 'olum' : 'gece')
      sesCal(olenler.length ? 'olum' : 'gece')
      if (eskiFaz === 'faz-lobi' && !hareketsiz.matches) {
        yeni.querySelector('.rol-kart')?.animate([{ transform: 'perspective(600px) rotateY(90deg)', opacity: 0 }, { transform: 'perspective(600px) rotateY(0)', opacity: 1 }], { duration: 900, delay: 600, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' })
      }
    } else if (yeniFaz === 'faz-gunduz') {
      const alt = olenler.length ? L(`💀 Bu gece ${olenler.join(', ')} kayboldu`, `💀 ${olenler.join(', ')} vanished in the night`) : L('Bu gece kimse kaybolmadı', 'No one vanished tonight')
      duyur(L('☀️ Gün doğdu', '☀️ Dawn breaks'), alt, olenler.length ? 'olum' : 'gunduz')
      sesCal(olenler.length ? 'olum' : 'gunduz')
    } else if (yeniFaz === 'faz-bitti') {
      const sonuc = yeni.querySelector('.liman-sonuc strong')?.textContent ?? ''
      const ben = yeni.querySelector('.oyuncu.ben .liman-odul')
      duyur(sonuc, olenler.length ? L(`Son kurban: ${olenler.join(', ')}`, `Last victim: ${olenler.join(', ')}`) : '', 'zafer')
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

  /** Yeni masa HTML'ini koyar; yazılan mesaj, odak ve okunan sohbet yeri kalır. */
  function degistir(html) {
    const eski = bolum()
    if (!eski) return
    const alan = eski.querySelector('input[name="metin"]')
    const yazi = alan?.value ?? ''
    const odakta = alan && document.activeElement === alan
    const altta = sohbetAltta(eski)
    const eskiKaydirma = eski.querySelector('.mesajlar')?.scrollTop ?? 0
    const eskiFaz = fazi(eski)
    const eskiHal = oyuncuHali(eski)
    const sablon = document.createElement('template')
    sablon.innerHTML = html.trim()
    const yeni = sablon.content.firstElementChild
    if (!yeni) return
    const acik = eski.querySelector('.liman-kural')?.open
    eski.replaceWith(yeni)
    if (acik) yeni.querySelector('.liman-kural')?.setAttribute('open', '')
    const yeniAlan = yeni.querySelector('input[name="metin"]')
    if (yeniAlan && yazi) yeniAlan.value = yazi
    if (yeniAlan && odakta) yeniAlan.focus()
    if (!altta) {
      const m = yeni.querySelector('.mesajlar')
      if (m) m.scrollTop = eskiKaydirma
    }
    hazirla(false, altta)
    if (eskiFaz !== fazi(yeni)) {
      yeni.classList.add('faz-gecti')
      navigator.vibrate?.(60)
    }
    try {
      canlandir(eski, yeni, eskiHal)
    } catch (err) {
      console.error(L('Liman animasyonu oynatılamadı', 'Could not play the harbor animation'), err)
    }
  }

  async function sor() {
    const kok = bolum()
    if (!kok || sorguda) return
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
    }
  }

  function dongu() {
    clearTimeout(zamanlayici)
    zamanlayici = setTimeout(async () => {
      await sor()
      dongu()
    }, document.hidden ? 8000 : 2000)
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
    }
    try {
      const yanit = await fetch(form.action, { method: 'POST', body: veri, credentials: 'same-origin', headers: { 'X-Liman': '1' } })
      const sonuc = await yanit.json()
      if (sonuc.git) {
        location.href = sonuc.git
        return
      }
      if (sonuc.html) degistir(sonuc.html)
      if (metinMi) {
        bolum()?.querySelector('input[name="metin"]')?.focus()
        const m = bolum()?.querySelector('.mesajlar')
        if (m) m.scrollTop = m.scrollHeight
      }
    } catch (err) {
      console.error(L('İşlem gönderilemedi', 'Could not send the action'), err)
      location.reload()
    } finally {
      delete form.dataset.gidiyor
    }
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
    setInterval(sayacGuncelle, 1000)
    dongu()
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', basla)
  else basla()
})()
