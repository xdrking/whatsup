import { test } from 'node:test'
import assert from 'node:assert/strict'

process.env.STATS_DB = ':memory:'
// Eski testler son ekonomi seviyesinin rakamlarını bekler (Faz 140).
process.env.YENI_GRUP_SEVIYE = '4'
process.env.LOG_LEVEL = 'silent'
const { TEPKI_ARALIGI_MS, TOKSIK_EMOJILER, toksikKaldir, toksikListesi, toksikTepki, toksikYap, VARSAYILAN_DAKIKA } = await import('../lib/toksik.js')

const G = 'toksik@g.us'
const SIMDI = 1_000_000_000_000

test('toksik: işaretli kişinin mesajına emoji, süre bitince yok', () => {
  toksikYap(G, 'a@lid', VARSAYILAN_DAKIKA, 'b@lid', SIMDI)
  const emoji = toksikTepki({ chatJid: G, kimlikler: ['a@lid'], tur: 'conversation', now: SIMDI + 1000 })
  assert.ok(TOKSIK_EMOJILER.includes(emoji))
  assert.equal(toksikTepki({ chatJid: G, kimlikler: ['c@lid'], tur: 'conversation', now: SIMDI + 1000 }), null)
  assert.equal(toksikTepki({ chatJid: G, kimlikler: ['a@lid'], tur: 'conversation', now: SIMDI + 61 * 60_000 }), null)
  assert.equal(toksikListesi(G, SIMDI + 61 * 60_000).length, 0)
})

test('toksik: art arda mesajda 3 sn sınırı, tepki mesajına tepki yok, kaldırınca biter', () => {
  toksikYap(G, 'd@lid', 10, 'b@lid', SIMDI)
  assert.ok(toksikTepki({ chatJid: G, kimlikler: ['x', 'd@lid'], tur: 'imageMessage', now: SIMDI }))
  assert.equal(toksikTepki({ chatJid: G, kimlikler: ['d@lid'], tur: 'conversation', now: SIMDI + 1000 }), null)
  assert.ok(toksikTepki({ chatJid: G, kimlikler: ['d@lid'], tur: 'conversation', now: SIMDI + TEPKI_ARALIGI_MS + 1 }))
  assert.equal(toksikTepki({ chatJid: G, kimlikler: ['d@lid'], tur: 'reactionMessage', now: SIMDI + 60_000 }), null)
  assert.equal(toksikKaldir(G, 'd@lid'), true)
  assert.equal(toksikTepki({ chatJid: G, kimlikler: ['d@lid'], tur: 'conversation', now: SIMDI + 120_000 }), null)
})
