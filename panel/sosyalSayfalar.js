// Sosyal bölümün HTML'i (Faz 66). Değerler `h` ile kaçırılır: gönderi, yorum ve DM
// metnini üyeler yazar, hiçbiri ham HTML olarak sayfaya düşmemeli. Betik yalnızca
// /sosyal.js dosyasıdır; o yoksa da her form normal gönderilir.
import { readFileSync } from 'node:fs'
import { fnv1a } from '../lib/hash.js'
import { ANKET_AZAMI, ANKET_GUNLERI, cevrimiciMi, DURUM_AZAMI, DUZENLEME_MS, duzenlenebilir, ETKINLIK_METIN_AZAMI, METIN_AZAMI, SOHBET_AD_AZAMI, TEPKILER, yorumSayisi } from '../lib/sosyal.js'
import { MAKAMLAR } from '../lib/devlet.js'
import { NADIRLIK, nftBul } from '../lib/nft.js'
import { OYUN_ADI } from '../lib/wrapped.js'
import { RENKLER, rozetEmojisi } from '../lib/prestij.js'
import { ikon } from './ikonlar.js'
import { h, nftAdresi } from './sayfalar.js'
import { t, YEREL } from '../lib/dil.js'

const surum = (dosya) => fnv1a(readFileSync(new URL(dosya, import.meta.url), 'utf8'))
export const SOSYAL_SURUMU = `${surum('./sosyal.css')}-${surum('./sosyal-istemci.js')}`

