// Faz 109: mülk bakımı, isim rengi ve rozet, çete üssü, haftalık müzayede.
import { test } from 'node:test'
import assert from 'node:assert/strict'

process.env.LOG_LEVEL = 'silent'
process.env.STATS_DB = ':memory:'
// Eski testler son ekonomi seviyesinin rakamlarını bekler (Faz 140).
process.env.YENI_GRUP_SEVIYE = '4'

const { getDb } = await import('../lib/db.js')
const {
  bakimDurumu, bakimOde, botHesabiniTani, coinAyarla, coinDurumu, ceteDurumu, ceteKur, kiraTopla, marketDurumu, mulkAl, mulkDurumu,
  muzayedeDurumu, muzayedeTeklif, rozetOku, susAl, susDurumu, susTak, usYukselt,
} = await import('../lib/stats.js')
const { mulkBul } = await import('../lib/mulk.js')
const { asgariTeklif, BAKIM_AZAMI_GUN, bakimUcreti, ganimetYuzdesi, haftaninLotu, MUZAYEDE_ACILIS, US_SEVIYELERI, usGucu } = await import('../lib/prestij.js')
const { uyeler } = await import('../lib/sosyal.js')
const { adi } = await import('../panel/sosyalSayfalar.js')
const { haftaAnahtari } = await import('../lib/sezon.js')

const SAAT = 3_600_000
const GUN = 24 * SAAT
const T = new Date('2026-06-10T12:00:00+03:00').getTime()
const BOT = '905550000000@s.whatsapp.net'
botHesabiniTani({ id: BOT })

const uyeEkle = (chat, user, xp = 1_000_000_000) => getDb().prepare('INSERT OR REPLACE INTO stats (chat_jid, user_jid, messages, stickers, voices, xp, last_seen) VALUES (?, ?, 1, 0, 0, ?, 1)').run(chat, user, xp)

test('bakım ücreti büyük mülklerde fiyatın %2si, küçüklerde yok', () => {
  assert.equal(bakimUcreti(mulkBul('ev')), 0)
  assert.equal(bakimUcreti(mulkBul('yat')), 8)
  assert.equal(bakimUcreti(mulkBul('uzay')), 200)
})

test('bakım: ilk gün bedava, bitince kira durur, ödeyince sürer, en çok 7 gün', () => {
  const chat = 'b@g.us'
  const user = 'b@s'
  uyeEkle(chat, user)
  coinAyarla({ chatJid: chat, userJid: user, adet: 1000 })
  assert.ok(mulkAl({ chatJid: chat, userJid: user, mulk: mulkBul('yat'), now: T }).adet)
  assert.equal(coinDurumu(chat, user).bakiye, 600)
  const d = bakimDurumu({ chatJid: chat, userJid: user, now: T })
  assert.equal(d.gunluk, 8)
  assert.equal(d.bitis, T + GUN)

  // 10 saat sonra kira birikmiş; bakım 24 saatte biter, 30. saatte kira 24 saatte kalmış olmalı (bakım sonrası saatler yanar).
  const k10 = mulkDurumu({ chatJid: chat, userJid: user, now: T + 10 * SAAT })[0].kira
  assert.ok(k10 > 0)
  kiraTopla({ chatJid: chat, userJid: user, now: T + 20 * SAAT })
  // 20-24. saatlerin kirası toplanır; bakım 24. saatte bittiği için 40. saate kadar yeni kira birikmez.
  assert.ok(kiraTopla({ chatJid: chat, userJid: user, now: T + 30 * SAAT }).kira > 0)
  assert.equal(mulkDurumu({ chatJid: chat, userJid: user, now: T + 40 * SAAT })[0].kira, 0)

  // Ödeme bakımsız geçen saatleri geri getirmez: kira 40. saatten sonra yeniden birikir.
  const s = bakimOde({ chatJid: chat, userJid: user, gun: 3, now: T + 40 * SAAT })
  assert.equal(s.gun, 3)
  assert.equal(s.ucret, 24)
  assert.equal(coinDurumu(chat, user).bakiye, 576)
  assert.equal(mulkDurumu({ chatJid: chat, userJid: user, now: T + 40 * SAAT })[0].kira, 0)
  assert.ok(mulkDurumu({ chatJid: chat, userJid: user, now: T + 45 * SAAT })[0].kira > 0)

  const fazla = bakimOde({ chatJid: chat, userJid: user, gun: 30, now: T + 40 * SAAT })
  assert.equal(fazla.gun, BAKIM_AZAMI_GUN - 3)
  assert.ok(bakimOde({ chatJid: chat, userJid: user, gun: 1, now: T + 40 * SAAT }).dolu)

  uyeEkle(chat, 'kucuk@s')
  assert.ok(bakimOde({ chatJid: chat, userJid: 'kucuk@s', now: T }).gerekYok)
})

