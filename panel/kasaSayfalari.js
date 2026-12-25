// Panelin ödül bölümü (Faz 89): Kasalar, Çark ve Coin Market. Kurallar lib/stats.js'tedir, burada yalnızca HTML çizilir.
// Kasa açılışı ve çark sonucu işlem anında sunucuda belli olur; sayfa onları kart olarak çizer, panel/kasa.js oynatır.
// Betik yoksa sonuç düz görünür.
import { ODULLER as CARK_ODULLERI } from '../lib/cark.js'
import { COIN_URUNLERI, katliCoin } from '../lib/coin.js'
import { KASALAR, RENKLER } from '../lib/sandik.js'
import { RENKLER as ISIM_RENKLERI, ROZETLER } from '../lib/prestij.js'
import { anahtarFiyati, ayarDeger, coinMarketTaban, kasaFiyati } from '../lib/ayarlar.js'
import { binlik, kisaTutar } from '../lib/sayi.js'
import { TOPLU_ACMA_AZAMI } from '../lib/stats.js'
import { h, nftAdresi } from './sayfalar.js'
import { satir, sayfa } from './hesapSayfalari.js'
import { hesapLink } from './oyunSayfalari.js'
import { t, YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)
const yuzde = (n) => `%${new Intl.NumberFormat(YEREL, { maximumFractionDigits: 1 }).format(n)}`
const dakika = (ms) => {
  const dk = Math.max(1, Math.ceil(ms / 60_000))
  return dk >= 60 ? `${Math.floor(dk / 60)} sa ${dk % 60} dk` : `${dk} dk`
}

/** Formun ortak gizli alanları. Tutar alanının adı `tutar`'dır (oyun.js `miktar` alanlarını eşitler). */
const gizli = (chat, sayfaAdi, islem, urun = '') =>
  h`<input type="hidden" name="grup" value="${chat}"><input type="hidden" name="sayfa" value="${sayfaAdi}"><input type="hidden" name="islem" value="${islem}"><input type="hidden" name="urun" value="${urun}">`

/** Bildirimde animasyon varsa sayfanın üstündeki düz bildirim çizilmez, sonucu kart gösterir. */
const bildirimsiz = (veri) => ({ ...veri, durum: { ...veri.durum, bildirim: null } })

// --- Kasalar -----------------------------------------------------------------------------

/** Şeritteki kutunun simgesi ve kısa yazısı. */
function kutu(odul) {
  if (odul.tur === 'coin') return { ikon: '🪙', yazi: t(`${odul.adet} coin`, `${odul.adet} coins`) }
  if (odul.tur === 'suly') return { ikon: '🟠', yazi: `${odul.adet.toLocaleString('tr-TR')} Suly` }
  if (odul.tur === 'kart') return { ikon: '🃏', yazi: t('Kart', 'Card') }
  if (odul.tur === 'unvan') return { ikon: '🏷️', yazi: t('Unvan', 'Title') }
  if (odul.no) return { ikon: '👑', yazi: 'Suly NFT' }
  return { ikon: '🖼️', yazi: 'NFT' }
}

function acilisKarti(a) {
  return h`<section id="kasa-acilis" class="kart kasa-acilis r-${a.renk}" data-renk="${a.renk}" data-kazanan="38" aria-live="polite">
  <h2>🎁 ${a.ad}</h2>
  <div class="kasa-alan">
  <div class="kasa-sahne t${a.tier}" aria-hidden="true">
    <span class="sahne-isik"></span>
    <span class="sandik"><span class="sandik-kapak"></span><span class="sandik-govde"><span class="sandik-kilit"></span></span></span>
  </div>
  <div class="serit-pencere" aria-hidden="true">
    <span class="serit-hiz"></span>
    <span class="serit-isaret"></span>
    <ol class="serit">${a.serit.map((o) => {
      const k = kutu(o)
      return h`<li class="r-${o.renk}"><b>${k.ikon}</b><small>${k.yazi}</small></li>`
    })}</ol>
  </div>
  </div>
  <div class="kasa-sonuc">
    <span class="sonuc-isin" aria-hidden="true"></span>
    ${a.nft ? h`<img src="${nftAdresi(a.nft)}" alt="" width="120" height="120" loading="lazy">` : ''}
    <p><span class="rozet r-${a.renk}">${RENKLER[a.renk].ad}</span> ${a.metin}</p>
  </div>
  <button type="button" class="kasa-gec ikincil" hidden>${t('Geç ⏩', 'Skip ⏩')}</button>
</section>`
}

