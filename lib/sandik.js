// Kasalar (Faz 89): 5 tier kasa ve anahtar. Kasa aynı tier'den bir anahtarla açılır. Saf; yazma lib/stats.js'tedir.
// `.market`'teki XP'yle alınan random key'ler (lib/kasa.js, Faz 23) ayrı bir sistemdir, bu kasalar coin ekonomisindedir.
import { randomInt } from 'node:crypto'
import { NFTLER } from './nft.js'
import { SETLER } from './kart.js'
import { t } from './dil.js'
import { binlik } from './sayi.js'

// Bir kişinin haftada bedava kazanabileceği kasa: kumar galibiyetinden 3, başarılı soygundan 2 (bot sahibinin kararı).
export const HAFTALIK_KUMAR = 3
export const HAFTALIK_SOYGUN = 2
// WhatsApp kumarında kazanılan elde ve başarılı soygunda kasa düşme olasılığı (yüzde).
export const KUMAR_DUSME = 4
export const SOYGUN_DUSME = 25
// Coinle haftada en çok bu kadar kasa alınır; anahtar sınırsızdır.
// Buradaki sayılar varsayılandır, yönetim panelinden değişir (lib/ayarlar.js, Faz 90).
export const HAFTALIK_ALIM = 7
// Her gece herkese 1 anahtar; girmeyenin anahtarı en çok bu kadar gün birikir.
export const ANAHTAR_BIRIKME = 7

// Renk CS kasalarındaki nadirlik sırasıdır: mavi en sık, altın en nadir. Şeritte ve WhatsApp mesajında görünür.
export const RENKLER = {
  mavi: { ad: t('Yaygın', 'Common'), emoji: '🟦' },
  mor: { ad: t('Seçkin', 'Uncommon'), emoji: '🟪' },
  pembe: { ad: t('Gizli', 'Rare'), emoji: '🩷' },
  kirmizi: { ad: t('Efsane', 'Legendary'), emoji: '🟥' },
  altin: { ad: t('Mistik', 'Mythic'), emoji: '🟨' },
}

// Suly ödülü (bot sahibinin isteği): Suly'nin XP fiyatı kurla büyüdüğü için ekonomide Suly almak zorlaşıyordu.
// Ödül birim değil tam Suly'dir. Mistik Kasası'nın 5.000 Suly'si 1.000 coinden sık çıkar (bot sahibinin şartı).
const suly = (adet, agirlik, renk) => ({ tur: 'suly', adet, agirlik, renk, etiket: `🟠 ${adet.toLocaleString('tr-TR')} Suly` })
const coin = (adet, agirlik, renk) => ({ tur: 'coin', adet, agirlik, renk, etiket: t(`🪙 ${adet} coin`, `🪙 ${adet} coins`) })
const kart = (set, agirlik, renk = 'mor') => ({ tur: 'kart', set, agirlik, renk, etiket: t(`🃏 ${SETLER[set].ad} kartı`, `🃏 ${SETLER[set].ad} card`) })
const unvan = (ad, agirlik, yedek, renk = 'pembe') => ({ tur: 'unvan', unvan: ad, yedek, agirlik, renk, etiket: t(`🏷️ Unvan: ${ad}`, `🏷️ Title: ${ad}`) })
// NFT ödülü: o sınıftan grupta sahibi olmayan biri gelir; hepsi satılmışsa `yedek` coin verilir.
const nft = (sinif, agirlik, yedek, renk) => ({ tur: 'nft', sinif, yedek, agirlik, renk, etiket: `🖼️ ${sinifAdi(sinif)} NFT` })
const nftNo = (no, agirlik, yedek) => ({
  tur: 'nft', no, yedek, agirlik, renk: 'altin', etiket: `🖼️ ${NFTLER[no - 1].ad} (#${no})`,
})
const sinifAdi = (s) => t({ siradan: 'Sıradan', nadir: 'Nadir', efsane: 'Efsane', sirket: 'Mavi Çip', mistik: 'Mistik' }, { siradan: 'Common', nadir: 'Rare', efsane: 'Legendary', sirket: 'Blue Chip', mistik: 'Mythic' })[s]

