// Sisli Liman motoru (Faz 107): grup başına tek masa, durum yalnızca panel belleğindedir (panel yeniden
// başlarsa masa düşer, para yatırılmadığı için kayıp yoktur). Kurallar lib/liman.js'tedir. Tarayıcı
// /oyun/liman/durum'u 2 sn'de bir sorar, masa değişince (`surum`) yeni HTML gelir.
import { randomInt } from 'node:crypto'
import { getDb } from '../lib/db.js'
import logger from '../lib/logger.js'
import { geceSonucu, gunduzKarari, kazanan, MAX_OYUNCU, MIN_OYUNCU, ODUL, rolAdi, rolDagit, ROLLER, takimi } from '../lib/liman.js'
import { botGonderisi } from '../lib/sosyal.js'
import { oyunOdulu } from '../lib/stats.js'
import { t } from '../lib/dil.js'

export const GECE_MS = 60_000
export const GUNDUZ_MS = 150_000
// Lobide bu kadar hareket olmazsa masa kapanır; biten masa bu kadar görünür kalır.
export const LOBI_MS = 15 * 60_000
export const SONUC_MS = 10 * 60_000
// Sonsuz oyun olmasın: bu kadar günden sonra kimse kazanmadan biter.
export const AZAMI_GUN = 20
export const MESAJ_AZAMI = 200
const SOHBET_TUT = 150
// Aynı kişinin iki yazması arası (sohbet spam'i ve çift form).
const ARALIK_MS = 800

function adBul(jid) {
  try {
    return getDb()?.prepare('SELECT ad FROM isimler WHERE user_jid = ?').get(jid)?.ad || jid.split('@')[0].slice(-4)
  } catch (err) {
    logger.error({ err }, t('Ad okunamadı', 'Could not read name'))
    return jid.split('@')[0].slice(-4)
  }
}

