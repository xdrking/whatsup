// Faz 114: yönetim panelinden ayarlanan fiyat katları, günlük haklar ve bekleme süreleri.
import { test, afterEach } from 'node:test'
import assert from 'node:assert/strict'

process.env.STATS_DB = ':memory:'
// Eski testler son ekonomi seviyesinin rakamlarını bekler (Faz 140).
process.env.YENI_GRUP_SEVIYE = '4'
process.env.LOG_LEVEL = 'silent'
const { ayarDeger, ayarListesi, ayarOnbellekSil, ayarYaz, AYARLAR, grupAyari, grupBaglaminda, grupBaglaminiAyarla } = await import('../lib/ayarlar.js')
const { getDb } = await import('../lib/db.js')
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
  getDb().prepare("DELETE FROM ayar WHERE anahtar LIKE 'yonetim:%@%'").run()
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
  assert.equal(ayarListesi('sure').length, 5)
  assert.equal(ayarDeger('siberBeklemeSaat'), 6)
  assert.ok(ayarYaz('siberBeklemeSaat', '169').hata)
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

// Faz 115: gruba özel değer.
test('gruba özel değer yalnızca o grupta geçerli, boş değer genele döndürür', () => {
  const a = yeniGrup()
  const b = yeniGrup()
  ayarYaz('hackGunluk', '4')
  assert.equal(ayarYaz('hackGunluk', '9', a).deger, 9)
  assert.equal(ayarDeger('hackGunluk', undefined, a), 9)
  assert.equal(ayarDeger('hackGunluk', undefined, b), 4)
  assert.equal(ayarDeger('hackGunluk'), 4, 'bağlam yoksa genel')
  assert.equal(grupAyari('hackGunluk', a), 9)
  const liste = ayarListesi('hak', a).find((x) => x.anahtar === 'hackGunluk')
  assert.deepEqual([liste.deger, liste.genel, liste.ozel], [9, 4, 9])

  assert.ok(ayarYaz('hackGunluk', '999', a).hata, 'sınır gruba da işler')
  assert.ok(ayarYaz('uyariBot', '0', a).hata, 'uyarılar gruba özel olmaz')
  assert.equal(ayarYaz('hackGunluk', '', a).deger, null)
  assert.equal(ayarDeger('hackGunluk', undefined, a), 4)
  assert.ok(ayarYaz('hackGunluk', '', '').hata, 'genelde boş değer yazılmaz')
})

test('bağlamdaki grup ayarı okur, özel sohbet grubu sonradan bulabilir', async () => {
  const a = yeniGrup()
  ayarYaz('wordleHak', '7', a)
  assert.equal(grupBaglaminda(a, () => ayarDeger('wordleHak')), 7)
  assert.equal(grupBaglaminda('', () => ayarDeger('wordleHak')), 3)
  const deger = await grupBaglaminda('', async () => {
    await new Promise((r) => setTimeout(r, 1))
    grupBaglaminiAyarla(a)
    await new Promise((r) => setTimeout(r, 1))
    return ayarDeger('wordleHak')
  })
  assert.equal(deger, 7)
  grupBaglaminiAyarla(a)
  assert.equal(ayarDeger('wordleHak'), 3, 'bağlam dışında ayarlamak sızmaz')
})

test('para yazan fonksiyon grubun değerini bağlamsız da kullanır', () => {
  const a = yeniGrup()
  const b = yeniGrup()
  for (const chatJid of [a, b]) coinAyarla({ chatJid, userJid: 'a@s', adet: 100 })
  const urun = COIN_URUNLERI.find((u) => u.soygunHakki)
  ayarYaz('coinMarketFiyatKati', '300', a)
  assert.equal(coinMarketAl({ chatJid: a, userJid: 'a@s', urun, now: T }).fiyat, urun.fiyat * 3)
  assert.equal(coinMarketAl({ chatJid: b, userJid: 'a@s', urun, now: T }).fiyat, urun.fiyat)
  ayarYaz('sulymarketFiyatKati', '200', b)
  assert.equal(sulyMarketKati({ chatJid: b }), 2)
  assert.equal(sulyMarketKati({ chatJid: a }), 1)
})
