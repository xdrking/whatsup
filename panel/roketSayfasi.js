// Roketin panel tarafı (Faz 138): sayfa, tarayıcıya giden kişisel paket ve form işlemleri. Tur ve para lib/roket.js'tedir.
// Sahneyi panel/roket-istemci.js çizer; betik yoksa sayfa yenilendikçe son durumu gösterir, formlar çalışır.
import { CRASH_EN_AZ, CRASH_EN_COK, crashHedefCoz, kumarEngeli, miktarCoz } from '../lib/kumar.js'
import { komutKapali } from '../lib/komutKilit.js'
import { DONUK_MESAJI, paraDonukMu } from '../lib/paraTavani.js'
import { ELLE, HIZ, roketBin, roketCek, roketDurumu, roketKaldir, roketXp, SONUC_MS } from '../lib/roket.js'
import { carpanYaz } from '../lib/roketBot.js'
import { miktarlariCoz } from '../lib/sayi.js'
import { displayName } from '../lib/target.js'
import { t, YEREL } from '../lib/dil.js'
import { okunusHtml } from './okunus.js'
import { kasa, yanMenu } from './oyunSayfalari.js'
import { h, kabuk } from './sayfalar.js'

const sayi = new Intl.NumberFormat(YEREL)
const isaretli = (n) => `${n > 0 ? '+' : ''}${sayi.format(n)}`

/** @returns {string} hata metni, başarıda boş */
export function roketIslem(kim, { islem, miktar, hedef }) {
  const k = { chatJid: kim.chat, userJid: kim.user }
  if (islem === 'cek') {
    const s = roketCek(k)
    if (!s) return t('Çekilemedi, yeniden dene.', 'Could not cash out, try again.')
    if (s.yok) return t('Bu rokette biletin yok.', 'You have no ticket on this rocket.')
    if (s.yerde || s.erken) return t('Roket daha yeni kalkıyor.', 'The rocket is only just lifting off.')
    return s.once?.durum === 'yandi' ? t(`Geç kaldın, ${carpanYaz(s.nokta)}'te patladı.`, `Too late, it exploded at ${carpanYaz(s.nokta)}.`) : ''
  }
  if (islem === 'kaldir') return roketKaldir(k) ? '' : t('Yalnızca turu açan erken kaldırır.', 'Only whoever opened the round can launch early.')
  if (islem !== 'bin') return t('Bilinmeyen işlem.', 'Unknown action.')

  if (komutKapali(kim.chat, 'panel:roket')) return t('🔧 Bu oyun şu an bakımda.', '🔧 This game is under maintenance right now.')
  if (paraDonukMu(kim.chat)) return DONUK_MESAJI()
  // Panelde kumar yasağı yoktur (Faz 60), 500 XP şartı vardır.
  const xp = roketXp(kim.chat, kim.user)
  const engel = kumarEngeli(xp)
  if (engel) return engel
  const cozum = miktarCoz(miktarlariCoz(miktar.trim().split(/\s+/))[0], xp)
  if (cozum.hata) return cozum.hata.replaceAll('`', '')
  const cekis = hedef.trim() ? crashHedefCoz(hedef) : ELLE
  if (!cekis) return t(`Hedef ${CRASH_EN_AZ}-${CRASH_EN_COK} arası olmalı.`, `The target must be between ${CRASH_EN_AZ} and ${CRASH_EN_COK}.`)
  const s = roketBin({ ...k, miktar: cozum.miktar, hedef: cekis, kaynak: 'panel' })
  if (!s) return t('Kumarhane şu an kapalı.', 'The casino is closed right now.')
  if (s.ucusta) return t('Roket havada, sonraki turu bekle.', 'The rocket is in the air, wait for the next round.')
  if (s.zaten) return t('Zaten içeridesin.', 'You are already on board.')
  return s.yetersiz ? t('O kadar XP\'n yok.', 'You don\'t have that much XP.') : ''
}

const gizli = (chat, islem) => h`<input type="hidden" name="grup" value="${chat}"><input type="hidden" name="islem" value="${islem}">`