/** @param {{ saat?: () => number, zamanlayici?: Function, temizle?: Function, rnd?: Function, odulVer?: Function, bulten?: Function }} ayar */
export function limanMotoru({
  saat = Date.now, zamanlayici = setTimeout, temizle = clearTimeout, rnd = randomInt,
  odulVer = (chatJid, userJid, amount) => oyunOdulu({ chatJid, userJid, amount }), bulten = botGonderisi, ad = adBul,
} = {}) {
  const masalar = new Map()
  const sonYazma = new Map()

  const oyuncuBul = (m, jid) => m.oyuncular.find((o) => o.jid === jid)
  const degisti = (m) => { m.surum += 1 }
  const sistem = (m, metin, kanal = 'genel') => {
    m.sohbet.push({ kim: '', metin, kanal, zaman: saat() })
    if (m.sohbet.length > SOHBET_TUT) m.sohbet.splice(0, m.sohbet.length - SOHBET_TUT)
  }
  const zamanla = (m, ms, is) => {
    if (m.zaman) temizle(m.zaman)
    m.bitis = saat() + ms
    m.zaman = zamanlayici(() => {
      try { is() } catch (err) { logger.error({ err, chat: m.chat }, t('Sisli Liman fazı geçemedi', 'Foggy Harbor phase failed')) }
    }, ms)
    m.zaman?.unref?.()
  }

  function kapat(m) {
    if (m.zaman) temizle(m.zaman)
    if (masalar.get(m.chat) === m) masalar.delete(m.chat)
  }

  function bitir(m, sonuc) {
    m.durum = 'bitti'
    m.sonuc = sonuc
    m.eylemler = new Map()
    m.oylar = new Map()
    const kazananlar = m.oyuncular.filter((o) => (sonuc && takimi(o.rol) === sonuc) || (o.rol === 'meczup' && m.meczupKazandi))
    for (const o of kazananlar) {
      const taban = o.rol === 'meczup' ? ODUL.meczup : ODUL[takimi(o.rol)]
      try {
        o.odul = odulVer(m.chat, o.jid, taban) || 0
      } catch (err) {
        logger.error({ err, chat: m.chat }, t('Sisli Liman ödülü yazılamadı', 'Could not write Foggy Harbor reward'))
      }
    }
    const baslik = sonuc === 'liman' ? t('⚓ Liman kurtuldu: kaçakçıların hepsi yakalandı.', '⚓ The harbor is saved: every smuggler was caught.')
      : sonuc === 'kacakci' ? t('🗡️ Kaçakçılar limanı ele geçirdi.', '🗡️ The smugglers took over the harbor.')
        : t('🌫️ Sis hiç kalkmadı, kimse kazanamadı.', '🌫️ The fog never lifted, nobody won.')
    sistem(m, baslik)
    if (m.meczupKazandi) sistem(m, t('🎭 Meczup de kazandı: herkesi kandırıp ipe gitti.', '🎭 The Drifter also won: fooled everyone into a hanging.'))
    try {
      bulten(m.chat, t(`🌫️ Sisli Liman bitti (${m.oyuncular.length} kişi, ${m.gun}. gün). ${baslik}`, `🌫️ Foggy Harbor is over (${m.oyuncular.length} players, day ${m.gun}). ${baslik}`))
    } catch (err) {
      logger.error({ err, chat: m.chat }, t('Sisli Liman bülteni yazılamadı', 'Could not post Foggy Harbor bulletin'))
    }
    zamanla(m, SONUC_MS, () => kapat(m))
    degisti(m)
  }

  /** Ölümden ya da asılmadan sonra: kazanan varsa biter. @returns {boolean} bitti mi */
  function kazananVarMi(m) {
    const k = kazanan(m.oyuncular)
    if (k) bitir(m, k)
    else if (m.gun >= AZAMI_GUN && m.durum === 'gunduz') bitir(m, null)
    return m.durum === 'bitti'
  }

  function geceBaslat(m) {
    m.durum = 'gece'
    m.eylemler = new Map()
    m.oylar = new Map()
    sistem(m, t(`🌙 ${m.gun}. gece. Sis çöktü, herkes evine çekildi.`, `🌙 Night ${m.gun}. The fog rolls in and everyone heads home.`))
    zamanla(m, GECE_MS, () => geceBitir(m))
    degisti(m)
  }

  function geceBitir(m) {
    if (m.durum !== 'gece') return
    const kacakciOylari = new Map()
    let korunan = null
    for (const [jid, e] of m.eylemler) {
      const o = oyuncuBul(m, jid)
      if (!o?.canli) continue
      if (o.rol === 'kacakci') kacakciOylari.set(jid, e.hedef)
      if (o.rol === 'hekim') {
        korunan = e.hedef
        if (e.hedef === jid) o.kendini = true
      }
      if (o.rol === 'bekci') {
        const h = oyuncuBul(m, e.hedef)
        // Meczup temiz görünür: kaçakçı değildir.
        if (h) o.notlar.push(h.rol === 'kacakci'
          ? t(`🔦 ${m.gun}. gece: ${h.ad} bir KAÇAKÇI!`, `🔦 Night ${m.gun}: ${h.ad} is a SMUGGLER!`)
          : t(`🔦 ${m.gun}. gece: ${h.ad} kaçakçı değil.`, `🔦 Night ${m.gun}: ${h.ad} is not a smuggler.`))
      }
    }
    const { hedef, kurtuldu } = geceSonucu({ kacakciOylari, korunan }, rnd)
    sistem(m, t(`☀️ ${m.gun}. gün. Sis dağıldı.`, `☀️ Day ${m.gun}. The fog lifts.`))
    const kurban = hedef && oyuncuBul(m, hedef)
    if (kurban && !kurtuldu) {
      kurban.canli = false
      kurban.sebep = t(`${m.gun}. gece sise karıştı`, `vanished in the fog on night ${m.gun}`)
      sistem(m, t(`💀 ${kurban.ad} sabah bulunamadı. Rolü: ${rolAdi(kurban.rol)}`, `💀 ${kurban.ad} was gone by morning. Role: ${rolAdi(kurban.rol)}`))
    } else if (kurban) {
      sistem(m, t('⚕️ Gece birine saldırıldı ama hekim yetişti, kimse ölmedi.', '⚕️ Someone was attacked last night but the doctor got there in time, nobody died.'))
    } else {
      sistem(m, t('🌫️ Sakin bir gece geçti, kimse ölmedi.', '🌫️ A quiet night, nobody died.'))
    }
    if (kazananVarMi(m)) return
    m.durum = 'gunduz'
    m.eylemler = new Map()
    m.oylar = new Map()
    sistem(m, t('🗳️ Konuşun ve oy verin: en çok oyu tek başına alan asılır, eşitlikte kimse asılmaz.', '🗳️ Talk and vote: whoever alone gets the most votes is hanged; on a tie nobody is.'))
    zamanla(m, GUNDUZ_MS, () => gunduzBitir(m))
    degisti(m)
  }

  function gunduzBitir(m) {
    if (m.durum !== 'gunduz') return
    const asilan = gunduzKarari(m.oylar)
    const o = asilan && oyuncuBul(m, asilan)
    if (o?.canli) {
      o.canli = false
      o.sebep = t(`${m.gun}. gün asıldı`, `hanged on day ${m.gun}`)
      sistem(m, t(`🪢 Liman ${o.ad} adlı kişiyi astı. Rolü: ${rolAdi(o.rol)}`, `🪢 The harbor hanged ${o.ad}. Role: ${rolAdi(o.rol)}`))
      if (o.rol === 'meczup') {
        m.meczupKazandi = true
        sistem(m, t('🎭 Meczup tam da bunu istiyordu. O kazandı, oyun sürüyor.', '🎭 That is exactly what the Drifter wanted. They win; the game goes on.'))
      }
    } else {
      sistem(m, t('🤷 Oylar birleşmedi, bugün kimse asılmadı.', '🤷 The votes did not agree, nobody was hanged today.'))
    }
    if (kazananVarMi(m)) return
    m.gun += 1
    geceBaslat(m)
  }

  /** Gece herkes eylemini yaptıysa ya da gündüz herkes oy verdiyse faz erken biter. */
  function erkenBitir(m) {
    const canlilar = m.oyuncular.filter((o) => o.canli)
    if (m.durum === 'gece' && canlilar.filter((o) => ROLLER[o.rol].gece).every((o) => m.eylemler.has(o.jid))) geceBitir(m)
    else if (m.durum === 'gunduz' && canlilar.every((o) => m.oylar.has(o.jid))) gunduzBitir(m)
  }

  const ISLEMLER = {
    kur(m, kim) {
      if (m && m.durum !== 'bitti') return { hata: t('Bu grupta zaten bir masa var.', 'There is already a table in this group.') }
      if (m) kapat(m)
      const yeni = {
        chat: kim.chat, kuran: kim.user, durum: 'lobi', gun: 1, surum: 1, bitis: 0, zaman: null,
        oyuncular: [], eylemler: new Map(), oylar: new Map(), sohbet: [], sonuc: null, meczupKazandi: false,
      }
      masalar.set(kim.chat, yeni)
      ISLEMLER.katil(yeni, kim)
      sistem(yeni, t(`🌫️ ${ad(kim.user)} Sisli Liman masası kurdu. En az ${MIN_OYUNCU} kişi gerekiyor.`, `🌫️ ${ad(kim.user)} opened a Foggy Harbor table. At least ${MIN_OYUNCU} players needed.`))
      zamanla(yeni, LOBI_MS, () => kapat(yeni))
      return {}
    },
    katil(m, kim) {
      if (!m || m.durum !== 'lobi') return { hata: t('Katılınacak bir lobi yok.', 'There is no lobby to join.') }
      if (oyuncuBul(m, kim.user)) return {}
      if (m.oyuncular.length >= MAX_OYUNCU) return { hata: t(`Masa dolu (${MAX_OYUNCU} kişi).`, `The table is full (${MAX_OYUNCU} players).`) }
      m.oyuncular.push({ jid: kim.user, ad: ad(kim.user), rol: null, canli: true, notlar: [], kendini: false, sebep: '', odul: 0 })
      if (m.oyuncular.length > 1) sistem(m, t(`➕ ${ad(kim.user)} masaya oturdu.`, `➕ ${ad(kim.user)} joined the table.`))
      if (m.zaman) zamanla(m, LOBI_MS, () => kapat(m))
      return {}
    },
    cik(m, kim) {
      const o = m && oyuncuBul(m, kim.user)
      if (!o) return { hata: t('Masada değilsin.', 'You are not at the table.') }
      if (m.durum === 'lobi') {
        m.oyuncular = m.oyuncular.filter((x) => x !== o)
        sistem(m, t(`➖ ${o.ad} masadan kalktı.`, `➖ ${o.ad} left the table.`))
        if (!m.oyuncular.length) kapat(m)
        else if (m.kuran === o.jid) m.kuran = m.oyuncular[0].jid
        return {}
      }
      if (m.durum === 'bitti' || !o.canli) return {}
      // Oyun sürerken kalkan ölmüş sayılır, rolü açılır.
      o.canli = false
      o.sebep = t('limandan kaçtı', 'fled the harbor')
      sistem(m, t(`🏃 ${o.ad} limandan kaçtı. Rolü: ${rolAdi(o.rol)}`, `🏃 ${o.ad} fled the harbor. Role: ${rolAdi(o.rol)}`))
      if (!kazananVarMi(m)) erkenBitir(m)
      return {}
    },
    basla(m, kim) {
      if (!m || m.durum !== 'lobi') return { hata: t('Başlatılacak bir lobi yok.', 'There is no lobby to start.') }
      if (m.kuran !== kim.user) return { hata: t('Oyunu yalnızca masayı kuran başlatır.', 'Only whoever opened the table can start.') }
      if (m.oyuncular.length < MIN_OYUNCU) return { hata: t(`En az ${MIN_OYUNCU} kişi gerekiyor.`, `At least ${MIN_OYUNCU} players are needed.`) }
      const roller = rolDagit(m.oyuncular.length, rnd)
      m.oyuncular.forEach((o, i) => { o.rol = roller[i] })
      const kacakci = roller.filter((r) => r === 'kacakci').length
      sistem(m, t(`🎲 Roller dağıtıldı: ${m.oyuncular.length} kişi, ${kacakci} kaçakçı${roller.includes('meczup') ? ', 1 meczup' : ''}.`, `🎲 Roles dealt: ${m.oyuncular.length} players, ${kacakci} smuggler${kacakci > 1 ? 's' : ''}${roller.includes('meczup') ? ', 1 drifter' : ''}.`))
      geceBaslat(m)
      return {}
    },
    iptal(m, kim) {
      if (!m || m.durum !== 'lobi') return { hata: t('İptal edilecek bir lobi yok.', 'There is no lobby to cancel.') }
      if (m.kuran !== kim.user) return { hata: t('Lobiyi yalnızca kuran kapatır.', 'Only whoever opened the lobby can close it.') }
      kapat(m)
      return {}
    },
    eylem(m, kim, { hedef }) {
      const o = m && oyuncuBul(m, kim.user)
      if (!o || m.durum !== 'gece' || !o.canli) return { hata: t('Şu an gece eylemi yapamazsın.', 'You cannot act at night right now.') }
      const tur = ROLLER[o.rol].gece
      if (!tur) return { hata: t('Senin gece eylemin yok.', 'You have no night action.') }
      const h = oyuncuBul(m, hedef)
      if (!h?.canli) return { hata: t('Hedef hayatta değil.', 'That target is not alive.') }
      if (tur === 'oldur' && h.rol === 'kacakci') return { hata: t('Kaçakçı kaçakçıyı hedef alamaz.', 'Smugglers cannot target each other.') }
      if (tur === 'bak' && h.jid === o.jid) return { hata: t('Feneri kendine çeviremezsin.', 'You cannot shine the light on yourself.') }
      if (tur === 'koru' && h.jid === o.jid && o.kendini) return { hata: t('Kendini yalnızca bir kez koruyabilirsin.', 'You can guard yourself only once.') }
      m.eylemler.set(o.jid, { tur, hedef: h.jid })
      if (tur === 'oldur') sistem(m, t(`🗡️ ${o.ad}: hedef ${h.ad}`, `🗡️ ${o.ad}: target ${h.ad}`), 'kacakci')
      erkenBitir(m)
      return {}
    },
    oy(m, kim, { hedef }) {
      const o = m && oyuncuBul(m, kim.user)
      if (!o || m.durum !== 'gunduz' || !o.canli) return { hata: t('Şu an oy veremezsin.', 'You cannot vote right now.') }
      if (hedef !== 'pas') {
        const h = oyuncuBul(m, hedef)
        if (!h?.canli || h.jid === o.jid) return { hata: t('Bu kişiye oy verilemez.', 'You cannot vote for that person.') }
        sistem(m, t(`🗳️ ${o.ad} → ${h.ad}`, `🗳️ ${o.ad} → ${h.ad}`))
      } else {
        sistem(m, t(`🗳️ ${o.ad} pas geçti`, `🗳️ ${o.ad} passed`))
      }
      m.oylar.set(o.jid, hedef)
      erkenBitir(m)
      return {}
    },
    yaz(m, kim, { metin, kanal }) {
      const temiz = String(metin ?? '').replace(/\s+/g, ' ').trim().slice(0, MESAJ_AZAMI)
      if (!m || !temiz) return {}
      const o = oyuncuBul(m, kim.user)
      const k = kanalSec(m, o, kanal)
      if (!k) return { hata: t('Şu an buraya yazamazsın.', 'You cannot write here right now.') }
      m.sohbet.push({ kim: o ? o.jid : kim.user, ad: o ? o.ad : ad(kim.user), metin: temiz, kanal: k, zaman: saat() })
      if (m.sohbet.length > SOHBET_TUT) m.sohbet.splice(0, m.sohbet.length - SOHBET_TUT)
      return {}
    },
  }

  /**
   * Yazılabilecek kanal. Lobide ve gündüz canlılar genele; gece genel kapalı. Kaçakçılar kendi kanalına
   * her zaman, ölüler yalnızca ölülere. Biten masada herkes genele yazar.
   */
  function kanalSec(m, o, istenen) {
    if (m.durum === 'lobi' || m.durum === 'bitti') return 'genel'
    if (!o) return null
    if (!o.canli) return 'olu'
    if (istenen === 'kacakci' && o.rol === 'kacakci') return 'kacakci'
    return m.durum === 'gunduz' ? 'genel' : o.rol === 'kacakci' ? 'kacakci' : null
  }

  function islem(kim, alanlar) {
    const k = `${kim.chat}|${kim.user}`
    const simdi = saat()
    if (simdi - (sonYazma.get(k) ?? 0) < ARALIK_MS) return { hata: t('Biraz yavaş.', 'Slow down.') }
    sonYazma.set(k, simdi)
    const ad_ = alanlar.islem
    const fn = Object.hasOwn(ISLEMLER, ad_) ? ISLEMLER[ad_] : null
    if (!fn) return { hata: t('Böyle bir işlem yok.', 'No such action.') }
    const m = masalar.get(kim.chat) ?? null
    const s = fn(m, kim, alanlar)
    const guncel = masalar.get(kim.chat)
    if (guncel) degisti(guncel)
    return s
  }

  /** Masanın bu oyuncuya görünen hali. Roller yalnızca sahibine, kaçakçılara birbirine ve biten masada herkese açılır. */
  function gorunum(kim) {
    const m = masalar.get(kim.chat)
    if (!m) return { masa: null }
    const ben = oyuncuBul(m, kim.user) ?? null
    const bitti = m.durum === 'bitti'
    const kanallar = new Set(['genel'])
    if (ben?.rol === 'kacakci' || bitti) kanallar.add('kacakci')
    if ((ben && !ben.canli) || bitti) kanallar.add('olu')
    const rolGorunur = (o) => bitti || o === ben || !o.canli || (ben?.rol === 'kacakci' && o.rol === 'kacakci')
    const oySayim = {}
    for (const h of m.oylar.values()) oySayim[h] = (oySayim[h] ?? 0) + 1
    return {
      masa: {
        durum: m.durum, gun: m.gun, bitis: m.bitis, surum: m.surum, kuran: m.kuran, sonuc: m.sonuc, meczupKazandi: m.meczupKazandi,
        oyuncular: m.oyuncular.map((o) => ({
          jid: o.jid, ad: o.ad, canli: o.canli, sebep: o.sebep, ben: o === ben, odul: bitti ? o.odul : 0,
          rol: rolGorunur(o) ? o.rol : null, oy: oySayim[o.jid] ?? 0, oyVerdi: m.oylar.has(o.jid),
        })),
        pas: oySayim.pas ?? 0,
        sohbet: m.sohbet.filter((s) => kanallar.has(s.kanal)).slice(-80),
        yazilabilir: kanalSec(m, ben, ben?.rol === 'kacakci' && m.durum === 'gece' ? 'kacakci' : 'genel'),
      },
      ben: ben && {
        jid: ben.jid, rol: ben.rol, canli: ben.canli, notlar: ben.notlar, kendini: ben.kendini,
        eylem: m.eylemler.get(ben.jid)?.hedef ?? null, oy: m.oylar.get(ben.jid) ?? null,
      },
    }
  }

  const surum = (chat) => masalar.get(chat)?.surum ?? 0

  return { islem, gorunum, surum, _masalar: masalar }
}