const SULY_NFT = NFTLER.find((n) => n.sinif === 'mistik').no

// Ağırlıkların toplamı 1000'dir: ağırlık / 10 = yüzde. Coin ödüllerinin beklentisi kasa ve anahtarın
// fiyatının altında kalmalı (test/sandik.test.js): kasa coinle alınır, beklenti fiyatı geçerse coin basılırdı.
export const KASALAR = [
  {
    tier: 1, ad: t('📦 Çaylak Kasası', '📦 Rookie Case'), fiyat: 10, anahtar: 3,
    oduller: [coin(5, 325, 'mavi'), coin(8, 300, 'mavi'), suly(30, 70, 'mor'), kart(0, 130), coin(15, 120, 'mor'),
      unvan(t('📦 Kasa Çırağı', '📦 Case Apprentice'), 30, 8), nft('siradan', 15, 10, 'pembe'), suly(200, 5, 'kirmizi'), coin(60, 5, 'kirmizi')],
  },
  {
    tier: 2, ad: t('🎁 Asker Kasası', '🎁 Soldier Case'), fiyat: 25, anahtar: 6,
    oduller: [coin(10, 324, 'mavi'), coin(18, 280, 'mavi'), suly(75, 70, 'mor'), kart(1, 130), coin(35, 120, 'mor'),
      unvan(t('🎖️ Asker', '🎖️ Soldier'), 35, 20), nft('nadir', 25, 30, 'pembe'), suly(500, 6, 'kirmizi'), coin(150, 10, 'kirmizi')],
  },
  {
    tier: 3, ad: t('🧰 Elit Kasası', '🧰 Elite Case'), fiyat: 50, anahtar: 12,
    oduller: [coin(20, 323, 'mavi'), coin(35, 280, 'mavi'), suly(150, 70, 'mor'), kart(1, 120), coin(70, 130, 'mor'),
      unvan(t('💠 Elit', '💠 Elite'), 30, 40), nft('nadir', 25, 30, 'pembe'), nft('efsane', 5, 100, 'kirmizi'), suly(1000, 7, 'kirmizi'), coin(300, 10, 'kirmizi')],
  },
  {
    tier: 4, ad: t('💼 Efsane Kasası', '💼 Legend Case'), fiyat: 100, anahtar: 20,
    oduller: [coin(40, 320, 'mavi'), coin(70, 280, 'mavi'), suly(300, 70, 'mor'), kart(2, 120), coin(140, 140, 'mor'),
      unvan(t('🐉 Efsane Avcısı', '🐉 Legend Hunter'), 25, 80), nft('efsane', 15, 100, 'kirmizi'), nft('sirket', 10, 300, 'kirmizi'), suly(2500, 10, 'altin'), coin(500, 10, 'altin')],
  },
  {
    tier: 5, ad: t('🔮 Mistik Kasası', '🔮 Mythic Case'), fiyat: 200, anahtar: 40,
    oduller: [coin(80, 315, 'mavi'), coin(140, 280, 'mavi'), suly(800, 70, 'mor'), kart(2, 100), coin(280, 150, 'mor'),
      unvan(t('🔮 Mistik', '🔮 Mythic'), 30, 150), nft('efsane', 20, 100, 'kirmizi'), nft('sirket', 12, 300, 'kirmizi'),
      suly(5000, 15, 'altin'), coin(1000, 7, 'altin'), nftNo(SULY_NFT, 1, 1500)],
  },
]

export const kasaBul = (tier) => KASALAR.find((k) => k.tier === Number(tier)) ?? null

