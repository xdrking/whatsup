import { sulyYaz } from '../lib/kripto.js'
// Panelin hesap bölümünün HTML'i: servet dökümü, banka ve kredi, coin ve mülk.
// Tutar alanının adı `tutar`'dır, `miktar` değil: oyun.js bahis alanlarını (`miktar`) birbirine eşitler.
import { CEKIM_KESINTI_YUZDESI, oranYaz } from '../lib/banka.js'
import { BANKALAR, KUR_LIMIT_ORANI, KREDI_LIMITI, krediBankasi, krediUrunu, MIN_KREDI, tahsisUcreti, vadeBorcu } from '../lib/kredi.js'
import { h, kabuk } from './sayfalar.js'
import { hesapLink, kasa, yanMenu } from './oyunSayfalari.js'
import { t, YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)
const xp = (n) => `${sayi.format(n)} XP`
const dakika = (ms) => {
  const dk = Math.max(1, Math.ceil(ms / 60_000))
  return dk >= 60 ? t(`${Math.floor(dk / 60)} sa ${dk % 60} dk`, `${Math.floor(dk / 60)} h ${dk % 60} min`) : t(`${dk} dk`, `${dk} min`)
}

export const HESAP_SAYFALARI = ['siber', 'hesap', 'banka', 'coin', 'suly', 'sulymarket', 'emlak', 'kasa', 'cark', 'coinmarket', 'kacak']

const bildirim = (b) => (b
  ? h`<p id="bildirim" class="bildirim ${b.hata ? 'olmadi' : 'oldu'}" role="status">${b.hata ? '⚠️' : '✅'} ${b.hata ?? b.tamam}</p>`
  : '')

export function siberFormu(chat, token, kod, etiket, alan = '', islem = 'siber-kullan') {
  return h`<form class="islem siber-form" method="post" action="/oyun/islem">
    <input type="hidden" name="grup" value="${chat}"><input type="hidden" name="sayfa" value="siber">
    <input type="hidden" name="islem" value="${islem}"><input type="hidden" name="urun" value="${kod}">
    <input type="hidden" name="token" value="${token}">${alan}<button>${etiket}</button></form>`
}

/** `alan` verilirse tutar kutusu çıkar; `hepsi` hızlı düğmesi oyun.js ile açılır. */
export function islemFormu(chat, sayfa, islem, etiket, { alan = '', yer = '', sinif = '', urun = '', deger = '', token = '', onay = '' } = {}) {
  return h`<form class="islem${alan ? '' : ' duz'}" method="post" action="/oyun/islem">
  <input type="hidden" name="grup" value="${chat}"><input type="hidden" name="sayfa" value="${sayfa}"><input type="hidden" name="islem" value="${islem}">${urun ? h`<input type="hidden" name="urun" value="${urun}">` : ''}
  ${token ? h`<input type="hidden" name="token" value="${token}"><input type="hidden" name="onay" value="${onay}">` : ''}
  ${alan ? h`<label class="alan"><small>${alan}</small><input name="tutar" placeholder="${yer}" value="${deger}" autocomplete="off" required></label>` : ''}
  <button class="${sinif}">${etiket}</button>
</form>`
}

export const satir = (ikon, ad, deger, sinif = '') => h`<div class="satir"><span class="ad"><span aria-hidden="true">${ikon}</span> ${ad}</span><span class="deger ${sinif}">${deger}</span></div>`
const varsa = (ikon, ad, n, sinif = '') => (n ? satir(ikon, ad, xp(n), sinif) : '')

export function sayfa(baslik, ust, secili, { chat, cokGrup, durum }, icerik) {
  return kabuk(baslik, h`
${kasa({ xp: durum.banka?.xp ?? durum.servet?.cuzdan ?? 0, dar: true })}
${bildirim(durum.bildirim)}
${icerik}`, { ust, kumarhane: true, yan: yanMenu({ chat, cokGrup, secili }) })
}

