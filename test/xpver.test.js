// .xpver: numara/grup ayrıştırma, LID'li grupta üye bulma, XP'nin sıfırın altına inmemesi.
import { test } from 'node:test'
import assert from 'node:assert/strict'

process.env.LOG_LEVEL = 'silent'
process.env.STATS_DB = ':memory:'
// Eski testler son ekonomi seviyesinin rakamlarını bekler (Faz 140).
process.env.YENI_GRUP_SEVIYE = '4'

const { numaraCoz, grupIdCoz } = await import('../commands/xpver.js')
const { uyeKimligiBul } = await import('../lib/group.js')
const { xpAyarla, getStats } = await import('../lib/stats.js')

test('numara ve grup id ayrıştırma', () => {
  assert.equal(numaraCoz('+90 555 123 45 67'), '905551234567')
  assert.equal(numaraCoz('05551234567'), '905551234567')
  assert.equal(numaraCoz('abc'), null)
  assert.equal(numaraCoz('`333333333333333@lid`'), '333333333333333@lid')
  assert.equal(grupIdCoz('120363012345678901@g.us'), '120363012345678901@g.us')
  assert.equal(grupIdCoz('120363012345678901'), '120363012345678901@g.us')
  assert.equal(grupIdCoz('selam'), null)
})

test('üye bulma: numaralı ve LID\'li katılımcı', () => {
  const metadata = {
    participants: [
      { id: '905550000001@s.whatsapp.net' },
      { id: '123456789@lid', jid: '905550000002@s.whatsapp.net' },
      { id: '987654321@lid' },
    ],
  }
  assert.equal(uyeKimligiBul(metadata, '905550000001'), '905550000001@s.whatsapp.net')
  assert.equal(uyeKimligiBul(metadata, '905550000002'), '123456789@lid')
  assert.equal(uyeKimligiBul(metadata, '905550000003'), null)
  assert.equal(uyeKimligiBul(metadata, '987654321@lid'), '987654321@lid')
  assert.equal(uyeKimligiBul(metadata, '555@lid'), null)
})

test('xpAyarla: ekler, eksi miktar sıfırda durur', () => {
  const k = { chatJid: 'g2@g.us', userJid: 'x@lid' }
  assert.deepEqual(xpAyarla({ ...k, miktar: 100 }), { once: 0, xp: 100 })
  assert.deepEqual(xpAyarla({ ...k, miktar: -30 }), { once: 100, xp: 70 })
  assert.deepEqual(xpAyarla({ ...k, miktar: -500 }), { once: 70, xp: 0 })
  assert.equal(getStats(k.chatJid, k.userJid).xp, 0)
})

test('sahip: numarayla ya da OWNER_LID ile tanınır', async () => {
  const { isOwner } = await import('../lib/handler.js')
  process.env.OWNER_NUMBER = '905551234567'
  process.env.OWNER_LID = '111111111111111@lid, 111'
  try {
    assert.equal(isOwner('905551234567@s.whatsapp.net', 'x@lid'), true)
    assert.equal(isOwner('111111111111111@lid', '111111111111111@lid'), true)
    assert.equal(isOwner('111@lid', '111@lid'), true)
    assert.equal(isOwner('999@lid', '999@lid'), false)
    // LID rakamları numara alanında eşleşse bile @lid olmayan gönderen tanınmaz.
    assert.equal(isOwner('111111111111111@s.whatsapp.net', '111111111111111@s.whatsapp.net'), false)
  } finally {
    delete process.env.OWNER_NUMBER
    delete process.env.OWNER_LID
  }
})

test('.coinver: coin verir, alır, sıfırın altına indirmez', async () => {
  const { coinAyarla, coinDurumu } = await import('../lib/stats.js')
  const chat = 'coinver@g.us'
  const u = '905550000009@s.whatsapp.net'
  assert.deepEqual(coinAyarla({ chatJid: chat, userJid: u, adet: 5 }), { once: 0, bakiye: 5 })
  assert.deepEqual(coinAyarla({ chatJid: chat, userJid: u, adet: -2 }), { once: 5, bakiye: 3 })
  assert.deepEqual(coinAyarla({ chatJid: chat, userJid: u, adet: -10 }), { once: 3, bakiye: 0 })
  assert.equal(coinDurumu(chat, u).bakiye, 0)
})
