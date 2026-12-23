import { h } from './sayfalar.js'
import { sayfa, satir, islemFormu } from './hesapSayfalari.js'
import { hesapLink } from './oyunSayfalari.js'
import { t, YEREL } from '../lib/dil.js'
import { SIBER_URUNLER, siberUrun } from '../lib/siber.js'
import { kalan, korumaAdi, tutarlar } from '../lib/siberMetin.js'
import { urunKoduyla } from '../lib/sulymarket.js'
import { sulyYaz } from '../lib/kripto.js'

export function siberSayfasi(veri) {
  const { chat, token, siber: d, durum, market } = veri
  const m = market.durum
  const sec = (ad, items) => h`<label class="alan"><small>${ad}</small><select required name="hedef">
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
    const soru = u.tur === 'savunma' ? t(`${u.ad} kullanılsın mı?`, `Use ${u.ad}?`) : ''
    return h`<li class="mal"><strong>${u.ad} ×${x.adet}</strong><small>${u.not}</small>
      ${islemFormu(chat, 'siber', 'siber-kullan', t('KULLAN', 'USE'), { token, urun: x.kod, ek: alan, soru })}
    </li>`
  }
  const emp = m.envanter.find((x) => x.kod === 'emp' && x.adet > 0)
  const empKarti = emp
    ? h`<li class="mal"><strong>${urunKoduyla('emp').ad} ×${emp.adet}</strong><small>${urunKoduyla('emp').not}</small>
      ${islemFormu(chat, 'siber', 'siber-emp', t('KULLAN', 'USE'), { token, urun: 'emp', ek: sec(t('Hedef', 'Target'), d.hedefler) })}
    </li>`
    : ''
  const onay = durum.bildirim?.onay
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
      <p class="hizli"><a href="${hesapLink(chat, 'sulymarket')}">🕶️ SulyMarket ›</a></p>
      ${durum.banka?.kripto ? h`${satir('🔒', t('Bankan kilitli', 'Bank locked'), h`🟠 ${sulyYaz(durum.banka.kripto)} Suly<small>${kalan(durum.banka.bitis)}</small>`, 'eksi')}
        <div class="islemler">${islemFormu(chat, 'siber', 'siber-ode',
          onay ? t('Ödemeyi onayla', 'Confirm payment') : t('Fidyeyi incele', 'Review ransom'), { token, onay })}</div>` : ''}
    </section>
    <section class="kart hesap-kart"><h2>${t('Savunmalar', 'Defenses')}</h2>
      ${m.duvar ? satir('🧱', t('Duvar', 'Firewall'), kalan(m.duvar)) : ''}
      ${d.koruma.map((x) => satir('🛡️', korumaAdi(x.kod), kalan(x.bitis)))}
      ${m.duvar || d.koruma.length ? '' : h`<p class="not">${t('Aktif savunman yok.', 'No active defenses.')}</p>`}
      <h2>${t('Tespit edilen virüsler', 'Detected viruses')}</h2>
      ${d.gelen.length ? d.gelen.map((x) => { const [ik, ...ad] = siberUrun(x.kod).ad.split(' '); return satir(ik, ad.join(' '), kalan(x.bitis)) }) : h`<p class="not">${t('Bilinen yok.', 'None known.')}</p>`}
      <div class="islemler">${islemFormu(chat, 'siber', 'siber-tara', t('🔎 Tara', '🔎 Scan'), { token })}</div>
    </section>
    <h2 class="km-baslik">${t('Envanter', 'Inventory')}</h2>
    ${envanter.length || emp ? h`<div class="karanlik"><ul class="mallar">${empKarti}${envanter.map(kullan)}</ul></div>` : h`<p class="not">${t('Envanter boş.', 'Inventory empty.')}</p>`}
    <section class="kart hesap-kart"><h2>${t('Saldırılarım · son 24 saat ve aktif', 'My attacks · last 24 hours and active')}</h2>
    ${d.giden.length ? '' : h`<p class="not">${t('Henüz yok.', 'None yet.')}</p>`}
    ${d.giden.map((x) => h`<p class="siber-kayit"><strong>${siberUrun(x.kod).ad} · ${x.ad}</strong><br>${new Date(x.bas).toLocaleString(YEREL, { timeZone: 'Europe/Istanbul' })} · ${x.son ? t('Bitti', 'Ended') : kalan(x.bitis)}<br>${tutarlar(x)}</p>`)}
    </section></div>`,
  )
}
