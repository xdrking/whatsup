import { test } from 'node:test'
import assert from 'node:assert/strict'
import { proto } from '@whiskeysockets/baileys'
import { sesliStickerIzi, sesliStickerMesaji, yapi } from '../lib/sesliSticker.js'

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

test('gönderilecek sesli sticker gerçek yapıyla aynı biçimde kodlanır', async () => {
  const sticker = { url: 'https://x/y', mimetype: 'image/webp', fileLength: 1000, isAnimated: true, mediaKey: Buffer.alloc(32, 1) }
  const ses = { url: 'https://x/z', mimetype: 'audio/ogg; codecs=opus', seconds: 7, mediaKey: Buffer.alloc(32, 2) }
  const mesaj = sesliStickerMesaji(sticker, ses)

  const agac = yapi(proto.Message.encode(mesaj).finish())
  assert.ok(sesliStickerIzi(agac))
  const dis = agac.find((d) => d.no === 134)
  const st = dis.alt[0].alt.find((d) => d.no === 26)
  assert.equal(st.alt.find((d) => d.no === 5).metin, 'image/webp')
  assert.equal(st.alt.find((d) => d.no === 13).varint, 1)
  const sesAlani = st.alt.find((d) => d.no === 26)
  assert.equal(sesAlani.alt.find((d) => d.no === 2).metin, 'audio/ogg; codecs=opus')
  assert.equal(sesAlani.alt.find((d) => d.no === 5).varint, 7)
  assert.ok(agac.some((d) => d.no === 35))

  // Kendi cihazlara giden kopya (deviceSentMessage) içinde de alan yazılır.
  const kopya = proto.Message.encode({ deviceSentMessage: { destinationJid: 'a@s.whatsapp.net', message: mesaj } }).finish()
  assert.ok(sesliStickerIzi(yapi(kopya)))

  // Sembolsüz mesaj etkilenmez.
  const duz = proto.Message.encode({ conversation: 'merhaba' }).finish()
  assert.equal(proto.Message.decode(duz).conversation, 'merhaba')
})

test('sesli sticker görüntüsü ve sesi aynı uzunlukta, sessiz videoda ses null', { skip: !(await import('node:child_process')).spawnSync('ffmpeg', ['-version']).stdout?.length }, async () => {
  const { execFileSync } = await import('node:child_process')
  const { readFileSync, writeFileSync, rmSync, mkdtempSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  const pathMod = (await import('node:path')).default
  const { sesliStickerParcalari } = await import('../lib/sticker.js')
  const dir = mkdtempSync(pathMod.join(tmpdir(), 'ses-'))
  const sure = (dosya) => Number.parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', dosya]).toString())
  try {
    const uzun = pathMod.join(dir, 'a.mp4')
    const kisa = pathMod.join(dir, 'b.mp4')
    const sessiz = pathMod.join(dir, 'c.mp4')
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=s=64x64:d=14', '-f', 'lavfi', '-i', 'sine=d=14', '-shortest', '-c:v', 'libx264', '-c:a', 'aac', uzun])
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=s=64x64:d=4', '-f', 'lavfi', '-i', 'sine=d=4', '-shortest', '-c:v', 'libx264', '-c:a', 'aac', kisa])
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=red:s=64x64:d=2', '-c:v', 'libx264', sessiz])
    const meta = { pack: 'p', author: 'a' }

    const a = await sesliStickerParcalari(readFileSync(uzun), meta, 10)
    assert.equal(a.saniye, 10)
    assert.equal(a.ses.subarray(0, 4).toString(), 'OggS')
    const sesDosyasi = pathMod.join(dir, 'a.ogg')
    writeFileSync(sesDosyasi, a.ses)
    assert.ok(Math.abs(sure(sesDosyasi) - 10) < 0.2)

    const b = await sesliStickerParcalari(readFileSync(kisa), meta, 10)
    assert.ok(Math.abs(b.saniye - 4) < 0.2)

    assert.equal((await sesliStickerParcalari(readFileSync(sessiz), meta, 10)).ses, null)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
