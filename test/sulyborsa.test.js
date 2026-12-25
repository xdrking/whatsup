// Hızlı büyüyen ekonomide Suly borsası ve SulyMarket: gün içinde para katlanınca SulyMarket katı
// (ve NFT fiyatları) patlamamalı, NFT bozmak ödenenin yarısını vermeli.
import { test } from 'node:test'
import assert from 'node:assert/strict'

process.env.LOG_LEVEL = 'silent'
process.env.STATS_DB = ':memory:'
// Eski testler son ekonomi seviyesinin rakamlarını bekler (Faz 140).
process.env.YENI_GRUP_SEVIYE = '4'

const { getDb } = await import('../lib/db.js')
const { botHesabiniTani, sulyMarketKati, kriptoAl, kriptoDurumu, nftAl, nftBoz } = await import('../lib/stats.js')
const { BIRIM, sulyFiyati } = await import('../lib/kripto.js')
const { REFERANS_KUR } = await import('../lib/coin.js')
const { nftBul, NFT_GERI_ALIM } = await import('../lib/nft.js')

const GRUP = 'g1@g.us'
const BOT = 'bot@s.whatsapp.net'
const UYE = 8
const USD = 100_000
const ACILIS = 8e12
const now = Date.now()
const gun = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Istanbul' }).format(new Date(now))
const db = getDb()

db.exec(`
  INSERT INTO ayar (anahtar, deger) VALUES ('bot_jid', '${BOT}');
  INSERT INTO kripto_fiyat (sembol, usd, zaman) VALUES ('BTC', ${USD}, ${now});
  INSERT INTO faiz (chat_jid, oran) VALUES ('${GRUP}', 0);
`)
botHesabiniTani({ id: BOT })

/** Günü ACILIS piyasasıyla açıp üyelere toplam `ACILIS × carpan` dağıtır: gün içinde para `carpan` katına çıkmış olur. */
function ekonomi(carpan) {
  db.exec(`DELETE FROM stats; DELETE FROM ekonomi; DELETE FROM kripto; DELETE FROM nft;
    INSERT INTO ekonomi (chat_jid, day, arz, kur) VALUES ('${GRUP}', '${gun}', ${ACILIS}, ${ACILIS / 100});`)
  const yaz = db.prepare('INSERT INTO stats (chat_jid, user_jid, messages, stickers, voices, xp, last_seen) VALUES (?, ?, 1, 0, 0, ?, 1)')
  for (let i = 0; i < UYE; i++) yaz.run(GRUP, `${i}@lid`, (ACILIS * carpan) / UYE)
}

test('gün içinde para 64 katına çıksa da SulyMarket katı yerinde kalır', () => {
  const katlar = [1, 4, 16, 64].map((carpan) => {
    ekonomi(carpan)
    return sulyMarketKati({ chatJid: GRUP, now })
  })
  assert.deepEqual(katlar, [katlar[0], katlar[0], katlar[0], katlar[0]], `katlar: ${katlar.join(', ')}`)
})

test('Suly alış fiyatı kurla büyür ama coin karşılığı aynı kalır', () => {
  const coinCinsinden = [1, 64].map((carpan) => {
    ekonomi(carpan)
    const { alisKur } = kriptoDurumu({ chatJid: GRUP, userJid: '0@lid', now })
    return sulyFiyati(USD, alisKur) / alisKur
  })
  assert.equal(coinCinsinden[0], coinCinsinden[1])
  assert.equal(coinCinsinden[0], USD / REFERANS_KUR)
})

test('büyümeden sonra Suly alınır, NFT taban fiyattan satılır ve yarısına bozulur', () => {
  ekonomi(64)
  const al = kriptoAl({ chatJid: GRUP, userJid: '0@lid', birim: 100 * BIRIM, usd: USD, now })
  assert.ok(al?.birim >= 100 * BIRIM, 'XP yetmeli')

  const nft = nftBul(11)
  const satin = nftAl({ chatJid: GRUP, userJid: '0@lid', no: 11, now })
  assert.equal(satin.fiyat, nft.fiyat * BIRIM, 'kat 1 iken NFT taban fiyattan satılır')
  const boz = nftBoz({ chatJid: GRUP, userJid: '0@lid', no: 11 })
  assert.equal(boz.odeme, (satin.fiyat * NFT_GERI_ALIM) / 100)
})
