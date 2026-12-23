import 'dotenv/config'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import makeWASocket, {
  Browsers,
  DisconnectReason,
  fetchLatestBaileysVersion,
  fetchLatestWaWebVersion,
  jidNormalizedUser,
  makeCacheableSignalKeyStore,
  useMultiFileAuthState,
} from '@whiskeysockets/baileys'
import qrcode from 'qrcode-terminal'
import logger, { baileysLogger } from './lib/logger.js'
import { t } from './lib/dil.js'
import { siberUyeCikar, siberUyeler, siberTur, botHesabiniTani } from './lib/stats.js'
import { SIBER } from './lib/siber.js'
import { handleMessage } from './lib/handler.js'
import { gonderilenMesaj, trackOutgoing } from './lib/outgoing.js'
import { grupOnbellekSil, soketGrupBilgisi } from './lib/group.js'
import { panelGrupKapat, panelUyeCikar } from './lib/panelHesap.js'
import { loadCommands } from './commands/index.js'
import { yonetimDongusu } from './lib/yonetimIs.js'
import { roketDongusu } from './lib/roketBot.js'
import { ortakDongusu } from './lib/ortakBot.js'
import { sesliStickerIzle } from './lib/sesliSticker.js'
import { denemeSayaci, gelenMesajIzle, signalGurultusunuSustur, yenidenDenemeIzle } from './lib/signalGurultu.js'

// libsignal'in oturum dökümleri özel anahtar taşır ve döngüde log'u boğar.
signalGurultusunuSustur()
// Sesli sticker'ın biçimini öğrenmek için yapısını loga yazar (içeriksiz).
sesliStickerIzle()
// Yeniden bağlanmada sıfırlanmasın: sıfırlanırsa aynı mesajın 5 deneme sınırı baştan başlar.
const msgRetryCounterCache = denemeSayaci()

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const AUTH_DIR = path.join(ROOT, 'auth')
const MAX_BACKOFF_MS = 30_000

// Yeniden bağlanınca biriken mesajlar topluca düşer; eskiler işlenirse komutlar
// ikinci kez çalışır.
const MAX_MESSAGE_AGE_SEC = 90

// Baileys zaman damgasını bazen düz sayı, bazen protobuf Long verir.
function ageSeconds(timestamp) {
  if (!timestamp) return 0
  const seconds = typeof timestamp === 'object' ? Number(timestamp.low ?? 0) : Number(timestamp)
  if (!seconds) return 0
  return Date.now() / 1000 - seconds
}

let commands = new Map()
let reconnectAttempts = 0
// Yönetim işleri yalnızca açık bağlantıyla işlenir (lib/yonetimIs.js).
let acikSoket = null

/**
 * WhatsApp eski istemci sürümünü 405 ile reddeder. Baileys deposundaki sürüm dosyası güncellenmeyince bot
 * her 30 sn'de 405 alıp hiç bağlanamadı; bu yüzden sürüm önce web.whatsapp.com'dan okunur. `.env`'de
 * `WA_SURUM=2.3000.1234567890` verilirse o kullanılır (WhatsApp sayfayı değiştirip okuma bozulursa).
 */
async function waSurumu() {
  const elle = String(process.env.WA_SURUM ?? '').trim().split('.').map(Number)
  if (elle.length === 3 && elle.every((n) => Number.isInteger(n) && n >= 0)) return elle
  const web = await fetchLatestWaWebVersion({ timeout: 10_000 })
  if (web.isLatest) return web.version
  logger.warn({ err: web.error?.message }, t('WhatsApp Web sürümü okunamadı, Baileys deposundaki kullanılıyor', 'Could not read the WhatsApp Web version, using the one from the Baileys repo'))
  return (await fetchLatestBaileysVersion()).version
}

async function uyeleriYenile(sock) {
  try {
    const gruplar = await sock.groupFetchAllParticipating()
    if (acikSoket !== sock) return
    for (const [chat,g] of Object.entries(gruplar)) {
      siberUyeler(chat,(g.participants ?? []).map(p=>jidNormalizedUser(p.id)))
    }
    siberTur()
  } catch(err) {
    logger.error({err},t('Üyeler yenilenemedi','Member refresh failed'))
  }
}

