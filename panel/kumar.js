import { randomUUID } from 'node:crypto'
// Panelde oynanan kumar. XP yazımı WhatsApp'takiyle aynı yoldan geçer (`bahisOyna`, `xpCek`,
// `kumarOde`): 500 XP şartı, karne ve hazine ortaktır. Panelde kumar yasağı yoktur (bot sahibinin
// kararı): iflas, hapis ve günlük tavan yalnızca WhatsApp komutlarını kapatır, panel kazancı tavana yazılmaz.
// Çok adımlı oyunların eli yalnızca panelin belleğindedir: panel yeniden başlarsa yarım
// eldeki bahis yanar (WhatsApp'taki gibi). Gruptaki oyun yuvasını tutmaz.
import logger from '../lib/logger.js'
import {
  barbutAt, crashHedefCoz, crashUc, CRASH_EN_AZ, CRASH_EN_COK, degerAdi, kaziCevir, kumarEngeli, miktarCoz, plinkoAt,
  coinAdetCoz, plinkoRiskCoz, ruletCevir, ruletSecimCoz, sahipKurtarir, sahipSansi, sahipSekerSansi, sansliCevir, slotCevir, tuzakTasi, yaziTura, yuzCoz,
} from '../lib/kumar.js'
import { sansliMi } from '../lib/sahipSans.js'
import { REBORN_CRASH_SANSI } from '../lib/reborn.js'
import { BONUS_FIYATI, sekerCevir } from '../lib/seker.js'
import { BONUS_FIYATI as YILDIRIM_BONUS, yildirimCevir } from '../lib/yildirim.js'
import { AZAMI_KAT as ZINCIR_TAVAN, BOYUT, GIRIS_TABAN, hamleYap, ipucu, kodla, komsuMu, PAKETLER, paketCoz, SAHIP_SANS, tahtaKur } from '../lib/zincir.js'
import { miktarlariCoz } from '../lib/sayi.js'
import { getDb } from '../lib/db.js'
import { mulkAnlik } from '../lib/ayarlar.js'
import { bahisOyna, botHesabiMi, botHesabiniTani, coinCek, coinDurumu, coinFiyatKatiOku, coinOde, getStats, girisliCek, girisUcreti, kumarOde, mulkListesi, rebornSansiVar, sonReborn, varlikBahsi, xpCek } from '../lib/stats.js'
import { MULKLER } from '../lib/mulk.js'
import { desteKur, elDegeri, odemeCarpani } from '../games/blackjack.js'
import { KUTU, mayinCarpani, mayinKur } from '../games/mayin.js'
import { penaltiCarpani, SUT, sutCek, YONLER } from '../games/penalti.js'
import { KAT, kuleCarpani, kuleKur, ZORLUK, zorlukCoz } from '../games/kule.js'
import { HILO_TAVAN, hiloCarpani, hiloTuttu, kartCek, kartYaz } from '../games/hilo.js'
import { komutKapali } from '../lib/komutKilit.js'
import { DONUK_MESAJI, paraDonukMu } from '../lib/paraTavani.js'
import { t, YEREL } from '../lib/dil.js'

// Yönetim panelinden bakıma alınan oyun (Faz 91).
const BAKIMDA = t('🔧 Bu oyun şu an bakımda.', '🔧 This game is under maintenance right now.')

export const SURE_MS = 3 * 60_000
const binlik = new Intl.NumberFormat(YEREL)
// Form iki kez gönderilirse ya da tuşa basılı tutulursa aynı el iki kez oynanmasın.
const ARALIK_MS = 700
// Şeker Zinciri'nde hamleler peş peşe gelir; tarayıcı zaten animasyon bitmeden yenisini göndermez.
const ZINCIR_ARALIK_MS = 250

const dogalMi = (el) => el.length === 2 && elDegeri(el) === 21
const kartMetni = (k) => `${k.deger}${k.renk}`
const kartPuani = (k) => (k.deger === 'A' ? 11 : ['J', 'Q', 'K'].includes(k.deger) ? 10 : Number(k.deger))

/**
 * Tek blackjack elinin ödemesi. Bölünen elde 21 doğal blackjack sayılmaz, 2x öder (masa kuralı).
 * Teslim bahsin yarısını geri verir.
 */
export function bjElOdemesi(h, krupiye, bolundu) {
  if (h.teslim) return Math.floor(h.bahis / 2)
  if (!bolundu) return Math.floor(h.bahis * odemeCarpani(h.kartlar, krupiye))
  const o = elDegeri(h.kartlar)
  const kd = elDegeri(krupiye)
  if (o > 21 || dogalMi(krupiye)) return 0
  if (kd > 21 || o > kd) return h.bahis * 2
  return o === kd ? h.bahis : 0
}

/** Bölme: aynı puanlı iki kart (10, J, Q, K birbirine eşittir), el başına bir kez. */
export const bjBolunebilir = (el) =>
  el.eller.length === 1 && el.eller[0].kartlar.length === 2 && kartPuani(el.eller[0].kartlar[0]) === kartPuani(el.eller[0].kartlar[1])

