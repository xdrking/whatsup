// Roket (Faz 138): grubun ortak, canlı crash turu. Biri turu açar, 60 saniyede herkes WhatsApp'tan ya da panelden
// biner, roket kalkar, herkes istediği an çeker. Tur bellekte değil veritabanındadır: bot ve panel ayrı süreçtir ve
// aynı tura yazar, yeniden başlatma da yarım turun parasını yakmaz.
// Uçuş saklanmaz, saatten hesaplanır: çarpan(kalkıştan beri geçen süre). Patlama noktası tur açılırken çekilir ve
// tur bitene kadar hiçbir yere verilmez.
import { getDb } from './db.js'
import { CRASH_EN_COK, crashNoktasi } from './kumar.js'
import logger from './logger.js'
import { getStats, kumarOde, xpCek } from './stats.js'
import { t } from './dil.js'

export const LOBI_MS = 60_000
// Turu açan "şimdi kaldır" derse kalan süre buna iner; son anda binen yetişsin.
export const ERKEN_MS = 5000
// 2x ~9 sn, 10x ~29 sn, 100x ~58 sn, 1000x ~86 sn.
export const HIZ = 0.00008
/** Hedef yazılmayan bilet elle çekilir; roket tepeye varırsa kendiliğinden çekilir. */
export const ELLE = CRASH_EN_COK
const EN_AZ_CEKIS = 1.01
const TUR_SAKLA = 50
/** Biten turun sonucu bu kadar gösterilir. */
export const SONUC_MS = 60_000

const kirp = (x) => Math.floor(x * 100 + 1e-6) / 100

/** Kalkıştan `ms` sonra roketin çarpanı, iki basamağa aşağı yuvarlanmış. */
export const carpanAni = (ms) => (ms <= 0 ? 1 : Math.min(ELLE, kirp(Math.exp(HIZ * ms))))
/** Roketin bu çarpana vardığı an (kalkıştan sonra ms). */
export const carpanSuresi = (carpan) => Math.log(carpan) / HIZ
export const roketNoktasi = (rnd) => Math.min(ELLE, crashNoktasi(rnd))

const acikTur = (db, chatJid) => db.prepare("SELECT * FROM roket_tur WHERE chat_jid = ? AND durum = 'acik'").get(chatJid)
const biletler = (db, id) => db.prepare('SELECT * FROM roket_bilet WHERE tur_id = ? ORDER BY sira').all(id)

// Bilet ve ödeme aynı transaction'da kapanır: para yazılamazsa bilet açık kalır, sonraki bakışta yeniden denenir.
function biletKapat(db, tur, bilet, cekis, now) {
  const odeme = cekis ? Math.floor(bilet.miktar * cekis) : 0
  const s = kumarOde({
    chatJid: tur.chat_jid, userJid: bilet.user_jid, bahis: bilet.miktar, odeme, oyun: 'roket',
    tavansiz: bilet.kaynak === 'panel', sonucId: `roket-${tur.id}`, now,
  })
  if (!s) throw new Error(t('Roket ödemesi yazılamadı', 'Could not write the rocket payout'))
  const ek = [
    s.kasa ? `🎁 ${s.kasa.ad}` : '',
    s.nazar ? t('🧿 kaybın yarısı kurtuldu', '🧿 half the loss saved') : '',
    s.kesilen ? t('🏦 günlük tavan doldu', '🏦 daily cap reached') : '',
  ].filter(Boolean).join(' · ')
  db.prepare('UPDATE roket_bilet SET durum = ?, cekis = ?, fark = ?, ek = ? WHERE tur_id = ? AND user_jid = ?')
    .run(cekis ? 'cekti' : 'yandi', cekis, s.fark, ek, tur.id, bilet.user_jid)
  return s
}