const binisFormu = (chat) => h`<form class="masa-kart" method="post" action="/oyun/roket" data-roket>
  ${gizli(chat, 'bin')}
  <div class="roket-alanlar">
    <label class="alan">${t(h`<small>Bahis</small>`, h`<small>Bet</small>`)}<input name="miktar" placeholder="${t('1000, 5m, hepsi', '1000, 5m, all')}" autocomplete="off" required></label>
    <label class="alan">${t(h`<small>Kendiliğinden çek</small>`, h`<small>Auto cash out</small>`)}<input name="hedef" placeholder="${t('boş: elle', 'empty: manual')}" inputmode="decimal" autocomplete="off"></label>
  </div>
  <div class="cipler" hidden>
    <button type="button" data-cip="yari">½</button>
    <button type="button" data-cip="iki">2x</button>
    <button type="button" data-cip="hepsi">${t('Hepsi', 'All')}</button>
  </div>
  <button class="buyuk-dugme">${t('🚀 ROKETE BİN', '🚀 BOARD THE ROCKET')}</button>
</form>`

function kumanda(kim, tur, ben) {
  const sonuc = ben && ben.durum !== 'acik'
    ? h`<p class="roket-sonuc ${ben.durum === 'cekti' ? 'iyi' : 'kotu'}">${ben.durum === 'cekti'
      ? t(h`🪂 ${carpanYaz(ben.cekis)}'te çektin: <strong>${isaretli(ben.fark)} XP</strong>`, h`🪂 Cashed out at ${carpanYaz(ben.cekis)}: <strong>${isaretli(ben.fark)} XP</strong>`)
      : t(h`💥 Yandın: <strong>${isaretli(ben.fark)} XP</strong>`, h`💥 Burned: <strong>${isaretli(ben.fark)} XP</strong>`)}${ben.ek ? h`<small>${ben.ek}</small>` : ''}</p>`
    : ''
  if (tur.faz === 'bos' || tur.faz === 'bitti') return h`${sonuc}${binisFormu(kim.chat)}`
  if (tur.faz === 'lobi') {
    if (!ben) return binisFormu(kim.chat)
    return h`<div class="masa-kart roket-bilet">
  <p>🎫 <strong>${sayi.format(ben.miktar)} XP</strong><small>${ben.hedef === ELLE ? t('elle çekeceksin', 'manual cash out') : t(`${carpanYaz(ben.hedef)} olunca kendiliğinden çekilir`, `cashes out by itself at ${carpanYaz(ben.hedef)}`)}</small></p>
  ${tur.acan === kim.user ? h`<form method="post" action="/oyun/roket" data-roket>${gizli(kim.chat, 'kaldir')}<button class="ikincil">${t('⏩ Beklemeden kaldır', '⏩ Launch now')}</button></form>` : ''}
</div>`
  }
  if (ben?.durum === 'acik') {
    return h`<form class="roket-cek-form" method="post" action="/oyun/roket" data-roket>${gizli(kim.chat, 'cek')}
  <button class="buyuk-dugme roket-cek">${t('ÇEK', 'CASH OUT')} <span class="roket-tutar"></span></button>
  ${ben.hedef === ELLE ? '' : h`<p class="not orta">${t(`${carpanYaz(ben.hedef)} olunca kendiliğinden çekilir`, `Cashes out by itself at ${carpanYaz(ben.hedef)}`)}</p>`}
</form>`
  }
  return h`${sonuc}<p class="not orta">${t('Roket havada. Patlayınca yeni tur açılır.', 'The rocket is in the air. A new round opens when it explodes.')}</p>`
}

function yolcular(kim, tur) {
  if (tur.faz === 'bos') return h`<p class="not orta">${t('Rokette kimse yok. İlk binen turu açar, WhatsApp\'tan .roket yazanlar da aynı rokete biner.', 'Nobody is on board. The first passenger opens the round; people typing .rocket on WhatsApp ride the same one.')}</p>`
  const sirali = [...tur.biletler].sort((a, b) => b.cekis - a.cekis || a.sira - b.sira)
  return h`<h2 class="bolum">${t('Yolcular', 'Passengers')} (${sirali.length})</h2>
