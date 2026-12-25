// Roket (Faz 138): ortak canlı crash turu. Veritabanı bellekte, saat elle verilir.
import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'

process.env.STATS_DB = ':memory:'
// Eski testler son ekonomi seviyesinin rakamlarını bekler (Faz 140).
process.env.YENI_GRUP_SEVIYE = '4'
process.env.LOG_LEVEL = 'silent'

const { getDb } = await import('../lib/db.js')
const { botHesabiniTani, rebornYap } = await import('../lib/stats.js')
const R = await import('../lib/roket.js')
const { roketTuru, sonucMetni } = await import('../lib/roketBot.js')
const { roketIslem, roketPaketi } = await import('../panel/roketSayfasi.js')
const { CRASH_UZAY } = await import('../lib/kumar.js')
const { setMuted } = await import('../lib/mute.js')

const G = 'g@g.us'
const BOT = 'bot@s.whatsapp.net'
const db = getDb()
botHesabiniTani({ id: BOT })
const T0 = 1_800_000_000_000
const xp = (u) => db.prepare('SELECT xp FROM stats WHERE chat_jid = ? AND user_jid = ?').get(G, u)?.xp
// crashNoktasi: 0.96 / ((n+1)/UZAY). Bu zar roketi istenen noktada patlatır.
const patlama = (x) => () => Math.floor((0.96 / x) * CRASH_UZAY) - 1
const bin = (u, now, ek = {}) => R.roketBin({ chatJid: G, userJid: u, miktar: 1000, kaynak: 'wa', now, rnd: patlama(5), ...ek })

beforeEach(() => {
  db.exec('DELETE FROM roket_tur; DELETE FROM roket_bilet; DELETE FROM kumar_gun; DELETE FROM kumar_oyun; DELETE FROM stats')
  const ekle = db.prepare('INSERT INTO stats (chat_jid, user_jid, xp, last_seen) VALUES (?, ?, ?, 1)')
  // Zengin üye günlük kumar tavanını (piyasanın yarısı) testin dışında tutar.
  for (const [u, x] of [['a@s', 10_000], ['b@s', 10_000], ['c@s', 10_000], ['zengin@s', 1e9], [BOT, 1e9]]) ekle.run(G, u, x)
})

test('çarpan saatten çıkar, süre ile tersidir', () => {
  assert.equal(R.carpanAni(-5), 1)
  assert.equal(R.carpanAni(0), 1)
  for (const x of [1.5, 2, 10, 999]) {
    assert.ok(R.carpanAni(R.carpanSuresi(x) + 1) >= x)
    assert.ok(R.carpanAni(R.carpanSuresi(x) - 200) < x)
  }
  assert.equal(R.carpanAni(1e9), R.ELLE)
  assert.equal(R.roketNoktasi(() => 0), R.ELLE)
})

test('ortak tur: hedefli kendiliğinden, elle çeken o anda, çekmeyen yanar', () => {
  const a = bin('a@s', T0, { hedef: 2 })
  assert.equal(a.acti, true)
  assert.equal(a.kalkis, T0 + R.LOBI_MS)
  assert.equal(xp('a@s'), 9000)
  assert.equal(bin('b@s', T0 + 1000, { kaynak: 'panel' }).kisi, 2)
  bin('c@s', T0 + 2000)
  assert.ok(bin('a@s', T0 + 3000).zaten, 'tur başına bir bilet')
  assert.equal(xp('a@s'), 9000)
  assert.ok(R.roketCek({ chatJid: G, userJid: 'b@s', now: T0 + 5000 }).yerde > 0)

  const kalkis = T0 + R.LOBI_MS
  assert.ok(bin('zengin@s', kalkis + 10).ucusta)
  assert.ok(R.roketCek({ chatJid: G, userJid: 'b@s', now: kalkis + 1 }).erken)
  const uc = kalkis + Math.ceil(R.carpanSuresi(3)) + 1
  const b = R.roketCek({ chatJid: G, userJid: 'b@s', now: uc })
  assert.equal(b.cekis, 3)
  assert.equal(b.fark, 2000)
  assert.equal(xp('b@s'), 12_000)
  assert.equal(R.roketCek({ chatJid: G, userJid: 'b@s', now: uc + 5 }).once.cekis, 3, 'ikinci çekiş para vermez')
  assert.equal(xp('b@s'), 12_000)
  R.roketIlerlet(G, uc)
  assert.equal(xp('a@s'), 11_000, 'hedef 2x kendiliğinden')

  const ucarken = R.roketDurumu(G, uc)
  assert.equal(ucarken.faz, 'ucus')
  assert.equal(ucarken.nokta, null, 'patlama noktası uçarken verilmez')
  assert.ok(!JSON.stringify(roketPaketi({ chat: G, user: 'c@s' }, uc)).includes('"nokta":5'))

  const son = kalkis + Math.ceil(R.carpanSuresi(5)) + 1
  assert.equal(R.roketCek({ chatJid: G, userJid: 'c@s', now: son }).once.durum, 'yandi', 'geç çekiş yanar')
  R.roketIlerlet(G, son + 10)
  assert.equal(xp('c@s'), 9000)
  const biten = R.roketDurumu(G, son + 10)
  assert.equal(biten.faz, 'bitti')
  assert.equal(biten.nokta, 5)
  assert.deepEqual(biten.gecmis, [5])
  // Karneye herkes bir kez yazılır.
  assert.deepEqual(db.prepare("SELECT user_jid, won, lost, games FROM kumar_oyun WHERE oyun = 'roket' ORDER BY user_jid").all(), [
    { user_jid: 'a@s', won: 1000, lost: 0, games: 1 }, { user_jid: 'b@s', won: 2000, lost: 0, games: 1 }, { user_jid: 'c@s', won: 0, lost: 1000, games: 1 },
  ])
  assert.ok(bin('c@s', son + 100).acti, 'bitince yeni tur açılır')
})

