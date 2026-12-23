// Sisli Liman sayfası (Faz 107, Faz 134). Bütün masa `#liman` bölümündedir: tarayıcı betiği (liman.js) onu
// durum değişince yerinde yeniler. Masanın üstünde 2.5D sahne vardır: oyuncular iskelenin etrafında duran
// karakterlerdir, sunucuda SVG olarak çizilir (CSP satır içi stile kapalı, konumlar SVG özniteliğidir).
// Karakterin görünüşü yalnızca kimliğinden türer, rolü asla göstermez. Betik yoksa her form normal gönderilir.
import { h, kabuk } from './sayfalar.js'
import { yanMenu } from './oyunSayfalari.js'
import { fnv1a } from '../lib/hash.js'
import { MAX_OYUNCU, MIN_OYUNCU, ROLLER, rolAdi, rolListesi } from '../lib/liman.js'
import { MESAJ_AZAMI } from './liman.js'
import { t, YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)
const saatBicim = new Intl.DateTimeFormat(YEREL, { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' })
const n1 = (v) => (Math.round(v * 10) / 10).toString()
const n3 = (v) => (Math.round(v * 1000) / 1000).toString()

const FAZ = {
  lobi: t('Lobi', 'Lobby'), gece: t('Gece', 'Night'), gunduz: t('Gündüz', 'Day'), savunma: t('Savunma', 'Defense'),
  yargi: t('Yargı', 'Verdict'), bitti: t('Bitti', 'Over'),
}
const EYLEM = {
  oldur: t('🗡️ Hedef al', '🗡️ Target'), bak: t('🔦 Fener çevir', '🔦 Shine light'), koru: t('⚕️ Koru', '⚕️ Guard'),
  nobet: t('🛡️ Nöbet tut', '🛡️ Stand guard'), izle: t('📋 İzle', '📋 Tail'), oyala: t('🍺 Oyala', '🍺 Distract'),
  zipkin: t('🔱 Zıpkınla', '🔱 Harpoon'), sustur: t('🤐 Şantaj', '🤐 Blackmail'), damga: t('🖋️ Damgala', '🖋️ Frame'),
  yagma: t('🏴‍☠️ Yağmala', '🏴‍☠️ Plunder'), yelek: t('🦺 Yelek giy', '🦺 Wear vest'),
}
const EYLEM_IKON = { oldur: '🗡️', bak: '🔦', koru: '⚕️', nobet: '🛡️', izle: '📋', oyala: '🍺', zipkin: '🔱', sustur: '🤐', damga: '🖋️', yagma: '🏴‍☠️', yelek: '🦺' }
const TAKIM_ADI = {
  liman: t('⚓ Liman', '⚓ Harbor'), kacakci: t('🗡️ Kaçakçılar', '🗡️ Smugglers'), meczup: t('Tarafsız', 'Neutral'),
  korsan: t('Tarafsız', 'Neutral'), yolcu: t('Tarafsız', 'Neutral'),
}

const form = (chat, islem, icerik, sinif = '') => h`<form method="post" action="/oyun/liman" class="liman-form ${sinif}" data-liman>
<input type="hidden" name="grup" value="${chat}"><input type="hidden" name="islem" value="${islem}">${icerik}</form>`

const dugme = (chat, islem, etiket, { hedef = '', sinif = '', kapali = false } = {}) =>
  form(chat, islem, h`${hedef ? h`<input type="hidden" name="hedef" value="${hedef}">` : ''}<button class="${sinif}"${kapali ? h` disabled` : ''}>${etiket}</button>`, 'satir-ici')

// ---------------------------------------------------------------------------------------------
// Karakterler. Görünüş kimliğin özetinden seçilir: aynı kişi her masada aynı görünür.

const TENLER = ['#f6d5b8', '#eabf98', '#d6a074', '#b67c52', '#8d5a3b', '#f3c7a4', '#c98f6a']
const PALTOLAR = ['#2f5d8a', '#8a2f3d', '#3d7a4a', '#8a6630', '#5a3d7a', '#2f7a76', '#a8562b', '#4a5266', '#b8862f', '#6b2f5a', '#1f6f9a', '#6e7a2f']
const SACLAR = ['#2a1c14', '#5a3a22', '#8b5a2b', '#c9a25a', '#1c1c24', '#a0412a', '#d9d4c8']
const SAPKA_RENK = ['#3b4a6b', '#7a2b2b', '#2b5a3a', '#4a3a2a', '#2a2a32', '#7a5a2b', '#5b2b6b']
const ATKILAR = ['#e0b12f', '#d0443b', '#3b8fd0', '#e8e2d2', '#4caf6e', '#c25bb0']
const SAPKALAR = ['sac', 'kasket', 'bere', 'denizci', 'bandana', 'hasir', 'kapusonlu', 'sac2']

export function gorunus(jid) {
  const s = fnv1a(`liman|${jid}`)
  const sec = (dizi, kay) => dizi[(s >>> kay) % dizi.length]
  return {
    ten: sec(TENLER, 0), palto: sec(PALTOLAR, 3), sac: sec(SACLAR, 7), sapka: sec(SAPKALAR, 11),
    sapkaRenk: sec(SAPKA_RENK, 14), atki: (s >>> 17) % 3 === 0 ? null : sec(ATKILAR, 19), pantolon: (s >>> 22) % 2 ? '#2b2b38' : '#3a2f26',
  }
}

/** Başın üstü: şapka ya da saç. Kaptan kimliğini açınca kaptan şapkası takar. */
function bas(g, kaptan) {
  if (kaptan) {
    return h`<path d="M-19 -84 C-17 -101 17 -101 19 -84 Z" fill="#1d2440"/><rect x="-20" y="-88" width="40" height="5" rx="2" fill="#e0b12f"/>
<ellipse cx="2" cy="-83" rx="22" ry="3.6" fill="#111"/><circle cx="0" cy="-93" r="3.2" fill="#e0b12f"/>`
  }
  switch (g.sapka) {
    case 'kasket': return h`<path d="M-19 -80 C-19 -99 19 -99 19 -80 Z" fill="${g.sapkaRenk}"/><path d="M-4 -82 Q14 -86 25 -79 Q12 -76 -4 -79 Z" fill="${g.sapkaRenk}"/><path d="M-4 -82 Q14 -86 25 -79 Q12 -76 -4 -79 Z" fill="#000" opacity=".25"/>`
    case 'bere': return h`<path d="M-19 -79 C-19 -102 19 -102 19 -79 Z" fill="${g.sapkaRenk}"/><rect x="-20.5" y="-84" width="41" height="7" rx="3.5" fill="#000" opacity=".22"/><circle cx="0" cy="-101" r="5" fill="${g.atki ?? '#eeeeee'}"/>`
    case 'denizci': return h`<path d="M-15 -86 L15 -86 L13 -98 L-13 -98 Z" fill="#f4f2ea"/><rect x="-16.5" y="-89" width="33" height="4" fill="#1f3a6a"/><ellipse cx="0" cy="-85" rx="20" ry="3.4" fill="#1b1b22"/>`
    case 'bandana': return h`<path d="M-19 -79 C-19 -98 19 -98 19 -79 Z" fill="${g.sapkaRenk}"/><circle cx="-8" cy="-89" r="1.6" fill="#fff" opacity=".7"/><circle cx="6" cy="-92" r="1.6" fill="#fff" opacity=".7"/><path d="M17 -84 L27 -88 L25 -79 Z" fill="${g.sapkaRenk}"/>`
    case 'hasir': return h`<ellipse cx="0" cy="-87" rx="28" ry="6.5" fill="#cfa350"/><path d="M-13 -88 C-12 -103 12 -103 13 -88 Z" fill="#e2bf6c"/><rect x="-13" y="-92" width="26" height="3.5" fill="${g.sapkaRenk}"/>`
    case 'kapusonlu': return h`<path d="M-19 -75 C-21 -99 21 -99 19 -75 C14 -88 -14 -88 -19 -75 Z" fill="${g.palto}"/><path d="M-19 -75 C-21 -99 21 -99 19 -75 C14 -88 -14 -88 -19 -75 Z" fill="#000" opacity=".15"/>`
    case 'sac2': return h`<path d="M-20 -74 C-23 -100 23 -100 20 -74 L17 -80 C10 -90 -10 -90 -17 -80 Z" fill="${g.sac}"/><path d="M-20 -76 L-21 -60 L-16 -62 Z M20 -76 L21 -60 L16 -62 Z" fill="${g.sac}"/>`
    default: return h`<path d="M-19 -78 C-20 -98 20 -98 19 -78 C13 -87 0 -90 -6 -84 C-10 -88 -15 -86 -19 -78 Z" fill="${g.sac}"/>`
  }
}

/**
 * Tek karakter: ayakları (0,0)'da, yüksekliği ~105 birim. 2.5D hissi gölge, sağ yarıda koyu örtü,
 * solda parıltı ve merkeze bakan gözlerle verilir; gradyan tanımı gerekmez.
 */
function karakterCiz(g, bakis, { olu = false, kaptan = false } = {}) {
  const kapusonArka = g.sapka === 'kapusonlu' && !kaptan
    ? h`<path d="M-23 -70 C-25 -104 25 -104 23 -70 C20 -60 -20 -60 -23 -70 Z" fill="${g.palto}"/><path d="M2 -103 C18 -100 25 -88 23 -70 C21 -64 12 -62 4 -62 Z" fill="#000" opacity=".18"/>` : ''
  const gozler = olu
    ? h`<path d="M-9 -79 l5 5 M-4 -79 l-5 5 M4 -79 l5 5 M9 -79 l-5 5" stroke="#1b1b22" stroke-width="1.8" stroke-linecap="round"/>`
    : h`<g class="gozler" transform="translate(${n1(bakis)} 0)"><ellipse class="goz" cx="-6.5" cy="-76" rx="2.4" ry="3.1" fill="#1b1b22"/><ellipse class="goz" cx="6.5" cy="-76" rx="2.4" ry="3.1" fill="#1b1b22"/>
<circle cx="-5.6" cy="-77.3" r=".9" fill="#fff"/><circle cx="7.4" cy="-77.3" r=".9" fill="#fff"/></g>`
  return h`<g class="beden">
<ellipse cx="-6" cy="-2.5" rx="6.2" ry="3.2" fill="#231c18"/><ellipse cx="6" cy="-2.5" rx="6.2" ry="3.2" fill="#231c18"/>
<rect x="-10" y="-27" width="8.5" height="25" rx="4" fill="${g.pantolon}"/><rect x="1.5" y="-27" width="8.5" height="25" rx="4" fill="${g.pantolon}"/>
<rect x="1.5" y="-27" width="8.5" height="25" rx="4" fill="#000" opacity=".18"/>
<path d="M-14 -53 Q-24 -46 -22 -30" stroke="${g.palto}" stroke-width="7.5" stroke-linecap="round" fill="none"/><circle cx="-22" cy="-29" r="3.8" fill="${g.ten}"/>
${kapusonArka}
<path d="M-16 -24 C-18 -40 -16 -54 -9 -58 L9 -58 C16 -54 18 -40 16 -24 Z" fill="${g.palto}"/>
<path d="M3 -58 L9 -58 C16 -54 18 -40 16 -24 L5 -24 Z" fill="#000" opacity=".2"/>
<path d="M-12.5 -53 C-15 -44 -15 -34 -13.5 -27" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".16" fill="none"/>
<circle cx="0" cy="-45" r="1.3" fill="#000" opacity=".35"/><circle cx="0" cy="-36" r="1.3" fill="#000" opacity=".35"/>
<path d="M14 -53 Q24 -46 22 -30" stroke="${g.palto}" stroke-width="7.5" stroke-linecap="round" fill="none"/><path d="M14 -53 Q24 -46 22 -30" stroke="#000" stroke-width="7.5" stroke-linecap="round" fill="none" opacity=".2"/><circle cx="22" cy="-29" r="3.8" fill="${g.ten}"/><circle cx="22" cy="-29" r="3.8" fill="#000" opacity=".12"/>
${g.atki ? h`<path d="M-10 -59 Q0 -53 10 -59 L10 -53 Q0 -47 -10 -53 Z" fill="${g.atki}"/><path d="M4 -52 L9 -52 L8 -42 L4 -43 Z" fill="${g.atki}"/>` : ''}
<circle cx="0" cy="-76" r="19" fill="${g.ten}"/>
<path d="M2 -95 A19 19 0 0 1 2 -57 A14 19 0 0 0 2 -95 Z" fill="#000" opacity=".12"/>
<ellipse cx="-8" cy="-85" rx="5" ry="3" fill="#fff" opacity=".22"/>
<ellipse cx="-11.5" cy="-69.5" rx="3.3" ry="2" fill="#ff7a7a" opacity=".35"/><ellipse cx="11.5" cy="-69.5" rx="3.3" ry="2" fill="#ff7a7a" opacity=".3"/>
${gozler}
<path d="${olu ? 'M-3.5 -66 q3.5 -2 7 0' : 'M-3 -67 q3 2.6 6 0'}" stroke="#5a2a2a" stroke-width="1.5" stroke-linecap="round" fill="none"/>
${bas(g, kaptan)}
${olu ? h`<ellipse class="hale" cx="0" cy="-106" rx="12" ry="3.2" fill="none" stroke="#fff7c2" stroke-width="2"/>` : ''}
</g>`
}

const kisalt = (metin, uzun) => ([...metin].length > uzun ? `${[...metin].slice(0, uzun - 1).join('')}…` : metin)

/** Konuşma balonu: başın üstünde, metin uzunluğuna göre genişler (karakter başına yaklaşık genişlik). */
// Dıştaki grup konumu öznitelikle taşır, içteki canlanır: CSS transform özniteliği ezerdi.
function balonCiz(balon, d) {
  const metin = kisalt(balon.metin, d.balonUzun)
  const gen = Math.min(d.balonUzun * d.balonHarf + 20, Math.max(36, [...metin].length * d.balonHarf + 20))
  return h`<g transform="translate(0 -128)"><g class="balon b-${balon.kanal}"><rect x="${n1(-gen / 2)}" y="-17" width="${n1(gen)}" height="24" rx="12"/>
<path d="M-6 6 L0 14 L6 6 Z"/><text x="0" y="0" text-anchor="middle">${metin}</text></g></g>`
}

/** Sahne düzeni: geniş ekran ve telefon için ayrı ölçüler (CSS hangisinin görüneceğini seçer). */
const DUZEN = {
  genis: { en: 800, boy: 470, cx: 400, cy: 300, zrx: 362, zry: 128, rx: 288, ry: 98, olcek: 1, adUzun: 12, harf: 6.6, balonUzun: 30, balonHarf: 6.1 },
  dar: { en: 420, boy: 620, cx: 210, cy: 360, zrx: 204, zry: 192, rx: 156, ry: 158, olcek: 1.08, adUzun: 9, harf: 7.8, balonUzun: 22, balonHarf: 7.2 },
}

/** Oyuncuların iskeledeki yeri. Bakan kişi en önde (altta) durur, sıra masaya oturuş sırasıdır. */
// Kürsü ve masa feneri iskelenin ortasının gerisindedir: izleyen en önde durur, başı ortaya kadar uzanır ve onları örtüyordu.
const kursuY = (d) => d.cy - d.ry * 0.45

function yerlesim(masa, d) {
  const n = masa.oyuncular.length
  const benSira = Math.max(0, masa.oyuncular.findIndex((o) => o.ben))
  // Kalabalık masada telefonda karakterler birbirini örtüyordu: kişi sayısı arttıkça küçülürler.
  const sik = d.en < 500 ? (n >= 11 ? 0.8 : n >= 8 ? 0.9 : 1) : n >= 13 ? 0.9 : 1
  return masa.oyuncular.map((o, i) => {
    if (masa.sanik === o.jid && (masa.durum === 'savunma' || masa.durum === 'yargi')) {
      return { o, x: d.cx, y: kursuY(d), s: 1.12 * d.olcek, sanik: true }
    }
    const aci = Math.PI / 2 + ((i - benSira) * 2 * Math.PI) / Math.max(n, 1)
    const x = d.cx + d.rx * Math.cos(aci)
    const y = d.cy + d.ry * Math.sin(aci)
    const derinlik = (y - (d.cy - d.ry)) / (2 * d.ry)
    return { o, x, y, s: (0.7 + 0.3 * derinlik) * d.olcek * sik, sanik: false }
  })
}

function kisiCiz(masa, yer, d) {
  const { o, x, y, s, sanik } = yer
  const g = gorunus(o.jid)
  const bakis = Math.max(-3, Math.min(3, ((d.cx - x) / d.rx) * 3))
  let islem = ''
  let etiket = ''
  if (o.secilebilir) {
    islem = 'eylem'
    etiket = t(`${o.ad}: seç`, `${o.ad}: pick`)
  } else if (masa.durum === 'gunduz' && masa.benOy && o.canli && !o.ben) {
    islem = 'oy'
    etiket = t(`${o.ad}: oy ver`, `${o.ad}: vote`)
  }
  const sinif = ['kisi', o.ben && 'ben', !o.canli && 'olu', o.secilebilir && 'secilebilir', o.secili && 'secili', o.oyum && 'oyum',
    sanik && 'sanik', o.arkadas && 'arkadas', o.sustu && 'sustu', islem && 'tiklanir', `d${fnv1a(o.jid) % 5}`].filter(Boolean).join(' ')
  const ad = kisalt(o.ad, d.adUzun)
  const adGen = Math.max(34, [...ad].length * d.harf + 16)
  const rol = o.rol ? ROLLER[o.rol] : null
  const rozetler = []
  if (o.oy && masa.durum === 'gunduz') rozetler.push(h`<g class="rozet r-oy"><circle r="10"/><text y="4" text-anchor="middle">${o.oy}</text></g>`)
  if (o.sustu) rozetler.push(h`<g class="rozet r-emoji"><text y="5" text-anchor="middle">🤐</text></g>`)
  if (o.arkadas) rozetler.push(h`<g class="rozet r-emoji"><text y="5" text-anchor="middle">🗡️</text></g>`)
  if (o.secili && masa.eylemTuru) rozetler.push(h`<g class="rozet r-emoji r-secim"><text y="5" text-anchor="middle">${EYLEM_IKON[masa.eylemTuru]}</text></g>`)
  if (o.oyum) rozetler.push(h`<g class="rozet r-emoji r-secim"><text y="5" text-anchor="middle">🗳️</text></g>`)
  return h`<g class="${sinif}" transform="translate(${n1(x)} ${n1(y)}) scale(${n3(s)})" data-jid="${o.jid}"${islem ? h` data-islem="${islem}" data-hedef="${o.jid}" role="button" tabindex="0" aria-label="${etiket}"` : ''}>
<title>${o.ad}${rol ? ` · ${rol.ad}` : ''}${!o.canli && o.sebep ? ` · ${o.sebep}` : ''}</title>
<ellipse class="halka" cx="0" cy="1" rx="31" ry="9.5"/>
<ellipse class="golge" cx="0" cy="0" rx="21" ry="6" fill="#000" opacity=".38"/>
${!o.canli ? h`<g class="mezar"><path d="M-11 0 L-11 -20 Q-11 -30 0 -30 Q11 -30 11 -20 L11 0 Z" fill="#6f7686"/><path d="M-11 0 L-11 -20 Q-11 -30 0 -30 L0 0 Z" fill="#fff" opacity=".1"/><path d="M0 -25 V-9 M-5 -19 H5" stroke="#3a3f4a" stroke-width="2"/></g>` : ''}
${karakterCiz(g, bakis, { olu: !o.canli, kaptan: o.acik })}
${rozetler.length ? h`<g class="rozetler">${rozetler.map((r, i) => h`<g transform="translate(22 ${String(-104 + i * 22)})">${r}</g>`)}</g>` : ''}
<g class="etiket"><rect x="${n1(-adGen / 2)}" y="6" width="${n1(adGen)}" height="16" rx="8"/><text x="0" y="18" text-anchor="middle">${o.ben ? '★ ' : ''}${ad}</text></g>
${rol ? h`<text class="rol-yazi r-${o.rol}" x="0" y="35" text-anchor="middle">${rol.emoji} ${kisalt(rol.ad, 14)}</text>` : ''}
${o.balon ? balonCiz(o.balon, d) : ''}
</g>`
}

/** İskele, direkler, fenerler, sandıklar: sahnenin sabit dekoru. Önde kalan direkler karakterlerin üstüne çizilir. */
function dekor(d, tur) {
  const { cx, cy, zrx, zry } = d
  const ust = cy - zry
  const kalas = []
  for (let x = cx - zrx + 30; x < cx + zrx; x += 34) kalas.push(h`<path d="M${n1(x)} ${n1(ust - 10)} L${n1(x + (x - cx) * 0.08)} ${n1(cy + zry + 10)}"/>`)
  // Dar düzende oyuncular iskelenin kenarına yakın durur: öndeki direkler isimlerini örtüyordu, yalnızca arkadakiler kalır.
  const direkAcilari = tur === 'genis' ? [200, 240, 300, 340, 20, 70, 110, 160] : [195, 250, 290, 345]
  const direkler = direkAcilari.map((a, i) => {
    const r = (a * Math.PI) / 180
    const x = cx + (zrx - 8) * Math.cos(r)
    const y = cy + (zry - 4) * Math.sin(r)
    const fener = i % 2 === 0
    return { y, ciz: h`<g class="direk" transform="translate(${n1(x)} ${n1(y)})"><rect x="-5" y="-34" width="10" height="36" rx="3" fill="#4a3220"/><rect x="0" y="-34" width="5" height="36" rx="2" fill="#000" opacity=".25"/><ellipse cx="0" cy="-34" rx="5" ry="2" fill="#6b4a30"/>
${fener ? h`<circle class="fener-hale" cx="0" cy="-44" r="16"/><rect x="-4" y="-50" width="8" height="11" rx="2" fill="#2a2a2a"/><rect class="fener-alev" x="-2.6" y="-48" width="5.2" height="7" rx="1.5"/>` : ''}</g>` }
  })
  const arka = direkler.filter((p) => p.y < cy).map((p) => p.ciz)
  const on = direkler.filter((p) => p.y >= cy).map((p) => p.ciz)
  const sandiklar = tur === 'genis'
    ? h`<g class="sandik" transform="translate(${n1(cx - 250)} ${n1(cy - 92)})"><path d="M0 0 L24 -10 L48 0 L24 10 Z" fill="#a8763f"/><path d="M0 0 L24 10 L24 36 L0 26 Z" fill="#8a5d2e"/><path d="M48 0 L24 10 L24 36 L48 26 Z" fill="#6e4922"/><path d="M4 12 L20 19 M28 19 L44 12" stroke="#4a2f14" stroke-width="2"/></g>
<g class="sandik" transform="translate(${n1(cx + 214)} ${n1(cy - 96)})"><ellipse cx="14" cy="0" rx="14" ry="5" fill="#7a4f2a"/><rect x="0" y="0" width="28" height="30" fill="#6a4222"/><rect x="14" y="0" width="14" height="30" fill="#000" opacity=".2"/><ellipse cx="14" cy="30" rx="14" ry="5" fill="#5a3618"/><path d="M0 9 H28 M0 21 H28" stroke="#2a1a0e" stroke-width="2.4"/></g>`
    : h`<g class="sandik" transform="translate(${n1(cx - 168)} ${n1(cy - 120)})"><path d="M0 0 L20 -8 L40 0 L20 8 Z" fill="#a8763f"/><path d="M0 0 L20 8 L20 30 L0 22 Z" fill="#8a5d2e"/><path d="M40 0 L20 8 L20 30 L40 22 Z" fill="#6e4922"/></g>`
  return {
    zemin: h`<ellipse cx="${n1(cx)}" cy="${n1(cy + 14)}" rx="${n1(zrx)}" ry="${n1(zry)}" fill="#2a1b10"/>
<ellipse class="iskele" cx="${n1(cx)}" cy="${n1(cy)}" rx="${n1(zrx)}" ry="${n1(zry)}" fill="url(#lz-tahta-${tur})"/>
<g clip-path="url(#lz-kirp-${tur})" class="kalaslar" stroke="#1e130a" stroke-width="2" opacity=".45">${kalas}</g>
<ellipse cx="${n1(cx)}" cy="${n1(cy)}" rx="${n1(zrx)}" ry="${n1(zry)}" fill="none" stroke="#c4925a" stroke-width="3" opacity=".35"/>
<ellipse class="gece-ortu" cx="${n1(cx)}" cy="${n1(cy)}" rx="${n1(zrx)}" ry="${n1(zry)}"/>
${sandiklar}${arka}`,
    on,
  }
}

/** Ortadaki kürsü (savunma ve yargı) ya da masa feneri. */
function orta(masa, d) {
  if (masa.durum === 'savunma' || masa.durum === 'yargi') {
    return h`<polygon class="spot" points="${n1(d.cx - 16)},0 ${n1(d.cx + 16)},0 ${n1(d.cx + 70)},${n1(kursuY(d) + 16)} ${n1(d.cx - 70)},${n1(kursuY(d) + 16)}"/>
<g transform="translate(${n1(d.cx)} ${n1(kursuY(d) + 10)})"><path d="M-34 0 L0 -12 L34 0 L0 12 Z" fill="#7a5230"/><path d="M-34 0 L0 12 L0 22 L-34 10 Z" fill="#5e3e22"/><path d="M34 0 L0 12 L0 22 L34 10 Z" fill="#4a3018"/></g>`
  }
  return h`<g class="masa-feneri" transform="translate(${n1(d.cx)} ${n1(kursuY(d))})"><path d="M-18 0 L0 -8 L18 0 L0 8 Z" fill="#9a6a38"/><path d="M-18 0 L0 8 L0 20 L-18 12 Z" fill="#7a5028"/><path d="M18 0 L0 8 L0 20 L18 12 Z" fill="#5e3c1c"/>
<circle class="fener-hale" cx="0" cy="-16" r="26"/><rect x="-5" y="-24" width="10" height="14" rx="2.5" fill="#2a2a2a"/><rect class="fener-alev" x="-3.3" y="-22" width="6.6" height="9" rx="2"/></g>`
}

/** Oy çizgileri (gündüz, herkese açık) ve gece seçimleri (yalnızca seçene ve takım arkadaşlarına). */
function cizgiler(masa, yerler) {
  const yerBul = new Map(yerler.map((y) => [y.o.jid, y]))
  const out = []
  for (const y of yerler) {
    const hedef = masa.durum === 'gunduz' ? y.o.oyHedef : masa.durum === 'gece' ? y.o.geceHedef : null
    const hy = hedef && yerBul.get(hedef)
    if (!hy || hy === y) continue
    const sinif = masa.durum === 'gunduz' ? 'oy-cizgi' : y.o.ben ? 'gece-cizgi ben' : 'gece-cizgi'
    out.push(h`<path class="${sinif}" d="M${n1(y.x)} ${n1(y.y - 60 * y.s)} Q${n1((y.x + hy.x) / 2)} ${n1(Math.min(y.y, hy.y) - 90)} ${n1(hy.x)} ${n1(hy.y - 70 * hy.s)}"/>`)
  }
  return out
}

function arena(masa, tur) {
  const d = DUZEN[tur]
  const yerler = yerlesim(masa, d)
  const sirali = [...yerler].sort((a, b) => a.y - b.y)
  const { zemin, on } = dekor(d, tur)
  return h`<svg class="arena-svg arena-${tur}" viewBox="0 0 ${String(d.en)} ${String(d.boy)}" overflow="visible" role="group" aria-label="${t('Liman iskelesi', 'Harbor pier')}">
<defs>
<radialGradient id="lz-tahta-${tur}" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#b98652"/><stop offset=".7" stop-color="#8a5c33"/><stop offset="1" stop-color="#5e3b1e"/></radialGradient>
<clipPath id="lz-kirp-${tur}"><ellipse cx="${n1(d.cx)}" cy="${n1(d.cy)}" rx="${n1(d.zrx)}" ry="${n1(d.zry)}"/></clipPath>
</defs>
${zemin}
${orta(masa, d)}
<g class="cizgiler">${cizgiler(masa, yerler)}</g>
${sirali.map((y) => kisiCiz(masa, y, d))}
${on}
</svg>`
}

// ---------------------------------------------------------------------------------------------

function kurallar() {
  const takimRol = (tk) => Object.keys(ROLLER).filter((r) => (tk === 'tarafsiz' ? !['liman', 'kacakci'].includes(ROLLER[r].takim) : ROLLER[r].takim === tk))
  const baslik = { liman: t('⚓ Liman', '⚓ Harbor'), kacakci: t('🗡️ Kaçakçılar', '🗡️ Smugglers'), tarafsiz: t('🎭 Tarafsızlar', '🎭 Neutrals') }
  const ornek = [4, 7, 9, 12, 15].map((k) => h`<li><b>${k}</b>: ${rolListesi(k, () => 0).map((r) => ROLLER[r].emoji).join(' ')}</li>`)
  return h`<details class="liman-kural"><summary>${t('📜 Nasıl oynanır? Bütün roller', '📜 How to play · all roles')}</summary>
<p>${t(`Masayı biri kurar, en az ${MIN_OYUNCU}, en çok ${MAX_OYUNCU} kişi oturur, kuran başlatır. Herkese gizli bir rol düşer.`, `Someone opens a table, ${MIN_OYUNCU} to ${MAX_OYUNCU} players sit down and the opener starts. Everyone gets a secret role.`)}</p>
<p>${t('🌙 Gece genel sohbet kapanır. Rolü olanlar iskelede bir karaktere dokunarak eylemini seçer, kaçakçılar kendi kanalında konuşur.', '🌙 At night the public chat closes. Roles with a night action tap a character on the pier; smugglers talk in their own channel.')}</p>
<p>${t('☀️ Gündüz gecenin sonucu açıklanır, herkes konuşur ve bir karaktere dokunarak oy verir. Tek başına en çok oyu alan kürsüye çıkar, savunma yapar; sonra herkes "asılsın" ya da "bırakılsın" der.', '☀️ By day the night\'s outcome is revealed, everyone talks and votes by tapping a character. Whoever alone gets the most votes takes the stand and defends; then everyone says "hang" or "spare".')}</p>
${['liman', 'kacakci', 'tarafsiz'].map((tk) => h`<h3>${baslik[tk]}</h3><ul>${takimRol(tk).map((r) => h`<li><strong>${rolAdi(r)}</strong> — ${ROLLER[r].aciklama}</li>`)}</ul>`)}
<p>${t('Kişi sayısına göre roller (örnek):', 'Roles by player count (example):')}</p><ul class="rol-ornek">${ornek}</ul>
<p>${t('Kazanan taraf XP alır (ölüler dahil). Liman bütün kaçakçılar ve korsan ölünce, kaçakçılar sayıca limana yetişince kazanır.', 'The winning side earns XP (the dead included). The harbor wins when every smuggler and the pirate are dead; the smugglers win once they match the rest in number.')}</p>
</details>`
}

function oyuncuSatiri(chat, g, o) {
  const { masa, ben } = g
  let dugmeHtml = ''
  if (o.secilebilir) {
    dugmeHtml = dugme(chat, 'eylem', o.secili ? h`✔ ${EYLEM[ben.eylemTuru]}` : EYLEM[ben.eylemTuru], { hedef: o.jid, sinif: o.secili ? 'secili' : '' })
  } else if (o.canli && ben?.canli && !ben.sustu && masa.durum === 'gunduz' && !o.ben) {
    dugmeHtml = dugme(chat, 'oy', o.oyum ? t('✔ Oyun burada', '✔ Your vote') : t('🗳️ Oy ver', '🗳️ Vote'), { hedef: o.jid, sinif: o.oyum ? 'secili' : '' })
  }
  const rol = o.rol ? h`<span class="rol r-${o.rol}">${rolAdi(o.rol)}</span>` : h`<span class="rol gizli">❔</span>`
  return h`<li class="oyuncu${o.canli ? '' : ' olu'}${o.ben ? ' ben' : ''}" data-jid="${o.jid}" data-ad="${o.ad}" data-canli="${o.canli ? '1' : '0'}" data-oy="${String(o.oy ?? 0)}">
  <span class="ad">${o.canli ? '' : '💀 '}${o.ad}${o.ben ? t(' (sen)', ' (you)') : ''}${o.jid === masa.kuran && masa.durum === 'lobi' ? ' 👑' : ''}${o.sustu ? ' 🤐' : ''}</span>
  ${masa.durum === 'lobi' ? '' : rol}
  ${!o.canli && o.sebep ? h`<small>${o.sebep}</small>` : ''}
  ${masa.durum === 'gunduz' && o.oy ? h`<span class="oy-sayi">🗳️ ${o.oy}</span>` : ''}
  ${masa.durum === 'bitti' && o.odul ? h`<span class="liman-odul">+${sayi.format(o.odul)} XP</span>` : ''}
  ${dugmeHtml}
</li>`
}

function rolKarti(chat, g) {
  const { masa, ben } = g
  if (!ben?.rol || masa.durum === 'lobi') return ''
  const r = ROLLER[ben.rol]
  let ipucu = ''
  if (!ben.canli) ipucu = t('Öldün. Ölüler kanalında konuşabilir, oyunu izleyebilirsin.', 'You are dead. You can talk in the dead channel and watch.')
  else if (masa.durum === 'gece' && ben.eylemTuru) ipucu = ben.eylem ? t('Seçimin kaydedildi. Değiştirmek için başka karaktere, iptal için aynısına dokun.', 'Your choice is saved. Tap someone else to change it or the same one to cancel.') : t('İskelede bir karaktere dokunarak hedefini seç.', 'Tap a character on the pier to pick your target.')
  else if (masa.durum === 'gece' && r.gece === 'zipkin' && ben.mermi > 0) ipucu = t('Zıpkın ikinci geceden itibaren atılır.', 'Harpoons can be thrown from the second night on.')
  else if (masa.durum === 'gece') ipucu = ben.takimdan ? t('Kaçakçı kanalında konuşabilirsin.', 'You can talk in the smugglers\' channel.') : t('Liman uyuyor. Sabahı bekle.', 'The harbor sleeps. Wait for morning.')
  else if (ben.sustu) ipucu = t('🤐 Bugün şantaj altındasın: konuşamaz, oy veremezsin.', '🤐 You are blackmailed today: you cannot talk or vote.')
  else if (masa.durum === 'gunduz') ipucu = ben.oy ? t('Oyun kaydedildi; geri almak için aynı kişiye dokun.', 'Your vote is saved; tap the same person to take it back.') : t('Konuş ve bir karaktere dokunarak oy ver.', 'Talk and tap a character to vote.')
  const sayac = r.gece === 'zipkin' ? t(`🔱 ${ben.mermi} zıpkın`, `🔱 ${ben.mermi} harpoons`) : r.gece === 'yelek' ? t(`🦺 ${ben.yelek} yelek`, `🦺 ${ben.yelek} vests`)
    : r.gece === 'koru' && ben.kendini ? t('Kendini koruma hakkın bitti', 'Self-guard used') : ''
  const kaptan = ben.rol === 'kaptan' && ben.canli && !ben.acik && ['gunduz', 'savunma', 'yargi'].includes(masa.durum)
    ? dugme(chat, 'acikla', t('⚓ Kaptan olduğunu açıkla', '⚓ Reveal you are the Captain'), { sinif: 'kucuk' }) : ''
  return h`<section class="rol-kart r-${ben.rol} t-${r.takim}${ben.canli ? '' : ' olu'}">
  <div class="rol-emoji" aria-hidden="true">${r.emoji}</div>
  <div><small>${t('Rolün', 'Your role')} · ${TAKIM_ADI[r.takim]}</small><strong>${r.ad}</strong><p>${r.aciklama}</p>
  ${sayac ? h`<p class="sayac">${sayac}</p>` : ''}
  ${ipucu ? h`<p class="ipucu">${ipucu}</p>` : ''}
  ${kaptan}
  ${ben.notlar.length ? h`<ul class="notlar">${ben.notlar.slice(-6).map((nt) => h`<li>${nt}</li>`)}</ul>` : ''}</div>
</section>`
}

function sohbet(chat, g) {
  const { masa, ben } = g
  const kanalAdi = { genel: '', kacakci: t('🗡️ kaçakçı', '🗡️ smugglers'), olu: t('💀 ölüler', '💀 dead') }
  const yazilabilir = masa.yazilabilir
  const yer = yazilabilir === 'kacakci' ? t('Kaçakçılara yaz…', 'Message the smugglers…')
    : yazilabilir === 'olu' ? (ben?.canli ? t('Telsizden ölülere yaz…', 'Radio the dead…') : t('Ölülere yaz…', 'Message the dead…')) : t('Limana yaz…', 'Message the harbor…')
  const kapali = !ben ? t('Masada değilsin, yalnızca izliyorsun.', 'You are not at the table, just watching.')
    : ben.sustu ? t('🤐 Bugün şantaj altındasın.', '🤐 You are blackmailed today.')
      : masa.durum === 'gece' ? t('🌙 Gece genel sohbet kapalı.', '🌙 Public chat is closed at night.')
        : masa.durum === 'savunma' ? t('⚖️ Savunma sürüyor, yalnızca sanık konuşur.', '⚖️ Defense in progress; only the accused speaks.') : ''
  // Kaçakçı gündüz de kendi kanalına fısıldayabilir.
  const fisilti = ben?.takimdan && ben.canli && yazilabilir === 'genel' && masa.durum !== 'lobi' && masa.durum !== 'bitti'
  return h`<section class="liman-sohbet">
  <ol class="mesajlar">${masa.sohbet.map((s) => h`<li class="${s.sistem ? 'sistem' : 'kisi'} k-${s.kanal}${s.benim ? ' benim' : ''}">
    ${kanalAdi[s.kanal] ? h`<span class="kanal">${kanalAdi[s.kanal]}</span>` : ''}${s.sistem ? '' : h`<b>${s.ad}</b> `}<span>${s.metin}</span><time>${saatBicim.format(s.zaman)}</time></li>`)}</ol>
  ${yazilabilir
    ? form(chat, 'yaz', h`${fisilti ? h`<label class="fisilti" title="${t('Yalnızca kaçakçılara', 'Smugglers only')}"><input type="checkbox" name="kanal" value="kacakci">🗡️</label>` : h`<input type="hidden" name="kanal" value="${yazilabilir}">`}<input name="metin" maxlength="${String(MESAJ_AZAMI)}" placeholder="${yer}" autocomplete="off" enterkeyhint="send" required><button>${t('Gönder', 'Send')}</button>`, 'yaz-form')
    : h`<p class="not orta">${kapali}</p>`}
</section>`
}

/** Arka plandaki liman sahnesinin hali: gece, gündüz ya da bitişte kazanana göre. */
function sahneSinifi(masa) {
  if (!masa || masa.durum === 'lobi') return 'sahne-alacakaranlik'
  if (masa.durum === 'bitti') return masa.sonuc === 'liman' ? 'sahne-gunduz sahne-zafer' : 'sahne-gece sahne-kanli'
  if (masa.durum === 'savunma' || masa.durum === 'yargi') return 'sahne-gunduz sahne-yargi'
  return masa.durum === 'gunduz' ? 'sahne-gunduz' : 'sahne-gece'
}

// Sahne `#liman`'ın dışındadır: betik masayı değiştirdiğinde sis, dalga ve fener baştan başlamasın.
const SAHNE = h`<div class="gok gok-gece"></div><div class="gok gok-gunduz"></div><div class="yildizlar"></div>
<div class="ay"></div><div class="gunes"></div>
<div class="fener"><div class="fener-isik"></div><div class="fener-kule"></div></div>
<div class="sis s1"></div><div class="sis s2"></div>
<div class="deniz"><div class="yakamoz"></div><div class="dalga d1"></div><div class="dalga d2"></div></div>
<div class="sis s3"></div>`

/** Faza göre ana düğmeler: lobide otur/başlat, gece pas, gündüz pas, yargıda asılsın/bırakılsın. */
function eylemCubugu(chat, g) {
  const { masa, ben } = g
  if (masa.durum === 'lobi') {
    const kuran = ben && masa.kuran === ben.jid
    return h`<div class="liman-eylem">
    ${ben ? dugme(chat, 'cik', t('Masadan kalk', 'Leave table'), { sinif: 'ikincil' }) : dugme(chat, 'katil', t('➕ Masaya otur', '➕ Join table'), { sinif: 'buyuk-dugme' })}
    ${kuran ? dugme(chat, 'basla', masa.oyuncular.length < MIN_OYUNCU ? t(`▶ Başlat (en az ${MIN_OYUNCU})`, `▶ Start (min ${MIN_OYUNCU})`) : t('▶ Oyunu başlat', '▶ Start game'), { sinif: 'buyuk-dugme', kapali: masa.oyuncular.length < MIN_OYUNCU }) : ''}
    ${kuran ? dugme(chat, 'iptal', t('Lobiyi kapat', 'Close lobby'), { sinif: 'ikincil' }) : ''}
  </div>${masa.baskaGrup ? h`<p class="not orta">${t('Bu masa başka bir gruptan açıldı. Kazanırsan ödülün, masaya otururken seçili olan grubuna yazılır.', 'This table was opened from another group. If you win, your reward goes to the group you had selected when you sat down.')}</p>` : ''}`
  }
  if (masa.durum === 'bitti') {
    const sonuc = { liman: t('⚓ Liman kazandı!', '⚓ The harbor wins!'), kacakci: t('🗡️ Kaçakçılar kazandı!', '🗡️ The smugglers win!'), korsan: t('🏴‍☠️ Korsan kazandı!', '🏴‍☠️ The pirate wins!') }[masa.sonuc] ?? t('🌫️ Kazanan yok', '🌫️ No winner')
    return h`<div class="liman-sonuc s-${masa.sonuc ?? 'yok'}"><strong>${sonuc}</strong>${masa.meczupKazandi ? h`<small>${t('🎭 Meczup de kazandı', '🎭 The drifter also won')}</small>` : ''}</div>
  <div class="liman-eylem">${dugme(chat, 'kur', t('🌫️ Yeni masa kur', '🌫️ Open a new table'), { sinif: 'buyuk-dugme' })}</div>`
  }
  const sanik = masa.sanik && masa.oyuncular.find((o) => o.jid === masa.sanik)
  const parcalar = []
  if (masa.durum === 'gece' && ben?.eylemTuru) {
    if (ben.eylemTuru === 'yelek') parcalar.push(dugme(chat, 'eylem', ben.eylem === ben.jid ? t('✔ Yelek giyildi', '✔ Vest on') : EYLEM.yelek, { hedef: ben.jid, sinif: ben.eylem === ben.jid ? 'secili' : '' }))
    parcalar.push(dugme(chat, 'eylem', ben.eylem === 'pas' ? t('✔ Bu gece evdesin', '✔ Staying home tonight') : t('😴 Bu gece bir şey yapma', '😴 Do nothing tonight'), { hedef: 'pas', sinif: ben.eylem === 'pas' ? 'secili ikincil' : 'ikincil' }))
  } else if (masa.durum === 'gunduz' && ben?.canli && !ben.sustu) {
    parcalar.push(dugme(chat, 'oy', ben.oy === 'pas' ? t('✔ Pas geçtin', '✔ You passed') : t('🤷 Pas geç', '🤷 Pass'), { hedef: 'pas', sinif: ben.oy === 'pas' ? 'secili ikincil' : 'ikincil' }))
    if (masa.pas) parcalar.push(h`<small>${t(`${masa.pas} pas`, `${masa.pas} passed`)}</small>`)
  } else if (masa.durum === 'savunma' && sanik) {
    parcalar.push(h`<p class="yargi-not">${t(h`⚖️ <b>${sanik.ad}</b> kürsüde. Savunmasını dinle.`, h`⚖️ <b>${sanik.ad}</b> is on the stand. Hear the defense.`)}</p>`)
  } else if (masa.durum === 'yargi' && sanik) {
    const oyVerir = ben?.canli && !ben.sustu && ben.jid !== masa.sanik
    parcalar.push(h`<p class="yargi-not">${t(h`⚖️ <b>${sanik.ad}</b> için karar:`, h`⚖️ Verdict for <b>${sanik.ad}</b>:`)} <span class="yargi-sayim">🪢 ${masa.yargi.suclu} · 🕊️ ${masa.yargi.masum}</span></p>`)
    if (oyVerir) {
      parcalar.push(dugme(chat, 'karar', t('🪢 Asılsın', '🪢 Hang'), { hedef: 'suclu', sinif: `yargi-dugme suclu${ben.karar === 'suclu' ? ' secili' : ''}` }))
      parcalar.push(dugme(chat, 'karar', t('🕊️ Bırakılsın', '🕊️ Spare'), { hedef: 'masum', sinif: `yargi-dugme masum${ben.karar === 'masum' ? ' secili' : ''}` }))
    }
  }
  // Başka grubun oyununu izleyen, kendi grubunda masa kurabilir.
  if (!ben && masa.baskaGrup) parcalar.push(dugme(chat, 'kur', t('🌫️ Yeni masa kur', '🌫️ Open a new table'), { sinif: 'ikincil' }))
  if (ben?.canli) parcalar.push(dugme(chat, 'cik', t('🏃 Limandan kaç', '🏃 Flee'), { sinif: 'ikincil kucuk kac' }))
  return parcalar.length ? h`<div class="liman-eylem">${parcalar}</div>` : ''
}

/** Masanın kendisi: betik bunu yerinde değiştirir. */
export function limanIcerik(chat, g, hata = '') {
  const { masa, ben } = g
  const simdi = g.simdi ?? Date.now()
  if (!masa) {
    return h`<section id="liman" class="liman faz-yok" data-grup="${chat}" data-surum="0" data-simdi="${String(simdi)}" data-sahne="${sahneSinifi(null)}">
  ${hata ? h`<p class="hata" role="alert">${hata}</p>` : ''}
  <div class="liman-giris">
    <div class="sis" aria-hidden="true">🌫️⚓🌫️</div>
    <h2>${t('Sisli Liman', 'Foggy Harbor')}</h2>
    <p>${t('Limana sis çöktü. Aranızda kaçakçılar, bir korsan, belki bir meczup var. Geceleri biri kayboluyor, gündüzleri liman kimi yargılayacağına karar veriyor. 16 rol, 4-15 kişi, telefondan ve bilgisayardan aynı anda.', 'Fog has settled over the harbor. Smugglers, a pirate, maybe a drifter walk among you. At night someone vanishes; by day the harbor decides who to put on trial. 16 roles, 4-15 players, phone and computer at once.')}</p>
    ${dugme(chat, 'kur', t('🌫️ Masa kur', '🌫️ Open a table'), { sinif: 'buyuk-dugme' })}
  </div>
  ${kurallar()}
</section>`
  }

  // Sahne çizimi bakanın gözünden: oy verebiliyor mu, kendi gece seçimi nereye.
  const sahneMasa = {
    ...masa, eylemTuru: ben?.eylemTuru ?? null, benOy: Boolean(ben?.canli && !ben.sustu),
    oyuncular: masa.oyuncular.map((o) => ({ ...o, geceHedef: o.ben ? ben?.eylem ?? null : o.geceHedef ?? null })),
  }
  const sayac = masa.bitis && !['lobi', 'bitti'].includes(masa.durum) ? h`<span class="geri-sayim" data-bitis="${String(masa.bitis)}">⏱️</span>` : ''
  const baslik = masa.durum === 'lobi' ? t(`${masa.oyuncular.length}/${MAX_OYUNCU} kişi`, `${masa.oyuncular.length}/${MAX_OYUNCU} players`)
    : masa.durum === 'bitti' ? '' : masa.durum === 'gece' ? t(`${masa.gun}. gece`, `Night ${masa.gun}`) : t(`${masa.gun}. gün`, `Day ${masa.gun}`)
  const canli = masa.oyuncular.filter((o) => o.canli).length

  return h`<section id="liman" class="liman faz-${masa.durum}" data-grup="${chat}" data-surum="${String(masa.surum)}" data-simdi="${String(simdi)}" data-gun="${String(masa.gun ?? 0)}" data-sahne="${sahneSinifi(masa)}">
  <header class="liman-ust"><h2>🌫️ ${t('Sisli Liman', 'Foggy Harbor')}</h2><span class="faz">${FAZ[masa.durum]}${baslik ? h` · ${baslik}` : ''}${masa.durum !== 'lobi' ? h` · 👥 ${canli}` : ''}</span>${sayac}</header>
  ${hata ? h`<p class="hata" role="alert">${hata}</p>` : ''}
  <div class="arena faz-${masa.durum}">${arena(sahneMasa, 'genis')}${arena(sahneMasa, 'dar')}</div>
  ${eylemCubugu(chat, g)}
  <div class="liman-govde">
    <div class="liman-sol">
      ${rolKarti(chat, g)}
      <details class="oyuncu-liste"${masa.durum === 'lobi' ? h` open` : ''}><summary>${t(`👥 Oyuncular (${masa.oyuncular.length})`, `👥 Players (${masa.oyuncular.length})`)}</summary>
      <ul class="oyuncular">${masa.oyuncular.map((o) => oyuncuSatiri(chat, g, o))}</ul></details>
    </div>
    ${sohbet(chat, g)}
  </div>
  ${kurallar()}
  <p class="not orta"><a href="/oyun/liman?grup=${encodeURIComponent(chat)}">${t('↻ Yenile', '↻ Refresh')}</a></p>
</section>`
}

export function limanSayfasi({ chat, cokGrup, gorunum, hata = '' }) {
  const icerik = h`<div class="liman-kap"><div class="liman-sahne ${sahneSinifi(gorunum.masa)}" aria-hidden="true">${SAHNE}</div>${limanIcerik(chat, gorunum, hata)}</div>`
  return kabuk(t('Sisli Liman', 'Foggy Harbor'), icerik, {
    ust: t('🌫️ Sisli Liman', '🌫️ Foggy Harbor'), kumarhane: true, yan: yanMenu({ chat, cokGrup, secili: 'liman' }),
  })
}