<ul class="roket-yolcular">${sirali.map((b) => h`<li class="${b.durum}${b.user_jid === kim.user ? ' ben' : ''}">
  <span class="ad"><strong>${displayName(b.user_jid)}</strong><small>${sayi.format(b.miktar)} XP</small></span>
  <span class="deger">${b.durum === 'cekti'
    ? h`🪂 ${carpanYaz(b.cekis)}<small>${isaretli(b.fark)} XP</small>`
    : b.durum === 'yandi' ? h`💥<small>${isaretli(b.fark)} XP</small>` : tur.faz === 'ucus' ? '🚀' : '🎫'}</span>
</li>`)}</ul>`
}

const gecmisSeridi = (gecmis) => (gecmis.length
  ? h`<div class="roket-gecmis" aria-label="${t('Son patlamalar', 'Recent crashes')}">${gecmis.map((n) => h`<span class="${n >= 10 ? 'altin' : n >= 2 ? 'iyi' : 'kotu'}">${carpanYaz(n)}</span>`)}</div>`
  : '')

const yazi = (x) => okunusHtml(x ? x.metin : '')

// Eski turun sonucu sonsuza dek ekranda kalmasın, geçmiş şeridi kalır.
function gorunum(kim, now) {
  const okunan = roketDurumu(kim.chat, now)
  const tur = okunan.faz === 'bitti' && now - okunan.bitis > SONUC_MS ? { ...okunan, faz: 'bos', nokta: null, biletler: [] } : okunan
  const ben = tur.biletler.find((b) => b.user_jid === kim.user) ?? null
  return {
    sahne: {
      simdi: now, faz: tur.faz, tur: tur.id, kalkis: tur.kalkis, nokta: tur.nokta, hiz: HIZ,
      miktar: ben?.durum === 'acik' ? ben.miktar : 0,
      cekenler: tur.biletler.filter((b) => b.durum === 'cekti').map((b) => ({ ad: displayName(b.user_jid), kat: b.cekis, ben: b.user_jid === kim.user })),
    },
    bakiye: kasa({ xp: roketXp(kim.chat, kim.user), dar: true }),
    gecmis: gecmisSeridi(tur.gecmis), kumanda: h`${kumanda(kim, tur, ben)}`, yolcular: yolcular(kim, tur),
  }
}

/** Tarayıcıya giden paket: sahnenin sayıları ve hazır HTML parçaları. `simdi` geri sayım ve çarpan saati içindir. */
export function roketPaketi(kim, now = Date.now()) {
  const { sahne, bakiye, gecmis, kumanda: k, yolcular: y } = gorunum(kim, now)
  return { ...sahne, bakiye: yazi(bakiye), gecmis: yazi(gecmis), kumanda: yazi(k), yolcular: yazi(y) }
}

export function roketSayfasi({ kim, cokGrup, hata = '' }) {
  const now = Date.now()
  const { sahne, bakiye, gecmis, kumanda: k, yolcular: y } = gorunum(kim, now)
  const gosterge = { bitti: () => carpanYaz(sahne.nokta), lobi: () => String(Math.ceil((sahne.kalkis - now) / 1000)), ucus: () => '🚀', bos: () => t('HAZIR', 'READY') }[sahne.faz]()
  return kabuk(t('Roket', 'Rocket'), h`
${bakiye}
<section id="roket" class="roket-alan" data-grup="${kim.chat}" data-paket="${JSON.stringify(sahne)}">
  <div id="roket-gecmis">${gecmis}</div>
  <div class="roket-sahne" data-faz="${sahne.faz}"><canvas aria-hidden="true"></canvas><div class="roket-gosterge"><strong class="roket-carpan">${gosterge}</strong><small class="roket-alt"></small></div></div>
  <p id="roket-hata" class="bildirim olmadi" role="alert"${hata ? '' : h` hidden`}>${hata}</p>
  <div class="roket-taban">
    <div id="roket-kumanda">${k}</div>
    <div id="roket-yolcular">${y}</div>
  </div>
</section>`, { ust: t('🚀 Roket', '🚀 Rocket'), kumarhane: true, yan: yanMenu({ chat: kim.chat, cokGrup, secili: 'roket' }) })
}
