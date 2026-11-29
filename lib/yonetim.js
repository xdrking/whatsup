// Yönetim paneli (Faz 90): yöneticiler, tek kullanımlık giriş kodu, işlem kaydı ve panelin bota bıraktığı işler.
// Bot (kod üretme, iş işleme) ve panel (giriş, iş kuyruğa koyma) aynı tabloları kullanır.
import { createHash, randomInt } from 'node:crypto'
import { getDb } from './db.js'
import logger from './logger.js'
import { t } from './dil.js'

export const KOD_MS = 10 * 60_000
// Aynı gruba iki duyuru arasında en az bu kadar süre (bot sahibinin kararı).
export const DUYURU_ARALIGI_MS = 10 * 60_000
export const DUYURU_AZAMI = 2000
// Bot her turda nabzını yazar; panel bundan eskisini "çevrimdışı" sayar.
export const NABIZ_ESIGI_MS = 30_000

/** Roller güçlüden zayıfa. Sahip yalnızca `.env`'deki sahiptir. */
export const ROLLER = {
  sahip: { ad: t('Sahip', 'Owner'), emoji: '👑' },
  yonetici: { ad: t('Yönetici', 'Admin'), emoji: '🛡️' },
  moderator: { ad: t('Moderatör', 'Moderator'), emoji: '🎙️' },
}

/** Hangi rol neyi yapar. Sayfa ve işlem aynı izin adını kullanır. */
export const IZINLER = {
  gosterge: ['sahip', 'yonetici', 'moderator'],
  duyuru: ['sahip', 'yonetici', 'moderator'],
  ekonomi: ['sahip', 'yonetici'],
  kasa: ['sahip', 'yonetici'],
  kayit: ['sahip', 'yonetici'],
  yoneticiler: ['sahip'],
  // Faz 92: yedek ve reborn yalnızca sahibin.
  sistem: ['sahip'],
  // Faz 91: moderatör üyeleri görür ve susturur; hapis, ambargo, unvan, panel hesabı yöneticinindir.
  uyeler: ['sahip', 'yonetici', 'moderator'],
  moderasyon: ['sahip', 'yonetici', 'moderator'],
  uyeDuzelt: ['sahip', 'yonetici'],
  devlet: ['sahip', 'yonetici'],
  darbe: ['sahip'],
  kumarhane: ['sahip', 'yonetici'],
  sans: ['sahip'],
  gruplar: ['sahip', 'yonetici'],
}
export const izinVar = (rol, izin) => Boolean(IZINLER[izin]?.includes(rol))

/** "moderatör", "mod", "yönetici", "admin" → rol kodu. */
export function rolCoz(yazi) {
  const k = String(yazi ?? '').toLocaleLowerCase('tr')
  if (['moderatör', 'moderator', 'mod'].includes(k)) return 'moderator'
  if (['yönetici', 'yonetici', 'admin'].includes(k)) return 'yonetici'
  return null
}

