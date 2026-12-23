// XP ile oynanan şans oyunları: .bahis (yazı-tura), .slot, .rulet.
// Gerçek para yok; kaybedilen ya da kazanılan yalnızca stats.xp'dir.
// Fonksiyonlar saftır, rastgelelik dışarıdan verilebilir: testler sonucu sabitler.
import { binlik } from './sayi.js'
import { randomInt } from 'node:crypto'
import { trLower } from './turkishWords.js'
import { bahisOyna, coinDurumu, getStats, kumarYasagi, seviye, varlikBahsi } from './stats.js'
import { mulkCoz } from './mulk.js'
import logger from './logger.js'
import { EN, HEPSI, t, YARISI } from './dil.js'

export const MIN_BAHIS = 10

// Oyun içi değerler Türkçe anahtardır ('Yazı', 'kırmızı'…), saklanır ve karşılaştırılır; ekranda dile göre
// yazılır (Faz 97). İngilizce girişler de aynı anahtara çevrilir.
const GORUNUM = {
  Yazı: 'Heads', Tura: 'Tails', kırmızı: 'red', siyah: 'black', yeşil: 'green', tek: 'odd', çift: 'even',
  düşük: 'low', orta: 'medium', yüksek: 'high', kolay: 'easy', zor: 'hard',
  // Kumar karnesindeki oyun adları (`kumar_oyun.oyun`).
  mayın: 'mines', kule: 'tower', yarış: 'race', kazı: 'scratch', rulet: 'roulette', bahis: 'coinflip',
  tombala: 'bingo', bom: 'bomb', penaltı: 'penalties', roket: 'rocket', sol: 'left', sağ: 'right',
  zincir: 'candy chain', şeker: 'sugar storm', yıldırım: 'thunder castle',
}
/** Oyun içi değerin ekrandaki adı. */
export const degerAdi = (deger) => (EN ? GORUNUM[deger] ?? deger : deger)

/** 0 ≤ n < ust tam sayı. */
const zar = (ust) => randomInt(ust)

/**
 * Bahis miktarını çözer: sayı, "hepsi" ya da "yarısı".
 * @returns {{ miktar: number } | { hata: string }}
 */
/** Cüzdanı bu tutarın altında olan kumara giremez; eksiden çıkan da önce bunu toplar. */
export const MIN_KUMAR_BAKIYESI = 500

/** @returns {string | null} oynanamıyorsa kullanıcıya yazılacak metin. */
export function kumarEngeli(xp, yasakBitis = 0, now = Date.now()) {
  if (yasakBitis > now) return t(`Kumar yasağın var (iflas, hapis ya da dolan günlük tavan), ${Math.ceil((yasakBitis - now) / 60_000)} dk kaldı.`, `You are banned from gambling (bankruptcy, jail or the daily cap), ${Math.ceil((yasakBitis - now) / 60_000)} min left.`)
  if (xp >= MIN_KUMAR_BAKIYESI) return null
  return t(`Kumar için cüzdanında en az ${MIN_KUMAR_BAKIYESI} XP olmalı. Senin XP'n: ${binlik(xp)}`, `You need at least ${MIN_KUMAR_BAKIYESI} XP in your wallet to gamble. You have: ${binlik(xp)}`)
}

export function miktarCoz(arg, xp) {
  const a = trLower(arg || '')
  let miktar
  if (HEPSI.has(a)) miktar = xp
  else if (YARISI.has(a)) miktar = Math.floor(xp / 2)
  else if (/^\d+$/.test(a)) miktar = Number(a)
  else return { hata: t('Ne kadar basıyorsun? Bir sayı, `hepsi` ya da `yarısı` yaz.', 'How much are you betting? Type a number, `all` or `half`.') }

  if (miktar < MIN_BAHIS) return { hata: t(`En az ${MIN_BAHIS} XP basabilirsin. Senin XP'n: ${binlik(xp)}`, `The minimum bet is ${MIN_BAHIS} XP. You have: ${binlik(xp)}`) }
  if (miktar > xp) return { hata: t(`O kadar XP'n yok. Senin XP'n: ${binlik(xp)}`, `You don't have that much XP. You have: ${binlik(xp)}`) }
  return { miktar }
}

