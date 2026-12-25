// Coin ve mülkle kumar (Faz 106): ayrıştırma, coin ve mülk bahsi, panel motoru. Veritabanı bellekte.
import { test } from 'node:test'
import assert from 'node:assert/strict'

process.env.LOG_LEVEL = 'silent'
process.env.STATS_DB = ':memory:'
// Eski testler son ekonomi seviyesinin rakamlarını bekler (Faz 140).
process.env.YENI_GRUP_SEVIYE = '4'

const { getDb } = await import('../lib/db.js')
const { varlikAyir } = await import('../lib/kumar.js')
const { MULKLER } = await import('../lib/mulk.js')
const { botHesabiniTani, coinAyarla, coinDurumu, getStats, mulkAl, mulkListesi, varlikBahsi } = await import('../lib/stats.js')
const { kumarMotoru } = await import('../panel/kumar.js')
const { oyunSayfasi } = await import('../panel/oyunSayfalari.js')

const BOT = 'bot@s.whatsapp.net'
botHesabiniTani({ id: BOT })
getDb().prepare("INSERT OR REPLACE INTO ayar (anahtar, deger) VALUES ('bot_jid', ?)").run(BOT)
const ev = MULKLER.find((m) => m.kod === 'ev')
const kazan = (carpan) => () => ({ carpan })

test('varlık argümanlardan ayrılır, kalan komuta gider', () => {
  assert.deepEqual(varlikAyir(['5', 'coin', 'kırmızı']), { varlik: { tur: 'coin', adet: '5' }, kalan: ['kırmızı'] })
  assert.deepEqual(varlikAyir(['coin', '5', '17']), { varlik: { tur: 'coin', adet: '5' }, kalan: ['17'] })
  assert.deepEqual(varlikAyir(['hepsi', 'coin']).varlik, { tur: 'coin', adet: 'hepsi' })
  assert.equal(varlikAyir(['ev', 'siyah']).varlik.mulk.kod, 'ev')
  assert.deepEqual(varlikAyir(['ev', 'siyah']).kalan, ['siyah'])
  assert.equal(varlikAyir(['efsane', 'dükkan']).varlik.mulk.kod, 'dukkan_efsane')
  assert.deepEqual(varlikAyir(['100', 'tura']), { varlik: null, kalan: ['100', 'tura'] })
})

test('coin bahsi: kazanç bottan, kayıp bota; bot yetmezse basılır', () => {
  const chatJid = 'v1@g.us'
  coinAyarla({ chatJid, userJid: 'a@s', adet: 10 })
  coinAyarla({ chatJid, userJid: BOT, adet: 3 })

  const k = varlikBahsi({ chatJid, userJid: 'a@s', tur: 'coin', adet: 4, cevir: kazan(2.5), oyun: 'slot' })
  assert.equal(k.fark, 6)
  assert.equal(coinDurumu(chatJid, 'a@s').bakiye, 16)
  assert.equal(coinDurumu(chatJid, BOT).bakiye, 0)

  const y = varlikBahsi({ chatJid, userJid: 'a@s', tur: 'coin', adet: 6, cevir: kazan(0), oyun: 'slot' })
  assert.equal(y.fark, -6)
  assert.equal(coinDurumu(chatJid, 'a@s').bakiye, 10)
  assert.equal(coinDurumu(chatJid, BOT).bakiye, 6)

  assert.equal(varlikBahsi({ chatJid, userJid: 'a@s', tur: 'coin', adet: 11, cevir: kazan(2), oyun: 'slot' }).yetersiz, true)
})

test('mülk bahsi: kazanınca mülk kalır ve coin gelir, kaybedince mülk bota geçer', () => {
  const chatJid = 'v2@g.us'
  coinAyarla({ chatJid, userJid: 'a@s', adet: ev.fiyat * 2 })
  mulkAl({ chatJid, userJid: 'a@s', mulk: ev })
  mulkAl({ chatJid, userJid: 'a@s', mulk: ev })
  assert.equal(coinDurumu(chatJid, 'a@s').bakiye, 0)

  const k = varlikBahsi({ chatJid, userJid: 'a@s', tur: 'mulk', mulk: ev, cevir: kazan(2), oyun: 'rulet' })
  assert.equal(k.kaybetti, false)
  assert.equal(k.coin, ev.fiyat)
  assert.equal(mulkListesi(chatJid, 'a@s')[0].adet, 2)

  const y = varlikBahsi({ chatJid, userJid: 'a@s', tur: 'mulk', mulk: ev, cevir: kazan(0.5), oyun: 'plinko' })
  assert.equal(y.kaybetti, true)
  assert.equal(y.coin, Math.floor(ev.fiyat / 2))
  assert.equal(mulkListesi(chatJid, 'a@s')[0].adet, 1)
  assert.equal(mulkListesi(chatJid, BOT)[0].adet, 1)

  assert.equal(varlikBahsi({ chatJid, userJid: 'b@s', tur: 'mulk', mulk: ev, cevir: kazan(2), oyun: 'slot' }).yok, true)
})

