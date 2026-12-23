// Roketin WhatsApp tarafı (Faz 138): bot saniyede bir açık turlara bakar, saati geleni kapatır ve gruba yazar.
// Panelden açılan tur gruba 10 dakikada en çok bir kez duyurulur, sonucu da ancak duyurulduysa ya da WhatsApp'tan
// binen olduysa yazılır: panelde art arda oynanan turlar grubu mesaja boğmasın. Bu sınır kaldırılmaz.
import { getDb } from './db.js'
import { binlik } from './sayi.js'
import logger from './logger.js'
import { isMuted } from './mute.js'
import { grupBaglaminda } from './ayarlar.js'
import { ELLE, roketDurumu } from './roket.js'
import { displayName } from './target.js'
import { t } from './dil.js'

export const DUYURU_ARALIGI_MS = 10 * 60_000
// Bot kapalıyken geçen turun haberi bayatladıysa yazılmaz.
const BAYAT_MS = 5 * 60_000
const LISTE = 20
const sonDuyuru = new Map()

export const carpanYaz = (x) => t(`${x.toFixed(2).replace('.', ',')}x`, `${x.toFixed(2)}x`)

export function acilisMetni(tur, now) {
  const ilk = tur.biletler[0]
  return [
    t('🚀 *ROKET KALKIYOR*', '🚀 *ROCKET LAUNCH*'),
    '',
    t(`${displayName(ilk.user_jid)} panelden ${binlik(ilk.miktar)} XP ile bindi. Kalkışa ${Math.ceil((tur.kalkis - now) / 1000)} sn.`, `${displayName(ilk.user_jid)} boarded from the panel with ${binlik(ilk.miktar)} XP. Launch in ${Math.ceil((tur.kalkis - now) / 1000)} s.`),
    t('Sen de bin: `.roket 5m` ya da kendiliğinden çeksin: `.roket 5m 2.5`', 'Board too: `.rocket 5m`, or auto cash out: `.rocket 5m 2.5`'),
  ].join('\n')
}

export function sonucMetni(tur) {
  const satir = (b) => (b.durum === 'cekti'
    ? t(`✅ ${displayName(b.user_jid)}: ${carpanYaz(b.cekis)}'te çekti, *${b.fark >= 0 ? '+' : ''}${binlik(b.fark)} XP*`, `✅ ${displayName(b.user_jid)}: cashed out at ${carpanYaz(b.cekis)}, *${b.fark >= 0 ? '+' : ''}${binlik(b.fark)} XP*`)
    : t(`❌ ${displayName(b.user_jid)}: yandı, *${binlik(b.fark)} XP*`, `❌ ${displayName(b.user_jid)}: burned, *${binlik(b.fark)} XP*`)) + (b.ek ? `  ${b.ek}` : '')
  const sirali = [...tur.biletler].sort((a, b) => b.cekis - a.cekis || b.fark - a.fark)
  return [
    `💥 *${t(`ROKET ${carpanYaz(tur.nokta)}'TE PATLADI`, `ROCKET EXPLODED AT ${carpanYaz(tur.nokta)}`)}*`,
    '',
    ...sirali.slice(0, LISTE).map(satir),
    ...(sirali.length > LISTE ? [t(`… ve ${sirali.length - LISTE} kişi daha`, `… and ${sirali.length - LISTE} more`)] : []),
    '',
    t('Yeni tur: `.roket <miktar>`', 'New round: `.rocket <amount>`'),
  ].join('\n')
}

const kalkisMetni = () => t('🚀 *Kalktı!* Çekmek için `.roket çek` yaz, patlamadan yetiş.', '🚀 *Liftoff!* Type `.rocket cash` to cash out before it explodes.')

/** duyuru: -1 sessiz (panel turu), 0 açılış bekliyor, 1 duyuruldu, 2 kalkış yazıldı, 3 sonuç yazıldı. */
export async function roketTuru(sock, now = Date.now()) {
  const db = getDb()
  if (!db) return
  const isaretle = (id, deger) => db.prepare('UPDATE roket_tur SET duyuru = ? WHERE id = ?').run(deger, id)
  for (const { chat_jid: chat } of db.prepare("SELECT DISTINCT chat_jid FROM roket_tur WHERE durum = 'acik' OR duyuru IN (0, 1, 2)").all()) {
    await grupBaglaminda(chat, async () => {
      const tur = roketDurumu(chat, now)
      // Panel sonuç yazılmadan yeni tur açtıysa önceki turun haberi burada kapanır.
      const onceki = db.prepare('SELECT id FROM roket_tur WHERE chat_jid = ? AND id < ? AND duyuru IN (0, 1, 2)').all(chat, tur.id)
      for (const o of onceki) isaretle(o.id, 3)

      const duyuru = db.prepare('SELECT duyuru FROM roket_tur WHERE id = ?').get(tur.id)?.duyuru
      let metin = ''
      if (tur.faz === 'lobi' && duyuru === 0) {
        const izin = now - (sonDuyuru.get(chat) ?? 0) >= DUYURU_ARALIGI_MS
        isaretle(tur.id, izin ? 1 : -1)
        if (izin) {
          sonDuyuru.set(chat, now)
          metin = acilisMetni(tur, now)
        }
      } else if (tur.faz === 'ucus' && duyuru === 1) {
        isaretle(tur.id, 2)
        if (tur.biletler.some((b) => b.kaynak === 'wa' && b.durum === 'acik' && b.hedef === ELLE)) metin = kalkisMetni()
      } else if (tur.faz === 'bitti' && duyuru >= 0 && duyuru < 3) {
        isaretle(tur.id, 3)
        if (duyuru > 0 && now - tur.bitis < BAYAT_MS) metin = sonucMetni(tur)
      }
      // İşaret mesajdan önce yazılır: gönderim düşerse aynı haber her saniye yeniden denenmesin.
      if (metin && !isMuted(chat)) await sock.sendMessage(chat, { text: metin })
    }).catch((err) => logger.error({ err, chat }, t('Roket haberi gönderilemedi', 'Could not send the rocket update')))
  }
}

/** `index.js` bir kez çağırır; `sockAl` açık soketi verir. Bağlantı yokken tur sonraki bakışta kapanır, para kaybolmaz. */
export function roketDongusu(sockAl) {
  let calisiyor = false
  setInterval(() => {
    const sock = sockAl()
    if (calisiyor || !sock?.user) return
    calisiyor = true
    roketTuru(sock)
      .catch((err) => logger.error({ err }, t('Roket döngüsü başarısız', 'Rocket loop failed')))
      .finally(() => { calisiyor = false })
  }, 1000).unref()
}