// --- Yazı tura: 2x, adil ---

export function yuzCoz(arg) {
  const a = trLower(arg || '')
  if (['yazı', 'yazi', 'y', 'heads', 'head', 'h'].includes(a)) return 'Yazı'
  if (['tura', 't', 'tails', 'tail'].includes(a)) return 'Tura'
  return null
}

export function yaziTura(secim, rnd = zar) {
  const sonuc = rnd(2) === 0 ? 'Yazı' : 'Tura'
  return { sonuc, carpan: sonuc === secim ? 2 : 0 }
}

// --- Slot: üç makara, ağırlıklı semboller ---
// Beklenen dönüş ≈ %96: uzun vadede kasa az farkla kazanır, ama büyük ikramiye
// mümkün. Ağırlık ya da çarpan değişirse beklenen değer yeniden hesaplanmalı
// (test/kumar.test.js bunu 0.9-1 aralığında tutar).
export const SEMBOLLER = [
  { s: '🍒', agirlik: 30, uclu: 3 },
  { s: '🍋', agirlik: 25, uclu: 4 },
  { s: '🍇', agirlik: 20, uclu: 6 },
  { s: '🔔', agirlik: 12, uclu: 12 },
  { s: '⭐', agirlik: 8, uclu: 25 },
  { s: '💎', agirlik: 5, uclu: 50 },
]
export const IKILI_CARPAN = 1.5
const TOPLAM_AGIRLIK = SEMBOLLER.reduce((t, x) => t + x.agirlik, 0)

function sembolSec(rnd) {
  let r = rnd(TOPLAM_AGIRLIK)
  for (const x of SEMBOLLER) {
    if (r < x.agirlik) return x
    r -= x.agirlik
  }
  return SEMBOLLER[0]
}

/** Üç makaranın çarpanı: üçü aynı → sembolün çarpanı, ikisi aynı → 1.5x. */
export function slotCarpani(makaralar) {
  const [a, b, c] = makaralar
  if (a === b && b === c) return a.uclu
  if (a === b || b === c || a === c) return IKILI_CARPAN
  return 0
}

export function slotCevir(rnd = zar) {
  const makaralar = [sembolSec(rnd), sembolSec(rnd), sembolSec(rnd)]
  return { makaralar: makaralar.map((x) => x.s), carpan: slotCarpani(makaralar) }
}

// --- Rulet: Avrupa ruleti, tek sıfır ---

const KIRMIZI = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36])

export function renk(sayi) {
  if (sayi === 0) return 'yeşil'
  return KIRMIZI.has(sayi) ? 'kırmızı' : 'siyah'
}

/** Rulet seçimi: renk, tek/çift ya da 0-36 arası sayı; anlaşılmazsa null. */
export function ruletSecimCoz(arg) {
  const a = trLower(arg || '')
  if (['kırmızı', 'kirmizi', 'k', 'red', 'r'].includes(a)) return { tur: 'renk', deger: 'kırmızı' }
  if (['siyah', 's', 'black', 'b'].includes(a)) return { tur: 'renk', deger: 'siyah' }
  if (['tek', 'odd'].includes(a)) return { tur: 'parite', deger: 'tek' }
  if (['çift', 'cift', 'even'].includes(a)) return { tur: 'parite', deger: 'çift' }
  // Yeşil tek cep olduğu için sıfıra oynamaktır, 36x öder.
  if (['yeşil', 'yesil', 'green', 'g'].includes(a)) return { tur: 'sayi', deger: 0 }
  if (/^\d{1,2}$/.test(a) && Number(a) <= 36) return { tur: 'sayi', deger: Number(a) }
  return null
}

/** Renk ve tek/çift 2x, sayı 36x. Sıfır gelirse renk ve tek/çift kaybeder. */
export function ruletCarpani(secim, sayi) {
  if (secim.tur === 'sayi') return secim.deger === sayi ? 36 : 0
  if (sayi === 0) return 0
  if (secim.tur === 'renk') return renk(sayi) === secim.deger ? 2 : 0
  return (sayi % 2 === 0 ? 'çift' : 'tek') === secim.deger ? 2 : 0
}

