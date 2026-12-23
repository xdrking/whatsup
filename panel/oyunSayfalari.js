// Panel kumarhanesinin HTML'i. Her hamle bir form gönderimidir; oyun.js varsa formu sayfa
// yenilemeden gönderir, ses çalar. Animasyonlar CSS'tedir, betik olmadan da oynar.
// Satır içi `style` CSP'ye takılır: gecikme ve konumlar sınıflarla verilir (d1, d2…).
import { BARBUT, IKILI_CARPAN, KAZI_ODULLERI, PLINKO_RISK, renk, SEMBOLLER } from '../lib/kumar.js'
import { AZAMI_KAT, BEDAVA_DONUS, BONUS_FIYATI, DAGINIK, DAGINIK_ODEME, EK_DONUS, EK_ESIK, KOMBO, SATIR, SEKERLER, SUTUN, tahtaKur } from '../lib/seker.js'
import { AZAMI_KAT as ZINCIR_TAVAN, BOYUT, coz, HUCRE_DEGERI, KOMBO as ZINCIR_KOMBO, OZEL_ADI, PAKETLER, RENK_ADI, RENKLER } from '../lib/zincir.js'
import * as YK from '../lib/yildirim.js'
import { COIN_COK, COK_OYUNLAR, TEK_OYUNLAR, VURGUN_KAT, zincirGirisi } from './kumar.js'
import { h, kabuk } from './sayfalar.js'
import { komutKapali } from '../lib/komutKilit.js'
import { MULKLER } from '../lib/mulk.js'
import { t, YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)
/** Lobi; `oyun` verilirse o oyunun sayfası. */
export const oyunLink = (chat, oyun = '') => `/oyun?grup=${encodeURIComponent(chat)}${oyun ? `&oyun=${encodeURIComponent(oyun)}` : ''}`
export const hesapLink = (chat, sayfa) => `/oyun/${sayfa}?grup=${encodeURIComponent(chat)}`
const OYUN_ADI = { ...TEK_OYUNLAR, ...COK_OYUNLAR }
const oyunTanimi = (oyun) => (Object.hasOwn(OYUN_ADI, oyun) ? OYUN_ADI[oyun] : null)
const virgul = (x) => String(x).replace('.', ',')
// Makara şeridi: son sembol sonuçtur, öncesi yalnızca dönme görüntüsü.
const SERIT_UZUNLUGU = 15

export function grupSecimi(gruplar) {
  const satirlar = gruplar.map((g, i) => h`
<a class="satir" href="${oyunLink(g.chat)}">
  <span class="ad"><strong>${g.ad || t(`Grup ${i + 1}`, `Group ${i + 1}`)}</strong><small>${sayi.format(g.xp)} XP</small></span>
  <span class="deger">›</span>
</a>`)
  return kabuk(t('Kumarhane', 'Casino'), h`<section class="kart liste"><h2>${t('Hangi grubun XP\'siyle oynayacaksın?', 'Which group\'s XP will you play with?')}</h2>${satirlar}</section>`, { kumarhane: true })
}

const gizli = (chat) => h`<input type="hidden" name="grup" value="${chat}">`

const secenekler = (dugmeler) => h`<div class="secenekler">${dugmeler.map(([deger, etiket, sinif = '']) =>
  h`<button name="secim" value="${deger}" class="${sinif}">${etiket}</button>`)}</div>`

const RULET_SECIMLERI = [['kırmızı', t('🔴 Kırmızı · 2x', '🔴 Red · 2x')], ['siyah', t('⚫ Siyah · 2x', '⚫ Black · 2x')], ['tek', t('Tek · 2x', 'Odd · 2x')], ['çift', t('Çift · 2x', 'Even · 2x')], ['yeşil', t('🟢 Yeşil (0) · 36x', '🟢 Green (0) · 36x')],
  ...Array.from({ length: 37 }, (_, n) => [String(n), t(`Sayı ${n} · 36x`, `Number ${n} · 36x`)])]

/** Lobideki kutu ve oyun sayfasındaki bahis formu aynı tanımdan çıkar. */
const VITRIN = {
  şeker: {
    aciklama: t('8+ aynı şeker patlar, kombo büyür, 4 🌈 bedava dönüş', '8+ matching sweets pop, combo grows, 4 🌈 free spins'), etiket: `${sayi.format(AZAMI_KAT)}x`,
    govde: () => h`<button class="buyuk-dugme seker-cevir">${t('🍬 ÇEVİR', '🍬 SPIN')}</button>
<div class="seker-arac">
  <button name="secim" value="bonus" class="ikincil seker-bonus">🎁 BONUS AL · ${BONUS_FIYATI}x</button>
  <div class="seker-oto" hidden>
    <label class="alan">${t(h`<small>Otomatik</small>`, h`<small>Auto</small>`)}<select class="oto-adet">${[10, 25, 50, 100, 500].map((n) => h`<option value="${n}">${t(`${n} çevirme`, `${n} spins`)}</option>`)}</select></label>
    <label class="kutu-sec"><input type="checkbox" class="oto-bonus" checked> Bonus gelince duraklat</label>
    <label class="kutu-sec"><input type="checkbox" class="oto-buyuk">${t(' 50x üstü kazançta dur', ' Stop on a win above 50x')}</label>
    <label class="kutu-sec"><input type="checkbox" class="seker-turbo"> ⚡ Turbo</label>
    <button type="button" class="oto-basla ikincil">${t('▶ OTOMATİK BAŞLAT', '▶ START AUTO')}</button>
  </div>
</div>`,
  },
  zincir: {
    aciklama: t('Yer değiştir, 3+ şekeri patlat, zinciri kur', 'Swap, pop 3+ sweets, build the chain'), etiket: `${ZINCIR_TAVAN}x`,
    govde: (secim, chat) => h`<p class="not">${t('Bahsin yanında giriş ücreti alınır, o hazineye gider. Fazla hamle hamle başına daha pahalıdır.', 'An entry fee is charged on top of the bet and goes to the treasury. Bigger packs cost more per move.')}</p>
${secenekler(Object.entries(PAKETLER).map(([no, p], i) => [no, h`${t(h`${no} hamle<small>bahis x${virgul(p.kat)} · giriş ${sayi.format(chat ? zincirGirisi(chat, p) : 0)} XP</small>`, h`${no} moves<small>bet x${virgul(p.kat)} · entry ${sayi.format(chat ? zincirGirisi(chat, p) : 0)} XP</small>`)}`, `zincir-paket${i === 2 ? ' sicak' : ''}${no === secim ? ' secili' : ''}`]))}`,
  },
  yıldırım: {
    aciklama: t('8+ aynı sembol patlar, ⚡ küreler kazancı çarpar, 4 🌩️ bedava dönüş', '8+ matching symbols pop, ⚡ orbs multiply the win, 4 🌩️ free spins'), etiket: `${sayi.format(YK.AZAMI_KAT)}x`,
    govde: () => h`<button class="buyuk-dugme yk-cevir">${t('⚡ ÇEVİR', '⚡ SPIN')}</button>
<div class="seker-arac">
  <button name="secim" value="bonus" class="ikincil yk-bonus">🎁 BONUS AL · ${YK.BONUS_FIYATI}x</button>
  <div class="seker-oto yk-oto" hidden>
    <label class="alan">${t(h`<small>Otomatik</small>`, h`<small>Auto</small>`)}<select class="oto-adet">${[10, 25, 50, 100, 500].map((n) => h`<option value="${n}">${t(`${n} çevirme`, `${n} spins`)}</option>`)}</select></label>
    <label class="kutu-sec"><input type="checkbox" class="oto-bonus" checked> Bonus gelince duraklat</label>
    <label class="kutu-sec"><input type="checkbox" class="oto-buyuk">${t(' 50x üstü kazançta dur', ' Stop on a win above 50x')}</label>
    <label class="kutu-sec"><input type="checkbox" class="yk-turbo"> ⚡ Turbo</label>
    <button type="button" class="oto-basla ikincil">${t('▶ OTOMATİK BAŞLAT', '▶ START AUTO')}</button>
  </div>
</div>`,
  },
  slot: { aciklama: t('Üçlü 3x-50x, ikili 1,5x', 'Three of a kind 3x-50x, pair 1.5x'), etiket: 'JACKPOT 50x', govde: () => h`<button class="buyuk-dugme">${t('ÇEVİR', 'SPIN')}</button>` },
  kazı: { aciklama: t('3 aynı sembol 1x-50x', '3 matching symbols 1x-50x'), etiket: '50x', govde: () => h`<button class="buyuk-dugme">${t('KAZI', 'SCRATCH')}</button>` },
  blackjack: { aciklama: t('Çift, böl, sigorta, teslim', 'Double, split, insurance, surrender'), etiket: '2,5x', govde: () => h`<button class="buyuk-dugme">${t('MASAYA OTUR', 'SIT DOWN')}</button>` },
  hilo: { aciklama: t('Yüksek mi düşük mü, 1000x tavan', 'Higher or lower, 1000x cap'), etiket: '1000x', govde: () => h`<button class="buyuk-dugme">${t('KART AÇ', 'DRAW A CARD')}</button>` },
  rulet: {
    aciklama: t('Avrupa ruleti, tek sıfır', 'European roulette, single zero'), etiket: '36x',
    govde: (secim) => h`<label class="alan">${t(h`<small>Nereye</small>`, h`<small>Where</small>`)}<select name="secim">${RULET_SECIMLERI.map(([d, e]) => h`<option value="${d}"${d === secim ? h` selected` : ''}>${e}</option>`)}</select></label><button class="buyuk-dugme">${t('ÇEVİR', 'SPIN')}</button>`,
  },
  barbut: { aciklama: t('3-3, 5-5, 6-6, 6-5 kazandırır', '3-3, 5-5, 6-6, 6-5 win'), etiket: '3x', govde: () => h`<button class="buyuk-dugme">${t('🎲 ZARLARI AT', '🎲 THROW THE DICE')}</button>` },
  bahis: { aciklama: t('Bilirsen 2x', 'Guess right for 2x'), govde: () => secenekler([t(['yazı', 'Yazı'], ['tura', 'Tura'], ['yazı', 'Heads'], ['tura', 'Tails'])]) },
  crash: {
    aciklama: t('Hedefe varırsa hedefin katı', 'Reach the target, win its multiple'), etiket: '1000x',
    govde: (secim) => h`<label class="alan">${t(h`<small>Hedef çarpan</small>`, h`<small>Target multiplier</small>`)}<input name="secim" value="${secim || '2'}" inputmode="decimal" autocomplete="off" required></label><button class="buyuk-dugme">${t('🚀 UÇUR', '🚀 LAUNCH')}</button>`,
  },
  plinko: { aciklama: t('Düşük 5x, orta 13x, yüksek 29x tavan', 'Low 5x, medium 13x, high 29x cap'), etiket: '29x', govde: () => secenekler(t([['düşük', 'Düşük'], ['orta', 'Orta'], ['yüksek', 'Yüksek', 'sicak']], [['düşük', 'Low'], ['orta', 'Medium'], ['yüksek', 'High', 'sicak']])) },
  mayın: { aciklama: t('12 kutu, 3 mayın, 211x tavan', '12 tiles, 3 mines, 211x cap'), etiket: '211x', govde: () => h`<button class="buyuk-dugme">${t('TARLAYA GİR', 'ENTER THE FIELD')}</button>` },
  penaltı: { aciklama: t('Köşeni seç, kaleciyi geç, 10 golde 55x', 'Pick your spot, beat the keeper, 55x at 10 goals'), etiket: '55x', govde: () => h`<button class="buyuk-dugme">${t('⚽ TOPUN BAŞINA GEÇ', '⚽ STEP UP')}</button>` },
  kule: { aciklama: '8 kat, tepe 245x', etiket: '245x', govde: () => secenekler([['kolay', 'Kolay'], ['orta', 'Orta'], ['zor', 'Zor', 'sicak']]) },
}