/** Toplu açmanın sonucu (`.kasa aç hepsi`'nin paneldeki hali): animasyon yok, ödüller tek kartta. */
function topluKarti(o) {
  return h`<section id="kasa-toplu" class="kart hesap-kart" aria-live="polite">
  <h2>${t(`🎁 ${o.adet} kasa açıldı`, `🎁 ${o.adet} cases opened`)}</h2>
  ${o.coin ? satir('🪙', t('Gelen coin', 'Coins won'), `+${binlik(o.coin)}`) : ''}
  ${o.suly ? satir('🟠', t('Gelen Suly', 'Suly won'), `+${binlik(o.suly)}`) : ''}
  <ul class="toplu-liste">${o.kutular.map((k) => h`<li class="r-${k.renk}"><span>${k.metin}</span><b>${k.adet > 1 ? `×${k.adet}` : ''}</b></li>`)}</ul>
  ${o.kalan ? h`<p class="not">${t(`${o.kalan} kasa daha açılabilir.`, `${o.kalan} more can be opened.`)}</p>` : ''}
</section>`
}

/** Aynı tier'den kasa ve anahtar eşleşen çift sayısı. */
const acilabilir = (d, k) => Math.min(d.kasa[k.tier] ?? 0, d.anahtar[k.tier] ?? 0)

const topluForm = (chat, urun, adet) => h`<form class="islem duz" method="post" action="/oyun/islem">${gizli(chat, 'kasa', 'kasa-toplu', urun)}
    <button class="ikincil">${urun === 'hepsi'
      ? t(`🎁 BÜTÜN KASALARI AÇ (${Math.min(adet, TOPLU_ACMA_AZAMI)})`, `🎁 OPEN ALL CASES (${Math.min(adet, TOPLU_ACMA_AZAMI)})`)
      : t(`HEPSİNİ AÇ (${Math.min(adet, TOPLU_ACMA_AZAMI)})`, `OPEN ALL (${Math.min(adet, TOPLU_ACMA_AZAMI)})`)}</button>
  </form>`

