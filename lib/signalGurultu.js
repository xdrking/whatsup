import logger from './logger.js'
import { t } from './dil.js'

// libsignal oturum değişikliklerini console.info/warn ile, oturum nesnesinin tamamıyla basar:
// içinde özel zincir anahtarları vardır. Bir cihaz mesajları çözemeyip art arda yeniden isteyince
// her istekte oturum yenilenir, bu dökümler saniyede onlarca satırla pm2 loguna yağar ve
// senkron yazım botu yavaşlatır. Yalnızca sayılır, içerik hiçbir yere yazılmaz.
const SUSAN_ONEKLER = [
  'Closing session',
  'Closing open session',
  'Closing stale open session',
  'Opening session',
  'Removing old closed session',
  'Session already closed',
  'Session already open',
  'Migrating session',
  'Decrypted message with closed session',
]

const OZET_MS = 60_000
// Dakikada bundan az oturum yenilemesi olağandır (yeni cihaz, yeni üye), log'a yazılmaz.
const OZET_ESIGI = 20

let sayac = 0
const isteyenler = new Map()

export function signalSatiriMi(args) {
  const ilk = args[0]
  return typeof ilk === 'string' && SUSAN_ONEKLER.some((onek) => ilk.startsWith(onek))
}

let kuruldu = false

export function signalGurultusunuSustur() {
  if (kuruldu) return
  kuruldu = true
  for (const ad of ['log', 'info', 'warn']) {
    const asil = console[ad].bind(console)
    console[ad] = (...args) => {
      if (signalSatiriMi(args)) {
        sayac++
        return
      }
      asil(...args)
    }
  }
  setInterval(ozetYaz, OZET_MS).unref()
}

// Hangi cihazın yeniden istediğini görmek için: libsignal'in dökümü bunu söylemez.
export function yenidenDenemeIzle(sock) {
  sock.ws.on('CB:receipt', (node) => {
    if (node?.attrs?.type !== 'retry') return
    const kim = node.attrs.participant || node.attrs.from || '?'
    isteyenler.set(kim, (isteyenler.get(kim) ?? 0) + 1)
  })
}

export function ozetYaz() {
  const oturum = sayac
  const liste = [...isteyenler].sort((a, b) => b[1] - a[1]).slice(0, 5)
  sayac = 0
  isteyenler.clear()
  if (oturum < OZET_ESIGI) return null
  const ozet = { oturumYenileme: oturum, yenidenIsteyen: Object.fromEntries(liste) }
  logger.warn(ozet, t(
    'Signal oturumları son dakikada sık yenilendi: bir cihaz mesajları çözemiyor',
    'Signal sessions were renewed often in the last minute: a device cannot decrypt messages',
  ))
  return ozet
}

// Baileys yeniden deneme sayacını soket başına tutar; yeniden bağlanınca sıfırlanırsa aynı mesaj
// için sınır (5) baştan başlar. Sayaç süreç boyunca bu haritada kalır, bir saatte düşer.
const DENEME_TTL_MS = 60 * 60_000

export function denemeSayaci() {
  const harita = new Map()
  const temizle = () => {
    const simdi = Date.now()
    for (const [anahtar, kayit] of harita) if (kayit.bitis <= simdi) harita.delete(anahtar)
  }
  setInterval(temizle, 10 * 60_000).unref()
  return {
    get(anahtar) {
      const kayit = harita.get(anahtar)
      if (!kayit) return undefined
      if (kayit.bitis <= Date.now()) {
        harita.delete(anahtar)
        return undefined
      }
      return kayit.deger
    },
    set(anahtar, deger) {
      harita.set(anahtar, { deger, bitis: Date.now() + DENEME_TTL_MS })
      return true
    },
    del(anahtar) {
      return harita.delete(anahtar) ? 1 : 0
    },
    flushAll() {
      harita.clear()
    },
  }
}
