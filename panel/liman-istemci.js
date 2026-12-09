// Sisli Liman (Faz 107): masa sunucudadır, bu betik yalnızca onu canlı tutar. Durum 2 sn'de bir sorulur
// (sekme arkadaysa 8 sn), sürüm değiştiyse `#liman` yeni HTML ile değişir. Formlar sayfa yenilemeden gider.
// Yazılmakta olan mesaj ve sohbetin kaydırması korunur. Betik yoksa formlar normal gönderilir.
;(() => {
  const L = (tr, en) => (self.PANEL_EN ? en : tr)
  let fark = 0
  let sorguda = false
  let zamanlayici = null

  const bolum = () => document.getElementById('liman')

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
    const eskiFaz = eski.className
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
    if (eskiFaz !== yeni.className) {
      yeni.classList.add('faz-gecti')
      navigator.vibrate?.(60)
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