function tierKarti(chat, k, d) {
  const kasa = d.kasa[k.tier] ?? 0
  const anahtar = d.anahtar[k.tier] ?? 0
  const acilir = kasa > 0 && anahtar > 0
  const toplam = k.oduller.reduce((a, o) => a + o.agirlik, 0)
  return h`<article class="tier-kart t${k.tier}">
  <div class="tier-ust">
    <span class="tier-ikon" aria-hidden="true">${k.ad.split(' ')[0]}</span>
    <span class="tier-ad"><strong>${k.ad.replace(/^\S+\s/, '')}</strong><small>Tier ${k.tier}</small></span>
    <span class="tier-sayi">${t(h`<b>${kasa}</b> kasa · `, h`<b>${kasa}</b> cases · `)}<b>${anahtar}</b> 🔑</span>
  </div>
  <form class="islem duz" method="post" action="/oyun/islem">${gizli(chat, 'kasa', 'kasa-ac', k.tier)}
    <button class="${acilir ? 'kasa-ac-dugme' : 'ikincil'}"${acilir ? '' : ' disabled'}>${acilir ? t('🎁 AÇ', '🎁 OPEN') : kasa ? t('🔑 Anahtar gerekli', '🔑 Key needed') : t('Kasa yok', 'No case')}</button>
  </form>
  ${acilabilir(d, k) > 1 ? topluForm(chat, k.tier, acilabilir(d, k)) : ''}
  <div class="tier-al">
    <form class="islem" method="post" action="/oyun/islem">${gizli(chat, 'kasa', 'kasa-al', k.tier)}
      <label class="alan">${t(h`<small>Kasa · ${binlik(kasaFiyati(k.tier))} coin</small>`, h`<small>Case · ${binlik(kasaFiyati(k.tier))} coins</small>`)}<input name="tutar" value="1" inputmode="numeric" autocomplete="off" required></label>
      <button class="ikincil">${t('AL', 'BUY')}</button>
    </form>
    <form class="islem" method="post" action="/oyun/islem">${gizli(chat, 'kasa', 'anahtar-al', k.tier)}
      <label class="alan">${t(h`<small>Anahtar · ${binlik(anahtarFiyati(k.tier))} coin</small>`, h`<small>Key · ${binlik(anahtarFiyati(k.tier))} coins</small>`)}<input name="tutar" value="1" inputmode="numeric" autocomplete="off" required></label>
      <button class="ikincil">${t('AL', 'BUY')}</button>
    </form>
  </div>
  <details class="tier-icerik"><summary>${t('İçinden neler çıkar?', 'What\'s inside?')}</summary>
    <ul>${k.oduller.map((o) => h`<li class="r-${o.renk}"><span>${o.etiket}</span><b>${yuzde((o.agirlik * 100) / toplam)}</b></li>`)}</ul>
  </details>
</article>`
}

