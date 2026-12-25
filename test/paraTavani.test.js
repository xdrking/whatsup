// Para tavanı ve donmuş ekonomi (Faz 105). Veritabanı bellekte açılır.
import { test } from 'node:test'
import assert from 'node:assert/strict'

process.env.LOG_LEVEL = 'silent'
process.env.STATS_DB = ':memory:'
// Eski testler son ekonomi seviyesinin rakamlarını bekler (Faz 140).
process.env.YENI_GRUP_SEVIYE = '4'

const { getDb } = await import('../lib/db.js')
const { donuktaKapali, paraDondur, paraDonukMu, PARA_TAVANI } = await import('../lib/paraTavani.js')
const { BANKA_TAVANI } = await import('../lib/banka.js')
const { AZAMI_TUTAR, rakam } = await import('../lib/sayi.js')
const { addXp, bankaBakiyesi, bankaYatir, botHesabiniTani, getStats, piyasaParasi, rebornYap, xpAyarla } = await import('../lib/stats.js')
const { loadCommands } = await import('../commands/index.js')

const BOT = '905550000000@s.whatsapp.net'
botHesabiniTani({ id: BOT })

test('tavan 999 desilyon, banka ve yazılabilen tutar da bu', () => {
  assert.equal(PARA_TAVANI, 999e33)
  assert.equal(BANKA_TAVANI, PARA_TAVANI)
  assert.equal(AZAMI_TUTAR, PARA_TAVANI)
  assert.equal(rakam(1e21), '1000000000000000000000')
  assert.equal(rakam(12345), '12345')
  assert.ok(/^\d+$/.test(rakam(PARA_TAVANI)))
})

test('donmuş grupta kimsenin cüzdanı ve bankası artmaz, bot ve öteki grup etkilenmez', () => {
  const chatJid = 'd1@g.us'
  const diger = 'd2@g.us'
  xpAyarla({ chatJid, userJid: 'a@s', miktar: 1_000_000 })
  xpAyarla({ chatJid, userJid: 'b@s', miktar: -500 })
  bankaYatir({ chatJid, userJid: 'a@s', miktar: 100_000 })
  xpAyarla({ chatJid: diger, userJid: 'a@s', miktar: 1000 })

  paraDondur(chatJid)
  assert.equal(paraDonukMu(chatJid), true)
  assert.equal(paraDonukMu(diger), false)
  // Özel sohbette herhangi bir grup donmuşsa donmuş sayılır.
  assert.equal(paraDonukMu(null), true)

  xpAyarla({ chatJid, userJid: 'a@s', miktar: 5_000 })
  assert.equal(getStats(chatJid, 'a@s').xp, 900_000)
  // Azalma serbest.
  xpAyarla({ chatJid, userJid: 'a@s', miktar: -100 })
  assert.equal(getStats(chatJid, 'a@s').xp, 899_900)
  // Eksi cüzdan en çok sıfıra kadar düzelir.
  xpAyarla({ chatJid, userJid: 'b@s', miktar: 2_000 })
  assert.equal(getStats(chatJid, 'b@s').xp, 0)
  // Yeni üye XP ile açılamaz.
  xpAyarla({ chatJid, userJid: 'c@s', miktar: 7 })
  assert.equal(getStats(chatJid, 'c@s')?.xp ?? 0, 0)
  // Oyun ödülü yazılmaz, mesaj 0 gösterir.
  assert.equal(addXp({ chatJid, userJid: 'a@s', amount: 50 }), 0)

  // Bankaya doğrudan yazılan artış geri alınır.
  getDb().prepare('UPDATE banka SET bakiye = bakiye + 1000 WHERE chat_jid = ? AND user_jid = ?').run(chatJid, 'a@s')
  assert.equal(bankaBakiyesi(chatJid, 'a@s'), 100_000)

  // Bot (hazine) kayıpları almaya devam eder.
  xpAyarla({ chatJid, userJid: BOT, miktar: 3_000 })
  assert.equal(getStats(chatJid, BOT).xp, 3_000)

  xpAyarla({ chatJid: diger, userJid: 'a@s', miktar: 1000 })
  assert.equal(getStats(diger, 'a@s').xp, 2000)
})

test('reborn donukluğu kaldırır', () => {
  const chatJid = 'd3@g.us'
  xpAyarla({ chatJid, userJid: 'a@s', miktar: 1_000 })
  paraDondur(chatJid)
  assert.equal(paraDonukMu(chatJid), true)
  assert.ok(rebornYap({ chatJid }))
  assert.equal(paraDonukMu(chatJid), false)
  xpAyarla({ chatJid, userJid: 'a@s', miktar: 500 })
  assert.equal(getStats(chatJid, 'a@s').xp, 500)
})

test('piyasadaki para tavanı geçebilecek büyüklükte okunur', () => {
  const chatJid = 'd4@g.us'
  xpAyarla({ chatJid, userJid: 'a@s', miktar: 600e33 })
  xpAyarla({ chatJid, userJid: 'b@s', miktar: 500e33 })
  assert.ok(piyasaParasi(chatJid) >= PARA_TAVANI)
})

test('donmuş ekonomide kumar ve ekonomi komutları kapalı, bakmak ve sahip komutları açık', async () => {
  const komutlar = await loadCommands()
  const k = (ad) => komutlar.get(ad)
  for (const ad of ['slot', 'bahis', 'banka', 'devret', 'çalış', 'soygun', 'günlük', 'vurgun', 'kasa']) assert.equal(donuktaKapali(k(ad)), true, ad)
  for (const ad of ['servet', 'tüik', 'kumartop', 'reborn', 'seçim', 'help', 'kelime', 'sticker']) assert.equal(donuktaKapali(k(ad)), false, ad)
  // Sahibe özel komutlar (xpver, coinver, haciz) açık.
  assert.equal(donuktaKapali(k('coinver')), false)
})

test('tavandaki grupta otomatik oylama reddedilirse ekonomi donar', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { rebornDuyur } = await import('../games/reborn.js')
  const { REBORN_SURE_MS } = await import('../lib/reborn.js')
  const chatJid = 'd5@g.us'
  xpAyarla({ chatJid, userJid: 'a@s', miktar: 999e33 })
  const giden = []
  const sock = { sendMessage: async (jid, icerik) => { giden.push({ jid, icerik }); return { key: { id: `m${giden.length}` } } } }
  const metadata = { subject: 'G', participants: [{ id: 'a@s' }, { id: BOT }] }
  assert.equal(await rebornDuyur({ sock, chatJid, metadata, otomatik: true }), true)
  assert.match(giden[0].icerik.text, /sınırına ulaştı/)
  // Otomatik oylamada kimseye özelden yazılmaz.
  assert.ok(giden.every((m) => m.jid === chatJid))
  t.mock.timers.tick(REBORN_SURE_MS)
  await new Promise((r) => setImmediate(r))
  assert.equal(paraDonukMu(chatJid), true)
  assert.match(giden.at(-1).icerik.text, /EKONOMİ DONDU/)
})