export function hesapSayfasi(veri) {
  const { chat, durum } = veri
  const { servet: s, meslek, mulkler, simdi } = durum
  const kira = mulkler.reduce((a, m) => a + m.kira, 0)
  const bekleme = meslek?.sonraki > simdi ? t(` · ${dakika(meslek.sonraki - simdi)} sonra`, ` · in ${dakika(meslek.sonraki - simdi)}`) : ''

  return sayfa(t('Hesabım', 'My account'), t('💎 Hesabım', '💎 My account'), 'hesap', veri, h`
<section class="kart hesap-kart">
  <h2>${t('Servet dökümü', 'Wealth breakdown')}</h2>
  ${s ? h`
  ${satir('👛', t('Cüzdan', 'Wallet'), xp(s.cuzdan), s.cuzdan < 0 ? 'eksi' : '')}
  ${satir('🏦', t('Banka', 'Bank'), xp(s.banka))}
  ${s.coinAdet ? satir('🪙', t(`Coin · ${sayi.format(s.coinAdet)} adet`, `Coins · ${sayi.format(s.coinAdet)}`), `≈ ${xp(s.coin)}`) : ''}
  ${varsa('🟠', 'Suly', s.kripto)}
  ${varsa('🖼️', 'NFT', s.nft)}
  ${varsa('🏝️', t('Offshore (gizli, nete girmez)', 'Offshore (hidden, not in net)'), s.offshore)}
  ${varsa('🏠', t('Mülk ve kira', 'Property and rent'), s.mulk)}
  ${varsa('📈', t('Hisse', 'Stocks'), s.borsa)}
  ${varsa('💼', t('Yatırım', 'Investment'), s.yatirim)}
  ${varsa('🤝', t('Tefeci alacağı', 'Loan shark receivable'), s.alacak)}
  ${varsa('💳', t('Kredi borcu', 'Loan debt'), s.kredi, 'eksi')}
  ${varsa('🦈', t('Tefeci borcu', 'Loan shark debt'), s.tefeci, 'eksi')}
  <div class="satir net"><span class="ad">${t('🧾 Net servet', '🧾 Net wealth')}</span><span class="deger">${xp(s.net)}</span></div>` : h`<p class="not">${t('Servet şu an hesaplanamıyor.', 'Wealth cannot be calculated right now.')}</p>`}
  <p class="hizli"><a href="${hesapLink(chat, 'banka')}">${t('🏦 Banka ve kredi ›', '🏦 Bank and loans ›')}</a><a href="${hesapLink(chat, 'coin')}">${t('🪙 Coin borsası ›', '🪙 Coin exchange ›')}</a><a href="${hesapLink(chat, 'suly')}">${t('🟠 Suly borsası ›', '🟠 Suly exchange ›')}</a><a href="${hesapLink(chat, 'sulymarket')}">🕶️ SulyMarket ›</a></p>
</section>
<section class="kart hesap-kart">
  <h2>${t('Günlük işler', 'Daily tasks')}</h2>
  <div class="isler">
    ${islemFormu(chat, 'hesap', 'gunluk', t('🎁 Günlük ödülü al', '🎁 Claim daily reward'))}
    ${islemFormu(chat, 'hesap', 'calis', t(`💼 Çalış${meslek?.meslek?.ad ? ` · ${meslek.meslek.ad}` : ''}${bekleme}`, `💼 Work${meslek?.meslek?.ad ? ` · ${meslek.meslek.ad}` : ''}${bekleme}`))}
    ${islemFormu(chat, 'hesap', 'kira', `🏠 Kira topla${kira ? ` · ${xp(kira)}` : ''}`)}
  </div>
  <p class="not">${t('Meslek seçimi, market, soygun ve grup oyunları WhatsApp\'ta kalır: onlar grupta herkesin gördüğü komutlardır.', 'Choosing a job, the shop, robbery and group games stay on WhatsApp: those are commands everyone in the group sees.')}</p>
</section>`)
}

export function bankaSayfasi(veri) {
  const { chat, durum } = veri
  const { banka, kredi, faiz, simdi } = durum
  if (banka?.kripto) return sayfa(t('Banka','Bank'),t('🔒 Hesabınız kilitlendi','🔒 Account locked'),'banka',veri,h`
    <section class="kart hesap-kart"><h2>${t('Kripto-Fidye Virüsü','Crypto Ransom')}</h2>
    ${satir('🟠',t('Fidye','Ransom'),sulyYaz(banka.kripto)+' Suly')}
    ${satir('⏳',t('Kalan süre','Time left'),dakika(banka.bitis-simdi))}
    ${siberFormu(chat,veri.token,'',t('Fidye öde','Pay ransom'),'','siber-ode')}
    <details><summary>${t('Antivirüs kullan','Use antivirus')}</summary>${siberFormu(chat,veri.token,'antivirus',t('Onayla','Confirm'))}</details>
    <a href="${hesapLink(chat,'suly')}">${t('Suly al','Buy Suly')}</a></section>`)
  if (!banka) return sayfa(t('Banka', 'Bank'), t('🏦 Banka ve kredi', '🏦 Bank and loans'), 'banka', veri, h`<section class="kart"><p class="not">${t('Banka şu an kapalı.', 'The bank is closed right now.')}</p></section>`)

  return sayfa(t('Banka', 'Bank'), t('🏦 Banka ve kredi', '🏦 Bank and loans'), 'banka', veri, h`
<section class="kart hesap-kart">
  ${t(h`<h2>Banka</h2>`, h`<h2>Bank</h2>`)}
  ${satir('💰', t('Hesap', 'Account'), xp(banka.bakiye))}
  ${satir('👛', t('Cüzdan', 'Wallet'), xp(banka.xp), banka.xp < 0 ? 'eksi' : '')}
  ${satir(faiz.banka < 0 ? '📉' : '📈', t('Saatlik faiz', 'Hourly interest'), `%${oranYaz(faiz.banka)}`)}
  ${banka.faiz ? satir('✨', t('Yeni işlenen faiz', 'Newly added interest'), `${banka.faiz > 0 ? '+' : ''}${xp(banka.faiz)}`) : ''}
  ${varsa('💸', t('Son vergi', 'Last tax'), banka.sonVergi)}
  <div class="islemler">
    ${islemFormu(chat, 'banka', 'banka-yatir', t('YATIR', 'DEPOSIT'), { alan: t('Yatır', 'Deposit'), yer: t('1000, 5m, hepsi', '1000, 5m, all') })}
    ${islemFormu(chat, 'banka', 'banka-cek', t('ÇEK', 'WITHDRAW'), { alan: t(`Çek · %${CEKIM_KESINTI_YUZDESI} kesinti`, `Withdraw · ${CEKIM_KESINTI_YUZDESI}% fee`), yer: t('1000, 5m, hepsi', '1000, 5m, all'), sinif: 'ikincil' })}
  </div>
  <p class="not">${t('Bankadaki XP soyulamaz, kumarda kullanılmaz. Yeni yatırılan para tam bir saat durmadan faiz almaz.', 'XP in the bank cannot be robbed or gambled. New deposits earn no interest until a full hour has passed.')}</p>
</section>
${krediBolumu(chat, kredi, simdi)}`)
}

