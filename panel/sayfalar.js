// Panelin HTML'i. `h` değerleri kaçırır: WhatsApp adını üyeler kendisi yazdığı için
// bir ad asla ham HTML olarak sayfaya düşmemeli.
import { readFileSync } from 'node:fs'
import { fnv1a } from '../lib/hash.js'
import { oranYaz } from '../lib/banka.js'
import { rakam } from '../lib/sayi.js'
import { DIL, t, YEREL } from '../lib/dil.js'
import { ARALIKLAR, SIRALAMALAR } from './veri.js'

// Stil tarayıcıda önbelleklenir: adres içerikle değişmezse yeni HTML eski stille açılır.
const surum = (dosya) => fnv1a(readFileSync(new URL(dosya, import.meta.url), 'utf8'))
const STIL_SURUMU = surum('./stil.css')
const KUMARHANE_SURUMU = `${surum('./kumarhane.css')}-${surum('./oyun.js')}-${surum('./seker.js')}-${surum('./zincir.js')}-${surum('./yildirim.js')}-${surum('./emlak.js')}-${surum('./kasa.js')}-${surum('./liman-istemci.js')}-${surum('./roket-istemci.js')}-${surum('./ortak-istemci.js')}-${surum('./kumar3d.js')}`
// NFT görselleri 7 gün önbelleklenir: çizim değişince adres de değişmeli, yoksa panel eski görseli gösterir.
const NFT_SURUMU = `${surum('../lib/nftResim.js')}-${surum('../lib/nft.js')}`
export const nftAdresi = (no) => `/nft/${no}.png?v=${NFT_SURUMU}`

class Ham {
  constructor(metin) {
    this.metin = metin
  }
}

const KACIS = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

