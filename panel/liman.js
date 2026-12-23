// Sisli Liman motoru (Faz 107, Faz 134, Faz 135): durum yalnızca panel belleğindedir (panel yeniden başlarsa masa
// düşer, para yatırılmadığı için kayıp yoktur). Masa, kuranla ortak grubu olan herkese görünür: önceden yalnızca
// aynı grubu seçene görünüyordu, çok gruplu arkadaşlar birbirinin lobisini göremiyordu. Kurallar lib/liman.js'tedir. Masa değişince
// `surum` artar ve dinleyenlere haber verilir: tarayıcı /oyun/liman/akis (SSE) ile anında, olmazsa
// /oyun/liman/durum'u sorarak yeni HTML alır.
import { randomInt } from 'node:crypto'
import { getDb } from '../lib/db.js'
import logger from '../lib/logger.js'
import {
  geceCoz, gunduzKarari, katilMi, kazanan, kotuMu, MAX_OYUNCU, MIN_OYUNCU, ODUL, oySay, rolAdi, rolDagit, ROLLER,
  takimi, YELEK, yargiKarari, ZIPKIN,
} from '../lib/liman.js'
import { botGonderisi } from '../lib/sosyal.js'
import { oyunOdulu } from '../lib/stats.js'
import { t } from '../lib/dil.js'

export const GECE_MS = 50_000
export const GUNDUZ_MS = 120_000
export const SAVUNMA_MS = 25_000
export const YARGI_MS = 20_000
// Lobide bu kadar hareket olmazsa masa kapanır; biten masa bu kadar görünür kalır.
export const LOBI_MS = 15 * 60_000
export const SONUC_MS = 10 * 60_000
// Sonsuz oyun olmasın: bu kadar günden sonra kimse kazanmadan biter.
export const AZAMI_GUN = 20
export const MESAJ_AZAMI = 200
// Karakterin başındaki konuşma balonu bu kadar görünür.
export const BALON_MS = 7000
const SOHBET_TUT = 150
// Aynı kişinin iki yazması arası (sohbet spam'i ve çift form).
const ARALIK_MS = 700

function adBul(jid) {
  try {
    return getDb()?.prepare('SELECT ad FROM isimler WHERE user_jid = ?').get(jid)?.ad || jid.split('@')[0].slice(-4)
  } catch (err) {
    logger.error({ err }, t('Ad okunamadı', 'Could not read name'))
    return jid.split('@')[0].slice(-4)
  }
}

