import { randomBytes } from 'node:crypto'
import { generateMessageIDV2, prepareWAMessageMedia, proto } from '@whiskeysockets/baileys'
import logger, { baileysLogger } from './logger.js'
import { rememberSent } from './outgoing.js'
import { t } from './dil.js'

// Sesli sticker WhatsApp'a 2026 sonunda geldi; Baileys 6.7.24'ün protokol tanımında yok. protobufjs
// bilmediği alanı atar, bot bu mesajı boş görür. Biçim belgelenmemiş olduğu için önce gerçek bir sesli
// sticker'ın yapısını öğrenmek gerekiyor: çözülen her mesajın ham baytlarına bakılır, sesli sticker
// izi varsa yalnızca alan numaraları, türleri ve uzunlukları loga yazılır. İçerik (medya anahtarı,
// adres, metin) yazılmaz; yalnızca kısa ve "/" içeren dizgeler (mime türü) açık yazılır.
const SES_STICKER_ALANI = 134 // Message.audioStickerMessage (yeni protokol)
const STICKER_ALANI = 26 // Message.stickerMessage
const ESKI_STICKER_SON_ALAN = 22 // 6.7.24'ün bildiği son StickerMessage alanı
const AZAMI_KAYIT = 5
const AZAMI_DERINLIK = 8

let kayitSayisi = 0

function varintOku(buf, i) {
  let deger = 0
  let carpan = 1
  for (let n = 0; n < 10; n++) {
    if (i >= buf.length) return null
    const b = buf[i++]
    deger += (b & 0x7f) * carpan
    if (!(b & 0x80)) return { deger, i }
    carpan *= 128
  }
  return null
}

// Bayt dizisini protobuf alanlarına ayırır; geçerli bir mesaj değilse null döner.
export function alanlar(buf) {
  const sonuc = []
  let i = 0
  while (i < buf.length) {
    const etiket = varintOku(buf, i)
    if (!etiket || etiket.deger === 0) return null
    i = etiket.i
    const no = Math.floor(etiket.deger / 8)
    const tur = etiket.deger % 8
    if (tur === 0) {
      const v = varintOku(buf, i)
      if (!v) return null
      sonuc.push({ no, tur, deger: v.deger })
      i = v.i
    } else if (tur === 1 || tur === 5) {
      const boy = tur === 1 ? 8 : 4
      if (i + boy > buf.length) return null
      sonuc.push({ no, tur, boy })
      i += boy
    } else if (tur === 2) {
      const uz = varintOku(buf, i)
      if (!uz || uz.i + uz.deger > buf.length) return null
      sonuc.push({ no, tur, veri: buf.subarray(uz.i, uz.i + uz.deger) })
      i = uz.i + uz.deger
    } else {
      return null
    }
  }
  return sonuc
}

function yazilabilir(veri) {
  if (veri.length === 0 || veri.length > 40) return null
  const s = Buffer.from(veri).toString('utf8')
  return /^[a-z]+\/[a-z0-9.+-]+(; ?[a-z]+=[a-z0-9.+-]+)?$/.test(s) ? s : null
}

// Alan ağacını içeriksiz anlatır: { no, tür, boy | değer | mime, alt[] }.
export function yapi(buf, derinlik = 0) {
  const liste = alanlar(buf)
  if (!liste) return null
  return liste.map((a) => {
    if (a.tur === 0) return { no: a.no, varint: a.deger }
    if (a.tur !== 2) return { no: a.no, sabit: a.boy }
    const dugum = { no: a.no, bayt: a.veri.length }
    const mime = yazilabilir(a.veri)
    if (mime) dugum.metin = mime
    else if (derinlik < AZAMI_DERINLIK && a.veri.length > 0) {
      const alt = yapi(a.veri, derinlik + 1)
      if (alt?.length) dugum.alt = alt
    }
    return dugum
  })
}

export function sesliStickerIzi(agac, stickerIcinde = false) {
  if (!agac) return false
  return agac.some((d) =>
    d.no === SES_STICKER_ALANI ||
    (stickerIcinde && d.no > ESKI_STICKER_SON_ALAN) ||
    sesliStickerIzi(d.alt, d.no === STICKER_ALANI))
}

