// XP, seviye ve günlük seri. Veritabanı bellekte açılır, data/stats.db'ye dokunulmaz.
import { test } from 'node:test'
import assert from 'node:assert/strict'

process.env.LOG_LEVEL = 'silent'
process.env.STATS_DB = ':memory:'
// Eski testler son ekonomi seviyesinin rakamlarını bekler (Faz 140).
process.env.YENI_GRUP_SEVIYE = '4'

const { lookupName, rememberName } = await import('../lib/contacts.js')
const { getDb } = await import('../lib/db.js')
const { seviye, gunlukOdul, claimDaily, getDailyStreak, addXp, getStats, recordMessage } =
  await import('../lib/stats.js')
const { oyunOlcegi, REFERANS_KUR } = await import('../lib/coin.js')

// Türkiye öğlen saati: gün sınırına yakın olmasın.
const gun = (tarih) => new Date(`${tarih}T12:00:00+03:00`)

test('seviye eğrisi', () => {
  assert.equal(seviye(0), 1)
  assert.equal(seviye(49), 1)
  assert.equal(seviye(50), 2)
  assert.equal(seviye(200), 3)
})

test('günlük ödül tabanı seriyle 100 → 250, XP kurla büyür', () => {
  assert.equal(gunlukOdul(1), 100)
  assert.equal(gunlukOdul(2), 125)
  assert.equal(gunlukOdul(7), 250)
  assert.equal(gunlukOdul(30), 250)
  assert.ok(oyunOlcegi(100, 4 * REFERANS_KUR) === 2 * oyunOlcegi(100, REFERANS_KUR))
})

test('günlük: aynı gün ikinci kez verilmez, seri artar ve bozulur', () => {
  const kim = { chatJid: 'g', userJid: 'u1' }

  // Test veritabanında kur tabandadır (1.000.000).
  const xp = (seri) => oyunOlcegi(gunlukOdul(seri), 1_000_000)
  assert.deepEqual(claimDaily({ ...kim, now: gun('2026-01-01') }), { alindi: true, seri: 1, miktar: xp(1), yarin: xp(2) })
  const ikinci = claimDaily({ ...kim, now: gun('2026-01-01') })
  assert.equal(ikinci.alindi, false)
  assert.equal(ikinci.yarin, xp(2))
  assert.equal(claimDaily({ ...kim, now: gun('2026-01-02') }).miktar, xp(2))
  // Bir gün atlandı: seri baştan.
  assert.equal(claimDaily({ ...kim, now: gun('2026-01-04') }).seri, 1)

  assert.equal(getStats('g', 'u1').xp, 2 * xp(1) + xp(2))
})

test('getDailyStreak: dün alındıysa sürer, daha eskiyse 0', () => {
  const kim = { chatJid: 'g', userJid: 'u2' }
  claimDaily({ ...kim, now: gun('2026-03-10') })
  claimDaily({ ...kim, now: gun('2026-03-11') })

  assert.equal(getDailyStreak('g', 'u2', gun('2026-03-11')), 2)
  assert.equal(getDailyStreak('g', 'u2', gun('2026-03-12')), 2)
  assert.equal(getDailyStreak('g', 'u2', gun('2026-03-13')), 0)
})

test('mesaj XP cooldown: 30 sn içinde ikinci mesaj sayılır ama XP vermez', () => {
  const at = 5_000_000
  recordMessage({ chatJid: 'g', userJid: 'u3', type: 'conversation', at })
  recordMessage({ chatJid: 'g', userJid: 'u3', type: 'conversation', at: at + 1000 })
  recordMessage({ chatJid: 'g', userJid: 'u3', type: 'stickerMessage', at: at + 31_000 })

  const s = getStats('g', 'u3')
  assert.equal(s.messages, 2)
  assert.equal(s.stickers, 1)
  assert.equal(s.xp, 3)

  addXp({ chatJid: 'g', userJid: 'u3', amount: 10 })
  assert.equal(getStats('g', 'u3').xp, 13)
})

test('adlar: veritabanına yazılır, değişince güncellenir, bilinmeyen boş döner', () => {
  const ad = () => getDb().prepare('SELECT ad FROM isimler WHERE user_jid = ?').get('111@lid')?.ad

  rememberName('111@lid', ' Ayşe ')
  assert.equal(ad(), 'Ayşe')
  rememberName('111@lid', 'Ayşe K.')
  assert.equal(ad(), 'Ayşe K.')
  rememberName('111@lid', '')
  assert.equal(ad(), 'Ayşe K.')

  // Bellekte olmayan ad, yeniden başlatma sonrası gibi tablodan okunur.
  getDb().prepare("INSERT INTO isimler VALUES ('222@lid', 'Mehmet', 1)").run()
  assert.equal(lookupName('222@lid'), 'Mehmet')
  assert.equal(lookupName('333@lid'), '')
})
