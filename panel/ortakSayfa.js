// Tombala ve Bom'un panel tarafı (Faz 139): sayfa, tarayıcıya giden kişisel paket ve form işlemleri. Masa ve para
// lib/ortakTur.js'tedir, WhatsApp'tan oynayanlar aynı masadadır. Sahneyi panel/ortak-istemci.js canlandırır; betik
// yoksa sayfa yenilendikçe son durumu gösterir, formlar çalışır.
import { bomAt, bomBaslat, bomDurumu, bomKatil, EN_AZ_TUT_MS } from '../lib/bom.js'
import { komutKapali } from '../lib/komutKilit.js'
import { ODUL_ADI, saniyeYaz } from '../lib/ortakBot.js'
import { baslatMetni, masayaOtur, saniye } from '../lib/ortakKomut.js'
import { cuzdan, SONUC_MS } from '../lib/ortakTur.js'
import { DONUK_MESAJI, paraDonukMu } from '../lib/paraTavani.js'
import { ARALIK_MS, AZAMI_KART, PAYLAR, tombalaBaslat, tombalaDurumu, tombalaKatil } from '../lib/tombala.js'
import { displayName } from '../lib/target.js'
import { t, YEREL } from '../lib/dil.js'
import { miktarMetni } from './kumar.js'
import { okunusHtml } from './okunus.js'
import { kasa, yanMenu } from './oyunSayfalari.js'
import { h, kabuk } from './sayfalar.js'

const sayi = new Intl.NumberFormat(YEREL)
const isaretli = (n) => `${n > 0 ? '+' : ''}${sayi.format(n)}`

const gizli = (chat, islem) => h`<input type="hidden" name="grup" value="${chat}"><input type="hidden" name="islem" value="${islem}">`
const adetSecimi = (azami) => h`<label class="alan">${t(h`<small>Kart</small>`, h`<small>Cards</small>`)}<select name="adet">${Array.from({ length: azami }, (_, i) => h`<option value="${i + 1}">${i + 1}</option>`)}</select></label>`

/** Masa açma ya da açık masaya katılma formu. */
function katilFormu(kim, d, { dugme, fiyatAdi, azami }) {
  const acik = d.faz === 'lobi'
  const kalan = azami - (acik ? d.biletler.find((b) => b.user_jid === kim.user)?.adet ?? 0 : 0)
  if (kalan < 1) return ''
  return h`<form class="masa-kart" method="post" action="/oyun/${d.oyun}" data-canli>
  ${gizli(kim.chat, 'katil')}
  ${acik ? h`<p class="ortak-fiyat">${fiyatAdi}: <strong>${sayi.format(d.fiyat)} XP</strong></p>` : ''}
  <div class="roket-alanlar">
    ${acik ? '' : h`<label class="alan"><small>${fiyatAdi}</small><input name="miktar" placeholder="${t('1000, 5m, hepsi', '1000, 5m, all')}" autocomplete="off" required></label>`}
    ${azami > 1 ? adetSecimi(kalan) : ''}
  </div>
  ${acik ? '' : h`<div class="cipler" hidden><button type="button" data-cip="yari">½</button><button type="button" data-cip="iki">2x</button><button type="button" data-cip="hepsi">${t('Hepsi', 'All')}</button></div>`}
  <button class="buyuk-dugme">${dugme}</button>
</form>`
}

const baslatFormu = (kim, d) => (d.acan === kim.user && d.biletler.length > 1
  ? h`<form method="post" action="/oyun/${d.oyun}" data-canli>${gizli(kim.chat, 'baslat')}<button class="ikincil">${t('⏩ Beklemeden başlat', '⏩ Start now')}</button></form>` : '')

const sonucSatiri = (ben, iptal) => (iptal
  ? h`<p class="roket-sonuc">${t('Masaya ikinci kişi gelmedi, para iade edildi.', 'Nobody else joined, the bet was refunded.')}</p>`
  : ben ? h`<p class="roket-sonuc ${ben.fark > 0 ? 'iyi' : 'kotu'}"><strong>${isaretli(ben.fark)} XP</strong></p>` : '')

const oyuncular = (kim, d, sag, baslik = t('Oyuncular', 'Players')) => (d.biletler.length
  ? h`<h2 class="bolum">${baslik} (${d.biletler.length})</h2>
<ul class="roket-yolcular">${[...d.biletler].sort((a, b) => b.fark - a.fark || a.sira - b.sira).map((b) => h`<li class="${b.user_jid === kim.user ? 'ben' : ''}">
  <span class="ad"><strong>${displayName(b.user_jid)}</strong><small>${sayi.format(b.miktar)} XP</small></span><span class="deger">${sag(b)}</span></li>`)}</ul>`
  : '')

