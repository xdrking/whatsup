// Tombala ve Bom'un ortak masası (Faz 139): biri açar, lobide herkes WhatsApp'tan ya da panelden aynı ücretle katılır,
// süre dolunca oyun başlar. Masa Roket gibi veritabanındadır: bot ve panel ayrı süreçtir, ikisi de aynı masaya yazar.
// Para oyuncular arasındadır (`.vs`, `.poker` gibi): kasa, hazine ve günlük tavan yoktur, XP basılmaz ve yanmaz.
import { getDb } from './db.js'
import logger from './logger.js'
import { getStats, pokerKalk, xpCek } from './stats.js'
import { t } from './dil.js'

/** Turu açan "başlat" derse kalan süre buna iner; son anda katılan yetişsin. */
export const ERKEN_MS = 5000
/** Biten turun sonucu bu kadar gösterilir. */
export const SONUC_MS = 90_000
const TUR_SAKLA = 20

const coz = (tur) => tur && { ...tur, veri: JSON.parse(tur.veri) }
const acikTur = (db, oyun, chat) => coz(db.prepare("SELECT * FROM masa_tur WHERE chat_jid = ? AND oyun = ? AND durum = 'acik'").get(chat, oyun))
const biletler = (db, id) => db.prepare('SELECT * FROM masa_bilet WHERE tur_id = ? ORDER BY sira').all(id).map((b) => ({ ...b, veri: JSON.parse(b.veri) }))
const veriYaz = (db, id, veri) => db.prepare('UPDATE masa_tur SET veri = ? WHERE id = ?').run(JSON.stringify(veri), id)

/** Havuzdaki toplam XP. */
export const havuz = (liste) => liste.reduce((a, b) => a + b.miktar, 0)

/** Biletleri öder ve turu kapatır. `odemeler` yoksa tur iptaldir, herkes parasını geri alır (karneye yazılmaz). */
function kapat(db, tur, liste, { bitis, odemeler = null }, now) {
  for (const b of liste) {
    const odeme = odemeler ? odemeler.get(b.user_jid) ?? 0 : b.miktar
    const s = pokerKalk({ chatJid: tur.chat_jid, userJid: b.user_jid, giris: b.miktar, kalan: odeme, kaydet: Boolean(odemeler), oyun: tur.oyun, sonucId: `${tur.oyun}-${tur.id}`, now })
    if (!s) throw new Error(t('Masa ödemesi yazılamadı', 'Could not write the table payout'))
    db.prepare('UPDATE masa_bilet SET fark = ? WHERE tur_id = ? AND user_jid = ?').run(s.fark, tur.id, b.user_jid)
  }
  db.prepare('UPDATE masa_tur SET durum = ?, bitis = ? WHERE id = ?').run(odemeler ? 'bitti' : 'iptal', bitis, tur.id)
  const eski = db.prepare('SELECT id FROM masa_tur WHERE chat_jid = ? AND oyun = ? ORDER BY id DESC LIMIT 1 OFFSET ?').get(tur.chat_jid, tur.oyun, TUR_SAKLA)
  if (!eski) return
  db.prepare('DELETE FROM masa_bilet WHERE tur_id IN (SELECT id FROM masa_tur WHERE chat_jid = ? AND oyun = ? AND id <= ?)').run(tur.chat_jid, tur.oyun, eski.id)
  db.prepare('DELETE FROM masa_tur WHERE chat_jid = ? AND oyun = ? AND id <= ?').run(tur.chat_jid, tur.oyun, eski.id)
}

/**
 * Oyunun masasını kurar. `kural`:
 * - `lobiMs`, `enAz`, `azami` (kişi), `azamiAdet` (kişi başı bilet)
 * - `kur()` turun gizli verisi, `bilet(adet)` biletin verisi (dizi, sonradan alınan eklenir)
 * - `bitti(tur, biletler, now)` bittiyse `{ bitis, odemeler: Map }`, sürüyorsa null. Saf olmalı, iki kez çağrılır.
 */