/** Tek adımlı oyunlar: `secim` formdan gelir, `cevir` bahisOyna'ya verilir. */
export const TEK_OYUNLAR = {
  bahis: {
    ad: t('Yazı-tura', 'Coin flip'), ikon: '🪙',
    hazirla: (secim) => {
      const yuz = yuzCoz(secim)
      return yuz ? { cevir: () => ({ ...yaziTura(yuz), secim: yuz }) } : { hata: t('Yazı ya da tura seç.', 'Pick heads or tails.') }
    },
  },
  // Yalnızca panelde (bot sahibinin isteği): animasyonsuz WhatsApp'ta tadı çıkmaz. `kat`: bonus satın almada
  // ödenen, bahsin katıdır; çarpan zaten bu kata bölünmüş gelir.
  şeker: {
    ad: t('Şeker Fırtınası', 'Sugar Storm'), ikon: '🍬',
    hazirla: (secim) => (secim === 'bonus'
      ? { cevir: () => sekerCevir(undefined, { bonus: true }), kat: BONUS_FIYATI }
      : { cevir: () => sekerCevir() }),
  },
  // Şeker Fırtınası'nın kardeşi (bot sahibinin isteği): kombo yerine yıldırım küreleri çarpar. Yalnızca panelde.
  yıldırım: {
    ad: t('Yıldırım Kalesi', 'Thunder Castle'), ikon: '⚡',
    hazirla: (secim) => (secim === 'bonus'
      ? { cevir: () => yildirimCevir(undefined, { bonus: true }), kat: YILDIRIM_BONUS }
      : { cevir: () => yildirimCevir() }),
  },
  slot: { ad: 'Slot', ikon: '🎰', hazirla: () => ({ cevir: () => slotCevir() }) },
  rulet: {
    ad: t('Rulet', 'Roulette'), ikon: '🎡',
    hazirla: (secim) => {
      const s = ruletSecimCoz(secim)
      return s ? { cevir: () => ({ ...ruletCevir(s), secim: s }) } : { hata: t('Renk, tek/çift ya da 0-36 arası sayı seç.', 'Pick a colour, odd/even or a number from 0 to 36.') }
    },
  },
  barbut: { ad: 'Barbut', ikon: '🎲', hazirla: () => ({ cevir: () => barbutAt() }) },
  kazı: { ad: t('Kazı kazan', 'Scratch card'), ikon: '🎟️', hazirla: () => ({ cevir: () => kaziCevir() }) },
  plinko: {
    ad: 'Plinko', ikon: '🔻',
    hazirla: (secim) => {
      const risk = plinkoRiskCoz(secim)
      return risk ? { cevir: () => ({ ...plinkoAt(risk), risk }) } : { hata: t('Risk: düşük, orta ya da yüksek.', 'Risk: low, medium or high.') }
    },
  },
  crash: {
    ad: 'Crash', ikon: '🚀',
    hazirla: (secim) => {
      const hedef = crashHedefCoz(secim)
      return hedef ? { cevir: () => crashUc(hedef) } : { hata: t(`Hedef çarpan ${CRASH_EN_AZ}-${CRASH_EN_COK} arası olmalı.`, `The target multiplier must be between ${CRASH_EN_AZ} and ${CRASH_EN_COK}.`) }
    },
  },
}

/** Coinle de oynanan çok adımlı oyunlar (Faz 108). Şeker Zinciri'nin giriş ücreti XP'dir, coin almaz. */
export const COIN_COK = new Set(['blackjack', 'mayın', 'kule', 'hilo', 'penaltı'])

export const COK_OYUNLAR = {
  blackjack: { ad: 'Blackjack', ikon: '🃏' },
  mayın: { ad: t('Mayın', 'Mines'), ikon: '💣' },
  kule: { ad: t('Kule', 'Tower'), ikon: '🐉' },
  hilo: { ad: 'Hi-lo', ikon: '🂠' },
  penaltı: { ad: t('Penaltı', 'Penalties'), ikon: '⚽' },
  // Yalnızca panelde: bahsin yanında giriş ücreti alınır, o doğrudan hazineye gider (bot sahibinin kararı).
  zincir: { ad: t('Şeker Zinciri', 'Candy Chain'), ikon: '🍭' },
}

/** Paketin giriş ücreti (kurla büyür, paketin katıyla çarpılır). */
export const zincirGirisi = (chat, paket) => girisUcreti(chat, Math.round(GIRIS_TABAN * paket.kat))

/** Tarayıcıya giden hamle adımları, kısaltılmış. */
const zincirAdimlari = (adimlar) => adimlar.map((a) => ({
  s: a.sil, o: a.olusan.map(([i, oz, r]) => [i, oz, r]), e: a.etkin, c: a.carpan, k: a.kazanc, t: kodla(a.tahta),
}))

/**
 * Kayıp ve kazanç hazineye (bot hesabına) yazılır; panel WhatsApp'a bağlanmadığı için
 * bot kimliğini botun yazdığı `ayar` kaydından öğrenir. Kayıt yoksa kumar kapalıdır.
 */
export function hazineyiTani() {
  const jid = getDb()?.prepare("SELECT deger FROM ayar WHERE anahtar = 'bot_jid'").get()?.deger
  if (jid && !botHesabiMi(jid)) botHesabiniTani({ id: jid })
  return Boolean(jid)
}
const birimAdi = (el) => (el.coin ? t('coinin', 'coins') : t('XP\'n', 'XP'))

/** Lobideki şerit: grubun en büyük tek el kazançları (`.kumarkarnem`'deki "en büyük vurgun"). Bot yoktur. */
export function buyukVurgunlar(chat, adet = 12) {
  try {
    const db = getDb()
    if (!db) return []
    const bot = db.prepare("SELECT deger FROM ayar WHERE anahtar = 'bot_jid'").get()?.deger ?? ''
    return db.prepare(`
      SELECT k.oyun, k.en_buyuk AS kazanc, COALESCE(i.ad, 'Oyuncu') AS ad
      FROM kumar_oyun k LEFT JOIN isimler i ON i.user_jid = k.user_jid
      WHERE k.chat_jid = ? AND k.user_jid != ? AND k.en_buyuk > 0
      ORDER BY k.en_buyuk DESC LIMIT ?`).all(chat, bot, adet)
  } catch (err) {
    logger.error({ err, chat }, t('Büyük vurgunlar okunamadı', 'Could not read big wins'))
    return []
  }
}

export const HAZINE_YOK = t('Kumarhane kapalı: bot henüz hiç bağlanmadı.', 'The casino is closed: the bot has never connected yet.')

/** "50 milyon", "50m", "hepsi" → miktarCoz'un okuyacağı tek kelime. */
export function miktarMetni(ham) {
  const kelimeler = String(ham ?? '').trim().split(/\s+/).filter(Boolean)
  return kelimeler.length ? miktarlariCoz(kelimeler).join('') : ''
}

/** Net kazanç bahsin bu katına ulaşınca "büyük kazanç" sayılır, akışta paylaşılabilir (Faz 72). */
export const VURGUN_KAT = 4