const sayi = new Intl.NumberFormat(YEREL)
const tarih = new Intl.DateTimeFormat(YEREL, { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
const saatBicimi = new Intl.DateTimeFormat(YEREL, { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' })
const yuzde = new Intl.NumberFormat(YEREL, { style: 'percent', maximumFractionDigits: 0 })
const RENK = 8

const q = (chat) => `grup=${encodeURIComponent(chat)}`
export const sLink = (chat, yol = '', ek = {}) => `/s${yol}?${new URLSearchParams({ grup: chat, ...ek })}`
export const medyaLink = (chat, ad) => `/s/medya/${ad}?${q(chat)}`
const profilLink = (chat, jid) => sLink(chat, '/profil', { id: jid })

const yalinAd = (u) => u?.ad || (u?.jid ? t(`Üye ${u.jid.split('@')[0].slice(-4)}`, `Member ${u.jid.split('@')[0].slice(-4)}`) : t('Eski üye', 'Former member'))
// Coinle alınan rozet adın yanında yazılır (Faz 109); düz metindir, her yerde çalışır.
export const adi = (u) => (u?.rozet && rozetEmojisi(u.rozet) ? `${yalinAd(u)} ${rozetEmojisi(u.rozet)}` : yalinAd(u))
// Coinle alınan isim rengi CSS sınıfıdır (`renk-<kod>`), CSP satır içi stili engeller.
const isim = (u) => (u?.renk && RENKLER.some((r) => r.kod === u.renk) ? h`<span class="isim renk-${u.renk}">${adi(u)}</span>` : adi(u))

export function zamanYaz(ms, now = Date.now()) {
  const fark = Math.max(0, now - ms)
  if (fark < 60_000) return t('şimdi', 'now')
  if (fark < 3_600_000) return `${Math.floor(fark / 60_000)} dk`
  if (fark < 86_400_000) return `${Math.floor(fark / 3_600_000)} sa`
  if (fark < 2 * 86_400_000) return t('dün', 'yesterday')
  return tarih.format(ms)
}

export function avatar(chat, u, boyut = '') {
  if (u?.avatar) return h`<img class="av ${boyut}" src="${medyaLink(chat, u.avatar)}" alt="" loading="lazy">`
  const harf = [...(u?.ad || '?')][0].toLocaleUpperCase('tr')
  return h`<span class="av harf r${fnv1a(u?.jid || '') % RENK} ${boyut}" aria-hidden="true">${harf}</span>`
}

/** Son CEVRIMICI_MS içinde paneli açan kişinin avatarına yeşil nokta konur. */
export function avatarDurum(chat, u, boyut = '', now = Date.now()) {
  if (!cevrimiciMi(u, now)) return avatar(chat, u, boyut)
  return h`<span class="av-kap ${boyut}">${avatar(chat, u, boyut)}<i class="cevrimici" title="${t('Çevrimiçi', 'Online')}"></i></span>`
}

const BOT = { jid: '', ad: t('Grup Bülteni', 'Group Bulletin') }
const botAvatar = h`<span class="av bot" aria-hidden="true">✦</span>`

/**
 * Metindeki @etiketleri profile, adresleri bağlantıya çevirir. Kalan her parça `h` ile
 * kaçırılır. Adlar uzundan kısaya aranır ("@Ali Veli" önce).
 */
export function metinCiz(chat, metin, uyeler) {
  const adlar = uyeler.filter((u) => u.ad).sort((a, b) => b.ad.length - a.ad.length)
  const kacir = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const desen = new RegExp(`(https?://[^\\s<]+)|(?<![\\p{L}\\p{N}_&])#([\\p{L}\\p{N}_]{1,40})${adlar.length ? `|@(${adlar.map((u) => kacir(u.ad)).join('|')})` : ''}`, 'giu')
  const yazi = String(metin)
  const parcalar = []
  let son = 0
  for (const e of yazi.matchAll(desen)) {
    parcalar.push(yazi.slice(son, e.index))
    if (e[1]) {
      parcalar.push(h`<a href="${e[1]}" rel="noopener noreferrer nofollow" target="_blank">${e[1]}</a>`)
    } else if (e[2]) {
      parcalar.push(h`<a class="hashtag" href="${sLink(chat, '/etiket', { ad: e[2].toLocaleLowerCase('tr') })}">#${e[2]}</a>`)
    } else {
      const u = adlar.find((x) => x.ad.toLocaleLowerCase('tr') === e[3].toLocaleLowerCase('tr')) ?? adlar[0]
      parcalar.push(h`<a class="etiket" href="${profilLink(chat, u.jid)}">@${u.ad}</a>`)
    }
    son = e.index + e[0].length
  }
  parcalar.push(yazi.slice(son))
  return parcalar
}

// --- Kabuk ---------------------------------------------------------------

const rozetSayi = (n) => (n ? h`<span class="sayac">${n > 99 ? '99+' : n}</span>` : '')

/**
 * Masaüstünde üç sütun (menü, akış, yan kutular), telefonda üst çubuk + alt sekme.
 * @param {{ chat, ben, grupAdi, sayac, secili, sag?, cokGrup? }} c
 */
export function sosyalKabuk(baslik, icerik, c) {
  const { chat, ben, grupAdi, sayac, secili = '', sag = '', cokGrup = false, sorgu = '', tema = '', uyeAdlari = [] } = c
  const menu = (adres, anahtar, simge, ad, ek = '') =>
    h`<a href="${adres}"${secili === anahtar ? h` class="secili" aria-current="page"` : ''}><span class="ik">${ikon(simge)}</span><span class="ad">${ad}</span>${ek}</a>`
  return h`<!doctype html>
<html lang="tr"${tema ? h` data-tema="${tema}"` : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${tema ? h`<meta name="theme-color" content="${tema === 'koyu' ? '#1b2433' : '#3b5b98'}">` : h`<meta name="theme-color" content="#3b5b98" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#1b2433" media="(prefers-color-scheme: dark)">`}
<meta name="robots" content="noindex">
<meta name="apple-mobile-web-app-capable" content="yes">
<title>${baslik} · ${grupAdi || t('Grup', 'Group')}</title>
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/ikon-192.png">
<link rel="apple-touch-icon" href="/ikon-192.png">
<link rel="stylesheet" href="/sosyal.css?v=${SOSYAL_SURUMU}">
<script src="/sosyal.js?v=${SOSYAL_SURUMU}" defer></script>
</head>
<body class="sosyal" data-grup="${chat}" data-uyeler="${JSON.stringify(uyeAdlari)}">
<header class="ust-cubuk">
  <a class="marka" href="${sLink(chat)}"><span class="logo" aria-hidden="true">${[...(grupAdi || 'g')][0].toLocaleLowerCase('tr')}</span><span class="marka-ad">${(grupAdi || 'grup').toLocaleLowerCase('tr')}</span></a>
  <form class="ara-kutu" method="get" action="/s/ara" role="search">${gizliGrup(chat)}<input type="search" name="q" value="${secili === 'ara' ? sorgu : ''}" placeholder="${t('Kişi, #etiket ya da gönderi ara', 'Search people, #tags or posts')}" maxlength="80" aria-label="Ara"></form>
  <nav class="ust-ikonlar" aria-label="${t('Kısayollar', 'Shortcuts')}">
    <a href="${sLink(chat, '/ara')}" aria-label="Ara" class="ust-ik ara-ik${secili === 'ara' ? ' secili' : ''}">${ikon('ara')}</a>
    <a href="${sLink(chat, '/bildirim')}" aria-label="Bildirimler" class="ust-ik${secili === 'bildirim' ? ' secili' : ''}">${ikon('zil')}${rozetSayi(sayac.bildirim)}</a>
    <a href="${sLink(chat, '/mesaj')}" aria-label="${t('Mesajlar', 'Messages')}" class="ust-ik${secili === 'mesaj' ? ' secili' : ''}">${ikon('mesaj')}${rozetSayi(sayac.dm)}</a>
    <a href="${profilLink(chat, ben.jid)}" aria-label="Profilim" class="ust-ben">${avatar(chat, ben, 'kucuk')}</a>
  </nav>
</header>
<div class="duzen">
  <nav class="sol" aria-label="${t('Ana menü', 'Main menu')}">
    <a class="sol-ben" href="${profilLink(chat, ben.jid)}">${avatar(chat, ben)}<span><strong>${isim(ben)}</strong>${t(h`<small>Profili gör</small>`, h`<small>View profile</small>`)}</span></a>
    ${menu(sLink(chat), 'akis', 'ev', t('Haber kaynağı', 'News feed'))}
    ${menu(sLink(chat, '/ara'), 'ara', 'ara', 'Ara')}
    ${menu(sLink(chat, '/mesaj'), 'mesaj', 'mesaj', t('Mesajlar', 'Messages'), rozetSayi(sayac.dm))}
    ${menu(sLink(chat, '/bildirim'), 'bildirim', 'zil', 'Bildirimler', rozetSayi(sayac.bildirim))}
    ${menu(sLink(chat, '/arkadas'), 'arkadas', 'kisiler', t('Arkadaşlar', 'Friends'))}
    ${menu(sLink(chat, '/kaydedilen'), 'kaydedilen', 'kayit', 'Kaydedilenler')}
    ${menu(sLink(chat, '/ayar'), 'ayar', 'kalem', t('Profili düzenle', 'Edit profile'))}
    <form method="post" action="/s/tema" class="tema-form"><button name="tema" value="${tema === 'koyu' ? 'acik' : 'koyu'}"><span class="ik">${ikon(tema === 'koyu' ? 'gunes' : 'ay')}</span><span>${tema === 'koyu' ? t('Açık tema', 'Light theme') : t('Koyu tema', 'Dark theme')}</span></button></form>
    <h3>${t('Eğlence', 'Fun')}</h3>
    ${menu(`/oyun?${q(chat)}`, 'oyun', 'oyun', 'Oyunlar')}
    ${menu(`/oyun/coin?${q(chat)}`, 'coin', 'borsa', t('Coin borsası', 'Coin exchange'))}
    ${menu(`/oyun/suly?${q(chat)}`, 'suly', 'borsa', t('Suly borsası', 'Suly exchange'))}
    ${menu(`/oyun/sulymarket?${q(chat)}`, 'sulymarket', 'gozluk', 'SulyMarket')}
    ${cokGrup ? menu('/s', 'grup', 'degistir', t('Grubu değiştir', 'Switch group')) : ''}
    <form method="post" action="/cikis" class="cikis"><button>${ikon('cikis')}<span>${t('Çıkış yap', 'Log out')}</span></button></form>
  </nav>
  <main id="icerik">${izinSeridi}${icerik}</main>
  <aside class="sag">${sag}</aside>
</div>
<nav class="alt-sekme" aria-label="${t('Alt menü', 'Bottom menu')}">
  ${menu(sLink(chat), 'akis', 'ev', t('Akış', 'Feed'))}
  ${menu(sLink(chat, '/arkadas'), 'arkadas', 'kisiler', t('Arkadaşlar', 'Friends'))}
  ${menu(`${sLink(chat)}#paylas`, 'paylas', 'arti', t('Paylaş', 'Share'))}
  ${menu(sLink(chat, '/mesaj'), 'mesaj', 'mesaj', t('Mesajlar', 'Messages'), rozetSayi(sayac.dm))}
  ${menu(`/oyun?${q(chat)}`, 'oyun', 'oyun', 'Oyunlar')}
</nav>
</body>
</html>`.metin
}

/** Sağ sütun: gündem, son görülenler, grubun zirvesi. Mesaj içeriği yoktur, yalnızca son görülme. */
export function sagSutun(chat, uyeler, now = Date.now(), gundem = [], etkinlikler = []) {
  // Çevrimiçi olanlar başa: liste WhatsApp'taki son mesaja göre sıralı gelir.
  const aktif = [...uyeler].sort((a, b) => Number(cevrimiciMi(b, now)) - Number(cevrimiciMi(a, now))).slice(0, 8)
  const zirve = [...uyeler].sort((a, b) => b.xp - a.xp).slice(0, 5)
  const durumlar = uyeler.filter((u) => u.durum).slice(0, 6)
  return h`${durumlar.length ? h`<section class="kutu durumlar">
  <h2>${t('Şu an', 'Right now')}</h2>
  ${durumlar.map((u) => h`<a class="mini" href="${profilLink(chat, u.jid)}">${avatarDurum(chat, u, 'kucuk', now)}<span>${adi(u)}<small class="durum-metin">${u.durum}</small></span></a>`)}
</section>` : ''}
${etkinlikler.length ? h`<section class="kutu yaklasan">
  <h2>${t('Yaklaşan etkinlikler', 'Upcoming events')}</h2>
  ${etkinlikler.map((e) => h`<a class="mini etkinlik-mini" href="${sLink(chat, '/gonderi', { id: e.id })}">${takvimYapragi(e.zaman)}<span>${e.baslik}<small>${tarih.format(e.zaman)}${e.gelen ? t(` · ${e.gelen} kişi geliyor`, ` · ${e.gelen} going`) : ''}</small></span></a>`)}
</section>` : ''}
${gundem.length ? h`<section class="kutu gundem">
  <h2>${t('Gündem', 'Trending')}</h2>
  ${gundem.map((e) => h`<a class="mini" href="${sLink(chat, '/etiket', { ad: e.ad })}"><span>#${e.ad}</span><small>${t(`${e.sayi} kişi`, `${e.sayi} people`)}</small></a>`)}
</section>` : ''}
<section class="kutu">
  <h2>${t('Son görülenler', 'Recently seen')}</h2>
  ${aktif.map((u) => h`<a class="mini" href="${profilLink(chat, u.jid)}">${avatarDurum(chat, u, 'kucuk', now)}<span>${adi(u)}</span><small${cevrimiciMi(u, now) ? h` class="artis"` : ''}>${cevrimiciMi(u, now) ? t('çevrimiçi', 'online') : zamanYaz(u.last_seen, now)}</small></a>`)}
</section>
<section class="kutu">
  <h2>Grubun zirvesi</h2>
  ${zirve.map((u, i) => h`<a class="mini" href="${profilLink(chat, u.jid)}"><b class="sira">${i + 1}</b><span>${isim(u)}</span><small>${sayi.format(u.xp)} XP</small></a>`)}
</section>
<p class="dipnot">${t('Yalnızca grup üyelerine açık.', 'Open to group members only.')}</p>`
}

// --- Gönderi ---------------------------------------------------------------

const bul = (uyeler, jid) => uyeler.find((u) => u.jid === jid) ?? { jid, ad: '' }

/** Fotoğraf seçen alan: önizleme betikle gelir. */
const fotoAlani = (ad = 'foto', etiket = t('Fotoğraf', 'Photo')) =>
  h`<label class="foto-sec"><input type="file" name="${ad}" accept="image/*"><span>${ikon('foto')}${etiket ? h`<b>${etiket}</b>` : ''}</span></label>`

const gizliGrup = (chat) => h`<input type="hidden" name="grup" value="${chat}">`

export function paylasKutusu(chat, ben, { hedef = null, yer = '' } = {}) {
  const ipucu = hedef ? t(`${adi(hedef)} için bir şey yaz…`, `Write something for ${adi(hedef)}…`) : t('Aklından ne geçiyor?', "What's on your mind?")
  return h`<form class="kart paylas" id="paylas" method="post" action="/s/paylas" enctype="multipart/form-data">
  ${gizliGrup(chat)}
  ${hedef ? h`<input type="hidden" name="hedef" value="${hedef.jid}">` : ''}
  <input type="hidden" name="don" value="${yer}">
  <div class="paylas-ust">${avatar(chat, ben)}<textarea name="metin" rows="2" maxlength="2000" placeholder="${ipucu}"></textarea></div>
  <div class="onizleme" hidden></div>
  <div class="paylas-alt">${fotoAlani()}
  ${hedef ? '' : h`<details class="anket-ac"><summary>${ikon('anket')}${t(h`<b>Anket</b>`, h`<b>Poll</b>`)}</summary>
    <div class="anket-girdi">
      ${Array.from({ length: ANKET_AZAMI }, (_, i) => h`<input name="secenek${i + 1}" maxlength="80" placeholder="${i < 2 ? t(`${i + 1}. seçenek`, `Option ${i + 1}`) : t(`${i + 1}. seçenek (isteğe bağlı)`, `Option ${i + 1} (optional)`)}" autocomplete="off">`)}
      ${t(h`<label>Süre <select`, h`<label>Duration <select`)} name="sure">${ANKET_GUNLERI.map((g) => h`<option value="${g}">${t(`${g} gün`, `${g} days`)}</option>`)}</select></label>
      <small class="soluk">${t('Metin kutusuna yazdığın, anketin sorusu olur.', 'What you write in the text box becomes the poll question.')}</small>
    </div>
  </details>`}
  ${hedef ? '' : h`<details class="anket-ac etkinlik-ac"><summary>${ikon('takvim')}${t(h`<b>Etkinlik</b>`, h`<b>Event</b>`)}</summary>
    <div class="anket-girdi">
      <input name="etkinlik_baslik" maxlength="${ETKINLIK_METIN_AZAMI}" placeholder="${t('Etkinliğin adı (halı saha, doğum günü…)', 'Event name (football, birthday…)')}" autocomplete="off">
      <div class="yan-yana"><input type="date" name="etkinlik_tarih" aria-label="Tarih"><input type="time" name="etkinlik_saat" value="20:00" aria-label="Saat"></div>
      <input name="etkinlik_yer" maxlength="${ETKINLIK_METIN_AZAMI}" placeholder="${t('Yer (isteğe bağlı)', 'Place (optional)')}" autocomplete="off">
      <small class="soluk">"${t('Geliyorum" ya da "Belki" diyenlere başlamadan 1 saat önce bildirim gider.', 'People who say "Going" or "Maybe" get a reminder 1 hour before it starts.')}</small>
    </div>
  </details>`}
  <button class="birincil paylas-dugme">${t('Paylaş', 'Share')}</button></div>
</form>`
}

const AY_KISA = new Intl.DateTimeFormat(YEREL, { timeZone: 'Europe/Istanbul', month: 'short' })
const GUN_SAYI = new Intl.DateTimeFormat(YEREL, { timeZone: 'Europe/Istanbul', day: 'numeric' })
const GUN_AD = new Intl.DateTimeFormat(YEREL, { timeZone: 'Europe/Istanbul', weekday: 'long' })
const takvimYapragi = (ms) => h`<span class="takvim" aria-hidden="true"><small>${AY_KISA.format(ms)}</small><b>${GUN_SAYI.format(ms)}</b></span>`
const KATILIM_DUGME = [['evet', t('✓ Geliyorum', '✓ Going')], ['belki', t('? Belki', '? Maybe')], ['hayir', t('✕ Gelemem', "✕ Can't go")]]
const KATILIM_AD = { evet: 'Geliyor', belki: 'Belki', hayir: 'Gelemiyor' }

/** Etkinlik kartı: takvim yaprağı, katılım düğmeleri, kimin geldiği. Aynı düğme ikinci kez basılınca seçim kalkar. */
export function etkinlikCiz(chat, g, uyeler, now = Date.now()) {
  const e = g.etkinlik
  const sayilar = KATILIM_DUGME.map(([k]) => e.katilim[k].length)
  return h`<form class="etkinlik${e.gecti ? ' gecti' : ''}" method="post" action="/s/etkinlik">${gizliGrup(chat)}<input type="hidden" name="id" value="${g.id}">
  <div class="etkinlik-ust">${takvimYapragi(e.zaman)}
    <div><strong>${e.baslik}</strong>
      <small>${GUN_AD.format(e.zaman)}, ${tarih.format(e.zaman)}${e.yer ? ` · 📍 ${e.yer}` : ''}</small>
      <small class="soluk">${e.gecti ? t('Etkinlik geçti', 'Event is over') : kalanYaz(e.zaman - now)}</small></div>
  </div>
  ${e.gecti ? '' : h`<div class="katilim">${KATILIM_DUGME.map(([k, ad], i) => h`<button name="durum" value="${k}" class="${e.benim === k ? 'secili' : ''}">${ad}${sayilar[i] ? h` <b>${sayilar[i]}</b>` : ''}</button>`)}</div>`}
  ${sayilar.some(Boolean) ? h`<details class="anket-kim">${t(h`<summary>Kim geliyor</summary>`, h`<summary>Who is going</summary>`)}
    ${KATILIM_DUGME.filter(([k]) => e.katilim[k].length).map(([k]) => h`<p><strong>${KATILIM_AD[k]}:</strong> ${e.katilim[k].map((j) => adi(bul(uyeler, j))).join(', ')}</p>`)}
  </details>` : ''}
</form>`
}

function kalanYaz(ms) {
  const saat = Math.ceil(ms / 3_600_000)
  return saat >= 24 ? t(`${Math.ceil(saat / 24)} gün kaldı`, `${Math.ceil(saat / 24)} days left`) : saat > 1 ? t(`${saat} saat kaldı`, `${saat} hours left`) : t('son saat', 'last hour')
}

/** Anket: oy verilmeden seçenekler düğmedir; oy verince ya da bitince sonuç ve oy verenler görünür. */
export function anketCiz(chat, g, uyeler, now = Date.now()) {
  const a = g.anket
  const sonucGorunur = a.bitti || a.benim >= 0
  const enCok = Math.max(...a.secenekler.map((x) => x.oy))
  return h`<form class="anket${sonucGorunur ? ' sonuclu' : ''}" method="post" action="/s/anket-oy">${gizliGrup(chat)}<input type="hidden" name="id" value="${g.id}">
  ${a.secenekler.map((x, i) => {
    const yuzde = a.toplam ? Math.round((x.oy / a.toplam) * 100) : 0
    const sinif = `anket-secenek${i === a.benim ? ' benim' : ''}${sonucGorunur && x.oy && x.oy === enCok ? ' onde' : ''}`
    return h`<button name="secim" value="${i}" class="${sinif}"${a.bitti ? ' disabled' : ''}>
      <span class="anket-metin">${x.metin}${i === a.benim ? ' ✓' : ''}</span>
      ${sonucGorunur ? h`<span class="anket-yuzde">%${yuzde}</span><progress max="100" value="${yuzde}"></progress>` : ''}
    </button>`
  })}
  <p class="anket-alt">${a.toplam} oy · ${a.bitti ? t('Sona erdi', 'Ended') : kalanYaz(a.bitis - now)}${!a.bitti && a.benim >= 0 ? t(' · oyunu değiştirebilirsin', ' · you can change your vote') : ''}</p>
  ${sonucGorunur && a.toplam ? h`<details class="anket-kim"><summary>Kim neye oy verdi</summary>
    ${a.secenekler.filter((x) => x.oy).map((x) => h`<p><strong>${x.metin}:</strong> ${x.verenler.map((j) => adi(bul(uyeler, j))).join(', ')}</p>`)}
  </details>` : ''}
</form>`
}

/** Yorumun altındaki tepki düğmesi ve seçici; gönderi tepkisiyle aynı kural. */
function yorumTepkiFormu(chat, y) {
  return h`<form method="post" action="/s/yorum-tepki" class="yorum-tepki">${gizliGrup(chat)}<input type="hidden" name="id" value="${y.id}">
    <button name="tepki" value="${y.benimTepkim || '❤️'}" class="baglanti${y.benimTepkim ? ' acik' : ''}">${y.benimTepkim ? t(`${y.benimTepkim} Tepki`, `${y.benimTepkim} Reaction`) : t('Beğen', 'Like')}</button>
    <details class="tepki-sec"><summary aria-label="${t('Tepki seç', 'Pick a reaction')}">${ikon('gulumse')}</summary>
      <div class="tepki-liste">${TEPKILER.map((e) => h`<button name="tepki" value="${e}"${e === y.benimTepkim ? h` class="secili"` : ''}>${e}</button>`)}</div>
    </details>
  </form>`
}

/** Tek yorum ya da yanıt: balon, tepki özeti, Beğen, Yanıtla, sil. */
function tekYorum(chat, g, y, uyeler, ben, now) {
  const u = bul(uyeler, y.user_jid)
  const silebilir = y.user_jid === ben.jid || g.user_jid === ben.jid
  // Yanıta yanıt verilince yanıtlanan etiketlenir: tek seviyede kime yazıldığı belli olsun.
  const onEk = y.yanit_id && y.user_jid !== ben.jid ? `@${adi(u)} ` : ''
  return h`<div class="yorum" id="c${y.id}">${avatar(chat, u, 'kucuk')}<div class="yorum-govde">
    <div class="balon"><a href="${profilLink(chat, u.jid)}"><strong>${isim(u)}</strong></a> ${metinCiz(chat, y.metin, uyeler)}
      ${y.begeni ? h`<span class="yorum-ozet" title="${y.tepkiler.map((e) => `${e.tepki} ${e.n}`).join('  ')}">${y.tepkiler.slice(0, 3).map((e) => e.tepki).join('')}${y.begeni > 1 ? ` ${y.begeni}` : ''}</span>` : ''}</div>
    <div class="yorum-alt">
      ${yorumTepkiFormu(chat, y)}
      <details class="yanit-ac"><summary class="baglanti">${t('Yanıtla', 'Reply')}</summary>
        <form class="yanit-yaz" method="post" action="/s/yorum">${gizliGrup(chat)}<input type="hidden" name="id" value="${g.id}"><input type="hidden" name="yanit" value="${y.id}">
          <input name="metin" maxlength="500" value="${onEk}" placeholder="${t(`${adi(u)} adlı kişiye yanıt…`, `Reply to ${adi(u)}…`)}" autocomplete="off" required><button class="birincil">${t('Gönder', 'Send')}</button></form>
      </details>
      <small>${zamanYaz(y.zaman, now)}</small>
      ${silebilir ? h`<form method="post" action="/s/yorum-sil" class="satir-ici">${gizliGrup(chat)}<input type="hidden" name="id" value="${y.id}"><button class="baglanti">${t('Sil', 'Delete')}</button></form>` : ''}
    </div>
  </div></div>`
}

/** Ana yorum ve yanıtları; betik bu dalı olduğu gibi yeniler. */
export function yorumCiz(chat, g, y, uyeler, ben, now = Date.now()) {
  return h`<li class="yorum-dal" data-ana="${y.id}">${tekYorum(chat, g, y, uyeler, ben, now)}
  ${y.yanitlar.length ? h`<ul class="yanitlar">${y.yanitlar.map((x) => h`<li>${tekYorum(chat, g, x, uyeler, ben, now)}</li>`)}</ul>` : ''}</li>`
}

function yorumlarCiz(chat, g, uyeler, ben, now) {
  return h`<ul class="yorumlar">${g.yorumlar.map((y) => yorumCiz(chat, g, y, uyeler, ben, now))}</ul>
  <form class="yorum-yaz" id="y${g.id}" method="post" action="/s/yorum">
    ${gizliGrup(chat)}<input type="hidden" name="id" value="${g.id}">
    ${avatar(chat, ben, 'kucuk')}<input name="metin" maxlength="500" placeholder="Yorum yaz…" autocomplete="off" required>
  </form>`
}

/** Alıntılanan gönderinin küçük kartı. */
function alintiKarti(chat, a, uyeler, now) {
  if (!a || a.silindi) return h`<div class="alinti silik">${t('Bu gönderi silinmiş.', 'This post was deleted.')}</div>`
  const yazan = a.user_jid ? bul(uyeler, a.user_jid) : BOT
  return h`<a class="alinti" href="${sLink(chat, '/gonderi', { id: a.id })}">
    <span class="alinti-kim">${a.user_jid ? avatar(chat, yazan, 'mini') : ''}<strong>${isim(yazan)}</strong> <small>${zamanYaz(a.zaman, now)}</small></span>
    ${a.metin ? h`<span class="alinti-metin">${a.metin}</span>` : ''}
    ${a.medya ? h`<img src="${medyaLink(chat, a.medya)}" alt="" loading="lazy">` : ''}
  </a>`
}

/** Tepki özeti, tepki seçici, paylaş, alıntıla. Betik bu bölümü olduğu gibi yeniler. */
const KISA = new Intl.NumberFormat(YEREL, { notation: 'compact', maximumFractionDigits: 1 })
// "1 B" okunmuyordu: milyonun altı tam yazılır, üstü kısaltılır ("2,5 Mn").
const BAHSIS_YAZ = { format: (n) => (n < 1_000_000 ? sayi.format(n) : KISA.format(n)) }

/** Bahşiş seçici: kendi gönderisine ve bülten gönderisine çıkmaz. Tutarlar kurla ölçeklidir (`ben.tutarlar`). */
function bahsisSecici(chat, g, ben) {
  if (!g.user_jid || !ben?.jid || g.user_jid === ben.jid) return ''
  return h`<details class="bahsis-sec"><summary class="eylem-dugme">${ikon('kahve')}<span class="etk">${t('Bahşiş', 'Tip')}</span></summary>
    <form method="post" action="/s/bahsis" class="bahsis-form">${gizliGrup(chat)}<input type="hidden" name="id" value="${g.id}">
      <div class="bahsis-hazir">${(ben.tutarlar ?? []).map((n) => h`<button name="miktar" value="${n}">☕ ${BAHSIS_YAZ.format(n)}</button>`)}</div>
      <div class="bahsis-ozel"><input name="ozel" inputmode="numeric" maxlength="20" placeholder="${t('Başka tutar', 'Other amount')}" autocomplete="off"><button class="birincil">${t('Gönder', 'Send')}</button></div>
      <small class="soluk">${t('XP cüzdanından gider, .devret kuralları geçerli.', 'Paid from your XP wallet, .give rules apply.')}</small>
    </form>
  </details>`
}

export function eylemCubugu(chat, g, ben = null) {
  const ozet = g.tepkiler.slice(0, 3).map((e) => e.tepki).join('')
  const ana = g.benimTepkim || '❤️'
  const bahsis = g.bahsis?.adet ? t(`☕ ${g.bahsis.adet} bahşiş · ${sayi.format(g.bahsis.toplam)} XP`, `☕ ${g.bahsis.adet} tips · ${sayi.format(g.bahsis.toplam)} XP`) : ''
  const sag = [yorumSayisi(g) ? t(`${yorumSayisi(g)} yorum`, `${yorumSayisi(g)} comments`) : '', g.paylasim ? t(`${g.paylasim} paylaşım`, `${g.paylasim} shares`) : '', bahsis].filter(Boolean).join(' · ')
  return h`<div class="eylem" data-gonderi="${g.id}">
  <div class="sayilar">
    ${g.begeni ? h`<span class="tepki-ozet" title="${g.tepkiler.map((e) => `${e.tepki} ${e.n}`).join('  ')}">${ozet} ${g.begeni}</span>` : h`<span></span>`}
    <span>${sag}</span>
  </div>
  <div class="dugmeler">
    <form method="post" action="/s/begen" class="tepki-form">${gizliGrup(chat)}<input type="hidden" name="id" value="${g.id}">
      <button name="tepki" value="${ana}" class="tepki-ana${g.benimTepkim ? ' acik' : ''}" aria-pressed="${g.benimTepkim ? 'true' : 'false'}">${g.benimTepkim ? h`<span class="emoji">${g.benimTepkim}</span><span class="etk">${t('Tepki', 'Reaction')}</span>` : h`<span class="emoji soluk-emoji">${ikon('kalp')}</span><span class="etk">${t('Beğen', 'Like')}</span>`}</button>
      <details class="tepki-sec"><summary aria-label="${t('Tepki seç', 'Pick a reaction')}">${ikon('gulumse')}</summary>
        <div class="tepki-liste">${TEPKILER.map((e) => h`<button name="tepki" value="${e}"${e === g.benimTepkim ? h` class="secili"` : ''}>${e}</button>`)}</div>
      </details>
    </form>
    <a class="eylem-dugme yorum-ac" href="${sLink(chat, '/gonderi', { id: g.id })}#y${g.id}">${ikon('yorum')}<span class="etk">Yorum</span></a>
    <form method="post" action="/s/paylas" class="paylas-form">${gizliGrup(chat)}<input type="hidden" name="alinti" value="${g.id}">
      <button class="eylem-dugme${g.paylastim ? ' acik' : ''}" aria-pressed="${g.paylastim ? 'true' : 'false'}">${ikon('paylas')}<span class="etk">${g.paylastim ? t('Paylaştın', 'Shared') : t('Paylaş', 'Share')}</span></button></form>
    <a class="eylem-dugme" href="${sLink(chat, '/alinti', { id: g.id })}">${ikon('alinti')}<span class="etk">${t('Alıntıla', 'Quote')}</span></a>
    ${bahsisSecici(chat, g, ben)}
  </div>
</div>`
}

/** Gönderinin ⋯ menüsü: kaydet, sabitle, düzenle, sil. Betik gerekmez (`<details>`). */
function gonderiMenusu(chat, g, ben, now, silebilir) {
  const kendi = g.user_jid && g.user_jid === ben.jid
  const form = (yol, yazi) => h`<form method="post" action="${yol}">${gizliGrup(chat)}<input type="hidden" name="id" value="${g.id}"><button>${yazi}</button></form>`
  return h`<details class="gonderi-menu"><summary aria-label="${t('Gönderi menüsü', 'Post menu')}">⋯</summary><div class="menu-liste">
    ${form('/s/kaydet', h`${ikon('kayit')}${g.kaydettim ? t('Kaydı kaldır', 'Unsave') : t('Kaydet', 'Save')}`)}
    ${kendi ? form('/s/sabitle', h`${ikon('pin')}${ben.sabit === g.id ? t('Sabitlemeyi kaldır', 'Unpin') : t('Profilde sabitle', 'Pin to profile')}`) : ''}
    ${duzenlenebilir(g, ben.jid, now) ? h`<a href="${sLink(chat, '/duzenle', { id: g.id })}">${ikon('kalem')}${t('Düzenle', 'Edit')}</a>` : ''}
    ${silebilir ? h`<form method="post" action="/s/sil" class="sil">${gizliGrup(chat)}<input type="hidden" name="id" value="${g.id}"><button class="tehlike">${ikon('sil')}Sil</button></form>` : ''}
  </div></details>`
}

/** Kumarhanede paylaşılan büyük kazanç (Faz 72); rakamları sunucu yazdı, sayfadan gelmedi. */
function vurgunKarti(v) {
  return h`<div class="vurgun-kart">
    <span class="vk-oyun">🎰 ${OYUN_ADI[v.oyun] ?? v.oyun}</span>
    <strong class="vk-kat">${String(v.carpan).replace('.', ',')}x</strong>
    <span class="vk-kazanc">+${sayi.format(v.kazanc)} XP</span>
    <small>${sayi.format(v.bahis)} XP bahisle</small>
  </div>`
}

function govde(chat, g, uyeler, ben, now, { ustNot = '', silinebilir = true } = {}) {
  const bot = !g.user_jid
  const yazan = bot ? BOT : bul(uyeler, g.user_jid)
  const hedef = g.hedef_jid ? bul(uyeler, g.hedef_jid) : null
  const silebilir = silinebilir && !bot && (g.user_jid === ben.jid || g.hedef_jid === ben.jid)
  return h`${ustNot}
  ${g.haftanin ? h`<p class="hafta-serit">${t('🏆 Haftanın gönderisi', '🏆 Post of the week')}${g.haftanin.xp ? t(` · +${sayi.format(g.haftanin.xp)} XP ödül`, ` · +${sayi.format(g.haftanin.xp)} XP reward`) : ''}</p>` : ''}
  <header>
    ${bot ? botAvatar : h`<a href="${profilLink(chat, yazan.jid)}">${avatar(chat, yazan)}</a>`}
    <div class="kim">
      ${bot ? h`<strong>${BOT.ad}</strong>` : h`<a href="${profilLink(chat, yazan.jid)}"><strong>${isim(yazan)}</strong></a>`}
      ${hedef ? h` <span class="ok">▸</span> <a href="${profilLink(chat, hedef.jid)}"><strong>${isim(hedef)}</strong></a>` : ''}
      <a class="zaman" href="${sLink(chat, '/gonderi', { id: g.id })}">${zamanYaz(g.zaman, now)}</a>${g.duzenlendi ? h`<span class="duzenlendi" title="${tarih.format(g.duzenlendi)}">${t(' · düzenlendi', ' · edited')}</span>` : ''}
      ${g.kaynak ? h`<span class="kaynak">· WhatsApp'tan${g.kaynak !== g.user_jid ? h` · yazan <a href="${profilLink(chat, g.kaynak)}">${adi(bul(uyeler, g.kaynak))}</a>` : ''}</span>` : ''}
    </div>
    ${gonderiMenusu(chat, g, ben, now, silebilir)}
  </header>
  ${g.metin ? h`<p class="metin">${metinCiz(chat, g.metin, uyeler)}</p>` : ''}
  ${g.medya ? h`<a class="gorsel" href="${medyaLink(chat, g.medya)}"><img src="${medyaLink(chat, g.medya)}" alt="" loading="lazy"></a>` : ''}
  ${g.vurgunVeri ? vurgunKarti(g.vurgunVeri) : ''}
  ${g.anket ? anketCiz(chat, g, uyeler, now) : ''}
  ${g.etkinlik ? etkinlikCiz(chat, g, uyeler, now) : ''}
  ${g.alinti_id ? alintiKarti(chat, g.alinti, uyeler, now) : ''}
  ${eylemCubugu(chat, g, ben)}
  ${yorumlarCiz(chat, g, uyeler, ben, now)}`
}

export function gonderiCiz(chat, g, uyeler, ben, now = Date.now()) {
  const duzPaylasim = g.alinti_id && !g.metin && !g.medya
  if (duzPaylasim && g.alinti && !g.alinti.silindi) {
    const paylasan = bul(uyeler, g.user_jid)
    const not = h`<p class="ust-not">↻ <a href="${profilLink(chat, paylasan.jid)}">${g.user_jid === ben.jid ? t('Sen', 'You') : adi(paylasan)}</a> ${t('paylaştı', 'shared')} · ${zamanYaz(g.zaman, now)}</p>`
    return h`<article class="kart gonderi paylasim" id="g${g.id}" data-id="${g.id}">${govde(chat, g.alinti, uyeler, ben, now, { ustNot: not, silinebilir: false })}</article>`
  }
  return h`<article class="kart gonderi${g.user_jid ? '' : ' bot-gonderi'}" id="g${g.id}" data-id="${g.id}">${govde(chat, g, uyeler, ben, now)}</article>`
}

function hikayeSeridi(chat, ben, hk, uyeler) {
  const kendi = h`<form class="hikaye-ekle" method="post" action="/s/hikaye-yaz" enctype="multipart/form-data">
    ${gizliGrup(chat)}
    <label class="hikaye">${avatar(chat, ben)}<span class="arti">${ikon('arti')}</span><input type="file" name="foto" accept="image/*" class="hemen-gonder"><small>Hikâye ekle</small></label>
    <button class="gizli-gonder">${t('Yükle', 'Install')}</button>
  </form>`
  const benimKi = hk.benim.length
    ? h`<a class="hikaye benim" href="${sLink(chat, '/hikaye', { id: hk.benim[0].id })}">${avatar(chat, ben)}<small>Seninki · ${hk.benim.length}</small></a>`
    : ''
  return h`<section class="hikayeler" aria-label="Hikâyeler">${kendi}${benimKi}${hk.kisiler.map((k) => {
    const u = bul(uyeler, k.jid)
    return h`<a class="hikaye yeni" href="${sLink(chat, '/hikaye', { id: k.liste[0].id })}">${avatar(chat, u)}<small>${adi(u)}</small></a>`
  })}</section>`
}

const serit = (bildirim) => (bildirim ? h`<p class="bildirim-serit${bildirim.hata ? ' hata' : ''}" role="status">${bildirim.metin}</p>` : '')

/** Akış listesi ve sonraki sayfanın bağlantısı; betik bağlantıyı kaydırınca kendisi yükler. */
const okunduCizgisi = h`<div class="okundu-cizgi" role="separator"><span>Buraya kadar okudun</span></div>`

/**
 * Akış listesi ve sonraki sayfanın bağlantısı; betik bağlantıyı kaydırınca kendisi yükler.
 * `okunan`: önceki ziyarette görülen en yeni gönderi; çizgi onun üstüne çizilir, en üstteyse çizilmez.
 */
export function gonderiListesi({ chat, ben, gonderiler, uyeler, now = Date.now(), yol = '', ek = {}, okunan = 0, bosMetin = t('Henüz kimse bir şey paylaşmadı. İlk sen yaz.', 'Nobody has posted yet. Be the first.') }) {
  const son = gonderiler.at(-1)
  const cizgi = okunan ? gonderiler.findIndex((g) => g.id <= okunan) : -1
  return h`<div class="akis" data-ilk="${gonderiler[0]?.id ?? 0}">${gonderiler.length ? gonderiler.map((g, i) => h`${i > 0 && i === cizgi ? okunduCizgisi : ''}${gonderiCiz(chat, g, uyeler, ben, now)}`) : h`<p class="kart bos">${bosMetin}</p>`}</div>
${son && gonderiler.length >= 20 ? h`<a class="daha" href="${sLink(chat, yol, { ...ek, once: son.id })}">${t('Daha eski gönderiler', 'Older posts')}</a>` : ''}`
}

export function akisSayfasi({ chat, ben, gonderiler, uyeler, hikayeler: hk, bildirim, okunan = 0, now = Date.now() }) {
  return h`${serit(bildirim)}
${hikayeSeridi(chat, ben, hk, uyeler)}
${paylasKutusu(chat, ben)}
<a class="yeni-gonderi" href="${sLink(chat)}" hidden>${t('Yeni gönderiler var ↑', 'New posts ↑')}</a>
${gonderiListesi({ chat, ben, gonderiler, uyeler, now, okunan })}`
}

export function kaydedilenSayfasi({ chat, ben, gonderiler, uyeler, bildirim = null, now = Date.now() }) {
  return h`${serit(bildirim)}<section class="kart etiket-bas"><h1>${ikon('kayit')}${t(h` Kaydedilenler</h1>`, h` Saved</h1>`)}<p class="soluk">${t('Yalnızca sen görürsün. Gönderinin ⋯ menüsünden kaydedilir.', 'Only you can see these. Save posts from their ⋯ menu.')}</p></section>
${gonderiler.length ? gonderiler.map((g) => gonderiCiz(chat, g, uyeler, ben, now)) : h`<p class="kart bos">${t('Henüz bir şey kaydetmedin.', 'You have not saved anything yet.')}</p>`}`
}

export function duzenleSayfasi({ chat, gonderi, bildirim = null, now = Date.now() }) {
  if (!gonderi) return h`<p class="kart bos">${t('Bu gönderi silinmiş.', 'This post was deleted.')}</p>`
  const kalan = Math.max(0, Math.ceil((gonderi.zaman + DUZENLEME_MS - now) / 60_000))
  return h`${serit(bildirim)}<form class="kart paylas duzenle" method="post" action="/s/duzenle">
  ${gizliGrup(chat)}<input type="hidden" name="id" value="${gonderi.id}">
  <h2>${t('Gönderiyi düzenle ', 'Edit post ')}<small class="soluk">${t(`${kalan} dk kaldı`, `${kalan} min left`)}</small></h2>
  <textarea name="metin" rows="5" maxlength="${METIN_AZAMI}">${gonderi.metin}</textarea>
  <p class="soluk">${t('Fotoğraf, anket ve etkinlik değişmez. Gönderide "düzenlendi" yazar.', 'Photos, polls and events cannot change. The post will say "edited".')}</p>
  <div class="paylas-alt"><a href="${sLink(chat, '/gonderi', { id: gonderi.id })}">${t('Vazgeç', 'Cancel')}</a><button class="birincil">${t('Kaydet', 'Save')}</button></div>
</form>`
}

export function etiketSayfasi({ chat, ben, etiket, gonderiler, uyeler, now = Date.now() }) {
  return h`<section class="kart etiket-bas"><h1>#${etiket}</h1><p class="soluk">${t('Bu etiketi kullanan gönderiler', 'Posts using this tag')}</p></section>
${gonderiListesi({ chat, ben, gonderiler, uyeler, now, yol: '/etiket', ek: { ad: etiket }, bosMetin: t('Bu etiketle henüz gönderi yok.', 'No posts with this tag yet.') })}`
}

export function alintiSayfasi({ chat, ben, gonderi, uyeler, now = Date.now() }) {
  if (!gonderi) return h`<p class="kart bos">${t('Bu gönderi silinmiş.', 'This post was deleted.')}</p>`
  return h`<form class="kart paylas" method="post" action="/s/paylas" enctype="multipart/form-data">
  ${gizliGrup(chat)}<input type="hidden" name="alinti" value="${gonderi.id}">
  <h2>${t('Alıntıla', 'Quote')}</h2>
  <div class="paylas-ust">${avatar(chat, ben)}<textarea name="metin" rows="3" maxlength="2000" placeholder="${t('Ne düşünüyorsun?', 'What\'s on your mind?')}" required></textarea></div>
  ${alintiKarti(chat, gonderi, uyeler, now)}
  <div class="paylas-alt"><a href="${sLink(chat)}">${t('Vazgeç', 'Cancel')}</a><button class="birincil">${t('Paylaş', 'Share')}</button></div>
</form>`
}

export function tekGonderiSayfasi({ chat, ben, gonderi, uyeler, now = Date.now() }) {
  return gonderi ? gonderiCiz(chat, gonderi, uyeler, ben, now) : h`<p class="kart bos">${t('Bu gönderi silinmiş.', 'This post was deleted.')}</p>`
}

// --- Profil ----------------------------------------------------------------

const ist = (etiket, deger) => h`<div class="ist"><strong>${deger}</strong><small>${etiket}</small></div>`

const makamAdi = (kod) => MAKAMLAR.find((m) => m.kod === kod)?.ad ?? kod

/** Unvan, makam, meslek, eş, çete, pet: WhatsApp'taki hayatın profildeki vitrini. Boşsa çizilmez. */
function vitrinKarti(chat, v, uyeler) {
  if (!v) return ''
  const satirlar = [
    v.unvan && ['🏷️', 'Unvan', v.unvan],
    v.yildiz && ['⭐', t('Devir zengini', 'Era tycoon'), t(`${v.yildiz}. devirde ilk üçte`, `Top three in era ${v.yildiz}`)],
    v.sampiyon && ['🏆', t('Sezon şampiyonu', 'Season champion'), t(`${v.sampiyon} kez`, `${v.sampiyon} times`)],
    // MAKAMLAR'daki ad emojiyle başlar ("🏛️ Başkan"): emoji simge sütununa geçer.
    ...v.makamlar.map((m) => {
      const [simge, ...ad] = makamAdi(m).split(' ')
      return [simge, 'Makam', ad.join(' ')]
    }),
    v.meslek && ['💼', 'Meslek', v.meslek],
    v.es && ['💍', 'Evli', h`<a href="${profilLink(chat, v.es)}">${adi(bul(uyeler, v.es))}</a>`],
    v.cete && ['🕶️', t('Çete', 'Gang'), v.cete],
    v.pet && [v.pet.emoji, v.pet.tur, v.pet.ad],
    v.hapis && ['⛓️', t('Durum', 'Status'), t('Hapiste', 'In jail')],
  ].filter(Boolean)
  const nftler = (v.nftler ?? []).map(nftBul).filter(Boolean)
  if (!satirlar.length && !nftler.length) return ''
  return h`<section class="kart vitrin"><h2>${t('Vitrin ', 'Showcase ')}${t(h`<small>WhatsApp'taki hayatı</small>`, h`<small>Life on WhatsApp</small>`)}</h2>
  <ul>${satirlar.map(([simge, ad, deger]) => h`<li><span class="vt-simge" aria-hidden="true">${simge}</span><span><small>${ad}</small><strong>${deger}</strong></span></li>`)}</ul>
  ${nftler.length ? h`<h3>NFT koleksiyonu <small>${nftler.length} mahluk</small></h3><ul class="nft-vitrin">${nftler.map((n) => h`<li class="n-${n.sinif}"><img src="${nftAdresi(n.no)}" alt="" width="320" height="320" loading="lazy"><strong>${n.ad}</strong><small>#${n.no} · ${NADIRLIK[n.sinif].ad.slice(2).trim()}</small></li>`)}</ul>` : ''}</section>`
}

export function profilSayfasi({ chat, ben, kisi, profil, stats, seviye, rozetler, wrapped: w, gonderiler, uyeler, bildirim, vitrin = null, sabitGonderi = null, kayitSayisi = 0, now = Date.now() }) {
  const kendim = kisi.jid === ben.jid
  const kim = { ...kisi, avatar: profil.avatar }
  const liste = sabitGonderi ? gonderiler.filter((g) => g.id !== sabitGonderi.id) : gonderiler
  return h`${serit(bildirim)}
<section class="kart profil-bas">
  <div class="kapak r${fnv1a(kisi.jid) % RENK}">${profil.kapak ? h`<img src="${medyaLink(chat, profil.kapak)}" alt="">` : ''}</div>
  <div class="profil-kim">
    ${avatarDurum(chat, kim, 'buyuk', now)}
    <div><h1>${isim(kisi)}</h1>${cevrimiciMi(kisi, now) ? h`<p class="cevrimici-yazi">${t('● Çevrimiçi', '● Online')}</p>` : ''}${profil.durum ? h`<p class="durum-satir">${profil.durum}</p>` : ''}${profil.bio ? h`<p class="bio">${profil.bio}</p>` : kendim ? h`<p class="bio soluk">${t('Henüz bir şey yazmadın.', 'You have not written anything yet.')} <a href="${sLink(chat, '/ayar')}">${t('Biyografi ekle', 'Add a bio')}</a></p>` : ''}</div>
  </div>
  <div class="profil-eylem">
    ${kendim
      ? h`<a class="dugme" href="${sLink(chat, '/ayar')}">${t('Profili düzenle', 'Edit profile')}</a><a class="dugme" href="${sLink(chat, '/kaydedilen')}">${ikon('kayit')} ${t('Kaydedilenler', 'Saved')}${kayitSayisi ? ` · ${kayitSayisi}` : ''}</a>`
      : h`${kisi.panelde ? h`<a class="dugme birincil" href="${sLink(chat, '/mesaj', { ile: kisi.jid })}">${t('Mesaj gönder', 'Send a message')}</a>` : ''}
        <form method="post" action="/s/durt">${gizliGrup(chat)}<input type="hidden" name="id" value="${kisi.jid}"><button class="dugme">${t('Dürt', 'Poke')}</button></form>`}
  </div>
</section>
<section class="kart istatistik">
  ${ist(t('Seviye', 'Level'), seviye)}${ist('XP', sayi.format(stats.xp))}${ist(t('Mesaj', 'Messages'), sayi.format(stats.messages))}${ist('Sticker', sayi.format(stats.stickers))}${ist(t('Ses', 'Voice'), sayi.format(stats.voices))}
</section>
${w ? h`<section class="kart wrapped">
  <h2>${t(h`Wrapped <small>ilk kayıttan bugüne</small>`, h`Wrapped <small>from the first record to today</small>`)}</h2>
  <p class="kisilik"><strong>${w.kisilik.ad}</strong> <span>${w.kisilik.aciklama}</span></p>
  <dl>
    <div><dt>${t('Gruptaki sırası', 'Rank in group')}</dt><dd>${w.sira}. / ${w.uyeSayisi}</dd></div>
    <div><dt>${t('Mesaj payı', 'Message share')}</dt><dd>${yuzde.format(w.grupPayi)}</dd></div>
    <div><dt>${t('Aktif gün', 'Active days')}</dt><dd>${sayi.format(w.aktifGun)}</dd></div>
    <div><dt>En uzun seri</dt><dd>${t(`${w.seri} gün`, `${w.seri} days`)}</dd></div>
    ${w.saat !== null ? h`<div><dt>En aktif saat</dt><dd>${String(w.saat).padStart(2, '0')}:00</dd></div>` : ''}
    ${w.kumar.games ? h`<div><dt>Kumar eli</dt><dd>${sayi.format(w.kumar.games)}</dd></div>
      <div><dt>Kumar neti</dt><dd class="${w.kumar.net >= 0 ? 'artis' : 'dusus'}">${sayi.format(w.kumar.net)}</dd></div>` : ''}
    ${w.kumar.favori ? h`<div><dt>Favori oyun</dt><dd>${OYUN_ADI[w.kumar.favori.oyun] ?? w.kumar.favori.oyun}</dd></div>` : ''}
    ${w.sampiyon ? h`<div><dt>${t('Sezon şampiyonluğu', 'Season titles')}</dt><dd>${w.sampiyon}</dd></div>` : ''}
  </dl>
</section>` : ''}
${vitrinKarti(chat, vitrin, uyeler)}
${rozetler.length ? h`<section class="kart rozetler"><h2>Rozetler <small>${rozetler.length}</small></h2><ul>${rozetler.map((r) => h`<li title="${r.aciklama}">${r.ad}</li>`)}</ul></section>` : ''}
${paylasKutusu(chat, ben, { hedef: kendim ? null : kisi, yer: kisi.jid })}
${sabitGonderi ? h`<p class="sabit-not">${ikon('pin')}${t(h` Sabitlenmiş gönderi</p>`, h` Pinned post</p>`)}${gonderiCiz(chat, sabitGonderi, uyeler, ben, now)}` : ''}
${liste.length ? liste.map((g) => gonderiCiz(chat, g, uyeler, ben, now)) : sabitGonderi ? '' : h`<p class="kart bos">${t('Duvarda henüz bir şey yok.', 'Nothing on the wall yet.')}</p>`}`
}

export function ayarSayfasi({ chat, profil, bildirim, tema = '', now = Date.now() }) {
  const kalanSaat = profil.durum ? Math.max(1, Math.ceil((profil.durum_bitis - now) / 3_600_000)) : 0
  return h`${serit(bildirim)}
<form class="kart ayar" method="post" action="/s/profil-yaz" enctype="multipart/form-data">
  ${t(h`<h2>${t('Profili düzenle', 'Edit profile')}</h2>`, h`<h2>Edit profile</h2>`)}
  ${gizliGrup(chat)}
  ${t(h`<label>Şu an ne yapıyorsun? <small>`, h`<label>What are you up to? <small>`)}${kalanSaat ? t(`${kalanSaat} saat sonra silinir`, `disappears in ${kalanSaat} hours`) : t('24 saat görünür, sonra kendiliğinden silinir', 'visible for 24 hours, then disappears')}</small>
    <input name="durum" maxlength="${DURUM_AZAMI}" value="${profil.durum}" placeholder="${t('maçta ⚽, sınavda 📚…', 'at the match ⚽, in an exam 📚…')}" autocomplete="off"></label>
  ${t(h`<label>Biyografi <small>`, h`<label>Bio <small>`)}${t('en çok 160 karakter', '160 characters max')}</small>
    <textarea name="bio" maxlength="160" rows="3">${profil.bio}</textarea></label>
  ${t(h`<label>Fotoğraf nereye?`, h`<label>Where does the photo go?`)}
    <select name="tur"><option value="avatar">${t('Profil fotoğrafı', 'Profile photo')}</option><option value="kapak">${t('Kapak fotoğrafı', 'Cover photo')}</option></select></label>
  ${fotoAlani('foto', t('Fotoğraf seç', 'Pick a photo'))}
  <div class="onizleme" hidden></div>
  <button class="birincil">${t('Kaydet', 'Save')}</button>
  <p class="soluk">${t('Fotoğraflar sunucuda küçültülür, konum ve cihaz bilgisi silinir.', 'Photos are resized on the server, location and device data are removed.')}</p>
</form>
<form class="kart ayar" method="post" action="/s/tema">
  <h2>${t('Görünüm', 'Appearance')}</h2>
  ${t(h`<label>Tema <select`, h`<label>Theme <select`)} name="tema">${[['', t('Cihazın ayarı', 'Device setting')], ['acik', t('Açık', 'Light')], ['koyu', t('Koyu', 'Dark')]].map(([d, ad]) => h`<option value="${d}"${d === tema ? h` selected` : ''}>${ad}</option>`)}</select></label>
  <button class="birincil">Uygula</button>
</form>`
}

export function arkadasSayfasi({ chat, uyeler, now = Date.now() }) {
  return h`<section class="kart liste-kart">
  <h2>${t(h`Arkadaşlar <small>${uyeler.length} kişi · gruptaki herkes</small>`, h`Friends <small>${uyeler.length} people · everyone in the group</small>`)}</h2>
  <div class="arkadaslar">${uyeler.map((u) => h`<a class="arkadas" href="${profilLink(chat, u.jid)}">${avatarDurum(chat, u, 'orta', now)}<strong>${isim(u)}</strong><small>${cevrimiciMi(u, now) ? t('Çevrimiçi', 'Online') : `${u.panelde ? t('Burada', 'Here') : t('Henüz katılmadı', 'Not joined yet')} · ${zamanYaz(u.last_seen, now)}`}</small>${u.durum ? h`<small class="durum-metin">${u.durum}</small>` : ''}</a>`)}</div>
</section>`
}

// --- Bildirim ----------------------------------------------------------------

/**
 * Bildirim izni ve uygulama kurulumu şeridi. Betik hangisinin görüneceğine karar verir:
 * tarayıcı izin penceresini ancak bir dokunuşla açtığı için düğmelidir. iPhone'da push
 * yalnızca ana ekrana eklenmiş uygulamada çalışır, orada izin yerine kurulum rehberi çıkar.
 */
const izinSeridi = h`<section class="kart izin-serit" hidden>
  <div class="izin-push" hidden>
    <span class="izin-ikon" aria-hidden="true">🔔</span>
    <div class="izin-metin"><strong>${t('Bildirimlere izin ver', 'Allow notifications')}</strong><small>${t('Beğeni, yorum, yanıt ve mesaj gelince haberin olsun.', 'Get notified of likes, comments, replies and messages.')}</small></div>
    <div class="izin-dugmeler"><button type="button" class="birincil izin-ver">${t('İzin ver', 'Allow')}</button><button type="button" class="baglanti izin-sonra">${t('Sonra', 'Later')}</button></div>
  </div>
  <div class="izin-yukle" hidden>
    <span class="izin-ikon" aria-hidden="true">📲</span>
    <div class="izin-metin"><strong>${t('Uygulama olarak yükle', 'Install as an app')}</strong><small>${t('Ana ekrandan tek dokunuşla aç, bildirimler uygulama gibi gelsin.', 'Open it from your home screen in one tap, with notifications like an app.')}</small></div>
    <div class="izin-dugmeler"><button type="button" class="birincil izin-kur">${t('Yükle', 'Install')}</button><button type="button" class="baglanti izin-sonra">${t('Sonra', 'Later')}</button></div>
  </div>
  <div class="izin-ios" hidden>
    <div class="izin-bas"><span class="izin-ikon" aria-hidden="true">📲</span>
      <div class="izin-metin">${t(h`<strong>iPhone'da bildirim için uygulamayı ana ekrana ekle</strong><small>Apple, bildirimi yalnızca ana ekrana eklenmiş uygulamaya veriyor.</small>`, h`<strong>To get notifications on iPhone, add the app to your home screen</strong><small>Apple only sends notifications to apps added to the home screen.</small>`)}</div></div>
    <ol class="izin-adim">
      <li><span>1</span><div>${t(h`Bu sayfayı <b>Safari</b>'de aç. Chrome ya da başka tarayıcıdaysan adresi kopyalayıp Safari'ye yapıştır.`, h`Open this page in <b>Safari</b>. If you are in Chrome or another browser, copy the address and paste it into Safari.`)}</div></li>
      <li><span>2</span><div>${t(h`Alttaki <b>${t('Paylaş', 'Share')}</b> düğmesine dokun <i class="ios-paylas" aria-label="${t('Paylaş simgesi', 'Share icon')}"></i> (iPad'de sağ üstte).`, h`Tap the <b>Share</b> button at the bottom <i class="ios-paylas" aria-label="Share icon"></i> (top right on iPad).`)}</div></li>
      <li><span>3</span><div>${t(h`Açılan listeyi aşağı kaydır, <b>Ana Ekrana Ekle</b>'yi seç. Görmüyorsan en altta <b>Eylemleri Düzenle</b>'den ekle.`, h`Scroll down the list and choose <b>Add to Home Screen</b>. If you don't see it, add it from <b>Edit Actions</b> at the bottom.`)}</div></li>
      <li><span>4</span><div>${t(h`Sağ üstte <b>${t('Ekle', 'Add')}</b>'ye dokun.`, h`Tap <b>Add</b> in the top right.`)}</div></li>
      <li><span>5</span><div>${t(h`Ana ekrandaki <b>Grup</b> simgesinden aç. Burada <b>${t('İzin ver', 'Allow')}</b> düğmesi çıkacak.`, h`Open it from the <b>Group</b> icon on your home screen. An <b>Allow</b> button will appear here.`)}</div></li>
    </ol>
    <small class="soluk">${t('iOS 16.4 ve sonrası gerekir (Ayarlar › Genel › Hakkında).', 'Requires iOS 16.4 or later (Settings › General › About).')}</small>
    <div class="izin-dugmeler"><button type="button" class="baglanti izin-sonra">${t('Sonra', 'Later')}</button></div>
  </div>
</section>`

const BILDIRIM_METNI = {
  begeni: t('gönderini beğendi.', 'liked your post.'),
  yorum: t('gönderine yorum yaptı.', 'commented on your post.'),
  etiket: t('seni bir gönderide etiketledi.', 'tagged you in a post.'),
  duvar: t('duvarına yazdı.', 'wrote on your wall.'),
  durt: t('seni dürttü.', 'poked you.'),
  paylasim: t('gönderini paylaştı.', 'shared your post.'),
  alinti: t('gönderini alıntıladı.', 'quoted your post.'),
  yanit: t('yorumuna yanıt verdi.', 'replied to your comment.'),
  anket_oy: t('anketine oy verdi.', 'voted in your poll.'),
  yorum_tepki: t('yorumuna tepki verdi.', 'reacted to your comment.'),
  etkinlik_katil: t('etkinliğine geliyor.', 'is coming to your event.'),
  etkinlik_yakin: t('tarafından kurulan etkinlik 1 saat içinde başlıyor. 📅', "'s event starts within an hour. 📅"),
  hafta: t('Gönderin haftanın gönderisi seçildi. 🏆', 'Your post was picked as post of the week. 🏆'),
  bahsis: t('gönderine bahşiş bıraktı. ☕', 'tipped your post. ☕'),
}

export function bildirimSayfasi({ chat, liste, uyeler, now = Date.now() }) {
  return h`<section class="kart push-kutu" hidden>
  <div><strong>${t('Telefon bildirimleri', 'Phone notifications')}</strong><small class="push-durum">${t('Beğeni, yorum ve mesaj gelince telefonun titresin.', 'Have your phone buzz for likes, comments and messages.')}</small></div>
  <button type="button" class="birincil push-ac">${t('Aç', 'Turn on')}</button>
  <button type="button" class="dugme push-kapat" hidden>${t('Kapat', 'Turn off')}</button>
</section>
<section class="kart liste-kart">
  <h2>Bildirimler</h2>
  ${liste.length ? liste.map((b) => {
    const bot = !b.kimden
    const u = bot ? BOT : bul(uyeler, b.kimden)
    const adres = b.gonderi_id ? sLink(chat, '/gonderi', { id: b.gonderi_id }) : profilLink(chat, u.jid)
    return h`<a class="bildirim${b.okundu ? '' : ' yeni'}" href="${adres}">${bot ? botAvatar : avatar(chat, u)}<span><strong>${bot ? BOT.ad : adi(u)}</strong> ${BILDIRIM_METNI[b.tur] ?? ''}<small>${zamanYaz(b.zaman, now)}</small></span></a>`
  }) : h`<p class="bos">${t('Henüz bildirim yok.', 'No notifications yet.')}</p>`}
</section>`
}

// --- DM ------------------------------------------------------------------

const onizlemeYaz = (m) => (m.medya && !m.metin ? t('▣ Fotoğraf', '▣ Photo') : m.metin)
const grupAvatar = h`<span class="av grup-av" aria-hidden="true">${ikon('kisiler')}</span>`

/** Üye seçme kutuları; ad `uye0…uyeN`, multipart aynı adlı alanların yalnızca ilkini tutar. */
const uyeSecici = (chat, liste) => h`<div class="uye-sec">${liste.map((u, i) => h`<label>${avatar(chat, u, 'kucuk')}<input type="checkbox" name="uye${i}" value="${u.jid}"><span>${adi(u)}</span></label>`)}</div>`

export function mesajListesi({ chat, konusmalar, sohbetler = [], uyeler, ben, bildirim = null, now = Date.now() }) {
  const yazilabilir = uyeler.filter((u) => u.panelde && u.jid !== ben.jid)
  // DM'ler ve grup sohbetleri tek listede, son mesaja göre.
  const satirlar = [
    ...konusmalar.map((k) => ({ tur: 'dm', zaman: k.son.zaman, k })),
    ...sohbetler.map((s) => ({ tur: 'sohbet', zaman: s.son?.zaman ?? s.zaman, s })),
  ].sort((a, b) => b.zaman - a.zaman)
  return h`${serit(bildirim)}<section class="kart liste-kart">
  <h2>${t('Mesajlar', 'Messages')}</h2>
  ${satirlar.length ? satirlar.map(({ tur, k, s }) => {
    if (tur === 'sohbet') {
      const yazan = s.son?.gonderen ? (s.son.gonderen === ben.jid ? t('Sen: ', 'You: ') : `${adi(bul(uyeler, s.son.gonderen)).split(' ')[0]}: `) : ''
      return h`<a class="konusma${s.okunmamis ? ' yeni' : ''}" href="${sLink(chat, '/sohbet', { id: s.id })}">${grupAvatar}
      <span><strong>${s.ad} <small class="soluk">· ${s.kisi} ${t('kişi', 'people')}</small></strong><small>${yazan}${s.son ? onizlemeYaz(s.son) : ''}</small></span>
      <time>${zamanYaz(s.son?.zaman ?? s.zaman, now)}</time>${rozetSayi(s.okunmamis)}</a>`
    }
    const u = bul(uyeler, k.ile)
    const onizleme = k.son.hikaye_id ? `↩ Hikâyeye: ${k.son.metin}` : onizlemeYaz(k.son)
    return h`<a class="konusma${k.okunmamis ? ' yeni' : ''}" href="${sLink(chat, '/mesaj', { ile: k.ile })}">${avatar(chat, u)}
      <span><strong>${isim(u)}</strong><small>${k.son.gonderen === ben.jid ? t('Sen: ', 'You: ') : ''}${onizleme}</small></span>
      <time>${zamanYaz(k.son.zaman, now)}</time>${rozetSayi(k.okunmamis)}</a>`
  }) : h`<p class="bos">${t('Henüz mesajın yok.', 'No messages yet.')}</p>`}
</section>
<section class="kart liste-kart">
  <h2>${t('Yeni mesaj', 'New message')}</h2>
  ${yazilabilir.length ? h`<div class="arkadaslar kucuk">${yazilabilir.map((u) => h`<a class="arkadas" href="${sLink(chat, '/mesaj', { ile: u.jid })}">${avatar(chat, u)}<strong>${isim(u)}</strong></a>`)}</div>`
    : h`<p class="bos">${t(h`Panelde senden başka kimse yok. Arkadaşların bota özelden <code>.panel kayıt</code> yazınca burada görünür.`, h`Nobody else is on the panel yet. Your friends show up here once they message the bot <code>.panel register</code> privately.`)}</p>`}
</section>
${yazilabilir.length >= 2 ? h`<details class="kart liste-kart sohbet-kur">
  <summary>👥 Grup sohbeti kur</summary>
  <form method="post" action="/s/sohbet-kur">${gizliGrup(chat)}
    <input name="ad" maxlength="${SOHBET_AD_AZAMI}" placeholder="${t('Sohbetin adı (isteğe bağlı)', 'Chat name (optional)')}" autocomplete="off">
    ${uyeSecici(chat, yazilabilir)}
    <button class="birincil">Sohbeti kur</button>
  </form>
</details>` : ''}`
}

const tepkiMi = (m) => m.hikaye_id && TEPKILER.includes(m.metin)
const balonIci = (chat, m) => h`${m.hikaye_id ? h`<small class="hikaye-not">↩ ${tepkiMi(m) ? t('Hikâyeye tepki', 'Reacted to your story') : t('Hikâyeye yanıt', 'Replied to your story')}</small>` : ''}
    ${m.medya ? h`<a href="${medyaLink(chat, m.medya)}"><img src="${medyaLink(chat, m.medya)}" alt="" loading="lazy"></a>` : ''}
    ${m.metin ? h`<p${tepkiMi(m) ? h` class="buyuk-emoji"` : ''}>${m.metin}</p>` : ''}<time>${saatBicimi.format(m.zaman)}</time>`

export function dmBalonlari(chat, mesajlar, ben) {
  return mesajlar.map((m) => h`<div class="dm ${m.gonderen === ben.jid ? 'benim' : 'onun'}" data-id="${m.id}">${balonIci(chat, m)}</div>`)
}

/** Grup sohbeti balonları: başkasının mesajında ad yazar, sistem notu ortada durur. */
export function sohbetBalonlari(chat, mesajlar, ben, uyeler) {
  return mesajlar.map((m) => {
    if (!m.gonderen) return h`<p class="sistem-not" data-id="${m.id}">${m.metin}</p>`
    const benim = m.gonderen === ben.jid
    return h`<div class="dm ${benim ? 'benim' : 'onun'}" data-id="${m.id}">${benim ? '' : h`<a class="yazan" href="${profilLink(chat, m.gonderen)}">${adi(bul(uyeler, m.gonderen))}</a>`}${balonIci(chat, m)}</div>`
  })
}

/**
 * Grup sohbetinde benim son mesajımı okuyanlar ("Görüldü: Ali, Ayşe"). Son mesajın benim olup
 * olmadığına bakılmaz: betik metni yalnızca son balon benimken gösterir.
 */
export function gorenlerMetni(sohbet, ben, uyeler) {
  const benimSon = sohbet?.benimSon ?? 0
  if (!benimSon) return ''
  const gorenler = sohbet.uyeler.filter((u) => u.user_jid !== ben.jid && u.son_okunan >= benimSon)
  if (!gorenler.length) return t('Gönderildi', 'Sent')
  return gorenler.length === sohbet.uyeler.length - 1 ? t('Herkes gördü', 'Everyone saw it') : t(`Görüldü: ${gorenler.map((u) => adi(bul(uyeler, u.user_jid)).split(' ')[0]).join(', ')}`, `Seen by ${gorenler.map((u) => adi(bul(uyeler, u.user_jid)).split(' ')[0]).join(', ')}`)
}

const yaziyorSatiri = h`<p class="yaziyor" aria-live="polite"></p>`

export function sohbetSayfasi({ chat, ben, karsi, mesajlar, goruldu = 0 }) {
  const son = mesajlar.at(-1)
  const durum = son?.gonderen === ben.jid ? (goruldu >= son.id ? t('Görüldü', 'Seen') : t('Gönderildi', 'Sent')) : ''
  return h`<section class="kart sohbet">
  <header><a class="geri" href="${sLink(chat, '/mesaj')}" aria-label="${t('Mesajlara dön', 'Back to messages')}">${ikon('geri')}</a>${avatar(chat, karsi)}<a href="${profilLink(chat, karsi.jid)}"><strong>${isim(karsi)}</strong></a></header>
  <div class="dm-akis" data-ile="${karsi.jid}" data-son="${son?.id ?? 0}">${mesajlar.length ? dmBalonlari(chat, mesajlar, ben) : h`<p class="bos">${t('İlk mesajı sen yaz.', 'Write the first message.')}</p>`}</div>
  <p class="dm-durum">${durum}</p>${yaziyorSatiri}
  ${karsi.panelde ? h`<form class="dm-yaz" method="post" action="/s/mesaj-yaz" enctype="multipart/form-data">
    ${gizliGrup(chat)}<input type="hidden" name="ile" value="${karsi.jid}">
    ${fotoAlani('foto', '')}
    <input name="metin" maxlength="1000" placeholder="Mesaj yaz…" autocomplete="off">
    <button class="birincil gonder-dugme">${ikon('gonder')}<span>${t('Gönder', 'Send')}</span></button>
  </form>` : h`<p class="bos">${t(`${adi(karsi)} henüz panele katılmadı, mesajı okuyamaz.`, `${adi(karsi)} has not joined the panel yet and cannot read messages.`)}</p>`}
</section>`
}

export function grupSohbetSayfasi({ chat, ben, sohbet, mesajlar, uyeler, bildirim = null }) {
  const uyeJidler = sohbet.uyeler.map((u) => u.user_jid)
  const eklenebilir = uyeler.filter((u) => u.panelde && !uyeJidler.includes(u.jid))
  const son = mesajlar.at(-1)
  return h`${serit(bildirim)}<section class="kart sohbet">
  <header><a class="geri" href="${sLink(chat, '/mesaj')}" aria-label="${t('Mesajlara dön', 'Back to messages')}">${ikon('geri')}</a>${grupAvatar}
    <span class="sohbet-baslik"><strong>${sohbet.ad}</strong><small>${uyeJidler.map((j) => (j === ben.jid ? t('Sen', 'You') : adi(bul(uyeler, j)).split(' ')[0])).join(', ')}</small></span></header>
  <div class="dm-akis grup-akis" data-sohbet="${sohbet.id}" data-son="${son?.id ?? 0}">${sohbetBalonlari(chat, mesajlar, ben, uyeler)}</div>
  <p class="dm-durum">${son?.gonderen === ben.jid ? gorenlerMetni(sohbet, ben, uyeler) : ''}</p>${yaziyorSatiri}
  <form class="dm-yaz" method="post" action="/s/sohbet-yaz" enctype="multipart/form-data">
    ${gizliGrup(chat)}<input type="hidden" name="id" value="${sohbet.id}">
    ${fotoAlani('foto', '')}
    <input name="metin" maxlength="1000" placeholder="Gruba yaz…" autocomplete="off">
    <button class="birincil gonder-dugme">${ikon('gonder')}<span>${t('Gönder', 'Send')}</span></button>
  </form>
</section>
<details class="kart liste-kart sohbet-ayar">
  <summary>${t('⚙ Sohbet ayarları', '⚙ Chat settings')}</summary>
  ${eklenebilir.length ? h`<form method="post" action="/s/sohbet-ekle">${gizliGrup(chat)}<input type="hidden" name="id" value="${sohbet.id}">
    <h3>${t('Kişi ekle', 'Add people')}</h3>${uyeSecici(chat, eklenebilir)}<button class="dugme">${t('Ekle', 'Add')}</button></form>` : ''}
  <form method="post" action="/s/sohbet-cik">${gizliGrup(chat)}<input type="hidden" name="id" value="${sohbet.id}"><button class="dugme tehlike">${t('Sohbetten ayrıl', 'Leave chat')}</button></form>
</details>`
}

// --- Arama -----------------------------------------------------------------

export function araSayfasi({ chat, ben, sorgu, sonuc, uyeler, now = Date.now() }) {
  const temiz = sorgu.trim()
  const bos = !sonuc.kisiler.length && !sonuc.etiketler.length && !sonuc.gonderiler.length
  return h`<form class="kart ara-buyuk" method="get" action="/s/ara" role="search">${gizliGrup(chat)}
  <input type="search" name="q" value="${sorgu}" placeholder="${t('Kişi, #etiket ya da gönderi ara', 'Search people, #tags or posts')}" maxlength="80" autofocus aria-label="Ara"><button class="birincil">Ara</button>
</form>
${temiz.length < 2 ? h`<p class="kart bos">${t('En az iki harf yaz. Türkçe harf farkı önemli değil: "sukru" da Şükrü\'yü bulur.', 'Type at least two letters. Turkish letters do not matter: "sukru" also finds Şükrü.')}</p>`
  : bos ? h`<p class="kart bos">"${t(`${temiz}" için bir şey bulunamadı.`, `Nothing found for "${temiz}".`)}</p>` : h`
${sonuc.kisiler.length ? h`<section class="kart liste-kart"><h2>${t('Kişiler', 'People')}</h2>
  <div class="arkadaslar kucuk">${sonuc.kisiler.map((u) => h`<a class="arkadas" href="${profilLink(chat, u.jid)}">${avatar(chat, u)}<strong>${isim(u)}</strong></a>`)}</div></section>` : ''}
${sonuc.etiketler.length ? h`<section class="kart liste-kart"><h2>Etiketler</h2>
  ${sonuc.etiketler.map((e) => h`<a class="mini" href="${sLink(chat, '/etiket', { ad: e.ad })}"><span>#${e.ad}</span><small>${t(`${e.sayi} gönderi`, `${e.sayi} posts`)}</small></a>`)}</section>` : ''}
${sonuc.gonderiler.length ? h`<h2 class="bolum-baslik">${t('Gönderiler', 'Posts')}</h2>${sonuc.gonderiler.map((g) => gonderiCiz(chat, g, uyeler, ben, now))}` : ''}`}`
}

// --- Hikâye ----------------------------------------------------------------

export function hikayeSayfasi({ chat, hikaye, sahip, kendim, izleyenler, uyeler, sonraki, bildirim = null, now = Date.now() }) {
  const sonrakiAdres = sonraki ? sLink(chat, '/hikaye', { id: sonraki }) : sLink(chat)
  return h`${serit(bildirim)}<section class="hikaye-goster" data-sonraki="${sonrakiAdres}">
  <div class="hikaye-cubuk"><span></span></div>
  <header>${avatar(chat, sahip, 'kucuk')}<strong>${isim(sahip)}</strong><small>${zamanYaz(hikaye.zaman, now)}</small>
    <a class="kapat" href="${sLink(chat)}" aria-label="${t('Kapat', 'Turn off')}">✕</a></header>
  <img src="${sLink(chat, '/hikaye-medya', { id: hikaye.id })}" alt="">
  ${hikaye.metin ? h`<p class="hikaye-metin">${hikaye.metin}</p>` : ''}
  ${kendim ? h`<details class="izleyenler"><summary>${t(`${izleyenler.length} kişi gördü`, `Seen by ${izleyenler.length}`)}${izleyenler.some((i) => i.tepki) ? ` · ${izleyenler.map((i) => i.tepki).join('')}` : ''}</summary>${izleyenler.map((i) => h`<span>${adi(bul(uyeler, i.user_jid))}${i.tepki ? ` ${i.tepki}` : ''}</span>`)}</details>`
    : h`<p class="tek-sefer">${t('Bu hikâye sana yalnızca bir kez gösterilir.', 'This story is shown to you only once.')}</p>
  <form class="hikaye-yanit" method="post" action="/s/hikaye-yanit">${gizliGrup(chat)}<input type="hidden" name="id" value="${hikaye.id}"><input type="hidden" name="sonraki" value="${sonraki}">
    <div class="hikaye-tepkiler">${TEPKILER.map((e) => h`<button name="tepki" value="${e}" aria-label="${t(`${e} tepkisi`, `${e} reaction`)}">${e}</button>`)}</div>
    <div class="hikaye-yaz"><input name="metin" maxlength="1000" placeholder="${t('Yanıt yaz…', 'Write a reply…')}" autocomplete="off"><button class="birincil gonder-dugme">${ikon('gonder')}<span>${t('Gönder', 'Send')}</span></button></div>
  </form>`}
  <a class="sonraki" href="${sonrakiAdres}">${sonraki ? t('Sonraki ›', 'Next ›') : t('Akışa dön', 'Back to feed')}</a>
</section>`
}

export function sosyalGrupSecimi(gruplar) {
  return h`<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t('Grup seç', 'Pick a group')}</title><link rel="stylesheet" href="/sosyal.css?v=${SOSYAL_SURUMU}"><link rel="manifest" href="/manifest.webmanifest"></head>
<body class="sosyal tek"><main class="secim"><h1>Hangi gruba giriyorsun?</h1>
${gruplar.map((g, i) => h`<a class="kart secim-satir" href="${sLink(g.chat)}"><strong>${g.ad || t(`Grup ${i + 1}`, `Group ${i + 1}`)}</strong><span>›</span></a>`)}
<form method="post" action="/cikis"><button class="baglanti">${t('Çıkış', 'Log out')}</button></form></main></body></html>`.metin
}
