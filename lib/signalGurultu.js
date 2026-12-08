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
// Bir cihazın yeniden isteğine yanıt (oturumu zorla yenile, mesajı yeniden şifrele, gönder) Baileys'te
// gelen mesajlarla aynı kilidin (processingMutex) içinde yapılır. Mesajları hiç çözemeyen bir cihaz
// botun her mesajını 5 kez yeniden ister; bu sırada gelen komutlar kuyrukta bekler, bot dakikalarca
// cevapsız kalır. Bu yüzden cihaz başına pencerede en çok CIHAZ_KOTA yeniden deneme yapılır, sonrasında
// sayaç sınırı göstermiş gibi döner: Baileys "çok kez gönderildi" deyip hiçbir iş yapmadan geçer.
// Kota yalnızca botun mesajını yeniden göndermeye uygulanır. Aynı sayaç ters yönde de kullanılır (bot
// gelen bir mesajı çözemeyince gönderenden yeniden ister); o yol kilidi tutmaz, kotaya girerse o kişinin
// mesajları kaybolurdu. Gelen mesajların id'si bu yüzden not edilir ve onlar hiç sayılmaz.
export const CIHAZ_KOTA = 10
export const CIHAZ_PENCERE_MS = 10 * 60_000
const SINIRDA = 99

const GELEN_AZAMI = 5000
const gelenIdler = new Set()

export function gelenMesajIzle(sock) {
  sock.ws.on('CB:message', (node) => gelenNotEt(node?.attrs?.id))
}

export function gelenNotEt(id) {
  if (!id || gelenIdler.has(id)) return
  gelenIdler.add(id)
  if (gelenIdler.size > GELEN_AZAMI) gelenIdler.delete(gelenIdler.values().next().value)
}

function mesajId(anahtar) {
  const i = String(anahtar).indexOf(':')
  return i < 0 ? String(anahtar) : String(anahtar).slice(0, i)
}

function cihazi(anahtar) {
  // Özel sohbetten gelen mesajda katılımcı yoktur, anahtar "id:undefined" olur: hepsi tek cihaz sayılmasın.
  const i = String(anahtar).indexOf(':')
  const cihaz = i < 0 ? '' : String(anahtar).slice(i + 1)
  return cihaz === 'undefined' ? '' : cihaz
}

export function denemeSayaci({ now = () => Date.now(), uyar = cihazUyarisi, gelenMi = (id) => gelenIdler.has(id) } = {}) {
  const kotali = (anahtar) => (gelenMi(mesajId(anahtar)) ? '' : cihazi(anahtar))
  const harita = new Map()
  const cihazlar = new Map()
  const temizle = () => {
    const simdi = now()
    for (const [anahtar, kayit] of harita) if (kayit.bitis <= simdi) harita.delete(anahtar)
    for (const [cihaz, kayit] of cihazlar) if (kayit.bitis <= simdi) cihazlar.delete(cihaz)
  }
  setInterval(temizle, 10 * 60_000).unref()
  const cihazKaydi = (cihaz) => {
    const kayit = cihazlar.get(cihaz)
    if (kayit && kayit.bitis > now()) return kayit
    return null
  }
  return {
    get(anahtar) {
      const cihaz = kotali(anahtar)
      if (cihaz && (cihazKaydi(cihaz)?.adet ?? 0) >= CIHAZ_KOTA) return SINIRDA
      const kayit = harita.get(anahtar)
      if (!kayit) return undefined
      if (kayit.bitis <= now()) {
        harita.delete(anahtar)
        return undefined
      }
      return kayit.deger
    },
    set(anahtar, deger) {
      harita.set(anahtar, { deger, bitis: now() + DENEME_TTL_MS })
      const cihaz = kotali(anahtar)
      if (cihaz) {
        const kayit = cihazKaydi(cihaz) ?? { adet: 0, bitis: now() + CIHAZ_PENCERE_MS }
        kayit.adet++
        cihazlar.set(cihaz, kayit)
        if (kayit.adet === CIHAZ_KOTA) uyar(cihaz)
      }
      return true
    },
    del(anahtar) {
      return harita.delete(anahtar) ? 1 : 0
    },
    flushAll() {
      harita.clear()
      cihazlar.clear()
    },
  }
}

function cihazUyarisi(cihaz) {
  logger.warn({ cihaz }, t(
    'Bu cihaz botun mesajlarını çözemiyor, 10 dakika botun eski mesajları ona yeniden gönderilmeyecek',
    'This device cannot decrypt the bot\'s messages, old bot messages will not be resent to it for 10 minutes',
  ))
}