export function ruletCevir(secim, rnd = zar) {
  const sayi = rnd(37)
  return { sayi, renk: renk(sayi), carpan: ruletCarpani(secim, sayi) }
}

// --- Kazı kazan: önce ödül çekilir, sonra kart ona uygun dizilir ---
// Beklenen dönüş %95; değişirse test/kumar.test.js yakalar.
export const KAZI_ODULLERI = [
  { s: '🍀', carpan: 1, agirlik: 150 },
  { s: '🍋', carpan: 2, agirlik: 150 },
  { s: '🍇', carpan: 5, agirlik: 60 },
  { s: '⭐', carpan: 10, agirlik: 15 },
  { s: '💎', carpan: 50, agirlik: 1 },
]
const KAZI_TOPLAM = 1000

function karistir(dizi, rnd) {
  const kopya = [...dizi]
  for (let i = kopya.length - 1; i > 0; i -= 1) {
    const j = rnd(i + 1)
    ;[kopya[i], kopya[j]] = [kopya[j], kopya[i]]
  }
  return kopya
}

/**
 * 9 kutuluk kart. Kazanan sembol tam 3 kez, diğerleri en fazla 2 kez çıkar;
 * böylece kartta görünen sonuç çekilen ödülle her zaman aynıdır.
 */
export function kaziCevir(rnd = zar) {
  let r = rnd(KAZI_TOPLAM)
  let kazanan = null
  for (const o of KAZI_ODULLERI) {
    if (r < o.agirlik) {
      kazanan = o
      break
    }
    r -= o.agirlik
  }

  const kutular = kazanan ? [kazanan.s, kazanan.s, kazanan.s] : []
  const digerleri = KAZI_ODULLERI.filter((o) => o !== kazanan).flatMap((o) => [o.s, o.s])
  kutular.push(...karistir(digerleri, rnd).slice(0, 9 - kutular.length))

  return { kutular: karistir(kutular, rnd), carpan: kazanan?.carpan ?? 0, sembol: kazanan?.s ?? null }
}

/**
 * Komut argümanlarından miktar ve seçim kelimesini ayırır. Sıra serbesttir;
 * ikisi de sayıysa (".rulet 100 17") ilk sayı miktar sayılır.
 */
export function argumanlariAyir(args) {
  const miktarKelimeleri = /^(\d+|hepsi|tümü|tumu|all|allin|hep|max|yarısı|yarisi|yarı|yari|half)$/i
  let miktar = null
  const kalan = []
  for (const a of args) {
    if (miktar === null && miktarKelimeleri.test(a)) miktar = a
    else kalan.push(a)
  }
  return { miktar, secim: kalan[0] ?? null }
}

const COIN_KELIMELERI = new Set(['coin', 'coins', 'koin', 'jeton'])

/**
 * Coin ya da mülk bahsini (Faz 106) argümanlardan ayırır: `5 coin`, `coin 5`, `hepsi coin`, `ev`, `efsane dükkan`.
 * Kalan argümanlar komutun kendi ayrıştırmasına gider. Varlık yoksa `varlik` null.
 * @returns {{ varlik: { tur: 'coin', adet: string } | { tur: 'mulk', mulk: object } | null, kalan: string[] }}
 */
export function varlikAyir(args) {
  const i = args.findIndex((a) => COIN_KELIMELERI.has(trLower(a)))
  if (i >= 0) {
    const kalan = args.filter((_, j) => j !== i)
    // Adet coin kelimesinin hemen önündeki ya da arkasındaki miktar kelimesidir.
    const miktarMi = (a) => /^\d+$/.test(a ?? '') || HEPSI.has(trLower(a ?? '')) || YARISI.has(trLower(a ?? ''))
    const j = miktarMi(args[i - 1]) ? i - 1 : miktarMi(args[i + 1]) ? i + 1 : -1
    if (j < 0) return { varlik: { tur: 'coin', adet: '' }, kalan }
    return { varlik: { tur: 'coin', adet: args[j] }, kalan: args.filter((_, x) => x !== i && x !== j) }
  }
  for (let x = 0; x < args.length; x++) {
    const efsane = ['efsane', 'efsanevi', 'legendary', 'legend'].includes(trLower(args[x]))
    const kelimeler = efsane ? args.slice(x, x + 2) : [args[x]]
    const mulk = mulkCoz(kelimeler)
    if (mulk && (!efsane || mulk.efsane)) return { varlik: { tur: 'mulk', mulk }, kalan: args.filter((_, j) => j < x || j >= x + kelimeler.length) }
  }
  return { varlik: null, kalan: args }
}

