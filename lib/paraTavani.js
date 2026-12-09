// Para tavanı (Faz 105, bot sahibinin isteği): piyasadaki para PARA_TAVANI'na ulaşınca otomatik reborn
// oylaması başlar; oylama reddedilirse grubun ekonomisi donar, kimse para kazanamaz. Donukluk ancak
// reborn ile kalkar (rebornYap bayrağı siler).
//
// Dondurma iki katmanlıdır: para getiren komutlar kapanır (`donuktaKapali`, handler ve panel), kaçan her yol
// için de veritabanı tetikleyicileri (lib/db.js) bot dışındaki herkesin cüzdan ve banka artışını geri alır.
import { getDb } from './db.js'
import logger from './logger.js'
import { t } from './dil.js'

export { PARA_TAVANI } from './sayi.js'

const ANAHTAR = 'para_donuk:'
// Bot ve panel ayrı süreç; panelde konan bayrak bota en geç bu kadar sonra geçer.
const ONBELLEK_MS = 10_000
const onbellek = new Map()

/** Grubun ekonomisi donmuş mu. Özel sohbette (grup yoksa) herhangi bir grup donmuşsa true. */
export function paraDonukMu(chatJid, now = Date.now()) {
  const anahtar = chatJid?.endsWith('@g.us') ? chatJid : '*'
  const kayit = onbellek.get(anahtar)
  if (kayit && now - kayit.zaman < ONBELLEK_MS) return kayit.donuk
  let donuk = false
  try {
    const db = getDb()
    donuk = anahtar === '*'
      ? Boolean(db?.prepare("SELECT 1 FROM ayar WHERE anahtar LIKE 'para\\_donuk:%' ESCAPE '\\' LIMIT 1").get())
      : Boolean(db?.prepare('SELECT 1 FROM ayar WHERE anahtar = ?').get(ANAHTAR + chatJid))
  } catch (err) {
    logger.error({ err, chatJid }, t('Para donukluğu okunamadı', 'Could not read money freeze'))
  }
  onbellek.set(anahtar, { donuk, zaman: now })
  return donuk
}

/** @returns {number | null} donma anı */
export function donmaAni(chatJid) {
  try {
    const satir = getDb()?.prepare('SELECT deger FROM ayar WHERE anahtar = ?').get(ANAHTAR + chatJid)
    return satir ? Number(satir.deger) : null
  } catch (err) {
    logger.error({ err, chatJid }, t('Para donukluğu okunamadı', 'Could not read money freeze'))
    return null
  }
}

export function paraDondur(chatJid, now = Date.now()) {
  getDb()?.prepare('INSERT OR REPLACE INTO ayar (anahtar, deger) VALUES (?, ?)').run(ANAHTAR + chatJid, String(now))
  onbellek.clear()
}

/** rebornYap çağırır, kendi transaction'ının içinde. */
export function paraCoz(chatJid) {
  getDb()?.prepare('DELETE FROM ayar WHERE anahtar = ?').run(ANAHTAR + chatJid)
  onbellek.clear()
}

// Donukken açık kalanlar: bakmak, sıralamalar, reborn ve sahibin araçları. Gerisi para getirdiği ya da
// para taşıdığı için kapanır (taşınan para alıcıda tetikleyiciye takılıp yanardı).
const ACIK = new Set([
  'servet', 'tüik', 'vergitop', 'piyasa', 'reborn', 'kumarkarnem', 'kumartop', 'panel', 'şans',
  'bakan', 'darbe', 'evlen', 'hapis', 'kayyum', 'kumaraf', 'seçim',
])
const KAPALI_KATEGORI = new Set(['kumar', 'ekonomi', 'toplum'])
const KAPALI_AD = new Set(['vurgun'])

/** Komut donmuş ekonomide kapalı mı. Sahibe özel komutlar (`.coinver`, `.haciz`…) açık kalır. */
export function donuktaKapali(komut) {
  if (komut.ownerOnly || ACIK.has(komut.name)) return false
  return KAPALI_KATEGORI.has(komut.category) || KAPALI_AD.has(komut.name)
}

export const DONUK_MESAJI = () => t(
  '🧊 Ekonomi donmuş: piyasadaki para 999 sekstilyon sınırına ulaştı ve reborn reddedildi. Kimse para kazanamaz. Çözüm tek: reborn.',
  '🧊 The economy is frozen: the money supply hit the 999 sextillion cap and the reborn was rejected. Nobody can earn money. The only way out is a reborn.',
)

// Otomatik denetim grup başına bu sıklıkta yapılır: paraArzi bütün bankaları gezer, her mesajda çalışmasın.
export const DENETIM_ARALIGI_MS = 60_000
const sonDenetim = new Map()

/** Bu mesajda tavan denetimi yapılsın mı (grup başına dakikada bir). */
export function denetimZamani(chatJid, now = Date.now()) {
  if (now - (sonDenetim.get(chatJid) ?? 0) < DENETIM_ARALIGI_MS) return false
  sonDenetim.set(chatJid, now)
  return true
}