/** @param {{ saat?: () => number, zamanlayici?: Function, temizle?: Function, rnd?: Function, odulVer?: Function, bulten?: Function, ad?: Function }} ayar */
export function limanMotoru({
  saat = Date.now, zamanlayici = setTimeout, temizle = clearTimeout, rnd = randomInt,
  odulVer = (chatJid, userJid, amount) => oyunOdulu({ chatJid, userJid, amount }), bulten = botGonderisi, ad = adBul,
} = {}) {
  const masalar = new Map()
  const sonYazma = new Map()
  const dinleyiciler = new Set()
  // Sürüm bütün masalarda ortak artar: masa başına 1'den başlasaydı eski ekran, aynı numaradaki yeni masayı
  // "değişmedi" sanırdı. Saatten başlar ki panel yeniden başlayınca da eski numaralarla çakışmasın.
  let sonSurum = Date.now()

  const oyuncuBul = (m, jid) => m.oyuncular.find((o) => o.jid === jid)
  // Aynı kişi bir grupta numarasıyla, ötekinde LID'iyle görünebilir: koltuk bütün kimlikleriyle aranır.
  const uyelikler = (kim) => kim.uyelikler ?? [{ chat: kim.chat, user: kim.user }]
  const kendisi = (kim, jid) => uyelikler(kim).some((u) => u.user === jid)
  const koltuk = (m, kim) => m.oyuncular.find((o) => kendisi(kim, o.jid))
  const oynuyor = (m, kim) => {
    const o = m.durum !== 'bitti' && koltuk(m, kim)
    return Boolean(o && !o.kacti)
  }

  /** Bu kişinin göreceği masa: oturduğu, sonra açık lobi, sonra kendi grubunun ya da sonucunu gördüğü masa, sonra izlenebilen oyun. */
  function masaBul(kim) {
    const sira = (m) => {
      const buGrup = m.chat === kim.chat
      if (oynuyor(m, kim)) return 0
      if (!uyelikler(kim).some((u) => m.gruplar.has(u.chat)) && !koltuk(m, kim)) return Infinity
      if (m.durum === 'lobi') return buGrup ? 1 : 2
      if (m.durum !== 'bitti') return buGrup ? 3 : 5
      return buGrup || koltuk(m, kim) ? 4 : Infinity
    }
    let secilen = null
    let enIyi = Infinity
    for (const m of masalar.values()) {
      const n = sira(m)
      if (n < enIyi) [secilen, enIyi] = [m, n]
    }
    return secilen
  }

  const haberVer = () => {
    for (const fn of dinleyiciler) {
      try { fn() } catch (err) { logger.error({ err }, t('Sisli Liman dinleyicisi hata verdi', 'Foggy Harbor listener failed')) }
    }
  }
  const degisti = (m) => {
    m.surum = ++sonSurum
    haberVer()
  }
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
  const agirlik = (m) => (jid) => (oyuncuBul(m, jid)?.acik ? 3 : 1)
  const susuk = (m, o) => o.sustu === m.gun

  function kapat(m) {
    if (m.zaman) temizle(m.zaman)
    if (masalar.get(m.chat) === m) {
      masalar.delete(m.chat)
      haberVer()
    }
  }

  const SONUC_BASLIK = {
    liman: t('⚓ Liman kurtuldu: kötülerin hepsi yakalandı.', '⚓ The harbor is saved: every villain was caught.'),
    kacakci: t('🗡️ Kaçakçılar limanı ele geçirdi.', '🗡️ The smugglers took over the harbor.'),
    korsan: t('🏴‍☠️ Korsan limanı yağmaladı, son sözü o söyledi.', '🏴‍☠️ The pirate plundered the harbor and had the last word.'),
    yok: t('🌊 Limanda kimse kalmadı.', '🌊 Nobody is left in the harbor.'),
  }

  function bitir(m, sonuc) {
    m.durum = 'bitti'
    m.sonuc = sonuc
    m.sanik = null
    m.eylemler = new Map()
    m.oylar = new Map()
    m.yargi = new Map()
    const kazandi = (o) => (sonuc && takimi(o.rol) === sonuc) || (o.rol === 'meczup' && m.meczupKazandi)
      || (o.rol === 'yolcu' && o.canli && sonuc && sonuc !== 'yok')
    for (const o of m.oyuncular.filter(kazandi)) {
      try {
        o.odul = odulVer(o.chat, o.jid, ODUL[takimi(o.rol)]) || 0
      } catch (err) {
        logger.error({ err, chat: m.chat }, t('Sisli Liman ödülü yazılamadı', 'Could not write Foggy Harbor reward'))
      }
    }
    const baslik = SONUC_BASLIK[sonuc] ?? t('🌫️ Sis hiç kalkmadı, kimse kazanamadı.', '🌫️ The fog never lifted, nobody won.')
    sistem(m, baslik)
    if (m.meczupKazandi) sistem(m, t('🎭 Meczup de kazandı: herkesi kandırıp ipe gitti.', '🎭 The Drifter also won: fooled everyone into a hanging.'))
    const yolcu = m.oyuncular.find((o) => o.rol === 'yolcu' && o.canli)
    if (yolcu && sonuc && sonuc !== 'yok') sistem(m, t(`🧳 Kaçak yolcu ${yolcu.ad} sonuna kadar dayandı, o da kazandı.`, `🧳 The stowaway ${yolcu.ad} made it to the end and wins too.`))
    for (const chat of new Set([m.chat, ...m.oyuncular.map((o) => o.chat)])) {
      try {
        bulten(chat, t(`🌫️ Sisli Liman bitti (${m.oyuncular.length} kişi, ${m.gun}. gün). ${baslik}`, `🌫️ Foggy Harbor is over (${m.oyuncular.length} players, day ${m.gun}). ${baslik}`))
      } catch (err) {
        logger.error({ err, chat }, t('Sisli Liman bülteni yazılamadı', 'Could not post Foggy Harbor bulletin'))
      }
    }
    zamanla(m, SONUC_MS, () => kapat(m))
    degisti(m)
  }

  /** Ölümden ya da asılmadan sonra: kazanan varsa biter. @returns {boolean} bitti mi */
  function kazananVarMi(m) {
    const k = kazanan(m.oyuncular)
    if (k) bitir(m, k)
    return m.durum === 'bitti'
  }

  /** Bu gece eylemi var mı: zıpkın ikinci geceden, zıpkın ve yelek bitince yok. */
  function eylemiVar(m, o) {
    const tur = o.rol && ROLLER[o.rol].gece
    if (!o.canli || !tur) return false
    if (tur === 'zipkin') return m.gun >= 2 && o.mermi > 0
    if (tur === 'yelek') return o.yelek > 0
    return true
  }

  /** Gece eylemi bu hedefe yapılabilir mi. Tek yerde: hem işlem hem sayfa bunu kullanır. */
  function hedefUygun(m, o, h) {
    if (!h?.canli || !eylemiVar(m, o)) return false
    const r = ROLLER[o.rol]
    if (r.hedef === 'kendi') return h === o
    if (r.hedef === 'baska' && h === o) return false
    if (['oldur', 'sustur', 'damga'].includes(r.gece) && kotuMu(h.rol)) return false
    if (r.gece === 'koru' && h === o && o.kendini) return false
    return true
  }

  function geceBaslat(m) {
    m.durum = 'gece'
    m.sanik = null
    m.eylemler = new Map()
    m.oylar = new Map()
    m.yargi = new Map()
    // Katil kalmadıysa destek rolü kaçakçıya terfi eder: yoksa kötüler gece hiçbir şey yapamazdı.
    const kotuler = m.oyuncular.filter((o) => o.canli && kotuMu(o.rol))
    if (kotuler.length && !kotuler.some((o) => katilMi(o.rol))) {
      const terfi = kotuler[0]
      terfi.notlar.push(t(`🗡️ ${m.gun}. gece: katil kalmadı, artık sen kaçakçısın. Gece hedef seç.`, `🗡️ Night ${m.gun}: no killer is left, you are a smuggler now. Pick a target at night.`))
      terfi.rol = 'kacakci'
      sistem(m, t(`🗡️ ${terfi.ad} artık kaçakçı.`, `🗡️ ${terfi.ad} is now a smuggler.`), 'kacakci')
    }
    sistem(m, t(`🌙 ${m.gun}. gece. Sis çöktü, herkes evine çekildi.`, `🌙 Night ${m.gun}. The fog rolls in and everyone heads home.`))
    zamanla(m, GECE_MS, () => geceBitir(m))
    degisti(m)
  }

  function geceBitir(m) {
    if (m.durum !== 'gece') return
    const eylemler = new Map([...m.eylemler].filter(([, e]) => e.hedef !== 'pas'))
    for (const [jid, e] of eylemler) {
      const o = oyuncuBul(m, jid)
      if (o?.rol === 'hekim' && e.hedef === jid) o.kendini = true
    }
    const cozum = geceCoz({ oyuncular: m.oyuncular, eylemler, gun: m.gun }, rnd)
    for (const [jid, tur] of cozum.harcanan) {
      const o = oyuncuBul(m, jid)
      if (tur === 'zipkin') o.mermi -= 1
      if (tur === 'yelek') o.yelek -= 1
    }
    for (const [jid, liste] of cozum.notlar) oyuncuBul(m, jid)?.notlar.push(...liste)
    sistem(m, t(`☀️ ${m.gun}. gün. Sis dağıldı.`, `☀️ Day ${m.gun}. The fog lifts.`))
    for (const { jid, sebep } of cozum.olenler) {
      const o = oyuncuBul(m, jid)
      o.canli = false
      o.sebep = sebep
      sistem(m, t(`💀 ${o.ad} ${sebep}. Rolü: ${rolAdi(o.rol)}`, `💀 ${o.ad} ${sebep}. Role: ${rolAdi(o.rol)}`))
    }
    for (const d of new Set(cozum.duyurular)) sistem(m, d)
    if (!cozum.olenler.length && !cozum.duyurular.length) sistem(m, t('🌫️ Sakin bir gece geçti, kimse ölmedi.', '🌫️ A quiet night, nobody died.'))
    for (const jid of cozum.susturulan) {
      const o = oyuncuBul(m, jid)
      if (!o?.canli) continue
      o.sustu = m.gun
      sistem(m, t(`🤐 ${o.ad} bugün ağzını açamıyor.`, `🤐 ${o.ad} cannot open their mouth today.`))
    }
    if (kazananVarMi(m)) return
    m.durum = 'gunduz'
    m.eylemler = new Map()
    m.oylar = new Map()
    sistem(m, t('🗳️ Konuşun ve oy verin: en çok oyu tek başına alan yargılanır.', '🗳️ Talk and vote: whoever alone gets the most votes goes on trial.'))
    zamanla(m, GUNDUZ_MS, () => gunduzBitir(m))
    degisti(m)
  }

  function geceyeGec(m) {
    if (m.gun >= AZAMI_GUN) return bitir(m, null)
    m.gun += 1
    geceBaslat(m)
  }

  function gunduzBitir(m) {
    if (m.durum !== 'gunduz') return
    const sanik = gunduzKarari(m.oylar, agirlik(m))
    const o = sanik && oyuncuBul(m, sanik)
    if (!o?.canli) {
      sistem(m, t('🤷 Oylar birleşmedi, bugün kimse yargılanmadı.', '🤷 The votes did not agree, nobody goes on trial today.'))
      return geceyeGec(m)
    }
    m.durum = 'savunma'
    m.sanik = o.jid
    m.oylar = new Map()
    sistem(m, t(`⚖️ ${o.ad} kürsüye çıktı. Savunmasını dinleyin.`, `⚖️ ${o.ad} takes the stand. Hear their defense.`))
    zamanla(m, SAVUNMA_MS, () => yargiBaslat(m))
    degisti(m)
  }

  function yargiBaslat(m) {
    if (m.durum !== 'savunma') return
    m.durum = 'yargi'
    m.yargi = new Map()
    sistem(m, t('⚖️ Karar zamanı: asılsın mı, bırakılsın mı?', '⚖️ Verdict time: hang or spare?'))
    zamanla(m, YARGI_MS, () => yargiBitir(m))
    degisti(m)
  }

  function yargiBitir(m) {
    if (m.durum !== 'yargi') return
    const o = oyuncuBul(m, m.sanik)
    const s = oySay(m.yargi, agirlik(m))
    const sayim = t(`(${s.suclu ?? 0} asılsın, ${s.masum ?? 0} bırakılsın)`, `(${s.suclu ?? 0} hang, ${s.masum ?? 0} spare)`)
    if (o?.canli && yargiKarari(m.yargi, agirlik(m))) {
      o.canli = false
      o.sebep = t(`${m.gun}. gün asıldı`, `hanged on day ${m.gun}`)
      sistem(m, t(`🪢 Liman ${o.ad} adlı kişiyi astı ${sayim}. Rolü: ${rolAdi(o.rol)}`, `🪢 The harbor hanged ${o.ad} ${sayim}. Role: ${rolAdi(o.rol)}`))
      if (o.rol === 'meczup') {
        m.meczupKazandi = true
        sistem(m, t('🎭 Meczup tam da bunu istiyordu. O kazandı, oyun sürüyor.', '🎭 That is exactly what the Drifter wanted. They win; the game goes on.'))
      }
    } else if (o) {
      sistem(m, t(`🕊️ ${o.ad} bırakıldı ${sayim}.`, `🕊️ ${o.ad} was spared ${sayim}.`))
    }
    m.sanik = null
    if (kazananVarMi(m)) return
    geceyeGec(m)
  }

  /** Gece herkes eylemini seçtiyse ya da oylar tamamlandıysa faz erken biter. */
  /** Bir kişi oy hakkının yarısından fazlasını aldıysa kalan oylar sonucu değiştiremez: herkes beklenmez. */
  function cogunlukVar(m, canlilar) {
    const w = agirlik(m)
    const toplam = canlilar.filter((o) => !susuk(m, o)).reduce((t_, o) => t_ + w(o.jid), 0)
    return Object.entries(oySay(m.oylar, w)).some(([hedef, sayi]) => hedef !== 'pas' && sayi * 2 > toplam)
  }

  function erkenBitir(m) {
    const canlilar = m.oyuncular.filter((o) => o.canli)
    if (m.durum === 'gece' && canlilar.filter((o) => eylemiVar(m, o)).every((o) => m.eylemler.has(o.jid))) geceBitir(m)
    else if (m.durum === 'gunduz' && (canlilar.filter((o) => !susuk(m, o)).every((o) => m.oylar.has(o.jid)) || cogunlukVar(m, canlilar))) gunduzBitir(m)
    else if (m.durum === 'yargi' && canlilar.filter((o) => !susuk(m, o) && o.jid !== m.sanik).every((o) => m.yargi.has(o.jid))) yargiBitir(m)
  }

  const ISLEMLER = {
    kur(m, kim) {
      const buGrup = masalar.get(kim.chat)
      // Başka grupta süren oyun yalnızca izlenir, bu grubun kendi masasını kurmasını engellemez.
      if ((m && (m.durum === 'lobi' || oynuyor(m, kim))) || (buGrup && buGrup.durum !== 'bitti')) {
        return { hata: t('Zaten açık bir masa var.', 'There is already an open table.') }
      }
      if (buGrup) kapat(buGrup)
      const yeni = {
        chat: kim.chat, gruplar: new Set(uyelikler(kim).map((u) => u.chat)), kuran: kim.user, durum: 'lobi', gun: 1, surum: ++sonSurum, bitis: 0, zaman: null, sanik: null,
        oyuncular: [], eylemler: new Map(), oylar: new Map(), yargi: new Map(), sohbet: [], sonuc: null, meczupKazandi: false,
      }
      masalar.set(kim.chat, yeni)
      ISLEMLER.katil(yeni, kim)
      sistem(yeni, t(`🌫️ ${ad(kim.user)} Sisli Liman masası kurdu. En az ${MIN_OYUNCU} kişi gerekiyor.`, `🌫️ ${ad(kim.user)} opened a Foggy Harbor table. At least ${MIN_OYUNCU} players needed.`))
      zamanla(yeni, LOBI_MS, () => kapat(yeni))
      return {}
    },
    katil(m, kim) {
      if (!m || m.durum !== 'lobi') return { hata: t('Katılınacak bir lobi yok.', 'There is no lobby to join.') }
      if (koltuk(m, kim)) return {}
      if (m.oyuncular.length >= MAX_OYUNCU) return { hata: t(`Masa dolu (${MAX_OYUNCU} kişi).`, `The table is full (${MAX_OYUNCU} players).`) }
      m.oyuncular.push({
        jid: kim.user, chat: kim.chat, ad: ad(kim.user), rol: null, canli: true, notlar: [], kendini: false, sebep: '', odul: 0,
        mermi: ZIPKIN, yelek: YELEK, acik: false, sustu: 0, kacti: false,
      })
      if (m.oyuncular.length > 1) sistem(m, t(`➕ ${ad(kim.user)} masaya oturdu.`, `➕ ${ad(kim.user)} joined the table.`))
      if (m.zaman) zamanla(m, LOBI_MS, () => kapat(m))
      return {}
    },
    cik(m, kim) {
      const o = m && koltuk(m, kim)
      if (!o) return { hata: t('Masada değilsin.', 'You are not at the table.') }
      if (m.durum === 'lobi') {
        m.oyuncular = m.oyuncular.filter((x) => x !== o)
        sistem(m, t(`➖ ${o.ad} masadan kalktı.`, `➖ ${o.ad} left the table.`))
        if (!m.oyuncular.length) kapat(m)
        else if (m.kuran === o.jid) m.kuran = m.oyuncular[0].jid
        return {}
      }
      if (m.durum === 'bitti' || !o.canli) return {}
      o.kacti = true
      // Oyun sürerken kalkan ölmüş sayılır, rolü açılır.
      o.canli = false
      o.sebep = t('limandan kaçtı', 'fled the harbor')
      sistem(m, t(`🏃 ${o.ad} limandan kaçtı. Rolü: ${rolAdi(o.rol)}`, `🏃 ${o.ad} fled the harbor. Role: ${rolAdi(o.rol)}`))
      if (kazananVarMi(m)) return {}
      if ((m.durum === 'savunma' || m.durum === 'yargi') && m.sanik === o.jid) {
        m.sanik = null
        geceyeGec(m)
        return {}
      }
      erkenBitir(m)
      return {}
    },
    basla(m, kim) {
      if (!m || m.durum !== 'lobi') return { hata: t('Başlatılacak bir lobi yok.', 'There is no lobby to start.') }
      if (!kendisi(kim, m.kuran)) return { hata: t('Oyunu yalnızca masayı kuran başlatır.', 'Only whoever opened the table can start.') }
      if (m.oyuncular.length < MIN_OYUNCU) return { hata: t(`En az ${MIN_OYUNCU} kişi gerekiyor.`, `At least ${MIN_OYUNCU} players are needed.`) }
      const roller = rolDagit(m.oyuncular.length, rnd)
      m.oyuncular.forEach((o, i) => { o.rol = roller[i] })
      const kotu = roller.filter(kotuMu).length
      const tarafsiz = roller.filter((r) => !kotuMu(r) && takimi(r) !== 'liman').length
      sistem(m, t(`🎲 Roller dağıtıldı: ${m.oyuncular.length} kişi, ${kotu} kaçakçı, ${tarafsiz} tarafsız.`, `🎲 Roles dealt: ${m.oyuncular.length} players, ${kotu} smuggler${kotu > 1 ? 's' : ''}, ${tarafsiz} neutral.`))
      geceBaslat(m)
      return {}
    },
    iptal(m, kim) {
      if (!m || m.durum !== 'lobi') return { hata: t('İptal edilecek bir lobi yok.', 'There is no lobby to cancel.') }
      if (!kendisi(kim, m.kuran)) return { hata: t('Lobiyi yalnızca kuran kapatır.', 'Only whoever opened the lobby can close it.') }
      kapat(m)
      return {}
    },
    eylem(m, kim, { hedef }) {
      const o = m && koltuk(m, kim)
      if (!o || m.durum !== 'gece' || !o.canli) return { hata: t('Şu an gece eylemi yapamazsın.', 'You cannot act at night right now.') }
      const tur = ROLLER[o.rol].gece
      if (!tur) return { hata: t('Senin gece eylemin yok.', 'You have no night action.') }
      if (!eylemiVar(m, o)) return { hata: tur === 'zipkin' && o.mermi > 0 ? t('Zıpkın ikinci geceden itibaren atılır.', 'You can throw harpoons from the second night on.') : t('Eylem hakkın kalmadı.', 'You have no uses left.') }
      if (hedef === 'pas') {
        m.eylemler.set(o.jid, { tur, hedef: 'pas' })
        erkenBitir(m)
        return {}
      }
      const h = oyuncuBul(m, hedef)
      if (!hedefUygun(m, o, h)) return { hata: t('Bu kişiyi seçemezsin.', 'You cannot pick that person.') }
      // Aynı hedefe ikinci dokunuş seçimi geri alır.
      if (m.eylemler.get(o.jid)?.hedef === h.jid) {
        m.eylemler.delete(o.jid)
        return {}
      }
      m.eylemler.set(o.jid, { tur, hedef: h.jid })
      if (kotuMu(o.rol)) {
        const ne = tur === 'oldur' ? t('hedef', 'target') : tur === 'sustur' ? t('şantaj', 'blackmail') : t('damga', 'frame')
        sistem(m, `${ROLLER[o.rol].emoji} ${o.ad}: ${ne} ${h.ad}`, 'kacakci')
      }
      erkenBitir(m)
      return {}
    },
    oy(m, kim, { hedef }) {
      const o = m && koltuk(m, kim)
      if (!o || m.durum !== 'gunduz' || !o.canli) return { hata: t('Şu an oy veremezsin.', 'You cannot vote right now.') }
      if (susuk(m, o)) return { hata: t('Bugün şantaj altındasın, oy veremezsin.', 'You are blackmailed today and cannot vote.') }
      if (hedef !== 'pas') {
        const h = oyuncuBul(m, hedef)
        if (!h?.canli || h.jid === o.jid) return { hata: t('Bu kişiye oy verilemez.', 'You cannot vote for that person.') }
        if (m.oylar.get(o.jid) === h.jid) {
          m.oylar.delete(o.jid)
          sistem(m, t(`🗳️ ${o.ad} oyunu geri aldı`, `🗳️ ${o.ad} took back their vote`))
          return {}
        }
        sistem(m, `🗳️ ${o.ad} → ${h.ad}`)
      } else {
        sistem(m, t(`🗳️ ${o.ad} pas geçti`, `🗳️ ${o.ad} passed`))
      }
      m.oylar.set(o.jid, hedef)
      erkenBitir(m)
      return {}
    },
    karar(m, kim, { hedef }) {
      const o = m && koltuk(m, kim)
      if (!o || m.durum !== 'yargi' || !o.canli) return { hata: t('Şu an karar veremezsin.', 'You cannot give a verdict right now.') }
      if (o.jid === m.sanik) return { hata: t('Kendi davanda oy veremezsin.', 'You cannot vote in your own trial.') }
      if (susuk(m, o)) return { hata: t('Bugün şantaj altındasın, oy veremezsin.', 'You are blackmailed today and cannot vote.') }
      if (hedef !== 'suclu' && hedef !== 'masum') return { hata: t('Asılsın ya da bırakılsın seç.', 'Pick hang or spare.') }
      m.yargi.set(o.jid, hedef)
      erkenBitir(m)
      return {}
    },
    acikla(m, kim) {
      const o = m && koltuk(m, kim)
      if (!o?.canli || o.rol !== 'kaptan' || o.acik) return { hata: t('Açıklayacak bir kimliğin yok.', 'You have nothing to reveal.') }
      if (!['gunduz', 'savunma', 'yargi'].includes(m.durum)) return { hata: t('Kimliğini yalnızca gündüz açıklayabilirsin.', 'You can only reveal by day.') }
      o.acik = true
      sistem(m, t(`⚓ ${o.ad} kaptan şapkasını taktı: o KAPTAN! Oyu artık 3 sayılıyor.`, `⚓ ${o.ad} puts on the captain's hat: they are the CAPTAIN! Their vote now counts as 3.`))
      return {}
    },
    yaz(m, kim, { metin, kanal }) {
      const temiz = String(metin ?? '').replace(/\s+/g, ' ').trim().slice(0, MESAJ_AZAMI)
      if (!m || !temiz) return {}
      const o = koltuk(m, kim)
      const k = kanalSec(m, o, kanal)
      if (!k) return { hata: t('Şu an buraya yazamazsın.', 'You cannot write here right now.') }
      // Telsizci ölülere adsız yazar: adı ölüler kanalına düşmez.
      const telsiz = k === 'olu' && o?.canli && o.rol === 'telsizci'
      m.sohbet.push({ kim: o ? o.jid : kim.user, ad: telsiz ? t('📻 Telsiz', '📻 Radio') : o ? o.ad : ad(kim.user), metin: temiz, kanal: k, zaman: saat(), telsiz })
      if (m.sohbet.length > SOHBET_TUT) m.sohbet.splice(0, m.sohbet.length - SOHBET_TUT)
      return {}
    },
  }

  /**
   * Yazılabilecek kanal. Lobide ve bitince herkes genele. Ölüler ölülere. Kaçakçılar kendi kanalına her zaman.
   * Gece genel kapalı, telsizci ölülere yazar. Savunmada yalnızca sanık konuşur, şantajlı gündüz susar.
   */
  function kanalSec(m, o, istenen) {
    if (m.durum === 'lobi' || m.durum === 'bitti') return 'genel'
    if (!o) return null
    if (!o.canli) return 'olu'
    if (istenen === 'kacakci' && kotuMu(o.rol)) return 'kacakci'
    if (m.durum === 'gece') return kotuMu(o.rol) ? 'kacakci' : o.rol === 'telsizci' ? 'olu' : null
    if (susuk(m, o)) return null
    if (m.durum === 'savunma') return o.jid === m.sanik ? 'genel' : null
    return 'genel'
  }

  function islem(kim, alanlar) {
    const k = `${kim.chat}|${kim.user}`
    const simdi = saat()
    if (simdi - (sonYazma.get(k) ?? 0) < ARALIK_MS) return { hata: t('Biraz yavaş.', 'Slow down.') }
    sonYazma.set(k, simdi)
    const ad_ = alanlar.islem
    const fn = Object.hasOwn(ISLEMLER, ad_) ? ISLEMLER[ad_] : null
    if (!fn) return { hata: t('Böyle bir işlem yok.', 'No such action.') }
    const m = masaBul(kim)
    const s = fn(m, kim, alanlar)
    for (const x of new Set([m, masaBul(kim)])) if (x && masalar.get(x.chat) === x) degisti(x)
    return s
  }

  /**
   * Masanın bu oyuncuya görünen hali. Roller yalnızca sahibine, kaçakçılara birbirine, ölülere, açıklanan kaptana
   * ve biten masada herkese açılır. Sohbet kayıtları kimlik taşımaz: telsizcinin kim olduğu sayfadan okunmasın.
   */
  function gorunum(kim) {
    const m = masaBul(kim)
    const simdi = saat()
    if (!m) return { masa: null, simdi }
    const ben = koltuk(m, kim) ?? null
    const bitti = m.durum === 'bitti'
    const takimdan = Boolean(ben?.rol && kotuMu(ben.rol))
    const kanallar = new Set(['genel'])
    if (takimdan || bitti) kanallar.add('kacakci')
    if ((ben && !ben.canli) || ben?.rol === 'telsizci' || bitti) kanallar.add('olu')
    const rolGorunur = (o) => bitti || o === ben || !o.canli || o.acik || (takimdan && kotuMu(o.rol))
    const oySayim = oySay(m.oylar, agirlik(m))
    const gorunen = m.sohbet.filter((s) => kanallar.has(s.kanal))
    const balon = new Map()
    for (const s of gorunen) if (s.kim && !s.telsiz && simdi - s.zaman < BALON_MS) balon.set(s.kim, { metin: s.metin, kanal: s.kanal })
    const benimEylem = ben ? m.eylemler.get(ben.jid)?.hedef ?? null : null
    const eylemTuru = ben && m.durum === 'gece' && eylemiVar(m, ben) ? ROLLER[ben.rol].gece : null
    const yargi = oySay(m.yargi, agirlik(m))
    return {
      simdi,
      masa: {
        baskaGrup: m.chat !== kim.chat, durum: m.durum, gun: m.gun, bitis: m.bitis, surum: m.surum, kuran: m.kuran, sonuc: m.sonuc, meczupKazandi: m.meczupKazandi,
        sanik: m.sanik, yargi: { suclu: yargi.suclu ?? 0, masum: yargi.masum ?? 0 },
        oyuncular: m.oyuncular.map((o) => ({
          jid: o.jid, ad: o.ad, canli: o.canli, sebep: o.sebep, ben: o === ben, odul: bitti ? o.odul : 0,
          rol: rolGorunur(o) ? o.rol : null, oy: oySayim[o.jid] ?? 0, oyVerdi: m.oylar.has(o.jid), acik: o.acik,
          sustu: o.canli && susuk(m, o) && m.durum !== 'gece', arkadas: Boolean(takimdan && o !== ben && kotuMu(o.rol)),
          secilebilir: Boolean(eylemTuru && hedefUygun(m, ben, o)), secili: benimEylem === o.jid, oyum: Boolean(ben) && m.oylar.get(ben.jid) === o.jid,
          balon: balon.get(o.jid) ?? null,
          // Gündüz oylar herkese açıktır (sohbete de düşer); gece seçimi yalnızca takım arkadaşına görünür.
          oyHedef: m.durum === 'gunduz' ? m.oylar.get(o.jid) ?? null : null,
          geceHedef: takimdan && m.durum === 'gece' && o !== ben && kotuMu(o.rol) ? m.eylemler.get(o.jid)?.hedef ?? null : null,
        })),
        pas: oySayim.pas ?? 0,
        sohbet: gorunen.slice(-80).map((s) => ({ ad: s.ad, metin: s.metin, kanal: s.kanal, zaman: s.zaman, sistem: !s.kim, benim: Boolean(ben && s.kim === ben.jid) })),
        yazilabilir: kanalSec(m, ben, takimdan && m.durum === 'gece' ? 'kacakci' : 'genel'),
      },
      ben: ben && {
        jid: ben.jid, rol: ben.rol, canli: ben.canli, notlar: ben.notlar, kendini: ben.kendini, mermi: ben.mermi, yelek: ben.yelek,
        acik: ben.acik, sustu: susuk(m, ben), eylemTuru, eylem: benimEylem, oy: m.oylar.get(ben.jid) ?? null,
        karar: m.yargi.get(ben.jid) ?? null, takimdan,
      },
    }
  }

  const surum = (kim) => masaBul(kim)?.surum ?? 0

  /** Kumarhane lobisindeki afiş için: katılınabilecek lobinin kişi sayısı, yoksa 0. */
  function acikLobi(kim) {
    const m = masaBul(kim)
    return m?.durum === 'lobi' ? m.oyuncular.length : 0
  }

  /** Herhangi bir masa değişince çağrılır (SSE). Dönen işlev dinlemeyi bırakır. */
  function dinle(fn) {
    dinleyiciler.add(fn)
    return () => dinleyiciler.delete(fn)
  }

  return { islem, gorunum, surum, acikLobi, dinle, _masalar: masalar }
}