/** `deste`: testte sabit deste vermek içindir; kartlar dizinin sonundan çekilir. */
export function kumarMotoru({ saat = Date.now, zamanlayici = setTimeout, temizle = clearTimeout, deste = desteKur } = {}) {
  const eller = new Map() // anahtar → çok adımlı oyunun durumu
  const sonuclar = new Map() // anahtar → son sonuç, bir kez gösterilir
  const sonIslem = new Map()

  // Son büyük kazanç: akışta yalnızca sunucunun gördüğü kazanç paylaşılır, sayfadan gelen rakam değil.
  const vurgunlar = new Map()
  const anahtar = (h) => `${h.chat}|${h.user}`
  const sahipMi = (h) => sansliMi(h.user, h.numara, h.lid)
  const vurgunNotu = (k, s) => {
    if (!s.birim && s.fark > 0 && s.bahis && s.fark >= s.bahis * VURGUN_KAT) {
      vurgunlar.set(k, { oyun: s.oyun, bahis: s.bahis, kazanc: s.fark, carpan: Math.floor(((s.bahis + s.fark) / s.bahis) * 100) / 100, zaman: saat() })
    }
  }
  const sonucYaz = (k, sonuc) => {
    vurgunNotu(k, sonuc)
    sonuclar.set(k, sonuc)
  }

  function hizKontrol(k, aralik = ARALIK_MS) {
    const simdi = saat()
    if (simdi - (sonIslem.get(k) ?? 0) < aralik) return false
    sonIslem.set(k, simdi)
    return true
  }

  /** Coinli elin adedi (Faz 108). 500 XP şartı aranmaz, tek adımlı coin bahsinde de aranmıyor. */
  function coinGirisi(h, miktarHam) {
    if (!hazineyiTani()) return { hata: HAZINE_YOK }
    const cozum = coinAdetCoz(miktarMetni(miktarHam), coinDurumu(h.chat, h.user).bakiye)
    if (cozum.hata) return { hata: cozum.hata.replace(/`/g, '') }
    return { miktar: cozum.adet }
  }

  /** Bakiye ve miktar; oynanamıyorsa `hata`. */
  function giris(h, miktarHam) {
    if (!hazineyiTani()) return { hata: HAZINE_YOK }
    const { xp } = getStats(h.chat, h.user)
    const engel = kumarEngeli(xp)
    if (engel) return { hata: engel }
    const cozum = miktarCoz(miktarMetni(miktarHam), xp)
    if (cozum.hata) return { hata: cozum.hata.replace(/`/g, '') }
    return { miktar: cozum.miktar }
  }

  function tekOyna(h, { oyun, miktar, secim, para = '' }) {
    const k = anahtar(h)
    // Form aynı bahis ve seçimle yeniden çizilsin diye sonuç (hata dahil) yazılanı taşır.
    const sonucYaz = (anahtarAdi, sonuc) => {
      vurgunNotu(anahtarAdi, sonuc)
      sonuclar.set(anahtarAdi, { yazilan: String(miktar ?? ''), secim: String(secim ?? ''), para: String(para ?? ''), ...sonuc })
    }
    const tanim = Object.hasOwn(TEK_OYUNLAR, oyun) ? TEK_OYUNLAR[oyun] : null
    if (!tanim) return sonucYaz(k, { hata: t('Böyle bir oyun yok.', 'No such game.') })
    if (!hizKontrol(k)) return
    if (komutKapali(h.chat, `panel:${oyun}`)) return sonucYaz(k, { oyun, hata: BAKIMDA })
    // Donmuş ekonomide yeni el açılmaz (Faz 105).
    if (paraDonukMu(h.chat)) return sonucYaz(k, { oyun, hata: DONUK_MESAJI() })
    if (eller.has(k)) return sonucYaz(k, { oyun, hata: t('Önce açık elini bitir.', 'Finish your open hand first.') })

    const hazir = tanim.hazirla(secim)
    if (hazir.hata) return sonucYaz(k, { oyun, hata: hazir.hata })
    if (para && para !== 'xp') return varlikOyna(h, k, { oyun, miktar, para, hazir }, sonucYaz)
    const g = giris(h, miktar)
    if (g.hata) return sonucYaz(k, { oyun, hata: g.hata })

    // Reborn'dan sonraki gizli şans WhatsApp'taki `.crash` ile aynıdır, sayfada görünmez (lib/reborn.js).
    let cevir = oyun === 'crash' && rebornSansiVar(h.chat, saat()) ? sansliCevir(hazir.cevir, REBORN_CRASH_SANSI) : hazir.cevir
    // Sahibin gizli şansı (`.şans`), WhatsApp'takiyle aynı; şekerde daha güçlü. Sayfada görünmez.
    if (sahipMi(h)) cevir = oyun === 'şeker' || oyun === 'yıldırım' ? sahipSekerSansi(cevir) : sahipSansi(cevir)
    const bahis = g.miktar * (hazir.kat ?? 1)
    const s = bahisOyna({ at: saat(), chatJid: h.chat, userJid: h.user, miktar: bahis, cevir, oyun, tavansiz: true })
    if (!s) return sonucYaz(k, { oyun, hata: t('Kumarhane şu an kapalı, sonra dene.', 'The casino is closed right now, try later.') })
    if (s.yetersiz) return sonucYaz(k, { oyun, hata: hazir.kat ? t(`Bonus ${binlik.format(bahis)} XP tutar (bahsin ${hazir.kat} katı).`, `The bonus costs ${binlik.format(bahis)} XP (${hazir.kat}x the bet).`) : t('O kadar XP\'n yok.', "You don't have that much XP.") })
    sonucYaz(k, { oyun, bahis, taban: g.miktar, sonuc: s.sonuc, once: s.once, xp: s.xp, fark: s.fark, kesilen: s.kesilen })
  }

  /**
   * Coin ya da mülkle tek adımlı oyun (Faz 106). `para`: 'coin' ya da mülk kodu. Bonus satın almada coin
   * adedi bonusun katıyla çarpılır; mülkle bonus alınmaz. Sahip şansı ve reborn şansı XP oyunundaki gibi işler.
   */
  function varlikOyna(h, k, { oyun, miktar, para, hazir }, sonucYaz) {
    if (!hazineyiTani()) return sonucYaz(k, { oyun, hata: HAZINE_YOK })
    const mulk = para === 'coin' ? null : MULKLER.find((m) => m.kod === para)
    if (para !== 'coin' && !mulk) return sonucYaz(k, { oyun, hata: t('Böyle bir mülk yok.', 'No such property.') })
    if (mulk && hazir.kat) return sonucYaz(k, { oyun, hata: t('Bonus mülkle alınmaz, coin ya da XP seç.', 'The bonus cannot be bought with property, pick coins or XP.') })
    let adet = 0
    if (!mulk) {
      const cozum = coinAdetCoz(miktarMetni(miktar), coinDurumu(h.chat, h.user).bakiye)
      if (cozum.hata) return sonucYaz(k, { oyun, hata: cozum.hata.replace(/`/g, '') })
      adet = cozum.adet * (hazir.kat ?? 1)
    }
    let cevir = oyun === 'crash' && rebornSansiVar(h.chat, saat()) ? sansliCevir(hazir.cevir, REBORN_CRASH_SANSI) : hazir.cevir
    if (sahipMi(h)) cevir = oyun === 'şeker' || oyun === 'yıldırım' ? sahipSekerSansi(cevir) : sahipSansi(cevir)
    const s = varlikBahsi({ at: saat(), chatJid: h.chat, userJid: h.user, tur: mulk ? 'mulk' : 'coin', adet, mulk, cevir, oyun })
    if (!s) return sonucYaz(k, { oyun, hata: t('Kumarhane şu an kapalı, sonra dene.', 'The casino is closed right now, try later.') })
    if (s.yetersiz) return sonucYaz(k, { oyun, hata: hazir.kat ? t(`Bonus ${binlik.format(adet)} coin tutar.`, `The bonus costs ${binlik.format(adet)} coins.`) : t('O kadar coinin yok.', "You don't have that many coins.") })
    if (s.yok) return sonucYaz(k, { oyun, hata: t('O mülk sende yok.', "You don't own that property.") })
    const { xp } = getStats(h.chat, h.user)
    // Şeker ve yıldırım animasyonu tabanı bahis sayar: varlıkta bu coin cinsinden bahistir.
    sonucYaz(k, { oyun, varlik: s, sonuc: s.sonuc, taban: mulk ? s.deger : adet / (hazir.kat ?? 1), once: xp, xp, fark: 0 })
  }

  /** Eli kapatır, ödemeyi yazar, sonucu bırakır. */
  function kapat(k, el, odeme, sebep = '') {
    if (el.bitti) return
    el.bitti = true
    temizle(el.zaman)
    eller.delete(k)
    // El reborn'dan önce açıldıysa bahis eski paradır: ödenseydi sıfırlanan ekonomiye eski rakam girerdi.
    if ((sonReborn(el.chat)?.no ?? 0) !== el.reborn) return sonucYaz(k, { oyun: el.oyun, hata: t('Reborn geldi, açık elin kapandı.', 'Reborn happened, your open hand was closed.') })
    if (el.coin) {
      // Coin eli: karşı taraf botun coinidir, karne ve tavan XP üzerinden olduğu için işlemez (Faz 106 gibi).
      const c = coinOde({ sonucId: el.sonucId, now: saat(), chatJid: el.chat, userJid: el.user, bahis: el.bahis, odeme })
      if (!c) {
        logger.error({ chat: el.chat, oyun: el.oyun }, t('Panel coin ödemesi yazılamadı', 'Could not write panel coin payout'))
        return sonucYaz(k, { oyun: el.oyun, hata: t('Sonuç yazılamadı.', 'The result could not be saved.'), el: gorunum(el, true) })
      }
      return sonucYaz(k, { oyun: el.oyun, bahis: el.bahis, taban: el.taban, para: 'coin', birim: 'coin', sebep, el: gorunum(el, true), once: c.once, xp: c.bakiye, fark: c.fark })
    }
    const s = kumarOde({ sonucId: el.sonucId, now: saat(), giris: el.giris, oyun: el.oyun, chatJid: el.chat, userJid: el.user, bahis: el.bahis, odeme, tavansiz: true })
    if (!s) {
      logger.error({ chat: el.chat, oyun: el.oyun }, t('Panel kumar ödemesi yazılamadı', 'Could not write panel gambling payout'))
      return sonucYaz(k, { oyun: el.oyun, hata: t('Sonuç yazılamadı.', 'The result could not be saved.'), el: gorunum(el, true) })
    }
    sonucYaz(k, { oyun: el.oyun, bahis: el.bahis, taban: el.taban, sebep, el: gorunum(el, true), once: s.xp - s.fark, xp: s.xp, fark: s.fark, kesilen: s.kesilen })
  }

  function nakitCek(k, el, sebep) {
    if (el.oyun === 'zincir') return kapat(k, el, Math.floor(el.taban * el.kazanc), sebep)
    const c = el.oyun === 'mayın' ? mayinCarpani(el.acilanlar.length)
      : el.oyun === 'kule' ? kuleCarpani(el.zorluk, el.secimler.length)
        : el.oyun === 'penaltı' ? penaltiCarpani(el.atislar.length)
          : Math.floor(el.carpan * 100) / 100
    kapat(k, el, Math.floor(el.bahis * c), `${sebep} (${c}x)`)
  }

  /** Bütün elleri kapatır: krupiye çeker, eller ve sigorta ödenir. Açık kalan el "dur" sayılır. */
  function blackjackBitir(k, el, sebep) {
    el.sigortaSor = false
    const bolundu = el.eller.length > 1
    const bekleyen = el.eller.some((h) => !h.teslim && elDegeri(h.kartlar) <= 21 && (bolundu || !dogalMi(h.kartlar)))
    if (bekleyen) while (elDegeri(el.krupiye) < 17) el.krupiye.push(el.deste.pop())
    const eller = el.eller.reduce((a, h) => a + bjElOdemesi(h, el.krupiye, bolundu), 0)
    // Sigorta 2'ye 1 öder: krupiye blackjack yaptıysa sigorta parası üç katıyla döner.
    const sigorta = el.sigorta && dogalMi(el.krupiye) ? el.sigorta * 3 : 0
    kapat(k, el, eller + sigorta, sebep)
  }

  /** Çift, böl ve sigorta için cüzdandan ek bahis alır; yetmezse `false`. */
  function ekBahis(el, miktar) {
    const cekim = el.coin ? coinCek({ chatJid: el.chat, userJid: el.user, adet: miktar }) : xpCek({ chatJid: el.chat, userJid: el.user, miktar })
    if (!cekim || cekim.yetersiz) return false
    el.bahis += miktar
    return true
  }

  /** Sıradaki açık ele geçer; kalmadıysa krupiye oynar. */
  function bjIlerle(k, el, sebep = '') {
    const sira = el.eller.findIndex((h) => !h.bitti)
    if (sira === -1) return blackjackBitir(k, el, sebep)
    el.aktif = sira
    return sureKur(k, el)
  }

  /** Oyuncuya kart verir; sahibin şansı açıksa 21'i geçtiren kart bazen geri alınıp yenisi çekilir. */
  function bjKartVer(el, h) {
    h.kartlar.push(el.deste.pop())
    if (elDegeri(h.kartlar) > 21 && el.sansli && sahipKurtarir()) h.kartlar[h.kartlar.length - 1] = el.deste.pop()
  }

  function blackjackHamle(k, el, secim, uyar) {
    const h = el.eller[el.aktif]

    if (el.sigortaSor) {
      if (secim === 'sigorta') {
        const tutar = Math.floor(el.taban / 2)
        if (!tutar || !ekBahis(el, tutar)) return uyar(t(`Sigorta için ${birimAdi(el)} yetmiyor.`, `You don't have enough ${birimAdi(el)} for insurance.`))
        el.sigorta = tutar
      } else if (secim !== 'devam') return uyar(t('Sigorta al ya da sigortasız devam et.', 'Take insurance or continue without it.'))
      el.sigortaSor = false
      if (dogalMi(el.krupiye)) return blackjackBitir(k, el, t('🂡 Krupiyenin blackjack\'i çıktı.', '🂡 The dealer has blackjack.'))
      if (dogalMi(h.kartlar)) return blackjackBitir(k, el, '🎉 Blackjack!')
      return sureKur(k, el)
    }

    if (secim === 'dur') {
      h.bitti = true
      return bjIlerle(k, el)
    }
    if (secim === 'kart') {
      bjKartVer(el, h)
      const deger = elDegeri(h.kartlar)
      if (deger < 21) return sureKur(k, el)
      h.bitti = true
      return bjIlerle(k, el, deger > 21 && el.eller.length === 1 ? t('💥 21\'i geçtin!', '💥 Bust!') : '')
    }
    if (secim === 'çift') {
      if (h.kartlar.length !== 2) return uyar(t('Çift yalnızca ilk iki kartla yapılır.', 'You can only double on your first two cards.'))
      if (!ekBahis(el, h.bahis)) return uyar(t(`Çift için ${birimAdi(el)} yetmiyor.`, `You don't have enough ${birimAdi(el)} to double.`))
      h.bahis *= 2
      h.cift = true
      bjKartVer(el, h)
      h.bitti = true
      return bjIlerle(k, el, elDegeri(h.kartlar) > 21 && el.eller.length === 1 ? t('💥 Çift bastın, 21\'i geçtin!', '💥 You doubled and bust!') : '')
    }
    if (secim === 'böl') {
      if (!bjBolunebilir(el)) return uyar(t('Yalnızca aynı değerde iki kart bölünür, bir kez.', 'Only two cards of the same value can be split, once.'))
      if (!ekBahis(el, h.bahis)) return uyar(t(`Bölmek için ${birimAdi(el)} yetmiyor.`, `You don't have enough ${birimAdi(el)} to split.`))
      // Bölünen aslara birer kart verilir ve eller kapanır (masa kuralı).
      const as = h.kartlar[0].deger === 'A'
      el.eller = h.kartlar.map((kart) => {
        const kartlar = [kart, el.deste.pop()]
        return { kartlar, bahis: h.bahis, bitti: as || elDegeri(kartlar) === 21 }
      })
      return bjIlerle(k, el)
    }
    if (secim === 'teslim') {
      if (el.eller.length > 1 || h.kartlar.length !== 2) return uyar(t('Teslim yalnızca ilk hamlede olur.', 'You can only surrender on your first move.'))
      h.teslim = true
      h.bitti = true
      return blackjackBitir(k, el, t('🏳️ Teslim oldun, bahsin yarısı geri döndü.', '🏳️ You surrendered, half your bet came back.'))
    }
    return uyar(t('Kart, dur, çift, böl ya da teslim.', 'Hit, stand, double, split or surrender.'))
  }

  // Süre dolunca el WhatsApp'taki gibi kapanır: blackjack `dur`, ötekiler `çek` sayılır.
  function sureDoldu(k, el) {
    if (el.bitti) return
    if (el.oyun === 'blackjack') blackjackBitir(k, el, t('⏱️ Süre doldu, el "dur" sayıldı.', '⏱️ Time is up, the hand was treated as "stand".'))
    else nakitCek(k, el, el.oyun === 'zincir' ? t('⏱️ Süre doldu, kalan hamleler yandı, kazanç ödendi', '⏱️ Time is up, the remaining moves were lost and the winnings paid') : t('⏱️ Süre doldu, kazanç çekildi', '⏱️ Time is up, the winnings were cashed out'))
  }

  function sureKur(k, el) {
    temizle(el.zaman)
    el.zaman = zamanlayici(() => sureDoldu(k, el), SURE_MS)
    el.zaman?.unref?.()
    el.bitis = saat() + SURE_MS
  }

  function basla(h, { oyun, miktar, secim, para = '' }) {
    const k = anahtar(h)
    if (!Object.hasOwn(COK_OYUNLAR, oyun)) return sonucYaz(k, { hata: t('Böyle bir oyun yok.', 'No such game.') })
    // Çok adımlı el XP ya da coinledir (Faz 108); mülk ve coinli zincir sessizce XP'ye dönmesin diye reddedilir.
    const coinle = para === 'coin'
    if (para && para !== 'xp' && !(coinle && COIN_COK.has(oyun))) {
      return sonucYaz(k, { oyun, hata: coinle ? t('Şeker Zinciri yalnızca XP ile oynanır.', 'Candy Chain is played with XP only.') : t('Mülkle yalnızca tek elde biten oyunlar oynanır; burada XP ya da coin seç.', 'Property only works in single-round games; pick XP or coins here.') })
    }
    if (!hizKontrol(k)) return
    if (komutKapali(h.chat, `panel:${oyun}`)) return sonucYaz(k, { oyun, hata: BAKIMDA })
    // Donmuş ekonomide yeni el açılmaz (Faz 105).
    if (paraDonukMu(h.chat)) return sonucYaz(k, { oyun, hata: DONUK_MESAJI() })
    if (eller.has(k)) return sonucYaz(k, { oyun, hata: t('Önce açık elini bitir.', 'Finish your open hand first.') })

    const zorluk = oyun === 'kule' ? zorlukCoz(secim) : null
    if (oyun === 'kule' && !zorluk) return sonucYaz(k, { oyun, hata: 'Zorluk: kolay, orta ya da zor.' })
    const paket = oyun === 'zincir' ? paketCoz(secim) : null
    if (oyun === 'zincir' && !paket) return sonucYaz(k, { oyun, hata: t(`Paket seç: ${Object.keys(PAKETLER).join(', ')} hamle.`, `Pick a pack: ${Object.keys(PAKETLER).join(', ')} moves.`) })
    const g = coinle ? coinGirisi(h, miktar) : giris(h, miktar)
    if (g.hata) return sonucYaz(k, { oyun, hata: g.hata })

    // Şeker Zinciri: paketin fiyatı bahsin katıdır, giriş ücreti ayrıca alınıp hazineye yatar.
    const bahis = paket ? Math.floor(g.miktar * paket.kat) : g.miktar
    const girisXp = paket ? zincirGirisi(h.chat, paket) : 0
    const cekim = paket
      ? girisliCek({ chatJid: h.chat, userJid: h.user, miktar: bahis, giris: girisXp, now: saat() })
      : coinle ? coinCek({ chatJid: h.chat, userJid: h.user, adet: g.miktar }) : xpCek({ chatJid: h.chat, userJid: h.user, miktar: g.miktar })
    if (!cekim) return sonucYaz(k, { oyun, hata: t('Masa şu an kapalı, sonra dene.', 'The table is closed right now, try later.') })
    if (cekim.yetersiz) {
      return sonucYaz(k, { oyun, hata: paket ? t(`${paket.hamle} hamle ${binlik.format(bahis)} XP, giriş ${binlik.format(girisXp)} XP: toplam ${binlik.format(bahis + girisXp)} XP gerekiyor.`, `${paket.hamle} moves ${binlik.format(bahis)} XP, entry ${binlik.format(girisXp)} XP: you need ${binlik.format(bahis + girisXp)} XP in total.`) : coinle ? t('O kadar coinin yok.', "You don't have that many coins.") : t('O kadar XP\'n yok.', "You don't have that much XP.") })
    }

    const el = { sonucId: randomUUID(), oyun, chat: h.chat, user: h.user, bahis, coin: coinle, bitti: false, uyari: '', reborn: sonReborn(h.chat)?.no ?? 0, sansli: sahipMi(h) }
    if (oyun === 'zincir') {
      el.taban = g.miktar
      el.giris = girisXp
      el.paket = paket.hamle
      el.kalan = paket.hamle
      el.kazanc = 0
      el.enBuyuk = 0
      el.secili = null
      el.tahta = tahtaKur()
    } else if (oyun === 'blackjack') {
      el.deste = deste()
      el.taban = g.miktar
      el.eller = [{ kartlar: [el.deste.pop(), el.deste.pop()], bahis: g.miktar, bitti: false }]
      el.krupiye = [el.deste.pop(), el.deste.pop()]
      el.aktif = 0
      el.sigorta = 0
      // Krupiyenin açık kartı as ise önce sigorta sorulur, sonra kapalı karta bakılır.
      el.sigortaSor = el.krupiye[0].deger === 'A'
    } else if (oyun === 'mayın') {
      el.mayinlar = mayinKur()
      el.acilanlar = []
    } else if (oyun === 'kule') {
      el.zorluk = zorluk
      el.ejderhalar = kuleKur(zorluk)
      el.secimler = []
    } else if (oyun === 'penaltı') {
      el.atislar = []
    } else {
      el.kart = kartCek()
      el.carpan = 1
      el.gecmis = [kartYaz(el.kart)]
    }
    eller.set(k, el)
    sureKur(k, el)
    if (oyun === 'blackjack' && !el.sigortaSor) {
      // Krupiye kapalı karta bakar: blackjack'i varsa el hemen biter, çift ve böl parası yanmaz.
      if (dogalMi(el.krupiye)) blackjackBitir(k, el, t('🂡 Krupiyenin blackjack\'i çıktı.', '🂡 The dealer has blackjack.'))
      else if (dogalMi(el.eller[0].kartlar)) blackjackBitir(k, el, '🎉 Blackjack!')
    }
  }

  function hamle(h, { hamle: ham, oyun = '' }) {
    const k = anahtar(h)
    const el = eller.get(k)
    // Şeker Zinciri yolu yalnızca zincir elini oynatır; başka oyunun eli açıksa ona dokunmaz.
    if (el && oyun && el.oyun !== oyun) return { hata: t('Açık başka bir elin var.', 'You have another open hand.'), bitti: true }
    if (!el) {
      sonucYaz(k, { hata: t('Açık elin yok, süresi dolmuş olabilir.', 'You have no open hand, it may have expired.') })
      return { hata: t('Açık elin yok, süresi dolmuş olabilir.', 'You have no open hand, it may have expired.'), bitti: true }
    }
    if (!hizKontrol(k, el.oyun === 'zincir' ? ZINCIR_ARALIK_MS : ARALIK_MS)) return { bekle: true }
    const secim = String(ham ?? '')
    el.uyari = ''
    const uyar = (metin) => {
      el.uyari = metin
    }

    if (el.oyun === 'blackjack') return blackjackHamle(k, el, secim, uyar)
    if (el.oyun === 'zincir') return zincirHamle(k, el, secim, uyar)

    if (secim === 'çek') return nakitCek(k, el, t('💰 Parayı çektin', '💰 You cashed out'))

    if (el.oyun === 'mayın') {
      const n = /^\d{1,2}$/.test(secim) ? Number(secim) : 0
      if (n < 1 || n > KUTU || el.acilanlar.includes(n)) return uyar(t('Açılmamış bir kutu seç.', 'Pick an unopened tile.'))
      if (el.mayinlar.has(n) && el.sansli && sahipKurtarir()) tuzakTasi(el.mayinlar, n, KUTU, el.acilanlar)
      el.acilanlar.push(n)
      if (el.mayinlar.has(n)) return kapat(k, el, 0, t(`💥 ${n} numara mayındı!`, `💥 Number ${n} was a mine!`))
      if (el.acilanlar.length === KUTU - el.mayinlar.size) return nakitCek(k, el, t('🏆 Bütün güvenli kutuları açtın', '🏆 You opened every safe tile'))
      return sureKur(k, el)
    }

    if (el.oyun === 'kule') {
      const n = /^\d$/.test(secim) ? Number(secim) : 0
      if (n < 1 || n > ZORLUK[el.zorluk].kutu) return uyar(t('Bir kutu seç.', 'Pick a box.'))
      const kat = el.secimler.length
      el.secimler.push(n)
      if (el.ejderhalar[kat].has(n) && el.sansli && sahipKurtarir()) tuzakTasi(el.ejderhalar[kat], n, ZORLUK[el.zorluk].kutu)
      if (el.ejderhalar[kat].has(n)) return kapat(k, el, 0, t(`🔥 ${kat + 1}. katta ${n} numarada ejderha vardı!`, `🔥 There was a dragon at number ${n} on floor ${kat + 1}!`))
      if (el.secimler.length === KAT) return nakitCek(k, el, t('🏆 Kulenin tepesine çıktın', '🏆 You reached the top of the tower'))
      return sureKur(k, el)
    }

    if (el.oyun === 'penaltı') {
      if (!YONLER.includes(secim)) return uyar(t('Sol, orta ya da sağ seç.', 'Pick left, middle or right.'))
      const sut = sutCek(secim, el.sansli)
      el.atislar.push(sut)
      if (!sut.gol) return kapat(k, el, 0, t('🧤 Kaleci köşeni okudu, kurtardı!', '🧤 The keeper read your shot and saved it!'))
      if (el.atislar.length === SUT) return nakitCek(k, el, t(`🏆 ${SUT}'da ${SUT} attın`, `🏆 You scored ${SUT} out of ${SUT}`))
      return sureKur(k, el)
    }

    if (!['yüksek', 'düşük', 'geç'].includes(secim)) return uyar(t('Yüksek, düşük, geç ya da çek.', 'Higher, lower, skip or cash out.'))
    if (secim !== 'geç' && !hiloCarpani(el.kart.sira, secim)) return uyar(t(`${kartYaz(el.kart)} üstünde ${secim} her zaman tutar, oynanmaz.`, `On ${kartYaz(el.kart)}, ${degerAdi(secim)} always wins and cannot be played.`))
    let yeni = kartCek()
    if (secim !== 'geç' && el.sansli && !hiloTuttu(el.kart.sira, yeni.sira, secim) && sahipKurtarir()) yeni = kartCek()
    el.gecmis.push(kartYaz(yeni))
    if (secim === 'geç') {
      el.kart = yeni
      return sureKur(k, el)
    }
    const c = hiloCarpani(el.kart.sira, secim)
    const tuttu = hiloTuttu(el.kart.sira, yeni.sira, secim)
    el.kart = yeni
    if (!tuttu) return kapat(k, el, 0, t(`💥 ${kartYaz(yeni)} geldi, ${secim} tutmadı!`, `💥 ${kartYaz(yeni)} came up, ${degerAdi(secim)} lost!`))
    el.carpan *= c
    if (el.carpan >= HILO_TAVAN) return nakitCek(k, el, t(`🏆 ${HILO_TAVAN}x tavanına ulaştın`, `🏆 You hit the ${HILO_TAVAN}x cap`))
    return sureKur(k, el)
  }

  /**
   * Şeker Zinciri hamlesi: `i-j` takas, tek sayı (betiksiz sayfa) seçim, `bitir` erken ödeme.
   * Dönen nesne `/oyun/zincir` yanıtıdır, tarayıcı adımları oynatır.
   */
  function zincirHamle(k, el, secim, uyar) {
    if (secim === 'bitir') {
      kapat(k, el, Math.floor(el.taban * el.kazanc), t(`💰 Erken bitirdin, ${el.kalan} hamle yandı`, `💰 You finished early, ${el.kalan} moves were lost`))
      return { bitti: true }
    }
    let i
    let j
    const takas = /^(\d{1,2})-(\d{1,2})$/.exec(secim)
    if (takas) {
      i = Number(takas[1])
      j = Number(takas[2])
    } else if (/^\d{1,2}$/.test(secim) && Number(secim) < BOYUT * BOYUT) {
      // Betiksiz sayfa: ilk dokunuş seçer, komşuya ikinci dokunuş takas eder.
      const n = Number(secim)
      if (el.secili === null || el.secili === n || !komsuMu(el.secili, n)) {
        el.secili = el.secili === n ? null : n
        sureKur(k, el)
        return { secili: el.secili }
      }
      i = el.secili
      j = n
    } else {
      uyar(t('Yan yana iki şekerin yerini değiştir.', 'Swap two neighbouring sweets.'))
      return { hata: el.uyari }
    }
    el.secili = null
    // Tahta tıkanırsa dökülüp yenilenir; son hamlede gerekmez, el zaten kapanır.
    const s = komsuMu(i, j) ? hamleYap(el.tahta, i, j, { sans: el.sansli ? SAHIP_SANS : 0, yenilensin: el.kalan > 1 }) : null
    if (!s) {
      uyar(t('Bu takas şeker patlatmıyor, hamle harcanmadı.', 'This swap pops nothing, no move was used.'))
      sureKur(k, el)
      return { gecersiz: true, uyari: el.uyari }
    }
    el.tahta = s.tahta
    el.kalan -= 1
    el.kazanc = Math.min(ZINCIR_TAVAN, el.kazanc + s.kazanc)
    el.enBuyuk = Math.max(el.enBuyuk, s.adimlar.length)
    const yanit = {
      takas: [i, j], birlesim: s.birlesim, adimlar: zincirAdimlari(s.adimlar), tahta: kodla(s.tahta),
      yagmurlar: s.yagmurlar?.map((y) => ({ t: kodla(y.ilk), a: zincirAdimlari(y.adimlar) })) ?? null,
      kalan: el.kalan, kazanc: el.kazanc, xp: Math.floor(el.taban * el.kazanc), hamleKazanci: s.kazanc, taban: el.taban,
    }
    if (el.kazanc >= ZINCIR_TAVAN) kapat(k, el, Math.floor(el.taban * el.kazanc), t(`🏆 ${ZINCIR_TAVAN}x tavanına ulaştın`, `🏆 You hit the ${ZINCIR_TAVAN}x cap`))
    else if (el.kalan <= 0) kapat(k, el, Math.floor(el.taban * el.kazanc), '🍭 Hamlelerin bitti')
    else sureKur(k, el)
    return { ...yanit, bitti: el.bitti, ipucu: el.bitti ? [] : ipucu(el.tahta) }
  }

  /** Sayfanın çizeceği görünüm; el sürerken gizli bilgi (mayınlar, krupiyenin kartı) çıkmaz. */
  function gorunum(el, acik = false) {
    const g = { oyun: el.oyun, bahis: el.bahis, birim: el.coin ? 'coin' : 'XP', kalanMs: Math.max(0, (el.bitis ?? 0) - saat()), uyari: el.uyari }
    if (el.oyun === 'zincir') {
      return {
        ...g, tahta: kodla(el.tahta), kalan: el.kalan, paket: el.paket, taban: el.taban, giris: el.giris,
        kat: Math.floor(el.kazanc * 100) / 100, xp: Math.floor(el.taban * el.kazanc), secili: acik ? null : el.secili, enBuyuk: el.enBuyuk,
        ipucu: acik ? [] : ipucu(el.tahta),
      }
    }
    if (el.oyun === 'blackjack') {
      return {
        ...g,
        eller: el.eller.map((h, i) => ({
          kartlar: h.kartlar.map(kartMetni),
          deger: elDegeri(h.kartlar),
          bahis: h.bahis,
          aktif: !acik && !el.sigortaSor && i === el.aktif,
          cift: Boolean(h.cift),
          teslim: Boolean(h.teslim),
        })),
        sigortaSor: !acik && el.sigortaSor,
        sigorta: el.sigorta,
        sigortaTutari: Math.floor(el.taban / 2),
        // Sayfa yalnızca yapılabilecek hamlelerin düğmesini çizer.
        cift: el.eller[el.aktif].kartlar.length === 2,
        bol: bjBolunebilir(el),
        teslim: el.eller.length === 1 && el.eller[0].kartlar.length === 2,
        krupiye: acik ? el.krupiye.map(kartMetni) : [kartMetni(el.krupiye[0]), '🂠'],
        krupiyeDeger: acik ? elDegeri(el.krupiye) : null,
      }
    }
    if (el.oyun === 'mayın') {
      const kalan = KUTU - el.mayinlar.size - el.acilanlar.length
      return {
        ...g,
        kutular: Array.from({ length: KUTU }, (_, i) => {
          const n = i + 1
          if (el.acilanlar.includes(n)) return el.mayinlar.has(n) ? 'patlayan' : 'acik'
          return acik && el.mayinlar.has(n) ? 'mayin' : 'kapali'
        }),
        carpan: mayinCarpani(el.acilanlar.length),
        sonraki: kalan > 0 ? mayinCarpani(el.acilanlar.length + 1) : null,
      }
    }
    if (el.oyun === 'kule') {
      const { kutu } = ZORLUK[el.zorluk]
      return {
        ...g,
        zorluk: el.zorluk,
        katlar: Array.from({ length: KAT }, (_, kat) => ({
          no: kat + 1,
          carpan: kuleCarpani(el.zorluk, kat + 1),
          aktif: !acik && kat === el.secimler.length,
          kutular: Array.from({ length: kutu }, (_, i) => {
            const n = i + 1
            const ejder = el.ejderhalar[kat].has(n)
            if (el.secimler[kat] === n) return ejder ? 'patlayan' : 'acik'
            return acik && ejder ? 'mayin' : 'kapali'
          }),
        })).reverse(),
        carpan: kuleCarpani(el.zorluk, el.secimler.length),
      }
    }
    if (el.oyun === 'penaltı') {
      const gol = el.atislar.filter((a) => a.gol).length
      return { ...g, atislar: el.atislar, sut: SUT, carpan: penaltiCarpani(gol), sonraki: gol < SUT ? penaltiCarpani(gol + 1) : null }
    }
    const yuksek = hiloCarpani(el.kart.sira, 'yüksek')
    const dusuk = hiloCarpani(el.kart.sira, 'düşük')
    return {
      ...g,
      kart: kartYaz(el.kart),
      gecmis: el.gecmis.slice(-8),
      carpan: Math.floor(el.carpan * 100) / 100,
      yuksek: yuksek && Math.floor(el.carpan * yuksek * 100) / 100,
      dusuk: dusuk && Math.floor(el.carpan * dusuk * 100) / 100,
    }
  }

  /** Sayfa için bakiye, açık el ve (bir kez) son sonuç. */
  function durum(h) {
    const k = anahtar(h)
    const { xp } = getStats(h.chat, h.user)
    const el = eller.get(k)
    const sonuc = sonuclar.get(k) ?? null
    sonuclar.delete(k)
    // Bahis seçimi (Faz 106): XP, coin ya da elindeki bir mülk.
    const varliklar = {
      coin: coinDurumu(h.chat, h.user).bakiye,
      mulkler: mulkListesi(h.chat, h.user).map((m) => ({ ...m, mulk: MULKLER.find((x) => x.kod === m.kod) })).filter((m) => m.mulk).map((m) => ({ ...m, deger: mulkAnlik(m.mulk, coinFiyatKatiOku(h.chat), h.chat) })),
    }
    return { xp, el: el ? gorunum(el) : null, sonuc, varliklar }
  }

  /** Paylaşılmamış son büyük kazanç; alınınca silinir, aynı kazanç iki kez paylaşılmaz. */
  function vurgunAl(h) {
    const k = anahtar(h)
    const v = vurgunlar.get(k) ?? null
    vurgunlar.delete(k)
    return v
  }
  const vurgunVar = (h) => vurgunlar.has(anahtar(h))

  return { tekOyna, basla, hamle, durum, vurgunAl, vurgunVar }
}