// --- Tombala ---

function kartCiz(kart, cikan, sonuncu) {
  return h`<div class="tb-kart">${kart.map((satir) => {
    const dolu = satir.filter(Boolean).every((n) => cikan.has(n))
    return h`<div class="tb-satir${dolu ? ' cinko' : ''}">${satir.map((n) => h`<span class="${!n ? 'bos' : cikan.has(n) ? `cikti${n === sonuncu ? ' yeni' : ''}` : ''}">${n || ''}</span>`)}</div>`
  })}</div>`
}

/** Kürenin içindeki toplar: konumlar sabittir, hareket CSS'tedir. */
const KURE = h`<svg class="tb-kure" viewBox="0 0 200 200" aria-hidden="true">
<defs><radialGradient id="tb-cam" cx=".35" cy=".28" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".35" stop-color="#bcd3ff" stop-opacity=".12"/><stop offset="1" stop-color="#8b5cf6" stop-opacity=".3"/></radialGradient>
${['#ff8f8f #d6293e', '#ffe28a #d99a12', '#9dffc4 #17a35c', '#a9ccff #2f63d6', '#f0b3ff #9a35d1'].map((r, i) => h`<radialGradient id="tb-r${i}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${r.split(' ')[0]}"/><stop offset="1" stop-color="${r.split(' ')[1]}"/></radialGradient>`)}</defs>
<path d="M62 176 L138 176 L150 194 L50 194Z" fill="#d9a21b"/><path d="M70 168h60v10H70z" fill="#8a6417"/>
<g class="tb-toplar">${[[64, 132], [88, 142], [114, 140], [138, 128], [76, 112], [102, 118], [128, 106], [58, 98], [92, 92], [116, 84], [144, 92], [80, 68], [106, 58], [132, 66]].map(([x, y], i) => h`<g class="tb-top t${i % 7}"><circle cx="${x}" cy="${y}" r="13" fill="url(#tb-r${i % 5})"/><circle cx="${x}" cy="${y}" r="6.4" fill="#fff"/></g>`)}</g>
<circle cx="100" cy="98" r="78" fill="url(#tb-cam)" stroke="#e8c874" stroke-width="3"/><path d="M52 60 Q68 34 98 30" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="5" stroke-linecap="round"/></svg>`

const topRengi = (n) => `r${Math.min(8, Math.floor(n / 10)) % 5}`

function tombalaSahne(d) {
  const son = d.cikan.at(-1)
  return h`<div class="tb-sahne" data-faz="${d.faz}">
  ${KURE}
  <div class="tb-cekilen">${son
    ? h`<span class="tb-buyuk ${topRengi(son)}"><b>${son}</b></span><div class="tb-eskiler">${d.cikan.slice(-6, -1).reverse().map((n) => h`<span class="${topRengi(n)}"><b>${n}</b></span>`)}</div><small>${t(`${d.cikan.length}. numara`, `Number ${d.cikan.length}`)}</small>`
    : h`<strong class="ortak-sayac">${d.faz === 'lobi' ? String(saniye(d.baslangic - d.simdi)) : '🎱'}</strong><small>${d.faz === 'lobi' ? t('saniye sonra başlıyor', 'seconds to start') : d.faz === 'oyun' ? t('ilk numara geliyor', 'first number coming') : t('masa boş', 'the table is empty')}</small>`}</div>
</div>
<ul class="tb-oduller">${PAYLAR.map((oran, i) => {
    const o = d.oduller[i]
    return h`<li class="${o ? 'alindi' : ''}"><small>${ODUL_ADI[i]}</small><strong>${o ? [...new Set(o.kazananlar.map((k) => displayName(k.user)))].join(', ') : d.havuz ? `${sayi.format(Math.floor(d.havuz * oran))} XP` : t(`%${Math.round(oran * 100)}`, `${Math.round(oran * 100)}%`)}</strong></li>`
  })}</ul>`
}