function ilerlet(db, chatJid, now) {
  const tur = acikTur(db, chatJid)
  if (!tur || now < tur.kalkis) return
  const gecen = now - tur.kalkis
  const patladi = gecen >= carpanSuresi(tur.nokta)
  const varilan = patladi ? tur.nokta : carpanAni(gecen)
  const acik = biletler(db, tur.id).filter((b) => b.durum === 'acik')
  for (const b of acik) {
    if (b.hedef <= varilan) biletKapat(db, tur, b, b.hedef, now)
    else if (patladi) biletKapat(db, tur, b, 0, now)
  }
  if (!patladi) return
  db.prepare("UPDATE roket_tur SET durum = 'bitti', bitis = ? WHERE id = ?").run(Math.floor(tur.kalkis + carpanSuresi(tur.nokta)), tur.id)
  const eski = db.prepare('SELECT id FROM roket_tur WHERE chat_jid = ? ORDER BY id DESC LIMIT 1 OFFSET ?').get(chatJid, TUR_SAKLA)
  if (eski) {
    db.prepare('DELETE FROM roket_bilet WHERE chat_jid = ? AND tur_id <= ?').run(chatJid, eski.id)
    db.prepare('DELETE FROM roket_tur WHERE chat_jid = ? AND id <= ?').run(chatJid, eski.id)
  }
}

/**
 * Turu saate getirir: hedefine varan biletleri öder, roket patladıysa turu kapatır. Bot saniyede bir, panel her
 * bakışta çağırır; ikisi aynı anda çağırsa da bilet bir kez kapanır (durum transaction içinde yeniden okunur).
 */
export function roketIlerlet(chatJid, now = Date.now()) {
  try {
    const db = getDb()
    const tur = db && acikTur(db, chatJid)
    if (!tur || now < tur.kalkis) return
    const varilan = carpanAni(now - tur.kalkis)
    const patladi = now - tur.kalkis >= carpanSuresi(tur.nokta)
    // Yapacak iş yoksa yazma kilidi alınmaz: panel uçuşta saniyede birkaç kez bakar.
    if (!patladi && !db.prepare("SELECT 1 FROM roket_bilet WHERE tur_id = ? AND durum = 'acik' AND hedef <= ?").get(tur.id, varilan)) return
    db.transaction(() => ilerlet(db, chatJid, now)).immediate()
  } catch (err) {
    logger.error({ err, chatJid }, t('Roket turu ilerletilemedi', 'Could not advance the rocket round'))
  }
}

/**
 * Açık tura bilet alır, tur yoksa açar. Kişi başı tur başına bir bilet.
 * @param {{ kaynak: 'wa' | 'panel' }} p
 * @returns {{ ucusta?: true, zaten?: object, yetersiz?: true, xp?: number, acti?: boolean, kalkis?: number, kisi?: number } | null}
 */
export function roketBin({ chatJid, userJid, miktar, hedef = ELLE, kaynak, now = Date.now(), rnd }) {
  try {
    const db = getDb()
    if (!db) return null
    return db.transaction(() => {
      ilerlet(db, chatJid, now)
      let tur = acikTur(db, chatJid)
      if (tur && now >= tur.kalkis) return { ucusta: true }
      const eski = tur && db.prepare('SELECT * FROM roket_bilet WHERE tur_id = ? AND user_jid = ?').get(tur.id, userJid)
      if (eski) return { zaten: eski, kalkis: tur.kalkis }

      const cekim = xpCek({ chatJid, userJid, miktar })
      if (!cekim) throw new Error(t('Bahis alınamadı', 'Could not take the bet'))
      if (cekim.yetersiz) return { yetersiz: true, xp: cekim.xp }

      const acti = !tur
      if (acti) {
        const { lastInsertRowid } = db.prepare("INSERT INTO roket_tur (chat_jid, acan, kalkis, nokta, durum, duyuru) VALUES (?, ?, ?, ?, 'acik', ?)")
          .run(chatJid, userJid, now + LOBI_MS, roketNoktasi(rnd), kaynak === 'wa' ? 1 : 0)
        tur = { id: Number(lastInsertRowid), kalkis: now + LOBI_MS }
      } else if (kaynak === 'wa') {
        // WhatsApp'tan binen varsa sonuç gruba yazılır; açılış duyurusunun yerini botun yanıtı tutar.
        db.prepare('UPDATE roket_tur SET duyuru = 1 WHERE id = ? AND duyuru < 1').run(tur.id)
      }
      const kisi = db.prepare('SELECT COUNT(*) AS n FROM roket_bilet WHERE tur_id = ?').get(tur.id).n + 1
      db.prepare("INSERT INTO roket_bilet (tur_id, chat_jid, user_jid, sira, miktar, hedef, kaynak, durum) VALUES (?, ?, ?, ?, ?, ?, ?, 'acik')")
        .run(tur.id, chatJid, userJid, kisi, miktar, hedef, kaynak)
      return { acti, kalkis: tur.kalkis, kisi, xp: cekim.xp }
    }).immediate()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Rokete binilemedi', 'Could not board the rocket'))
    return null
  }
}