test('kimse bakmasa da hedefine varan sonradan ödenir, yetersiz XP tur açmaz', () => {
  assert.equal(R.roketBin({ chatJid: G, userJid: 'a@s', miktar: 99_999, kaynak: 'wa', now: T0 }).yetersiz, true)
  assert.equal(R.roketDurumu(G, T0).faz, 'bos')
  bin('a@s', T0, { hedef: 5 })
  R.roketIlerlet(G, T0 + 86_400_000)
  assert.equal(xp('a@s'), 14_000, 'hedef patlama noktasına eşitse tutar')
  assert.ok(R.roketCek({ chatJid: G, userJid: 'a@s', now: T0 + 86_400_000 }).yok, 'eski tur için "geç kaldın" denmez')
})

test('erken kaldırma yalnızca açanındır', () => {
  bin('a@s', T0)
  assert.equal(R.roketKaldir({ chatJid: G, userJid: 'b@s', now: T0 + 1000 }), false)
  assert.equal(R.roketKaldir({ chatJid: G, userJid: 'a@s', now: T0 + 1000 }), true)
  assert.equal(R.roketDurumu(G, T0 + 1000).kalkis, T0 + 1000 + R.ERKEN_MS)
  assert.equal(R.roketKaldir({ chatJid: G, userJid: 'a@s', now: T0 + 2000 }), false, 'geri sayım uzatılamaz')
})

test('beklenen dönüş: her hedefte ~%96', () => {
  for (const hedef of [1.5, 2, 10, 100]) {
    let tutan = 0
    for (let i = 0; i < CRASH_UZAY; i += 53) if (R.roketNoktasi(() => i) >= hedef) tutan += 1
    const donus = (tutan / Math.ceil(CRASH_UZAY / 53)) * hedef
    assert.ok(donus > 0.93 && donus < 0.98, `${hedef}x: ${donus}`)
  }
})

test('bot haberleri: WhatsApp turu kalkış ve sonuç yazar, panel turu 10 dakikada bir duyurulur', async () => {
  const giden = []
  const sock = { user: { id: BOT }, sendMessage: async (_c, m) => giden.push(m.text) }
  bin('a@s', T0)
  await roketTuru(sock, T0 + 1000)
  assert.equal(giden.length, 0, 'açılışı komutun yanıtı duyurur')
  await roketTuru(sock, T0 + R.LOBI_MS + 100)
  await roketTuru(sock, T0 + R.LOBI_MS + 1100)
  assert.equal(giden.length, 1)
  assert.match(giden[0], /Kalktı/)
  let son = T0 + R.LOBI_MS + Math.ceil(R.carpanSuresi(5)) + 10
  await roketTuru(sock, son)
  await roketTuru(sock, son + 1000)
  assert.equal(giden.length, 2)
  assert.match(giden[1], /5,00x'TE PATLADI/)
  assert.match(giden[1], /yandı/)

  giden.length = 0
  for (let i = 0; i < 3; i += 1) {
    const ac = son + 5000
    bin('b@s', ac, { kaynak: 'panel', hedef: 2 })
    await roketTuru(sock, ac + 1000)
    son = ac + R.LOBI_MS + Math.ceil(R.carpanSuresi(5)) + 10
    await roketTuru(sock, ac + R.LOBI_MS + 100)
    await roketTuru(sock, son)
  }
  assert.equal(giden.length, 2, 'üç panel turunda bir açılış, bir sonuç')
  assert.match(giden[0], /ROKET KALKIYOR/)

  setMuted(G, true)
  giden.length = 0
  bin('a@s', son + 5000)
  await roketTuru(sock, son + 5000 + R.LOBI_MS + 100_000)
  assert.equal(giden.length, 0, 'susturulmuş gruba yazılmaz')
  setMuted(G, false)
})

test('panel: form, çekiş ve kaçırılmış ad', () => {
  db.prepare("INSERT OR REPLACE INTO isimler (user_jid, ad, guncelleme) VALUES ('a@s', '<script>x', 1)").run()
  const kim = { chat: G, user: 'a@s' }
  assert.ok(roketIslem(kim, { islem: 'bin', miktar: 'abc', hedef: '' }))
  assert.ok(roketIslem(kim, { islem: 'bin', miktar: '1000', hedef: '0,5' }))
  assert.equal(roketIslem(kim, { islem: 'bin', miktar: '1000', hedef: '2,5' }), '')
  const p = roketPaketi(kim)
  assert.equal(p.faz, 'lobi')
  assert.equal(p.miktar, 1000)
  assert.ok(p.kumanda.includes('kaldir') && p.kumanda.includes('2,50x'))
  assert.ok(p.yolcular.includes('&lt;script') && !p.yolcular.includes('<script'))
  assert.ok(roketIslem(kim, { islem: 'cek', miktar: '', hedef: '' }))
  assert.ok(sonucMetni({ nokta: 2, biletler: [{ user_jid: 'a@s', durum: 'yandi', cekis: 0, fark: -5, ek: '' }] }).includes('-5'))
})

test('reborn turu ve biletleri siler', () => {
  bin('a@s', T0)
  assert.ok(rebornYap({ chatJid: G, now: T0 + 1000 }))
  assert.equal(R.roketDurumu(G, T0 + 1000).faz, 'bos')
})