export const KATEGORILER = [
  { ad: t('Slot ve kazı', 'Slots and scratch'), ikon: '🎰', oyunlar: ['şeker', 'yıldırım', 'zincir', 'slot', 'kazı'] },
  { ad: t('Kart ve masa', 'Cards and tables'), ikon: '🃏', oyunlar: ['blackjack', 'hilo', 'rulet', 'barbut', 'bahis'] },
  { ad: t('Çarpan oyunları', 'Multiplier games'), ikon: '🚀', oyunlar: ['crash', 'plinko', 'mayın', 'kule', 'penaltı'] },
]

/** Bütün grubun aynı turda oynadığı canlı oyunlar; sayfaları ayrıdır (/oyun/<id>). */
const ORTAK_OYUNLAR = [{ id: 'roket', ad: t('Roket', 'Rocket'), ikon: '🚀' }, { id: 'tombala', ad: t('Tombala', 'Bingo'), ikon: '🎱' }, { id: 'bom', ad: t('Bom', 'Bomb'), ikon: '💣' }]

export const oyunVar = (oyun) => Object.hasOwn(VITRIN, oyun)
/** Yönetim panelinin bakım listesi (Faz 91). */
export const panelOyunlari = () => [...KATEGORILER.flatMap((k) => k.oyunlar.map((id) => ({ id, ad: OYUN_ADI[id].ad, ikon: OYUN_ADI[id].ikon }))), ...ORTAK_OYUNLAR]

/**
 * Yan menü: oyun kategorileri ve hesap bölümü. Telefonda çekmecedir, `kabuk` içindeki
 * onay kutusuyla açılır (betik gerekmez); geniş ekranda hep açıktır.
 */
export function yanMenu({ chat, cokGrup, secili = '' }) {
  const baglanti = (adres, anahtar, ikon, ad) =>
    h`<a href="${adres}"${secili === anahtar ? h` class="secili" aria-current="page"` : ''}><span aria-hidden="true">${ikon}</span>${ad}</a>`
  return h`<nav class="yan" aria-label="${t('Kumarhane menüsü', 'Casino menu')}">
  <div class="yan-marka">🎰 KUMARHANE</div>
  <a href="/s?grup=${encodeURIComponent(chat)}"><span aria-hidden="true">‹${t(h`</span>Akışa dön`, h`</span>Back to feed`)}</a>
  ${baglanti(oyunLink(chat), 'lobi', '🏠', 'Lobi')}
  ${KATEGORILER.map((k) => h`<h3>${k.ikon} ${k.ad}</h3>${k.oyunlar.map((o) => baglanti(oyunLink(chat, o), o, OYUN_ADI[o].ikon, OYUN_ADI[o].ad))}`)}
  ${t(h`<h3>👤 Hesap</h3>`, h`<h3>👤 Account</h3>`)}
  ${baglanti(hesapLink(chat, 'hesap'), 'hesap', '💎', t('Hesabım', 'My account'))}
  ${baglanti(hesapLink(chat, 'banka'), 'banka', '🏦', t('Banka ve kredi', 'Bank and loans'))}
  ${baglanti(hesapLink(chat, 'emlak'), 'emlak', '🏘️', 'Emlak')}
  <h3>${t('👥 Grup oyunları', '👥 Party games')}</h3>
  ${ORTAK_OYUNLAR.map((o) => baglanti(`/oyun/${o.id}?grup=${encodeURIComponent(chat)}`, o.id, o.ikon, o.ad))}
  ${baglanti(`/oyun/liman?grup=${encodeURIComponent(chat)}`, 'liman', '🌫️', t('Sisli Liman', 'Foggy Harbor'))}
  <h3>${t('🎁 Ödüller', '🎁 Rewards')}</h3>
  ${baglanti(hesapLink(chat, 'kasa'), 'kasa', '🎁', 'Kasalar')}
  ${baglanti(hesapLink(chat, 'cark'), 'cark', '🎡', t('Çark', 'Wheel'))}
  ${baglanti(hesapLink(chat, 'coinmarket'), 'coinmarket', '🛒', 'Coin Market')}
  <h3>📈 Borsa</h3>
  ${baglanti(hesapLink(chat, 'coin'), 'coin', '🪙', t('Coin borsası', 'Coin exchange'))}
  ${baglanti(hesapLink(chat, 'suly'), 'suly', '📈', t('Suly borsası', 'Suly exchange'))}
  ${baglanti(hesapLink(chat, 'siber'), 'siber', '☣️', t('Siber Savaş','Cyber War'))}
  ${baglanti(hesapLink(chat, 'sulymarket'), 'sulymarket', '🕶️', 'SulyMarket')}
  ${baglanti(hesapLink(chat, 'kacak'), 'kacak', '🚚', t('Kaçak mal', 'Smuggling'))}
  ${cokGrup ? h`${t(h`<h3>Grup</h3>`, h`<h3>Group</h3>`)}<a href="/oyun"><span aria-hidden="true">🔁${t(h`</span>Grubu değiştir`, h`</span>Switch group`)}</a>` : ''}
</nav>
<nav class="alt-menu" aria-label="${t('Kısa menü', 'Quick menu')}">
  ${baglanti(oyunLink(chat), 'lobi', '🏠', 'Lobi')}
  ${baglanti(oyunLink(chat, 'slot'), 'slot', '🎰', 'Slot')}
  ${baglanti(hesapLink(chat, 'suly'), 'suly', '🟠', 'Suly')}
  ${baglanti(hesapLink(chat, 'banka'), 'banka', '🏦', t('Banka', 'Bank'))}
  ${baglanti(hesapLink(chat, 'hesap'), 'hesap', '💎', t('Hesap', 'Account'))}
</nav>`
}

/** Bakiye başlığı. `dar`: oyun ve hesap sayfalarında tek satır. */
export function kasa({ xp, grupAdi, dar = false }) {
  return h`<section class="kasa${dar ? ' dar' : ''}">
  ${dar ? '' : h`<div class="neon">KUMARHANE</div><small>${t(grupAdi || 'Grup', grupAdi || 'Group')}</small>`}
  <div class="bakiye${Math.abs(xp) >= 1e12 ? ' uzun' : ''}"><span class="jeton" aria-hidden="true">🪙</span><span class="bakiye-sayi" data-xp="${xp}">${sayi.format(xp)}</span> <small>XP</small></div>
  ${dar ? '' : h`<span class="durum-cip">${xp < 500 ? t('⚠️ Kumar için en az 500 XP', '⚠️ Gambling needs at least 500 XP') : t('🟢 Masalar açık', '🟢 Tables open')}</span>`}
  <button type="button" class="ses-dugme" hidden aria-label="${t('Sesi aç ya da kapat', 'Toggle sound')}">🔊</button>
</section>`
}

/** `tek`: tek düğmeli oyun; bahis alanı ile düğme yan yana durur, telefonda kart kısalır. */
/** `secim`: son oynanan seçim (crash hedefi, rulet); form onunla dolar, her elde yeniden yazılmasın. */
/** Bahis türü (Faz 106): XP, coin ya da elindeki bir mülk. Mülkte bahis alanı yok sayılır. Çok adımlı oyunlarda
 * (mayın, kule, hi-lo, blackjack) yalnızca XP ve coin çıkar, Şeker Zinciri'nde hiç çıkmaz (Faz 108). */
function paraSecimi(varliklar, secili) {
  // Son oynanan coin ya da mülk bitse de seçenek kalır: kalkarsa otomatik çevirme sessizce XP ile sürüyordu.
  const eskiMulk = secili && secili !== 'xp' && secili !== 'coin' && !varliklar?.mulkler.some((m) => m.kod === secili) ? secili : ''
  const coinGoster = varliklar?.coin || secili === 'coin'
  if (!varliklar || (!coinGoster && !varliklar.mulkler.length && !eskiMulk)) return ''
  const secenek = (deger, ad) => h`<option value="${deger}"${deger === secili ? h` selected` : ''}>${ad}</option>`
  return h`<label class="alan para-secim">${t(h`<small>Ne ile</small>`, h`<small>Bet with</small>`)}
    <select name="para">${secenek('xp', 'XP')}${coinGoster ? secenek('coin', t(`🪙 Coin (${sayi.format(varliklar.coin)})`, `🪙 Coins (${sayi.format(varliklar.coin)})`)) : ''}
    ${varliklar.mulkler.map((m) => secenek(m.kod, t(`${m.mulk.ad} ×${m.adet} · ${sayi.format(m.deger ?? m.mulk.fiyat)} coin`, `${m.mulk.ad} ×${m.adet} · ${sayi.format(m.deger ?? m.mulk.fiyat)} coins`)))}
    ${eskiMulk ? secenek(eskiMulk, `${MULKLER.find((m) => m.kod === eskiMulk)?.ad ?? eskiMulk} ×0`) : ''}</select></label>`
}