/** Varlık bahsinin sonuç satırları. */
export function varlikSatirlari(s) {
  if (s.tur === 'coin') {
    const lines = []
    if (s.fark > 0) lines.push(t(`✅ Kazandın! *+${binlik(s.fark)} coin*`, `✅ You won! *+${binlik(s.fark)} coins*`))
    else if (s.fark < 0) lines.push(t(`❌ Kaybettin. *${binlik(s.fark)} coin*`, `❌ You lost. *${binlik(s.fark)} coins*`))
    else lines.push(t('🤝 Coinin geri döndü.', '🤝 You got your coins back.'))
    lines.push(`🪙 Coin: ${binlik(s.once)} → ${binlik(s.bakiye)}`)
    return lines
  }
  const lines = [t(`🏠 Masada: ${s.mulk.ad} (${binlik(s.deger)} coin değerinde)`, `🏠 On the table: ${s.mulk.ad} (worth ${binlik(s.deger)} coins)`)]
  if (s.kaybetti) {
    lines.push(t(`❌ ${s.mulk.ad} kasaya gitti.`, `❌ ${s.mulk.ad} went to the house.`))
    if (s.coin > 0) lines.push(t(`🪙 Teselli: *+${binlik(s.coin)} coin*`, `🪙 Consolation: *+${binlik(s.coin)} coins*`))
  } else if (s.coin > 0) {
    lines.push(t(`✅ Mülk sende kaldı, üstüne *+${binlik(s.coin)} coin*!`, `✅ You keep the property and win *+${binlik(s.coin)} coins*!`))
  } else {
    lines.push(t('🤝 Mülk sende kaldı.', '🤝 You keep the property.'))
  }
  lines.push(t(`🏘️ Elinde kalan: ${s.kalan}  •  🪙 Coin: ${binlik(s.bakiye)}`, `🏘️ You still own: ${s.kalan}  •  🪙 Coins: ${binlik(s.bakiye)}`))
  return lines
}

/** Coin bahsinin adedi: sayı, `hepsi` ya da `yarısı`. */
export function coinAdetCoz(arg, bakiye) {
  const a = trLower(arg || '')
  let adet
  if (HEPSI.has(a)) adet = bakiye
  else if (YARISI.has(a)) adet = Math.floor(bakiye / 2)
  else if (/^\d+$/.test(a)) adet = Number(a)
  else return { hata: t('Kaç coin basıyorsun? Örnek: `5 coin`, `hepsi coin`.', 'How many coins are you betting? Example: `5 coins`, `all coins`.') }
  if (adet < 1) return { hata: t('En az 1 coin basabilirsin.', 'The minimum is 1 coin.') }
  if (adet > bakiye) return { hata: t(`O kadar coinin yok. Coinin: ${binlik(bakiye)}`, `You don't have that many coins. You have: ${binlik(bakiye)}`) }
  return { adet }
}