async function connect() {
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR)
  const version = await waSurumu()
  logger.info({ version: version.join('.') }, t('WhatsApp Web sürümü', 'WhatsApp Web version'))

  const sock = makeWASocket({
    version,
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, baileysLogger),
    },
    logger: baileysLogger,
    browser: Browsers.macOS('Desktop'),
    markOnlineOnConnect: false,
    msgRetryCounterCache,
    // Alıcı mesajı çözemeyip yeniden isterse gövde buradan verilir; yoksa "Bu mesaj bekleniyor" kalır.
    getMessage: async (key) => gonderilenMesaj(key.id),
    // Verilmezse gruba giden her mesaj grup bilgisini yeniden sorar ve hız sınırına takılır.
    cachedGroupMetadata: async (jid) => soketGrupBilgisi(sock, jid),
  })

  // Gönderilen mesajların id'sini not eder; handler botun kendi yanıtlarını
  // istatistiğe ve "son yazan" kaydına sokmasın diye buna bakar.
  trackOutgoing(sock)
  yenidenDenemeIzle(sock)
  gelenMesajIzle(sock)

  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update

    // printQRInTerminal deprecated; QR bu event'ten alınıp elle basılır.
    if (qr) {
      logger.info(t('QR kodu telefondan okut: WhatsApp > Bağlı cihazlar > Cihaz bağla', 'Scan the QR code with your phone: WhatsApp > Linked devices > Link a device'))
      qrcode.generate(qr, { small: true })
    }

    if (connection === 'open') {
      reconnectAttempts = 0
      acikSoket = sock
      botHesabiniTani(sock.user)
      void uyeleriYenile(sock)
      logger.info(t('Bağlantı kuruldu. Bot hazır.', 'Connected. Bot ready.'))
    }

    if (connection === 'close') {
      if (acikSoket === sock) acikSoket = null
      const statusCode = lastDisconnect?.error?.output?.statusCode

      // Oturum kapatılmışsa yeniden bağlanmak sonsuz döngüdür: kimlik
      // bilgileri artık geçersiz, yeni QR gerekiyor.
      if (statusCode === DisconnectReason.loggedOut) {
        logger.error(
          t(`Oturum kapatıldı. "${AUTH_DIR}" klasörünü sil ve botu yeniden başlatıp yeni QR okut.`, `Logged out. Delete the "${AUTH_DIR}" folder, restart the bot and scan a new QR.`),
        )
        return
      }

      const delay = Math.min(2 ** reconnectAttempts * 1000, MAX_BACKOFF_MS)
      reconnectAttempts += 1
      logger.warn({ statusCode, delay }, t('Bağlantı koptu, yeniden bağlanılacak', 'Connection lost, reconnecting'))

      setTimeout(() => {
        connect().catch((err) => logger.error({ err }, t('Yeniden bağlanma başarısız', 'Reconnect failed')))
      }, delay)
    }
  })

  // Gruptan çıkan ya da atılan web panelinde oynayamaz; bot çıkarılırsa grubun bütün hesapları kapanır.
  sock.ev.on('group-participants.update', ({ id, participants, action }) => {
    grupOnbellekSil(id)
    void uyeleriYenile(sock)
    if (action !== 'remove') return
    const cikanlar = (participants || []).map((p) => jidNormalizedUser(typeof p === 'string' ? p : p?.id ?? ''))
    const bot = [sock.user?.id, sock.user?.lid].filter(Boolean).map((j) => jidNormalizedUser(j))
    if (cikanlar.some((j) => bot.includes(j))) {
      siberUyeler(id,[])
      panelGrupKapat(id)
    } else {
      siberUyeCikar(id,cikanlar)
      panelUyeCikar(id, cikanlar.filter(Boolean))
    }
  })

  sock.ev.on('messages.upsert', async (event) => {
    // 'notify' = başkasından gelen yeni mesaj. 'append' = bu hesabın KENDİ
    // cihazından gönderilen mesaj; bot sahibi kendi telefonundan komut
    // yazdığında olay bu tiple düşer, atılırsa hiçbir komut çalışmaz.
    // (Geçmiş senkronu upsert'ten değil 'messaging-history.set'ten gelir.)
    if (event.type !== 'notify' && event.type !== 'append') return

    for (const msg of event.messages) {
      // Şifresi çözülemeyen mesaj içeriksiz gelir (Signal oturumu bozuksa
      // olur); komut çıkarılacak bir gövde yok.
      if (!msg.message) continue

      if (ageSeconds(msg.messageTimestamp) > MAX_MESSAGE_AGE_SEC) continue

      // Tek bir bozuk mesaj tüm botu düşürmemeli.
      try {
        await handleMessage({ sock, msg, commands })
      } catch (err) {
        logger.error({ err }, t('Mesaj işlenirken beklenmeyen hata', 'Unexpected error while handling message'))
      }
    }
  })

  return sock
}

async function main() {
  setInterval(() => {
    try { if (acikSoket) siberTur() }
    catch (err) { logger.error({err},t('Siber zamanlayıcı hatası','Cyber timer error')) }
  },SIBER.kontrol).unref()
  commands = await loadCommands()
  logger.info(t(`${new Set(commands.values()).size} komut yüklendi`, `${new Set(commands.values()).size} commands loaded`))
  yonetimDongusu(() => acikSoket)
  roketDongusu(() => acikSoket)
  ortakDongusu(() => acikSoket)
  await connect()
}

main().catch((err) => {
  logger.error({ err }, t('Bot başlatılamadı', 'Could not start bot'))
  process.exit(1)
})