test('süs: alınır, takılır, çıkarılır; panel adı rozetli ve renkli', () => {
  const chat = 's@g.us'
  const user = 's@s'
  uyeEkle(chat, user)
  coinAyarla({ chatJid: chat, userJid: user, adet: 1000 })
  assert.ok(susAl({ chatJid: chat, userJid: user, tur: 'rozet', ad: 'yok' }).yok)
  assert.equal(susAl({ chatJid: chat, userJid: user, tur: 'rozet', ad: 'taç' }).bakiye, 500)
  assert.ok(susAl({ chatJid: chat, userJid: user, tur: 'rozet', ad: '👑' }).zatenVar)
  assert.ok(susAl({ chatJid: chat, userJid: user, tur: 'renk', ad: 'gökkuşağı' }).yetersiz)
  susAl({ chatJid: chat, userJid: user, tur: 'renk', ad: 'safir' })
  assert.equal(rozetOku(chat, user), '👑')
  const u = uyeler(chat).find((x) => x.jid === user)
  assert.equal(u.renk, 'safir')
  assert.match(adi({ ...u, ad: 'Ali' }), /Ali 👑/)

  assert.ok(susTak({ chatJid: chat, userJid: user, tur: 'renk', ad: 'altın' }).sahipDegil)
  susTak({ chatJid: chat, userJid: user, tur: 'rozet' })
  assert.equal(susDurumu(chat, user).rozet, '')
  susTak({ chatJid: chat, userJid: user, tur: 'rozet', ad: 'tac' })
  assert.equal(susDurumu(chat, user).rozet, 'tac')
})

test('çete üssü: coinle yükselir, güce eklenir, savunan kasadan az kaptırır', () => {
  const chat = 'c@g.us'
  uyeEkle(chat, 'l@s')
  ceteKur({ chatJid: chat, userJid: 'l@s', ad: 'Kurtlar', anahtar: 'kurtlar', now: T })
  assert.ok(usYukselt({ chatJid: chat, userJid: 'yok@s' }).ceteYok)
  assert.ok(usYukselt({ chatJid: chat, userJid: 'l@s' }).yetersiz)
  coinAyarla({ chatJid: chat, userJid: 'l@s', adet: 100_000 })
  let odenen = 0
  for (const u of US_SEVIYELERI) {
    const s = usYukselt({ chatJid: chat, userJid: 'l@s' })
    assert.equal(s.seviye, u.seviye)
    assert.ok(s.fiyat >= u.fiyat, 'coin fiyat katı tabanın altına inmez')
    odenen += s.fiyat
  }
  assert.ok(usYukselt({ chatJid: chat, userJid: 'l@s' }).tavan)
  assert.equal(coinDurumu(chat, 'l@s').bakiye, 100_000 - odenen)
  const d = ceteDurumu({ chatJid: chat, userJid: 'l@s', now: T })
  assert.equal(d.us, 5)
  assert.equal(ganimetYuzdesi(20, 5), 10)
  assert.equal(usGucu(5), 100)
})

test('müzayede: geçilen iade edilir, kendi teklifini artıran farkı öder, hafta bitince unvan verilir', () => {
  const chat = 'm@g.us'
  for (const u of ['a@s', 'b@s']) { uyeEkle(chat, u); coinAyarla({ chatJid: chat, userJid: u, adet: 500 }) }
  assert.ok(muzayedeTeklif({ chatJid: chat, userJid: 'a@s', teklif: MUZAYEDE_ACILIS - 1, now: T }).dusuk)
  assert.equal(muzayedeTeklif({ chatJid: chat, userJid: 'a@s', teklif: 100, now: T }).bakiye, 400)
  assert.equal(muzayedeTeklif({ chatJid: chat, userJid: 'b@s', teklif: 105, now: T }).asgari, asgariTeklif(100))
  const b = muzayedeTeklif({ chatJid: chat, userJid: 'b@s', teklif: 200, now: T })
  assert.equal(b.gecilen, 'a@s')
  assert.equal(coinDurumu(chat, 'a@s').bakiye, 500)
  assert.equal(muzayedeTeklif({ chatJid: chat, userJid: 'b@s', teklif: 300, now: T }).bakiye, 200)
  assert.equal(muzayedeTeklif({ chatJid: chat, userJid: 'a@s', teklif: 2000, now: T }).gereken, 2000)

  const d = muzayedeDurumu({ chatJid: chat, now: T })
  assert.deepEqual(d.enYuksek, { user: 'b@s', teklif: 300 })
  const lot = haftaninLotu(chat, haftaAnahtari(new Date(T)))
  const sonra = muzayedeDurumu({ chatJid: chat, now: T + 7 * GUN })
  assert.equal(sonra.kapanan.length, 1)
  assert.equal(marketDurumu(chat, 'b@s', T + 7 * GUN).unvan, lot.unvan)
  assert.equal(coinDurumu(chat, 'b@s').bakiye, 200)
  assert.equal(muzayedeDurumu({ chatJid: chat, now: T + 7 * GUN }).kapanan.length, 0)
  assert.equal(sonra.enYuksek, null)
})

test('coin fiyat katı: coin servetiyle karekök büyür, bot sayılmaz, tabanın altına inmez', async () => {
  const { coinKati, katliCoin } = await import('../lib/coin.js')
  assert.equal(coinKati([]), 1)
  assert.equal(coinKati([500]), 1)
  assert.equal(coinKati([150_000]), 12.2, 'tek başına 150 bin coin')
  assert.equal(coinKati(Array(10).fill(10_000)), 10)
  assert.equal(katliCoin(15, 12.2), 183)

  const chat = 'k@g.us'
  uyeEkle(chat, 'z@s')
  coinAyarla({ chatJid: chat, userJid: 'z@s', adet: 150_000 })
  const ev = mulkBul('ev')
  assert.equal(mulkAl({ chatJid: chat, userJid: 'z@s', mulk: ev, now: T }).fiyat, katliCoin(15, coinKati([150_000])))
})
