// Yönetim panelinin HTML'i (Faz 90). Değerler `h` ile kaçırılır; satır içi stil ve betik yoktur (CSP).
// Kurallar ve yazma lib/ ve panel/yonetim.js'tedir, burada yalnızca çizilir.
import { readFileSync } from 'node:fs'
import { oranYaz } from '../lib/banka.js'
import { fnv1a } from '../lib/hash.js'
import { KASALAR } from '../lib/sandik.js'
import { DUYURU_ARALIGI_MS, DUYURU_AZAMI, IZINLER, izinVar, ROLLER, UYARI_TURLERI } from '../lib/yonetim.js'
import { MAKAMLAR } from '../lib/devlet.js'
import { HEPSI } from '../lib/komutKilit.js'
import { sulyYaz } from '../lib/kripto.js'
import { MULKLER } from '../lib/mulk.js'
import { h } from './sayfalar.js'
import { anahtarFiyati, kasaFiyati } from '../lib/ayarlar.js'
import { DIL, EN, t, YEREL } from '../lib/dil.js'

const STIL_SURUMU = fnv1a(readFileSync(new URL('./yonetim.css', import.meta.url), 'utf8'))
const BETIK_SURUMU = fnv1a(readFileSync(new URL('./yonetim-istemci.js', import.meta.url), 'utf8'))
const sayi = new Intl.NumberFormat(YEREL)
const kompakt = new Intl.NumberFormat(YEREL, { notation: 'compact', maximumFractionDigits: 1 })
const kisa = (n) => (EN ? kompakt.format(n) : kompakt.format(n).replace(/B$/, 'bin'))
const tarih = new Intl.DateTimeFormat(YEREL, { timeZone: 'Europe/Istanbul', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
const saat = new Intl.DateTimeFormat(YEREL, { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' })
const zaman = (ms) => (ms ? tarih.format(new Date(ms)) : '—')

const SAYFALAR = [
  { ad: 'gosterge', yol: '/yonetim', baslik: t('Gösterge', 'Dashboard'), ikon: '◉', izin: 'gosterge' },
  { ad: 'uyarilar', yol: '/yonetim/uyarilar', baslik: t('Uyarılar', 'Alerts'), ikon: '⚠', izin: 'gosterge' },
  { ad: 'duyuru', yol: '/yonetim/duyuru', baslik: t('Duyurular', 'Announcements'), ikon: '✉', izin: 'duyuru' },
  { ad: 'uyeler', yol: '/yonetim/uyeler', baslik: t('Üyeler', 'Members'), ikon: '☺', izin: 'uyeler' },
  { ad: 'uye', yol: '/yonetim/uye', baslik: t('Üye', 'Member'), ikon: '☺', izin: 'uyeler', gizli: true },
  { ad: 'ekonomi', yol: '/yonetim/ekonomi', baslik: t('Ekonomi', 'Economy'), ikon: '₺', izin: 'ekonomi' },
  { ad: 'grafik', yol: '/yonetim/grafik', baslik: t('Grafikler', 'Charts'), ikon: '◢', izin: 'ekonomi' },
  { ad: 'toplu', yol: '/yonetim/toplu', baslik: t('Toplu işlem', 'Bulk action'), ikon: '⇶', izin: 'ekonomi' },
  { ad: 'kurallar', yol: '/yonetim/kurallar', baslik: t('Fiyat ve haklar', 'Prices and limits'), ikon: '✎', izin: 'ekonomi' },
  { ad: 'kasa', yol: '/yonetim/kasa', baslik: t('Kasalar', 'Cases'), ikon: '▣', izin: 'kasa' },
  { ad: 'kumarhane', yol: '/yonetim/kumarhane', baslik: t('Kumarhane', 'Casino'), ikon: '♠', izin: 'kumarhane' },
  { ad: 'devlet', yol: '/yonetim/devlet', baslik: t('Devlet', 'Government'), ikon: '⚖', izin: 'devlet' },
  { ad: 'gruplar', yol: '/yonetim/gruplar', baslik: t('Gruplar', 'Groups'), ikon: '⚙', izin: 'gruplar' },
  { ad: 'sosyal', yol: '/yonetim/sosyal', baslik: t('Moderasyon', 'Moderation'), ikon: '⚑', izin: 'moderasyon' },
  { ad: 'sistem', yol: '/yonetim/sistem', baslik: t('Sistem', 'System'), ikon: '⛁', izin: 'sistem' },
  { ad: 'yoneticiler', yol: '/yonetim/yoneticiler', baslik: t('Yöneticiler', 'Admins'), ikon: '⚿', izin: 'yoneticiler' },
  { ad: 'kayit', yol: '/yonetim/kayit', baslik: t('Kayıt defteri', 'Audit log'), ikon: '☰', izin: 'kayit' },
]
export const YONETIM_SAYFALARI = Object.fromEntries(SAYFALAR.map((s) => [s.yol, s]))

const grupAdi = (g, i = 0) => g?.ad || t(`Grup ${i + 1}`, `Group ${i + 1}`)
const grupLink = (yol, chat) => `${yol}?grup=${encodeURIComponent(chat)}`

function belge(baslik, govde) {
  return h`<!doctype html>
<html lang="${DIL}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#0a0e16">
<title>${baslik} · ${t('Yönetim', 'Admin')}</title>
<link rel="stylesheet" href="/yonetim.css?v=${STIL_SURUMU}">
<script src="/yonetim.js?v=${BETIK_SURUMU}" defer></script>
</head>
<body class="yonetim">${govde}</body>
</html>`.metin
}

function kabuk(v, aktif, baslik, icerik) {
  const { yonetici: y, nabiz } = v
  const rol = ROLLER[y.rol]
  const menu = SAYFALAR.filter((s) => !s.gizli && izinVar(y.rol, s.izin))
  const cevrimici = nabiz.cevrimici
  return belge(baslik, h`
<div class="duzen">
  <aside class="yan">
    <a class="marka" href="/yonetim"><span class="marka-isaret" aria-hidden="true"></span>${t(h`<span>Kontrol<b>Odası</b></span>`, h`<span>Control<b>Room</b></span>`)}</a>
    <nav aria-label="${t('Yönetim', 'Admin')}">${menu.map((s) => h`<a href="${s.yol}"${s.ad === aktif || (aktif === 'uye' && s.ad === 'uyeler') ? h` class="secili" aria-current="page"` : ''}><span class="ikon" aria-hidden="true">${s.ikon}</span>${s.baslik}</a>`)}</nav>
    <div class="yan-alt">
      <div class="bot-durum ${cevrimici ? 'acik' : 'kapali'}"><span class="nokta" aria-hidden="true"></span>${cevrimici ? t('Bot bağlı', 'Bot connected') : t('Bot çevrimdışı', 'Bot offline')}<small>${nabiz.son ? t(`son nabız ${saat.format(new Date(nabiz.son))}`, `last heartbeat ${saat.format(new Date(nabiz.son))}`) : t('hiç nabız yok', 'no heartbeat yet')}</small></div>
      <div class="ben"><span class="rol-rozet ${y.rol}">${rol.emoji} ${rol.ad}</span><strong>${y.ad}</strong></div>
      <form method="post" action="/yonetim/cikis"><button class="cikis">${t('Çıkış', 'Log out')}</button></form>
    </div>
  </aside>
  <main>
    <header class="ust"><h1>${baslik}</h1></header>
    ${v.bildirim ? h`<div class="bildirim ${v.bildirim.hata ? 'hata' : 'tamam'}" role="status">${v.bildirim.hata ?? v.bildirim.tamam}</div>` : ''}
    ${icerik}
  </main>
</div>`)
}

/** Formun ortak gizli alanları. */
const gizli = (islem, donus, alanlar = {}) => h`<input type="hidden" name="islem" value="${islem}"><input type="hidden" name="donus" value="${donus}">${Object.entries(alanlar).map(([k, d]) => h`<input type="hidden" name="${k}" value="${d}">`)}`

function grupSecici(v, yol) {
  if (v.gruplar.length < 2) return ''
  return h`<nav class="grup-sekme" aria-label="${t('Grup', 'Group')}">${v.gruplar.map((g, i) => h`<a href="${grupLink(yol, g.chat_jid)}"${g.chat_jid === v.chat ? h` class="secili" aria-current="true"` : ''}>${grupAdi(g, i)}</a>`)}</nav>`
}

const uyeSecimi = (uyeler, ad = 'kisi') => h`<select name="${ad}" required><option value="">${t('Üye seç…', 'Pick a member…')}</option>${uyeler.map((u) => h`<option value="${u.jid}">${u.ad || u.jid.split('@')[0]} · ${kisa(u.xp)} XP</option>`)}</select>`
const onayKutusu = (metin) => h`<label class="onay"><input type="checkbox" name="onay" value="1" required> ${metin}</label>`

const durumRozeti = (d) => h`<span class="durum ${d}">${{ bekliyor: t('Sırada', 'Queued'), isleniyor: t('Gönderiliyor', 'Sending'), tamam: t('Gönderildi', 'Sent'), hata: t('Hata', 'Error'), iptal: t('İptal', 'Cancel') }[d] ?? d}</span>`
const IS_ADI = {
  duyuru: t('📢 Duyuru', '📢 Announcement'), kasa_dagit: t('🎁 Kasa dağıtımı', '🎁 Case giveaway'), sus: t('🤐 Sus', '🤐 Silence'), konus: t('🗣️ Konuş', '🗣️ Speak'), sustur: t('🔇 Üye susturma', '🔇 Member silence'),
  sustur_kaldir: t('🔊 Susturma kaldırma', '🔊 Unsilence'), darbe: t('🪖 Darbe', '🪖 Coup'), reborn: t('♻️ Reborn oylaması', '♻️ Reborn vote'), reborn_iptal: t('🛑 Reborn iptali', '🛑 Reborn cancel'),
}

export function yonetimGiris(hata = '') {
  return belge(t('Giriş', 'Login'), h`
<main class="giris-sahne">
  <form class="giris-kart" method="post" action="/yonetim/giris">
    <div class="marka"><span class="marka-isaret" aria-hidden="true"></span>${t(h`<span>Kontrol<b>Odası</b></span>`, h`<span>Control<b>Room</b></span>`)}</div>
    <h1>${t('Yönetim girişi', 'Admin login')}</h1>
    <p class="not">${t('Bot sahibinin verdiği tek kullanımlık kodu yaz. Kod 10 dakika geçerlidir.', 'Enter the one-time code from the bot owner. The code is valid for 10 minutes.')}</p>
    <label for="kod">${t('Giriş kodu', 'Login code')}</label>
    <input id="kod" name="kod" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" placeholder="ABCDE-FGHJK" maxlength="14" required autofocus>
    ${hata ? h`<p class="hata" role="alert">${hata}</p>` : ''}
    <button class="birincil">${t('Giriş yap', 'Log in')}</button>
    <p class="kucuk">${t(h`Sahip kodu bota özelden <code>.yonetim kod</code> yazarak alır.`, h`The owner gets a code by messaging the bot <code>.manage code</code> privately.`)}</p>
  </form>
</main>`)
}

function grupKarti(g, i, izinler) {
  const e = g.ekonomi
  return h`<article class="pano grup-pano">
  <header><h3>${grupAdi(g, i)}</h3><span class="etiket">${t(`${sayi.format(g.uye)} üye`, `${sayi.format(g.uye)} members`)}</span></header>
  <dl class="olcu">
    <div><dt>${t('Coin kuru', 'Coin rate')}</dt><dd>${e ? kisa(e.kur) : '—'}</dd></div>
    <div><dt>${t('Piyasa', 'Market')}</dt><dd>${e ? kisa(e.anlik) : '—'}</dd></div>
    <div><dt>${t('Hazine', 'Treasury')}</dt><dd>${e ? kisa(e.kasa) : '—'}</dd></div>
    <div><dt>${t('Banka faizi', 'Bank interest')}</dt><dd>${t(h`%${oranYaz(g.faiz.banka)}<small>/sa</small>`, h`${oranYaz(g.faiz.banka)}%<small>/h</small>`)}</dd></div>
  </dl>
  <footer>
    ${g.duyuruBekleme ? h`<span class="kucuk">${t(`Sonraki duyuru ${saat.format(new Date(g.duyuruBekleme))}`, `Next announcement ${saat.format(new Date(g.duyuruBekleme))}`)}</span>` : h`<span class="kucuk yesil">${t('Duyuru atılabilir', 'Ready to announce')}</span>`}
    <span class="baglantilar">
      ${izinler.duyuru ? h`<a href="${grupLink('/yonetim/duyuru', g.chat_jid)}">${t('Duyuru', 'Announce')}</a>` : ''}
      ${izinler.ekonomi ? h`<a href="${grupLink('/yonetim/ekonomi', g.chat_jid)}">${t('Ekonomi', 'Economy')}</a>` : ''}
    </span>
  </footer>
</article>`
}

export function gostergeSayfasi(v) {
  const izinler = Object.fromEntries(Object.keys(IZINLER).map((k) => [k, izinVar(v.yonetici.rol, k)]))
  const bekleyen = v.isler.filter((i) => i.durum === 'bekliyor' || i.durum === 'isleniyor').length
  return kabuk(v, 'gosterge', t('Gösterge', 'Dashboard'), h`
<section class="kutucuklar">
  <div class="kutucuk ${v.nabiz.cevrimici ? 'iyi' : 'kotu'}"><small>${t('WhatsApp botu', 'WhatsApp bot')}</small><strong>${v.nabiz.cevrimici ? t('Bağlı', 'Connected') : t('Çevrimdışı', 'Offline')}</strong><span>${v.nabiz.son ? t(`son nabız ${zaman(v.nabiz.son)}`, `last heartbeat ${zaman(v.nabiz.son)}`) : t('Bot hiç nabız yazmadı', 'The bot has never sent a heartbeat')}</span></div>
  <div class="kutucuk"><small>${t('Gruplar', 'Groups')}</small><strong>${sayi.format(v.gruplar.length)}</strong><span>${t(`${sayi.format(v.gruplar.reduce((a, g) => a + g.uye, 0))} üye kaydı`, `${sayi.format(v.gruplar.reduce((a, g) => a + g.uye, 0))} member records`)}</span></div>
  <div class="kutucuk ${bekleyen ? 'uyari' : ''}"><small>${t('Bekleyen iş', 'Pending jobs')}</small><strong>${sayi.format(bekleyen)}</strong><span>${t('bot 5 sn\'de bir işler', 'the bot works every 5 s')}</span></div>
  <div class="kutucuk"><small>${t('Yönetici', 'Admins')}</small><strong>${sayi.format(v.yoneticiSayisi)}</strong><span>${t('erişimi açık kişi', 'people with access')}</span></div>
</section>
${v.nabiz.cevrimici ? '' : h`<p class="uyari-serit">${t('Bot bağlı değil: duyuru ve kasa dağıtımı sırada bekler, bot bağlanınca gider. Ayarlar ve ekonomi işlemleri hemen işler.', 'The bot is not connected: announcements and case giveaways wait in the queue until it connects. Settings and economy actions apply right away.')}</p>`}
<h2 class="bolum">${t('Gruplar', 'Groups')}</h2>
<section class="izgara">${v.gruplar.map((g, i) => grupKarti(g, i, izinler))}</section>
${v.gruplar.length ? '' : h`<p class="bos">${t('Henüz grup kaydı yok. Bot bir grupta mesaj görünce burada çıkar.', 'No groups recorded yet. A group shows up here once the bot sees a message in it.')}</p>`}
${izinler.kayit && v.kayitlar.length ? h`<h2 class="bolum">${t('Son işlemler', 'Recent actions')} <a class="ince" href="/yonetim/kayit">${t('tümü →', 'all →')}</a></h2>${kayitTablosu(v.kayitlar.slice(0, 8))}` : ''}`)
}

export function duyuruSayfasi(v) {
  const secili = v.gruplar.find((g) => g.chat_jid === v.chat)
  const bekle = secili ? v.duyuruBekleme : 0
  return kabuk(v, 'duyuru', t('Duyurular', 'Announcements'), h`
<section class="pano">
  <header><h3>${t('Yeni duyuru', 'New announcement')}</h3><span class="etiket">${t(`aynı gruba ${DUYURU_ARALIGI_MS / 60_000} dakikada bir`, `once every ${DUYURU_ARALIGI_MS / 60_000} minutes per group`)}</span></header>
  <form class="form" method="post" action="/yonetim/islem">${gizli('duyuru', 'duyuru')}
    <label>${t('Grup', 'Group')}
      <select name="grup" required>${v.gruplar.map((g, i) => h`<option value="${g.chat_jid}"${g.chat_jid === v.chat ? ' selected' : ''}>${grupAdi(g, i)}</option>`)}</select>
    </label>
    <label>Metin
      <textarea name="metin" rows="6" maxlength="${DUYURU_AZAMI}" required placeholder="${t('Gruba gidecek duyuru…', 'Announcement for the group…')}"></textarea>
    </label>
    <label class="onay"><input type="checkbox" name="etiket" value="1" checked> ${t('Herkesi etiketle (bildirim düşer, etiketler metinde görünmez)', 'Tag everyone (they get notified, tags do not show in the text)')}</label>
    <label>${t('Zamanla (isteğe bağlı, İstanbul saati)', 'Schedule (optional, Istanbul time)')}<input type="datetime-local" name="zaman"></label>
    <p class="kucuk">${t('Boş bırakırsan hemen gider. Zamanlanan duyuru en çok 30 gün sonrasına kurulur, o saate kadar iptal edilebilir.', 'Leave it empty to send now. A scheduled announcement can be up to 30 days ahead and can be cancelled until then.')}</p>
    ${bekle ? h`<p class="kucuk sari">${t(`Bu gruba sonraki duyuru saat ${saat.format(new Date(bekle))} sonrası atılabilir.`, `The next announcement for this group can go out after ${saat.format(new Date(bekle))}.`)}</p>` : ''}
    <div class="onizleme"><small>${t('Grupta görünüşü', 'How it looks in the group')}</small><pre>📢 <b>DUYURU</b>

<i>metnin</i>

— <i>${t('Yönetim', 'Admin')}</i></pre></div>
    <button class="birincil">${t('Sıraya koy', 'Queue')}</button>
    <p class="kucuk">${t(h`Bot bağlıysa birkaç saniyede gider. Kimin yazdığı grupta görünmez, kayıt defterinde durur. Grup <code>.sus</code> ile susturulmuşsa gitmez.`, h`If the bot is connected it goes out within seconds. The group does not see who wrote it; the audit log does. It is not sent if the group is silenced with <code>.mute</code>.`)}</p>
  </form>
</section>
<h2 class="bolum">${t('Geçmiş', 'History')}</h2>
${isTablosu(v, v.isler)}`)
}

function isTablosu(v, isler) {
  if (!isler.length) return h`<p class="bos">${t('Henüz iş yok.', 'No jobs yet.')}</p>`
  const adlar = new Map(v.gruplar.map((g, i) => [g.chat_jid, grupAdi(g, i)]))
  return h`<div class="tablo-kap"><table class="tablo">
<thead><tr><th>${t('Zaman', 'Time')}</th><th>${t('Grup', 'Group')}</th><th>${t('İş', 'Job')}</th><th>${t('İçerik', 'Content')}</th><th>${t('Durum', 'Status')}</th><th></th></tr></thead>
<tbody>${isler.map((i) => {
    const veri = JSON.parse(i.veri)
    return h`<tr>
  <td class="nowrap">${zaman(i.zaman)}${i.calisma > i.zaman + 60_000 ? h`<small class="blok">⏰ ${zaman(i.calisma)}</small>` : ''}</td><td>${adlar.get(i.chat_jid) ?? i.chat_jid}</td><td class="nowrap">${IS_ADI[i.tur] ?? i.tur}</td>
  <td class="metin">${veri.metin ?? ''}${i.sonuc ? h`<small>${i.sonuc}</small>` : ''}</td>
  <td>${i.durum === 'bekliyor' && i.calisma > Date.now() ? h`<span class="durum bekliyor">${t('Zamanlandı', 'Scheduled')}</span>` : durumRozeti(i.durum)}</td>
  <td>${i.durum === 'bekliyor' ? h`<form method="post" action="/yonetim/islem">${gizli('is-iptal', 'duyuru', { id: i.id })}<button class="kucuk-dugme">${t('İptal', 'Cancel')}</button></form>` : ''}</td>
</tr>`
  })}</tbody></table></div>`
}

function ayarFormu(a, donus, chat, ozelSayisi = 0) {
  const anahtarli = a.birim === 'açık/kapalı'
  return h`<form class="ayar-satir" method="post" action="/yonetim/islem">${gizli('ayar', donus, { anahtar: a.anahtar, grup: chat ?? '' })}
  <span class="ayar-ad"><strong>${a.ad}</strong><small>${anahtarli ? '' : `${a.en}–${a.cok} ${t(a.birim, { kasa: 'cases', gün: 'days', puan: 'points', hak: 'tries', kişi: 'people', saat: 'hours' }[a.birim] ?? a.birim)} · `}${t('varsayılan', 'default')} ${anahtarli ? (a.varsayilan ? t('açık', 'on') : t('kapalı', 'off')) : a.varsayilan}${a.deger !== a.varsayilan ? t(' · değişti', ' · changed') : ''}${ozelSayisi ? t(` · ${ozelSayisi} grupta özel değer`, ` · own value in ${ozelSayisi} group(s)`) : ''}</small></span>
  ${anahtarli
    ? h`<select name="deger"><option value="1"${a.deger ? ' selected' : ''}>${t('Açık', 'On')}</option><option value="0"${a.deger ? '' : ' selected'}>${t('Kapalı', 'Off')}</option></select>`
    : h`<input name="deger" value="${a.deger}" inputmode="numeric" autocomplete="off" required>`}
  <button class="ikincil">${t('Kaydet', 'Save')}</button>
</form>`
}

export function ekonomiSayfasi(v) {
  const g = v.grup
  const e = g?.ekonomi
  return kabuk(v, 'ekonomi', t('Ekonomi', 'Economy'), h`
${grupSecici(v, '/yonetim/ekonomi')}
${!g ? h`<p class="bos">${t('Grup yok.', 'No group.')}</p>` : h`
<section class="kutucuklar">
  <div class="kutucuk"><small>${t('Coin kuru', 'Coin rate')}</small><strong>${e ? kisa(e.kur) : '—'}</strong><span>${e ? t(`alış ${kisa(e.alisKur)} · bozdurma ${kisa(e.bozdurmaKur)}`, `buy ${kisa(e.alisKur)} · cash out ${kisa(e.bozdurmaKur)}`) : ''}</span></div>
  <div class="kutucuk"><small>${t('Piyasadaki para', 'Money in circulation')}</small><strong>${e ? kisa(e.anlik) : '—'}</strong><span>${e ? t(`açılışta ${kisa(e.arz)}`, `${kisa(e.arz)} at open`) : ''}</span></div>
  <div class="kutucuk"><small>${t('Hazine', 'Treasury')}</small><strong>${e ? kisa(e.kasa) : '—'}</strong><span>${e ? t(`${sayi.format(e.kredi?.adet ?? 0)} açık kredi`, `${sayi.format(e.kredi?.adet ?? 0)} open loans`) : ''}</span></div>
  <div class="kutucuk"><small>${t('Faiz (saatlik)', 'Interest (hourly)')}</small><strong>%${oranYaz(g.faiz.banka)}</strong><span>kredi %${oranYaz(g.faiz.kredi)}</span></div>
</section>
<section class="izgara iki">
  <article class="pano">
    <header><h3>${t('Faiz kararı', 'Rate decision')}</h3><span class="etiket">${t('bu grup', 'this group')}</span></header>
    <form class="form" method="post" action="/yonetim/islem">${gizli('faiz', 'ekonomi', { grup: v.chat })}
      <label>Saatlik banka faizi (%)<input name="oran" value="${oranYaz(g.faiz.banka)}" inputmode="decimal" autocomplete="off" required></label>
      <p class="kucuk">${t('-5 ile 50 arası, en çok 2 ondalık. Kredi faizi kendiliğinden bankanın üstünde kalır. Birikmiş faiz önce eski orandan işlenir.', 'Between -5 and 50, at most 2 decimals. Loan interest stays above the bank rate automatically. Accrued interest is applied at the old rate first.')}</p>
      <button class="birincil">${t('Kararı uygula', 'Apply')}</button>
    </form>
  </article>
  <article class="pano">
    <header><h3>${t('Teşvik', 'Stimulus')}</h3><span class="etiket">${t('hazineden', 'from the treasury')}</span></header>
    <form class="form" method="post" action="/yonetim/islem">${gizli('tesvik', 'ekonomi', { grup: v.chat })}
      <label>${t('Toplam XP', 'Total XP')}<input name="miktar" placeholder="${t('ör. 50 milyon', 'e.g. 50 million')}" autocomplete="off" required></label>
      <p class="kucuk">${t(`Son 7 günde yazan üyelere eşit bölünür. Hazinede: ${e ? sayi.format(e.kasa) : '—'} XP.`, `Split equally among members who wrote in the last 7 days. Treasury: ${e ? sayi.format(e.kasa) : '—'} XP.`)}</p>
      ${onayKutusu(t('Hazineden dağıtılacağını biliyorum', 'I know this is paid from the treasury'))}
      <button class="birincil">${t('Dağıt', 'Distribute')}</button>
    </form>
  </article>
  <article class="pano">
    <header><h3>${t('XP ver ya da al', 'Give or take XP')}</h3><span class="etiket">${t('basılır / yanar', 'minted / burned')}</span></header>
    <form class="form" method="post" action="/yonetim/islem">${gizli('xp', 'ekonomi', { grup: v.chat })}
      <label>${t('Üye', 'Member')}${uyeSecimi(v.uyeler)}</label>
      <label>${t('Miktar', 'Amount')}<input name="miktar" placeholder="${t('ör. 10 milyon ya da -5m', 'e.g. 10 million or -5m')}" autocomplete="off" required></label>
      <p class="kucuk">${t(h`Eksi yazılırsa alınır, cüzdan sıfırın altına inmez. <code>.xpver</code> ile aynıdır: hazineden çıkmaz, basılır.`, h`A negative amount takes away; the wallet never goes below zero. Same as <code>.givexp</code>: minted, not taken from the treasury.`)}</p>
      ${onayKutusu(t('Onaylıyorum', 'I confirm'))}
      <button class="birincil">${t('Uygula', 'Apply')}</button>
    </form>
  </article>
  <article class="pano">
    <header><h3>${t('Coin ver ya da al', 'Give or take coins')}</h3><span class="etiket">${t('basılır / yanar', 'minted / burned')}</span></header>
    <form class="form" method="post" action="/yonetim/islem">${gizli('coin', 'ekonomi', { grup: v.chat })}
      <label>${t('Üye', 'Member')}${uyeSecimi(v.uyeler)}</label>
      <label>${t('Adet', 'Quantity')}<input name="miktar" placeholder="${t('ör. 10 ya da -3', 'e.g. 10 or -3')}" inputmode="numeric" autocomplete="off" required></label>
      <p class="kucuk">${t(h`<code>.coinver</code> ile aynıdır. Bakiye sıfırın altına inmez.`, h`Same as <code>.givecoin</code>. The balance never goes below zero.`)}</p>
      ${onayKutusu(t('Onaylıyorum', 'I confirm'))}
      <button class="birincil">${t('Uygula', 'Apply')}</button>
    </form>
  </article>
</section>`}
<h2 class="bolum">${t('Genel ayarlar ', 'General settings ')}<span class="ince">${t('bütün gruplarda geçerli', 'applies to all groups')}</span></h2>
<section class="pano ayarlar">${v.ayarlar.ekonomi.map((a) => ayarFormu(a, 'ekonomi', v.chat))}</section>`)
}

/** Faz 114: fiyat katları, günlük haklar ve bekleme süreleri. */
/** Gruba özel ayar satırı (Faz 115): boş bırakılan alan genel değere döner. */
function grupAyarFormu(a, donus, kapsam) {
  const ozel = a.ozel !== null
  return h`<form class="ayar-satir${ozel ? ' ozel' : ''}" method="post" action="/yonetim/islem">${gizli('ayar', donus, { anahtar: a.anahtar, grup: kapsam, kapsam })}
  <span class="ayar-ad"><strong>${a.ad}</strong><small>${a.en}–${a.cok} ${t(a.birim, { kasa: 'cases', gün: 'days', puan: 'points', hak: 'tries', kişi: 'people', saat: 'hours' }[a.birim] ?? a.birim)} · ${ozel ? t(`bu gruba özel · genel ${a.genel}`, `this group only · global ${a.genel}`) : t(`genel değer geçerli (${a.genel})`, `global value applies (${a.genel})`)}</small></span>
  <input name="deger" value="${ozel ? a.ozel : ''}" placeholder="${a.genel}" inputmode="numeric" autocomplete="off" aria-label="${a.ad}">
  <button class="ikincil">${t('Kaydet', 'Save')}</button>
</form>`
}

export function kurallarSayfasi(v) {
  const satir = (a) => (v.kapsam ? grupAyarFormu(a, 'kurallar', v.kapsam) : ayarFormu(a, 'kurallar', '', a.ozelSayisi))
  const bolum = (baslik, alt, liste) => h`<h2 class="bolum">${baslik} <span class="ince">${alt}</span></h2>
<section class="pano ayarlar">${liste.map(satir)}</section>`
  const kapsamSecici = v.gruplar.length ? h`<nav class="grup-sekme" aria-label="${t('Kapsam', 'Scope')}"><a href="/yonetim/kurallar"${v.kapsam ? '' : h` class="secili" aria-current="true"`}>${t('🌐 Tüm gruplar', '🌐 All groups')}</a>${v.gruplar.map((g, i) => h`<a href="${grupLink('/yonetim/kurallar', g.chat_jid)}"${g.chat_jid === v.kapsam ? h` class="secili" aria-current="true"` : ''}>${grupAdi(g, i)}</a>`)}</nav>` : ''
  return kabuk(v, 'kurallar', t('Fiyat ve haklar', 'Prices and limits'), h`
${kapsamSecici}
<p class="kucuk">${v.kapsam
    ? t('Yalnızca bu grupta geçerlidir ve genel değerin önüne geçer. Alanı boş bırakıp kaydedersen grup genel değere döner. Bota en geç 10 sn içinde geçer.', 'Applies to this group only and overrides the global value. Clear the field and save to return to the global value. Reaches the bot within 10 s.')
    : t('Bütün gruplarda geçerlidir, kendi değeri olan grup hariç. Bota en geç 10 sn içinde geçer. Fiyat katı %100 iken fiyat değişmez; coin ve Suly fiyatlarının üstüne ayrıca grubun servetine göre anlık kat biner.', 'Applies to all groups except those with their own value. Reaches the bot within 10 s. At 100% a price is unchanged; coin and Suly prices also get the live multiplier from the group\'s wealth on top.')}</p>
${bolum(t('Fiyatlar', 'Prices'), t('taban fiyatın yüzdesi', '% of the base price'), v.ayarlar.fiyat)}
${bolum(t('Günlük haklar', 'Daily limits'), t('kişi başı, İstanbul gününe göre', 'per person, by Istanbul day'), v.ayarlar.hak)}
${bolum(t('Bekleme süreleri', 'Cooldowns'), t('saat', 'hours'), v.ayarlar.sure)}`)
}

export function kasaSayfasi(v) {
  return kabuk(v, 'kasa', t('Kasalar', 'Cases'), h`
${grupSecici(v, '/yonetim/kasa')}
<h2 class="bolum">${t('Kasa ayarları ', 'Case settings ')}<span class="ince">${t('bütün gruplarda geçerli, bota 10 sn içinde geçer', 'applies to all groups, reaches the bot within 10 s')}</span></h2>
<section class="pano ayarlar">${v.ayarlar.kasa.map((a) => ayarFormu(a, 'kasa', v.chat))}</section>
${v.grup ? h`<section class="izgara iki">
  <article class="pano">
    <header><h3>${t('Kasa ya da anahtar ver', 'Give a case or key')}</h3><span class="etiket">${grupAdi(v.grup)}</span></header>
    <form class="form" method="post" action="/yonetim/islem">${gizli('kasa-ver', 'kasa', { grup: v.chat })}
      <label>${t('Üye', 'Member')}${uyeSecimi(v.uyeler)}</label>
      <div class="yan-yana">
        <label>${t('Tür', 'Type')}<select name="tur"><option value="kasa">${t('Kasa', 'Case')}</option><option value="anahtar">${t('Anahtar', 'Key')}</option></select></label>
        <label>Tier<select name="tier">${KASALAR.map((k) => h`<option value="${k.tier}">T${k.tier} ${k.ad.replace(/^\S+\s/, '')}</option>`)}</select></label>
        <label>${t('Adet', 'Quantity')}<input name="miktar" value="1" inputmode="numeric" autocomplete="off" required></label>
      </div>
      <p class="kucuk">${t('Eksi adet alır. Haftalık sınırlara sayılmaz.', 'A negative quantity takes away. Does not count toward weekly limits.')}</p>
      <button class="birincil">${t('Ver', 'Give')}</button>
    </form>
  </article>
  <article class="pano">
    <header><h3>${t('Kasa yağmuru', 'Case rain')}</h3><span class="etiket">${grupAdi(v.grup)}</span></header>
    <form class="form" method="post" action="/yonetim/islem">${gizli('kasa-dagit', 'kasa', { grup: v.chat })}
      <p>${t(h`Gruptaki herkese T1-T4 arası rastgele 1 kasa. Bot dağıtıp gruba listeyi yazar, kimse etiketlenmez. <code>.kasa dağıt</code> ile aynıdır.`, h`Everyone in the group gets 1 random T1-T4 case. The bot hands them out and posts the list, nobody is tagged. Same as <code>.case giveaway</code>.`)}</p>
      ${onayKutusu(t('Herkese kasa dağıtılsın', 'Give everyone a case'))}
      <button class="birincil">${t('Sıraya koy', 'Queue')}</button>
    </form>
  </article>
</section>` : ''}
<h2 class="bolum">${t('Tier\'ler', 'Tiers')}</h2>
<div class="tablo-kap"><table class="tablo">
<thead><tr><th>Tier</th><th>${t('Kasa', 'Case')}</th><th>${t('Kasa fiyatı', 'Case price')}</th><th>${t('Anahtar', 'Key')}</th></tr></thead>
<tbody>${KASALAR.map((k) => h`<tr><td>T${k.tier}</td><td>${k.ad}</td><td>${kasaFiyati(k.tier)} coin</td><td>${anahtarFiyati(k.tier)} coin</td></tr>`)}</tbody>
</table></div>`)
}

export function yoneticilerSayfasi(v) {
  return kabuk(v, 'yoneticiler', t('Yöneticiler', 'Admins'), h`
<section class="pano">
  <header><h3>${t('Yeni kişi eklemek', 'Adding someone new')}</h3></header>
  <p>${t(h`Bota özelden <code>.yonetim kod moderatör Ali</code> ya da <code>.yonetim kod yönetici Ayşe</code> yaz, gelen kodu kişiye kendin ilet. Kod tek kullanımlık ve 10 dakika geçerli.`, h`Message the bot privately <code>.manage code moderator Ali</code> or <code>.manage code admin Ayse</code> and pass the code on yourself. The code is single use and valid for 10 minutes.`)}</p>
  <ul class="roller">
    <li>${t(h`<span class="rol-rozet sahip">👑 Sahip</span> Her şey. Yalnızca <code>.env</code>'deki sahip.`, h`<span class="rol-rozet sahip">👑 Owner</span> Everything. Only the owner in <code>.env</code>.`)}</li>
    <li>${t(h`<span class="rol-rozet yonetici">🛡️ Yönetici</span> Duyuru, ekonomi, kasalar, ayarlar, kayıt defteri.`, h`<span class="rol-rozet yonetici">🛡️ Admin</span> Announcements, economy, cases, settings, audit log.`)}</li>
    <li>${t(h`<span class="rol-rozet moderator">🎙️ Moderatör</span> Gösterge ve duyuru.`, h`<span class="rol-rozet moderator">🎙️ Moderator</span> Dashboard and announcements.`)}</li>
  </ul>
</section>
<div class="tablo-kap"><table class="tablo">
<thead><tr><th>${t('Ad', 'Name')}</th><th>${t('Rol', 'Role')}</th><th>${t('Eklendi', 'Added')}</th><th>${t('Son giriş', 'Last login')}</th><th>${t('Durum', 'Status')}</th><th></th></tr></thead>
<tbody>${v.yoneticiler.map((y) => h`<tr${y.aktif ? '' : h` class="soluk"`}>
  <td><strong>${y.ad}</strong></td>
  <td>${y.rol === 'sahip' ? h`<span class="rol-rozet sahip">👑 Sahip</span>` : h`<form class="satir-form" method="post" action="/yonetim/islem">${gizli('yonetici-rol', 'yoneticiler', { id: y.id })}
    <select name="rol">${['yonetici', 'moderator'].map((r) => h`<option value="${r}"${r === y.rol ? ' selected' : ''}>${ROLLER[r].emoji} ${ROLLER[r].ad}</option>`)}</select><button class="kucuk-dugme">${t('Değiştir', 'Change')}</button></form>`}</td>
  <td class="nowrap">${zaman(y.eklendi)}</td><td class="nowrap">${zaman(y.son_giris)}</td>
  <td>${y.aktif ? h`<span class="durum tamam">${t('Açık', 'On')}</span>` : h`<span class="durum iptal">${t('Kapalı', 'Off')}</span>`}</td>
  <td>${y.rol !== 'sahip' && y.aktif ? h`<form method="post" action="/yonetim/islem">${gizli('yonetici-kapat', 'yoneticiler', { id: y.id })}<button class="kucuk-dugme tehlike">${t('Erişimi kapat', 'Close access')}</button></form>` : ''}</td>
</tr>`)}</tbody></table></div>
<p class="kucuk">${t('Kapatılan kişinin açık oturumu hemen düşer. Yeniden açmak için yeni kod ver. Rol değişince de oturumu düşer, yeni kodla girer.', 'A closed account\'s session ends immediately. Give a new code to reopen it. Changing a role also ends the session; they log in with a new code.')}</p>`)
}

function kayitTablosu(liste) {
  return h`<div class="tablo-kap"><table class="tablo">
<thead><tr><th>${t('Zaman', 'Time')}</th><th>${t('Kim', 'Who')}</th><th>${t('İşlem', 'Action')}</th><th>${t('Ayrıntı', 'Details')}</th></tr></thead>
<tbody>${liste.map((k) => h`<tr><td class="nowrap">${zaman(k.zaman)}</td><td class="nowrap">${ROLLER[k.rol]?.emoji ?? ''} ${k.ad}</td><td class="nowrap">${k.islem}</td><td class="metin">${k.ayrinti}</td></tr>`)}</tbody>
</table></div>`
}

export function kayitSayfasi(v) {
  const s = v.suz
  const suzuldu = s.ara || s.islem || s.bas || s.bit
  return kabuk(v, 'kayit', t('Kayıt defteri', 'Audit log'), h`
<form class="suzgec" method="get" action="/yonetim/kayit">
  <label>${t('Ara', 'Search')}<input name="ara" value="${s.ara}" placeholder="${t('kişi, işlem ya da ayrıntı', 'person, action or details')}" autocomplete="off"></label>
  <label>${t('İşlem', 'Action')}<select name="islem"><option value="">${t('Hepsi', 'All')}</option>${v.islemler.map((i) => h`<option value="${i}"${i === s.islem ? ' selected' : ''}>${i}</option>`)}</select></label>
  <label>${t('Başlangıç', 'From')}<input type="date" name="bas" value="${s.bas}"></label>
  <label>${t('Bitiş', 'To')}<input type="date" name="bit" value="${s.bit}"></label>
  <div class="suzgec-dugmeler"><button class="birincil">${t('Süz', 'Filter')}</button>${suzuldu ? h`<a class="kucuk-dugme dugme-link" href="/yonetim/kayit">${t('Temizle', 'Clear')}</a>` : ''}</div>
</form>
<p class="kucuk">${v.kayitlar.length} ${t('kayıt', 'records')}${v.kayitlar.length >= 200 ? t(' (en yeni 200)', ' (newest 200)') : ''}</p>
${v.kayitlar.length ? kayitTablosu(v.kayitlar) : h`<p class="bos">${suzuldu ? t('Bu süzgece uyan kayıt yok.', 'No records match this filter.') : t('Henüz kayıt yok.', 'No records yet.')}</p>`}`)
}

export const yasakSayfasi = (v) => kabuk(v, '', t('Yetki yok', 'No permission'), h`<p class="bos">${t('Bu sayfa için rolün yetmiyor.', 'Your role cannot open this page.')}</p>`)

// Faz 91: üyeler, devlet, kumarhane, gruplar.

const adOf = (u) => u?.ad || (u?.jid ?? '').split('@')[0]
const uyeLink = (chat, jid) => `/yonetim/uye?grup=${encodeURIComponent(chat)}&id=${encodeURIComponent(jid)}`
const kisiFormu = (islem, chat, jid, ic, sinif = 'satir-form') =>
  h`<form class="${sinif}" method="post" action="/yonetim/islem">${gizli(islem, 'uye', { grup: chat, kisi: jid })}${ic}</form>`
const sureYaz = (bitis) => (bitis ? t(`bitiş ${zaman(bitis)}`, `ends ${zaman(bitis)}`) : t('kaldırılana kadar', 'until lifted'))

export function uyelerSayfasi(v) {
  const satirlar = v.uyeler.map((u) => {
    const sus = v.susturulan.has(u.jid)
    return h`<tr>
  <td><a href="${uyeLink(v.chat, u.jid)}"><strong>${adOf(u)}</strong></a><small class="blok">${u.jid.split('@')[0].slice(-6)}</small></td>
  <td class="sag">${kisa(u.xp)}</td>
  <td class="sag">${sayi.format(u.messages)}</td>
  <td class="nowrap">${zaman(u.last_seen)}</td>
  <td>${[sus && h`<span class="durum hata">${t('🔇 Susturulmuş', '🔇 Silenced')}</span>`, v.hapiste.has(u.jid) && h`<span class="durum bekliyor">${t('🚔 Hapiste', '🚔 In jail')}</span>`, u.panelde && h`<span class="durum tamam">${t('Panelde', 'On panel')}</span>`].filter(Boolean)}</td>
</tr>`
  })
  return kabuk(v, 'uyeler', t('Üyeler', 'Members'), h`
${grupSecici(v, '/yonetim/uyeler')}
<form class="arama" method="get" action="/yonetim/uyeler">
  <input type="hidden" name="grup" value="${v.chat}">
  <input name="ara" value="${v.ara}" placeholder="${t('Ad ya da numara ara…', 'Search name or number…')}" autocomplete="off">
  <button class="ikincil">${t('Ara', 'Search')}</button>
</form>
<p class="kucuk">${v.ara ? t(`${v.uyeler.length} / ${v.toplam} üye`, `${v.uyeler.length} / ${v.toplam} members`) : t(`${v.toplam} üye`, `${v.toplam} members`)}${t(' · son görülme sırasıyla. Ada tıklayınca kart açılır.', ' · by last seen. Click a name to open the card.')}</p>
${v.uyeler.length ? h`<div class="tablo-kap"><table class="tablo">
<thead><tr><th>${t('Üye', 'Member')}</th><th class="sag">XP</th><th class="sag">${t('Mesaj', 'Messages')}</th><th>${t('Son görülme', 'Last seen')}</th><th>${t('Durum', 'Status')}</th></tr></thead>
<tbody>${satirlar}</tbody></table></div>` : h`<p class="bos">${t('Üye bulunamadı.', 'Member not found.')}</p>`}`)
}

export function uyeSayfasi(v) {
  const k = v.kisi
  if (!k) return kabuk(v, 'uye', t('Üye', 'Member'), h`<p class="bos">${t('Bu grupta böyle bir üye yok.', 'No such member in this group.')} <a href="/yonetim/uyeler">${t('Üyelere dön', 'Back to members')}</a></p>`)
  const s = v.servet
  const d = v.durum ?? {}
  const rol = v.yonetici.rol
  const kasalar = v.envanter.filter((e) => e.tur === 'kasa')
  const anahtarlar = v.envanter.filter((e) => e.tur === 'anahtar')
  return kabuk(v, 'uye', adOf(k), h`
<p class="kucuk"><a href="/yonetim/uyeler?grup=${encodeURIComponent(v.chat)}">${t('← Üyeler', '← Members')}</a> · ${grupAdi(v.gruplar.find((g) => g.chat_jid === v.chat))} · <code>${k.jid}</code></p>
${v.sahip ? h`<p class="uyari-serit">👑 ${rol === 'sahip' ? t('Bu senin hesabın. Yönetici ve moderatörler sana yalnızca XP, coin ve kasa verebilir, hiçbir şey alamaz.', 'This is your account. Admins and moderators can only give you XP, coins and cases, never take anything.') : t('Bu kişi bot sahibi: ona yalnızca XP, coin ya da kasa verebilirsin, geri alamazsın.', 'This is the bot owner: you can only give them XP, coins or cases, never take any away.')}</p>` : ''}
<section class="kutucuklar">
  <div class="kutucuk"><small>${t('Net servet', 'Net wealth')}</small><strong>${s ? kisa(s.net) : '—'}</strong><span>${s ? t(`varlık ${kisa(s.varlik)} · borç ${kisa(s.borc)}`, `assets ${kisa(s.varlik)} · debt ${kisa(s.borc)}`) : ''}</span></div>
  <div class="kutucuk"><small>${t('Cüzdan', 'Wallet')}</small><strong>${kisa(k.xp)}</strong><span>banka ${s ? kisa(s.banka) : '—'}</span></div>
  <div class="kutucuk"><small>Coin</small><strong>${s ? sayi.format(s.coinAdet) : '—'}</strong><span>${s ? `≈ ${kisa(s.coin)} XP` : ''}</span></div>
  <div class="kutucuk"><small>${t('Mesaj', 'Messages')}</small><strong>${sayi.format(k.messages)}</strong><span>son ${zaman(k.last_seen)}</span></div>
</section>
<section class="izgara iki">
  <article class="pano">
    <header><h3>${t('Durum', 'Status')}</h3></header>
    <dl class="liste">
      <div><dt>Unvan</dt><dd>${d.unvan ?? '—'}</dd></div>
      <div><dt>${t('Makam', 'Office')}</dt><dd>${d.makamlar?.length ? d.makamlar.map((m) => MAKAMLAR.find((x) => x.kod === m)?.ad).join(', ') : '—'}</dd></div>
      <div><dt>Hapis</dt><dd>${d.hapis ? `🚔 ${sureYaz(d.hapis.bitis)}` : '—'}</dd></div>
      <div><dt>Ambargo</dt><dd>${d.ambargo ? `🌍 ${sureYaz(d.ambargo)}` : '—'}</dd></div>
      <div><dt>Kalkan</dt><dd>${d.kalkan ? `🛡️ ${sureYaz(d.kalkan)}` : '—'}</dd></div>
      <div><dt>${t('Susturma', 'Silence')}</dt><dd>${v.susturma ? `🔇 ${sureYaz(v.susturma.bitis)}` : '—'}</dd></div>
      <div><dt>${t('Panel hesabı', 'Panel account')}</dt><dd>${k.panelde ? t('var', 'yes') : t('yok', 'no')}</dd></div>
    </dl>
  </article>
  <article class="pano">
    <header><h3>${t('Varlıklar', 'Assets')}</h3></header>
    <dl class="liste">
      <div><dt>Suly</dt><dd>${s ? `${sulyYaz(s.kriptoBirim)} · ≈ ${kisa(s.kripto)} XP` : '—'}</dd></div>
      <div><dt>${t('Mülk', 'Property')}</dt><dd>${s ? `≈ ${kisa(s.mulk)} XP` : '—'}</dd></div>
      <div><dt>NFT</dt><dd>${s ? sayi.format(s.nftAdet) : '—'}</dd></div>
      <div><dt>${t('Kredi borcu', 'Loan debt')}</dt><dd>${s?.kredi ? kisa(s.kredi) : '—'}</dd></div>
      <div><dt>${t('Kasalar', 'Cases')}</dt><dd>${kasalar.length ? kasalar.map((e) => `T${e.tier}×${e.adet}`).join(' ') : '—'}</dd></div>
      <div><dt>${t('Anahtarlar', 'Keys')}</dt><dd>${anahtarlar.length ? anahtarlar.map((e) => `T${e.tier}×${e.adet}`).join(' ') : '—'}</dd></div>
    </dl>
  </article>
</section>
<h2 class="bolum">${t('İşlemler', 'Actions')}</h2>
<section class="izgara iki">
  ${izinVar(rol, 'moderasyon') ? h`<article class="pano">
    <header><h3>${t('Susturma', 'Silence')}</h3><span class="etiket">${t('mesajları silinir', 'their messages are deleted')}</span></header>
    ${v.susturma
      ? kisiFormu('sustur-kaldir', v.chat, k.jid, h`<button class="birincil">${t('🔊 Susturmayı kaldır', '🔊 Lift silence')}</button>`, 'form')
      : kisiFormu('sustur', v.chat, k.jid, h`<label>${t('Süre (dakika, boş = kaldırılana kadar)', 'Duration (minutes, empty = until lifted)')}<input name="dakika" inputmode="numeric" autocomplete="off" placeholder="ör. 60"></label>
      <p class="kucuk">${t('Bot grupta admin olmalı. Sahip, adminler ve bot susturulsa da WhatsApp\'ta mesajları silinmez.', 'The bot must be a group admin. Even if silenced, the owner\'s, admins\' and the bot\'s messages are not deleted on WhatsApp.')}</p>
      <button class="birincil">🔇 Sustur</button>`, 'form')}
  </article>` : ''}
  ${izinVar(rol, 'uyeDuzelt') ? h`<article class="pano">
    <header><h3>${t('Düzeltmeler', 'Fixes')}</h3></header>
    <div class="form">
      ${kisiFormu('unvan', v.chat, k.jid, h`<input name="unvan" value="${d.unvan ?? ''}" maxlength="40" placeholder="${t('Unvan (boş = kaldır)', 'Title (empty = remove)')}" autocomplete="off"><button class="kucuk-dugme">${t('Unvanı yaz', 'Set title')}</button>`)}
      ${d.hapis ? kisiFormu('hapis-cikar', v.chat, k.jid, h`<button class="kucuk-dugme">${t('🚔 Hapisten çıkar', '🚔 Release from jail')}</button>`) : ''}
      ${d.ambargo ? kisiFormu('ambargo-kaldir', v.chat, k.jid, h`<button class="kucuk-dugme">${t('🌍 Ambargoyu kaldır', '🌍 Lift embargo')}</button>`) : ''}
      ${k.panelde ? kisiFormu('panel-kapat', v.chat, k.jid, h`<button class="kucuk-dugme tehlike">${t('Panel hesabını kapat', 'Close panel account')}</button>`) : ''}
    </div>
  </article>` : ''}
  ${izinVar(rol, 'ekonomi') ? h`<article class="pano">
    <header><h3>${t('XP ya da coin', 'XP or coins')}</h3><span class="etiket">${t('basılır / yanar', 'minted / burned')}</span></header>
    ${kisiFormu('xp', v.chat, k.jid, h`<label>${t('XP (eksi alır)', 'XP (negative takes away)')}<input name="miktar" placeholder="${t('ör. 10 milyon ya da -5m', 'e.g. 10 million or -5m')}" autocomplete="off" required></label>${onayKutusu(t('Onaylıyorum', 'I confirm'))}<button class="birincil">${t('XP uygula', 'Apply XP')}</button>`, 'form')}
    <hr>
    ${kisiFormu('coin', v.chat, k.jid, h`<label>${t('Coin (eksi alır)', 'Coins (negative takes away)')}<input name="miktar" placeholder="${t('ör. 10 ya da -3', 'e.g. 10 or -3')}" inputmode="numeric" autocomplete="off" required></label>${onayKutusu(t('Onaylıyorum', 'I confirm'))}<button class="birincil">${t('Coin uygula', 'Apply coins')}</button>`, 'form')}
  </article>` : ''}
  ${izinVar(rol, 'kasa') ? h`<article class="pano">
    <header><h3>${t('Kasa ya da anahtar', 'Case or key')}</h3></header>
    ${kisiFormu('kasa-ver', v.chat, k.jid, h`<div class="yan-yana">
        <label>${t('Tür', 'Type')}<select name="tur"><option value="kasa">${t('Kasa', 'Case')}</option><option value="anahtar">${t('Anahtar', 'Key')}</option></select></label>
        <label>Tier<select name="tier">${KASALAR.map((x) => h`<option value="${x.tier}">T${x.tier}</option>`)}</select></label>
        <label>${t('Adet', 'Quantity')}<input name="miktar" value="1" inputmode="numeric" autocomplete="off" required></label>
      </div><button class="birincil">${t('Ver', 'Give')}</button>`, 'form')}
  </article>` : ''}
</section>`)
}

export function devletSayfasi(v) {
  const sd = v.secim
  const adi = (jid) => (jid ? adOf(v.uyeler.find((u) => u.jid === jid)) || jid.split('@')[0] : null)
  const bakanliklar = MAKAMLAR.filter((m) => m.yetki)
  return kabuk(v, 'devlet', t('Devlet', 'Government'), h`
${grupSecici(v, '/yonetim/devlet')}
${!sd ? h`<p class="bos">${t('Grup yok ya da veritabanı kapalı.', 'No group, or the database is closed.')}</p>` : h`
${sd.darbe ? h`<p class="uyari-serit">${t('🪖 Bu grupta darbe var: başkan seçimi askıda.', '🪖 There is a coup in this group: the presidential election is suspended.')}</p>` : ''}
<div class="tablo-kap"><table class="tablo">
<thead><tr><th>${t('Makam', 'Office')}</th><th>${t('Kimde', 'Held by')}</th><th>${t('Seçim', 'Election')}</th><th></th></tr></thead>
<tbody>${sd.makamlar.map((m) => {
    const mk = MAKAMLAR.find((x) => x.kod === m.kod)
    const sc = sd.secimler[m.kod]
    return h`<tr>
  <td class="nowrap">${mk.ad}</td>
  <td>${adi(m.sahip) ?? (m.kod === 'baskan' ? t('Sahip (seçilmiş başkan yok)', 'Owner (no elected president)') : '—')}${m.askida ? h` <span class="durum bekliyor">${m.kod === 'baskan' ? t('darbe', 'coup') : t('kayyum', 'trustee')}</span>` : ''}</td>
  <td>${sc ? h`${t(`${sc.adaylar.length} aday · bitiş ${zaman(sc.bitis)}`, `${sc.adaylar.length} candidates · ends ${zaman(sc.bitis)}`)}${sc.adaylar.length ? h`<small class="blok">${sc.adaylar.map((a) => `${adi(a.user_jid)} (${a.oy})`).join(', ')}</small>` : ''}` : '—'}</td>
  <td class="nowrap">${sc ? h`<form class="satir-form" method="post" action="/yonetim/islem">${gizli('secim-iptal', 'devlet', { grup: v.chat, makam: m.kod })}<button class="kucuk-dugme tehlike">${t('Seçimi iptal et', 'Cancel election')}</button></form>` : ''}
    ${m.askida && mk.yetki ? h`<form class="satir-form" method="post" action="/yonetim/islem">${gizli('kayyum-kaldir', 'devlet', { grup: v.chat, makam: m.kod })}<button class="kucuk-dugme">${t('Kayyumu kaldır', 'Remove trustee')}</button></form>` : ''}</td>
</tr>`
  })}</tbody></table></div>
<section class="izgara iki">
  <article class="pano">
    <header><h3>${t('Kayyum ata', 'Appoint trustee')}</h3><span class="etiket">${t('seçim askıya alınır', 'the election is suspended')}</span></header>
    <form class="form" method="post" action="/yonetim/islem">${gizli('kayyum', 'devlet', { grup: v.chat })}
      <label>${t('Bakanlık', 'Ministry')}<select name="makam">${bakanliklar.map((m) => h`<option value="${m.kod}">${m.ad}</option>`)}</select></label>
      <label>${t('Kişi', 'Person')}${uyeSecimi(v.uyeler)}</label>
      <p class="kucuk">${t(h`Makam hemen bu kişiye geçer, açık seçim iptal olur ve ücretler yanar. <code>.kayyum</code> ile aynıdır.`, h`The office passes to this person at once, the open election is cancelled and fees are lost. Same as <code>.trustee</code>.`)}</p>
      <button class="birincil">${t('Ata', 'Appoint')}</button>
    </form>
  </article>
  ${izinVar(v.yonetici.rol, 'darbe') ? h`<article class="pano tehlikeli">
    <header><h3>${t('🪖 Darbe', '🪖 Coup')}</h3><span class="etiket">${t('yalnızca sahip', 'owner only')}</span></header>
    ${sd.darbe
      ? h`<form class="form" method="post" action="/yonetim/islem">${gizli('darbe-bitir', 'devlet', { grup: v.chat })}<p>${t('Darbeyi bitirince başkanlık ve kayyumlar yerinde kalır, bütün seçimler açılır.', 'Ending the coup keeps the presidency and trustees in place and reopens all elections.')}</p><button class="birincil">${t('🕊️ Darbeyi bitir', '🕊️ End the coup')}</button></form>`
      : h`<form class="form" method="post" action="/yonetim/islem">${gizli('darbe', 'devlet', { grup: v.chat })}
      <p>${t(h`<code>.darbe</code> ile aynıdır: başkanlık sana geçer, grupta herkes etiketlenir, her üyeye özelden yazılır. 10 dakika sonra destek vermeyenlerin varlığının %60'ına el konur ve borsa çöker.`, h`Same as <code>.coup</code>: the presidency passes to you, everyone in the group is tagged and messaged privately. After 10 minutes 60% of the assets of those who did not back it are seized and the stock market crashes.`)}</p>
      <label><span>${t(h`Onay için <b>ONAYLIYORUM</b> yaz`, h`Type <b>CONFIRM</b> to confirm`)}</span><input name="onay" autocomplete="off" required></label>
      <button class="birincil tehlike-dugme">${t('Darbe yap', 'Stage a coup')}</button>
    </form>`}
  </article>` : ''}
</section>`}`)
}

/** Bakım düğmesi: kapsam '*' bütün gruplar, yoksa grup kimliği. */
function kilitDugmesi(kapsam, komut, kapali, donus, chat) {
  return h`<form class="satir-form" method="post" action="/yonetim/islem">${gizli('kilit', donus, { kapsam, komut, durum: kapali ? 'ac' : 'kapat', grup: chat ?? '' })}
  <button class="anahtar ${kapali ? 'kapali' : 'acik'}" aria-pressed="${kapali ? 'false' : 'true'}">${kapali ? t('🔧 Bakımda', '🔧 Maintenance') : t('● Açık', '● On')}</button></form>`
}

export function kumarhaneSayfasi(v) {
  const kapali = new Set(v.kilitler.filter((k) => k.chat_jid === HEPSI).map((k) => k.komut))
  return kabuk(v, 'kumarhane', t('Kumarhane', 'Casino'), h`
<p class="kucuk">${t(h`Buradaki bakım bütün gruplarda geçerlidir; tek grup için <a href="/yonetim/gruplar">${t('Gruplar', 'Groups')}</a>. Kapatılan komuta yazan "bakımda" yanıtı alır, sahip muaftır. Bota en geç 10 sn'de geçer.`, h`Maintenance here applies to all groups; for a single group use <a href="/yonetim/gruplar">Groups</a>. Anyone using a closed command gets a "maintenance" reply, the owner is exempt. It reaches the bot within 10 s.`)}</p>
<section class="izgara iki">
  <article class="pano">
    <header><h3>${t('WhatsApp kumar komutları', 'WhatsApp gambling commands')}</h3><span class="etiket">${v.komutlar.filter((k) => kapali.has(k.ad)).length} ${t('bakımda', 'under maintenance')}</span></header>
    <ul class="anahtar-liste">${v.komutlar.map((k) => h`<li><span><strong>.${k.yazi}</strong><small>${k.aciklama}</small></span>${kilitDugmesi(HEPSI, k.ad, kapali.has(k.ad), 'kumarhane')}</li>`)}</ul>
  </article>
  <article class="pano">
    <header><h3>${t('Panel oyunları', 'Panel games')}</h3><span class="etiket">${v.panelOyunlari.filter((o) => kapali.has(`panel:${o.id}`)).length} ${t('bakımda', 'under maintenance')}</span></header>
    <ul class="anahtar-liste">${v.panelOyunlari.map((o) => h`<li><span><strong>${o.ikon} ${o.ad}</strong></span>${kilitDugmesi(HEPSI, `panel:${o.id}`, kapali.has(`panel:${o.id}`), 'kumarhane')}</li>`)}</ul>
    <p class="kucuk">${t('Bakımdaki oyun lobide "🔧 Bakımda" görünür, açık el bitirilebilir.', 'A game under maintenance shows "🔧 Maintenance" in the lobby; open hands can be finished.')}</p>
  </article>
  ${izinVar(v.yonetici.rol, 'sans') ? h`<article class="pano">
    <header><h3>${t('🍀 Gizli şans', '🍀 Secret luck')}</h3><span class="etiket">${t('yalnızca sahip', 'owner only')}</span></header>
    <p>${t(h`<code>.şans</code> ile aynıdır: açıkken kaybeden çekilişlerin bir kısmı yeniden atılır. Kimse görmez.`, h`Same as <code>.luck</code>: while on, some losing draws are re-rolled. Nobody can see it.`)}</p>
    <form class="form" method="post" action="/yonetim/islem">${gizli('sans', 'kumarhane', { durum: v.sansAcik ? 'kapat' : 'ac' })}
      <p>${t('Şu an', 'Now')}: <b>${v.sansAcik ? t('açık', 'on') : t('kapalı', 'off')}</b></p>
      <button class="birincil">${v.sansAcik ? t('Kapat', 'Turn off') : t('Aç', 'Turn on')}</button>
    </form>
  </article>` : ''}
</section>`)
}

export function gruplarSayfasi(v) {
  const g = v.gruplar.find((x) => x.chat_jid === v.chat)
  const grupKilit = new Set(v.kilitler.filter((k) => k.chat_jid === v.chat).map((k) => k.komut))
  const genel = new Set(v.kilitler.filter((k) => k.chat_jid === HEPSI).map((k) => k.komut))
  const suskun = v.suskun.has(v.chat)
  const adi = (komut) => (komut.startsWith('panel:') ? `🎰 ${v.panelOyunlari.find((o) => `panel:${o.id}` === komut)?.ad ?? komut.slice(6)} (panel)` : `.${v.komutlar?.find((k) => k.ad === komut)?.yazi ?? komut}`)
  return kabuk(v, 'gruplar', t('Gruplar', 'Groups'), h`
${grupSecici(v, '/yonetim/gruplar')}
${!g ? h`<p class="bos">${t('Grup yok.', 'No group.')}</p>` : h`
<section class="izgara iki">
  <article class="pano">
    <header><h3>${t('Bot bu grupta', 'The bot in this group')}</h3><span class="etiket">${suskun ? t('🤐 susturulmuş', '🤐 silenced') : t('🗣️ konuşuyor', '🗣️ talking')}</span></header>
    <form class="form" method="post" action="/yonetim/islem">${gizli(suskun ? 'konus' : 'sus', 'gruplar', { grup: v.chat })}
      <p><code>${suskun ? t('.konuş', '.unmute') : t('.sus', '.mute')}</code> ${t('ile aynıdır.', 'does the same.')} ${suskun ? t('Bot gruba "Geri döndüm" yazar.', 'The bot writes "I\'m back" to the group.') : t('Açık oyun kapanır, bot gruba susturulduğunu yazar; komutlar ve duyurular durur, istatistik sürer.', 'The open game closes and the bot tells the group it was silenced; commands and announcements stop, stats keep counting.')}</p>
      <button class="birincil">${suskun ? t('🗣️ Konuştur', '🗣️ Let it talk') : t('🤐 Sustur', '🤐 Silence')}</button>
    </form>
  </article>
  <article class="pano">
    <header><h3>${t('Bu grupta komut kapat', 'Turn off a command in this group')}</h3></header>
    <form class="form" method="post" action="/yonetim/islem">${gizli('kilit', 'gruplar', { grup: v.chat, kapsam: v.chat, durum: 'kapat' })}
      <label>${t('Komut ya da panel oyunu', 'Command or panel game')}<select name="komut" required><option value="">${t('Seç…', 'Pick…')}</option>
        <optgroup label="${t('WhatsApp komutları', 'WhatsApp commands')}">${v.komutlar.filter((k) => !grupKilit.has(k.ad)).map((k) => h`<option value="${k.ad}">.${k.yazi} · ${k.kategoriAdi}</option>`)}</optgroup>
        <optgroup label="${t('Panel oyunları', 'Panel games')}">${v.panelOyunlari.filter((o) => !grupKilit.has(`panel:${o.id}`)).map((o) => h`<option value="panel:${o.id}">${o.ikon} ${o.ad}</option>`)}</optgroup>
      </select></label>
      <button class="birincil">${t('Bakıma al', 'Put under maintenance')}</button>
    </form>
  </article>
</section>
${v.icerik?.length && izinVar(v.yonetici.rol, 'ekonomi') ? h`<h2 class="bolum">${t('İçerik (bütün gruplar)', 'Content (all groups)')}</h2>
<section class="pano ayarlar">${v.icerik.map((a) => ayarFormu(a, 'gruplar', v.chat))}</section>` : ''}
<h2 class="bolum">${t('Bu grupta kapalı', 'Off in this group')}</h2>
${grupKilit.size ? h`<ul class="anahtar-liste pano">${[...grupKilit].map((k) => h`<li><span><strong>${adi(k)}</strong></span>${kilitDugmesi(v.chat, k, true, 'gruplar', v.chat)}</li>`)}</ul>` : h`<p class="bos">${t('Bu gruba özel kapalı komut yok.', 'No commands are off just for this group.')}</p>`}
${genel.size ? h`<p class="kucuk">${t('Bütün gruplarda bakımda', 'Under maintenance in all groups')}: ${[...genel].map(adi).join(', ')} (<a href="/yonetim/kumarhane">${t('Kumarhane', 'Casino')}</a>).</p>` : ''}`}`)
}

// Faz 92: moderasyon ve sistem.

const MB = (b) => `${(b / 1024 / 1024).toLocaleString(YEREL, { maximumFractionDigits: 1 })} MB`
const silFormu = (islem, chat, id, etiket = t('Sil', 'Delete')) =>
  h`<form class="satir-form" method="post" action="/yonetim/islem">${gizli(islem, 'sosyal', { grup: chat, id })}<button class="kucuk-dugme tehlike">${etiket}</button></form>`

export function sosyalSayfasi(v) {
  const ad = (jid) => v.adlar.get(jid) ?? jid.split('@')[0]
  const kisalt = (m) => (m.length > 160 ? `${m.slice(0, 160)}…` : m)
  return kabuk(v, 'sosyal', t('Moderasyon', 'Moderation'), h`
${grupSecici(v, '/yonetim/sosyal')}
<p class="kucuk">${t(h`Panelin sosyal bölümü. Silinen içerik geri gelmez, fotoğrafı da silinir. Engellenen kişi okur ve tepki verir ama gönderi, yorum, mesaj ve hikâye yazamaz, <code>.paylaş</code> da çalışmaz.`, h`The panel's social section. Deleted content does not come back, and its photo is deleted too. A blocked person can read and react but cannot post, comment, message or add stories, and <code>.share</code> does not work.`)}</p>
<section class="izgara iki">
  <article class="pano">
    <header><h3>${t('Yazma engeli', 'Posting block')}</h3><span class="etiket">${v.engelliler.length} engelli</span></header>
    <form class="form" method="post" action="/yonetim/islem">${gizli('engel', 'sosyal', { grup: v.chat })}
      <label>${t('Üye', 'Member')}${uyeSecimi(v.uyeler)}</label>
      <label>${t('Süre', 'Duration')}<select name="saat">${[[1, t('1 saat', '1 hour')], [6, t('6 saat', '6 hours')], [24, t('1 gün', '1 day')], [72, t('3 gün', '3 days')], [168, t('1 hafta', '1 week')], [720, t('30 gün', '30 days')]].map(([n, yazi]) => h`<option value="${n}"${n === 24 ? ' selected' : ''}>${yazi}</option>`)}</select></label>
      <button class="birincil">${t('Engelle', 'Block')}</button>
    </form>
    ${v.engelliler.length ? h`<ul class="anahtar-liste">${v.engelliler.map((e) => h`<li><span><strong>${ad(e.user_jid)}</strong><small>${t('bitiş', 'ends')} ${zaman(e.bitis)}</small></span>
      <form class="satir-form" method="post" action="/yonetim/islem">${gizli('engel-kaldir', 'sosyal', { grup: v.chat, kisi: e.user_jid })}<button class="kucuk-dugme">${t('Kaldır', 'Remove')}</button></form></li>`)}</ul>` : ''}
  </article>
  <article class="pano">
    <header><h3>${t('Açık hikâyeler', 'Open stories')}</h3><span class="etiket">${v.hikayeler.length}</span></header>
    ${v.hikayeler.length ? h`<ul class="anahtar-liste">${v.hikayeler.map((x) => h`<li><span><strong>${ad(x.user_jid)}</strong><small>${zaman(x.zaman)}${x.metin ? ` · ${x.metin}` : ''}</small></span>${silFormu('hikaye-sil', v.chat, x.id)}</li>`)}</ul>` : h`<p class="kucuk">${t('Açık hikâye yok.', 'No open stories.')}</p>`}
  </article>
</section>
<h2 class="bolum">${t('Son gönderiler', 'Recent posts')}</h2>
${v.gonderiler.length ? h`<div class="tablo-kap"><table class="tablo">
<thead><tr><th>${t('Zaman', 'Time')}</th><th>${t('Yazan', 'Author')}</th><th>${t('Gönderi', 'Post')}</th><th></th></tr></thead>
<tbody>${v.gonderiler.map((g) => h`<tr>
  <td class="nowrap">${zaman(g.zaman)}</td>
  <td class="nowrap">${ad(g.user_jid)}${g.hedef_jid ? h`<small class="blok">▸ ${ad(g.hedef_jid)}</small>` : ''}</td>
  <td class="metin">${g.medya ? '📷 ' : ''}${g.alinti_id && !g.metin ? t('↻ paylaşım', '↻ share') : kisalt(g.metin)}</td>
  <td>${silFormu('gonderi-sil', v.chat, g.id)}</td>
</tr>`)}</tbody></table></div>` : h`<p class="bos">${t('Gönderi yok.', 'No posts.')}</p>`}
<h2 class="bolum">${t('Son yorumlar', 'Recent comments')}</h2>
${v.yorumlar.length ? h`<div class="tablo-kap"><table class="tablo">
<thead><tr><th>${t('Zaman', 'Time')}</th><th>${t('Yazan', 'Author')}</th><th>${t('Yorum', 'Comment')}</th><th></th></tr></thead>
<tbody>${v.yorumlar.map((y) => h`<tr><td class="nowrap">${zaman(y.zaman)}</td><td class="nowrap">${ad(y.user_jid)}</td><td class="metin">${kisalt(y.metin)}<small class="blok">${t(`gönderi #${y.gonderi_id}`, `post #${y.gonderi_id}`)}</small></td><td>${silFormu('yorum-sil', v.chat, y.id)}</td></tr>`)}</tbody>
</table></div>` : h`<p class="bos">${t('Yorum yok.', 'No comments.')}</p>`}`)
}

export function sistemSayfasi(v) {
  const r = v.reborn
  const sonIs = v.rebornIsleri[0]
  return kabuk(v, 'sistem', t('Sistem', 'System'), h`
<section class="kutucuklar">
  <div class="kutucuk"><small>${t('Veritabanı', 'Database')}</small><strong>${MB(v.dbBoyut)}</strong><span>data/stats.db</span></div>
  <div class="kutucuk"><small>${t('Yedek', 'Backups')}</small><strong>${sayi.format(v.yedekler.length)}</strong><span>${v.yedekler[0] ? t(`en yenisi ${zaman(v.yedekler[0].zaman)}`, `newest ${zaman(v.yedekler[0].zaman)}`) : t('henüz yok', 'none yet')}</span></div>
</section>
<section class="izgara iki">
  <article class="pano">
    <header><h3>${t('Yedekler', 'Backups')}</h3><span class="etiket">${t('günde bir otomatik', 'one automatic per day')}</span></header>
    <form class="form" method="post" action="/yonetim/islem">${gizli('yedek-al', 'sistem')}
      <p>${t('Şimdi tutarlı bir kopya alınır (son 5 elle yedek kalır). Yedekler aynı sunucuda durur; sunucu giderse onlar da gider, ara sıra indir.', 'Takes a consistent copy now (the last 5 manual backups are kept). Backups live on the same server; if the server goes, so do they, so download one now and then.')}</p>
      <button class="birincil">${t('Şimdi yedek al', 'Back up now')}</button>
    </form>
    ${v.yedekler.length ? h`<ul class="anahtar-liste">${v.yedekler.map((y) => h`<li><span><strong>${y.ad}</strong><small>${zaman(y.zaman)} · ${MB(y.boyut)}</small></span><a class="kucuk-dugme dugme-link" href="/yonetim/yedek?ad=${encodeURIComponent(y.ad)}">${t('İndir', 'Download')}</a></li>`)}</ul>` : ''}
  </article>
  <article class="pano tehlikeli">
    <header><h3>♻️ Reborn</h3><span class="etiket">${grupAdi(v.gruplar.find((g) => g.chat_jid === v.chat))}</span></header>
    ${grupSecici(v, '/yonetim/sistem')}
    ${r ? h`<dl class="liste">
      <div><dt>${t('Kaçıncı reborn', 'Reborn number')}</dt><dd>${r.no}.</dd></div>
      <div><dt>${t('Hesabı olan üye', 'Members with accounts')}</dt><dd>${sayi.format(r.uye)}</dd></div>
      <div><dt>${t('Piyasadaki para', 'Money in circulation')}</dt><dd>${kisa(r.arz)} XP</dd></div>
      <div><dt>${t('Kur', 'Rate')}</dt><dd>${kisa(r.kur)} XP</dd></div>
      <div><dt>${t('Hazine', 'Treasury')}</dt><dd>${kisa(r.kasa)} XP</dd></div>
      <div><dt>${t('Yıldız alacaklar', 'Will get a star')}</dt><dd>${r.zenginler.length ? r.zenginler.map((z) => v.adlar?.get(z.user_jid) ?? z.user_jid.split('@')[0]).join(', ') : '—'}</dd></div>
    </dl>` : h`<p class="kucuk">${t('Önizleme alınamadı.', 'The preview failed.')}</p>`}
    ${sonIs ? h`<p class="kucuk">${t('Son iş', 'Last job')}: ${IS_ADI[sonIs.tur]} · ${zaman(sonIs.zaman)} · ${sonIs.sonuc || sonIs.durum}</p>` : ''}
    <form class="form" method="post" action="/yonetim/islem">${gizli('reborn', 'sistem', { grup: v.chat })}
      <p>${t(h`<code>.reborn onay</code> ile aynıdır: grupta oylama başlar, 10 dakika sonra evet fazlaysa grubun ekonomisi sıfırlanır (önce yedek alınır). Mesaj sayıları, kartlar, petler kalır.`, h`Same as <code>.reborn confirm</code>: a vote starts in the group, and after 10 minutes, if yes wins, the group economy is reset (a backup is taken first). Message counts, cards and pets stay.`)}</p>
      <label><span>${t(h`Onay için <b>ONAYLIYORUM</b> yaz`, h`Type <b>CONFIRM</b> to confirm`)}</span><input name="onay" autocomplete="off" required></label>
      <button class="birincil tehlike-dugme">${t('Oylamayı başlat', 'Start the vote')}</button>
    </form>
    <form class="satir-form" method="post" action="/yonetim/islem">${gizli('reborn-iptal', 'sistem', { grup: v.chat })}<button class="kucuk-dugme">${t('Süren oylamayı iptal et', 'Cancel the running vote')}</button></form>
  </article>
  <article class="pano">
    <header><h3>${t('Sıfır atma', 'Redenomination')}</h3><span class="etiket">${t('sunucuda, elle', 'on the server, by hand')}</span></header>
    <p>${t(h`Rakamları 1000'e böler, enflasyonu durdurmaz. Bot <b>kapalıyken</b> sunucuda çalıştırılır, panelden yapılmaz:`, h`Divides the numbers by 1000; it does not stop inflation. Run it on the server while the bot is <b>stopped</b>, not from the panel:`)}</p>
    <pre class="kod">node scripts/sifir-at.js            ${t(`# önizleme
`, `# preview
`)}node scripts/sifir-at.js --uygula   ${t('# önce yedek alır', '# takes a backup first<')}</pre>
  </article>
</section>`)
}

// Faz 93: uyarılar, grafikler, toplu işlem.

export function uyarilarSayfasi(v) {
  const duzenler = izinVar(v.yonetici.rol, 'ekonomi')
  return kabuk(v, 'uyarilar', t('Uyarılar', 'Alerts'), h`
<section class="izgara iki">
  <article class="pano">
    <header><h3>${t('📲 Bu cihaza bildirim', '📲 Alerts on this device')}</h3><span class="etiket">${t(`${v.cihaz} cihaz kayıtlı`, `${v.cihaz} devices registered`)}</span></header>
    <p>${t('Bot koptuğunda, enflasyon eşiği aştığında ya da yönetim işi takıldığında telefonuna bildirim gelir. Panel dakikada bir bakar.', 'You get a phone notification when the bot disconnects, inflation passes the threshold or an admin job gets stuck. The panel checks once a minute.')}</p>
    <div id="uyari-cihaz" class="form" data-durum="yok">
      <button type="button" class="birincil uyari-ac" hidden>${t('Bildirimleri aç', 'Turn on notifications')}</button>
      <button type="button" class="kucuk-dugme uyari-kapat" hidden>${t('Bu cihazda kapat', 'Turn off on this device')}</button>
      <p class="kucuk uyari-not">${t('Bildirim için tarayıcı desteği gerekir. iPhone\'da önce paneli Ana Ekrana ekle, oradan aç.', 'Notifications need browser support. On iPhone, add the panel to your Home Screen first and open it from there.')}</p>
    </div>
  </article>
  ${duzenler ? h`<article class="pano ayarlar">${v.ayarlar.map((a) => ayarFormu(a, 'uyarilar'))}</article>` : ''}
</section>
<h2 class="bolum">${t('Son uyarılar', 'Recent alerts')}</h2>
${v.uyarilar.length ? h`<div class="tablo-kap"><table class="tablo">
<thead><tr><th>${t('Zaman', 'Time')}</th><th>${t('Tür', 'Type')}</th><th>${t('Uyarı', 'Alert')}</th></tr></thead>
<tbody>${v.uyarilar.map((u) => h`<tr><td class="nowrap">${zaman(u.zaman)}</td><td class="nowrap">${UYARI_TURLERI[u.tur]?.emoji ?? '⚠️'} ${UYARI_TURLERI[u.tur]?.ad ?? u.tur}</td><td class="metin">${u.metin}</td></tr>`)}</tbody>
</table></div>` : h`<p class="bos">${t('Henüz uyarı yok.', 'No alerts yet.')}</p>`}`)
}

/** Sunucuda çizilen çizgi grafiği. `noktalar`: { etiket, deger } eskiden yeniye. */
function cizgiGrafik(noktalar, { ad, yaz, sinif = '' }) {
  if (noktalar.length < 2) return h`<p class="kucuk">${t(`${ad}: en az iki günlük kayıt gerekiyor.`, `${ad}: needs at least two days of records.`)}</p>`
  const en = 640
  const boy = 220
  const sol = 8
  const sag = en - 92
  const ust = 14
  const alt = boy - 32
  const d = noktalar.map((n) => n.deger)
  const enAz = Math.min(...d, 0)
  const enCok = Math.max(...d) || 1
  const x = (i) => sol + (i / (noktalar.length - 1)) * (sag - sol)
  const y = (v) => alt - ((v - enAz) / (enCok - enAz || 1)) * (alt - ust)
  const yol = noktalar.map((n, i) => `${x(i).toFixed(1)},${y(n.deger).toFixed(1)}`).join(' ')
  const izgara = [0, 0.25, 0.5, 0.75, 1].map((o) => enAz + (enCok - enAz) * o)
  const adim = Math.max(1, Math.ceil(noktalar.length / 6))
  const son = noktalar.at(-1)
  return h`<figure class="grafik ${sinif}"><figcaption><span>${ad}</span><strong>${yaz(son.deger)}</strong></figcaption>
<svg viewBox="0 0 ${en} ${boy}" role="img" aria-label="${ad}: ${t('son', 'last')} ${yaz(son.deger)}, ${t('en yüksek', 'high')} ${yaz(enCok)}">
  ${izgara.map((v) => h`<line class="g-izgara" x1="${sol}" x2="${sag}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text class="g-yazi" x="${sag + 8}" y="${(y(v) + 4).toFixed(1)}" font-size="17">${yaz(v)}</text>`)}
  ${noktalar.map((n, i) => (i % adim === 0 || i === noktalar.length - 1 ? h`<text class="g-yazi" x="${x(i).toFixed(1)}" y="${boy - 8}" font-size="17" text-anchor="${i === 0 ? 'start' : i === noktalar.length - 1 ? 'end' : 'middle'}">${n.etiket}</text>` : ''))}
  <polygon class="g-dolgu" points="${sol},${alt} ${yol} ${x(noktalar.length - 1).toFixed(1)},${alt}"/>
  <polyline class="g-hat" fill="none" stroke-width="2.5" points="${yol}"/>
  ${noktalar.map((n, i) => h`<circle class="g-nokta" r="3" cx="${x(i).toFixed(1)}" cy="${y(n.deger).toFixed(1)}"><title>${n.etiket}: ${yaz(n.deger)}</title></circle>`)}
</svg></figure>`
}

/** Günlük değişim çubukları (yüzde): artış ve düşüş ayrı renkte. */
function cubukGrafik(noktalar, { ad }) {
  if (!noktalar.length) return h`<p class="kucuk">${t(`${ad}: en az iki günlük kayıt gerekiyor.`, `${ad}: needs at least two days of records.`)}</p>`
  const en = 640
  const boy = 200
  const sol = 8
  const sag = en - 92
  const ust = 14
  const alt = boy - 32
  const enCok = Math.max(...noktalar.map((n) => Math.abs(n.deger)), 1)
  const orta = (ust + alt) / 2
  const g = (sag - sol) / noktalar.length
  const yuzdeYaz = (v) => `${v < 0 ? '-' : ''}%${Math.abs(Math.round(v)).toLocaleString(YEREL)}`
  const adim = Math.max(1, Math.ceil(noktalar.length / 6))
  return h`<figure class="grafik"><figcaption><span>${ad}</span><strong>${yuzdeYaz(noktalar.at(-1).deger)}</strong></figcaption>
<svg viewBox="0 0 ${en} ${boy}" role="img" aria-label="${ad}">
  <line class="g-izgara" x1="${sol}" x2="${sag}" y1="${orta}" y2="${orta}"/>
  <text class="g-yazi" x="${sag + 8}" y="${ust + 4}" font-size="17">${yuzdeYaz(enCok)}</text>
  <text class="g-yazi" x="${sag + 8}" y="${orta + 4}" font-size="17">%0</text>
  <text class="g-yazi" x="${sag + 8}" y="${alt + 4}" font-size="17">${yuzdeYaz(-enCok)}</text>
  ${noktalar.map((n, i) => {
    const yuk = (Math.abs(n.deger) / enCok) * (orta - ust)
    return h`<rect class="${n.deger >= 0 ? 'g-artis' : 'g-dusus'}" x="${(sol + i * g + g * 0.15).toFixed(1)}" width="${(g * 0.7).toFixed(1)}" y="${(n.deger >= 0 ? orta - yuk : orta).toFixed(1)}" height="${Math.max(yuk, 0.5).toFixed(1)}"><title>${n.etiket}: ${yuzdeYaz(n.deger)}</title></rect>`
  })}
  ${noktalar.map((n, i) => (i % adim === 0 ? h`<text class="g-yazi" x="${(sol + i * g + g / 2).toFixed(1)}" y="${boy - 8}" font-size="17" text-anchor="${i === 0 ? 'start' : 'middle'}">${n.etiket}</text>` : ''))}
</svg></figure>`
}

const gunEtiketi = (gun) => new Intl.DateTimeFormat(YEREL, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${gun}T00:00:00Z`))

export function grafikSayfasi(v) {
  const gunler = v.gunler.map((r) => ({ ...r, etiket: gunEtiketi(r.day) }))
  const enflasyon = gunler.slice(1).map((r, i) => ({ etiket: r.etiket, deger: gunler[i].kur ? ((r.kur - gunler[i].kur) / gunler[i].kur) * 100 : 0 }))
  const e = v.grup?.ekonomi
  const hazineli = gunler.filter((r) => r.kasa > 0)
  return kabuk(v, 'grafik', 'Ekonomi grafikleri', h`
${grupSecici(v, '/yonetim/grafik')}
<p class="kucuk">${t(`Her nokta günün açılış kaydıdır (günün ilk mesajında yazılır), son 60 gün. Bugünün anlık değerleri: kur ${e ? kisa(e.kur) : '—'}, piyasa ${e ? kisa(e.anlik) : '—'}, hazine ${e ? kisa(e.kasa) : '—'}.`, `Each point is the day's opening record (written with the day's first message), last 60 days. Today's live values: rate ${e ? kisa(e.kur) : '—'}, market ${e ? kisa(e.anlik) : '—'}, treasury ${e ? kisa(e.kasa) : '—'}.`)}</p>
<section class="izgara iki grafikler">
  ${cizgiGrafik(gunler.map((r) => ({ etiket: r.etiket, deger: r.kur })), { ad: 'Coin kuru (XP)', yaz: kisa })}
  ${cubukGrafik(enflasyon, { ad: t('Günlük kur değişimi', 'Daily rate change') })}
  ${cizgiGrafik(gunler.map((r) => ({ etiket: r.etiket, deger: r.arz })), { ad: 'Piyasadaki para (XP)', yaz: kisa, sinif: 'g-mavi' })}
  ${hazineli.length >= 2 ? cizgiGrafik(hazineli.map((r) => ({ etiket: r.etiket, deger: r.kasa })), { ad: t('Hazine (XP)', 'Treasury (XP)'), yaz: kisa, sinif: 'g-sari' }) : h`<p class="kucuk">${t('Hazine grafiği bu sürümden sonraki günlerde dolar.', 'The treasury chart fills in on days after this version.')}</p>`}
  ${cizgiGrafik(v.maaslar.map((r) => ({ etiket: gunEtiketi(r.day), deger: r.toplam })), { ad: t('Günlük maaş (XP)', 'Daily wages (XP)'), yaz: kisa, sinif: 'g-mor' })}
</section>`)
}

export function topluSayfasi(v) {
  return kabuk(v, 'toplu', t('Toplu işlem', 'Bulk action'), h`
${grupSecici(v, '/yonetim/toplu')}
<form class="pano form" method="post" action="/yonetim/islem">${gizli('toplu', 'toplu', { grup: v.chat })}
  <div class="yan-yana">
    <label>${t('Ne', 'What')}<select name="tur"><option value="xp">XP</option><option value="coin">Coin</option><option value="kasa">${t('Kasa', 'Case')}</option><option value="anahtar">${t('Anahtar', 'Key')}</option></select></label>
    <label>${t('Miktar (eksi alır)', 'Amount (negative takes away)')}<input name="miktar" placeholder="${t('ör. 1 milyon, 5, -2', 'e.g. 1 million, 5, -2')}" autocomplete="off" required></label>
    <label>Tier (kasa/anahtar)<select name="tier">${KASALAR.map((k) => h`<option value="${k.tier}">T${k.tier}</option>`)}</select></label>
  </div>
  <fieldset class="secim">
    <legend>Kime</legend>
    <label class="onay"><input type="radio" name="hedef" value="hepsi" checked> ${t(`Herkes (${v.uyeler.length} kişi, bot hariç)`, `Everyone (${v.uyeler.length} people, bot excluded)`)}</label>
    <label class="onay"><input type="radio" name="hedef" value="aktif"> ${t('Son 7 günde yazanlar', 'Wrote in the last 7 days')}</label>
    <label class="onay"><input type="radio" name="hedef" value="secili"> ${t('Yalnızca aşağıda seçtiklerim', 'Only the ones I pick below')}</label>
  </fieldset>
  <details class="uye-secim"><summary>${t('Üye seç', 'Pick members')} (${v.uyeler.length})</summary>
    <div class="uye-kutular">${v.uyeler.map((u) => h`<label class="onay"><input type="checkbox" name="kisiler" value="${u.jid}"> ${adOf(u)} <small>${kisa(u.xp)} XP</small></label>`)}</div>
  </details>
  <p class="kucuk">${t('XP ve coin basılır ya da yanar (hazineden çıkmaz). Kasa ve anahtar haftalık sınırlara sayılmaz. Bakiye sıfırın altına inmez.', 'XP and coins are minted or burned (not taken from the treasury). Cases and keys do not count toward weekly limits. Balances never go below zero.')}</p>
  ${onayKutusu(t('Bu işlemin seçilen herkese uygulanacağını biliyorum', 'I know this applies to everyone selected'))}
  <button class="birincil">${t('Uygula', 'Apply')}</button>
</form>`)
}
