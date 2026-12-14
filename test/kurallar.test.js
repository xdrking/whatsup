// Faz 114: yönetim panelinden ayarlanan fiyat katları, günlük haklar ve bekleme süreleri.
import { test, afterEach } from 'node:test'
import assert from 'node:assert/strict'

process.env.STATS_DB = ':memory:'
process.env.LOG_LEVEL = 'silent'
const { ayarDeger, ayarListesi, ayarOnbellekSil, ayarYaz, AYARLAR } = await import('../lib/ayarlar.js')
const { coinAyarla, coinMarketAl, karaborsaDurumu, mulkAl, soygunYap, sulyMarketKati, xpAyarla } = await import('../lib/stats.js')
const { COIN_URUNLERI } = await import('../lib/coin.js')
const { MULKLER } = await import('../lib/mulk.js')
const { hakDurumu } = await import('../lib/cark.js')
const { makamRehberi } = await import('../lib/devlet.js')

const T = new Date('2026-06-10T12:00:00+03:00').getTime()
let sayac = 0
const yeniGrup = () => `1203630299${++sayac}@g.us`

afterEach(() => {
  for (const anahtar of Object.keys(AYARLAR)) ayarYaz(anahtar, String(AYARLAR[anahtar].varsayilan))
  ayarOnbellekSil()
})

test('yeni ayarlar varsayılanda eski sabitlerle aynı, sınır dışı reddedilir', () => {
  assert.equal(ayarDeger('hackGunluk'), 2)
  assert.equal(ayarDeger('soygunGunluk'), 2)
  assert.equal(ayarDeger('carkUcretsiz'), 2)
  assert.equal(ayarDeger('bakanGunluk'), 5)
  assert.equal(ayarDeger('hackKorunmaSaat'), 12)
  assert.equal(ayarDeger('soygunKorunmaSaat'), 6)
  assert.ok(ayarYaz('mulkFiyatKati', '99').hata, 'mülk %100 altına inmez')
  assert.ok(ayarYaz('sulymarketFiyatKati', '49').hata)
  assert.equal(ayarListesi('hak').length, 7)
  assert.equal(ayarListesi('sure').length, 4)
})

test('coin market ve mülk fiyat katı ödenen coini değiştirir', () => {
  const chatJid = yeniGrup()
  coinAyarla({ chatJid, userJid: 'a@s', adet: 100 })
  const urun = COIN_URUNLERI.find((u) => u.soygunHakki)
  ayarYaz('coinMarketFiyatKati', '300')
  const s = coinMarketAl({ chatJid, userJid: 'a@s', urun, now: T })
  assert.equal(s.fiyat, urun.fiyat * 3)

  ayarYaz('mulkFiyatKati', '200')
  const ev = MULKLER.find((m) => m.kod === 'ev')
  const m = mulkAl({ chatJid, userJid: 'a@s', mulk: ev, now: T })
  assert.equal(m.fiyat, ev.fiyat * 2)
})

test('SulyMarket fiyat katı', () => {
  const chatJid = yeniGrup()
  assert.equal(sulyMarketKati({ chatJid }), 1)
  ayarYaz('sulymarketFiyatKati', '250')
  assert.equal(sulyMarketKati({ chatJid }), 2.5)
})

test('günlük soygun ve hack hakkı ayardan okunur', () => {
  const chatJid = yeniGrup()
  ayarYaz('soygunGunluk', '1')
  for (const jid of ['h@s', 'k1@s', 'k2@s']) xpAyarla({ chatJid, userJid: jid, miktar: 10_000, at: T })
  assert.equal(soygunYap({ chatJid, hirsiz: 'h@s', kurban: 'k1@s', sans: () => false, now: T }).engel, undefined)
  assert.equal(soygunYap({ chatJid, hirsiz: 'h@s', kurban: 'k2@s', sans: () => false, now: T }).engel, 'hak')

  ayarYaz('hackGunluk', '7')
  assert.equal(karaborsaDurumu({ chatJid, userJid: 'h@s', now: T }).hackHakki, 7)
})

test('çark ücretsiz hakkı ve makam rehberi ayarla değişir', () => {
  assert.equal(hakDurumu(null, T, 5).kalan, 5)
  assert.match(makamRehberi('adalet', { bakan: 9, hazine: 3 }), /Günde 9 kez/)
  assert.match(makamRehberi('başkan', { bakan: 9, hazine: 3 }), /en çok 3 kişi/)
})
