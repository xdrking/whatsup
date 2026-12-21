import { h } from './sayfalar.js'
import { sayfa, satir, siberFormu } from './hesapSayfalari.js'
import { hesapLink } from './oyunSayfalari.js'
import { t, YEREL } from '../lib/dil.js'
import { SIBER_URUNLER, siberUrun } from '../lib/siber.js'
import { kalan, korumaAdi, tutarlar } from '../lib/siberMetin.js'
import { sulyYaz } from '../lib/kripto.js'

export function siberSayfasi(veri) {
  const { chat, token, siber: d, durum, market } = veri
  const m = market.durum
  const sec = (ad, items) => h`<label class="alan">${ad}<select required name="hedef">
    <option value="">—</option>${items.map((x) => h`<option value="${x.id}">${x.ad}</option>`)}</select></label>`
  const kullan = (x) => {
    const u = siberUrun(x.kod)
    const alan =
      u.tur === 'virus'
        ? sec(t('Hedef', 'Target'), d.hedefler)
        : u.kod === 'asi'
          ? sec(
              t('Virüs', 'Virus'),
              SIBER_URUNLER.filter((v) => v.tur === 'virus').map((v) => ({ id: v.kod, ad: v.ad })),
            )
          : ''
    return h`<li class="mal"><strong>${u.ad} ×${x.adet}</strong><small>${u.not}</small>
      <details><summary>${t('Kullan', 'Use')}</summary>
      ${siberFormu(chat, token, x.kod, t('Onayla', 'Confirm'), alan)}</details></li>`
  }
  const baslik = t('Siber Savaş', 'Cyber War')
  const envanter = m.envanter.filter((x) => x.adet > 0 && siberUrun(x.kod))
  return sayfa(
    baslik,
    '☣️ ' + baslik,
    'siber',
    veri,
    h`<div class="siber">
    <section class="kart hesap-kart">
      ${satir('💻', t('Kalan hack hakkı', 'Hacks left'), m.hackHakki)}
      ${satir('🟠', 'Suly', sulyYaz(m.birim))}
      ${satir('📈', t('Toplam kazanç', 'Total earnings'), tutarlar(d.toplam))}
      <a href="${hesapLink(chat, 'sulymarket')}">🕶️ SulyMarket ›</a>
      ${
        durum.banka?.kripto
          ? h`<p>🔒 🟠 ${sulyYaz(durum.banka.kripto)} Suly · ${kalan(durum.banka.bitis)}</p>
      ${
        durum.bildirim?.onay
          ? siberFormu(
              chat,
              token,
              '',
              t('Ödemeyi onayla', 'Confirm payment'),
              h`<input type="hidden" name="onay" value="${durum.bildirim.onay}">`,
              'siber-ode',
            )
          : siberFormu(chat, token, '', t('Fidyeyi incele', 'Review ransom'), '', 'siber-ode')
      }`
          : ''
      }
    </section>
    <section class="kart hesap-kart"><h2>${t('Savunmalar', 'Defenses')}</h2>
      ${m.duvar ? satir('🧱', t('Duvar', 'Firewall'), kalan(m.duvar)) : ''}
      ${d.koruma.map((x) => satir('', korumaAdi(x.kod), kalan(x.bitis)))}
      <h2>${t('Tespit edilen virüsler', 'Detected viruses')}</h2>
      ${d.gelen.map((x) => satir('', siberUrun(x.kod).ad, kalan(x.bitis)))}
      ${siberFormu(chat, token, '', t('🔎 Tara', '🔎 Scan'), '', 'siber-tara')}
    </section>
    <h2 class="km-baslik">${t('Envanter', 'Inventory')}</h2>
    ${envanter.length ? h`<ul class="mallar">${envanter.map(kullan)}</ul>` : h`<p>${t('Envanter boş.', 'Inventory empty.')}</p>`}
    <section class="kart hesap-kart"><h2>${t('Saldırılarım · son 24 saat ve aktif', 'My attacks · last 24 hours and active')}</h2>
    ${d.giden.map((x) => h`<p><strong>${siberUrun(x.kod).ad} · ${x.ad}</strong><br>${new Date(x.bas).toLocaleString(YEREL, { timeZone: 'Europe/Istanbul' })} · ${x.son ? t('Bitti', 'Ended') : kalan(x.bitis)}<br>${tutarlar(x)}</p>`)}
    </section></div>`,
  )
}