function incele(buf) {
  if (kayitSayisi >= AZAMI_KAYIT || !buf?.length) return
  const agac = yapi(buf)
  if (!sesliStickerIzi(agac)) return
  kayitSayisi++
  logger.warn({ yapi: JSON.stringify(agac) }, t(
    'Sesli sticker yapısı (yalnızca alan numaraları, içerik yok)',
    'Sound sticker structure (field numbers only, no content)',
  ))
}

let kuruldu = false

export function sesliStickerIzle() {
  if (kuruldu) return
  kuruldu = true
  const asil = proto.Message.decode.bind(proto.Message)
  proto.Message.decode = (okuyucu, ...rest) => {
    const mesaj = asil(okuyucu, ...rest)
    if (okuyucu instanceof Uint8Array) {
      try {
        incele(okuyucu)
      } catch (err) {
        logger.error({ err }, t('Sesli sticker incelemesi başarısız', 'Sound sticker inspection failed'))
      }
    }
    return mesaj
  }
}

// --- Gönderme ---
// 6.7.24'ün proto'sunda alan 134 olmadığı için protobufjs onu yazamaz. Mesaja bu sembolle bağlanan
// hazır bayt alanları, Message.encode'un sonuna eklenir. Sarmalayıcı iç içe kodlamada da çalışır
// (deviceSentMessage, getMessage ile yeniden gönderme): üretilen kod her seferinde
// proto.Message.encode'u çağırır.
export const HAM_ALANLAR = Symbol('hamAlanlar')

const SES_ALANI = 26 // StickerMessage.audioMessage (yeni protokol)
const GELECEK_MESAJ_ALANI = 1 // FutureProofMessage.message
export const AZAMI_SES_SANIYE = 10

function varintYaz(n) {
  const baytlar = []
  while (n > 127) {
    baytlar.push((n % 128) | 0x80)
    n = Math.floor(n / 128)
  }
  baytlar.push(n)
  return Buffer.from(baytlar)
}

export function alanBayt(no, veri) {
  return Buffer.concat([varintYaz(no * 8 + 2), varintYaz(veri.length), Buffer.from(veri)])
}

let kodlayiciKuruldu = false

export function hamAlanKodlayici() {
  if (kodlayiciKuruldu) return
  kodlayiciKuruldu = true
  const asil = proto.Message.encode.bind(proto.Message)
  proto.Message.encode = (mesaj, yazici) => {
    const sonuc = asil(mesaj, yazici)
    for (const { no, veri } of mesaj?.[HAM_ALANLAR] ?? []) sonuc.uint32(no * 8 + 2).bytes(veri)
    return sonuc
  }
}

// Yüklenmiş sticker ve ses mesajından gönderilecek mesajı kurar (ağ yok, test edilebilir).
export function sesliStickerMesaji(sticker, ses) {
  hamAlanKodlayici()
  const stickerBayt = Buffer.concat([
    proto.Message.StickerMessage.encode(sticker).finish(),
    alanBayt(SES_ALANI, proto.Message.AudioMessage.encode(ses).finish()),
  ])
  const icMesaj = alanBayt(STICKER_ALANI, stickerBayt)
  return {
    messageContextInfo: { messageSecret: randomBytes(32) },
    [HAM_ALANLAR]: [{ no: SES_STICKER_ALANI, veri: alanBayt(GELECEK_MESAJ_ALANI, icMesaj) }],
  }
}

export async function sesliStickerGonder(sock, jid, { webp, ses, saniye, alinti }) {
  const yukle = { upload: sock.waUploadToServer, logger: baileysLogger }
  const { stickerMessage } = await prepareWAMessageMedia({ sticker: webp }, yukle)
  const { audioMessage } = await prepareWAMessageMedia(
    { audio: ses, mimetype: 'audio/ogg; codecs=opus', seconds: saniye },
    yukle,
  )
  stickerMessage.isAnimated = true
  if (alinti) {
    stickerMessage.contextInfo = {
      stanzaId: alinti.key.id,
      participant: alinti.key.participant || alinti.key.remoteJid,
      quotedMessage: alinti.message,
    }
  }
  const mesaj = sesliStickerMesaji(stickerMessage, audioMessage)
  const id = generateMessageIDV2(sock.user?.id)
  // Bot kendi mesajını saymasın ve alıcı isterse yeniden gönderilebilsin.
  rememberSent(id, mesaj)
  await sock.relayMessage(jid, mesaj, { messageId: id })
  return id
}
