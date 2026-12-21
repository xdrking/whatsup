// Kaçak mal sayfası: harita, günün malları ve sefer formu. Harita SVG'dir; kamyonu tarayıcı SMIL ile yürütür
// (satır içi stil ve betik gerekmez), yerini sunucu hesaplar.
import { malKoduyla, RUSVET_IADE, seferOrani, sehirKoduyla, SEHIRLER, VPN_RISK_PUANI } from '../lib/kacak.js'
import { sulyYaz } from '../lib/kripto.js'
import { h } from './sayfalar.js'
import { satir, sayfa } from './hesapSayfalari.js'
import { hesapLink } from './oyunSayfalari.js'
import { t, YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)
const dakika = (ms) => {
  const dk = Math.max(1, Math.ceil(ms / 60_000))
  return dk >= 60 ? t(`${Math.floor(dk / 60)} sa ${dk % 60} dk`, `${Math.floor(dk / 60)} h ${dk % 60} min`) : t(`${dk} dk`, `${dk} min`)
}

const DEPO = { x: 46, y: 126 }
const YER = { bursa: { x: 130, y: 186 }, ankara: { x: 236, y: 122 }, berlin: { x: 300, y: 44 } }
const nokta = (p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`

function harita(s, simdi) {
  const hedef = s?.durum === 'yolda' ? YER[s.sehir] : null
  let kamyon = ''
  if (hedef) {
    const oran = Math.min(1, Math.max(0, (simdi - s.baslangic) / (s.bitis - s.baslangic)))
    const yer = { x: DEPO.x + (hedef.x - DEPO.x) * oran, y: DEPO.y + (hedef.y - DEPO.y) * oran }
    const kalan = `${Math.max(1, Math.ceil((s.bitis - simdi) / 1000))}s`
    kamyon = h`<g transform="translate(${nokta(yer)})">
      <animateTransform attributeName="transform" type="translate" from="${nokta(yer)}" to="${nokta(hedef)}" dur="${kalan}" begin="0s" fill="freeze"/>
      <circle class="kacak-isik" r="17"/><text class="kacak-kamyon" transform="scale(-1 1)" text-anchor="middle" y="8" font-size="24">🚚</text></g>`
  }
  return h`<svg class="kacak-harita" viewBox="0 0 360 220" role="img" aria-label="${hedef ? t(`Kamyon ${sehirKoduyla(s.sehir).ad} yolunda`, `Truck on the way to ${sehirKoduyla(s.sehir).ad}`) : t('Yol haritası, kamyon depoda', 'Road map, truck at the depot')}">
  ${SEHIRLER.map((c) => h`<line class="kacak-yol${hedef === YER[c.kod] ? ' acik' : ''}" x1="${DEPO.x}" y1="${DEPO.y}" x2="${YER[c.kod].x}" y2="${YER[c.kod].y}" stroke="#39ff88" stroke-width="2" fill="none"/>`)}
  <text text-anchor="middle" x="${DEPO.x}" y="${DEPO.y + 8}" font-size="22">🏭</text>
  <text class="kacak-ad" text-anchor="middle" x="${DEPO.x}" y="${DEPO.y - 18}" font-size="13" fill="#cfe9d8">İstanbul</text>
  ${SEHIRLER.map((c) => h`<circle class="kacak-sehir" cx="${YER[c.kod].x}" cy="${YER[c.kod].y}" r="6" fill="#39ff88"/>
  <text class="kacak-ad" text-anchor="middle" x="${YER[c.kod].x}" y="${YER[c.kod].y + 24}" font-size="13" fill="#cfe9d8">${c.ad} · ${c.saat} ${t('sa', 'h')}</text>`)}
  ${kamyon}
</svg>`
}

function seferKarti(chat, s, simdi) {
  const yuk = `${sayi.format(s.adet)} × ${malKoduyla(s.mal)?.ad ?? s.mal} → ${sehirKoduyla(s.sehir)?.ad ?? s.sehir}`
  if (s.durum === 'yolda') {
    return h`${satir('🚚', yuk, t(`${dakika(s.bitis - simdi)} kaldı`, `${dakika(s.bitis - simdi)} left`))}
  ${satir('💰', t('Varırsa', 'If it arrives'), `${sulyYaz(s.kazanc)} Suly`)}
  <p class="not"><a href="${hesapLink(chat, 'kacak')}">${t('Yenile ›', 'Refresh ›')}</a> ${t('Süre dolunca bu sayfayı aç, sonuç o an belli olur.', 'Open this page when time is up, the result appears then.')}</p>`
  }
  const vardi = s.durum === 'vardi'
  const fark = s.odeme - s.bedel
  return h`<p class="kacak-sonuc ${vardi ? 'iyi' : 'kotu'}">${vardi ? t('✅ Kamyon vardı!', '✅ The truck made it!') : t('🚨 Kamyon çevirmeye takıldı!', '🚨 The truck was stopped!')}</p>
  ${satir('📦', t('Son sefer', 'Last run'), yuk)}
  ${satir(vardi ? '💰' : '💸', vardi ? t('Kâr', 'Profit') : t('Zarar', 'Loss'), `${sulyYaz(Math.abs(fark))} Suly`, vardi ? '' : 'eksi')}
  ${!vardi && s.odeme ? satir('💼', t('Rüşvetle kurtarılan', 'Saved by the bribe'), `${sulyYaz(s.odeme)} Suly`) : ''}`
}

export function kacakSayfasi(veri) {
  const { chat, kacak: d, durum } = veri
  const baslik = t('Kaçak mal', 'Smuggling')
  if (!d) return sayfa(baslik, `🚚 ${baslik}`, 'kacak', veri, h`<section class="kart"><p class="not">${t('Depo şu an kapalı.', 'The depot is closed right now.')}</p></section>`)
  const { simdi } = durum
  const yolda = d.sefer?.durum === 'yolda'

  return sayfa(baslik, `🚚 ${baslik}`, 'kacak', veri, h`
<div class="karanlik">
<section class="kart hesap-kart">
  ${harita(d.sefer, simdi)}
  ${d.sefer ? seferKarti(chat, d.sefer, simdi) : h`<p class="not">${t('Kamyon depoda, yükünü bekliyor.', 'The truck is at the depot, waiting for a load.')}</p>`}
</section>
<section class="kart hesap-kart">
  <h2>${t('Bugünün malları', "Today's goods")}</h2>
  <ul class="kacak-mallar">${d.mallar.map((m) => h`<li>
    <div class="kacak-mal"><strong>${m.ad}</strong><b>🟠 ${sayi.format(m.birimFiyat)}</b></div>
    <div class="kacak-oranlar">${SEHIRLER.map((c) => {
      const o = seferOrani(m, c)
      return h`<span><small>${c.ad}</small><b>${t(`+%${o.kar}`, `+${o.kar}%`)}</b><i>${t(`risk %${o.risk}`, `${o.risk}% risk`)}</i></span>`
    })}</div>
  </li>`)}</ul>
</section>
${yolda ? '' : h`<section class="kart hesap-kart">
  <h2>${t('Kamyonu yükle', 'Load the truck')}</h2>
  ${satir('🟠', 'Suly', sulyYaz(d.birim))}
  <form class="islem duz kacak-form" method="post" action="/oyun/islem">
    <input type="hidden" name="grup" value="${chat}"><input type="hidden" name="sayfa" value="kacak"><input type="hidden" name="islem" value="kacak-yolla">
    <label class="alan"><small>${t('Mal', 'Goods')}</small><select name="urun">${d.mallar.map((m) => h`<option value="${m.kod}">${m.ad} · ${sayi.format(m.birimFiyat)} Suly</option>`)}</select></label>
    <label class="alan"><small>${t('Şehir', 'City')}</small><select name="hedef">${SEHIRLER.map((c) => h`<option value="${c.kod}">${c.ad} · ${c.saat} ${t('saat', 'hours')}</option>`)}</select></label>
    <label class="alan"><small>${t('Adet (ya da hepsi)', 'Quantity (or all)')}</small><input name="tutar" value="1" autocomplete="off" required></label>
    ${d.vpn ? h`<label class="kacak-ek"><input type="checkbox" name="vpn" value="1"> 🛰️ ${t(`VPN kullan: risk ${VPN_RISK_PUANI} puan düşer (sende ${sayi.format(d.vpn)})`, `Use a VPN: risk drops ${VPN_RISK_PUANI} points (you have ${sayi.format(d.vpn)})`)}</label>` : ''}
    ${d.rusvet ? h`<label class="kacak-ek"><input type="checkbox" name="rusvet" value="1"> 💼 ${t(`Rüşvet koy: yakalanırsan %${RUSVET_IADE}'i kurtulur (sende ${sayi.format(d.rusvet)})`, `Pack a bribe: ${RUSVET_IADE}% is saved if caught (you have ${sayi.format(d.rusvet)})`)}</label>` : ''}
    <button>${t('🚚 YOLA ÇIKAR', '🚚 SEND IT')}</button>
  </form>
  <p class="not">${t(`Bir kamyona en çok ${sayi.format(d.azami)} Suly'lik mal sığar. Mallar gece yarısı değişir.`, `A truck holds at most ${sayi.format(d.azami)} Suly of goods. Goods change at midnight.`)} ${d.vpn && d.rusvet ? '' : h`${t('VPN ve rüşvet çantası', 'VPNs and bribe briefcases are sold at')} <a href="${hesapLink(chat, 'sulymarket')}">SulyMarket</a>${t("'te satılır.", '.')}`}</p>
</section>`}
</div>`)
}