function oyunKarti(chat, oyun, varsayilan, secim = '', varliklar = null, para = '') {
  const td = OYUN_ADI[oyun]
  const { aciklama, etiket, govde } = VITRIN[oyun]
  const icerik = govde(secim, chat)
  const tek = icerik.metin.startsWith('<button') && oyun !== 'şeker' && oyun !== 'yıldırım'
  return h`<form class="masa-kart k-${oyun}${tek ? ' tek' : ''}" method="post" action="/oyun/oyna">
  ${gizli(chat)}<input type="hidden" name="oyun" value="${oyun}">
  <div class="masa-ust">
    <span class="masa-ikon" aria-hidden="true">${td.ikon}</span>
    <span class="masa-ad"><strong>${td.ad}</strong><small>${aciklama}</small></span>
    ${etiket ? h`<span class="rozet">${etiket}</span>` : ''}
  </div>
  <label class="alan">${t(h`<small>Bahis</small>`, h`<small>Bet</small>`)}
    <input name="miktar" value="${varsayilan}" placeholder="${t('1000, 5m, hepsi · coinde adet', '1000, 5m, all · count for coins')}" autocomplete="off"></label>
  ${Object.hasOwn(TEK_OYUNLAR, oyun) ? paraSecimi(varliklar, para) : COIN_COK.has(oyun) ? paraSecimi(varliklar && { ...varliklar, mulkler: [] }, para) : ''}
  <div class="cipler" hidden>
    <button type="button" data-cip="yari">½</button>
    <button type="button" data-cip="iki">2x</button>
    <button type="button" data-cip="hepsi">${t('Hepsi', 'All')}</button>
  </div>
  ${icerik}
</form>`
}

const oyunKutusu = (chat, oyun) => {
  const td = OYUN_ADI[oyun]
  const { aciklama, etiket } = VITRIN[oyun]
  const bakim = komutKapali(chat, `panel:${oyun}`)
  return h`<a class="oyun-kutu k-${oyun}" href="${oyunLink(chat, oyun)}">
  ${bakim ? h`<span class="rozet">${t('🔧 Bakımda', '🔧 Maintenance')}</span>` : etiket ? h`<span class="rozet">${etiket}</span>` : ''}
  <span class="kutu-ikon" aria-hidden="true">${td.ikon}</span>
  <strong>${td.ad}</strong>
  <small>${aciklama}</small>
  <span class="oyna">OYNA</span>
</a>`
}

const hamleDugmesi = (deger, etiket, sinif = '', kapali = false) =>
  h`<button name="hamle" value="${deger}" class="${sinif}"${kapali ? h` disabled` : ''}>${etiket}</button>`

const MAYIN_HUCRE = { acik: '💎', patlayan: '💥', mayin: '💣' }
const KULE_HUCRE = { acik: '🥚', patlayan: '🔥', mayin: '🐉' }
const kirmiziKart = (k) => /[♥♦]/.test(k)
/**
 * Gerçek iskambil kartı: köşelerde değer ve renk, ortada büyük simge, arkada desenli sırt.
 * `sira` dağıtma sırasıdır (d1…d9). Kapalı kartın yüzü boştur, sırtı görünür; açılınca oyun.js çevirir.
 */
function kart(k, sira, kapali = false) {
  const sinif = `oyun-kart d${Math.min(sira + 1, 9)}${kapali ? ' kapali' : kirmiziKart(k) ? ' kirmizi' : ''}`
  if (kapali) return h`<span class="${sinif}" aria-label="${t('kapalı kart', 'face-down card')}"><span class="yuz"></span><span class="sirt"></span></span>`
  const renkSimge = k.slice(-1)
  const deger = k.slice(0, -1)
  const kose = (alt) => h`<b class="kose${alt ? ' alt' : ''}">${deger}<i>${renkSimge}</i></b>`
  const orta = ['J', 'Q', 'K'].includes(deger) ? h`<b class="orta resim">${deger}<i>${renkSimge}</i></b>` : h`<b class="orta">${renkSimge}</b>`
  return h`<span class="${sinif}" aria-label="${k}"><span class="yuz">${kose(false)}${orta}${kose(true)}</span><span class="sirt"></span></span>`
}