function tombalaParcalari(kim, d) {
  const ben = d.biletler.find((b) => b.user_jid === kim.user)
  const cikan = new Set(d.cikan)
  const son = d.cikan.at(-1)
  const form = katilFormu(kim, d, { dugme: d.faz === 'lobi' ? ben ? t('🎫 KART EKLE', '🎫 ADD CARDS') : t('🎫 MASAYA OTUR', '🎫 JOIN THE TABLE') : t('🎱 MASA AÇ', '🎱 OPEN A TABLE'), fiyatAdi: t('Kart fiyatı', 'Card price'), azami: AZAMI_KART })
  const kartlar = ben ? h`<h2 class="bolum">${t('Kartların', 'Your cards')}</h2><div class="tb-kartlar">${ben.veri.map((k) => kartCiz(k, cikan, son))}</div>` : ''
  const levha = d.cikan.length ? h`<div class="tb-levha" aria-label="${t('Çıkan numaralar', 'Numbers drawn')}">${Array.from({ length: 90 }, (_, i) => h`<span class="${cikan.has(i + 1) ? 'cikti' : ''}">${i + 1}</span>`)}</div>` : ''
  return {
    sahne: tombalaSahne(d),
    kumanda: h`${d.faz === 'bitti' || d.faz === 'iptal' ? sonucSatiri(ben, d.faz === 'iptal') : ''}${kartlar}${d.faz === 'oyun' ? ben ? '' : h`<p class="not orta">${t('Oyun sürüyor. Bitince yeni masaya oturabilirsin.', 'A game is running. Join the next table when it ends.')}</p>` : form}${d.faz === 'lobi' ? baslatFormu(kim, d) : ''}`,
    yan: h`${levha}${oyuncular(kim, d, (b) => (d.faz === 'bitti' ? h`<span class="${b.fark > 0 ? 'artida' : ''}">${isaretli(b.fark)} XP</span>` : d.faz === 'oyun' ? h`${b.kalan}<small>${t('numara kaldı', 'to go')}</small>` : t(`${b.adet} kart`, `${b.adet} card(s)`)))}`,
  }
}

// --- Bom ---

const RENKLER = ['#ff7bb0', '#8b5cf6', '#38bdf8', '#34d399', '#f5c542', '#fb923c', '#f87171', '#a3e635', '#22d3ee', '#e879f9']
const f1 = (x) => x.toFixed(1)
/** Oyuncuların çember üstündeki yeri; izleyen hep altta, ortadadır. */
function yerler(d, ben) {
  const n = d.biletler.length
  const ilk = Math.max(0, d.biletler.findIndex((b) => b.user_jid === ben))
  return d.biletler.map((_, i) => {
    const a = Math.PI / 2 + ((i - ilk) / n) * Math.PI * 2
    return [180 + Math.cos(a) * 124, 168 + Math.sin(a) * 116]
  })
}

const BOMBA = h`<g class="bm-salla"><circle r="21" fill="url(#bm-govde)"/><path d="M-5 -26h10v8H-5z" fill="#4b5563"/><path d="M0 -26 Q2 -40 14 -40" fill="none" stroke="#c8a46a" stroke-width="3" stroke-linecap="round"/><g transform="translate(15 -40)"><g class="bm-kivilcim"><path d="M0 -9 L2.4 -2.4 L9 0 L2.4 2.4 L0 9 L-2.4 2.4 L-9 0 L-2.4 -2.4Z" fill="#ffd84d"/><circle r="3" fill="#fff"/></g></g><ellipse cx="-7" cy="-8" rx="6" ry="3.6" fill="#fff" opacity=".35" transform="rotate(-35 -7 -8)"/></g>`

