// Panelin Emlak sayfası: mülk alma, satma, devretme ve efsaneviye yükseltme. Kurallar `lib/stats.js`'tedir
// (mulkAl, mulkSat, mulkDevret, mulkYukselt), burada yalnızca HTML çizilir. Yükseltmenin sonucu işlem anında
// belli olur; sayfa onu sandık kartı olarak çizer, panel/emlak.js açılışı oynatır. Betik yoksa sonuç düz görünür.
import { bozdurmaDegeri, katliCoin } from '../lib/coin.js'
import { MULKLER, YUKSELTME_ADEDI, yukseltmeSansi } from '../lib/mulk.js'
import { BAKIM_AZAMI_GUN, BAKIM_ESIK, BAKIM_YUZDE, bakimUcreti } from '../lib/prestij.js'
import { h } from './sayfalar.js'
import { satir, sayfa } from './hesapSayfalari.js'
import { hesapLink } from './oyunSayfalari.js'
import { t, YEREL } from '../lib/dil.js'
import { mulkAnlik, mulkTaban } from '../lib/ayarlar.js'

const sayi = new Intl.NumberFormat(YEREL)
const kompakt = new Intl.NumberFormat(YEREL, { notation: 'compact', maximumFractionDigits: 1 })
// Intl binleri "B" yazar, milyar sanılıyor.
const kisa = (n) => kompakt.format(n).replace(/B$/, 'bin')
const xp = (n) => `${sayi.format(Math.round(n))} XP`
const yuzde = (n) => `%${String(n).replace('.', ',')}`
const emoji = (ad) => ad.split(' ')[0].replace('✨', '')

const SATILIK = MULKLER.filter((m) => !m.efsane)
const EFSANE = MULKLER.filter((m) => m.efsane)

/** Formun ortak gizli alanları. Tutar alanının adı `tutar`'dır (oyun.js `miktar` alanlarını eşitler). */
const gizli = (chat, islem, kod) =>
  h`<input type="hidden" name="grup" value="${chat}"><input type="hidden" name="sayfa" value="emlak"><input type="hidden" name="islem" value="${islem}"><input type="hidden" name="urun" value="${kod}">`

/** Bir mülkün saatlik kirası (günün kuruyla, anlık değerden). */
const saatlikKira = (mulk, adet, kur, kat) => Math.floor((adet * mulkAnlik(mulk, kat) * kur * mulk.kiraYuzde) / 100)

/** Yükseltme sonucu: sandık açılışı. `kazandi`/`yandi` sınıfı betiksiz son hali çizer. */
function sandik(y, metin) {
  const konan = Array.from({ length: y.adet }, () => h`<span class="konan">${emoji(y.taban)}</span>`)
  return h`<section id="sandik" class="kart sandik-kart ${y.basarili ? 'kazandi' : 'yandi'}" data-basarili="${y.basarili ? '1' : '0'}" data-sans="${y.sans}" data-adet="${y.adet}" aria-live="polite">
  <h2>${t('✨ Efsanevi yükseltme', '✨ Legendary upgrade')}</h2>
  <div class="sandik-sahne">
    <div class="sandik-isin" aria-hidden="true"></div>
    <div class="sandik-konan" aria-hidden="true">${konan}</div>
    <div class="sandik" aria-hidden="true"><div class="sandik-kapak"></div><div class="sandik-govde"><span class="sandik-kilit"></span></div></div>
    <div class="odul" aria-hidden="true"><div class="odul-ic">
      <div class="odul-yuz on"><b>${emoji(y.efsane)}</b>${t(h`<span>EFSANEVİ</span>`, h`<span>LEGENDARY</span>`)}<small>${y.efsane.replace(/^\S+\s/, '')}</small></div>
      <div class="odul-yuz arka"><b>💨</b>${t(h`<span>YANDI</span>`, h`<span>BURNED</span>`)}<small>${y.adet} ${y.taban.replace(/^\S+\s/, '')}</small></div>
    </div></div>
  </div>
  <div class="sandik-sans">${y.adet} ${y.taban}${t(h` · şans <b>%${y.sans}</b>`, h` · chance <b>${y.sans}%</b>`)}</div>
  <p class="sandik-sonuc">${y.basarili ? t('✨ TUTTU! ', '✨ SUCCESS! ') : '💥 '}${metin}</p>
  ${y.kira ? h`<p class="not">${t(`Konanların birikmiş kirası ödendi: +${xp(y.kira)}`, `Accrued rent of the ones put in was paid: +${xp(y.kira)}`)}</p>` : ''}
  <button type="button" class="sandik-gec ikincil" hidden>${t('Geç ⏩', 'Skip ⏩')}</button>
</section>`
}