function elCizimi(chat, el, bitti = false) {
  const form = (icerik) => (bitti ? icerik : h`<form method="post" action="/oyun/hamle">${gizli(chat)}<input type="hidden" name="oyun" value="${el.oyun}">${icerik}</form>`)
  const birim = el.birim ?? 'XP'
  const sure = bitti ? '' : h`<p class="not orta">${t(h`Bahis <strong>${sayi.format(el.bahis)} ${birim}</strong> · ${Math.ceil(el.kalanMs / 60_000)} dk hamle yapmazsan el kendiliğinden kapanır`, h`Bet <strong>${sayi.format(el.bahis)} ${birim}</strong> · the hand closes itself if you make no move for ${Math.ceil(el.kalanMs / 60_000)} min`)}</p>`
  const uyari = el.uyari ? h`<p class="hata">${el.uyari}</p>` : ''
  const cek = () => hamleDugmesi('çek', t(`💰 ÇEK · ${sayi.format(Math.floor(el.bahis * el.carpan))} ${birim}`, `💰 CASH OUT · ${sayi.format(Math.floor(el.bahis * el.carpan))} ${birim}`), 'cek')
  const carpanRozeti = el.carpan ? h`<p class="canli-carpan">${virgul(el.carpan)}x</p>` : ''

  if (el.oyun === 'zincir') return zincirCizimi(chat, el, bitti, { sure, uyari })

  if (el.oyun === 'blackjack') {
    const cok = el.eller.length > 1
    const elKutusu = (o, i) => h`<div class="el${o.aktif ? ' aktif' : ''}"><small>${cok ? t(`${i + 1}. el`, `Hand ${i + 1}`) : t('Sen', 'You')} · <strong>${o.deger}</strong>${cok || o.cift ? h` · ${sayi.format(o.bahis)} ${birim}` : ''}${o.cift ? t(' · ÇİFT', ' · DOUBLE') : ''}${o.teslim ? t(' · TESLİM', ' · SURRENDER') : ''}</small>
    <p class="kartlar">${o.kartlar.map((k, j) => kart(k, j * 2))}</p></div>`
    const dugmeler = el.sigortaSor
      ? h`<p class="not orta">${t(`Krupiyenin açık kartı as. Sigorta ${sayi.format(el.sigortaTutari)} ${birim} tutar, krupiye blackjack yaparsa 2'ye 1 öder.`, `The dealer shows an ace. Insurance costs ${sayi.format(el.sigortaTutari)} ${birim} and pays 2 to 1 if the dealer has blackjack.`)}</p>
<div class="secenekler">${hamleDugmesi('sigorta', t('☂️ SİGORTA AL', '☂️ TAKE INSURANCE'))}${hamleDugmesi('devam', t('SİGORTASIZ DEVAM', 'NO INSURANCE'), 'ikincil')}</div>`
      : h`<div class="secenekler">${hamleDugmesi('kart', '🂠 KART')}${hamleDugmesi('dur', '✋ DUR', 'ikincil')}
  ${el.cift ? hamleDugmesi('çift', t('✖️2 ÇİFT', '✖️2 DOUBLE'), 'sicak') : ''}${el.bol ? hamleDugmesi('böl', t('✂️ BÖL', '✂️ SPLIT'), 'sicak') : ''}${el.teslim ? hamleDugmesi('teslim', t('🏳️ TESLİM', '🏳️ SURRENDER'), 'ikincil') : ''}</div>`
    return h`${sure}
<div class="kece">
  <span class="kart-kutusu" aria-hidden="true"></span>
  <div class="el"><small>Krupiye${el.krupiyeDeger !== null ? h` · <strong>${el.krupiyeDeger}</strong>` : ''}</small>
    <p class="kartlar">${el.krupiye.map((k, i) => kart(k, i * 2 + 1, k === '🂠'))}</p></div>
  <svg class="masa-yazi" viewBox="0 0 300 50" aria-hidden="true"><path id="masa-yay" d="M30,10 Q150,44 270,10" fill="none"/>
    <text><textPath href="#masa-yay" startOffset="50%" text-anchor="middle">${t('BLACKJACK 3\'E 2 ÖDER', 'BLACKJACK PAYS 3 TO 2')}</textPath></text>
    <text x="150" y="44" text-anchor="middle" class="kucuk">${t('KRUPİYE 17\'DE DURUR · SİGORTA 2\'YE 1', 'DEALER STANDS ON 17 · INSURANCE 2 TO 1')}</text></svg>
  <div class="eller${cok ? ' cift-el' : ''}">${el.eller.map(elKutusu)}</div>
  ${el.sigorta ? h`<p class="not orta">☂️ Sigorta: ${sayi.format(el.sigorta)} ${birim}</p>` : ''}
</div>${uyari}
${bitti ? '' : form(dugmeler)}`
  }

  if (el.oyun === 'mayın') {
    const kutular = el.kutular.map((d, i) => (bitti || d !== 'kapali'
      ? h`<span class="hucre ${d}">${MAYIN_HUCRE[d] ?? ''}</span>`
      : hamleDugmesi(String(i + 1), '', 'hucre')))
    return h`${sure}${carpanRozeti}${form(h`<div class="izgara dort">${kutular}</div>${uyari}
${bitti ? '' : h`<div class="secenekler">${cek()}</div>${el.sonraki ? h`<p class="not orta">Sonraki kutu ${virgul(el.sonraki)}x</p>` : ''}`}`)}`
  }

  if (el.oyun === 'kule') {
    const katlar = el.katlar.map((kat) => h`<div class="kat${kat.aktif ? ' aktif' : ''}">
  <small>${virgul(kat.carpan)}x</small>
  <div class="izgara">${kat.kutular.map((d, i) => (kat.aktif && !bitti
    ? hamleDugmesi(String(i + 1), '', 'hucre')
    : h`<span class="hucre ${d}">${KULE_HUCRE[d] ?? ''}</span>`))}</div>
</div>`)
    return h`${sure}${carpanRozeti}${form(h`<div class="kule">${katlar}</div>${uyari}
${bitti ? '' : h`<div class="secenekler">${cek()}</div>`}`)}`
  }

  if (el.oyun === 'penaltı') {
    return h`${sure}${carpanRozeti}${kaleCizimi(el.atislar.at(-1), bitti && el.atislar.length < el.sut && el.atislar.at(-1)?.gol)}
<p class="pn-skor">${Array.from({ length: el.sut }, (_, i) => h`<span class="${el.atislar[i] ? el.atislar[i].gol ? 'gol' : 'kacti' : ''}"></span>`)}</p>${uyari}
${bitti ? '' : form(h`<div class="pn-yonler">${hamleDugmesi('sol', t('↖ SOL', '↖ LEFT'), 'sicak')}${hamleDugmesi('orta', t('↑ ORTA', '↑ MIDDLE'), 'sicak')}${hamleDugmesi('sağ', t('SAĞ ↗', 'RIGHT ↗'), 'sicak')}</div>
<div class="secenekler">${cek()}</div>${el.sonraki ? h`<p class="not orta">${t(`Sonraki gol ${virgul(el.sonraki)}x`, `Next goal ${virgul(el.sonraki)}x`)}</p>` : ''}`)}`
  }

  return h`${sure}${carpanRozeti}
<p class="kartlar buyuk">${kart(el.kart, 0)}</p>
<p class="gecmis">${el.gecmis.map((k) => h`<span class="${kirmiziKart(k) ? 'kirmizi' : ''}">${k}</span>`)}</p>${uyari}
${bitti ? '' : form(h`<div class="secenekler">
  ${hamleDugmesi('yüksek', el.yuksek ? t(`⬆️ YÜKSEK · ${virgul(el.yuksek)}x`, `⬆️ HIGHER · ${virgul(el.yuksek)}x`) : t('⬆️ YÜKSEK', '⬆️ HIGHER'), '', !el.yuksek)}
  ${hamleDugmesi('düşük', el.dusuk ? t(`⬇️ DÜŞÜK · ${virgul(el.dusuk)}x`, `⬇️ LOWER · ${virgul(el.dusuk)}x`) : t('⬇️ DÜŞÜK', '⬇️ LOWER'), '', !el.dusuk)}
  ${hamleDugmesi('geç', t('⏭️ GEÇ', '⏭️ SKIP'), 'ikincil')}
  ${cek()}
</div>`)}`
}

/** Kale sahnesi: son atış varsa top köşeye gider, kaleci yatar (CSS `pn-*`); yoksa ikisi yerinde bekler. */
const PN_SINIF = { sol: 'sol', orta: 'orta', sağ: 'sag' }
// `sabit`: para çekilince son gol yeniden oynatılmaz.
function kaleCizimi(sut, sabit = false) {
  const ag = [...Array.from({ length: 17 }, (_, i) => h`<path d="M${52 + i * 13.5} 30V122"/>`), ...Array.from({ length: 7 }, (_, i) => h`<path d="M44 ${36 + i * 13.5}H276"/>`)]
  return h`<svg class="pn-sahne${sut ? sut.gol ? ' gol' : ' kurtardi' : ' bekliyor'}${sabit ? ' sabit' : ''}" viewBox="0 0 320 210" role="img" aria-label="${sut ? sut.gol ? t('Gol', 'Goal') : t('Kaleci kurtardı', 'Saved') : t('Kale', 'Goal')}">
<defs><linearGradient id="pn-gok" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1230"/><stop offset="1" stop-color="#25306b"/></linearGradient>
<linearGradient id="pn-cim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17803f"/><stop offset="1" stop-color="#0b4f26"/></linearGradient></defs>
<rect width="320" height="130" fill="url(#pn-gok)"/><g fill="#fff" opacity=".16">${Array.from({ length: 46 }, (_, i) => h`<circle cx="${4 + (i * 53) % 314}" cy="${6 + (i * 17) % 66}" r="${3 + (i % 3)}"/>`)}</g>
<rect y="122" width="320" height="88" fill="url(#pn-cim)"/><path d="M0 150H320M0 182H320" stroke="#fff" stroke-opacity=".08" stroke-width="13"/><path d="M20 122 L2 210M300 122 L318 210" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>
<g class="pn-ag" stroke="#fff" stroke-opacity=".3" stroke-width="1" fill="none">${ag}</g>
<path d="M42 124V28H278V124" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>
<g transform="translate(160 122)"><g class="pn-kaleci${sut ? ` ${PN_SINIF[sut.kaleci]}` : ''}"><path d="M-9 0V-24H9V0" fill="none" stroke="#1b2350" stroke-width="8"/><path d="M-13 -54H13L10 -22H-10Z" fill="#f5c542"/><path d="M-12 -50L-30 -68M12 -50L30 -68" stroke="#f5c542" stroke-width="7" stroke-linecap="round"/><circle cx="-32" cy="-70" r="6.5" fill="#ff4d94"/><circle cx="32" cy="-70" r="6.5" fill="#ff4d94"/><circle cy="-64" r="9.5" fill="#f1c6a0"/><path d="M-9.5 -66A9.5 9.5 0 0 1 9.5 -66Z" fill="#3b2314"/></g></g>
<g transform="translate(160 188)"><g class="pn-top${sut ? ` ${PN_SINIF[sut.yon]}` : ''}"><circle r="11" fill="#fff"/><path d="M0 -4.8 L4.6 -1.5 L2.8 3.9 L-2.8 3.9 L-4.6 -1.5Z" fill="#15151d"/><path d="M0 -4.8V-10.6M4.6 -1.5L10 -3.4M2.8 3.9L6.2 8.6M-2.8 3.9L-6.2 8.6M-4.6 -1.5L-10 -3.4" stroke="#15151d" stroke-width="1.8"/></g></g></svg>`
}

// Zarın yüzleri: altı yüz de çizilir, küp CSS ile son sayıyı öne çevirir.
const ZAR_NOKTA = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }
const zarKupu = (n, ikinci) => h`<span class="zar y${n}${ikinci ? ' iki' : ''}">${[1, 2, 3, 4, 5, 6].map((y) => h`<i class="f${y}"><svg viewBox="0 0 30 30" aria-hidden="true">${ZAR_NOKTA[y].map((k) => h`<circle cx="${7 + ((k - 1) % 3) * 8}" cy="${7 + Math.floor((k - 1) / 3) * 8}" r="${y === 1 ? 4 : 2.9}"/>`)}</svg></i>`)}</span>`

function serit(son) {
  const dolgu = Array.from({ length: SERIT_UZUNLUGU - 1 }, () => SEMBOLLER[Math.floor(Math.random() * SEMBOLLER.length)].s)
  return h`<div class="serit">${[...dolgu, son].map((s) => h`<span>${s}</span>`)}</div>`
}

// Avrupa ruletinin gerçek cep sırası, sıfırdan saat yönünde.
const RULET_SIRASI = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26]
const CEP_ACISI = 360 / RULET_SIRASI.length
const RENK_SINIFI = { kırmızı: 'kirmizi', siyah: 'siyah', yeşil: 'yesil' }
const CEP_RENGI = { kırmızı: '#b3202c', siyah: '#16191d', yeşil: '#13824a' }
const f1 = (x) => x.toFixed(2)
const nokta = (r, aci) => `${f1(r * Math.sin(aci * Math.PI / 180))},${f1(-r * Math.cos(aci * Math.PI / 180))}`

/** Dönen kısım: cepler, numaralar, perdeler, koni ve tepe. Cep konumları sabit olduğu için bir kez üretilir. */
const RULET_GOVDE = (() => {
  const cepler = RULET_SIRASI.map((n, i) => {
    const a0 = (i - 0.5) * CEP_ACISI
    const a1 = (i + 0.5) * CEP_ACISI
    const yol = `M${nokta(50, a0)} L${nokta(79, a0)} A79,79 0 0 1 ${nokta(79, a1)} L${nokta(50, a1)} A50,50 0 0 0 ${nokta(50, a0)}Z`
    return h`<path d="${yol}" fill="${CEP_RENGI[renk(n)]}"/>`
  })
  const numaralar = RULET_SIRASI.map((n, i) =>
    h`<text x="0" y="-71.5" transform="rotate(${f1(i * CEP_ACISI)})">${n}</text>`)
  const perdeler = RULET_SIRASI.map((_, i) => {
    const a = (i - 0.5) * CEP_ACISI
    return h`<path d="M${nokta(50, a)} L${nokta(64, a)}"/>`
  })
  const kollar = [0, 90, 180, 270].map((a) => h`<path d="M-2.2,-4 L0,-21 L2.2,-4Z" transform="rotate(${a})"/>`)
  return h`<circle r="79.5" fill="#d9b25a"/>${cepler}
<circle r="64" fill="none" stroke="#e8c874" stroke-width=".9"/><circle r="79" fill="none" stroke="#e8c874" stroke-width=".7"/>
<g stroke="#e8c874" stroke-width=".9">${perdeler}</g>
<circle r="50" fill="url(#rulet-koni)" stroke="#e8c874" stroke-width="1.2"/>
<circle r="38" fill="none" stroke="rgb(0 0 0 / .25)" stroke-width=".6"/>
<g fill="url(#rulet-altin)">${kollar}<circle r="7.5"/></g><circle r="3.2" fill="#fff3c4"/>
<g class="rulet-numara" fill="#fff" font-size="7" font-weight="700" font-family="Georgia, serif" text-anchor="middle" dominant-baseline="central">${numaralar}</g>`
})()

const RULET_TANIM = h`<defs>
<radialGradient id="rulet-ahsap" r=".5"><stop offset=".82" stop-color="#3a1d0c"/><stop offset=".9" stop-color="#7a4520"/><stop offset=".96" stop-color="#4a250f"/><stop offset="1" stop-color="#1e0d04"/></radialGradient>
<radialGradient id="rulet-pist" r=".5"><stop offset=".78" stop-color="#2b170b"/><stop offset=".86" stop-color="#5b371c"/><stop offset=".92" stop-color="#2b170b"/></radialGradient>
<radialGradient id="rulet-koni" r=".5"><stop offset="0" stop-color="#a8692f"/><stop offset=".55" stop-color="#6d3c17"/><stop offset="1" stop-color="#3a1d0b"/></radialGradient>
<linearGradient id="rulet-altin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b3"/><stop offset=".5" stop-color="#d4a640"/><stop offset="1" stop-color="#8a6417"/></linearGradient>
<radialGradient id="rulet-isik" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient>
</defs>`

const RULET_KASE = h`<svg class="rulet-kase" viewBox="-100 -100 200 200" aria-hidden="true">${RULET_TANIM}
<circle r="99" fill="url(#rulet-ahsap)"/><circle r="92" fill="url(#rulet-pist)" stroke="#c9a14a" stroke-width="1"/>
<circle r="81.5" fill="#1a0d05"/>
<g fill="url(#rulet-altin)">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => h`<path d="M0,-88 L1.8,-84.5 L0,-81 L-1.8,-84.5Z" transform="rotate(${a + 22.5})"/>`)}</g></svg>`

/**
 * Gerçekçi rulet çarkı. `sayi` verilirse o cep tepeye döner (dönüş grubu öznitelikle, CSP satır içi stili
 * engellediği için): çark tam turlarla döndüğü için durunca cep yine tepededir, top da tepeye düşer.
 * `sayi` yoksa bekleme çarkıdır, oyun.js şablondan kopyalar.
 */
export function ruletCarki(sayi = null, sinif = '') {
  const aci = sayi === null ? 0 : -RULET_SIRASI.indexOf(sayi) * CEP_ACISI
  return h`<div class="rulet${sinif ? ` ${sinif}` : ''}">${RULET_KASE}