function yaz(deger) {
  if (deger === null || deger === undefined || deger === false) return ''
  if (deger instanceof Ham) return deger.metin
  if (Array.isArray(deger)) return deger.map(yaz).join('')
  // Form değerinde ve data-* özniteliğinde tutar "1e+21" diye yazılırsa geri okunmaz.
  if (typeof deger === 'number') return rakam(deger)
  return String(deger).replace(/[&<>"']/g, (c) => KACIS[c])
}

export function h(parcalar, ...degerler) {
  return new Ham(parcalar.reduce((metin, parca, i) => metin + parca + (i < degerler.length ? yaz(degerler[i]) : ''), ''))
}

const sayi = new Intl.NumberFormat(YEREL)
const ondalik = new Intl.NumberFormat(YEREL, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const tarih = new Intl.DateTimeFormat(YEREL, { timeZone: 'Europe/Istanbul', dateStyle: 'medium', timeStyle: 'short' })
const AVATAR_RENGI = 8

const yuzde = new Intl.NumberFormat(YEREL, { style: 'percent', maximumFractionDigits: 0 })
const adi = (u) => u.ad || t(`Adı bilinmiyor · ${u.user_jid.split('@')[0].slice(-4)}`, `Unknown name · ${u.user_jid.split('@')[0].slice(-4)}`)
const grupLink = (chat) => `/grup?id=${encodeURIComponent(chat)}`
const kisiLink = (chat, jid) => `/kisi?grup=${encodeURIComponent(chat)}&id=${encodeURIComponent(jid)}`
const hisseLink = (chat, kod, aralik = '7g', tur = 'mum') =>
  `/hisse?grup=${encodeURIComponent(chat)}&kod=${encodeURIComponent(kod)}&aralik=${aralik}&tur=${tur}`

function avatar(u, boyut = '') {
  const harf = [...(u.ad || '?')][0].toLocaleUpperCase('tr')
  return h`<span class="avatar a${fnv1a(u.user_jid) % AVATAR_RENGI} ${boyut}" aria-hidden="true">${harf}</span>`
}

/**
 * `kumarhane`: oyun sayfası; ek stil ve oyun.js (ses, animasyon) yüklenir. Satır içi betik yoktur.
 * `yan`: yan menü; telefonda `menu-ac` onay kutusuyla açılan çekmecedir, betik gerekmez.
 */
export function kabuk(baslik, icerik, { cikis = true, geri = null, ust = baslik, kumarhane = false, yan = null } = {}) {
  return h`<!doctype html>
<html lang="${DIL}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0f1417">
<meta name="robots" content="noindex">
<title>${baslik}</title>
<link rel="stylesheet" href="/stil.css?v=${STIL_SURUMU}">
${kumarhane ? h`<link rel="stylesheet" href="/kumarhane.css?v=${KUMARHANE_SURUMU}">
<script src="/seker.js?v=${KUMARHANE_SURUMU}" defer></script>
<script src="/zincir.js?v=${KUMARHANE_SURUMU}" defer></script>
<script src="/yildirim.js?v=${KUMARHANE_SURUMU}" defer></script>
<script src="/emlak.js?v=${KUMARHANE_SURUMU}" defer></script>
<script src="/kasa.js?v=${KUMARHANE_SURUMU}" defer></script>
<script src="/liman.js?v=${KUMARHANE_SURUMU}" defer></script>
<script src="/roket.js?v=${KUMARHANE_SURUMU}" defer></script>
<script src="/ortak.js?v=${KUMARHANE_SURUMU}" defer></script>
<script src="/oyun.js?v=${KUMARHANE_SURUMU}" defer></script>` : ''}
</head>
<body${kumarhane ? h` class="kumarhane${yan ? ' yanli' : ''}"` : ''}>
${yan ? h`<input type="checkbox" id="menu-ac" class="menu-kutu" aria-label="${t('Menüyü aç ya da kapat', 'Open or close the menu')}">` : ''}
<header class="ust">
  ${yan ? h`<label for="menu-ac" class="menu-dugme" aria-hidden="true">☰</label>` : ''}
  ${geri ? h`<a class="geri" href="${geri}" aria-label="${t('Geri', 'Back')}">‹</a>` : ''}
  <h1>${ust}</h1>
  ${cikis ? h`<form method="post" action="/cikis"><button class="sessiz">${t('Çıkış', 'Log out')}</button></form>` : ''}
</header>
${yan ? h`${yan}<label for="menu-ac" class="perde" aria-hidden="true"></label>` : ''}
<main>${icerik}</main>
</body>
</html>`.metin
}

export function girisSayfasi(hata = '', kimlik = '') {
  return kabuk('Panel', h`
<form class="giris kart" method="post" action="/giris">
  <div class="logo" aria-hidden="true">🎰</div>
  <h2>${t('Grup paneli', 'Group panel')}</h2>
  <label for="kimlik">${t('Numara ya da LID', 'Number or LID')}</label>
  <input id="kimlik" name="kimlik" inputmode="numeric" autocomplete="username" value="${kimlik}" placeholder="905551112233">
  <label for="sifre">${t('Şifre', 'Password')}</label>
  <input id="sifre" name="sifre" type="password" autocomplete="current-password" required>
  ${hata ? h`<p class="hata" role="alert">${hata}</p>` : ''}
  <button>${t('Giriş yap', 'Log in')}</button>
  <p class="not">${t(h`Hesabın yoksa bota <strong>özelden</strong> <code>.panel kayıt &lt;şifre&gt;</code> yaz.`, h`No account? Message the bot <strong>privately</strong>: <code>.panel register &lt;password&gt;</code>`)}</p>
</form>`, { cikis: false })
}

export function hataSayfasi(mesaj) {
  return kabuk('Panel', h`<p class="bos">${mesaj}</p><p class="bos"><a href="/">${t('Ana sayfa', 'Home')}</a></p>`)
}

export function grupListesi(gruplar) {
  const satirlar = gruplar.map((g, i) => h`
<a class="satir" href="${grupLink(g.chat_jid)}">
  <span class="ad"><strong>${g.ad || t(`Grup ${i + 1}`, `Group ${i + 1}`)}</strong><small>${t(`${sayi.format(g.uye)} üye`, `${sayi.format(g.uye)} members`)}</small></span>
  <span class="deger">${sayi.format(g.mesaj)}${t(h`<small>mesaj</small>`, h`<small>messages</small>`)}</span>
</a>`)
  return kabuk(t('Gruplar', 'Groups'), gruplar.length ? h`<section class="kart liste">${satirlar}</section>` : h`<p class="bos">${t('Henüz veri yok.', 'No data yet.')}</p>`)
}

function kutu(etiket, deger, not = '') {
  return h`<div class="kutu"><small>${etiket}</small><strong>${deger}</strong>${not ? h`<small>${not}</small>` : ''}</div>`
}

function saatGrafigi(saatler) {
  const enCok = Math.max(...saatler, 1)
  const cubuklar = saatler.map((n, saat) => {
    const boy = Math.max((n / enCok) * 60, n ? 2 : 0.5)
    return h`<rect x="${saat * 10 + 1}" y="${60 - boy}" width="8" height="${boy}" rx="1.5"><title>${saat}:00 · ${sayi.format(n)}</title></rect>`
  })
  const etiketler = [0, 6, 12, 18].map((s) => h`<text x="${s * 10 + 5}" y="72">${s}</text>`)
  return h`<svg class="grafik" viewBox="0 0 240 74" role="img" aria-label="${t('Saatlere göre aktivite', 'Activity by hour')}">${cubuklar}${etiketler}</svg>`
}

function gunGrafigi(gunler) {
  if (gunler.filter((g) => g.n).length < 2) return h`<p class="birikiyor">${t('Veri birikiyor, birkaç gün sonra burada grafik olacak.', 'Collecting data, a chart will appear here in a few days.')}</p>`

  const enCok = Math.max(...gunler.map((g) => g.n), 1)
  const cubuklar = gunler.map((g, i) => {
    const boy = Math.max((g.n / enCok) * 60, g.n ? 2 : 0.5)
    return h`<rect x="${i * 8 + 1}" y="${60 - boy}" width="6" height="${boy}" rx="1.5"><title>${g.gun} · ${t(`${sayi.format(g.n)} mesaj`, `${sayi.format(g.n)} messages`)}</title></rect>`
  })
  return h`<svg class="grafik" viewBox="0 0 240 62" role="img" aria-label="${t('Son 30 günün mesajları', 'Messages in the last 30 days')}">${cubuklar}</svg>`
}

/** Çizgi grafiği; en az iki nokta yoksa boş döner. */
function cizgi(degerler, sinif, { genislik = 100, yukseklik = 30 } = {}) {
  if (degerler.length < 2) return ''

  const enAz = Math.min(...degerler)
  const aralik = Math.max(...degerler) - enAz || 1
  const noktalar = degerler.map((d, i) => {
    const x = (i / (degerler.length - 1)) * genislik
    const y = yukseklik - 1 - ((d - enAz) / aralik) * (yukseklik - 2)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })
  return h`<svg class="cizgi ${sinif}" viewBox="0 0 ${genislik} ${yukseklik}" preserveAspectRatio="none" aria-hidden="true">
    <polygon points="0,${yukseklik} ${noktalar.join(' ')} ${genislik},${yukseklik}"/>
    <polyline points="${noktalar.join(' ')}"/>
  </svg>`
}

function degisim({ fiyat, onceki }) {
  const oran = ((fiyat - onceki) / onceki) * 100
  if (Math.abs(oran) < 0.05) return h`<small class="notr">—</small>`
  return h`<small class="${oran > 0 ? 'artis' : 'dusus'}">${oran > 0 ? '▲' : '▼'} %${ondalik.format(Math.abs(oran))}</small>`
}

function podyum(chatJid, ilkUc, alan) {
  return h`<div class="podyum">${ilkUc.map((u, i) => h`
    <a class="basamak b${i + 1}" href="${kisiLink(chatJid, u.user_jid)}">
      <span class="madalya" aria-hidden="true">${['🥇', '🥈', '🥉'][i]}</span>
      ${avatar(u, i === 0 ? 'orta' : '')}
      <strong>${adi(u)}</strong>
      <small>${sayi.format(u[alan])}</small>
    </a>`)}</div>`
}

function borcDurumu(b) {
  const tur = b.tefeci !== undefined ? t(`Tefeci${b.tefeci ? ` (${adi(b.tefeci)})` : ''}`, `Loan shark${b.tefeci ? ` (${adi(b.tefeci)})` : ''}`) : t(`Kredi${b.banka ? ` (${b.banka})` : ''}`, `Loan${b.banka ? ` (${b.banka})` : ''}`)
  if (b.gecti) return t(`${tur} · vadesi geçti, ilk mesajında tahsil edilir`, `${tur} · overdue, collected on their next message`)
  return b.vade ? t(`${tur} · vade ${tarih.format(b.vade)}`, `${tur} · due ${tarih.format(b.vade)}`) : t('Eksi bakiye', 'Negative balance')
}

/** Üyeye bağlanan liste satırı; üye gruptan çıkmışsa "Eski üye" yazar. */
function uyeSatiri(chatJid, jid, uye, alt, deger, degerAlt = '') {
  return h`<a class="satir" href="${kisiLink(chatJid, jid)}">
    ${uye ? avatar(uye) : ''}
    <span class="ad"><strong>${uye ? adi(uye) : t('Eski üye', 'Former member')}</strong>${alt ? h`<small>${alt}</small>` : ''}</span>
    ${deger === '' ? '' : h`<span class="deger">${deger}${degerAlt ? h`<small>${degerAlt}</small>` : ''}</span>`}
  </a>`
}

const duzSatir = (ad, deger, alt = '') =>
  h`<div class="satir"><span class="ad"><strong>${ad}</strong>${alt ? h`<small>${alt}</small>` : ''}</span><span class="deger">${deger}</span></div>`

const bitisYaz = (bitis) => (bitis ? t(`${tarih.format(bitis)}'e kadar`, `until ${tarih.format(bitis)}`) : t('Kaldırılana kadar', 'Until lifted'))

function hazineKarti(chatJid, hz) {
  return h`<section class="kart liste">
    <h2>${t('Hazine ', 'Treasury ')}${t(h`<small>bot hesabı</small>`, h`<small>bot account</small>`)}</h2>
    ${duzSatir(t('Kasa', 'Treasury'), sayi.format(hz.banka), t('Botun bankası', "The bot's bank"))}
    ${duzSatir(t('Bot cüzdanı', "Bot's wallet"), sayi.format(hz.cuzdan))}
    ${hz.coin ? duzSatir('Bot coini', sayi.format(hz.coin)) : ''}
    ${hz.mulkDeger ? duzSatir(t('Bot mülkleri', "Bot's properties"), sayi.format(hz.mulkDeger), t('Satış değeri', 'Sale value')) : ''}
    ${duzSatir(t('Bugün ödenen maaş', 'Wages paid today'), sayi.format(hz.maas))}
    ${duzSatir(t('Toplanan vergi', 'Tax collected'), sayi.format(hz.vergi), t('Kayıt başladığından beri', 'Since records began'))}
    ${hz.aktarimlar.length ? h`<h3>${t('Bugünkü hazine aktarımları', 'Today\'s treasury transfers')}</h3>${hz.aktarimlar.map((a) => uyeSatiri(chatJid, a.user_jid, a.uye, '', sayi.format(a.miktar)))}` : ''}
  </section>`
}

function devirlerKarti(chatJid, devirler) {
  return h`<section class="kart liste"><h2>${t('Devirler', 'Eras')}</h2>${devirler.map((d) => h`
    ${duzSatir(t(`♻️ ${d.no}. devir`, `♻️ Era ${d.no}`), sayi.format(d.kur), t(`${tarih.format(d.zaman)}'de bitti · son kur · piyasa ${sayi.format(d.arz)} XP`, `ended ${tarih.format(d.zaman)} · final rate · market ${sayi.format(d.arz)} XP`))}
    ${d.zenginler.map((z) => uyeSatiri(chatJid, z.user_jid, z.uye, t('⭐ Devir zengini', '⭐ Era tycoon'), sayi.format(z.servet), 'XP'))}`)}
  </section>`
}

function hukumetKarti(chatJid, satirlar) {
  return h`<section class="kart liste"><h2>${t('Hükümet', 'Government')}</h2>${satirlar.map((m) => h`
    ${m.user_jid
    ? uyeSatiri(chatJid, m.user_jid, m.uye, `${m.ad}${m.askida ? (m.kod === 'baskan' ? t(' · darbe', ' · coup') : t(' · kayyum', ' · trustee')) : ''}`, '')
    : duzSatir(m.ad, '', m.kod === 'baskan' ? t('Seçilmiş başkan yok, bot sahibi yönetir', 'No elected president, the bot owner governs') : t('Boş', 'Vacant'))}
    ${m.secim ? h`<div class="satir alt-satir"><span class="ad"><small>${t(`🗳️ Seçim sürüyor · ${tarih.format(m.secim.bitis)}'de kapanır`, `🗳️ Election open · closes ${tarih.format(m.secim.bitis)}`)}</small></span></div>
      ${m.secim.adaylar.map((a) => uyeSatiri(chatJid, a.user_jid, a.uye, t('Aday', 'Candidate'), sayi.format(a.oy), t('oy', 'votes')))}` : ''}`)}
  </section>`
}

function kumarKarti(chatJid, kt) {
  if (!kt.kazananlar.length && !kt.kaybedenler.length) return ''
  return h`<section class="kart liste"><h2>${t('Kumarhane', 'Casino')}</h2>
    ${kt.kazananlar.length ? h`<h3>${t('En çok kazananlar', 'Top winners')}</h3>${kt.kazananlar.map((u) => uyeSatiri(chatJid, u.user_jid, u, '', h`<span class="artis">+${sayi.format(u.kumarNet)}</span>`))}` : ''}
    ${kt.kaybedenler.length ? h`<h3>${t('En çok kaybedenler', 'Top losers')}</h3>${kt.kaybedenler.map((u) => uyeSatiri(chatJid, u.user_jid, u, '', h`<span class="dusus">−${sayi.format(u.kumarZarar)}</span>`))}` : ''}
  </section>`
}

function kriptoKarti(chatJid, k) {
  return h`<section class="kart liste"><h2>🟠 Suly</h2>
    ${duzSatir('1 Suly', sayi.format(k.xp), t(`$${sayi.format(Math.round(k.usd))} · son işlem fiyatı`, `$${sayi.format(Math.round(k.usd))} · last trade price`))}
    ${k.sahipler.map((u) => uyeSatiri(chatJid, u.user_jid, u, 'Suly', sulyMetni(u.suly)))}
  </section>`
}

const sulyMetni = (birim) => new Intl.NumberFormat(YEREL, { maximumFractionDigits: 8 }).format(birim / 100_000_000)

function petKarti(chatJid, petler) {
  return h`<section class="kart liste"><h2>${t('Evcil hayvanlar', 'Pets')}</h2>${petler.map((p) =>
    uyeSatiri(chatJid, p.user_jid, p.uye, t(`${p.tur} ${p.ad} · tokluk ${p.tokluk} · mutluluk ${p.mutluluk}`, `${p.tur} ${p.ad} · fullness ${p.tokluk} · happiness ${p.mutluluk}`), sayi.format(p.seviye), t('seviye', 'level')))}
  </section>`
}


function ekonomiKarti(chatJid, e) {
  return h`<section class="kart liste">
    <h2>${t('Ekonomi', 'Economy')}</h2>
    <div class="satir"><span class="ad"><strong>${t('Piyasadaki para', 'Money in circulation')}</strong><small>${t('Bugünün kaydı, bot hariç', 'Today\'s record, bot excluded')}</small></span><span class="deger">${sayi.format(e.arz)}</span></div>
    <div class="satir"><span class="ad"><strong>1 coin</strong></span><span class="deger">${sayi.format(e.kur)}</span></div>
    <div class="satir"><span class="ad"><strong>${t('Günlük enflasyon', 'Daily inflation')}</strong></span><span class="deger">${e.enflasyon === null ? t('veri yok', 'no data') : yuzde.format(e.enflasyon)}</span></div>
    <div class="satir"><span class="ad"><strong>${t('Saatlik faiz', 'Hourly interest')}</strong><small>${t('Banka / kredi', 'Bank / loan')}</small></span><span class="deger">%${oranYaz(e.faiz.banka)} / %${oranYaz(e.faiz.kredi)}</span></div>
    <div class="satir"><span class="ad"><strong>${t('Toplam coin', 'Total coins')}</strong></span><span class="deger">${sayi.format(e.toplamCoin)}</span></div>
    ${e.mulkler.map((m) => h`<div class="satir"><span class="ad"><strong>${m.ad}</strong></span><span class="deger">${sayi.format(m.adet)}</span></div>`)}
    ${e.coinSahipleri.map((c) => h`<a class="satir" href="${kisiLink(chatJid, c.user_jid)}">
      ${c.uye ? avatar(c.uye) : ''}
      <span class="ad"><strong>${c.uye ? adi(c.uye) : t('Eski üye', 'Former member')}</strong>${t(h`<small>Coin</small>`, h`<small>Coins</small>`)}</span>
      <span class="deger">${sayi.format(c.bakiye)}</span>
    </a>`)}
    ${e.arzGecmisi.length >= 2 ? cizgi(e.arzGecmisi, 'artis buyuk', { genislik: 240, yukseklik: 60 }) : ''}
  </section>`
}

function toplumKartlari(chatJid, tk) {
  return h`
  ${tk.ceteler.length ? h`<section class="kart liste"><h2>${t('Çeteler', 'Gangs')}</h2>${tk.ceteler.map((c) => h`
    <a class="satir" href="${kisiLink(chatJid, c.lider)}">
      <span class="ad"><strong>${c.ad}</strong><small>${t('Lider', 'Leader')} ${c.liderUye ? adi(c.liderUye) : t('eski üye', 'former member')} · ${t(`${sayi.format(c.uyeSayisi)} üye · kasa ${sayi.format(c.kasa)}`, `${sayi.format(c.uyeSayisi)} members · vault ${sayi.format(c.kasa)}`)}</small></span>
      <span class="deger">${sayi.format(c.puan)}${t(h`<small>puan</small>`, h`<small>points</small>`)}</span>
    </a>`)}</section>` : ''}

  ${tk.hapistekiler.length ? h`<section class="kart liste"><h2>${t('Hapishane', 'Prison')}</h2>${tk.hapistekiler.map((m) => h`
    <a class="satir" href="${kisiLink(chatJid, m.user_jid)}">
      ${m.uye ? avatar(m.uye) : ''}
      <span class="ad"><strong>${m.uye ? adi(m.uye) : t('Eski üye', 'Former member')}</strong>${t(h`<small>Çıkış ${tarih.format(m.bitis)}</small>`, h`<small>Out ${tarih.format(m.bitis)}</small>`)}</span>
      <span class="deger">${sayi.format(m.kefalet)}${t(h`<small>kefalet</small>`, h`<small>bail</small>`)}</span>
    </a>`)}</section>` : ''}

  ${tk.ciftler.length ? h`<section class="kart liste"><h2>${t('Evlilikler', 'Marriages')}</h2>${tk.ciftler.map((c) => h`
    <a class="satir" href="${kisiLink(chatJid, c.user_jid)}">
      <span class="ad"><strong>${c.uye ? adi(c.uye) : t('Eski üye', 'Former member')} 💍 ${c.es ? adi(c.es) : t('Eski üye', 'Former member')}</strong><small>${tarih.format(c.tarih)}</small></span>
    </a>`)}</section>` : ''}

  ${tk.meslekler.length ? h`<section class="kart liste"><h2>${t('Meslekler', 'Jobs')}</h2>${tk.meslekler.map((m) => h`
    <div class="satir"><span class="ad"><strong>${m.ad}</strong></span><span class="deger">${sayi.format(m.adet)}</span></div>`)}</section>` : ''}`
}

function hayatKarti(chatJid, y, v) {
  if (!y.meslek && !y.es && !y.cete && !y.hapis && !y.makam?.length && !y.sustur && !y.ambargo && !v.pet && !v.kalkan && !v.sigorta) return ''

  return h`<section class="kart liste"><h2>${t('Hayat', 'Life')}</h2>
    ${(y.makam ?? []).map((m) => duzSatir(m, '', t('Makam', 'Office')))}
    ${y.sustur ? duzSatir(t('🔇 Susturuldu', '🔇 Silenced'), '', bitisYaz(y.sustur.bitis)) : ''}
    ${y.ambargo ? duzSatir(t('🌍 Ambargoda', '🌍 Under embargo'), '', bitisYaz(y.ambargo.bitis)) : ''}
    ${v.kalkan ? duzSatir(t('🛡️ Soygun kalkanı', '🛡️ Robbery shield'), '', bitisYaz(v.kalkan)) : ''}
    ${v.sigorta ? duzSatir(t('📄 Haciz sigortası', '📄 Seizure insurance'), '', bitisYaz(v.sigorta)) : ''}
    ${v.pet ? duzSatir(`${v.pet.tur} ${v.pet.ad}`, `${sayi.format(v.pet.seviye)}`, t(`Tokluk ${v.pet.tokluk} · mutluluk ${v.pet.mutluluk} · seviye`, `Fullness ${v.pet.tokluk} · happiness ${v.pet.mutluluk} · level`)) : ''}
    ${y.hapis ? h`<div class="satir"><span class="ad"><strong>${t('🚔 Hapiste', '🚔 In jail')}</strong>${t(h`<small>Çıkış ${tarih.format(y.hapis.bitis)}</small>`, h`<small>Out ${tarih.format(y.hapis.bitis)}</small>`)}</span><span class="deger">${sayi.format(y.hapis.kefalet)}${t(h`<small>kefalet</small>`, h`<small>bail</small>`)}</span></div>` : ''}
    ${y.meslek ? h`<div class="satir"><span class="ad"><strong>${y.meslek}</strong>${t(h`<small>Meslek</small>`, h`<small>Job</small>`)}</span></div>` : ''}
    ${y.cete ? h`<div class="satir"><span class="ad"><strong>🏴 ${y.cete.ad}</strong><small>${y.cete.lider ? t('Lider', 'Leader') : t('Üye', 'Member')}</small></span><span class="deger">${sayi.format(y.cete.kasa)}${t(h`<small>kasa</small>`, h`<small>vault</small>`)}</span></div>` : ''}
    ${y.es ? h`<a class="satir" href="${kisiLink(chatJid, y.es.es_jid)}">
      ${y.es.uye ? avatar(y.es.uye) : ''}
      <span class="ad"><strong>💍 ${y.es.uye ? adi(y.es.uye) : t('Eski üye', 'Former member')}</strong><small>${tarih.format(y.es.tarih)}</small></span>
    </a>` : ''}
  </section>`
}

export function grupSayfasi(chatJid, g, { tekGrup, yedekVar }) {
  const sekmeler = Object.entries(SIRALAMALAR).map(([alan, ad]) =>
    h`<a class="${alan === g.alan ? 'secili' : ''}" href="${grupLink(chatJid)}&sirala=${alan}">${ad}</a>`)

  const ilkUc = g.uyeler.length >= 3 ? g.uyeler.slice(0, 3) : []
  const siralama = g.uyeler.slice(ilkUc.length).map((u, i) => h`
<a class="satir" href="${kisiLink(chatJid, u.user_jid)}">
  <span class="sira">${i + ilkUc.length + 1}</span>
  ${avatar(u)}
  <span class="ad"><strong>${adi(u)}</strong><small>${u.bot ? t('🤖 Hazine · ', '🤖 Treasury · ') : ''}${t(`Seviye ${u.seviye}`, `Level ${u.seviye}`)}${u.unvan ? ` · ${u.unvan}` : ''}</small></span>
  <span class="deger">${sayi.format(u[g.alan])}</span>
</a>`)

  const baslik = t(g.ad || 'Grup', g.ad || 'Group')
  return kabuk(baslik, h`
<section class="kahraman grup">
  <h2>${baslik}</h2>
  <p>${t(`${sayi.format(g.toplam.uye)} üye · bugün ${sayi.format(g.bugun.kisi)} kişi yazdı`, `${sayi.format(g.toplam.uye)} members · ${sayi.format(g.bugun.kisi)} people wrote today`)}</p>
</section>

<section class="kutular">
  ${kutu(t('Bugün', 'Today'), sayi.format(g.bugun.mesaj), t('mesaj', 'messages'))}
  ${kutu(t('Toplam mesaj', 'Total messages'), sayi.format(g.toplam.mesaj))}
  ${kutu(t('Toplam XP', 'Total XP'), sayi.format(g.toplam.xp))}
  ${kutu(t('Bankada', 'In the bank'), sayi.format(g.toplam.banka), 'XP')}
</section>

<div class="ikili">
<div class="yan">
  <section class="kart liste">
    <h2>${t('Sıralama', 'Ranking')}</h2>
    <nav class="sekmeler">${sekmeler}</nav>
    ${ilkUc.length ? podyum(chatJid, ilkUc, g.alan) : ''}
    ${siralama}
  </section>

  ${g.borclular.length ? h`<section class="kart liste"><h2>${t('Borçlular', 'Debtors')}</h2>${g.borclular.map((b) => h`
    <a class="satir" href="${kisiLink(chatJid, b.user_jid)}">
      ${b.uye ? avatar(b.uye) : ''}
      <span class="ad"><strong>${b.uye ? adi(b.uye) : t('Eski üye', 'Former member')}</strong><small>${borcDurumu(b)}</small></span>
      <span class="deger">${sayi.format(b.borc)}</span>
    </a>`)}</section>` : ''}

  ${g.kumarTop ? kumarKarti(chatJid, g.kumarTop) : ''}

  ${g.vergiTop.length ? h`<section class="kart liste"><h2>${t('Vergi rekortmenleri', 'Top taxpayers')}</h2>${g.vergiTop.map((v) => uyeSatiri(chatJid, v.user_jid, v.uye, '', sayi.format(v.toplam)))}</section>` : ''}

  ${g.cezalilar.length ? h`<section class="kart liste"><h2>${t('Cezalılar', 'Penalised')}</h2>${g.cezalilar.map((c) => uyeSatiri(chatJid, c.user_jid, c.uye, t(`${c.tur} · ${bitisYaz(c.bitis)}`, `${c.tur} · ${bitisYaz(c.bitis)}`), ''))}</section>` : ''}

  ${g.rekorlar.length ? h`<section class="kart"><h2>${t('Grup rekorları', 'Group records')}</h2><div class="rekorlar">${g.rekorlar.map((r) => h`
    <a class="rekor" href="${kisiLink(chatJid, r.uye.user_jid)}">
      <small>${r.etiket}</small>
      <strong>${adi(r.uye)}</strong>
      <small>${sayi.format(r.deger)} ${r.birim}</small>
    </a>`)}</div></section>` : ''}
</div>

<div class="yan">
  ${g.hukumet.length ? hukumetKarti(chatJid, g.hukumet) : ''}

  ${g.hazine ? hazineKarti(chatJid, g.hazine) : ''}

  ${g.devirler.length ? devirlerKarti(chatJid, g.devirler) : ''}

  ${g.ekonomi ? ekonomiKarti(chatJid, g.ekonomi) : ''}

  ${g.kripto ? kriptoKarti(chatJid, g.kripto) : ''}

  ${g.wordle ? h`<section class="kart liste"><h2>${t('Bugünün wordle\'ı', 'Today\'s wordle')}</h2>
    ${g.wordle.cozen ? uyeSatiri(chatJid, g.wordle.cozen.user_jid, g.wordle.cozen, t('Bildi', 'Solved it'), sayi.format(g.wordle.toplam), t('tahmin', 'guesses')) : duzSatir(t('Henüz bilen yok', 'Nobody has solved it yet'), sayi.format(g.wordle.toplam), t('tahmin', 'guesses'))}
  </section>` : ''}

  ${toplumKartlari(chatJid, g.toplum)}

  ${g.petler.length ? petKarti(chatJid, g.petler) : ''}

  <section class="kart"><h2>${t('Son 30 gün', 'Last 30 days')}</h2>${gunGrafigi(g.gunlukMesaj)}</section>

  ${g.sezon.length ? h`<section class="kart liste"><h2>${t('Bu haftanın sezonu', 'This week\'s season')}</h2>${g.sezon.map((s, i) => h`
    <a class="satir" href="${kisiLink(chatJid, s.user_jid)}">
      <span class="sira">${['🥇', '🥈', '🥉'][i]}</span>
      <span class="ad"><strong>${s.uye ? adi(s.uye) : t('Eski üye', 'Former member')}</strong></span>
      <span class="deger">${sayi.format(s.puan)}</span>
    </a>`)}</section>` : ''}

  ${g.borsa.length ? h`<section class="kart liste"><h2>${t('Borsa', 'Stocks')}</h2>${g.borsa.map((b) => h`
    <a class="satir" href="${hisseLink(chatJid, b.kod)}">
      <span class="ad"><strong>${b.ad}</strong></span>
      ${cizgi(b.gecmis, b.gecmis.at(-1) >= b.gecmis[0] ? 'artis' : 'dusus')}
      <span class="deger">${ondalik.format(b.fiyat)}${degisim(b)}</span>
    </a>`)}</section>` : ''}

  <section class="kart"><h2>${t('Saatlere göre aktivite', 'Activity by hour')}</h2>${saatGrafigi(g.saatler)}</section>

  ${yedekVar ? h`<a class="dugme" href="/yedek">${t('⬇ Son yedeği indir', '⬇ Download the latest backup')}</a>` : ''}
</div>
</div>`, { geri: tekGrup ? null : '/', ust: 'Panel' })
}

const GRAFIK_TURLERI = t({ mum: 'Mum', cizgi: 'Çizgi' }, { mum: 'Candles', cizgi: 'Line' })
const SAAT_FARKI = 3 // Türkiye UTC+3, yaz saati yok: saat dilimleri İstanbul gününe hizalanır.
const SAAT_MS = 3_600_000
const iki = new Intl.NumberFormat(YEREL, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const saatBicimi = new Intl.DateTimeFormat(YEREL, { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' })
const gunBicimi = new Intl.DateTimeFormat(YEREL, { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short' })
const tamBicim = (saat) => `${gunBicimi.format(saat * SAAT_MS)} ${saatBicimi.format(saat * SAAT_MS)}`

/** Saatlik kapanışları mumlara böler. Açılış, bir önceki mumun kapanışıdır. */
export function mumlar(noktalar, mumSaati) {
  const sonuc = []
  let onceki = noktalar[0]?.fiyat
  for (const { saat, fiyat } of noktalar) {
    const dilim = Math.floor((saat + SAAT_FARKI) / mumSaati) * mumSaati - SAAT_FARKI
    let mum = sonuc.at(-1)
    if (mum?.saat !== dilim) {
      mum = { saat: dilim, acilis: onceki, yuksek: onceki, dusuk: onceki, kapanis: onceki }
      sonuc.push(mum)
    }
    mum.yuksek = Math.max(mum.yuksek, fiyat)
    mum.dusuk = Math.min(mum.dusuk, fiyat)
    mum.kapanis = fiyat
    onceki = fiyat
  }
  return sonuc
}

function guzelAdim(aralik, adet) {
  const kaba = aralik / adet
  const us = 10 ** Math.floor(Math.log10(kaba))
  const oran = kaba / us
  return Math.max((oran <= 1 ? 1 : oran <= 2 ? 2 : oran <= 5 ? 5 : 10) * us, 0.1)
}

// Kesintide çizgi birleşmez: kimse .borsa yazmadığı için veri yoktur, düz hareket gibi görünmesin.
function kesintisizParcalar(noktalar) {
  const parcalar = [[]]
  for (const n of noktalar) {
    const son = parcalar.at(-1).at(-1)
    if (son && n.saat - son.saat > 1) parcalar.push([])
    parcalar.at(-1).push(n)
  }
  return parcalar.filter((p) => p.length > 1)
}

function fiyatGrafigi(noktalar, tur, aralik, { sinif, genislik, yukseklik }) {
  const sol = 6
  const sag = genislik - 56
  const ust = 10
  const alt = yukseklik - 26
  const dilimler = mumlar(noktalar, aralik.mum)

  const t0 = tur === 'mum' ? dilimler[0].saat : noktalar[0].saat
  const t1 = tur === 'mum' ? dilimler.at(-1).saat + aralik.mum : noktalar.at(-1).saat
  const x = (z) => sol + ((z - t0) / (t1 - t0 || 1)) * (sag - sol)

  const enAz = Math.min(...dilimler.map((m) => m.dusuk))
  const enCok = Math.max(...dilimler.map((m) => m.yuksek))
  const adim = guzelAdim(enCok - enAz || enCok * 0.02 || 1, 4)
  const taban = Math.floor(enAz / adim) * adim
  const tavan = Math.ceil(enCok / adim) * adim || adim
  const y = (f) => alt - ((f - taban) / (tavan - taban || 1)) * (alt - ust)

  const fiyatCizgileri = []
  for (let f = taban; f <= tavan + adim / 2; f += adim) fiyatCizgileri.push(f)

  const zamanlar = []
  for (let z = Math.ceil(t0); z <= t1; z += 1) {
    const yerel = z + SAAT_FARKI
    const px = x(z)
    if (yerel % aralik.etiket === 0 && px > sol + 18 && px < sag - 18) {
      zamanlar.push({ px, yazi: yerel % 24 === 0 ? gunBicimi.format(z * SAAT_MS) : saatBicimi.format(z * SAAT_MS) })
    }
  }

  const son = noktalar.at(-1).fiyat
  const yon = son >= noktalar[0].fiyat ? 'artis' : 'dusus'
  // Az veride tek mum grafiği kaplamasın.
  const mumGenisligi = Math.min(((sag - sol) / ((t1 - t0) / aralik.mum)) * 0.68, 22)
  const noktaYazi = (parca) => parca.map((n) => `${x(n.saat).toFixed(1)},${y(n.fiyat).toFixed(1)}`).join(' ')
  const gradyan = `dolgu-${sinif}`

  const ozet = t(`${noktalar.length} saatlik fiyat. En düşük ${iki.format(enAz)}, en yüksek ${iki.format(enCok)}, son ${iki.format(son)}.`, `${noktalar.length} hourly prices. Low ${iki.format(enAz)}, high ${iki.format(enCok)}, last ${iki.format(son)}.`)
  return h`<svg class="fiyat-grafik ${sinif} ${yon}" viewBox="0 0 ${genislik} ${yukseklik}" role="img" aria-label="${ozet}">
    <defs><linearGradient id="${gradyan}" x1="0" y1="0" x2="0" y2="1"><stop class="dolgu-ust" offset="0"/><stop class="dolgu-alt" offset="1"/></linearGradient></defs>
    ${fiyatCizgileri.map((f) => h`<line class="izgara" x1="${sol}" x2="${sag}" y1="${y(f).toFixed(1)}" y2="${y(f).toFixed(1)}"/>
      <text class="eksen" font-size="11" x="${sag + 8}" y="${(y(f) + 4).toFixed(1)}">${ondalik.format(f)}</text>`)}
    ${zamanlar.map((z) => h`<line class="izgara" x1="${z.px.toFixed(1)}" x2="${z.px.toFixed(1)}" y1="${ust}" y2="${alt}"/>
      <text class="eksen orta" font-size="11" x="${z.px.toFixed(1)}" y="${yukseklik - 8}">${z.yazi}</text>`)}
    ${tur === 'mum'
    ? dilimler.map((m) => {
      const merkez = x(m.saat + aralik.mum / 2)
      const ustKenar = y(Math.max(m.acilis, m.kapanis))
      const boy = Math.max(Math.abs(y(m.acilis) - y(m.kapanis)), 1.5)
      return h`<g class="mum ${m.kapanis >= m.acilis ? 'artis' : 'dusus'}">
        <line x1="${merkez.toFixed(1)}" x2="${merkez.toFixed(1)}" y1="${y(m.yuksek).toFixed(1)}" y2="${y(m.dusuk).toFixed(1)}"/>
        <rect x="${(merkez - mumGenisligi / 2).toFixed(1)}" y="${ustKenar.toFixed(1)}" width="${mumGenisligi.toFixed(1)}" height="${boy.toFixed(1)}" rx="1.5"/>
      </g>`
    })
    : kesintisizParcalar(noktalar).map((p) => h`
      <polygon class="alan" fill="url(#${gradyan})" points="${x(p[0].saat).toFixed(1)},${alt} ${noktaYazi(p)} ${x(p.at(-1).saat).toFixed(1)},${alt}"/>
      <polyline class="hat" points="${noktaYazi(p)}"/>`)}
    <line class="son-cizgi" x1="${sol}" x2="${sag}" y1="${y(son).toFixed(1)}" y2="${y(son).toFixed(1)}"/>
    <rect class="son-kutu" x="${sag + 2}" y="${(y(son) - 10).toFixed(1)}" width="52" height="20" rx="4"/>
    <text class="son-yazi" font-size="11" x="${sag + 6}" y="${(y(son) + 4).toFixed(1)}">${iki.format(son)}</text>
    ${dilimler.map((m, i) => {
    const bas = x(Math.max(m.saat, t0))
    const bit = i + 1 < dilimler.length ? x(dilimler[i + 1].saat) : sag
    return h`<rect class="vuru" fill="transparent" x="${bas.toFixed(1)}" y="${ust}" width="${Math.max(bit - bas, 1).toFixed(1)}" height="${alt - ust}"><title>${tamBicim(m.saat)}${t(` · Açılış ${iki.format(m.acilis)} · Yüksek ${iki.format(m.yuksek)} · Düşük ${iki.format(m.dusuk)} · Kapanış ${iki.format(m.kapanis)}`, ` · Open ${iki.format(m.acilis)} · High ${iki.format(m.yuksek)} · Low ${iki.format(m.dusuk)} · Close ${iki.format(m.kapanis)}`)}</title></rect>`
  })}
  </svg>`
}

export function hisseSayfasi(chatJid, v, turIstegi) {
  const tur = GRAFIK_TURLERI[turIstegi] ? turIstegi : 'mum'
  const aralik = ARALIKLAR[v.aralik]
  const { noktalar } = v
  const yeterli = noktalar.length >= 2
  const dilimler = mumlar(noktalar, aralik.mum)
  const ilk = noktalar[0]?.fiyat ?? v.fiyat
  const fark = v.fiyat - ilk
  const oran = ilk ? (fark / ilk) * 100 : 0
  const yon = fark >= 0 ? 'artis' : 'dusus'
  const secili = (kosul) => (kosul ? 'secili' : '')

  return kabuk(v.ad, h`
<section class="kart hisse-ust">
  <h2>${v.ad}</h2>
  <div class="hisse-fiyat">
    <strong>${iki.format(v.fiyat)} <small>XP</small></strong>
    <span class="${yon}">${fark >= 0 ? '▲' : '▼'} ${iki.format(Math.abs(fark))} (%${iki.format(Math.abs(oran))})</span>
    <small>${t(`${aralik.ad.toLocaleLowerCase('tr')} içinde`, `in the last ${aralik.ad.toLocaleLowerCase('tr')}`)}</small>
  </div>
</section>

<nav class="sekmeler hisse-sekme">${v.hisseler.map((s) => h`<a class="${secili(s.kod === v.kod)}" href="${hisseLink(chatJid, s.kod, v.aralik, tur)}">${s.ad}</a>`)}</nav>

<section class="kart grafik-kart">
  <div class="grafik-arac">
    <nav class="sekmeler">${Object.entries(ARALIKLAR).map(([ad, a]) => h`<a class="${secili(ad === v.aralik)}" href="${hisseLink(chatJid, v.kod, ad, tur)}">${a.ad}</a>`)}</nav>
    <nav class="sekmeler">${Object.entries(GRAFIK_TURLERI).map(([ad, yazi]) => h`<a class="${secili(ad === tur)}" href="${hisseLink(chatJid, v.kod, v.aralik, ad)}">${yazi}</a>`)}</nav>
  </div>
  ${yeterli ? h`
    ${fiyatGrafigi(noktalar, tur, aralik, { sinif: 'dar', genislik: 380, yukseklik: 280 })}
    ${fiyatGrafigi(noktalar, tur, aralik, { sinif: 'genis', genislik: 860, yukseklik: 400 })}
    ${tur === 'mum' ? h`<div class="anahtar mum-anahtar"><span class="artis">${t('Boş mum: yükseliş', 'Hollow candle: rise')}</span><span class="dusus">${t('Dolu mum: düşüş', 'Filled candle: fall')}</span></div>` : ''}
  ` : h`<p class="birikiyor">${t('Veri birikiyor. Grafik için en az iki saatlik fiyat gerekir.', 'Collecting data. The chart needs at least two hourly prices.')}</p>`}
</section>

${yeterli ? h`<section class="kutular">
  ${kutu(t('Dönem başı', 'Period start'), iki.format(ilk), 'XP')}
  ${kutu(t('En yüksek', 'High'), iki.format(Math.max(...dilimler.map((m) => m.yuksek))), 'XP')}
  ${kutu(t('En düşük', 'Low'), iki.format(Math.min(...dilimler.map((m) => m.dusuk))), 'XP')}
  ${kutu(t('Son veri', 'Last data'), tamBicim(noktalar.at(-1).saat))}
</section>

<details class="kart tablo">
  <summary>${t('Fiyat tablosu', 'Price table')}</summary>
  <table>
    <thead><tr><th>${t('Zaman', 'Time')}</th><th>${t('Açılış', 'Open')}</th><th>${t('Yüksek', 'High')}</th><th>${t('Düşük', 'Low')}</th><th>${t('Kapanış', 'Close')}</th></tr></thead>
    <tbody>${dilimler.toReversed().map((m) => h`<tr><td>${tamBicim(m.saat)}</td><td>${iki.format(m.acilis)}</td><td>${iki.format(m.yuksek)}</td><td>${iki.format(m.dusuk)}</td><td>${iki.format(m.kapanis)}</td></tr>`)}</tbody>
  </table>
</details>` : ''}

<p class="birikiyor not">${t(h`Fiyatlar grupta <code>.borsa</code> kullanıldıkça güncellenir, panel fiyatı kendisi ilerletmez.`, h`Prices update as the group uses <code>.stocks</code>; the panel does not move prices itself.`)}</p>`, { geri: grupLink(chatJid), ust: t(v.grupAdi || 'Borsa', v.grupAdi || 'Stocks') })
}

function servetCubugu(k) {
  // Eksi cüzdan çubukta çizilemez, oranlar artı kısımlardan hesaplanır.
  const parcalar = [
    t(['cuzdan', 'Cüzdan', k.xp], ['banka', 'Banka', k.bakiye], ['portfoy', 'Portföy', k.portfoy], ['cuzdan', 'Wallet', k.xp], ['banka', 'Bank', k.bakiye], ['portfoy', 'Portfolio', k.portfoy]),
    ['coin', 'Coin', k.coinDeger], ['suly', 'Suly', k.sulyDeger], t(['nft', 'NFT', k.nftDeger], ['mulk', 'Mülk', k.mulkDeger], ['yatirim', 'Yatırım', k.yatirim], ['nft', 'NFT', k.nftDeger], ['mulk', 'Property', k.mulkDeger], ['yatirim', 'Investment', k.yatirim]),
  ]
    .filter(([, , n]) => n > 0)
  const toplam = parcalar.reduce((a, [, , n]) => a + n, 0)
  if (!toplam) return ''

  let x = 0
  const dilimler = parcalar.map(([sinif, ad, n]) => {
    const en = (n / toplam) * 100
    const dilim = h`<rect class="${sinif}" x="${x}" y="0" width="${en}" height="6"><title>${ad}: ${sayi.format(n)}</title></rect>`
    x += en
    return dilim
  })
  return h`<svg class="servet" viewBox="0 0 100 6" preserveAspectRatio="none" role="img" aria-label="${t('Servet dağılımı', 'Wealth breakdown')}">${dilimler}</svg>
  <div class="anahtar">${parcalar.map(([sinif, ad, n]) => h`<span class="${sinif}">${ad} ${yuzde.format(n / toplam)}</span>`)}</div>`
}

function varlikKarti(v) {
  if (!v.coin && !v.suly && !v.mulkler.length && !v.yatirim && !v.vergi) return ''
  return h`<section class="kart liste"><h2>${t('Varlıklar', 'Assets')}</h2>
    ${v.coin ? duzSatir(t(`🪙 ${sayi.format(v.coin)} coin`, `🪙 ${sayi.format(v.coin)} coins`), sayi.format(v.coinDeger), t('Bozdurma değeri', 'Cash-out value')) : ''}
    ${v.suly ? duzSatir(`🟠 ${sulyMetni(v.suly)} Suly`, sayi.format(v.sulyDeger), t('Satış değeri', 'Sale value')) : ''}
    ${v.mulkler.map((m) => duzSatir(m.ad, sayi.format(m.adet), t('adet', 'owned')))}
    ${v.mulkler.length ? duzSatir(t('Mülklerin değeri', 'Property value'), sayi.format(v.mulkDeger), t('Satış değeri ve toplanmamış kira', 'Sale value and uncollected rent')) : ''}
    ${v.yatirim ? duzSatir(t(`📈 Yatırım · ${v.yatirim.risk}`, `📈 Investment · ${v.yatirim.risk}`), sayi.format(v.yatirim.miktar), t(`Bitiş ${tarih.format(v.yatirim.bitis)}`, `Ends ${tarih.format(v.yatirim.bitis)}`)) : ''}
    ${v.vergi ? duzSatir(t('🧾 Ödenen vergi', '🧾 Tax paid'), sayi.format(v.vergi), t('Kayıt başladığından beri', 'Since records began')) : ''}
  </section>`
}

function borcKarti(chatJid, v) {
  if (!v.kredi && !v.tefeci && !v.alacaklar.length) return ''
  return h`<section class="kart liste"><h2>${t('Borç ve alacak', 'Debts and receivables')}</h2>
    ${v.kredi ? duzSatir(t(`💳 Kredi${v.kredi.banka ? ` · ${v.kredi.banka}` : ''}`, `💳 Loan${v.kredi.banka ? ` · ${v.kredi.banka}` : ''}`), h`<span class="dusus">${sayi.format(v.kredi.borc)}</span>`, t(`Vade ${tarih.format(v.kredi.vade)}`, `Due ${tarih.format(v.kredi.vade)}`)) : ''}
    ${v.tefeci ? uyeSatiri(chatJid, v.tefeci.alacakli, v.tefeci.uye, t(`Tefeci borcu · vade ${tarih.format(v.tefeci.vade)}`, `Loan shark debt · due ${tarih.format(v.tefeci.vade)}`), h`<span class="dusus">${sayi.format(v.tefeci.borc)}</span>`) : ''}
    ${v.alacaklar.map((a) => uyeSatiri(chatJid, a.borclu, a.uye, t(`Alacak · vade ${tarih.format(a.vade)}`, `Receivable · due ${tarih.format(a.vade)}`), h`<span class="artis">${sayi.format(a.borc)}</span>`))}
  </section>`
}

export function kisiSayfasi(chatJid, k) {
  const gorunen = adi(k)
  const kazanilan = k.rozetler.filter((r) => r.kazanildi)
  const kumarNet = k.kumar ? k.kumar.won - k.kumar.lost : 0

  return kabuk(gorunen, h`
<section class="kahraman">
  ${avatar(k, 'buyuk')}
  <h2>${gorunen}</h2>
  <p>#${k.sira} / ${k.uyeSayisi}${k.unvan ? ` · ${k.unvan}` : ''}${k.sampiyonluk ? ` · 🏆 ${k.sampiyonluk}` : ''}</p>
  <div class="seviye">
    <span>${t(`Seviye ${k.ilerleme.level}`, `Level ${k.ilerleme.level}`)}</span>
    <progress value="${k.ilerleme.kazanilan}" max="${k.ilerleme.gereken}"></progress>
    <small>${t(`${sayi.format(k.ilerleme.gereken - k.ilerleme.kazanilan)} XP kaldı`, `${sayi.format(k.ilerleme.gereken - k.ilerleme.kazanilan)} XP to go`)}</small>
  </div>
  ${k.last_seen ? h`<small>${t(`Son görülme: ${tarih.format(k.last_seen)}`, `Last seen: ${tarih.format(k.last_seen)}`)}</small>` : ''}
</section>

<section class="kutular">
  ${kutu(t('Servet', 'Wealth'), sayi.format(k.servet), 'XP')}
  ${kutu(t('Mesaj', 'Messages'), sayi.format(k.messages))}
  ${kutu('Sticker', sayi.format(k.stickers))}
  ${kutu(t('Ses', 'Voice'), sayi.format(k.voices))}
  ${kutu(t('Günlük seri', 'Daily streak'), sayi.format(k.seri), t('gün', 'days'))}
  ${kutu(t('En aktif saat', 'Most active hour'), k.enAktifSaat === null ? '—' : `${k.enAktifSaat}:00`)}
</section>

<div class="ikili">
<div class="yan">
  <section class="kart"><h2>${t('Servet dağılımı', 'Wealth breakdown')}</h2>${servetCubugu(k)}</section>

  ${k.xpGecmisi.length >= 2 ? h`<section class="kart"><h2>${t('XP gelişimi', 'XP over time')}</h2>${cizgi(k.xpGecmisi, 'artis buyuk', { genislik: 240, yukseklik: 60 })}</section>` : ''}

  <section class="kart"><h2>${t('Son 30 gün', 'Last 30 days')}</h2>${gunGrafigi(k.gunlukMesaj)}</section>

  <section class="kart"><h2>${t('Saatlere göre aktivite', 'Activity by hour')}</h2>${saatGrafigi(k.saatler)}</section>

  ${k.kumar ? h`<section class="kart liste"><h2>${t('Kumar karnesi', 'Gambling record')}</h2>
    <div class="satir"><span class="ad"><strong>Net</strong><small>${t(`${sayi.format(k.kumar.games)} oyun`, `${sayi.format(k.kumar.games)} games`)}</small></span><span class="deger ${kumarNet >= 0 ? 'artis' : 'dusus'}">${kumarNet >= 0 ? '+' : '−'}${sayi.format(Math.abs(kumarNet))}</span></div>
    <div class="satir"><span class="ad"><strong>${t('Kazanılan', 'Won')}</strong></span><span class="deger">${sayi.format(k.kumar.won)}</span></div>
    <div class="satir"><span class="ad"><strong>${t('Kaybedilen', 'Lost')}</strong></span><span class="deger">${sayi.format(k.kumar.lost)}</span></div>
    ${k.kumarOyunlari.length ? h`<h3>${t('Oyunlar', 'Games')}</h3>${k.kumarOyunlari.map((o) => {
    const net = o.won - o.lost
    return duzSatir(o.oyun, h`<span class="${net >= 0 ? 'artis' : 'dusus'}">${net >= 0 ? '+' : '−'}${sayi.format(Math.abs(net))}</span>`, t(`${sayi.format(o.games)} oyun`, `${sayi.format(o.games)} games`))
  })}` : ''}
  </section>` : ''}
</div>

<div class="yan">
  ${hayatKarti(chatJid, k.hayat, k.varlik)}

  ${varlikKarti(k.varlik)}

  ${borcKarti(chatJid, k.varlik)}

  <section class="kart"><h2>${t('Rozetler ', 'Badges ')}<small>${kazanilan.length}/${k.rozetler.length}</small></h2>
    <div class="etiketler">${k.rozetler.map((r) => h`<span class="${r.kazanildi ? 'var' : 'yok'}" title="${r.aciklama}">${r.ad}</span>`)}</div>
  </section>

  ${k.hisseler.length ? h`<section class="kart liste"><h2>${t('Portföy', 'Portfolio')}</h2>${k.hisseler.map((p) => h`
    <div class="satir">
      <span class="ad"><strong>${p.ad}</strong><small>${t(`Maliyet ${sayi.format(p.maliyet)}`, `Cost ${sayi.format(p.maliyet)}`)}</small></span>
      <span class="deger">${sayi.format(p.deger)}<small class="${p.deger >= p.maliyet ? 'artis' : 'dusus'}">${p.deger >= p.maliyet ? '+' : '−'}${sayi.format(Math.abs(p.deger - p.maliyet))}</small></span>
    </div>`)}</section>` : ''}

  <section class="kart"><h2>${t('Kartlar', 'Cards')}</h2>${k.setler.map((s) => {
    const sahip = s.kartlar.filter((c) => c.adet).length
    return h`
    <h3>${s.ad} <small>${sahip}/${s.kartlar.length}</small></h3>
    <progress value="${sahip}" max="${s.kartlar.length}"></progress>
    <div class="etiketler">${s.kartlar.map((c) => h`<span class="${c.adet ? 'var' : 'yok'}">${c.ad}${c.adet > 1 ? ` ×${c.adet}` : ''}</span>`)}</div>`
  })}
  </section>
</div>
</div>`, { geri: grupLink(chatJid) })
}
