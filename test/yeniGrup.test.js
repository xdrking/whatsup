// Faz 140: yeni grubun küçük ekonomisi, seviye artışı, `.başla` rehberi.
import { test } from 'node:test'
import assert from 'node:assert/strict'

process.env.LOG_LEVEL = 'silent'
process.env.STATS_DB = ':memory:'
delete process.env.YENI_GRUP_SEVIYE

const { getDb } = await import('../lib/db.js')
const { COIN_TABAN, coinKuru, kurOlcegi, kurTabani, odulOlcegi, oyunOlcegi, SEVIYE_TABANLARI, SON_SEVIYE } = await import('../lib/coin.js')
const { carkXp, EKSTRA_FIYATI, ODULLER } = await import('../lib/cark.js')
const { KASALAR, odulOlcekle } = await import('../lib/kasa.js')
const { GOREVLER } = await import('../lib/gorev.js')
const s = await import('../lib/stats.js')
const { ADIMLAR, rehberMetni, yapilanAdimlar } = await import('../lib/rehber.js')

const BOT = '900@s.whatsapp.net'
s.botHesabiniTani({ id: BOT })
const T = Date.parse('2026-05-04T12:00:00+03:00')

test('seviye 0: oyun, görev ve günlük ödülü 30-50 XP, kur büyüse de', () => {
  for (const kur of [200, 50_000, 1e9]) {
    for (const taban of [30, 40, 50, 60, 100, ...GOREVLER.map((g) => g.odul), ...[1, 4, 7, 30].map(s.gunlukOdul)]) {
      const x = odulOlcegi(taban, kur, 0)
      assert.ok(x >= 30 && x <= 50, `${taban} → ${x}`)
    }
  }
  assert.ok(odulOlcegi(100, 200, 0) > odulOlcegi(50, 200, 0), 'zor oyun fazla verir')
  assert.ok(odulOlcegi(250, 200, 0) > odulOlcegi(100, 200, 0), 'seri ödülü büyütür')
})

test('ödüller ve kur her seviyede büyür, son seviye eski ekonominin aynısı', () => {
  let once = 0
  SEVIYE_TABANLARI.forEach((taban, sev) => {
    assert.equal(coinKuru(0, sev), taban)
    const odul = odulOlcegi(50, taban, sev)
    assert.ok(odul > once * 3, `seviye ${sev}: ${odul}`)
    once = odul
  })
  assert.equal(kurTabani(SON_SEVIYE), COIN_TABAN)
  assert.equal(oyunOlcegi(50, 2_300_000), 230_000)
  assert.equal(coinKuru(250_000_001), 2_600_000)
})

test('çark ekstrası ve keyler hiçbir seviyede XP basmaz', () => {
  SEVIYE_TABANLARI.forEach((kur, sev) => {
    const agirlik = ODULLER.reduce((n, o) => n + o.agirlik, 0)
    const ev = ODULLER.reduce((n, o) => n + o.agirlik * carkXp(o, kur, sev), 0) / agirlik
    assert.ok(ev < kurOlcegi(EKSTRA_FIYATI, kur), `çark ${sev}: ${ev}`)
    for (const k of KASALAR) {
      const xp = k.oduller.reduce((n, o) => { const x = odulOlcekle(o, kur); return n + (o.agirlik * (x.xp ?? x.yedekXp ?? 0)) / 100 }, 0)
      assert.ok(xp < kurOlcegi(k.fiyat, kur), `${k.ad} ${sev}`)
    }
  })
})

test('yeni grup: günlük 30-50, market ve maaş küçük; reborn seviyeyi yükseltir', () => {
  const chatJid = 'yeni@g.us'
  const kim = { chatJid, userJid: 'a@s' }
  const g = s.claimDaily({ ...kim, now: new Date(T) })
  assert.ok(g.miktar >= 30 && g.miktar <= 50)
  assert.equal(s.ekonomiDurumu({ chatJid, now: T }).kur, 200)
  assert.equal(s.oyunTutari('sakin@g.us', 50, T) <= 100, true)
  for (const u of KASALAR) assert.ok(kurOlcegi(u.fiyat, 200) > 0)
  getDb().prepare("INSERT INTO meslek (chat_jid, user_jid, kod, secim) VALUES (?, 'a@s', 'garson', ?)").run(chatJid, T)
  const c = s.calis({ ...kim, rnd: (a) => a, now: T + 3_600_000 })
  assert.ok(c.maas > 0 && c.maas < 50, String(c.maas))

  const r = s.rebornYap({ chatJid, now: T + 7_200_000 })
  assert.equal(r.seviye, 1)
  assert.ok(r.yukseldi)
  assert.equal(s.ekonomiDurumu({ chatJid, now: T + 7_200_000 }).kur, 2_000)
  for (let i = 0; i < 5; i++) s.rebornYap({ chatJid, now: T + 8_000_000 + i })
  assert.equal(s.ekonomiDurumu({ chatJid, now: T + 9_000_000 }).kur, COIN_TABAN)
  assert.equal(s.rebornYap({ chatJid, now: T + 9_000_001 }).yukseldi, false)
})

test('rehber: işaretler gerçekten yapılanı gösterir', () => {
  const chatJid = 'rehber@g.us'
  const kim = { chatJid, userJid: 'b@s' }
  assert.equal(yapilanAdimlar(chatJid, 'b@s').size, 0)
  s.claimDaily(kim)
  s.oyunOdulu({ ...kim, amount: 50 })
  s.bankaYatir({ ...kim, miktar: 10 })
  assert.deepEqual([...yapilanAdimlar(chatJid, 'b@s')].sort(), ['banka', 'gunluk', 'oyun'])
  const metin = rehberMetni(yapilanAdimlar(chatJid, 'b@s'))
  assert.match(metin, /3\/5/)
  assert.match(metin, /👉 \*3\./)
  assert.match(rehberMetni(new Set(ADIMLAR.map((a) => a.kod))), /Hepsi tamam/)
})