<div class="rulet-cark"><svg viewBox="-100 -100 200 200" aria-hidden="true"><g transform="rotate(${f1(aci)})">${RULET_GOVDE}</g></svg>
<div class="rulet-yorunge"><i class="rulet-top"></i></div></div>
<svg viewBox="-100 -100 200 200" aria-hidden="true"><circle r="92" fill="url(#rulet-isik)"/></svg></div>`
}

/** Tek adımlı oyunun canlandırması; sonuç metni `gecikmeli` ile animasyon bitince görünür. */
function tekCizim(oyun, s, sonuc) {
  if (oyun === 'şeker') return sekerMakinesi(s, sonuc)
  if (oyun === 'yıldırım') return yildirimMakinesi(s, sonuc)
  if (oyun === 'slot') {
    return h`<div class="slot-makine"><div class="makaralar">${s.makaralar.map((m, i) => h`<div class="makara m${i + 1}">${serit(m)}</div>`)}</div></div>`
  }
  if (oyun === 'bahis') {
    return h`<div class="para-alan"><div class="para ${s.sonuc === 'Yazı' ? 'yazi' : 'tura'}">${t(h`<span class="on">YAZI</span><span class="arka">TURA</span>`, h`<span class="on">HEADS</span><span class="arka">TAILS</span>`)}</div></div>
<p class="not orta gecikmeli">Sen ${s.secim} dedin · ${s.sonuc} geldi</p>`
  }
  if (oyun === 'rulet') {
    const r = renk(s.sayi)
    return h`${ruletCarki(s.sayi)}<p class="not orta gecikmeli"><span class="rulet-sayi ${RENK_SINIFI[r]}">${s.sayi}</span> ${r}</p>`
  }
  if (oyun === 'barbut') {
    const n = s.atislar.length
    return h`<div class="zar-alan n${n}" role="img" aria-label="${s.atislar.map((a) => a.join('-')).join(', ')}">${s.atislar.map(([a, b], i) => h`<div class="zar-cift z${i}${i === n - 1 ? ' son' : ''}">${zarKupu(a, false)}${zarKupu(b, true)}</div>`)}</div>
<p class="not orta gecikmeli">${n > 1 ? t(`${n - 1} boş atış, sonra `, `${n - 1} blank throw(s), then `) : ''}<strong>${s.atislar[n - 1].join('-')}</strong></p>`
  }
  if (oyun === 'kazı') {
    return h`<div class="izgara uc kazi">${s.kutular.map((k, i) => h`<span class="hucre d${i + 1}${s.sembol === k ? ' eslesen' : ''}"><i></i>${k}</span>`)}</div>`
  }
  if (oyun === 'plinko') {
    return h`<div class="plinko-yol">${s.yol.map((y, i) => h`<span class="d${i + 1}">${y ? '↘' : '↙'}</span>`)}</div>
<div class="plinko">${PLINKO_RISK[s.risk].map((c, i) => h`<span class="${i === s.kutu ? 'secili' : ''}">${virgul(c)}x</span>`)}</div>`
  }
  return h`<div class="crash-alan${s.carpan ? ' basarili' : ' patladi'}"><span class="roket">🚀</span><strong class="crash-sayi">${virgul(s.nokta)}x</strong></div>
<p class="not orta gecikmeli">${t(`Hedefin ${virgul(s.hedef)}x · `, `Your target ${virgul(s.hedef)}x · `)}${s.carpan ? t('roket hedefi geçti', 'the rocket passed the target') : t('roket hedefe varmadan patladı', 'the rocket blew up before the target')}</p>`
}

const konfeti = () => h`<div class="konfeti" aria-hidden="true">${Array.from({ length: 24 }, () => h`<i></i>`)}</div>`

function sonucKarti(chat, s) {
  if (!s) return ''
  const td = oyunTanimi(s.oyun)
  const baslik = td ? `${td.ikon} ${td.ad}` : 'Kumarhane'
  if (s.hata) {
    return h`<section id="sonuc" class="sonuc kaybetti" role="alert" data-durum="hata"><h2>${baslik}</h2>${s.el ? elCizimi(chat, s.el, true) : ''}<p class="hata">${s.hata}</p></section>`
  }
  if (s.varlik) return varlikSonucu(chat, s, baslik)
  const durum = s.fark > 0 ? 'kazandi' : s.fark < 0 ? 'kaybetti' : 'berabere'
  const buyuk = !s.birim && s.fark > 0 && s.fark >= s.bahis * VURGUN_KAT
  const birim = s.birim ?? 'XP'
  const ozet = s.fark > 0 ? `+${sayi.format(s.fark)} ${birim}` : s.fark < 0 ? `${sayi.format(s.fark)} ${birim}` : t('Paran geri döndü', 'You got your stake back')
  const carpan = s.bahis ? Math.round(((s.bahis + s.fark) / s.bahis) * 100) / 100 : 0
  return h`<section id="sonuc" class="sonuc ${durum}${buyuk ? ' buyuk' : ''}${s.el ? ' adimli' : ''}" role="status"
  data-oyun="${s.oyun}" data-durum="${durum}" data-carpan="${carpan}" data-nokta="${s.sonuc?.nokta ?? ''}">
  ${buyuk ? konfeti() : ''}
  <h2>${baslik}</h2>
  ${s.el ? elCizimi(chat, s.el, true) : tekCizim(s.oyun, s.sonuc, s)}
  <div class="gecikmeli">
    ${s.sebep ? h`<p class="orta">${s.sebep}</p>` : ''}
    ${buyuk ? h`<p class="pankart">${t('BÜYÜK KAZANÇ', 'BIG WIN')}</p>` : ''}
    ${s.fark > 0 && !s.el && s.sonuc?.carpan ? h`<p class="kat">${virgul(s.sonuc.carpan)}x</p>` : ''}
    <p class="fark">${ozet}</p>
    <p class="not orta">${sayi.format(s.once)} → ${sayi.format(s.xp)} ${birim}</p>
    ${buyuk ? h`<form class="vurgun-paylas" method="post" action="/s/vurgun"><input type="hidden" name="grup" value="${chat}">
      <input name="metin" maxlength="300" placeholder="${t('Bir şey ekle (isteğe bağlı)', 'Add something (optional)')}" autocomplete="off"><button class="dugme">${t('📣 Akışta paylaş', '📣 Share to feed')}</button></form>` : ''}
  </div>
</section>`
}

/** Coin ya da mülk bahsinin sonuç kartı (Faz 106). Animasyon XP oyunuyla aynıdır, yazılar coin ve mülk der. */
function varlikSonucu(chat, s, baslik) {
  const v = s.varlik
  const durum = v.tur === 'coin'
    ? (v.fark > 0 ? 'kazandi' : v.fark < 0 ? 'kaybetti' : 'berabere')
    : (v.kaybetti ? 'kaybetti' : v.coin > 0 ? 'kazandi' : 'berabere')
  const ozet = v.tur === 'coin'
    ? (v.fark > 0 ? t(`+${sayi.format(v.fark)} coin`, `+${sayi.format(v.fark)} coins`) : v.fark < 0 ? t(`${sayi.format(v.fark)} coin`, `${sayi.format(v.fark)} coins`) : t('Coinin geri döndü', 'You got your coins back'))
    : v.kaybetti ? t(`${v.mulk.ad} kasaya gitti`, `${v.mulk.ad} went to the house`)
      : v.coin > 0 ? t(`${v.mulk.ad} sende, +${sayi.format(v.coin)} coin`, `You keep ${v.mulk.ad}, +${sayi.format(v.coin)} coins`) : t(`${v.mulk.ad} sende kaldı`, `You keep ${v.mulk.ad}`)
  const not = v.tur === 'coin'
    ? t(`🪙 ${sayi.format(v.once)} → ${sayi.format(v.bakiye)} coin`, `🪙 ${sayi.format(v.once)} → ${sayi.format(v.bakiye)} coins`)
    : t(`${v.kaybetti && v.coin ? `Teselli +${sayi.format(v.coin)} coin · ` : ''}elinde ${v.kalan} tane · 🪙 ${sayi.format(v.bakiye)} coin`, `${v.kaybetti && v.coin ? `Consolation +${sayi.format(v.coin)} coins · ` : ''}you own ${v.kalan} · 🪙 ${sayi.format(v.bakiye)} coins`)
  return h`<section id="sonuc" class="sonuc ${durum}" role="status" data-oyun="${s.oyun}" data-durum="${durum}" data-carpan="${s.sonuc?.carpan ?? 0}" data-nokta="${s.sonuc?.nokta ?? ''}">
  <h2>${baslik}</h2>
  ${tekCizim(s.oyun, s.sonuc, s)}
  <div class="gecikmeli">
    ${v.sonuc?.carpan > 1 ? h`<p class="kat">${virgul(v.sonuc.carpan)}x</p>` : ''}
    <p class="fark">${ozet}</p>
    <p class="not orta">${not}</p>
  </div>