/** Tier'i yazıdan bulur: "3", "t3", "elit", "elit kasası". */
export function tierCoz(yazi) {
  const k = String(yazi ?? '').toLocaleLowerCase('tr').replace(/^t(?=\d)/, '').trim()
  if (/^[1-5]$/.test(k)) return Number(k)
  const bulunan = KASALAR.find((x) => x.ad.toLocaleLowerCase('tr').includes(k) && k.length >= 3)
  return bulunan?.tier ?? null
}

function agirlikli(liste, rnd) {
  let r = rnd(liste.reduce((t, o) => t + o.agirlik, 0))
  for (const o of liste) {
    if (r < o.agirlik) return o
    r -= o.agirlik
  }
  return liste[0]
}

/** Kasadan ödül çeker. */
export const odulCek = (kasa, rnd = randomInt) => agirlikli(kasa.oduller, rnd)

// Bedava gelen kasa ve anahtarın tier'i: düşük tier sık, Mistik nadir.
const TIER_AGIRLIK = [450, 300, 150, 80, 20]
// `azami`: en yüksek tier; sahibin dağıtımı Mistik vermez (bot sahibinin kararı).
export const rastgeleTier = (rnd = randomInt, azami = 5) =>
  agirlikli(TIER_AGIRLIK.slice(0, azami).map((agirlik, i) => ({ tier: i + 1, agirlik })), rnd).tier
// Sahibin `.kasa dağıt`'ı: herkese bu tier'e kadar rastgele 1 kasa.
export const DAGITIM_AZAMI_TIER = 4

/** Suly ödüllerinin beklentisi (tam Suly). */
export function sulyBeklentisi(kasa) {
  const toplam = kasa.oduller.reduce((t, o) => t + o.agirlik, 0)
  return kasa.oduller.reduce((t, o) => t + (o.tur === 'suly' ? o.adet : 0) * o.agirlik, 0) / toplam
}

/** Coin ödüllerinin beklentisi (NFT ve unvanın yedek coini dahil). */
export function coinBeklentisi(kasa) {
  const toplam = kasa.oduller.reduce((t, o) => t + o.agirlik, 0)
  return kasa.oduller.reduce((t, o) => t + (o.tur === 'coin' ? o.adet : o.yedek ?? 0) * o.agirlik, 0) / toplam
}

/**
 * Panelin açılış şeridi: `adet` rastgele ödül, `kazanan` sırada gerçek ödül durur. Şerit görsel içindir,
 * sonucu belirlemez; sonuç sunucuda önceden çekilmiştir.
 */
export function serit(kasa, odul, { adet = 44, kazanan = 38, rnd = randomInt } = {}) {
  return Array.from({ length: adet }, (_, i) => (i === kazanan ? odul : odulCek(kasa, rnd)))
}

/** Sahibin dağıtımının duyurusu (`.kasa dağıt` ve yönetim paneli). Ad düz yazılır, kimse etiketlenmez. */
export function kasaYagmuruMetni(dagitilan, adOf) {
  return [
    t(`🎁 *KASA YAĞMURU!* ${dagitilan.length} kişiye birer kasa düştü:`, `🎁 *CASE RAIN!* ${dagitilan.length} people got a case each:`),
    '',
    ...dagitilan.map((d) => `${kasaBul(d.tier).ad.split(' ')[0]} ${adOf(d.jid)} — ${kasaBul(d.tier).ad.replace(/^\S+\s/, '')}`),
    '',
    t('Açmak için `.kasa aç <tier>` (anahtar gerekir).', 'Open it with `.case open <tier>` (needs a key).'),
  ].join('\n')
}

/** Açılan ödülün tek satırlık anlatımı (WhatsApp ve panel). `sonuc` sandikAc'ın yazdığıdır. */
/**
 * Toplu açmanın tek mesajlık özeti (`.kasa aç <tier> <adet>`): tek tek yazılsaydı 100 satır olurdu.
 * Coin ve Suly toplanır, kart aynı adla birleşir; unvan, NFT ve kırmızı/altın ödüller ayrı satırdır.
 */