test('panel: coin ve mülkle tek adımlı oyun, XP değişmez; seçim formda çıkar', () => {
  const chatJid = 'v3@g.us'
  getDb().prepare('INSERT INTO stats (chat_jid, user_jid, messages, stickers, voices, xp, last_seen) VALUES (?, ?, 0, 0, 0, 0, 1)').run(chatJid, 'p@s')
  coinAyarla({ chatJid, userJid: 'p@s', adet: 50 })
  mulkAl({ chatJid, userJid: 'p@s', mulk: ev })
  let simdi = 1_000_000
  const m = kumarMotoru({ saat: () => simdi })
  const kim = { chat: chatJid, user: 'p@s' }

  // XP'si olmayan coinle oynar (500 XP şartı yok).
  m.tekOyna(kim, { oyun: 'slot', miktar: '5', para: 'coin' })
  let d = m.durum(kim)
  assert.equal(d.sonuc.hata, undefined)
  assert.equal(d.sonuc.varlik.tur, 'coin')
  assert.equal(getStats(chatJid, 'p@s').xp, 0)
  assert.equal(coinDurumu(chatJid, 'p@s').bakiye, d.sonuc.varlik.bakiye)

  simdi += 1000
  m.tekOyna(kim, { oyun: 'bahis', secim: 'yazı', para: 'ev' })
  d = m.durum(kim)
  assert.equal(d.sonuc.varlik.tur, 'mulk')
  const html = String(oyunSayfasi({ chat: chatJid, oyun: 'bahis', cokGrup: false, durum: d }))
  assert.match(html, /name="para"/)

  simdi += 1000
  m.tekOyna(kim, { oyun: 'şeker', miktar: '1', secim: 'bonus', para: 'villa' })
  assert.match(m.durum(kim).sonuc.hata, /Böyle bir mülk yok|mülkle alınmaz|sende yok/)

  simdi += 1000
  m.tekOyna(kim, { oyun: 'slot', miktar: '999', para: 'coin' })
  assert.match(m.durum(kim).sonuc.hata, /coin/)
})

test('panel: Yıldırım coin bonusu bakiyeye tam yazılır; mayın coinle oynanır; biten coinde seçim kalır', () => {
  const chatJid = 'v4@g.us'
  getDb().prepare('INSERT INTO stats (chat_jid, user_jid, messages, stickers, voices, xp, last_seen) VALUES (?, ?, 0, 0, 0, 1000000, 1)').run(chatJid, 'y@s')
  coinAyarla({ chatJid, userJid: 'y@s', adet: 1_000_000 })
  let simdi = 2_000_000
  const m = kumarMotoru({ saat: () => simdi })
  const kim = { chat: chatJid, user: 'y@s' }

  // Kazanç, bonus dahil, coin bakiyesine oynanan adet × çarpan olarak girer; XP değişmez.
  for (let i = 0; i < 60; i++) {
    simdi += 1000
    const once = coinDurumu(chatJid, 'y@s').bakiye
    m.tekOyna(kim, { oyun: 'yıldırım', miktar: '10', secim: i % 6 === 0 ? 'bonus' : '', para: 'coin' })
    const { varlik } = m.durum(kim).sonuc
    assert.equal(coinDurumu(chatJid, 'y@s').bakiye - once, Math.floor(varlik.adet * varlik.sonuc.carpan) - varlik.adet)
  }
  assert.equal(getStats(chatJid, 'y@s').xp, 1000000)

  // Mayın coinle açılır (Faz 108): bahis coinden düşer, kazanç coine girer, XP değişmez.
  simdi += 1000
  const coinOnce = coinDurumu(chatJid, 'y@s').bakiye
  const xpOnce = getStats(chatJid, 'y@s').xp
  m.basla(kim, { oyun: 'mayın', miktar: '100', para: 'coin' })
  let d = m.durum(kim)
  assert.equal(d.el.birim, 'coin')
  assert.equal(coinDurumu(chatJid, 'y@s').bakiye, coinOnce - 100)
  assert.match(String(oyunSayfasi({ chat: chatJid, oyun: 'mayın', cokGrup: false, durum: d })), /100 coin/)
  // durum() sonucu bir kez verir: el kapanınca dönen sonuç saklanır.
  for (let kutu = 1; d.el && kutu <= 3; kutu++) { simdi += 1000; m.hamle(kim, { hamle: String(kutu) }); d = m.durum(kim) }
  if (d.el) { simdi += 1000; m.hamle(kim, { hamle: 'çek' }); d = m.durum(kim) }
  assert.equal(d.sonuc.birim, 'coin')
  assert.equal(coinDurumu(chatJid, 'y@s').bakiye, coinOnce + d.sonuc.fark)
  assert.equal(d.sonuc.xp, coinDurumu(chatJid, 'y@s').bakiye)
  assert.equal(getStats(chatJid, 'y@s').xp, xpOnce)
  const sayfa = String(oyunSayfasi({ chat: chatJid, oyun: 'mayın', cokGrup: false, durum: d }))
  assert.match(sayfa, /<option value="coin" selected>/)

  // Mülk çok adımlı oyunda, coin Şeker Zinciri'nde geçmez.
  simdi += 1000
  m.basla(kim, { oyun: 'kule', miktar: '1', secim: 'kolay', para: 'villa' })
  assert.match(m.durum(kim).sonuc.hata, /Mülkle/)
  simdi += 1000
  m.basla(kim, { oyun: 'zincir', miktar: '100', secim: '20', para: 'coin' })
  assert.match(m.durum(kim).sonuc.hata, /yalnızca XP/)
  assert.equal(m.durum(kim).el, null)

  // Coin bitince seçim kaybolmaz: otomatik çevirme XP'ye kaymasın, "coinin yok" deyip dursun.
  coinAyarla({ chatJid, userJid: 'y@s', adet: -10_000_000 })
  simdi += 1000
  m.tekOyna(kim, { oyun: 'yıldırım', miktar: '10', para: 'coin' })
  d = m.durum(kim)
  assert.match(String(oyunSayfasi({ chat: chatJid, oyun: 'yıldırım', cokGrup: false, durum: d })), /<option value="coin" selected>/)
})