</section>`
}

/** Hangi sembol kaç kat öder; değerler oyunun kendi tablosundan okunur, elle yazılmaz. */
function odemeTablosu(oyun) {
  if (oyun === 'şeker') return sekerTablosu()
  if (oyun === 'yıldırım') return yildirimTablosu()
  if (oyun === 'zincir') return zincirTablosu()
  if (oyun === 'barbut') {
    return h`<section class="odeme-tablosu"><h3>${t('ÖDEME TABLOSU', 'PAYTABLE')}</h3><ul>${BARBUT.map((x) => h`<li><span>🎲 ${x.zar.join('-')}</span><strong>${x.carpan ? `${virgul(x.carpan)}x` : t('yanar', 'loses')}</strong></li>`)}</ul>
<p class="not">${t('Başka her zar boştur, yeniden atılır.', 'Any other roll is a blank and is thrown again.')}</p></section>`
  }
  const satirlar = oyun === 'slot'
    ? [...SEMBOLLER.map((x) => [`${x.s}${x.s}${x.s}`, x.uclu]), t(['İkili', IKILI_CARPAN], ['Pair', IKILI_CARPAN])]
    : oyun === 'kazı' ? KAZI_ODULLERI.map((o) => [`${o.s}${o.s}${o.s}`, o.carpan]) : null
  if (!satirlar) return ''
  return h`<section class="odeme-tablosu"><h3>${t('ÖDEME TABLOSU', 'PAYTABLE')}</h3><ul>${satirlar.map(([ad, c]) => h`<li><span>${ad}</span><strong>${virgul(c)}x</strong></li>`)}</ul></section>`
}

const acikElKarti = (chat, el) => {
  const td = OYUN_ADI[el.oyun]
  return h`<section id="acik-el" class="sonuc acik-el" data-oyun="${el.oyun}"><h2>${td.ikon} ${td.ad}</h2>${elCizimi(chat, el)}</section>`
}

const altNot = h`<p class="not orta alt-not">${t('Panel ile WhatsApp aynı XP\'yi kullanır. Gerçek para yoktur.', 'The panel and WhatsApp use the same XP. There is no real money.')}</p>`

/** Kayan şerit dikişsiz dönsün diye liste iki kez yazılır; ikinci kopya ekran okuyucudan gizlidir. */
function vurgunSeridi(vurgunlar) {
  if (!vurgunlar.length) return ''
  const parca = (v) => h`<span>${oyunTanimi(v.oyun)?.ikon ?? '🎲'} ${v.ad} · <strong>+${sayi.format(v.kazanc)} XP</strong></span>`
  return h`<div class="akis" aria-label="${t('Büyük vurgunlar', 'Big wins')}"><div class="akis-serit">${vurgunlar.map(parca)}<span aria-hidden="true">🏆</span>${vurgunlar.map(parca)}<span aria-hidden="true">🏆</span></div></div>`
}

const ORTAK_AFIS = [
  ['tombala', '🎱', t('Tombala', 'Bingo'), t('grupça, çinko ve tombala havuzu alır', 'with the group, lines and bingo win the pot')],
  ['bom', '💣', t('Bom', 'Bomb'), t('tuttukça kazan, elinde patlamasın', 'earn while you hold it, don\'t let it blow up')],
]

export function lobi({ chat, grupAdi, cokGrup, durum, vurgunlar = [], limanLobi = 0, roketLobi = null, masalar = {} }) {
  const { xp, el, sonuc } = durum
  const td = el && OYUN_ADI[el.oyun]
  return kabuk('Kumarhane', h`
${kasa({ xp, grupAdi })}
${vurgunSeridi(vurgunlar)}
${sonucKarti(chat, sonuc)}
${el ? h`<a class="devam" href="${oyunLink(chat, el.oyun)}">${t(h`${td.ikon} Açık ${td.ad} elin var · <strong>devam et ›</strong>`, h`${td.ikon} You have an open ${td.ad} hand · <strong>continue ›</strong>`)}</a>` : ''}
<a class="devam roket-afis" href="/oyun/roket?grup=${encodeURIComponent(chat)}">${roketLobi
    ? t(h`🚀 <strong>Roket</strong> · ${roketLobi.faz === 'lobi' ? 'kalkmak üzere' : 'uçuyor'}, ${roketLobi.kisi} kişi içeride · <strong>${roketLobi.faz === 'lobi' ? 'bin' : 'izle'} ›</strong>`, h`🚀 <strong>Rocket</strong> · ${roketLobi.faz === 'lobi' ? 'about to launch' : 'in flight'}, ${roketLobi.kisi} on board · <strong>${roketLobi.faz === 'lobi' ? 'board' : 'watch'} ›</strong>`)
    : t(h`🚀 <strong>Roket</strong> · bütün grup aynı rokete biner, patlamadan çek ›`, h`🚀 <strong>Rocket</strong> · the whole group rides one rocket, cash out before it explodes ›`)}</a>
${ORTAK_AFIS.map(([id, ikon, ad, not]) => h`<a class="devam roket-afis" href="/oyun/${id}?grup=${encodeURIComponent(chat)}">${ikon} <strong>${ad}</strong> · ${masalar[id]
    ? masalar[id].faz === 'lobi' ? t(h`masa açık, ${masalar[id].kisi} kişi bekliyor · <strong>otur ›</strong>`, h`a table is open, ${masalar[id].kisi} waiting · <strong>join ›</strong>`) : t(h`${masalar[id].kisi} kişi oynuyor · <strong>izle ›</strong>`, h`${masalar[id].kisi} playing · <strong>watch ›</strong>`)
    : h`${not} ›`}</a>`)}
${KATEGORILER.map((k) => h`<h2 class="bolum">${k.ikon} ${k.ad}</h2>
<section class="vitrin">${k.oyunlar.map((o) => oyunKutusu(chat, o))}</section>`)}
<a class="devam liman-afis" href="/oyun/liman?grup=${encodeURIComponent(chat)}">${limanLobi
    ? t(h`🌫️ <strong>Sisli Liman</strong> · açık masa var, ${limanLobi} kişi bekliyor · <strong>katıl ›</strong>`, h`🌫️ <strong>Foggy Harbor</strong> · a table is open, ${limanLobi} waiting · <strong>join ›</strong>`)
    : t(h`🌫️ <strong>Sisli Liman</strong> · arkadaşlarınla gizli rol oyunu, 16 rol (4-15 kişi) ›`, h`🌫️ <strong>Foggy Harbor</strong> · secret-role game with friends, 16 roles (4-15 players) ›`)}</a>
${altNot}`, { ust: '🎰 Kumarhane', kumarhane: true, yan: yanMenu({ chat, cokGrup, secili: 'lobi' }) })
}

/** Tek oyunun sayfası. Başka oyunda açık el varsa bahis formu yerine o ele bağlantı çıkar. */
export function oyunSayfasi({ chat, oyun, cokGrup, durum }) {
  const { xp, el, sonuc } = durum
  const td = OYUN_ADI[oyun]
  const baska = el && el.oyun !== oyun ? OYUN_ADI[el.oyun] : null
  const masa = baska
    ? h`<a class="devam" href="${oyunLink(chat, el.oyun)}">${t(h`${baska.ikon} Önce açık ${baska.ad} elini bitir · <strong>ele dön ›</strong>`, h`${baska.ikon} Finish your open ${baska.ad} hand first · <strong>back to it ›</strong>`)}</a>`
    : el ? acikElKarti(chat, el)
      : h`<section class="oyunlar tekli">${oyunKarti(chat, oyun, sonuc?.varlik ? sonuc.yazilan ?? '' : String(sonuc?.taban ?? sonuc?.bahis ?? sonuc?.yazilan ?? ''), sonuc?.oyun === oyun ? sonuc.secim ?? '' : '', durum.varliklar, sonuc?.para ?? '')}</section>`
  return kabuk(td.ad, h`
${kasa({ xp, dar: true })}
${(oyun === 'şeker' || oyun === 'yıldırım') && !(sonuc?.oyun === oyun && !sonuc.hata)
    ? h`${sonuc?.hata ? h`<p id="bildirim" class="bildirim olmadi" role="alert">⚠️ ${sonuc.hata}</p>` : ''}${oyun === 'şeker' ? bosMakine() : yildirimBos()}`
    : sonucKarti(chat, sonuc)}
${masa}
${odemeTablosu(oyun)}
${oyun === 'rulet' ? h`<template id="rulet-sablon">${ruletCarki(null, 'donuyor')}</template>` : ''}
${altNot}`, { ust: `${td.ikon} ${td.ad}`, kumarhane: true, yan: yanMenu({ chat, cokGrup, secili: oyun }) })
}

// --- Şeker Fırtınası ---
// Tahta sunucuda son haliyle çizilir (betik yoksa görünen budur); bütün patlama ve düşme adımları
// `data-seker`'de kısaltılmış durur, panel/seker.js onları oynatır. Sembol dizini tek harfe çevrilir.
const SEKER_SEMBOLLERI = [...SEKERLER.map((x) => x.s), DAGINIK]
const HARF = 'abcdefghz'
const harfle = (tahta) => tahta.flat().map((x) => HARF[SEKER_SEMBOLLERI.indexOf(x)]).join('')
const adimlar = (liste) => liste.map((a) => ({
  t: harfle(a.tahta), p: a.patlayan, c: a.carpan, k: a.kazanc,
  o: a.odemeler.map((o) => [SEKER_SEMBOLLERI.indexOf(o.s), o.adet, o.kat]),
}))

export function sekerVerisi(s, sonuc) {
  return JSON.stringify({
    s: SEKER_SEMBOLLERI, sut: SUTUN, sat: SATIR, taban: sonuc?.taban ?? sonuc?.bahis ?? 0, bonus: s.bonus, kat: s.kat, tavan: s.tavan,
    dk: s.daginikKazanc, ana: adimlar(s.ana.adimlar), ek: EK_DONUS,
    fs: s.bedava ? s.bedava.donusler.map((d) => ({ ek: d.ek, a: adimlar(d.adimlar) })) : null,
  })
}

function tahtaCiz(tahta) {
  // Hücreler satır satır yazılır (CSS grid), tahta sütun sütun tutulur.
  const hucreler = []
  for (let r = 0; r < SATIR; r += 1) for (let c = 0; c < SUTUN; c += 1) hucreler.push(tahta[c][r])
  return h`<div class="seker-tahta">${hucreler.map((x) => h`<span class="seker${x === DAGINIK ? ' daginik' : ''}">${x}</span>`)}</div>`
}

function makine(tahta, { veri = '', ust = '', alt = '' } = {}) {
  return h`<div class="seker-makine"${veri ? h` data-seker="${veri}"` : ''}>
  <div class="seker-ust"><span class="seker-kombo">KOMBO <b>x1</b></span><span class="seker-tur">${ust}</span><span class="seker-kazanc">0</span></div>
  <div class="seker-enerji" aria-hidden="true"><i></i></div>
  <div class="seker-cerceve">${tahta}<div class="seker-sahne" aria-hidden="true"></div></div>
  ${alt}