/**
 * Uçuştaki bileti o anki çarpandan çeker. Çarpanı sunucunun saati belirler, istemci söylemez.
 * @returns {{ yok?: true, yerde?: number, erken?: true, once?: object, cekis?: number, fark?: number, xp?: number, ek?: string } | null}
 */
export function roketCek({ chatJid, userJid, now = Date.now() }) {
  try {
    const db = getDb()
    if (!db) return null
    return db.transaction(() => {
      const tur = acikTur(db, chatJid) ?? db.prepare('SELECT * FROM roket_tur WHERE chat_jid = ? ORDER BY id DESC LIMIT 1').get(chatJid)
      if (!tur) return { yok: true }
      ilerlet(db, chatJid, now)
      const oku = () => db.prepare('SELECT * FROM roket_bilet WHERE tur_id = ? AND user_jid = ?').get(tur.id, userJid)
      const bilet = oku()
      // Biten turun haberi bir dakika geçerlidir, sonra "geç kaldın" demek anlamsızdır.
      if (!bilet || (tur.durum === 'bitti' && now - tur.bitis > SONUC_MS)) return { yok: true }
      if (bilet.durum !== 'acik') return { once: bilet, nokta: tur.nokta }
      if (now < tur.kalkis) return { yerde: tur.kalkis - now }
      const cekis = carpanAni(now - tur.kalkis)
      if (cekis < EN_AZ_CEKIS) return { erken: true }
      const s = biletKapat(db, tur, bilet, cekis, now)
      return { cekis, fark: s.fark, xp: s.xp, ek: oku().ek }
    }).immediate()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Roketten çekilemedi', 'Could not cash out of the rocket'))
    return null
  }
}

/** Turu açan beklemeden kaldırır. @returns {boolean} */
export function roketKaldir({ chatJid, userJid, now = Date.now() }) {
  try {
    return getDb()?.prepare("UPDATE roket_tur SET kalkis = ? WHERE chat_jid = ? AND acan = ? AND durum = 'acik' AND kalkis > ?")
      .run(now + ERKEN_MS, chatJid, userJid, now + ERKEN_MS).changes > 0
  } catch (err) {
    logger.error({ err, chatJid }, t('Roket kaldırılamadı', 'Could not launch the rocket'))
    return false
  }
}

/**
 * Grubun son turu ve biletleri. Patlama noktası yalnızca biten turda döner.
 * @returns {{ faz: 'bos' | 'lobi' | 'ucus' | 'bitti', id: number, acan: string, kalkis: number, nokta: number | null, bitis: number, biletler: object[], gecmis: number[] }}
 */
export function roketDurumu(chatJid, now = Date.now()) {
  const bos = { faz: 'bos', id: 0, acan: '', kalkis: 0, nokta: null, bitis: 0, biletler: [], gecmis: [] }
  try {
    const db = getDb()
    if (!db) return bos
    roketIlerlet(chatJid, now)
    const tur = db.prepare('SELECT * FROM roket_tur WHERE chat_jid = ? ORDER BY id DESC LIMIT 1').get(chatJid)
    if (!tur) return bos
    const gecmis = db.prepare("SELECT nokta FROM roket_tur WHERE chat_jid = ? AND durum = 'bitti' ORDER BY id DESC LIMIT 12").all(chatJid).map((r) => r.nokta)
    const bitti = tur.durum === 'bitti'
    return {
      faz: bitti ? 'bitti' : now < tur.kalkis ? 'lobi' : 'ucus',
      id: tur.id, acan: tur.acan, kalkis: tur.kalkis, nokta: bitti ? tur.nokta : null, bitis: tur.bitis, biletler: biletler(db, tur.id), gecmis,
    }
  } catch (err) {
    logger.error({ err, chatJid }, t('Roket turu okunamadı', 'Could not read the rocket round'))
    return bos
  }
}

/** Kumar şartı için cüzdan. */
export const roketXp = (chatJid, userJid) => getStats(chatJid, userJid).xp