export function topluAcmaMetni({ acilan, coin, kalan }) {
  const sira = Object.keys(RENKLER)
  const say = (dizi, anahtar) => dizi.reduce((m, x) => m.set(anahtar(x), (m.get(anahtar(x)) ?? 0) + 1), new Map())
  const tierSay = say(acilan, (a) => a.kasa.tier)
  const renkSay = say(acilan, (a) => a.odul.renk)
  const coinToplam = acilan.reduce((n, a) => n + (a.sonuc.coin ?? 0), 0)
  const sulyToplam = acilan.reduce((n, a) => n + (a.sonuc.suly ?? 0), 0)
  const kartlar = say(acilan.filter((a) => a.sonuc.kart), (a) => a.sonuc.kart.ad)
  const ozel = acilan.filter((a) => a.sonuc.unvan || a.sonuc.nft)
  const nadir = acilan.filter((a) => !a.sonuc.unvan && !a.sonuc.nft && sira.indexOf(a.odul.renk) >= sira.indexOf('kirmizi'))
  const adetli = (ad, n) => (n > 1 ? `${ad} ×${n}` : ad)
  return [
    t(`🎁 *${acilan.length} kasa açıldı*`, `🎁 *${acilan.length} cases opened*`) + `  (${[...tierSay].sort((a, b) => a[0] - b[0]).map(([tier, n]) => `T${tier} ×${n}`).join(', ')})`,
    sira.filter((r) => renkSay.has(r)).map((r) => `${RENKLER[r].emoji} ${renkSay.get(r)}`).join('  '),
    '',
    ...(coinToplam ? [t(`🪙 +${binlik(coinToplam)} coin`, `🪙 +${binlik(coinToplam)} coins`)] : []),
    ...(sulyToplam ? [`🟠 +${binlik(sulyToplam)} Suly`] : []),
    ...(kartlar.size ? [t('🃏 Kartlar: ', '🃏 Cards: ') + [...kartlar].map(([ad, n]) => adetli(ad, n)).join(', ')] : []),
    ...ozel.map((a) => odulMetni(a.odul, a.sonuc)),
    ...(nadir.length ? ['', t('⭐ *Nadir çıkanlar*', '⭐ *Rare drops*'), ...nadir.map((a) => odulMetni(a.odul, a.sonuc))] : []),
    '',
    t(`🪙 Coin: ${binlik(coin)}`, `🪙 Coins: ${binlik(coin)}`),
    ...(kalan ? [t(`🔑 ${kalan} kasa daha açılabilir: \`.kasa aç hepsi\``, `🔑 ${kalan} more can be opened: \`.case open all\``)] : []),
  ].join('\n')
}

export function odulMetni(odul, sonuc = {}) {
  const renk = RENKLER[odul.renk]
  if (sonuc.nft) return `${renk.emoji} 🖼️ NFT: *${sonuc.nft.ad}* (#${sonuc.nft.no})`
  if (sonuc.kart) return t(`${renk.emoji} 🃏 Kart: *${sonuc.kart.ad}*`, `${renk.emoji} 🃏 Card: *${sonuc.kart.ad}*`)
  if (sonuc.unvan) return t(`${renk.emoji} 🏷️ Unvan: *${sonuc.unvan}*`, `${renk.emoji} 🏷️ Title: *${sonuc.unvan}*`)
  if (odul.tur === 'suly') return `${renk.emoji} 🟠 *${odul.adet.toLocaleString('tr-TR')} Suly*`
  if (odul.tur === 'coin') return t(`${renk.emoji} 🪙 *${odul.adet} coin*`, `${renk.emoji} 🪙 *${odul.adet} coins*`)
  // NFT'ler satılmış ya da unvan zaten var: yedek coin.
  return t(`${renk.emoji} ${odul.etiket} → yerine 🪙 *${sonuc.coin ?? 0} coin*`, `${renk.emoji} ${odul.etiket} → instead 🪙 *${sonuc.coin ?? 0} coins*`)
}