</div>
<button type="button" class="buyuk-dugme seker-hizli" hidden>${t('🍬 ÇEVİR', '🍬 SPIN')}</button>`
}

function sekerMakinesi(s, sonuc) {
  const son = s.bedava?.donusler.at(-1)?.adimlar.at(-1) ?? s.ana.adimlar.at(-1)
  const tur = s.bedava ? t(`🌈 ${s.bedava.donusler.length} bedava dönüş`, `🌈 ${s.bedava.donusler.length} free spins`) : s.bonus ? '🎁 Bonus' : ''
  const ozet = h`<p class="not orta gecikmeli">${s.ana.adimlar.length - 1 ? t(`${s.ana.adimlar.length - 1} patlama`, `${s.ana.adimlar.length - 1} pops`) : t('Patlama yok', 'No pops')}${s.bedava ? t(` · bedava dönüşlerden ${virgul(Math.round(s.bedava.kazanc * 100) / 100)}x`, ` · ${virgul(Math.round(s.bedava.kazanc * 100) / 100)}x from free spins`) : ''}${s.tavan ? t(` · ${sayi.format(AZAMI_KAT)}x tavanı`, ` · ${sayi.format(AZAMI_KAT)}x cap`) : ''}</p>`
  return h`${makine(tahtaCiz(son.tahta), { veri: sekerVerisi(s, sonuc), ust: tur })}${ozet}`
}

/** Sayfa ilk açıldığında boş durmasın: rastgele bir tahta, sonuç yok. */
export function bosMakine() {
  return h`<section id="sonuc" class="sonuc bos" data-oyun="şeker" data-durum="bos"><h2>${t('🍬 Şeker Fırtınası', '🍬 Sugar Storm')}</h2>${makine(tahtaCiz(tahtaKur()))}</section>`
}

function sekerTablosu() {
  const kat = (x) => `${virgul(x)}x`
  return h`<section class="odeme-tablosu seker-tablo"><h3>${t('ÖDEME TABLOSU', 'PAYTABLE')}</h3>
<p class="not">${t(`Tahtanın herhangi bir yerinde aynı şekerden en az 8 tane olunca öder. Kazandıran şekerler patlar, üsttekiler düşer, yenileri yağar. Aynı çevirmedeki her yeni patlama kombo çarpanını büyütür: ${KOMBO.map((x) => `x${x}`).join(' → ')}.`, `Pays when at least 8 of the same sweet are anywhere on the board. Winning sweets pop, the ones above fall and new ones drop in. Every new pop in the same spin grows the combo multiplier: ${KOMBO.map((x) => `x${x}`).join(' → ')}.`)}</p>
<ul>${[...SEKERLER].reverse().map((x) => h`<li><span>${x.s} ${x.ad}</span><strong>8+ ${kat(x.odeme[0])} · 10+ ${kat(x.odeme[1])} · 13+ ${kat(x.odeme[2])}</strong></li>`)}
<li><span>${t(`${DAGINIK} Gökkuşağı`, `${DAGINIK} Rainbow`)}</span><strong>${Object.entries(DAGINIK_ODEME).map(([n, k]) => `${n}: ${kat(k)}`).join(' · ')}</strong></li></ul>
<p class="not">${t(`4, 5, 6 ${DAGINIK} → ${Object.values(BEDAVA_DONUS).join(', ')} bedava dönüş. Bedava dönüşlerde kombo dönüşler arasında sıfırlanmaz, ${EK_ESIK} ${DAGINIK} +${EK_DONUS} dönüş verir. 🎁 Bonus al: bahsin ${BONUS_FIYATI} katına doğrudan bedava dönüş. En çok ${sayi.format(AZAMI_KAT)}x.`, `4, 5, 6 ${DAGINIK} → ${Object.values(BEDAVA_DONUS).join(', ')} free spins. During free spins the combo does not reset between spins, ${EK_ESIK} ${DAGINIK} gives +${EK_DONUS} spins. 🎁 Buy bonus: go straight to free spins for ${BONUS_FIYATI}x the bet. Up to ${sayi.format(AZAMI_KAT)}x.`)}</p>
</section>`
}

// --- Şeker Zinciri ---
// Tahta sunucudadır. Betik yoksa her hücre bir düğmedir: ilk dokunuş seçer, komşuya ikinci dokunuş takas eder.
// Betik varsa panel/zincir.js kaydırmayı ve dokunuşu okur, hamleyi /oyun/zincir'e gönderip adımları oynatır.
const OZEL_SINIF = { h: ' ozel-h', v: ' ozel-v', b: ' ozel-b', s: ' ozel-s' }
export const zincirSembol = (hucre) => RENKLER[hucre.r]

function zincirCizimi(chat, el, bitti, { sure, uyari }) {
  const hucreler = coz(el.tahta).map((x, i) => {
    const sinif = `zh r${x.r}${OZEL_SINIF[x.o] ?? ''}${el.secili === i ? ' secili' : ''}`
    return bitti ? h`<span class="${sinif}">${zincirSembol(x)}</span>` : h`<button name="hamle" value="${String(i)}" class="${sinif}" aria-label="${x.o ? `${OZEL_ADI[x.o]} ${RENK_ADI[x.r]}` : RENK_ADI[x.r]}">${zincirSembol(x)}</button>`
  })
  const veri = JSON.stringify({ grup: chat, t: el.tahta, ipucu: el.ipucu ?? [], taban: el.taban, kalan: el.kalan, paket: el.paket, xp: el.xp, kat: el.kat, boyut: BOYUT, tavan: ZINCIR_TAVAN })
  const makine = h`<div class="zincir-makine${bitti ? ' bitti' : ''}"${bitti ? '' : h` data-zincir="${veri}"`}>
  <div class="zincir-ust">
    <span class="zincir-hamle"><small>HAMLE</small><b>${el.kalan}</b><i>/${el.paket}</i></span>
    <span class="zincir-kombo"><small>KOMBO</small><b>x1</b></span>
    <span class="zincir-kazanc">${t(h`<small>KAZANÇ</small>`, h`<small>WIN</small>`)}<b>${sayi.format(el.xp)}</b></span>
  </div>
  <div class="zincir-enerji" aria-hidden="true"><i></i></div>
  <div class="zincir-cerceve"><div class="zincir-tahta">${hucreler}</div><div class="zincir-sahne" aria-hidden="true"></div></div>
</div>`
  const ozet = h`<p class="not orta">${t(`Bahis ${sayi.format(el.taban)} XP · ${el.paket} hamle paketi ${sayi.format(el.bahis)} XP · giriş ${sayi.format(el.giris)} XP hazineye`, `Bet ${sayi.format(el.taban)} XP · ${el.paket}-move pack ${sayi.format(el.bahis)} XP · entry ${sayi.format(el.giris)} XP to the treasury`)}${el.enBuyuk > 1 ? t(` · en uzun zincir ${el.enBuyuk} patlama`, ` · longest chain ${el.enBuyuk} pops`) : ''}</p>`
  if (bitti) return h`${makine}${ozet}`
  return h`${sure}<form method="post" action="/oyun/hamle">${gizli(chat)}<input type="hidden" name="oyun" value="zincir">${makine}${uyari}
<div class="secenekler">${hamleDugmesi('bitir', t(`💰 BİTİR · ${sayi.format(el.xp)} XP`, `💰 FINISH · ${sayi.format(el.xp)} XP`), 'cek zincir-bitir')}</div></form>${ozet}`
}

function zincirTablosu() {
  return h`<section class="odeme-tablosu zincir-tablo"><h3>NASIL OYNANIR</h3>
