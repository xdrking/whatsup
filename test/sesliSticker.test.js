import { test } from 'node:test'
import assert from 'node:assert/strict'
import { proto } from '@whiskeysockets/baileys'
import { sesliStickerIzi, yapi } from '../lib/sesliSticker.js'

function alan(no, icerik) {
  const veri = Buffer.isBuffer(icerik) ? icerik : Buffer.from(icerik)
  return Buffer.concat([etiketYaz(no * 8 + 2), etiketYaz(veri.length), veri])
}
function etiketYaz(n) {
  const b = []
  while (n > 127) { b.push((n & 0x7f) | 0x80); n = Math.floor(n / 128) }
  b.push(n)
  return Buffer.from(b)
}

test('sesli sticker sarmalayıcısı tanınır, yapı içeriksiz çıkar', () => {
  const sticker = Buffer.concat([alan(5, 'image/webp'), alan(4, Buffer.alloc(32, 7)), alan(23, alan(2, 'audio/ogg; codecs=opus'))])
  const buf = alan(134, alan(1, alan(26, sticker)))
  const agac = yapi(buf)
  assert.equal(sesliStickerIzi(agac), true)
  const metin = JSON.stringify(agac)
  assert.match(metin, /image\/webp/)
  assert.doesNotMatch(metin, /"metin":"\\u0007/)
  assert.equal(agac[0].no, 134)
})

test('sıradan sticker ve metin mesajı iz vermez', () => {
  const sticker = proto.Message.encode({ stickerMessage: { mimetype: 'image/webp', isAnimated: true } }).finish()
  assert.equal(sesliStickerIzi(yapi(sticker)), false)
  const metin = proto.Message.encode({ conversation: 'merhaba /a' }).finish()
  assert.equal(sesliStickerIzi(yapi(metin)), false)
})