function bomSahne(kim, d) {
  const yer = yerler(d, kim.user)
  const oynandi = d.faz === 'oyun' || d.faz === 'bitti'
  const tutanYeri = oynandi ? yer[d.biletler.findIndex((b) => b.user_jid === d.tutan)] : [180, 168]
  const benTutan = d.faz === 'oyun' && d.tutan === kim.user
  const kutu = (b, i) => {
    const [x, y] = yer[i]
    const ad = displayName(b.user_jid)
    const patladi = d.faz === 'bitti' && b.user_jid === d.tutan
    const atilir = benTutan && b.user_jid !== kim.user && (d.biletler.length === 2 || b.user_jid !== d.onceki)
    return h`<g transform="translate(${f1(x)} ${f1(y)})" class="bm-kisi${b.user_jid === d.tutan && oynandi ? ' tutan' : ''}${patladi ? ' patladi' : ''}${atilir ? ' hedef' : ''}"${atilir ? h` data-hedef="${b.sira}"` : ''}>
<circle r="30" fill="${RENKLER[(b.sira - 1) % RENKLER.length]}"/><circle class="bm-halka" r="34" fill="none"/>
<text y="2" font-size="24" font-weight="800" fill="#120a22" text-anchor="middle" dominant-baseline="middle">${patladi ? '💀' : [...ad.replace(/^\+/, '')][0]?.toLocaleUpperCase(YEREL) ?? '?'}</text>
<text y="47" font-size="12.5" font-weight="700" fill="#fff" text-anchor="middle">${[...ad].length > 13 ? `${[...ad].slice(0, 12).join('')}…` : ad}</text>
${oynandi ? h`<text class="bm-sure" data-kim="${b.sira}" y="62" font-size="12" fill="#ffe08a" text-anchor="middle">${saniyeYaz(d.sureler[b.user_jid])}</text>` : ''}</g>`
  }
  return h`<svg class="bm-sahne" viewBox="0 0 360 366" data-faz="${d.faz}" role="img" aria-label="${oynandi ? t(`Bomba ${displayName(d.tutan)} elinde`, `${displayName(d.tutan)} has the bomb`) : t('Bom masası', 'Bomb table')}">
<defs><radialGradient id="bm-govde" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#6b7280"/><stop offset=".45" stop-color="#1f2430"/><stop offset="1" stop-color="#05060a"/></radialGradient>
<radialGradient id="bm-masa" r=".6"><stop offset="0" stop-color="#4a2a78"/><stop offset="1" stop-color="#1a1030"/></radialGradient>
<radialGradient id="bm-ates" r=".5"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#ffd84d"/><stop offset=".65" stop-color="#ff5a2a"/><stop offset="1" stop-color="#ff2a2a" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="180" cy="172" rx="96" ry="86" fill="url(#bm-masa)" stroke="#f5c542" stroke-opacity=".45" stroke-width="2"/>
<text class="bm-orta ortak-sayac" x="180" y="166" font-size="${d.faz === 'lobi' ? 44 : 20}" font-weight="900" fill="#fff" text-anchor="middle">${d.faz === 'lobi' ? String(saniye(d.baslangic - d.simdi)) : d.faz === 'bitti' ? t('BOM!', 'BOOM!') : ''}</text>
<text x="180" y="192" font-size="13" fill="#ffe08a" text-anchor="middle">${d.havuz ? t(`Havuz ${sayi.format(d.havuz)} XP`, `Pot ${sayi.format(d.havuz)} XP`) : t('Masayı aç, bomba gelsin', 'Open a table to light the fuse')}</text>
${d.biletler.map(kutu)}
${d.faz === 'bitti' ? h`<g transform="translate(${f1(tutanYeri[0])} ${f1(tutanYeri[1])})"><circle class="bm-patlama" r="80" fill="url(#bm-ates)"/></g>`
    : d.faz === 'lobi' && d.biletler.length ? '' : h`<g class="bm-bomba" data-x="${f1(tutanYeri[0] + (oynandi ? 24 : 0))}" data-y="${f1(tutanYeri[1] - (oynandi ? 20 : 52))}" transform="translate(${f1(tutanYeri[0] + (oynandi ? 24 : 0))} ${f1(tutanYeri[1] - (oynandi ? 20 : 52))})">${BOMBA}</g>`}
</svg>`
}

function bomKumanda(kim, d) {
  const ben = d.biletler.find((b) => b.user_jid === kim.user)
  if (d.faz === 'oyun') {
    if (!ben) return h`<p class="not orta">${t('Oyun sürüyor. Bitince yeni masaya oturabilirsin.', 'A game is running. Join the next table when it ends.')}</p>`
    if (d.tutan !== kim.user) return h`<p class="not orta">${t(`Bomba ${displayName(d.tutan)} elinde. Sana gelince at.`, `${displayName(d.tutan)} has the bomb. Throw it when it comes to you.`)}</p>`
    const uygun = d.biletler.filter((b) => b.user_jid !== kim.user && (d.biletler.length === 2 || b.user_jid !== d.onceki))
    return h`<form class="bm-at" method="post" action="/oyun/bom" data-canli>${gizli(kim.chat, 'at')}
  <p class="bm-uyari">${t('💣 BOMBA SENDE! Kime atıyorsun?', '💣 YOU HAVE THE BOMB! Who gets it?')}</p>
  <div class="secenekler">${uygun.map((b) => h`<button name="hedef" value="${b.sira}" class="sicak">${displayName(b.user_jid)}</button>`)}</div></form>`
  }
  if (d.faz === 'lobi' && ben) return h`<p class="not orta">${t('Masadasın. İkinci kişi gelince oyun başlar, gelmezse para iade edilir.', 'You are at the table. The game starts once a second player joins, otherwise you get your money back.')}</p>${baslatFormu(kim, d)}`
  return h`${d.faz === 'bitti' || d.faz === 'iptal' ? sonucSatiri(ben, d.faz === 'iptal') : ''}${katilFormu(kim, d, { dugme: d.faz === 'lobi' ? t('💣 MASAYA OTUR', '💣 JOIN THE TABLE') : t('💣 MASA AÇ', '💣 OPEN A TABLE'), fiyatAdi: t('Giriş', 'Entry'), azami: 1 })}`
}

