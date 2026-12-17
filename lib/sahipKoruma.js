// Yönetim panelinde yönetici ve moderatör bot sahibine dokunamaz (bot sahibinin kararı): susturma, XP/coin/kasa
// alma, panel hesabını kapatma, gönderisini silme… Panel WhatsApp'a bağlanmadığı için sahibin gruptaki üye
// kimliğini bilemez: bot, sahip grupta yazınca o kimliği `ayar.sahip_uye:<grup>`'a not eder. Ayrıca
// .env'deki numara/LID ve sahibin panel hesabı da sahip sayılır.
import logger from './logger.js'
import { getDb } from './db.js'
import { t } from './dil.js'
import { kimlikRakam, sahipKimlikleri } from './sahipSans.js'

const yazilan = new Map()

/** Bot tarafı: sahip grupta yazınca üye kimliğini not eder. Değişmedikçe veritabanına gidilmez. */
export function sahipUyesiniHatirla(chatJid, userJid) {
  if (!chatJid || !userJid || yazilan.get(chatJid) === userJid) return
  try {
    getDb()?.prepare('INSERT OR REPLACE INTO ayar (anahtar, deger) VALUES (?, ?)').run(`sahip_uye:${chatJid}`, userJid)
    yazilan.set(chatJid, userJid)
  } catch (err) {
    logger.error({ err, chatJid }, t('Sahip kimliği kaydedilemedi', 'Could not save owner identity'))
  }
}

/** Bu gruptaki bu kimlik bot sahibi mi? */
export function sahipUyeMi(chatJid, jid) {
  if (!jid) return false
  const sahip = sahipKimlikleri()
  if (!sahip.length) return false
  if (sahip.includes(kimlikRakam(jid))) return true
  try {
    const db = getDb()
    if (!db) return false
    if (db.prepare('SELECT deger FROM ayar WHERE anahtar = ?').get(`sahip_uye:${chatJid}`)?.deger === jid) return true
    const hesaplar = db.prepare('SELECT numara, lid FROM panel_hesap WHERE chat_jid = ? AND user_jid = ?').all(chatJid, jid)
    return hesaplar.some((h) => sahip.includes(kimlikRakam(h.numara)) || sahip.includes(kimlikRakam(h.lid)))
  } catch (err) {
    logger.error({ err, chatJid }, t('Sahip kimliği okunamadı', 'Could not read owner identity'))
    // Okunamazsa korumayı açık tut: yanlışlıkla sahibe dokunulmasın.
    return true
  }
}