/** Kazanç/kayıp, yeni XP ve seviye değişimi satırları. */
export function sonucSatirlari({ once, xp, fark, kesilen = 0, nazar = 0, kasa = null }) {
  const lines = []
  if (fark > 0) lines.push(t(`✅ Kazandın! *+${binlik(fark)} XP*`, `✅ You won! *+${binlik(fark)} XP*`))
  else if (fark < 0) lines.push(t(`❌ Kaybettin. *${binlik(fark)} XP*`, `❌ You lost. *${binlik(fark)} XP*`))
  else lines.push(t('🤝 Paran geri döndü.', '🤝 You got your bet back.'))
  if (nazar > 0) lines.push(t(`🧿 Nazar boncuğu çatladı, kaybın yarısı kurtuldu: +${binlik(nazar)} XP`, `🧿 Your evil eye charm cracked and saved half the loss: +${binlik(nazar)} XP`))
  if (kasa) lines.push(t(`🎁 *Kasa düştü:* ${kasa.ad}! \`.kasa\` ile bak.`, `🎁 *Case drop:* ${kasa.ad}! Check it with \`.case\`.`))
  if (kesilen > 0) lines.push(t(`🏦 Günlük kumar tavanı doldu: ${binlik(kesilen)} XP kasada kaldı. Kumar yarına kadar kapalı.`, `🏦 Daily gambling cap reached: ${binlik(kesilen)} XP stayed in the treasury. Gambling is closed until tomorrow.`))
  lines.push(`💰 XP: ${binlik(once)} → ${binlik(xp)}`)

  const eski = seviye(once)
  const yeni = seviye(xp)
  if (yeni > eski) lines.push(t(`🆙 Seviye ${yeni} oldun!`, `🆙 You reached level ${yeni}!`))
  else if (yeni < eski) lines.push(t(`📉 Seviye düştü: ${yeni}`, `📉 Level dropped: ${yeni}`))
  if (xp === 0) lines.push(t('🪦 Kasa boşaldı. `.günlük` ile yeniden başla.', '🪦 You\'re broke. Start again with `.daily`.'))

  return lines
}

/**
 * Kumar komutlarının ortak akışı: miktarı çöz, bahsi oyna, sonucu yaz.
 * `anlat(sonuc)` oyuna özgü satırları (makaralar, çıkan sayı…) döner.
 */
export async function kumarOyna({ sock, msg, from, sender, miktarArg, cevir, anlat, oyun, sahip = false, varlik = null }) {
  const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

  try {
    // Coin ya da mülkle oynanır (Faz 106): 500 XP şartı yok, kumar yasağı (iflas, hapis, tavan) yine işler.
    if (varlik) {
      const engel = kumarEngeli(Infinity, kumarYasagi(from, sender))
      if (engel) return await yaz(`🎰 ${engel}`)
      let adet = 0
      if (varlik.tur === 'coin') {
        const cozum = coinAdetCoz(varlik.adet, coinDurumu(from, sender)?.bakiye ?? 0)
        if (cozum.hata) return await yaz(`🎰 ${cozum.hata}`)
        adet = cozum.adet
      }
      const s = varlikBahsi({ chatJid: from, userJid: sender, tur: varlik.tur, adet, mulk: varlik.mulk, cevir: sahip ? sahipSansi(cevir) : cevir, oyun })
      if (!s) return await yaz(t('🎰 Kumarhane şu an kapalı, sonra dene.', '🎰 The casino is closed right now, try later.'))
      if (s.yetersiz) return await yaz(t(`🎰 O kadar coinin yok. Coinin: ${binlik(s.bakiye)}`, `🎰 You don't have that many coins. You have: ${binlik(s.bakiye)}`))
      if (s.yok) return await yaz(t(`🎰 Hiç ${varlik.mulk.ad} yok. \`.mülk\` ile bak.`, `🎰 You don't own a ${varlik.mulk.ad}. Check with \`.property\`.`))
      return await yaz([...anlat(s.sonuc), '', ...varlikSatirlari(s)].join('\n'))
    }

    const { xp } = getStats(from, sender)
    const engel = kumarEngeli(xp, kumarYasagi(from, sender))
    if (engel) return await yaz(`🎰 ${engel}`)

    const cozum = miktarCoz(miktarArg, xp)
    if (cozum.hata) return await yaz(`🎰 ${cozum.hata}`)

    const s = bahisOyna({ chatJid: from, userJid: sender, miktar: cozum.miktar, cevir: sahip ? sahipSansi(cevir) : cevir, oyun })
    if (!s) return await yaz(t('🎰 Kumarhane şu an kapalı, sonra dene.', '🎰 The casino is closed right now, try later.'))
    if (s.yetersiz) return await yaz(t(`🎰 O kadar XP'n yok. Senin XP'n: ${binlik(s.xp)}`, `🎰 You don't have that much XP. You have: ${binlik(s.xp)}`))

    const lines = [...anlat(s.sonuc), '', ...sonucSatirlari(s)]

    await yaz(lines.join('\n'))
  } catch (err) {
    logger.error({ err, from }, t('Kumar komutu başarısız', 'Gambling command failed'))
    await yaz(t('🎰 Bir şeyler ters gitti.', '🎰 Something went wrong.')).catch((e) =>
      logger.error({ err: e }, t('Kumar hata mesajı gönderilemedi', 'Could not send gambling error message')),
    )
  }
}