export function kasaSayfasi(veri) {
  const { chat, durum, kasalar } = veri
  const d = kasalar.sandik
  const a = durum.bildirim?.kasaAc
  const toplu = durum.bildirim?.kasaToplu
  if (!d) return sayfa(t('Kasalar', 'Cases'), t('🎁 Kasalar', '🎁 Cases'), 'kasa', veri, h`<p class="not">${t('Kasa deposu şu an kapalı.', 'The case depot is closed right now.')}</p>`)
  const acilir = KASALAR.reduce((n, k) => n + acilabilir(d, k), 0)
  const sahip = KASALAR.flatMap((k) => [
    ...((d.kasa[k.tier] ?? 0) > 0 ? [{ deger: `kasa:${k.tier}`, ad: `${k.ad} (${d.kasa[k.tier]})` }] : []),
    ...((d.anahtar[k.tier] ?? 0) > 0 ? [{ deger: `anahtar:${k.tier}`, ad: t(`T${k.tier} anahtar (${d.anahtar[k.tier]})`, `T${k.tier} key (${d.anahtar[k.tier]})`) }] : []),
  ])
  return sayfa(t('Kasalar', 'Cases'), t('🎁 Kasalar', '🎁 Cases'), 'kasa', a || toplu ? bildirimsiz(veri) : veri, h`
${a ? acilisKarti(a) : ''}
${toplu ? topluKarti(toplu) : ''}
${d.yeniAnahtar.length ? h`<p class="bildirim oldu">${t('🔑 Gece anahtarın geldi: ', '🔑 Your nightly key arrived: ')}${d.yeniAnahtar.map((n) => `T${n}`).join(', ')}</p>` : ''}
<section class="kart hesap-kart">
  <h2>${t('Deponda', 'Your stash')}</h2>
  ${satir('🪙', t('Coinin', 'Your coins'), a?.coinEk
    // Kazanılan coin animasyon bitmeden görünmesin: kasa.js açılışta eski değeri yazar, bitince bunu geri koyar.
    ? h`<span class="kasa-coin" data-eski="${sayi.format(d.coin - a.coinEk)}">${sayi.format(d.coin)}</span>`
    : sayi.format(d.coin))}
  ${satir('🎰', t('Bu hafta kumardan düşen', 'Dropped from gambling this week'), `${d.hafta.kumar}/${ayarDeger('kasaHaftalikKumar')}`)}
  ${satir('🥷', t('Bu hafta soygundan düşen', 'Dropped from robbery this week'), `${d.hafta.soygun}/${ayarDeger('kasaHaftalikSoygun')}`)}
  ${satir('🛒', t('Bu hafta coinle alınan kasa', 'Cases bought with coins this week'), `${d.hafta.alim}/${ayarDeger('kasaHaftalikAlim')}`)}
  ${acilir > 1 ? topluForm(chat, 'hepsi', acilir) : ''}
  <div class="tier-liste">${KASALAR.map((k) => tierKarti(chat, k, d))}</div>
  <p class="not">${t('Kasa aynı tier\'den bir anahtarla açılır. Her gece herkese 1 rastgele anahtar gelir, buraya girince verilir. Kasa WhatsApp\'taki kumarda kazanınca ve başarılı soygunda düşük olasılıkla düşer; panel kumarında düşmez.', 'A case opens with a key of the same tier. Everyone gets 1 random key every night, handed out when you visit this page. Cases drop with a small chance when you win at gambling on WhatsApp or pull off a robbery; panel gambling does not drop them.')}</p>
</section>
${sahip.length ? h`<section class="kart hesap-kart">
  <h2>${t('Devret', 'Transfer')}</h2>
  <form class="islem kasa-devret" method="post" action="/oyun/islem"><input type="hidden" name="grup" value="${chat}"><input type="hidden" name="sayfa" value="kasa"><input type="hidden" name="islem" value="kasa-devret">
    <label class="alan">${t(h`<small>Ne</small>`, h`<small>What</small>`)}<select name="urun" required>${sahip.map((s) => h`<option value="${s.deger}">${s.ad}</option>`)}</select></label>
    <label class="alan">${t(h`<small>Kime</small>`, h`<small>To</small>`)}<select name="hedef" required><option value="">${t('Seç…', 'Pick…')}</option>${kasalar.uyeler.map((u) => h`<option value="${u.jid}">${u.ad}</option>`)}</select></label>
    <label class="alan adet">${t(h`<small>Adet</small>`, h`<small>Qty</small>`)}<input name="tutar" value="1" inputmode="numeric" autocomplete="off" required></label>
    <button class="ikincil">${t('DEVRET', 'TRANSFER')}</button>
  </form>
  <p class="not">${t('Borçluyken ve ambargodayken devredilemez.', 'You cannot transfer while in debt or under embargo.')}</p>
</section>` : ''}`)
}

// --- Çark --------------------------------------------------------------------------------

const DILIM = 360 / CARK_ODULLERI.length
const RENK = ['#7c3aed', '#1d4ed8', '#0f766e', '#b45309', '#be123c', '#4338ca', '#047857', '#a21caf', '#c2410c']


// Dilim yazısı dar: XP ödülü kısa sayıyla yazılır (`+1,2 Mn`), tutar kurla değiştiği için durumdan gelir.
const dilimYazisi = (o, dilim) => (dilim?.xp ? `+${kisaTutar(dilim.xp)}` : o.bonus ? `${(100 + o.bonus) / 100}${t(' kat XP', 'x XP')}` : o.etiket.split(' ').slice(1).join(' ').slice(0, 12))

