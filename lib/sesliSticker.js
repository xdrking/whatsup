import { proto } from '@whiskeysockets/baileys'
import logger from './logger.js'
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
