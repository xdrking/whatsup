import { siberUrun } from '../lib/siber.js'
// Suly ve coin borsası (canlı fiyat, grafikler, alım satım) ve SulyMarket'in HTML'i. Grafikler sunucuda SVG çizilir:
// betik yoksa da görünür, oyun.js yalnızca canlı yeniler ve üstüne gelinen noktayı okur.
import { BOZDURMA_YUZDESI, bozdurmaDegeri } from '../lib/coin.js'
import { BIRIM, GRAFIK_ARALIKLARI, SATIS_KESINTI, sulyDegeri, sulyFiyati, sulySatisDegeri, sulyYaz } from '../lib/kripto.js'
import { NADIRLIK, nftGeriAlim, NFTLER } from '../lib/nft.js'
import { katliFiyat, URUNLER, urunKoduyla, urunNotu } from '../lib/sulymarket.js'
import { displayName } from '../lib/target.js'
import { h, nftAdresi } from './sayfalar.js'
import { islemFormu, satir, sayfa } from './hesapSayfalari.js'
import { hesapLink } from './oyunSayfalari.js'
import { EN, t, YEREL } from '../lib/dil.js'
import { ayarDeger } from '../lib/ayarlar.js'

const sayi = new Intl.NumberFormat(YEREL)
const xp = (n) => `${sayi.format(Math.round(n))} XP`
const dolar = (n) => `$${new Intl.NumberFormat(YEREL, { maximumFractionDigits: n < 100 ? 2 : 0 }).format(n)}`
const kompakt = new Intl.NumberFormat(YEREL, { notation: 'compact', maximumFractionDigits: 1 })
// Intl binleri "B" yazar, milyar sanılıyor.
const kisa = (n) => (EN ? kompakt.format(n) : kompakt.format(n).replace(/B$/, 'bin'))
const yuzde = new Intl.NumberFormat(YEREL, { maximumFractionDigits: 2 })
const bicim = (secenek) => new Intl.DateTimeFormat(YEREL, { timeZone: 'Europe/Istanbul', ...secenek })
const saatBicimi = bicim({ hour: '2-digit', minute: '2-digit' })
const saniyeBicimi = bicim({ hour: '2-digit', minute: '2-digit', second: '2-digit' })
const gunBicimi = bicim({ day: 'numeric', month: 'short' })
const tamBicim = bicim({ day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const gunAnahtari = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' })
const dakika = (ms) => {
  const dk = Math.max(1, Math.ceil(ms / 60_000))
  return dk >= 1440 ? t(`${Math.floor(dk / 1440)} gün ${Math.floor((dk % 1440) / 60)} sa`, `${Math.floor(dk / 1440)} d ${Math.floor((dk % 1440) / 60)} h`) : dk >= 60 ? t(`${Math.floor(dk / 60)} sa ${dk % 60} dk`, `${Math.floor(dk / 60)} h ${dk % 60} min`) : t(`${dk} dk`, `${dk} min`)
}

function eksenAdimlari(enAz, enCok) {
  const aralik = enCok - enAz || enCok * 0.02 || 1
  const us = 10 ** Math.floor(Math.log10(aralik / 3))
  const oran = aralik / 3 / us
  const adim = (oran <= 1 ? 1 : oran <= 2 ? 2 : oran <= 5 ? 5 : 10) * us
  const taban = Math.floor(enAz / adim) * adim
  const tavan = Math.max(Math.ceil(enCok / adim) * adim, taban + adim)
  const cizgiler = []
  for (let f = taban; f <= tavan + adim / 2; f += adim) cizgiler.push(f)
  return { taban, tavan, cizgiler }
}

/** @param {{ zaman: number, deger: number }[]} noktalar eskiden yeniye */
function cizgi(noktalar, { kimlik, sinif, boy, en, yukseklik, eksen, yaz, zaman, ipucu, ad }) {
  const sol = 6
  const sag = en - 58
  const ust = 12
  const alt = yukseklik - 24
  const t0 = noktalar[0].zaman
  const t1 = noktalar.at(-1).zaman
  const degerler = noktalar.map((n) => n.deger)
  const { taban, tavan, cizgiler } = eksenAdimlari(Math.min(...degerler), Math.max(...degerler))
  const x = (z) => sol + ((z - t0) / (t1 - t0 || 1)) * (sag - sol)
  const y = (d) => alt - ((d - taban) / (tavan - taban || 1)) * (alt - ust)
  const yazi = noktalar.map((n) => `${x(n.zaman).toFixed(1)},${y(n.deger).toFixed(1)}`).join(' ')
  const adet = boy === 'dar' ? 3 : 5
  const etiketler = Array.from({ length: adet }, (_, i) => t0 + ((t1 - t0) * (i + 0.5)) / adet)
  const son = noktalar.at(-1)
  const dolgu = `dolgu-${kimlik}-${boy}`
  const ozet = t(`${ad}: en düşük ${yaz(Math.min(...degerler))}, en yüksek ${yaz(Math.max(...degerler))}, son ${yaz(son.deger)}`, `${ad}: low ${yaz(Math.min(...degerler))}, high ${yaz(Math.max(...degerler))}, last ${yaz(son.deger)}`)

  return h`<svg class="cizgi-grafik ${sinif} ${boy}" viewBox="0 0 ${en} ${yukseklik}" role="img" aria-label="${ozet}">
  <defs><linearGradient id="${dolgu}" x1="0" y1="0" x2="0" y2="1"><stop class="cg-ust" offset="0"/><stop class="cg-alt" offset="1"/></linearGradient></defs>
  ${cizgiler.map((d) => h`<line class="cg-izgara" x1="${sol}" x2="${sag}" y1="${y(d).toFixed(1)}" y2="${y(d).toFixed(1)}"/><text class="cg-eksen" font-size="11" fill="#9b93ad" x="${sag + 8}" y="${(y(d) + 4).toFixed(1)}">${eksen(d)}</text>`)}
  ${etiketler.map((z) => h`<text class="cg-eksen" font-size="11" fill="#9b93ad" text-anchor="middle" x="${x(z).toFixed(1)}" y="${yukseklik - 6}">${zaman(z)}</text>`)}
  <polygon fill="url(#${dolgu})" points="${sol},${alt} ${yazi} ${x(son.zaman).toFixed(1)},${alt}"/>
  <polyline class="cg-hat" fill="none" stroke-width="2" points="${yazi}"/>
  <line class="cg-imlec" x1="0" x2="0" y1="${ust}" y2="${alt}" visibility="hidden"/>
  <circle class="cg-son" r="4.5" cx="${x(son.zaman).toFixed(1)}" cy="${y(son.deger).toFixed(1)}"/>
  ${noktalar.map((n, i) => {
    const px = x(n.zaman)
    const bas = i ? (x(noktalar[i - 1].zaman) + px) / 2 : sol
    const bit = i + 1 < noktalar.length ? (px + x(noktalar[i + 1].zaman)) / 2 : sag
    const metin = `${ipucu(n.zaman)} · ${yaz(n.deger)}`
    return h`<rect class="cg-vuru" fill="transparent" x="${bas.toFixed(1)}" y="0" width="${Math.max(bit - bas, 0.5).toFixed(1)}" height="${yukseklik}" data-x="${px.toFixed(1)}" data-y="${y(n.deger).toFixed(1)}" data-yazi="${metin}"><title>${metin}</title></rect>`
  })}
</svg>`
}

function grafik(noktalar, ayar) {
  if (noktalar.length < 2) return h`<p class="not">${ayar.bos}</p>`
  return h`<div class="grafik-kutu"><p class="okuma" aria-live="off">${ayar.okuma}</p>
  ${cizgi(noktalar, { ...ayar, boy: 'dar', en: 380, yukseklik: ayar.kucuk ? 170 : 230 })}
  ${cizgi(noktalar, { ...ayar, boy: 'genis', en: ayar.kucuk ? 420 : 860, yukseklik: ayar.kucuk ? 200 : 320 })}</div>`
}

const kutucuk = (ad, deger, alt = '', sinif = '') => h`<div class="kutucuk"><small>${ad}</small><strong class="${sinif}">${deger}</strong>${alt ? h`<small>${alt}</small>` : ''}</div>`

/** Günlük kapanış × o günün kuru: 1 Suly'nin XP geçmişi. Kuru bilinmeyen gün çizilmez. */
function xpGecmisi(gunler, kurlar, usd, kur, simdi) {
  const kurHaritasi = new Map(kurlar.map((r) => [r.day, r.kur]))
  const bugun = gunAnahtari.format(simdi)
  const noktalar = gunler
    // Mum süresi sonunu taşır; 1 ms geri alınca kapandığı gün bulunur.
    .map((n) => ({ gun: gunAnahtari.format(n.zaman - 1), zaman: n.zaman, usd: n.usd }))
    .filter((n) => n.gun !== bugun && kurHaritasi.has(n.gun))
    .map((n) => ({ zaman: n.zaman, deger: sulyFiyati(n.usd, kurHaritasi.get(n.gun)) }))
  return usd ? [...noktalar, { zaman: simdi, deger: sulyFiyati(usd, kur) }] : noktalar
}

/** Canlı bölüm: 20 sn'de bir `/oyun/suly-canli` ile yerinde yenilenir. */
export function sulyCanli(v) {
  const { chat, aralik, anlik, noktalar, gunler, simdi, kur, dolasim = 0, kurlar = [], ekonomi, sonFiyat } = v
  const usd = anlik?.usd ?? sonFiyat?.usd ?? 0
  const tanim = GRAFIK_ARALIKLARI[aralik]
  const seri = noktalar.map((n) => ({ zaman: n.zaman, deger: n.usd }))
  if (anlik && seri.length && simdi > seri.at(-1).zaman) seri.push({ zaman: simdi, deger: anlik.usd })
  else if (anlik && seri.length) seri[seri.length - 1] = { zaman: simdi, deger: anlik.usd }
  const ilk = seri[0]?.deger
  const oran = ilk && usd ? ((usd - ilk) / ilk) * 100 : 0
  const gunlukMu = tanim.sn >= 3600
  const kurSerisi = kurlar.map((r) => ({ zaman: Date.parse(`${r.day}T00:00:00+03:00`), deger: r.kur }))
  if (ekonomi) kurSerisi.push({ zaman: simdi, deger: ekonomi.kur })
  const xpSerisi = kur ? xpGecmisi(gunler, kurlar, usd, kur, simdi) : []
  const gunIpucu = (z) => (simdi - z < 1000 ? t('şimdi', 'now') : gunBicimi.format(z - 1))

  return h`<div id="suly-canli" data-adres="/oyun/suly-canli?grup=${encodeURIComponent(chat)}&amp;aralik=${aralik}">
<section class="kart suly-kart">
  <div class="suly-bas">
    <div><small>1 🟠 Suly</small><strong class="suly-fiyat">${usd ? dolar(usd) : '—'}</strong></div>
    <div class="suly-yan">
      ${seri.length > 1 ? h`<span class="yon ${oran >= 0 ? 'artis' : 'dusus'}">${oran >= 0 ? '▲' : '▼'} %${yuzde.format(Math.abs(oran))} <small>${tanim.ad}</small></span>` : ''}
      <span class="canli${anlik ? '' : ' kopuk'}">${anlik ? t(`● Canlı · ${saniyeBicimi.format(simdi)}`, `● Live · ${saniyeBicimi.format(simdi)}`) : t('○ Fiyat alınamıyor, alım satım kapalı', '○ Price unavailable, trading closed')}</span>
    </div>
  </div>
  <nav class="aralik" aria-label="${t('Grafik aralığı', 'Chart range')}">${Object.entries(GRAFIK_ARALIKLARI).map(([ad, a]) => h`<a href="${hesapLink(chat, 'suly')}&amp;aralik=${ad}"${ad === aralik ? h` class="secili" aria-current="true"` : ''}>${a.ad}</a>`)}</nav>
  ${grafik(seri, {
    kimlik: 'usd', sinif: 'usd', ad: t('Suly dolar fiyatı', 'Suly dollar price'), bos: t('Grafik şu an alınamıyor, birazdan kendiliğinden gelir.', 'The chart is unavailable right now, it will load by itself shortly.'), okuma: t(`Suly / dolar · ${tanim.ad}`, `Suly / dollar · ${tanim.ad}`),
    eksen: dolar, yaz: dolar, ipucu: (z) => tamBicim.format(z), zaman: (z) => (gunlukMu ? gunBicimi.format(z) : saatBicimi.format(z)),
  })}
  <div class="kutucuklar">
    ${kutucuk(t('XP karşılığı', 'XP value'), usd && kur ? xp(sulyFiyati(usd, kur)) : '—', t('1 Suly · satış değeri', '1 Suly · sale value'))}
    ${kutucuk(t('Alış', 'Buy'), usd && ekonomi?.alisKur ? xp(Math.ceil(sulyFiyati(usd, ekonomi.alisKur))) : '—', '1 Suly')}
    ${kutucuk(t('Coin kuru', 'Coin rate'), ekonomi ? xp(ekonomi.kur) : '—', t('anlık', 'live'))}
    ${kutucuk(t('Piyasadaki para', 'Money in circulation'), ekonomi ? `${kisa(ekonomi.anlik)} XP` : '—')}
    ${kutucuk(t('Dolaşımdaki Suly', 'Suly in circulation'), sulyYaz(dolasim), usd && kur ? `≈ ${kisa(sulyDegeri(dolasim, usd, kur))} XP` : '')}
  </div>
</section>
<div class="suly-ikili">
  <section class="kart suly-kart"><h2>${t('1 Suly kaç XP', 'XP per Suly')}</h2>${grafik(xpSerisi, {
    kimlik: 'xp', sinif: 'usd', kucuk: true, ad: t('Suly XP fiyatı', 'Suly XP price'), bos: t('Veri birikiyor: kur her gün bir kez kaydedilir.', 'Collecting data: the rate is recorded once a day.'), okuma: t('Günlük, son 30 gün', 'Daily, last 30 days'),
    eksen: (d) => kisa(d), yaz: xp, ipucu: gunIpucu, zaman: (z) => gunBicimi.format(z),
  })}</section>
  <section class="kart suly-kart">${t(h`<h2>Coin kuru</h2>`, h`<h2>Coin rate</h2>`)}${grafik(kurSerisi, {
    kimlik: 'kur', sinif: 'kur', kucuk: true, ad: t('Coin kuru', 'Coin rate'), bos: t('Veri birikiyor: kur her gün bir kez kaydedilir.', 'Collecting data: the rate is recorded once a day.'), okuma: t('1 coin kaç XP, günün açılışı', 'XP per coin, daily open'),
    eksen: (d) => kisa(d), yaz: xp, ipucu: (z) => (simdi - z < 1000 ? t('şimdi', 'now') : gunBicimi.format(z)), zaman: (z) => gunBicimi.format(z),
  })}</section>
</div>
</div>`
}

export function sulySayfasi(veri) {
  const { chat, suly: v, durum } = veri
  const usd = v.anlik?.usd ?? 0
  return sayfa(t('Suly borsası', 'Suly exchange'), t('🟠 Suly borsası', '🟠 Suly exchange'), 'suly', veri, h`
${sulyCanli(v)}
<section class="kart hesap-kart">
  ${t(h`<h2>Al ve sat</h2>`, h`<h2>Buy and sell</h2>`)}
  ${satir('🟠', 'Sulyn', sulyYaz(v.birim ?? 0))}
  ${usd && v.birim ? satir('💸', 'Satarsan', xp(sulySatisDegeri(v.birim, usd, v.kur))) : ''}
  ${satir('👛', t('Cüzdan', 'Wallet'), xp(durum.banka?.xp ?? 0), (durum.banka?.xp ?? 0) < 0 ? 'eksi' : '')}
  <div class="islemler">
    ${islemFormu(chat, 'suly', 'suly-al', t('AL', 'BUY'), { alan: t('Suly al · adet', 'Buy Suly · amount'), yer: t('1 ya da 0,25', '1 or 0.25') })}
    ${islemFormu(chat, 'suly', 'suly-al-xp', t('XP İLE AL', 'BUY WITH XP'), { alan: t('XP harca · küsuratlı Suly gelir', 'Spend XP · you get fractional Suly'), yer: t('1 milyar, 50m, hepsi', '1 billion, 50m, all') })}
    ${islemFormu(chat, 'suly', 'suly-sat', 'SAT', { alan: `Suly sat · %${SATIS_KESINTI} kesinti`, yer: '0,25 ya da hepsi', sinif: 'ikincil' })}
  </div>
  <p class="not">${t('İşlem düğmeye bastığın andaki fiyatla yapılır. Suly gerçek Bitcoin\'in dolar fiyatına endekslidir, XP karşılığı kurla büyür. Alım, kredi borcun varken kapalıdır.', 'Trades use the price at the moment you press the button. Suly tracks the real dollar price of Bitcoin, and its XP value grows with the rate. Buying is closed while you have a loan.')}</p>
  <p class="hizli"><a href="${hesapLink(chat, 'sulymarket')}">${t('🕶️ SulyMarket\'te harca ›', '🕶️ Spend at SulyMarket ›')}</a></p>
</section>`)
}

// --- Coin borsası -----------------------------------------------------------

/** Canlı bölüm: 20 sn'de bir `/oyun/coin-canli` ile yerinde yenilenir. Kur gün içinde kaydedilmez, grafik günün açılışlarıdır. */
export function coinCanli(v) {
  const { chat, ekonomi: e, gecmis = [], dolasim = 0, simdi } = v
  if (!e) return h`<div id="coin-canli"><section class="kart suly-kart coin-kart"><p class="not">${t('Coin borsası şu an kapalı.', 'The coin exchange is closed right now.')}</p></section></div>`
  const gunZamani = (day) => Date.parse(`${day}T00:00:00+03:00`)
  const kurSerisi = [...gecmis.map((r) => ({ zaman: gunZamani(r.day), deger: r.kur })), { zaman: simdi, deger: e.kur }]
  const arzSerisi = [...gecmis.map((r) => ({ zaman: gunZamani(r.day), deger: r.arz })), { zaman: simdi, deger: e.anlik }]
  const oran = e.gunKur ? ((e.kur - e.gunKur) / e.gunKur) * 100 : 0
  const ipucu = (z) => (simdi - z < 1000 ? t('şimdi', 'now') : t(`${gunBicimi.format(z)} açılış`, `${gunBicimi.format(z)} open`))

  return h`<div id="coin-canli" data-adres="/oyun/coin-canli?grup=${encodeURIComponent(chat)}">
<section class="kart suly-kart coin-kart">
  <div class="suly-bas">
    <div>${t(h`<small>1 🪙 Coin · alış</small>`, h`<small>1 🪙 Coin · buy</small>`)}<strong class="suly-fiyat">${xp(e.alisKur ?? e.kur)}</strong></div>
    <div class="suly-yan">
      <span class="yon ${oran >= 0 ? 'artis' : 'dusus'}">${oran >= 0 ? '▲' : '▼'} %${yuzde.format(Math.abs(oran))} ${t(h`<small>bugün</small>`, h`<small>today</small>`)}</span>
      <span class="canli">${t(`● Canlı · ${saniyeBicimi.format(simdi)}`, `● Live · ${saniyeBicimi.format(simdi)}`)}</span>
    </div>
  </div>
  ${grafik(kurSerisi, {
    kimlik: 'coin', sinif: 'kur', ad: t('Coin kuru', 'Coin rate'), bos: t('Veri birikiyor: kur her gün bir kez kaydedilir.', 'Collecting data: the rate is recorded once a day.'), okuma: t('1 coin kaç XP · son 30 gün, en sağdaki anlık', 'XP per coin · last 30 days, rightmost is live'),
    eksen: (d) => kisa(d), yaz: xp, ipucu, zaman: (t) => gunBicimi.format(t),
  })}
  <div class="kutucuklar">
    ${kutucuk(t('Bozdurma', 'Cash out'), xp(bozdurmaDegeri(1, e.bozdurmaKur)), t(`1 coin · %${BOZDURMA_YUZDESI}`, `1 coin · ${BOZDURMA_YUZDESI}%`))}
    ${kutucuk(t('Günün açılışı', "Today's open"), xp(e.gunKur))}
    ${kutucuk(t('Dolaşımdaki coin', 'Coins in circulation'), sayi.format(dolasim), `≈ ${kisa(dolasim * e.kur)} XP`)}
    ${kutucuk(t('Piyasadaki para', 'Money in circulation'), `${kisa(e.anlik)} XP`, t('kuru o belirler', 'it sets the rate'))}
  </div>
</section>
<section class="kart suly-kart coin-kart">${t(h`<h2>Piyasadaki para</h2>`, h`<h2>Money in circulation</h2>`)}${grafik(arzSerisi, {
  kimlik: 'arz', sinif: 'arz', ad: t('Piyasadaki para', 'Money in circulation'), bos: t('Veri birikiyor: piyasa her gün bir kez kaydedilir.', 'Collecting data: the market is recorded once a day.'), okuma: t('Üyelerin cüzdan ve bankası · son 30 gün', "Members' wallets and banks · last 30 days"),
  eksen: (d) => kisa(d), yaz: (d) => `${kisa(d)} XP`, ipucu, zaman: (t) => gunBicimi.format(t),
})}</section>
</div>`
}

/** Coin borsası, alım satım ve mülkler. */
export function coinSayfasi(veri) {
  const { chat, borsa: v, durum } = veri
  const e = v.ekonomi
  const kira = durum.mulkler.reduce((a, m) => a + m.kira, 0)
  return sayfa(t('Coin borsası', 'Coin exchange'), t('🪙 Coin borsası', '🪙 Coin exchange'), 'coin', veri, h`
${coinCanli(v)}
<section class="kart hesap-kart">
  ${t(h`<h2>Al ve sat</h2>`, h`<h2>Buy and sell</h2>`)}
  ${satir('🪙', 'Coinin', sayi.format(v.coin.bakiye))}
  ${e && v.coin.bakiye ? satir('💸', 'Bozdurursan', xp(bozdurmaDegeri(v.coin.bakiye, e.bozdurmaKur))) : ''}
  ${satir('👛', t('Cüzdan', 'Wallet'), xp(durum.banka?.xp ?? 0), (durum.banka?.xp ?? 0) < 0 ? 'eksi' : '')}
  ${e ? h`<div class="islemler">
    ${islemFormu(chat, 'coin', 'coin-al', t('AL', 'BUY'), { alan: t('Coin al · adet', 'Buy coins · amount'), yer: '5' })}
    ${islemFormu(chat, 'coin', 'coin-al-xp', t('XP İLE AL', 'BUY WITH XP'), { alan: t('XP harca · alabildiğin kadar tam coin', 'Spend XP · as many whole coins as it buys'), yer: t('1 milyar, 50m, hepsi', '1 billion, 50m, all') })}
    ${islemFormu(chat, 'coin', 'coin-sat', t('BOZDUR', 'CASH OUT'), { alan: t(`Coin bozdur · %${BOZDURMA_YUZDESI}`, `Cash out coins · ${BOZDURMA_YUZDESI}%`), yer: t('adet', 'amount'), sinif: 'ikincil' })}
  </div>
  <p class="not">${t('Coin küsuratlı olmaz: XP ile alınca o paranın aldığı en çok tam coin gelir, artan XP cüzdanda kalır. Kur gün içinde çıktıysa bozdurma günün ilk kuruyla yapılır. Açık kredin varken coin alamazsın.', 'Coins are whole: buying with XP gets the most whole coins that amount buys, and the rest stays in your wallet. If the rate rose during the day, cashing out uses the day\'s opening rate. You cannot buy coins with an open loan.')}</p>` : h`<p class="not">${t('Coin market şu an kapalı.', 'The coin market is closed right now.')}</p>`}
</section>
<section class="kart hesap-kart">
  ${t(h`<h2>Mülkler</h2>`, h`<h2>Properties</h2>`)}
  ${durum.mulkler.length
    ? h`${durum.mulkler.map((m) => satir('🏠', t(`${m.mulk.ad} · ${m.adet} adet`, `${m.mulk.ad} · ${m.adet} owned`), m.kira ? t(`kira ${xp(m.kira)}`, `rent ${xp(m.kira)}`) : t('kira yok', 'no rent')))}
  <div class="isler">${islemFormu(chat, 'coin', 'kira', `🏠 Kira topla${kira ? ` · ${xp(kira)}` : ''}`)}</div>`
    : h`<p class="not">${t('Mülkün yok.', 'You have no property.')}</p>`}
  <p class="not"><a href="${hesapLink(chat, 'emlak')}">🏘️ Emlak${t(h`</a> sayfasında mülk alıp satabilir, devredebilir ve efsaneviye yükseltebilirsin.`, h`</a>: buy, sell, transfer and upgrade property to legendary there.`)}</p>
</section>`)
}

// --- SulyMarket ------------------------------------------------------------

const BOLUMLER = [
  ['silah', 'silahlar', t('Cephanelik', 'Armoury'), t('Çetenin cephaneliğine girer', "Goes to your gang's armoury")],
  ['hacker', 'hackerlar', t('Hackerlar', 'Hackers'), t(`Tek kullanımlık, WhatsApp'ta bota özelden .hack`, 'Single use, message the bot .hack privately on WhatsApp')],
  ['arac', 'araclar', t('Araçlar', 'Tools'), t('Envanterine girer', 'Goes to your inventory')],
  ['virus','virus',t('☣️ Virüsler','☣️ Viruses'),t('Tek kullanımlık','Single use')],
  ['savunma','savunma',t('🛡️ Savunma','🛡️ Defense'), ''],
  ['istihbarat','istihbarat',t('🕵️ İstihbarat','🕵️ Intelligence'), ''],
]

function urunKutusu(chat, u, elde, kat, token) {
  const [emoji, ...ad] = u.ad.split(' ')
  return h`<li class="mal">
  <span class="mal-simge" aria-hidden="true">${emoji}</span>
  <strong>${ad.join(' ')}</strong>
  <small>${urunNotu(u)}</small>
  <span class="mal-alt"><b>${sayi.format(katliFiyat(u.fiyat, kat))} Ⓢ</b>${elde ? h`${t(h`<i>sende ${sayi.format(elde)}</i>`, h`<i>you have ${sayi.format(elde)}</i>`)}` : ''}</span>
  ${siberUrun(u.kod) ? h`<details><summary>${t('Satın al','Buy')}</summary>
    <form class="islem duz" action="/oyun/islem" method="post">
    <input type="hidden" name="grup" value="${chat}"><input type="hidden" name="sayfa" value="sulymarket">
    <input type="hidden" name="token" value="${token}"><input type="hidden" name="islem" value="market-al">
    <input type="hidden" name="urun" value="${u.kod}"><input type="hidden" name="onay" value="${katliFiyat(u.fiyat,kat)}">
    <button>${t('Onayla','Confirm')} · ${katliFiyat(u.fiyat,kat)} Suly</button></form></details>
    ${elde ? h`<a href="${hesapLink(chat,'siber')}">${t('Kullan','Use')}</a>` : ''}` : islemFormu(chat, 'sulymarket', 'market-al', t('SATIN AL', 'BUY'), { urun: u.kod, ...(['kutu', 'duvar', 'zar', 'sure'].includes(u.tur) ? {} : { alan: t('Adet', 'Quantity'), deger: '1' }) })}
</li>`
}

function nftKutusu(chat, n, sahiplik, ben, kat) {
  const senin = sahiplik?.user_jid === ben
  const alinir = !sahiplik || (!senin && sahiplik.fiyat)
  const fiyat = sahiplik?.fiyat ? sahiplik.fiyat : katliFiyat(n.fiyat, kat) * BIRIM
  return h`<li class="mal nft n-${n.sinif}${sahiplik && !alinir && !senin ? ' dolu' : ''}">
  <img src="${nftAdresi(n.no)}" alt="" width="320" height="320" loading="lazy">
  <strong>${n.ad}</strong>
  <small>#${n.no} · ${NADIRLIK[n.sinif].ad.slice(2).trim()}</small>
  <span class="mal-alt">${alinir ? h`<b>${sulyYaz(fiyat)} Ⓢ</b>` : ''}${senin ? h`<i>${t('senin', 'yours')}${sahiplik.fiyat ? t(` · ${sulyYaz(sahiplik.fiyat)} Ⓢ ilanda`, ` · listed at ${sulyYaz(sahiplik.fiyat)} Ⓢ`) : ''}</i>` : sahiplik ? h`<i>${displayName(sahiplik.user_jid)}</i>` : ''}</span>
  ${alinir ? islemFormu(chat, 'sulymarket', 'nft-al', t('SATIN AL', 'BUY'), { urun: String(n.no) }) : ''}
  ${senin ? h`<details><summary>${t('Boz', 'Melt')}</summary>${islemFormu(chat, 'sulymarket', 'nft-boz', t(`${sulyYaz(nftGeriAlim(sahiplik) * BIRIM)} Ⓢ al, boz`, `Melt for ${sulyYaz(nftGeriAlim(sahiplik) * BIRIM)} Ⓢ`), { urun: String(n.no), sinif: 'ikincil' })}</details>` : ''}
</li>`
}

export function sulyMarketSayfasi(veri) {
  const { chat, market: m, ben, durum } = veri
  const d = m.durum
  if (!d) return sayfa('SulyMarket', '🕶️ SulyMarket', 'sulymarket', veri, h`<section class="kart"><p class="not">${t('SulyMarket şu an kapalı.', 'SulyMarket is closed right now.')}</p></section>`)
  const { simdi } = durum
  const eldeki = new Map([...d.envanter, ...d.silahlar].map((e) => [e.kod, e.adet]))
  const sahipler = new Map(m.nftler.map((r) => [r.no, r]))
  const ozel = [
    eldeki.get('firar') && m.hapis > simdi ? islemFormu(chat, 'sulymarket', 'market-firar', t('🪪 Hapisten kaç', '🪪 Escape from jail')) : '',
    eldeki.get('kimlik') ? islemFormu(chat, 'sulymarket', 'market-kimlik', t('🎭 Sahte kimliği tak', '🎭 Put on the fake ID')) : '',
    eldeki.get('rusvet') ? islemFormu(chat, 'sulymarket', 'market-rusvet', t('💼 Rüşveti ver', '💼 Pay the bribe')) : '',
    eldeki.get('pasaport') ? islemFormu(chat, 'sulymarket', 'market-pasaport', t('🛂 Pasaportla ambargoyu kaldır', '🛂 Lift the embargo with the passport')) : '',
    m.fidye ? islemFormu(chat, 'sulymarket', 'fidye-ode', t(`🔓 Fidyeyi öde · ${xp(m.fidye.tutar)}`, `🔓 Pay the ransom · ${xp(m.fidye.tutar)}`)) : '',
  ].filter(Boolean)

  return sayfa('SulyMarket', '🕶️ SulyMarket', 'sulymarket', veri, h`
<div class="karanlik">
<section class="kart km-bas">
  <p class="km-satir" aria-hidden="true">root@sulymarket:~$ ./vitrin --gizli</p>
  <h2>SULYMARKET</h2>
  <div class="km-bakiye"><strong>${sulyYaz(d.birim)}</strong> Suly <a href="${hesapLink(chat, 'suly')}">${t('Suly al ›', 'Buy Suly ›')}</a></div>
  <p class="not">${t(`Ödenen Suly yanar, iade yok. Fiyatlar anlıktır: grubun servetine göre şu an taban x${yuzde.format(d.kat)}. Hack, baskın, vurgun, çilingir, EMP, casus, mantık bombası, ihbar ve korsan yayın WhatsApp'tan yapılır.`, `Suly spent is burned, no refunds. Prices are live: based on the group's wealth they are currently base x${yuzde.format(d.kat)}. Hacks, raids, heists, lockpicks, EMP, spyware, logic bombs, false reports and pirate broadcasts happen on WhatsApp.`)}</p>
</section>
<section class="kart km-durum">
  <h2>${t('Sende ne var', 'What you have')}</h2>
  ${d.envanter.length ? satir('🎒', t('Envanter', 'Inventory'), d.envanter.map((e) => `${urunKoduyla(e.kod)?.ad ?? e.kod} x${sayi.format(e.adet)}`).join(', ')) : satir('🎒', t('Envanter', 'Inventory'), t('boş', 'empty'))}
  ${d.cete ? satir('🏴', d.cete.ad, d.silahlar.length ? d.silahlar.map((e) => `${urunKoduyla(e.kod)?.ad ?? e.kod} x${sayi.format(e.adet)}`).join(', ') : t('cephanelik boş', 'armoury empty')) : satir('🏴', t('Çete', 'Gang'), t('yok, silah alamazsın', 'none, you cannot buy weapons'))}
  ${satir('💻', t('Bugünkü hack hakkın', "Today's hacks"), `${d.hackHakki}/${ayarDeger('hackGunluk')}`)}
  ${d.duvar ? satir('🧱', t('Güvenlik duvarı', 'Firewall'), t(`${dakika(d.duvar - simdi)} kaldı`, `${dakika(d.duvar - simdi)} left`)) : ''}
  ${d.zar ? satir('🎲', t('Hileli zar', 'Loaded dice'), t(`${dakika(d.zar - simdi)} kaldı`, `${dakika(d.zar - simdi)} left`)) : ''}
  ${(d.etkiler ?? []).map((e) => { const [ik, ...ad] = urunKoduyla(e.kod).ad.split(' '); return satir(ik, ad.join(' '), t(`${dakika(e.bitis - simdi)} kaldı`, `${dakika(e.bitis - simdi)} left`)) })}
  ${m.maske ? satir('🎭', t('Maske', 'Mask'), t(`${dakika(m.maske - simdi)} kaldı`, `${dakika(m.maske - simdi)} left`)) : ''}
  ${m.hapis > simdi ? satir('🚔', t('Hapis', 'Jail'), t(`${dakika(m.hapis - simdi)} kaldı`, `${dakika(m.hapis - simdi)} left`), 'eksi') : ''}
  ${m.fidye ? satir('🔒', t('Bankan kilitli', 'Bank locked'), t(`${dakika(m.fidye.bitis - simdi)} kaldı`, `${dakika(m.fidye.bitis - simdi)} left`), 'eksi') : ''}
  ${ozel.length ? h`<div class="isler">${ozel}</div>` : ''}
</section>
<nav class="km-sekme" aria-label="${t('Bölümler', 'Sections')}">${[...BOLUMLER, ['', 'nft', 'NFT']].map(([, yer, ad]) => h`<a href="#${yer}">${ad}</a>`)}</nav>
${BOLUMLER.map(([tur, yer, ad, not]) => h`<h2 class="km-baslik" id="${yer}">${ad} <small>${not}</small></h2>
<ul class="mallar">${URUNLER.filter((u) => (u.kod === 'dedektif' ? tur === 'istihbarat' : u.tur === tur) || (tur === 'arac' && ['duvar', 'zar', 'sure', 'kutu'].includes(u.tur))).map((u) => urunKutusu(chat, u, eldeki.get(u.kod), d.kat, veri.token))}</ul>`)}
<h2 class="km-baslik" id="nft">${t('NFT galerisi ', 'NFT gallery ')}${t(h`<small>Her mahluktan grupta bir tane</small>`, h`<small>One of each creature per group</small>`)}</h2>
<ul class="mallar nftler">${NFTLER.map((n) => nftKutusu(chat, n, sahipler.get(n.no), ben, d.kat))}</ul>
</div>`)
}