function sahipKarti(chat, m, kur, uyeler, kat) {
  const { mulk, adet } = m
  const azami = Math.min(adet, YUKSELTME_ADEDI)
  const secenekler = Array.from({ length: azami }, (_, i) => azami - i)
  return h`<article class="mulk-kart${mulk.efsane ? ' efsane' : ''}">
  <div class="mulk-ust">
    <span class="mulk-ikon" aria-hidden="true">${emoji(mulk.ad)}</span>
    <span class="mulk-ad"><strong>${mulk.ad.replace(/^\S+\s/, '')}</strong><small>${t(`${sayi.format(adet)} tane · `, `${sayi.format(adet)} owned · `)}${mulk.kiraYuzde ? t(`saatlik ${yuzde(mulk.kiraYuzde)}`, `hourly ${yuzde(mulk.kiraYuzde)}`) : t('kira yok', 'no rent')}${kur && mulk.kiraYuzde ? t(` · ${xp(saatlikKira(mulk, adet, kur, kat))}/sa`, ` · ${xp(saatlikKira(mulk, adet, kur, kat))}/h`) : ''}</small></span>
    ${m.kira ? h`<span class="rozet">kira ${kisa(m.kira)}</span>` : ''}
  </div>
  <div class="mulk-isler">
    ${mulk.efsane ? '' : h`<form class="islem mulk-yukselt" method="post" action="/oyun/islem">${gizli(chat, 'mulk-yukselt', mulk.kod)}
      <label class="alan">${t(h`<small>✨ Efsaneviye yükselt</small>`, h`<small>✨ Upgrade to legendary</small>`)}<select name="tutar">${secenekler.map((n) => h`<option value="${n}">${t(`${n} tane · %${yukseltmeSansi(n)}`, `${n} × · ${yukseltmeSansi(n)}%`)}</option>`)}</select></label>
      <button class="yukselt-dugme">${t('✨ YÜKSELT', '✨ UPGRADE')}</button>
    </form>`}
    <form class="islem" method="post" action="/oyun/islem">${gizli(chat, 'mulk-sat', mulk.kod)}
      <label class="alan">${t(h`<small>Sat · tanesi `, h`<small>Sell · each `)}${kur ? xp(bozdurmaDegeri(mulkAnlik(mulk, kat), kur)) : '—'}</small><input name="tutar" value="1" inputmode="numeric" autocomplete="off" required></label>
      <button class="ikincil">${t('SAT', 'SELL')}</button>
    </form>
    ${uyeler.length ? h`<form class="islem" method="post" action="/oyun/islem">${gizli(chat, 'mulk-devret', mulk.kod)}
      <label class="alan">${t(h`<small>Devret · kime</small>`, h`<small>Transfer · to</small>`)}<select name="hedef" required><option value="">${t('Seç…', 'Pick…')}</option>${uyeler.map((u) => h`<option value="${u.jid}">${u.ad}</option>`)}</select></label>
      <label class="alan adet">${t(h`<small>Adet</small>`, h`<small>Qty</small>`)}<input name="tutar" value="1" inputmode="numeric" autocomplete="off" required></label>
      <button class="ikincil">${t('DEVRET', 'TRANSFER')}</button>
    </form>` : ''}
  </div>
</article>`
}