function bomParcalari(kim, d) {
  return {
    sahne: bomSahne(kim, d), kumanda: bomKumanda(kim, d),
    yan: d.faz === 'bitti' ? oyuncular(kim, d, (b) => h`<span class="${b.fark > 0 ? 'artida' : ''}">${b.user_jid === d.tutan ? '💀 ' : ''}${isaretli(b.fark)} XP</span><small>${t(`${saniyeYaz(d.sureler[b.user_jid])} tuttu`, `held ${saniyeYaz(d.sureler[b.user_jid])}`)}</small>`, t('Sonuç', 'Result')) : '',
  }
}

// --- Ortak ---

const OYUNLAR = {
  tombala: {
    ikon: '🎱', ad: t('Tombala', 'Bingo'), oku: tombalaDurumu, katil: tombalaKatil, baslat: tombalaBaslat, parcalar: tombalaParcalari,
    nasil: t(`Bir satırı ilk dolduran 1. çinkoyu, iki satırı ilk dolduran 2. çinkoyu, kartı ilk bitiren tombalayı alır. Kartların kendiliğinden işaretlenir, numara ${String(ARALIK_MS / 1000).replace('.', ',')} saniyede bir çıkar. WhatsApp'ta .tombala yazanlar da bu masadadır. Para oyuncular arasında döner.`, `The first to complete a row takes the 1st line, two rows the 2nd line, the full card bingo. Cards are marked automatically, a number comes every ${ARALIK_MS / 1000} seconds. People typing .bingo on WhatsApp play at this table too. The money moves between players.`),
  },
  bom: {
    ikon: '💣', ad: t('Bom', 'Bomb'), oku: bomDurumu, katil: bomKatil, baslat: bomBaslat, parcalar: bomParcalari,
    nasil: t('Bombayı tuttuğun her saniye havuzdan payını büyütür. Kimin elinde patlarsa o her şeyini kaybeder, havuz ötekilere tuttukları süreye göre bölünür; hiç tutmayan pay alamaz, sağ kalanlardan kimse tutmadıysa eşit bölünür. Sana atana geri atamazsın. WhatsApp\'ta .bom yazanlar da bu masadadır.', 'Every second you hold the bomb grows your share of the pot. Whoever holds it when it explodes loses everything; the pot is split between the others by the time they held it, and never holding it pays nothing, unless no survivor held it: then it is split equally. You can\'t throw it straight back. People typing .bomb on WhatsApp play at this table too.'),
  },
}
export const ortakOyunVar = (oyun) => Object.hasOwn(OYUNLAR, oyun)

// Eski masanın sonucu sonsuza dek ekranda kalmasın.
function oku(oyun, chat, now) {
  const d = { ...OYUNLAR[oyun].oku(chat, now), oyun, simdi: now }
  return (d.faz === 'bitti' || d.faz === 'iptal') && now - d.bitis > SONUC_MS
    ? { ...d, faz: 'bos', acan: '', fiyat: 0, havuz: 0, biletler: [], cikan: [], oduller: [], sureler: {}, tutan: '' } : d
}

/** Lobideki kısa özet: açık masa yoksa null. */
export function ortakOzet(oyun, chat, now = Date.now()) {
  const d = oku(oyun, chat, now)
  return d.faz === 'lobi' || d.faz === 'oyun' ? { faz: d.faz, kisi: d.biletler.length } : null
}