// --- Sahibin gizli şansı (bot sahibinin kararı, gruba söylenmez) ---
// Sahibin kaybeden çekilişi SAHIP_SANSI olasılıkla bir kez daha atılır, iyisi kalır.
// Kazanan çekilişe dokunulmaz: kazanç büyümez, yalnızca kayıp azalır.
export const SAHIP_SANSI = 0.3
// Sahibin her 50. crash oyununda roket en az 100x'e çıkar.
export const SAHIP_CRASH_ARALIK = 50
export const SAHIP_CRASH_TABAN = 100

/** Kaybeden çekilişi `olasilik` ile bir kez daha atar, iyisi kalır. */
export function sansliCevir(cevir, olasilik, rnd = zar) {
  return (miktar) => {
    const ilk = cevir(miktar)
    if (ilk.carpan >= 1 || rnd(100) >= olasilik * 100) return ilk
    const ikinci = cevir(miktar)
    return ikinci.carpan > ilk.carpan ? ikinci : ilk
  }
}

export const sahipSansi = (cevir, rnd = zar) => sansliCevir(cevir, SAHIP_SANSI, rnd)
// Şeker Fırtınası'nda şans daha güçlüdür (bot sahibinin isteği): kaybeden çevirme iki kez, her biri bu olasılıkla yeniden atılır.
export const SAHIP_SEKER_SANSI = 0.6
export const sahipSekerSansi = (cevir, rnd = zar) => sansliCevir(sansliCevir(cevir, SAHIP_SEKER_SANSI, rnd), SAHIP_SEKER_SANSI, rnd)
/** Çok adımlı oyunlarda (blackjack, mayın, kule, hi-lo) kaybettiren hamle bu olasılıkla kurtarılır. */
export const sahipKurtarir = (rnd = zar) => rnd(100) < SAHIP_SANSI * 100

/**
 * Mayın ya da ejderha basılan kutudan boş bir kutuya taşınır (sayı aynı kalır, yalnızca yer değişir).
 * `kapali`: taşınamayacak kutular (açılmış olanlar). Boş kutu yoksa false.
 */
export function tuzakTasi(tuzaklar, n, toplam, kapali = [], rnd = zar) {
  const bos = []
  for (let i = 1; i <= toplam; i += 1) if (i !== n && !tuzaklar.has(i) && !kapali.includes(i)) bos.push(i)
  if (!bos.length) return false
  tuzaklar.delete(n)
  tuzaklar.add(bos[rnd(bos.length)])
  return true
}

// --- Plinko: top 8 sıra çividen geçer, her çivide sola ya da sağa düşer ---
// Düştüğü kutu sağa sapma sayısıdır, yani binom dağılımı: kenarlar nadir, orta sık.
// Her risk tablosunun beklenen dönüşü %95-97; değişirse test/kumar.test.js yakalar.
export const PLINKO_SIRA = 8
export const PLINKO_RISK = {
  düşük: [5, 2, 1.1, 0.9, 0.6, 0.9, 1.1, 2, 5],
  orta: [13, 3, 1.2, 0.7, 0.4, 0.7, 1.2, 3, 13],
  yüksek: [29, 4, 1.4, 0.3, 0.2, 0.3, 1.4, 4, 29],
}

export function plinkoRiskCoz(arg) {
  const a = trLower(arg || '')
  if (!a || ['orta', 'o', 'medium', 'mid', 'm'].includes(a)) return 'orta'
  if (['düşük', 'dusuk', 'd', 'az', 'low', 'l'].includes(a)) return 'düşük'
  if (['yüksek', 'yuksek', 'y', 'çok', 'cok', 'high', 'h'].includes(a)) return 'yüksek'
  return null
}