// Karışan harfler (0/O, 1/I/L) yok; kod büyük harfe çevrilip karşılaştırılır.
const KOD_HARFLERI = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const KOD_UZUNLUGU = 10
const ozet = (metin) => createHash('sha256').update(metin).digest('hex')
/** Girişte yazılan kod: boşluk ve tire atılır, büyük harfe çevrilir. */
export const kodDuzelt = (kod) => String(kod ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')

function dene(is, yedek, mesaj) {
  try {
    const db = getDb()
    return db ? is(db) : yedek
  } catch (err) {
    logger.error({ err }, mesaj)
    return yedek
  }
}

export const yoneticiBul = (id) => dene((db) => db.prepare('SELECT * FROM yonetici WHERE id = ?').get(id) ?? null, null, t('Yönetici okunamadı', 'Could not read admin'))
export const yoneticiListesi = () => dene((db) => db.prepare('SELECT * FROM yonetici ORDER BY aktif DESC, id').all(), [], t('Yöneticiler okunamadı', 'Could not read admins'))

/**
 * Giriş kodu üretir. `rol` verilmezse kod sahibindir (sahip satırı yoksa açılır). Başkası için adla bulunur ya da
 * açılır; kapatılmış kişi yeni kodla yeniden açılır, rolü yazılan olur.
 * @returns {{ kod: string, yonetici: object } | null}
 */
export function kodUret({ rol = 'sahip', ad = 'Sahip', now = Date.now(), rnd = randomInt } = {}) {
  return dene((db) => db.transaction(() => {
    let y = rol === 'sahip'
      ? db.prepare("SELECT * FROM yonetici WHERE rol = 'sahip'").get()
      : db.prepare("SELECT * FROM yonetici WHERE rol <> 'sahip' AND ad = ? COLLATE NOCASE").get(ad)
    if (!y) {
      const id = db.prepare('INSERT INTO yonetici (ad, rol, eklendi) VALUES (?, ?, ?)').run(ad, rol, now).lastInsertRowid
      y = yoneticiBul(id)
    } else if (y.rol !== rol || !y.aktif) {
      db.prepare('UPDATE yonetici SET rol = ?, aktif = 1, surum = surum + 1 WHERE id = ?').run(rol, y.id)
      y = yoneticiBul(y.id)
    }
    db.prepare('DELETE FROM yonetim_kod WHERE bitis <= ? OR yonetici_id = ?').run(now, y.id)
    const kod = Array.from({ length: KOD_UZUNLUGU }, () => KOD_HARFLERI[rnd(KOD_HARFLERI.length)]).join('')
    db.prepare('INSERT INTO yonetim_kod (ozet, yonetici_id, bitis) VALUES (?, ?, ?)').run(ozet(kod), y.id, now + KOD_MS)
    return { kod: `${kod.slice(0, 5)}-${kod.slice(5)}`, yonetici: y }
  })(), null, t('Yönetim kodu üretilemedi', 'Could not generate admin code'))
}

/**
 * Kodla giriş: kod tek kullanımlıktır, doğru da yanlış da olsa bulunduysa silinir.
 * @returns {object | null} giren yönetici
 */
export function kodlaGir(kod, now = Date.now()) {
  const k = kodDuzelt(kod)
  if (k.length !== KOD_UZUNLUGU) return null
  return dene((db) => db.transaction(() => {
    const satir = db.prepare('SELECT * FROM yonetim_kod WHERE ozet = ?').get(ozet(k))
    if (!satir) return null
    db.prepare('DELETE FROM yonetim_kod WHERE ozet = ?').run(satir.ozet)
    if (satir.bitis <= now) return null
    const y = yoneticiBul(satir.yonetici_id)
    if (!y?.aktif) return null
    db.prepare('UPDATE yonetici SET son_giris = ? WHERE id = ?').run(now, y.id)
    return { ...y, son_giris: now }
  })(), null, t('Yönetim girişi okunamadı', 'Could not read admin login'))
}

/** Oturumun hâlâ geçerli sahibi: kapatılan ya da rolü değişen düşer. */
export function oturumYoneticisi(o) {
  if (o?.tur !== 'yonetim') return null
  const y = yoneticiBul(o.id)
  return y?.aktif && y.surum === o.surum ? y : null
}

/** Sahip başkasının rolünü değiştirir ya da erişimini kapatır. Sahip satırına dokunulmaz. */
export function yoneticiGuncelle({ id, rol, aktif }) {
  return dene((db) => {
    const y = yoneticiBul(id)
    if (!y || y.rol === 'sahip') return null
    const yeniRol = rol && ROLLER[rol] && rol !== 'sahip' ? rol : y.rol
    const yeniAktif = aktif === undefined ? y.aktif : aktif ? 1 : 0
    db.prepare('UPDATE yonetici SET rol = ?, aktif = ?, surum = surum + 1 WHERE id = ?').run(yeniRol, yeniAktif, id)
    if (!yeniAktif) db.prepare('DELETE FROM yonetim_kod WHERE yonetici_id = ?').run(id)
    return yoneticiBul(id)
  }, null, t('Yönetici güncellenemedi', 'Could not update admin'))
}

export function kayitYaz(y, islem, ayrinti = '', now = Date.now()) {
  dene((db) => db.prepare('INSERT INTO yonetim_kayit (yonetici_id, ad, rol, islem, ayrinti, zaman) VALUES (?, ?, ?, ?, ?, ?)')
    .run(y.id, y.ad, y.rol, islem, String(ayrinti).slice(0, 500), now), null, t('Yönetim kaydı yazılamadı', 'Could not write admin log'))
}
/**
 * Kayıt defterinde arama (Faz 93): `ara` kişi adında, işlemde ve ayrıntıda geçer; `islem` tam ad; `bas`/`bit` ms.
 * SQLite'ın LIKE'ı Türkçe büyük-küçük harfi bilmediği için son 2000 kayıt JS'te süzülür.
 */
export function kayitAra({ ara = '', islem = '', bas = 0, bit = 0, adet = 200 } = {}) {
  const k = String(ara).toLocaleLowerCase('tr').trim()
  return dene((db) => db.prepare('SELECT * FROM yonetim_kayit WHERE zaman >= ? AND (? = 0 OR zaman < ?) ORDER BY id DESC LIMIT 2000').all(bas, bit, bit)
    .filter((r) => (!islem || r.islem === islem) && (!k || `${r.ad} ${r.islem} ${r.ayrinti}`.toLocaleLowerCase('tr').includes(k)))
    .slice(0, adet), [], t('Kayıt aranamadı', 'Could not search the log'))
}
export const kayitIslemleri = () => dene((db) => db.prepare('SELECT DISTINCT islem FROM yonetim_kayit ORDER BY islem').all().map((r) => r.islem), [], t('Kayıt okunamadı', 'Could not read the log'))

export const kayitlar = (adet = 100) =>
  dene((db) => db.prepare('SELECT * FROM yonetim_kayit ORDER BY id DESC LIMIT ?').all(adet), [], t('Yönetim kaydı okunamadı', 'Could not read admin log'))

// İş kuyruğu.

const IS_TURLERI = ['duyuru', 'kasa_dagit', 'sus', 'konus', 'sustur', 'sustur_kaldir', 'darbe', 'reborn', 'reborn_iptal']

/** Gruptaki son duyuru (iptal ve hata hariç). */
// Zamanlanmış duyuru en çok bu kadar ileri kurulur (Faz 92).
export const ZAMANLAMA_AZAMI_MS = 30 * 24 * 60 * 60_000

/**
 * Aynı gruba `calisma` anının 10 dakika yakınında kurulmuş duyuru (iptal ve hata sayılmaz). Zamanlanmış duyurular da
 * sayılır: yoksa hemen atılan ile birkaç dakika sonraya kurulan arka arkaya giderdi.
 */
const yakinDuyuru = (db, chatJid, calisma) =>
  db.prepare(`SELECT calisma FROM yonetim_is WHERE chat_jid = ? AND tur = 'duyuru' AND durum NOT IN ('iptal', 'hata')
    AND calisma > ? AND calisma < ? ORDER BY calisma DESC LIMIT 1`).get(chatJid, calisma - DUYURU_ARALIGI_MS, calisma + DUYURU_ARALIGI_MS)

/** Gruba şimdi atılacak duyurunun en erken zamanı (ms); hemen atılabiliyorsa 0. */
export function duyuruBekleme(chatJid, now = Date.now()) {
  return dene((db) => {
    const yakin = yakinDuyuru(db, chatJid, now)
    return yakin ? yakin.calisma + DUYURU_ARALIGI_MS : 0
  }, 0, t('Duyuru zamanı okunamadı', 'Could not read announcement time'))
}

/**
 * Panel bota iş bırakır. `calisma` işin yapılacağı andır (zamanlanmış duyuru), verilmezse hemen. Duyuru gruba
 * 10 dakikada birdir: denetim ve yazma aynı transaction'dadır, aynı anda gönderilen iki form iki duyuru açmaz.
 * @returns {{ id: number } | { bekle: number } | { cakisma: number } | null}  `bekle` hemen atılacak duyurunun en
 *   erken zamanı, `cakisma` zamanlanmış duyurunun yakınındaki duyuru
 */
export function isEkle({ chatJid, tur, veri, yoneticiId, now = Date.now(), calisma = now }) {
  if (!IS_TURLERI.includes(tur)) return null
  return dene((db) => db.transaction(() => {
    if (tur === 'duyuru') {
      const yakin = yakinDuyuru(db, chatJid, calisma)
      if (yakin) return calisma > now ? { cakisma: yakin.calisma } : { bekle: yakin.calisma + DUYURU_ARALIGI_MS }
    }
    const id = db.prepare('INSERT INTO yonetim_is (chat_jid, tur, veri, yonetici_id, zaman, calisma) VALUES (?, ?, ?, ?, ?, ?)')
      .run(chatJid, tur, JSON.stringify(veri), yoneticiId, now, calisma).lastInsertRowid
    return { id: Number(id) }
  })(), null, t('Yönetim işi yazılamadı', 'Could not write admin job'))
}

/** Henüz işlenmemiş iş iptal edilir. */
export const isIptal = (id) =>
  dene((db) => db.prepare("UPDATE yonetim_is SET durum = 'iptal' WHERE id = ? AND durum = 'bekliyor'").run(id).changes > 0, false, t('Yönetim işi iptal edilemedi', 'Could not cancel admin job'))

export const isler = ({ adet = 30, tur = null } = {}) => dene((db) => (tur
  ? db.prepare('SELECT * FROM yonetim_is WHERE tur = ? ORDER BY id DESC LIMIT ?').all(tur, adet)
  : db.prepare('SELECT * FROM yonetim_is ORDER BY id DESC LIMIT ?').all(adet)), [], t('Yönetim işleri okunamadı', 'Could not read admin jobs'))

/** Bot sıradaki işi alır: `isleniyor` yazılır, iki tur aynı işi almaz. */
export function isAl(now = Date.now()) {
  return dene((db) => db.transaction(() => {
    const is = db.prepare("SELECT * FROM yonetim_is WHERE durum = 'bekliyor' AND calisma <= ? ORDER BY calisma, id LIMIT 1").get(now)
    if (!is) return null
    db.prepare("UPDATE yonetim_is SET durum = 'isleniyor' WHERE id = ?").run(is.id)
    return { ...is, veri: JSON.parse(is.veri) }
  })(), null, t('Yönetim işi alınamadı', 'Could not take admin job'))
}

export function isBitir(id, { tamam, sonuc = '', now = Date.now() }) {
  dene((db) => db.prepare('UPDATE yonetim_is SET durum = ?, sonuc = ?, islendi = ? WHERE id = ?')
    .run(tamam ? 'tamam' : 'hata', String(sonuc).slice(0, 500), now, id), null, t('Yönetim işi kapatılamadı', 'Could not close admin job'))
}

/**
 * Bot yeniden başlarken yarıda kalan işler hata sayılır, yeniden denenmez: duyuru gitmiş olabilir,
 * ikinci kez atılmasın.
 */
export const yarimIsleriKapat = (now = Date.now()) =>
  dene((db) => db.prepare("UPDATE yonetim_is SET durum = 'hata', sonuc = 'Bot işlerken yeniden başladı', islendi = ? WHERE durum = 'isleniyor'").run(now).changes, 0, t('Yarım işler kapatılamadı', 'Could not close interrupted jobs'))

export const nabizYaz = (now = Date.now()) =>
  dene((db) => db.prepare("INSERT OR REPLACE INTO ayar (anahtar, deger) VALUES ('bot_nabiz', ?)").run(String(now)), null, t('Bot nabzı yazılamadı', 'Could not write bot heartbeat'))
export const nabizOku = () =>
  dene((db) => Number(db.prepare("SELECT deger FROM ayar WHERE anahtar = 'bot_nabiz'").get()?.deger ?? 0), 0, t('Bot nabzı okunamadı', 'Could not read bot heartbeat'))

// --- Uyarılar (Faz 93) --------------------------------------------------------

export const UYARI_TURLERI = {
  bot: { ad: t('Bot bağlantısı', 'Bot connection'), emoji: '🔌' },
  enflasyon: { ad: t('Enflasyon', 'Inflation'), emoji: '📈' },
  is: { ad: t('Takılan iş', 'Stuck job'), emoji: '⏳' },
}

export function uyariYaz({ tur, chatJid = '', metin, now = Date.now() }) {
  return dene((db) => Number(db.prepare('INSERT INTO yonetim_uyari (tur, chat_jid, metin, zaman) VALUES (?, ?, ?, ?)')
    .run(tur, chatJid, metin, now).lastInsertRowid), 0, t('Uyarı yazılamadı', 'Could not write alert'))
}

export const uyarilar = (adet = 50) => dene((db) => db.prepare('SELECT * FROM yonetim_uyari ORDER BY id DESC LIMIT ?').all(adet), [], t('Uyarılar okunamadı', 'Could not read alerts'))

/** Aynı türden ve gruptan `beri` anından sonra uyarı var mı (yeniden başlatmada aynı uyarı iki kez gitmesin). */
export const uyariVar = (tur, chatJid, beri) =>
  dene((db) => Boolean(db.prepare('SELECT 1 FROM yonetim_uyari WHERE tur = ? AND chat_jid = ? AND zaman >= ?').get(tur, chatJid, beri)), false, t('Uyarı okunamadı', 'Could not read alert'))

/** `sonId`'den yeni en son uyarı (push özeti). */
export const yeniUyari = (sonId) =>
  dene((db) => db.prepare('SELECT * FROM yonetim_uyari WHERE id > ? ORDER BY id DESC LIMIT 1').get(sonId) ?? null, null, t('Uyarı okunamadı', 'Could not read alert'))

export const yonetimPushKaydet = (endpoint, yoneticiId, now = Date.now()) =>
  dene((db) => db.prepare('INSERT OR REPLACE INTO yonetim_push (endpoint, yonetici_id, zaman) VALUES (?, ?, ?)').run(endpoint, yoneticiId, now), null, t('Push aboneliği yazılamadı', 'Could not write push subscription'))
export const yonetimPushSil = (endpoint) =>
  dene((db) => db.prepare('DELETE FROM yonetim_push WHERE endpoint = ?').run(endpoint), null, t('Push aboneliği silinemedi', 'Could not delete push subscription'))
export const yonetimPushVar = (yoneticiId) =>
  dene((db) => db.prepare('SELECT COUNT(*) AS n FROM yonetim_push WHERE yonetici_id = ?').get(yoneticiId).n, 0, t('Push okunamadı', 'Could not read push'))

/** Uyarı alacak cihazlar: erişimi açık yöneticilerin abonelikleri. */
export const yonetimPushAlicilari = () => dene((db) => db.prepare(`SELECT p.endpoint FROM yonetim_push p
  JOIN yonetici y ON y.id = p.yonetici_id WHERE y.aktif = 1`).all().map((r) => r.endpoint), [], t('Push alıcıları okunamadı', 'Could not read push recipients'))