function carkSvg(donus, dilimler) {
  const r = 140
  const nokta = (aci) => {
    const aci_r = (aci * Math.PI) / 180
    return `${(150 + r * Math.sin(aci_r)).toFixed(2)} ${(150 - r * Math.cos(aci_r)).toFixed(2)}`
  }
  const yollar = CARK_ODULLERI.map((o, i) => {
    const bas = i * DILIM
    const orta = bas + DILIM / 2
    const ikon = o.ikon ?? o.etiket.split(' ')[0]
    return h`<path d="M150 150 L${nokta(bas)} A${r} ${r} 0 0 1 ${nokta(bas + DILIM)} Z" fill="${RENK[i % RENK.length]}" stroke="#0d0d14" stroke-width="2"/>
    <g transform="rotate(${orta} 150 150)"><text x="150" y="44" font-size="22" text-anchor="middle">${ikon}</text>
    <text x="150" y="66" font-size="10" font-weight="bold" fill="#ffffff" text-anchor="middle">${dilimYazisi(o, dilimler?.[i])}</text></g>`
  })
  return h`<svg class="cark-svg" viewBox="0 0 300 300" width="300" height="300" role="img" aria-label="${t('Şans çarkı', 'Wheel of fortune')}">
  <g class="cark-teker" transform="rotate(${donus} 150 150)">${yollar}<circle cx="150" cy="150" r="26" fill="#0d0d14" stroke="#f5c542" stroke-width="4"/></g>
  <circle cx="150" cy="150" r="144" fill="none" stroke="#f5c542" stroke-width="6"/>
</svg>`
}