/** @returns {string} hata metni, başarıda boş */
export function ortakIslem(oyun, kim, { islem, miktar = '', adet = '', hedef = '' }) {
  const td = OYUNLAR[oyun]
  const k = { chatJid: kim.chat, userJid: kim.user }
  if (islem === 'baslat') {
    const s = td.baslat(k)
    return s === 'oldu' ? '' : baslatMetni(s)
  }
  if (islem === 'at' && oyun === 'bom') {
    const s = bomAt({ ...k, hedef: Number(hedef) || null })
    if (!s) return t('Atılamadı, yeniden dene.', 'Could not throw it, try again.')
    if (s.erken) return t('Daha yeni aldın, bir saniye tut.', 'You just got it, hold it for a second.')
    if (s.geri) return t('Sana atana geri atamazsın.', 'You can\'t throw it straight back.')
    return s.kime || s.yok || s.degil ? '' : t('O kişi masada değil.', 'That person is not at the table.')
  }
  if (islem !== 'katil') return t('Bilinmeyen işlem.', 'Unknown action.')
  if (komutKapali(kim.chat, `panel:${oyun}`)) return t('🔧 Bu oyun şu an bakımda.', '🔧 This game is under maintenance right now.')
  if (paraDonukMu(kim.chat)) return DONUK_MESAJI()
  const kart = oyun === 'tombala' ? Number(adet || 1) : 1
  if (!Number.isInteger(kart) || kart < 1 || kart > AZAMI_KART) return t('Kart sayısı geçersiz.', 'Invalid number of cards.')
  return masayaOtur({ ...k, katil: td.katil, fiyatArg: miktarMetni(miktar), adet: kart, kaynak: 'panel' }).hata?.replaceAll('`', '') ?? ''
}

/** Betiğin geri sayımı ve saniye saymasına gereken, herkese açık sayılar. */
const sahneVerisi = (d, kim) => ({
  simdi: d.simdi, oyun: d.oyun, faz: d.faz, tur: d.id, baslangic: d.baslangic,
  ...(d.oyun === 'tombala' ? { sayac: d.cikan.length, son: d.cikan.at(-1) ?? 0, oduller: d.oduller.filter(Boolean).length }
    : { sayac: d.sayac, alis: d.alis, enAz: EN_AZ_TUT_MS, tutan: d.biletler.find((b) => b.user_jid === d.tutan)?.sira ?? 0, sureler: d.faz === 'oyun' ? tutanaKadar(d) : [] }),
  ben: d.biletler.find((b) => b.user_jid === kim.user)?.sira ?? 0,
  kazandim: (d.biletler.find((b) => b.user_jid === kim.user)?.fark ?? 0) > 0,
})
/** Tutanın süresi bombayı aldığı andaki değerdir, betik üstüne sayar. */
const tutanaKadar = (d) => d.biletler.map((b) => [b.sira, d.sureler[b.user_jid] - (b.user_jid === d.tutan ? d.simdi - d.alis : 0)])

/** Tarayıcıya giden paket. Bom'da canlı saniyeler pakete girmez, yoksa akış her bakışta yeniden yazardı. */
export function ortakPaketi(oyun, kim, now = Date.now()) {
  const d = oku(oyun, kim.chat, now)
  const { sahne, kumanda, yan } = OYUNLAR[oyun].parcalar(kim, d)
  const yaz = (x) => okunusHtml(x ? x.metin : '')
  return { ...sahneVerisi(d, kim), bakiye: yaz(kasa({ xp: cuzdan(kim.chat, kim.user), dar: true })), sahne: sahne.metin, kumanda: yaz(kumanda), yan: yaz(yan) }
}
/** Paketin değiştiğini anlatan iz: geri sayım ve işleyen saniyeler dışındaki her şey. */
export const ortakIzi = ({ simdi, sahne, ...p }) => JSON.stringify(p)

export function ortakSayfasi(oyun, { kim, cokGrup, hata = '' }) {
  const td = OYUNLAR[oyun]
  const d = oku(oyun, kim.chat, Date.now())
  const { sahne, kumanda, yan } = td.parcalar(kim, d)
  return kabuk(td.ad, h`
${kasa({ xp: cuzdan(kim.chat, kim.user), dar: true })}
<section id="ortak" class="roket-alan ortak-${oyun}" data-grup="${kim.chat}" data-oyun="${oyun}" data-paket="${JSON.stringify(sahneVerisi(d, kim))}">
  <div id="ortak-sahne">${sahne}</div>
  <p id="ortak-hata" class="bildirim olmadi" role="alert"${hata ? '' : h` hidden`}>${hata}</p>
  <div class="roket-taban"><div id="ortak-kumanda">${kumanda}</div><div id="ortak-yan">${yan}</div></div>
  <p class="not">${td.nasil}</p>
</section>`, { ust: `${td.ikon} ${td.ad}`, kumarhane: true, yan: yanMenu({ chat: kim.chat, cokGrup, secili: oyun }) })
}