export function ortakMasa(oyun, kural) {
  const { lobiMs, enAz, azami, azamiAdet = 1 } = kural
  const adim = (tur, liste, now) => (liste.length < enAz ? { bitis: tur.baslangic } : kural.bitti(tur, liste, now))

  function ilerletIcinde(db, chatJid, now) {
    const tur = acikTur(db, oyun, chatJid)
    if (!tur || now < tur.baslangic) return
    const liste = biletler(db, tur.id)
    const son = adim(tur, liste, now)
    if (son) kapat(db, tur, liste, son, now)
  }

  /** Masayı saate getirir. Bot saniyede bir, panel her bakışta çağırır; tur bir kez kapanır. */
  function ilerlet(chatJid, now = Date.now()) {
    try {
      const db = getDb()
      const tur = db && acikTur(db, oyun, chatJid)
      // Yapacak iş yoksa yazma kilidi alınmaz: panel saniyede birkaç kez bakar.
      if (!tur || now < tur.baslangic || !adim(tur, biletler(db, tur.id), now)) return
      db.transaction(() => ilerletIcinde(db, chatJid, now)).immediate()
    } catch (err) {
      logger.error({ err, chatJid, oyun }, t('Masa ilerletilemedi', 'Could not advance the table'))
    }
  }

  /**
   * Masaya katılır; masa yoksa `fiyat` ile açar. Açık masada fiyat verilirse masanınkiyle aynı olmalıdır.
   * @returns {{ yok?: true, basladi?: true, dolu?: true, fiyat?: number, farkli?: true, sinir?: number, yetersiz?: true, xp?: number, acti?: boolean, baslangic?: number, kisi?: number, bilet?: object } | null}
   */
  function katil({ chatJid, userJid, fiyat = 0, adet = 1, kaynak, now = Date.now() }) {
    try {
      const db = getDb()
      if (!db) return null
      return db.transaction(() => {
        ilerletIcinde(db, chatJid, now)
        let tur = acikTur(db, oyun, chatJid)
        if (!tur && !fiyat) return { yok: true }
        if (tur && now >= tur.baslangic) return { basladi: true }
        if (tur && fiyat && fiyat !== tur.fiyat) return { farkli: true, fiyat: tur.fiyat }
        const liste = tur ? biletler(db, tur.id) : []
        const eski = liste.find((b) => b.user_jid === userJid)
        if ((eski?.adet ?? 0) + adet > azamiAdet) return { sinir: azamiAdet, bilet: eski, baslangic: tur?.baslangic }
        if (!eski && liste.length >= azami) return { dolu: true }

        const birim = tur?.fiyat ?? fiyat
        const cekim = xpCek({ chatJid, userJid, miktar: birim * adet })
        if (!cekim) throw new Error(t('Bahis alınamadı', 'Could not take the bet'))
        if (cekim.yetersiz) return { yetersiz: true, xp: cekim.xp, fiyat: birim }

        const acti = !tur
        if (acti) {
          const { lastInsertRowid } = db.prepare("INSERT INTO masa_tur (chat_jid, oyun, acan, fiyat, baslangic, veri, durum, duyuru) VALUES (?, ?, ?, ?, ?, ?, 'acik', ?)")
            .run(chatJid, oyun, userJid, birim, now + lobiMs, JSON.stringify(kural.kur()), kaynak === 'wa' ? 1 : 0)
          tur = { id: Number(lastInsertRowid), baslangic: now + lobiMs, fiyat: birim }
        } else if (kaynak === 'wa') db.prepare('UPDATE masa_tur SET duyuru = 1 WHERE id = ? AND duyuru < 1').run(tur.id)

        const yeni = kural.bilet(adet)
        if (eski) {
          db.prepare('UPDATE masa_bilet SET miktar = miktar + ?, adet = adet + ?, veri = ? WHERE tur_id = ? AND user_jid = ?')
            .run(birim * adet, adet, JSON.stringify([...eski.veri, ...yeni]), tur.id, userJid)
        } else {
          db.prepare('INSERT INTO masa_bilet (tur_id, chat_jid, user_jid, sira, miktar, adet, kaynak, veri) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
            .run(tur.id, chatJid, userJid, liste.length + 1, birim * adet, adet, kaynak, JSON.stringify(yeni))
        }
        const son = biletler(db, tur.id)
        return { acti, fiyat: birim, baslangic: tur.baslangic, kisi: son.length, bilet: son.find((b) => b.user_jid === userJid) }
      }).immediate()
    } catch (err) {
      logger.error({ err, chatJid, userJid, oyun }, t('Masaya oturulamadı', 'Could not join the table'))
      return null
    }
  }

  /** Turu açan beklemeden başlatır. @returns {'oldu' | 'az' | 'yok'} */
  function baslat({ chatJid, userJid, now = Date.now() }) {
    try {
      const db = getDb()
      const tur = db && acikTur(db, oyun, chatJid)
      if (!tur || tur.acan !== userJid || tur.baslangic <= now + ERKEN_MS) return 'yok'
      if (biletler(db, tur.id).length < enAz) return 'az'
      return db.prepare("UPDATE masa_tur SET baslangic = ? WHERE id = ? AND durum = 'acik' AND baslangic > ?").run(now + ERKEN_MS, tur.id, now + ERKEN_MS).changes ? 'oldu' : 'yok'
    } catch (err) {
      logger.error({ err, chatJid, oyun }, t('Masa başlatılamadı', 'Could not start the table'))
      return 'yok'
    }
  }

  /** Süren turun verisini değiştirir; `degistir(tur, biletler)` sonucu döner, `veri` alanı varsa yazılır. */
  function hamle(chatJid, now, degistir) {
    try {
      const db = getDb()
      if (!db) return null
      return db.transaction(() => {
        ilerletIcinde(db, chatJid, now)
        const tur = acikTur(db, oyun, chatJid)
        if (!tur || now < tur.baslangic) return { yok: true }
        const s = degistir(tur, biletler(db, tur.id))
        if (s.veri) veriYaz(db, tur.id, s.veri)
        return s
      }).immediate()
    } catch (err) {
      logger.error({ err, chatJid, oyun }, t('Hamle işlenemedi', 'Could not process the move'))
      return null
    }
  }

  /** Son tur, GİZLİ verisiyle: çağıran oyun, sayfaya ve mesaja yalnızca görülebilecek kısmı verir. */
  function oku(chatJid, now = Date.now()) {
    const bos = { faz: 'bos', id: 0, acan: '', fiyat: 0, baslangic: 0, bitis: 0, duyuru: 0, haber: 0, veri: null, biletler: [] }
    try {
      const db = getDb()
      if (!db) return bos
      ilerlet(chatJid, now)
      const tur = coz(db.prepare('SELECT * FROM masa_tur WHERE chat_jid = ? AND oyun = ? ORDER BY id DESC LIMIT 1').get(chatJid, oyun))
      if (!tur) return bos
      return { ...tur, faz: tur.durum !== 'acik' ? tur.durum : now < tur.baslangic ? 'lobi' : 'oyun', biletler: biletler(db, tur.id) }
    } catch (err) {
      logger.error({ err, chatJid, oyun }, t('Masa okunamadı', 'Could not read the table'))
      return bos
    }
  }

  return { oyun, katil, baslat, hamle, oku, ilerlet }
}

/** Kumar şartı için cüzdan. */
export const cuzdan = (chatJid, userJid) => getStats(chatJid, userJid).xp