export function plinkoAt(risk, rnd = zar) {
  const yol = Array.from({ length: PLINKO_SIRA }, () => rnd(2))
  const kutu = yol.reduce((t, x) => t + x, 0)
  return { yol, kutu, carpan: PLINKO_RISK[risk][kutu] }
}

// --- Crash: roket çarpanı yükselir, hedefe varmadan patlarsa bahis yanar ---
// WhatsApp'ta canlı "şimdi çek" yazmak mümkün değil, bu yüzden hedef baştan
// verilir (otomatik çekim). Patlama noktası P(X ≥ x) = CRASH_DONUS / x olacak
// şekilde çekilir: hangi hedef seçilirse seçilsin beklenen dönüş %96'dır.
export const CRASH_DONUS = 0.96
export const CRASH_EN_AZ = 1.01
export const CRASH_EN_COK = 1000
export const CRASH_UZAY = 1_000_000

/** "2", "2.5", "2,5x" gibi hedefleri okur; sınır dışıysa null. */
export function crashHedefCoz(arg) {
  const a = String(arg ?? '').trim().toLowerCase().replace(',', '.').replace(/x$/, '')
  if (!/^\d+(\.\d{1,2})?$/.test(a)) return null
  const h = Number(a)
  return h >= CRASH_EN_AZ && h <= CRASH_EN_COK ? h : null
}

/**
 * Patlama noktası, iki basamağa aşağı yuvarlanmış; en az 1.00.
 * `taban` verilirse nokta en az o olur (P(X ≥ x) = taban / x), sahibin turu içindir.
 */
export function crashNoktasi(rnd = zar, taban = 0) {
  const u = (rnd(CRASH_UZAY) + 1) / CRASH_UZAY
  if (taban) return Math.floor((taban / u) * 100) / 100
  return Math.max(1, Math.floor((CRASH_DONUS / u) * 100) / 100)
}

export function crashUc(hedef, rnd = zar, taban = 0) {
  const nokta = crashNoktasi(rnd, taban)
  return { nokta, hedef, carpan: nokta >= hedef ? hedef : 0 }
}

// --- Barbut: karar veren zar gelene kadar iki zar atılır ---
// 3-3, 5-5, 6-6 ve 6-5 kazandırır; 1-1, 2-2, 4-4 ve 1-2 kaybettirir; başka her zar boştur, yeniden atılır.
// Karar veren zarların beklenen dönüşü ~%97; değişirse test/barbut.test.js yakalar.
export const BARBUT = [
  { zar: [6, 6], carpan: 3, agirlik: 1 },
  { zar: [5, 5], carpan: 2, agirlik: 1 },
  { zar: [3, 3], carpan: 2, agirlik: 1 },
  { zar: [6, 5], carpan: 1.35, agirlik: 2 },
  { zar: [4, 4], carpan: 0, agirlik: 1 },
  { zar: [2, 2], carpan: 0, agirlik: 1 },
  { zar: [1, 1], carpan: 0, agirlik: 1 },
  { zar: [1, 2], carpan: 0, agirlik: 2 },
]
/** Boş atış en çok bu kadar gösterilir: karar veren zar zaten bağımsız olduğu için olasılık değişmez. */
export const BARBUT_BOS = 4
const BARBUT_TOPLAM = BARBUT.reduce((a, x) => a + x.agirlik, 0)
const barbutTanimi = ([a, b]) => BARBUT.find(({ zar: [x, y] }) => (x === a && y === b) || (x === b && y === a)) ?? null

/** @returns {{ atislar: [number, number][], carpan: number }} son atış karar verendir */
export function barbutAt(rnd = zar) {
  const atislar = []
  while (atislar.length < BARBUT_BOS) {
    const at = [rnd(6) + 1, rnd(6) + 1]
    atislar.push(at)
    const son = barbutTanimi(at)
    if (son) return { atislar, carpan: son.carpan }
  }
  let r = rnd(BARBUT_TOPLAM)
  const son = BARBUT.find((x) => (r -= x.agirlik) < 0)
  atislar.push([...son.zar])
  return { atislar, carpan: son.carpan }
}