<p class="not">${t(`Yan yana iki şekeri ya da meyveyi kaydır (ya da sırayla dokun). 3 ya da daha fazla aynısı yan yana gelince patlar, patlayan her şeker bahsin ${virgul(HUCRE_DEGERI)} katını öder. Üsttekiler düşer; aynı hamledeki her yeni patlama kombo çarpanını büyütür: ${ZINCIR_KOMBO.map((x) => `x${virgul(x)}`).join(' → ')}.`, `Swipe two neighbouring sweets or fruits (or tap them in turn). 3 or more in a row pop, and each popped sweet pays ${virgul(HUCRE_DEGERI)}x the bet. The ones above fall; every new pop in the same move grows the combo multiplier: ${ZINCIR_KOMBO.map((x) => `x${virgul(x)}`).join(' → ')}.`)}</p>
<ul>
<li><span>${t('3\'lü', '3 in a row')}</span><strong>${t('Düz patlar, şeker başına öder', 'Plain pop, pays per sweet')}</strong></li>
<li><span>${t('4\'lü sıra', '4 in a row')}</span><strong>${t('✨ Parlak meyve: eşleşince satırı ya da sütunu temizler', '✨ Shiny fruit: clears its row or column when matched')}</strong></li>
<li><span>${t('L ya da T', 'L or T')}</span><strong>${t('💥 Parlak bomba: eşleşince çevresini (3x3) patlatır', '💥 Shiny bomb: blasts its 3x3 area when matched')}</strong></li>
<li><span>${t('5\'li ve üstü', '5 or more')}</span><strong>${t('🌟 Süper parlak: eşleşince geniş çevresini (5x5) patlatır', '🌟 Super shiny: blasts a wide 5x5 area when matched')}</strong></li>
<li><span>${t('İki süper', 'Two supers')}</span><strong>${t('9x9 dev patlama', 'Giant 9x9 blast')}</strong></li>
<li><span>${t('Süper + bomba', 'Super + bomb')}</span><strong>${t('7x7 patlama', '7x7 blast')}</strong></li>
<li><span>${t('Süper + çizgili', 'Super + striped')}</span><strong>${t('5 satır, 5 sütun', '5 rows, 5 columns')}</strong></li>
<li><span>${t('Bomba + bomba', 'Bomb + bomb')}</span><strong>${t('5x5 patlama', '5x5 blast')}</strong></li>
<li><span>${t('Bomba + çizgili', 'Bomb + striped')}</span><strong>${t('3 satır, 3 sütun', '3 rows, 3 columns')}</strong></li>
<li><span>${t('Çizgili + çizgili', 'Striped + striped')}</span><strong>${t('Satır ve sütun', 'Row and column')}</strong></li>
</ul>
<p class="not">${t('Paketler: ', 'Packs: ')}${Object.entries(PAKETLER).map(([n, p]) => t(`${n} hamle bahsin ${virgul(p.kat)} katı`, `${n} moves cost ${virgul(p.kat)}x the bet`)).join(', ')}${t(`. Giriş ücreti ayrıca alınır, hazineye gider, geri dönmez. Patlatmayan takas hamle harcamaz. Yapacak eşleşme kalmayınca bütün şekerler dökülür, yenileri yağar; yağarken eşleşenler kendiliğinden patlar ve öder. Bir süre hamle yapmazsan eşleşme yapılabilecek şekerler beyaz parlar. Bir el en çok bahsin ${ZINCIR_TAVAN} katını kazanır. 3 dakika hamle yapmazsan kalan hamleler yanar, o ana kadarki kazanç ödenir.`, `. The entry fee is charged separately, goes to the treasury and is never refunded. A swap that pops nothing costs no move. When no match is left, all sweets tumble out and new ones rain down; matches while they fall pop and pay by themselves. If you wait a while, sweets you can match glow white. A hand wins at most ${ZINCIR_TAVAN}x the bet. If you make no move for 3 minutes the remaining moves are lost and the winnings so far are paid.`)}</p>
</section>`
}

// --- Yıldırım Kalesi ---
// Şeker Fırtınası gibi: son tahta sunucuda çizilir (betik yoksa görünen budur), bütün adımlar `data-yildirim`'de
// kısaltılmış durur, panel/yildirim.js oynatır. Sembol tek harfe çevrilir, küre `m`'dir, değeri `v`'de ayrıca yazar.
const YK_SEMBOLLER = [...YK.SEMBOLLER.map((x) => x.s), YK.DAGINIK]
const YK_HARF = 'abcdefghiz'
const ykHarf = (x) => (YK.kureMi(x) ? 'm' : YK_HARF[YK_SEMBOLLER.indexOf(x)])
const ykAdim = (a) => ({
  t: a.tahta.flat().map(ykHarf).join(''),
  v: a.tahta.flat().flatMap((x, i) => (YK.kureMi(x) ? [[i, x]] : [])),
  p: a.patlayan, k: a.kazanc,
  o: a.odemeler.map((o) => [YK_SEMBOLLER.indexOf(o.s), o.adet, o.kat]),
})
const ykDonus = (d, carpan) => ({ a: d.adimlar.map(ykAdim), h: d.ham, u: d.kure, c: carpan, k: d.kazanc, ek: d.ek ?? 0 })

export function yildirimVerisi(s, sonuc) {
  return JSON.stringify({
    s: YK_SEMBOLLER, sut: YK.SUTUN, sat: YK.SATIR, taban: sonuc?.taban ?? sonuc?.bahis ?? 0, bonus: s.bonus, kat: s.kat, tavan: s.tavan,
    dk: s.daginikKazanc, ek: YK.EK_DONUS,
    ana: ykDonus(s.ana, s.ana.ham > 0 && s.ana.kure > 0 ? s.ana.kure : 0),
    fs: s.bedava ? s.bedava.donusler.map((d) => ykDonus(d, d.carpan)) : null,
  })
}

/** Kürenin rengi değerine göre: mavi, mor, kırmızı, altın. */
const kureSinifi = (x) => (x >= 100 ? 'k4' : x >= 20 ? 'k3' : x >= 8 ? 'k2' : 'k1')

function ykTahta(tahta) {
  const hucreler = []
  for (let r = 0; r < YK.SATIR; r += 1) for (let c = 0; c < YK.SUTUN; c += 1) hucreler.push(tahta[c][r])
  return h`<div class="yk-tahta">${hucreler.map((x) => (YK.kureMi(x)
    ? h`<span class="yk kure ${kureSinifi(x)}"><b>${x}x</b></span>`
    : h`<span class="yk${x === YK.DAGINIK ? ' daginik' : ''}">${x}</span>`))}</div>`
}

function ykMakine(tahta, { veri = '', ust = '' } = {}) {
  return h`<div class="yk-makine"${veri ? h` data-yildirim="${veri}"` : ''}>
  <div class="yk-ust"><span class="yk-carpan">⚡ <b>x0</b></span><span class="yk-tur">${ust}</span><span class="yk-kazanc">0</span></div>
  <div class="yk-cerceve">${ykTahta(tahta)}<div class="yk-sahne" aria-hidden="true"></div></div>
</div>
<button type="button" class="buyuk-dugme yk-hizli" hidden>${t('⚡ ÇEVİR', '⚡ SPIN')}</button>`
}

function yildirimMakinesi(s, sonuc) {
  const son = s.bedava?.donusler.at(-1)?.adimlar.at(-1) ?? s.ana.adimlar.at(-1)
  const tur = s.bedava ? t(`🌩️ ${s.bedava.donusler.length} bedava dönüş`, `🌩️ ${s.bedava.donusler.length} free spins`) : s.bonus ? '🎁 Bonus' : ''
  const anaPatlama = s.ana.adimlar.length - 1
  const ozet = h`<p class="not orta gecikmeli">${anaPatlama ? t(`${anaPatlama} patlama`, `${anaPatlama} pops`) : t('Patlama yok', 'No pops')}${s.ana.ham > 0 && s.ana.kure > 0 ? ` · ⚡ x${s.ana.kure}` : ''}${s.bedava ? t(` · bedava dönüşlerden ${virgul(Math.round(s.bedava.kazanc * 100) / 100)}x`, ` · ${virgul(Math.round(s.bedava.kazanc * 100) / 100)}x from free spins`) : ''}${s.tavan ? t(` · ${sayi.format(YK.AZAMI_KAT)}x tavanı`, ` · ${sayi.format(YK.AZAMI_KAT)}x cap`) : ''}</p>`
  return h`${ykMakine(son.tahta, { veri: yildirimVerisi(s, sonuc), ust: tur })}${ozet}`
}

/** Sayfa ilk açıldığında boş durmasın: rastgele bir tahta, sonuç yok. */
export function yildirimBos() {
  return h`<section id="sonuc" class="sonuc bos" data-oyun="yıldırım" data-durum="bos"><h2>${t('⚡ Yıldırım Kalesi', '⚡ Thunder Castle')}</h2>${ykMakine(YK.tahtaKur())}</section>`
}

function yildirimTablosu() {
  const kat = (x) => `${virgul(x)}x`
  const kureler = YK.KURELER.map((k) => k.x)
  return h`<section class="odeme-tablosu seker-tablo yk-tablo"><h3>${t('ÖDEME TABLOSU', 'PAYTABLE')}</h3>
<p class="not">${t(`Tahtanın herhangi bir yerinde aynı sembolden en az 8 tane olunca öder. Kazandıran semboller patlar, üsttekiler düşer, yenileri yağar. ⚡ Yıldırım küreleri patlamaz: dönüş kazandırdıysa tahtadaki kürelerin toplamı dönüşün kazancını çarpar (${kat(kureler[0])} - ${kat(kureler.at(-1))}).`, `Pays when at least 8 of the same symbol are anywhere on the board. Winning symbols pop, the ones above fall and new ones drop in. ⚡ Lightning orbs do not pop: if the spin wins, the sum of the orbs on the board multiplies its win (${kat(kureler[0])} - ${kat(kureler.at(-1))}).`)}</p>
<ul>${[...YK.SEMBOLLER].reverse().map((x) => h`<li><span>${x.s} ${x.ad}</span><strong>8+ ${kat(x.odeme[0])} · 10+ ${kat(x.odeme[1])} · 12+ ${kat(x.odeme[2])}</strong></li>`)}
<li><span>${t(`${YK.DAGINIK} Fırtına`, `${YK.DAGINIK} Storm`)}</span><strong>${Object.entries(YK.DAGINIK_ODEME).map(([n, k]) => `${n}: ${kat(k)}`).join(' · ')}</strong></li></ul>
<p class="not">${t(`4+ ${YK.DAGINIK} → ${YK.BEDAVA_DONUS} bedava dönüş. Bedava dönüşlerde kazandıran dönüşün küreleri toplam çarpana eklenir, toplam çarpan her kazancı çarpar ve tur boyunca hiç sıfırlanmaz. ${YK.EK_ESIK} ${YK.DAGINIK} +${YK.EK_DONUS} dönüş verir. 🎁 Bonus al: bahsin ${YK.BONUS_FIYATI} katına doğrudan bedava dönüş. En çok ${sayi.format(YK.AZAMI_KAT)}x.`, `4+ ${YK.DAGINIK} → ${YK.BEDAVA_DONUS} free spins. During free spins the orbs of a winning spin add to the total multiplier, which multiplies every win and never resets during the round. ${YK.EK_ESIK} ${YK.DAGINIK} gives +${YK.EK_DONUS} spins. 🎁 Buy bonus: go straight to free spins for ${YK.BONUS_FIYATI}x the bet. Up to ${sayi.format(YK.AZAMI_KAT)}x.`)}</p>
</section>`
}