const kat = new Intl.NumberFormat(YEREL, { maximumFractionDigits: 2 })
const saatYaz = (ms) => new Intl.DateTimeFormat(YEREL, { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(ms)

/** Kredi ürününün vade seçenekleri ve limitin tamamı çekilirse vadedeki borç. */
function vadeTablosu(u) {
  const [en, boy] = u.vade
  const vadeler = [...new Set([en, Math.round((en + boy) / 2), boy])]
  const miktar = Math.max(u.limit, MIN_KREDI)
  return h`<table class="kredi-tablo"><caption>${t(`Limitin tamamı çekilirse (${xp(miktar)})`, `If the full limit is borrowed (${xp(miktar)})`)}</caption><thead><tr>${t(h`<th>Vade</th><th>Vadede borç</th><th>Faiz</th><th>Kat</th>`, h`<th>Term</th><th>Owed at maturity</th><th>Interest</th><th>Multiple</th>`)}</tr></thead><tbody>
    ${vadeler.map((v) => {
      const borc = vadeBorcu(miktar, v, u.faiz)
      return h`<tr>${t(h`<td>${v} saat</td>`, h`<td>${v} hours</td>`)}<td>${sayi.format(borc)}</td><td>${sayi.format(borc - miktar)}</td><td>${kat.format(borc / miktar)}x</td></tr>`
    })}
  </tbody></table>`
}

function krediFormu(chat, u) {
  const vadeler = Array.from({ length: u.vade[1] - u.vade[0] + 1 }, (_, i) => u.vade[0] + i)
  return h`<form class="islem kredi-form" method="post" action="/oyun/islem">
  <input type="hidden" name="grup" value="${chat}"><input type="hidden" name="sayfa" value="banka"><input type="hidden" name="islem" value="kredi-cek"><input type="hidden" name="urun" value="${u.no}">
  <label class="alan">${t(h`<small>Tutar · en az ${MIN_KREDI} XP</small>`, h`<small>Amount · at least ${MIN_KREDI} XP</small>`)}<input name="tutar" placeholder="1000, 5m, max" autocomplete="off" required></label>
  <label class="alan vade">${t(h`<small>Vade</small>`, h`<small>Term</small>`)}<select name="vade">${vadeler.map((v) => h`<option value="${v}"${v === u.vade[1] ? ' selected' : ''}>${t(h`${v} saat</option>`, h`${v} hours</option>`)}`)}</select></label>
  <button>${t('KREDİ ÇEK', 'TAKE LOAN')}</button>
</form>`
}

function urunKarti(chat, u, borcVar) {
  return h`<div class="kredi-urun">
  <h4>${u.no}. ${u.ad}</h4>
  ${satir('🏷️', 'Limit', xp(u.limit))}
  ${satir('📈', t('Saatlik faiz', 'Hourly interest'), t(`%${oranYaz(u.faiz)} (banka +${oranYaz(u.fark)})`, `${oranYaz(u.faiz)}% (bank +${oranYaz(u.fark)})`))}
  ${satir('⏰', t('Vade', 'Term'), t(`${u.vade[0]}-${u.vade[1]} saat, sen seçersin`, `${u.vade[0]}-${u.vade[1]} hours, your choice`))}
  ${satir('🧾', t('Tahsis ücreti', 'Arrangement fee'), u.ucret ? t(`%${oranYaz(u.ucret)} · limitte ${xp(tahsisUcreti(u, u.limit))}`, `${oranYaz(u.ucret)}% · ${xp(tahsisUcreti(u, u.limit))} at the limit`) : t('yok', 'none'))}
  ${satir('📊', t('Limit katı', 'Limit multiple'), t(`taban × ${u.limitKat}`, `base × ${u.limitKat}`))}
  ${vadeTablosu(u)}
  ${borcVar ? '' : krediFormu(chat, u)}
</div>`
}

function krediBolumu(chat, kredi, simdi) {
  if (!kredi) return h`<section class="kart hesap-kart">${t(h`<h2>Kredi</h2>`, h`<h2>Loan</h2>`)}<p class="not">${t('Kredi servisi şu an kapalı.', 'The loan service is closed right now.')}</p></section>`
  const k = kredi.kredi
  const u = k ? krediUrunu(k.urun) : null
  const b = u ? krediBankasi(u.banka) : null
  const kalanSaat = k ? Math.max(0, Math.ceil((k.vade - simdi) / 3_600_000)) : 0
  return h`<section class="kart hesap-kart">
  ${t(h`<h2>Kredi</h2>`, h`<h2>Loan</h2>`)}
  ${k ? h`
  ${satir('🏦', t('Banka', 'Bank'), b ? `${b.simge} ${b.ad} · ${u.ad}` : t('Eski kredi', 'Old loan'))}
  ${k.anapara ? satir('💰', t('Çekilen', 'Borrowed'), xp(k.anapara)) : ''}
  ${satir('📉', t('Şu anki borç', 'Current debt'), xp(k.borc), 'eksi')}
  ${satir('📈', t('Saatlik faiz', 'Hourly interest'), `%${oranYaz(k.faiz)}`)}
  ${k.baslangic ? satir('🕐', t('Çekildi', 'Taken'), saatYaz(k.baslangic)) : ''}
  ${satir('⏰', t('Vade', 'Term'), k.vade > simdi ? t(`${saatYaz(k.vade)} · ${dakika(k.vade - simdi)} kaldı`, `${saatYaz(k.vade)} · ${dakika(k.vade - simdi)} left`) : t('doldu', 'due'))}
  ${satir('🔮', t('Hiç ödemezsen vadede', 'At maturity if unpaid'), xp(vadeBorcu(k.borc, kalanSaat, k.faiz)), 'eksi')}
  <div class="islemler">${islemFormu(chat, 'banka', 'kredi-ode', t('ÖDE', 'PAY'), { alan: t('Borç öde', 'Pay debt'), yer: t('1000, hepsi', '1000, all') })}</div>
  <p class="not">${t('Vade dolunca borç cüzdandan, sonra bankadan alınır, kalanı cüzdana eksi yazılır. Borç varken yatırılan para önce borcu keser. Yeni kredi için önce bunu kapat.', 'At maturity the debt is taken from your wallet, then your bank; the rest goes negative in your wallet. Deposits pay the debt first while you owe. Pay this off before a new loan.')}</p>`
  : satir('✅', t('Borç', 'Debt'), t('yok', 'none'))}
  ${satir('📊', t('Taban limit', 'Base limit'), xp(kredi.tabanLimit))}
  ${satir('🪙', t('Coin kuru (anlık)', 'Coin rate (live)'), xp(kredi.kur))}
  ${satir('🏛️', t('Merkez hazine', 'Central treasury'), xp(kredi.kasa))}
  ${satir('📈', t('Banka faizi', 'Bank interest'), t(`%${oranYaz(kredi.bankaFaizi)}/saat`, `${oranYaz(kredi.bankaFaizi)}%/hour`))}
  <p class="not">${t(`Bütün bankalar merkez hazineden verir, ödemeler hazineye döner. Taban limit anlık coin kurunun %${KUR_LIMIT_ORANI * 100}'idir, en az ${xp(KREDI_LIMITI)}: enflasyon arttıkça limitler büyür. Tek kredi hazinenin yarısını geçemez. Faiz saat başlarında bileşik işler, tahsis ücreti peşin kesilir.`, `Every bank lends from the central treasury and repayments go back to it. The base limit is ${KUR_LIMIT_ORANI * 100}% of the live coin rate, at least ${xp(KREDI_LIMITI)}: limits grow with inflation. A single loan cannot exceed half the treasury. Interest compounds on the hour, the arrangement fee is taken up front.`)}</p>
</section>
${BANKALAR.map((bk) => h`<section class="kart hesap-kart kredi-banka">
  <h2>${bk.simge} ${bk.ad}</h2>
  <p class="not">${bk.not}</p>
  ${kredi.urunler.filter((x) => x.banka === bk.kod).map((x) => urunKarti(chat, x, Boolean(k)))}
</section>`)}`
}