export function carkSayfasi(veri) {
  const { chat, durum, cark } = veri
  const sonuc = durum.bildirim?.cark
  // Kazanan dilimin ortası tepedeki oka gelir; küçük sapma her dönüşü ayrı gösterir, dilimin dışına taşmaz.
  const donus = sonuc ? (360 - (sonuc.dilim * DILIM + DILIM / 2) + (Math.random() - 0.5) * DILIM * 0.6 + 360) % 360 : 0
  const simdi = Date.now()
  return sayfa(t('Çark', 'Wheel'), t('🎡 Şans çarkı', '🎡 Wheel of fortune'), 'cark', sonuc ? bildirimsiz(veri) : veri, h`
<section id="cark-kutu" class="kart cark-kart${sonuc ? ' sonuclu' : ''}"${sonuc ? h` data-donus="${donus.toFixed(2)}"` : ''} aria-live="polite">
  <div class="cark-sahne"><span class="cark-ok" aria-hidden="true"></span><div class="cark-don">${carkSvg(donus, cark?.dilimler)}</div></div>
  ${sonuc ? h`<p class="cark-sonuc">🎉 ${durum.bildirim.tamam}</p>` : ''}
  <div class="isler">
    <form class="islem duz" method="post" action="/oyun/islem">${gizli(chat, 'cark', 'cark')}
      <button class="buyuk-dugme"${cark?.kalan > 0 ? '' : ' disabled'}>${t('🎡 ÇEVİR', '🎡 SPIN')}${cark ? ` (${Math.max(0, cark.kalan)}/${ayarDeger('carkUcretsiz')})` : ''}</button></form>
    ${cark && cark.kalan <= 0 ? h`<form class="islem duz" method="post" action="/oyun/islem">${gizli(chat, 'cark', 'cark', 'ekstra')}
      <button class="sicak"${cark.ekstraKalan > 0 ? '' : ' disabled'}>${t('💸 EKSTRA · ', '💸 EXTRA · ')}${sayi.format(cark.ekstraFiyat)} XP (${Math.max(0, cark.ekstraKalan)}/${ayarDeger('carkEkstraGunluk')})</button></form>` : ''}
  </div>
  ${cark?.yenilenme ? h`<p class="not">${t(`Ücretsiz hakların ${dakika(cark.yenilenme - simdi)} sonra yenilenir.`, `Your free spins refresh in ${dakika(cark.yenilenme - simdi)}.`)}</p>` : ''}
  ${cark?.bonus ? h`<p class="not">${t(`🚀 Aktif bonus: oyunlardan ${(100 + cark.bonus.yuzde) / 100} kat XP, ${dakika(cark.bonus.bitis - simdi)} kaldı.`, `🚀 Active bonus: ${(100 + cark.bonus.yuzde) / 100}x XP from games, ${dakika(cark.bonus.bitis - simdi)} left.`)}</p>` : ''}
  <p class="not">${t(h`24 saatte ${ayarDeger('carkUcretsiz')} ücretsiz hak, WhatsApp'taki <code>.çark</code> ile aynıdır.`, h`${ayarDeger('carkUcretsiz')} free spins every 24 hours, shared with <code>.wheel</code> on WhatsApp.`)}</p>
</section>`)
}

// --- Coin Market -------------------------------------------------------------------------

/** İsim rengi ve rozet (Faz 109). Form `urun` alanı "renk:altin" taşır. */
function susBolumu(chat, cm, coin) {
  const { sus } = cm
  const fiyat = (o) => katliCoin(o.fiyat, cm.kat)
  const oge = (tur, o, sahip, secili) => h`<div class="market-urun sus-urun">
    <span>${tur === 'renk' ? h`<span class="sus-ornek renk-${o.kod}">Aa</span> ` : `${o.emoji} `}${o.ad}</span>
    ${secili
      ? h`<form method="post" action="/oyun/islem">${gizli(chat, 'coinmarket', 'sus-tak', `${tur}:`)}<button class="ikincil">${t('✅ Takılı · çıkar', '✅ Worn · remove')}</button></form>`
      : sahip
        ? h`<form method="post" action="/oyun/islem">${gizli(chat, 'coinmarket', 'sus-tak', `${tur}:${o.kod}`)}<button>${t('Tak', 'Wear')}</button></form>`
        : h`<form method="post" action="/oyun/islem">${gizli(chat, 'coinmarket', 'sus-al', `${tur}:${o.kod}`)}<button class="${coin >= fiyat(o) ? '' : 'ikincil'}">🪙 ${sayi.format(fiyat(o))}</button></form>`}
  </div>`
  return h`<section class="kart hesap-kart">
  <h2>${t('🎨 İsim rengi ve rozet', '🎨 Name color and badge')}</h2>
  <div class="market-liste">${ISIM_RENKLERI.map((r) => oge('renk', r, sus.renkler.includes(r.kod), sus.renk === r.kod))}</div>
  <div class="market-liste">${ROZETLER.map((r) => oge('rozet', r, sus.rozetler.includes(r.kod), sus.rozet === r.kod))}</div>
  <p class="not">${t('Renk sosyal bölümde adını boyar, rozet adının yanında görünür. Alınan süs senin kalır, istediğin zaman değiştirirsin. Ödenen coin yanar.', 'The color paints your name in the social section, the badge shows next to it. Bought styles stay yours, swap them any time. Coins paid are burned.')}</p>
</section>`
}

/** Haftanın müzayedesi (Faz 109). */
function muzayedeBolumu(chat, cm, coin) {
  const m = cm.muzayede
  const benim = m.enYuksek?.user === cm.ben
  return h`<section class="kart hesap-kart">
  <h2>${t('🔨 Haftanın müzayedesi', '🔨 Auction of the week')}</h2>
  ${satir('🏷️', t('Lot', 'Lot'), m.lot.unvan)}
  ${satir('💰', t('En yüksek teklif', 'Top bid'), m.enYuksek ? `${sayi.format(m.enYuksek.teklif)} coin · ${benim ? t('sen', 'you') : cm.teklifci}` : t('henüz yok', 'none yet'))}
  ${satir('⏳', t('Kalan', 'Left'), dakika(m.bitis - cm.simdi))}
  <form class="islem" method="post" action="/oyun/islem">${gizli(chat, 'coinmarket', 'muzayede-teklif')}
    <label class="alan">${t(h`<small>Teklif (coin)</small>`, h`<small>Bid (coins)</small>`)}<input name="tutar" value="${m.asgari}" inputmode="numeric" autocomplete="off" required></label>
    <button class="${coin >= m.asgari ? '' : 'ikincil'}">${t('🔨 Teklif ver', '🔨 Bid')}</button>
  </form>
  ${m.son ? h`<p class="not">${t(`🏆 Son kazanan: ${cm.sonKazanan} — ${m.son.unvan} (${sayi.format(m.son.teklif)} coin)`, `🏆 Last winner: ${cm.sonKazanan} — ${m.son.unvan} (${sayi.format(m.son.teklif)} coins)`)}</p>` : ''}
  <p class="not">${t(`Bu unvan yalnızca müzayededen çıkar. Her teklif öncekinden en az %10 yüksek olmalı; coin teklifte alınır, geçilirsen geri gelir. Hafta pazartesi biter, kazanan unvanı alır, coin yanar.`, `This title only comes from the auction. Each bid must be at least 10% above the last; coins are taken on bidding and returned if you are outbid. The week ends on Monday, the winner gets the title and the coins burn.`)}</p>
</section>`
}

export function coinMarketSayfasi(veri) {
  const { chat, durum, cm } = veri
  const coin = durum.coin?.bakiye ?? 0
  return sayfa('Coin Market', t('🛒 Coin Market', '🛒 Coin Market'), 'coinmarket', veri, h`
<section class="kart hesap-kart">
  <h2>${t('Ürünler', 'Items')}</h2>
  ${satir('🪙', t('Coinin', 'Your coins'), sayi.format(coin))}
  ${cm.kat > 1 ? satir('📈', t('Fiyat katı', 'Price multiplier'), `x${sayi.format(cm.kat)}`) : ''}
  <div class="market-liste">${COIN_URUNLERI.map((u, i) => h`<form class="market-urun" method="post" action="/oyun/islem">${gizli(chat, 'coinmarket', 'coinmarket-al', i + 1)}
    <span>${u.ad.replace(/`/g, '')}</span>
    ${u.topluHaciz || u.sigortaDelici ? h`<small>${u.sigortaDelici ? t('WhatsApp\'ta .hacizall delici', '.seizeall breaker on WhatsApp') : t('WhatsApp\'ta .hacizall', '.seizeall on WhatsApp')}</small>` : h`<button class="${coin >= katliCoin(coinMarketTaban(u.fiyat), cm.kat) ? '' : 'ikincil'}">🪙 ${sayi.format(katliCoin(coinMarketTaban(u.fiyat), cm.kat))}</button>`}
  </form>`)}</div>
  <p class="not">${t(h`Coinin yoksa <a href="${hesapLink(chat, 'coin')}">🪙 Coin borsası</a>ndan al.`, h`No coins? Get some at the <a href="${hesapLink(chat, 'coin')}">🪙 Coin exchange</a>.`)}</p>
</section>
<section class="kart hesap-kart">
  <h2>${t('🎁 Kasalar ve anahtarlar', '🎁 Cases and keys')}</h2>
  <div class="market-liste">${KASALAR.map((k) => h`<div class="market-urun kasa-urun">
    <span>${k.ad} <small>T${k.tier}</small></span>
    <form method="post" action="/oyun/islem">${gizli(chat, 'coinmarket', 'kasa-al', k.tier)}<button class="${coin >= kasaFiyati(k.tier) ? '' : 'ikincil'}">🎁 ${binlik(kasaFiyati(k.tier))}</button></form>
    <form method="post" action="/oyun/islem">${gizli(chat, 'coinmarket', 'anahtar-al', k.tier)}<button class="${coin >= anahtarFiyati(k.tier) ? '' : 'ikincil'}">🔑 ${binlik(anahtarFiyati(k.tier))}</button></form>
  </div>`)}</div>
  <p class="not">${t(h`Coinle haftada en çok ${ayarDeger('kasaHaftalikAlim')} kasa alınır, anahtar sınırsız. Açmak için <a href="${hesapLink(chat, 'kasa')}">🎁 Kasalar</a>.`, h`You can buy at most ${ayarDeger('kasaHaftalikAlim')} cases a week with coins, keys are unlimited. To open them: <a href="${hesapLink(chat, 'kasa')}">🎁 Cases</a>.`)}</p>
</section>
${cm ? susBolumu(chat, cm, coin) : ''}
${cm?.muzayede ? muzayedeBolumu(chat, cm, coin) : ''}`)
}