const tarihSaat = new Intl.DateTimeFormat(YEREL, { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Büyük mülklerin bakımı (Faz 109): ödenmezse o mülklerin kirası durur. */
function bakimKarti(chat, b, simdi) {
  return h`${satir('🧰', t('Günlük bakım', 'Daily upkeep'), `${sayi.format(b.gunluk)} coin`)}
  ${satir('📅', t('Bakım ödendi', 'Upkeep paid until'), b.bitis > simdi ? tarihSaat.format(b.bitis) : t('ÖDENMEDİ · büyük mülkler kira getirmiyor', 'UNPAID · big properties earn no rent'))}
  <form class="islem" method="post" action="/oyun/islem">${gizli(chat, 'mulk-bakim', '')}
    <label class="alan">${t(h`<small>Kaç gün (en çok ${BAKIM_AZAMI_GUN})</small>`, h`<small>How many days (max ${BAKIM_AZAMI_GUN})</small>`)}<input name="tutar" value="1" inputmode="numeric" autocomplete="off" required></label>
    <button>${t('🧰 Bakımı öde', '🧰 Pay upkeep')}</button>
  </form>`
}

export function emlakSayfasi(veri) {
  const { chat, durum, emlak } = veri
  const e = durum.ekonomi
  const coin = durum.coin?.bakiye ?? 0
  const kira = durum.mulkler.reduce((a, m) => a + m.kira, 0)
  const y = durum.bildirim?.yukselt
  const gosterilen = y ? { ...veri, durum: { ...durum, bildirim: null } } : veri

  return sayfa(t('Emlak', 'Real estate'), t('🏘️ Emlak', '🏘️ Real estate'), 'emlak', gosterilen, h`
${y ? sandik(y, durum.bildirim.tamam) : ''}
<section class="kart hesap-kart">
  <h2>${t('Tapun', 'Your deeds')}</h2>
  ${satir('🪙', t('Coinin', 'Your coins'), sayi.format(coin))}
  ${e ? satir('⏱️', t('Saatlik kira', 'Hourly rent'), xp(durum.mulkler.reduce((a, m) => a + saatlikKira(m.mulk, m.adet, e.gunKur, emlak.kat), 0))) : ''}
  ${emlak.bakim?.gunluk ? bakimKarti(chat, emlak.bakim, durum.simdi ?? Date.now()) : ''}
  ${durum.mulkler.length
    ? h`<div class="isler"><form class="islem duz" method="post" action="/oyun/islem">${gizli(chat, 'kira', '')}<button>${t('🏠 Kira topla', '🏠 Collect rent')}${kira ? ` · ${xp(kira)}` : ''}</button></form></div>
  <div class="mulk-liste">${durum.mulkler.map((m) => sahipKarti(chat, m, e?.gunKur, emlak.uyeler, emlak.kat))}</div>`
    : h`<p class="not">${t('Henüz mülkün yok. Aşağıdan coinle alabilirsin.', 'You have no property yet. You can buy some with coins below.')}</p>`}
  <p class="not">${t('Kira saat başı birikir, toplanmazsa 24 saatte durur. Satınca ya da devredince birikmiş kira sana ödenir. Borçluyken ya da ambargodayken devredilemez.', 'Rent accrues on the hour and stops after 24 hours if not collected. Selling or transferring pays you the accrued rent. You cannot transfer while in debt or under embargo.')}</p>
</section>
<section class="kart hesap-kart">
  <h2>${t('Emlak piyasası', 'Property market')}</h2>
  ${emlak.kat > 1 ? h`<p class="not">${t(`📈 Fiyat katı x${sayi.format(emlak.kat)}: fiyatlar en zenginlerin coin servetiyle büyür. Kira ve satış da bu anlık fiyattandır.`, `📈 Price multiplier x${sayi.format(emlak.kat)}: prices grow with the richest members' coin wealth. Rent and sale use this live price too.`)}</p>` : ''}
  <div class="mulk-pazar">
  ${SATILIK.map((m) => h`<form class="pazar-kart" method="post" action="/oyun/islem">${gizli(chat, 'mulk-al', m.kod)}
    <span class="mulk-ikon" aria-hidden="true">${emoji(m.ad)}</span>
    <strong>${m.ad.replace(/^\S+\s/, '')}</strong>
    <small>${m.kiraYuzde ? t(`saatlik ${yuzde(m.kiraYuzde)}`, `hourly ${yuzde(m.kiraYuzde)}`) : t('kira yok', 'no rent')}${e && m.kiraYuzde ? t(` · ${kisa(saatlikKira(m, 1, e.gunKur, emlak.kat))} XP/sa`, ` · ${kisa(saatlikKira(m, 1, e.gunKur, emlak.kat))} XP/h`) : ''}${bakimUcreti(m) ? t(` · bakım ${katliCoin(bakimUcreti(m), emlak.kat)} coin/gün`, ` · upkeep ${katliCoin(bakimUcreti(m), emlak.kat)} coins/day`) : ''}</small>
    <button${coin < katliCoin(mulkTaban(m.fiyat), emlak.kat) ? ' class="ikincil"' : ''}>🪙 ${sayi.format(katliCoin(mulkTaban(m.fiyat), emlak.kat))} ${t('coin', 'coins')}${e ? h`<small>≈ ${kisa(katliCoin(mulkTaban(m.fiyat), emlak.kat) * e.alisKur)} XP</small>` : ''}</button>
  </form>`)}
  </div>
  <p class="not">${t(`${BAKIM_ESIK} coin ve üstü mülkler günde fiyatının %${BAKIM_YUZDE}'si coin bakım ister; ödenmezse kiraları durur. Alınca ilk gün bedava.`, `Properties worth ${BAKIM_ESIK}+ coins need ${BAKIM_YUZDE}% of their price in coins per day as upkeep; unpaid, their rent stops. The first day after buying is free.`)}</p>
  <p class="not">${t(h`Mülk coinle alınır. Coinin yoksa <a href="${hesapLink(chat, 'coin')}">🪙 Coin borsası</a>ndan al. Satış coin gibi günün kurunun %90'ıdır.`, h`Property is bought with coins. No coins? Get some at the <a href="${hesapLink(chat, 'coin')}">🪙 Coin exchange</a>. Like coins, it sells for 90% of today's rate.`)}</p>
</section>
<section class="kart hesap-kart">
  <h2>${t('✨ Efsanevi mülkler', '✨ Legendary properties')}</h2>
  <div class="mulk-pazar">
  ${EFSANE.map((m) => h`<div class="pazar-kart efsane">
    <span class="mulk-ikon" aria-hidden="true">${emoji(m.ad)}</span>
    <strong>${m.ad.replace(/^\S+\s/, '')}</strong>
    <small>${t(`saatlik ${yuzde(m.kiraYuzde)} · ${sayi.format(mulkAnlik(m, emlak.kat))} coin değerinde`, `hourly ${yuzde(m.kiraYuzde)} · worth ${sayi.format(mulkAnlik(m, emlak.kat))} coins`)}</small>
  </div>`)}
  </div>
  <p class="not">${t(`Satın alınmaz. Aynı mülkten ${YUKSELTME_ADEDI} tane koyarsan kesin çıkar, daha azında tanesi %${yukseltmeSansi(1)} şanstır; tutmazsa konanlar yanar. Efsanevinin değeri konan ${YUKSELTME_ADEDI} mülke eşittir, kira yüzdesi 3 katıdır.`, `Cannot be bought. Put in ${YUKSELTME_ADEDI} of the same property and it is guaranteed; with fewer, each one is a ${yukseltmeSansi(1)}% chance, and if it fails the ones put in burn. A legendary is worth the ${YUKSELTME_ADEDI} properties put in, with 3x the rent rate.`)}</p>
</section>`)
}
