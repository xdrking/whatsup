// Coin, .coinmarket ve toplu soygun.
import { test } from 'node:test'
import assert from 'node:assert/strict'

process.env.LOG_LEVEL = 'silent'
process.env.STATS_DB = ':memory:'
// Eski testler son ekonomi seviyesinin rakamlarını bekler (Faz 140).
process.env.YENI_GRUP_SEVIYE = '4'

const { bozdurmaDegeri, COIN_TABAN: COIN_FIYATI, coinKuru, COIN_URUNLERI, hacizPayi } = await import('../lib/coin.js')
const { binlik } = await import('../lib/sayi.js')
const { sonucSatirlari } = await import('../lib/kumar.js')
const { KORUNMA_MS } = await import('../lib/soygun.js')
const {
  addXp, bankaBakiyesi, bankaYatir, botHesabiniTani, carkDurumu, coinAl, coinDurumu, coinMarketAl, coinSat, darbeSonuc, ekonomiDurumu, getLeaderboard, getStats, hacizEt, iflasEt, kiraTopla, krediCek, mulkAl, mulkDevret, mulkDurumu, mulkHaciz, mulkSat, oyunOdulu, oyunTutari, recordMessage, sezonDurumu, sigortaBitisi, xpDevret, marketAl, marketDurumu, marketFiyati, odulKoy, odulListesi, soygunYap, topluHaciz, topluSoygun,
} = await import('../lib/stats.js')
const { faizKarari } = await import('../lib/stats.js')
const { coinAyarla } = await import('../lib/stats.js')
const { getDb } = await import('../lib/db.js')
const { URUNLER } = await import('../lib/market.js')
const { kiraHesapla, KIRA_AZAMI_SAAT, mulkBul } = await import('../lib/mulk.js')

const T = new Date('2026-06-10T12:00:00+03:00').getTime()
const BOT = '905550000000@s.whatsapp.net'
botHesabiniTani({ id: BOT })

let sayac = 0
// Bu dosyanın sayıları Faz 97'den önceki %15 varsayılan faizle hesaplandı: gruplar %15 ile açılır.
const yeniGrup = () => { const g = `c${++sayac}@g.us`; faizKarari({ chatJid: g, oran: 15, now: 0 }); return g }
const urun = (alan) => COIN_URUNLERI.find((u) => u[alan])
const xpVer = (chatJid, userJid, amount) => addXp({ chatJid, userJid, amount })

test('binlik: tutarlar noktayla ayrılır', () => {
  assert.equal(binlik(2000000), '2.000.000')
  assert.equal(binlik(-2000000), '-2.000.000')
  assert.ok(sonucSatirlari({ once: 1000000, xp: 3000000, fark: 2000000 })[0].includes('+2.000.000 XP'))
})

test('coin ürünleri 3 coinden pahalıdır, efekt ürünleri 150 coini geçmez', () => {
  assert.ok(COIN_URUNLERI.every((u) => u.fiyat >= 3))
  assert.ok(COIN_URUNLERI.filter((u) => !u.unvan && !u.topluHaciz && !u.sigortaDelici).every((u) => u.fiyat <= 150))
  assert.equal(urun('topluHak').fiyat, 6)
})

test('Faz 108 ürünleri: çark hakkı, hapisten çıkış, kumar affı, anahtar seti; gereksizse coin düşmez', () => {
  const chatJid = 'f108@g.us'
  const userJid = 'f@s'
  const al = (alan) => coinMarketAl({ chatJid, userJid, urun: COIN_URUNLERI.find((u) => u[alan]), now: T })
  coinAyarla({ chatJid, userJid, adet: 500 })

  assert.deepEqual(al('hapisAf'), { gereksiz: true })
  assert.deepEqual(al('kumarAf'), { gereksiz: true })
  assert.equal(coinDurumu(chatJid, userJid).bakiye, 500)

  getDb().prepare('INSERT OR REPLACE INTO hapis (chat_jid, user_jid, bitis, kefalet) VALUES (?, ?, ?, 0)').run(chatJid, userJid, T + 3_600_000)
  assert.equal(al('hapisAf').bakiye, 480)
  assert.equal(getDb().prepare('SELECT COUNT(*) n FROM hapis WHERE chat_jid = ?').get(chatJid).n, 0)

  const once = carkDurumu({ chatJid, userJid, now: T }).kalan
  al('carkHakki')
  assert.equal(carkDurumu({ chatJid, userJid, now: T }).kalan, once + 5)

  al('anahtarSeti')
  const anahtar = getDb().prepare("SELECT COUNT(*) n, SUM(adet) t FROM sandik WHERE chat_jid = ? AND tur = 'anahtar'").get(chatJid)
  assert.deepEqual({ ...anahtar }, { n: 5, t: 5 })
  assert.equal(coinDurumu(chatJid, userJid).bakiye, 480 - 12 - 80)
})

test('coin alımı: XP yanar, yetmezse hiçbir şey değişmez', () => {
  const chatJid = yeniGrup()
  const userJid = 'a@s'
  xpVer(chatJid, userJid, COIN_FIYATI * 2 + 5)

  assert.deepEqual(coinAl({ chatJid, userJid, adet: 3 }), { yetersiz: true, xp: COIN_FIYATI * 2 + 5, ucret: COIN_FIYATI * 3 })
  assert.equal(coinDurumu(chatJid, userJid).bakiye, 0)

  assert.deepEqual(coinAl({ chatJid, userJid, adet: 2 }), { bakiye: 2, adet: 2, xp: 5, ucret: COIN_FIYATI * 2 })
  assert.equal(getStats(chatJid, userJid).xp, 5)
})

test('XP bütçesiyle coin: alabildiği kadar tam coin, artan XP cüzdanda kalır', () => {
  // yeniGrup() kullanılmaz: sayacı kaydırınca sonraki testlerin piyasa olayı (grup adının hash'i) değişir.
  const chatJid = 'xpbutce@g.us'
  const userJid = 'a@s'
  xpVer(chatJid, userJid, COIN_FIYATI * 3 + 7)

  assert.deepEqual(coinAl({ chatJid, userJid, xpButce: COIN_FIYATI - 1 }), { azXp: true, kur: COIN_FIYATI })
  const s = coinAl({ chatJid, userJid, xpButce: COIN_FIYATI * 2 + 999 })
  assert.equal(s.adet, 2)
  assert.equal(s.ucret, COIN_FIYATI * 2)
  assert.equal(getStats(chatJid, userJid).xp, COIN_FIYATI + 7)
  assert.equal(coinAl({ chatJid, userJid, xpButce: COIN_FIYATI * 5 }).yetersiz, true)
})

test('açık krediyle coin alınamaz', () => {
  const chatJid = yeniGrup()
  const userJid = 'a@s'
  xpVer(chatJid, BOT, 10_000)
  xpVer(chatJid, userJid, COIN_FIYATI)
  krediCek({ chatJid, userJid, miktar: 100, now: T })

  assert.deepEqual(coinAl({ chatJid, userJid, adet: 1 }), { kredili: true })
  assert.equal(coinDurumu(chatJid, userJid).bakiye, 0)
})

test('coin market: ürün etkisi yazılır, coin düşer', () => {
  const chatJid = yeniGrup()
  const userJid = 'a@s'
  xpVer(chatJid, userJid, COIN_FIYATI * 75)
  coinAl({ chatJid, userJid, adet: 75 })

  assert.deepEqual(coinMarketAl({ chatJid, userJid, urun: urun('kalkanMs'), now: T }), { bakiye: 66, fiyat: 9 })
  assert.equal(marketDurumu(chatJid, userJid, T).kalkan, T + urun('kalkanMs').kalkanMs)

  coinMarketAl({ chatJid, userJid, urun: urun('bonus'), now: T })
  assert.equal(carkDurumu({ chatJid, userJid, now: T }).bonus.yuzde, 2900)

  const unvan = urun('unvan')
  coinMarketAl({ chatJid, userJid, urun: unvan, now: T })
  assert.equal(marketDurumu(chatJid, userJid, T).unvan, unvan.unvan)
  assert.deepEqual(coinMarketAl({ chatJid, userJid, urun: unvan, now: T }), { zatenVar: true })

  assert.deepEqual(
    coinMarketAl({ chatJid, userJid, urun: COIN_URUNLERI.findLast((u) => u.unvan), now: T }),
    { yetersiz: true, bakiye: 6, fiyat: COIN_URUNLERI.findLast((u) => u.unvan).fiyat },
  )
})

test('30 kat bonus oyun XP\'sini 30 ile çarpar', () => {
  const chatJid = yeniGrup()
  const userJid = 'a@s'
  xpVer(chatJid, userJid, COIN_FIYATI * 30)
  coinAl({ chatJid, userJid, adet: 30 })
  coinMarketAl({ chatJid, userJid, urun: urun('bonus'), now: T })
  assert.equal(addXp({ chatJid, userJid, amount: 50, at: T + 1 }), 1500)
})

test('toplu haciz: banka %45, cüzdan %50 alıcıya geçer, kalkan korumaz', () => {
  const chatJid = yeniGrup()
  const alici = 'h@s'
  const haciz = urun('topluHaciz')
  const uygula = (kurbanlar) => topluHaciz({ chatJid, userJid: alici, kurbanlar, urun: haciz, now: T })

  assert.equal(haciz.fiyat, 4500)
  assert.deepEqual(uygula(['a@s']), { yetersiz: true, bakiye: 0, fiyat: 4500 })

  // Coin fiyat katı alıcının coiniyle büyür: 30.000 coinde x5,5.
  coinAyarla({ chatJid, userJid: alici, adet: 30_000 })

  assert.deepEqual(uygula(['bos@s']), { hedefYok: true })
  assert.equal(coinDurumu(chatJid, alici).bakiye, 30_000)
  coinVer(chatJid, 'a@s', 100)

  xpVer(chatJid, 'a@s', 3000)
  bankaYatir({ chatJid, userJid: 'a@s', miktar: 1000, now: T })
  const kalkan = URUNLER.find((u) => u.tur === 'kalkan')
  xpVer(chatJid, 'kalkanli@s', 700 + marketFiyati(chatJid, kalkan.fiyat, T))
  assert.ok(!marketAl({ chatJid, userJid: 'kalkanli@s', urun: kalkan, now: T }).yetersiz)

  const s = uygula(['a@s', 'kalkanli@s'])

  assert.deepEqual(s.kurbanlar, [{ jid: 'a@s', miktar: 1450, coin: 15, delindi: false }, { jid: 'kalkanli@s', miktar: 350, coin: 0, delindi: false }])
  assert.equal(s.toplam, 1800)
  assert.equal(s.coinToplam, 15)
  assert.equal(getStats(chatJid, alici).xp, 1800)
  assert.equal(getStats(chatJid, 'a@s').xp, 1000)
  assert.equal(bankaBakiyesi(chatJid, 'a@s'), 550)
  assert.equal(coinDurumu(chatJid, 'a@s').bakiye, 85)
  assert.equal(coinDurumu(chatJid, alici).bakiye, 30_000 - s.fiyat + 15)
  assert.deepEqual(hacizPayi(1000, -500), { banka: 450, cuzdan: 0, coin: 0 })
  assert.deepEqual(hacizPayi(0, 0, 10), { banka: 0, cuzdan: 0, coin: 1 })
})

test('fazladan soygun hakkı günlük sınırı aşar', () => {
  const chatJid = yeniGrup()
  const hirsiz = 'h@s'
  xpVer(chatJid, hirsiz, COIN_FIYATI * 3)
  coinAl({ chatJid, userJid: hirsiz, adet: 3 })
  xpVer(chatJid, hirsiz, 1000)
  coinMarketAl({ chatJid, userJid: hirsiz, urun: urun('soygunHakki'), now: T })

  for (let i = 0; i < 5; i += 1) {
    const kurban = `k${i}@s`
    xpVer(chatJid, kurban, 1000)
    assert.equal(soygunYap({ chatJid, hirsiz, kurban, sans: () => false, now: T }).engel, undefined)
  }
  xpVer(chatJid, 'son@s', 1000)
  assert.equal(soygunYap({ chatJid, hirsiz, kurban: 'son@s', sans: () => false, now: T }).engel, 'hak')
})

test('toplu soygun: hak ister, kalkanlıyı atlar, kaçan ceza ödetmez', () => {
  const chatJid = yeniGrup()
  const hirsiz = 'h@s'
  const toplu = (sans, kurbanlar) => topluSoygun({ chatJid, hirsiz, kurbanlar, sans, now: T })

  assert.deepEqual(toplu(() => true, ['a@s']), { hakYok: true })

  xpVer(chatJid, hirsiz, COIN_FIYATI * 6)
  coinAl({ chatJid, userJid: hirsiz, adet: 6 })
  coinMarketAl({ chatJid, userJid: hirsiz, urun: urun('topluHak'), now: T })
  assert.equal(coinDurumu(chatJid, hirsiz).topluHak, 1)

  xpVer(chatJid, 'a@s', 10_000)
  xpVer(chatJid, 'b@s', 10_000)
  const kalkan = URUNLER.find((u) => u.tur === 'kalkan')
  xpVer(chatJid, 'kalkanli@s', 10_000 + marketFiyati(chatJid, kalkan.fiyat, T))
  xpVer(chatJid, 'fakir@s', 50)
  assert.ok(!marketAl({ chatJid, userJid: 'kalkanli@s', urun: kalkan, now: T }).yetersiz)
  odulKoy({ chatJid, koyan: 'kalkanli@s', hedef: 'a@s', miktar: 1000 })

  assert.deepEqual(toplu(() => true, ['fakir@s', 'kalkanli@s']), { hedefYok: true })
  assert.equal(coinDurumu(chatJid, hirsiz).topluHak, 1)

  const zarlar = [true, false]
  const s = toplu(() => zarlar.shift(), ['a@s', 'b@s', 'kalkanli@s', 'fakir@s'])

  assert.deepEqual(s.soyulanlar, [{ jid: 'a@s', miktar: 1000, odul: 900 }])
  assert.deepEqual(s.kacanlar, ['b@s'])
  assert.equal(s.toplam, 1900)
  assert.equal(getStats(chatJid, hirsiz).xp, 1900)
  assert.equal(getStats(chatJid, 'a@s').xp, 9000)
  assert.equal(getStats(chatJid, 'b@s').xp, 10_000)
  assert.equal(odulListesi(chatJid).length, 0)
  assert.equal(coinDurumu(chatJid, hirsiz).topluHak, 0)

  // Soyulan kişi normal soygundan da korunur.
  const korunan = soygunYap({ chatJid, hirsiz, kurban: 'a@s', sans: () => true, now: T + 1 })
  assert.equal(korunan.engel, 'korunma')
  assert.equal(korunan.bitis, T + KORUNMA_MS)
})

const SAAT = 3_600_000
const GUN = 24 * SAAT
const coinVer = (chatJid, userJid, adet, now = T) => {
  xpVer(chatJid, userJid, COIN_FIYATI * adet)
  return coinAl({ chatJid, userJid, adet, now })
}

test('coin kuru parayla artar, tabanın altına inmez', () => {
  assert.equal(coinKuru(0), 1_000_000)
  assert.equal(coinKuru(100_000_000), 1_000_000)
  assert.equal(coinKuru(250_000_000), 2_500_000)
  assert.equal(coinKuru(250_000_001), 2_600_000)
  assert.equal(bozdurmaDegeri(2, 1_000_000), 1_800_000)
})

test('kur anlık paraya göre değişir, günün kaydı sabit kalır; bot sayılmaz', () => {
  const chatJid = yeniGrup()
  xpVer(chatJid, BOT, 900_000_000)
  xpVer(chatJid, 'a@s', 200_000_000)
  assert.equal(ekonomiDurumu({ chatJid, now: T }).kur, 2_000_000)

  xpVer(chatJid, 'a@s', 200_000_000)
  const sonra = ekonomiDurumu({ chatJid, now: T + SAAT })
  assert.equal(sonra.kur, 4_000_000)
  assert.equal(sonra.gunKur, 2_000_000)
  assert.equal(coinAl({ chatJid, userJid: 'a@s', adet: 1, now: T + SAAT }).ucret, 4_000_000)
  xpVer(chatJid, 'a@s', 4_000_000)

  const yarin = ekonomiDurumu({ chatJid, now: T + GUN })
  assert.equal(yarin.kur, 4_000_000)
  assert.equal(yarin.gunKur, 4_000_000)
  assert.equal(yarin.dun.arz, 200_000_000)
})

test('kuru gün içinde şişirmek bozdurmayı artırmaz, düşen kur bozdurmayı düşürür', () => {
  const chatJid = yeniGrup()
  const userJid = 'a@s'
  xpVer(chatJid, userJid, 200_000_000)
  assert.equal(ekonomiDurumu({ chatJid, now: T }).gunKur, 2_000_000)
  coinAl({ chatJid, userJid, adet: 2, now: T })

  xpVer(chatJid, 'b@s', 300_000_000)
  const sisik = ekonomiDurumu({ chatJid, now: T })
  assert.ok(sisik.kur > 2_000_000)
  assert.equal(sisik.bozdurmaKur, 2_000_000)
  assert.equal(coinSat({ chatJid, userJid, adet: 1, now: T }).kazanc, 1_800_000)

  xpVer(chatJid, 'b@s', -300_000_000)
  xpVer(chatJid, userJid, -190_000_000)
  assert.equal(ekonomiDurumu({ chatJid, now: T }).bozdurmaKur, 1_000_000)
  assert.equal(coinSat({ chatJid, userJid, adet: 1, now: T }).kazanc, 900_000)
})

test('işlenmemiş banka faizi kura yazılır: .banka yazmak kuru sıçratmaz', () => {
  const chatJid = yeniGrup()
  xpVer(chatJid, 'a@s', 200_000_000)
  bankaYatir({ chatJid, userJid: 'a@s', miktar: 200_000_000, now: T })

  const onceden = ekonomiDurumu({ chatJid, now: T + 3 * GUN })
  assert.ok(onceden.arz > 200_000_000 * 1.15 ** 70)
})

test('oyun ödülü kurun karekökü kadar büyür, sezon puanı taban kalır', async () => {
  const chatJid = yeniGrup()
  const userJid = 'a@s'
  assert.equal(oyunTutari(chatJid, 50, T), 152_000)
  assert.equal(oyunOdulu({ chatJid, userJid, amount: 50, at: T }), 152_000)
  assert.equal(getStats(chatJid, userJid).xp, 152_000)
  assert.equal(sezonDurumu({ chatJid, now: T }).siralama[0].puan, 50)

  xpVer(chatJid, 'b@s', 200_000_000)
  assert.equal(oyunTutari(chatJid, 50, T), 220_000)

  const { oyunOlcegi } = await import('../lib/coin.js')
  assert.equal(oyunOlcegi(50, 2_300_000), 230_000)
  assert.equal(oyunOlcegi(50, 9_200_000), 460_000)
})

test('.tüik: kasa, açık kredi ve gün maaşı ekonomi durumunda', () => {
  const chatJid = yeniGrup()
  xpVer(chatJid, BOT, 10_000)
  assert.equal(krediCek({ chatJid, userJid: 'a@s', miktar: 1000, now: T }).xp, 1000)

  const e = ekonomiDurumu({ chatJid, now: T })
  assert.equal(e.kasa, 9000)
  assert.deepEqual(e.kredi, { adet: 1, toplam: 1000 })
  assert.equal(e.maas, 0)
})

test('coin bozdurma %90 öder, fazlası reddedilir', () => {
  const chatJid = yeniGrup()
  const userJid = 'a@s'
  coinVer(chatJid, userJid, 3)

  assert.deepEqual(coinSat({ chatJid, userJid, adet: 4, now: T }), { yetersiz: true, bakiye: 3 })
  assert.deepEqual(coinSat({ chatJid, userJid, adet: 2, now: T }), { bakiye: 1, xp: 1_800_000, kazanc: 1_800_000 })
})

test('haciz sigortası .hacizall\'ı durdurur, sahibin .haciz\'ini durdurmaz', () => {
  const chatJid = yeniGrup()
  const alici = 'h@s'
  coinVer(chatJid, 's@s', 30)
  coinMarketAl({ chatJid, userJid: 's@s', urun: urun('sigortaMs'), now: T })
  coinAyarla({ chatJid, userJid: alici, adet: 30_000 })
  assert.equal(sigortaBitisi(chatJid, 's@s', T), T + urun('sigortaMs').sigortaMs)

  xpVer(chatJid, 's@s', 1000)
  xpVer(chatJid, 'a@s', 1000)
  const haciz = urun('topluHaciz')
  const s = topluHaciz({ chatJid, userJid: alici, kurbanlar: ['s@s', 'a@s'], urun: haciz, now: T })

  assert.deepEqual(s.sigortalilar, ['s@s'])
  assert.deepEqual(s.kurbanlar, [{ jid: 'a@s', miktar: 500, coin: 0, delindi: false }])
  assert.equal(getStats(chatJid, 's@s').xp, 1000)
  assert.equal(hacizEt({ chatJid, userJid: 's@s', miktar: 100, now: T }).xp, 900)

  // Süresi biten sigorta korumaz.
  coinAyarla({ chatJid, userJid: alici, adet: 30_000 })
  const sonra = topluHaciz({ chatJid, userJid: alici, kurbanlar: ['s@s'], urun: haciz, now: T + 4 * GUN })
  assert.equal(sonra.kurbanlar.length, 1)
})

test('sigorta delici: sigortalıyı da haczeder, ücret delinen sigortalı başına (Faz 124)', () => {
  const chatJid = yeniGrup()
  const alici = 'h@s'
  coinVer(chatJid, 's@s', 30)
  coinMarketAl({ chatJid, userJid: 's@s', urun: urun('sigortaMs'), now: T })
  const haciz = urun('topluHaciz')
  const delici = urun('sigortaDelici')
  assert.deepEqual(coinMarketAl({ chatJid, userJid: alici, urun: delici, now: T }), { satilmaz: true })

  xpVer(chatJid, 's@s', 1000)
  xpVer(chatJid, 'a@s', 1000)
  // Bütün sigortalılara yetecek coin yoksa hiçbir şey olmaz.
  coinAyarla({ chatJid, userJid: alici, adet: 500_000 })
  const yok = topluHaciz({ chatJid, userJid: alici, kurbanlar: ['s@s'], urun: haciz, delici, now: T })
  assert.equal(yok.yetersiz, true)
  assert.equal(yok.sigortaliSayi, 1)
  assert.equal(getStats(chatJid, 's@s').xp, 1000)

  coinAyarla({ chatJid, userJid: alici, adet: 500_000 })
  const s = topluHaciz({ chatJid, userJid: alici, kurbanlar: ['s@s', 'a@s'], urun: haciz, delici, now: T })
  assert.deepEqual(s.sigortalilar, [])
  assert.equal(s.delindi, true)
  assert.deepEqual(s.kurbanlar.map((k) => [k.jid, k.delindi]), [['s@s', true], ['a@s', false]])
  assert.equal(s.delinen, 1)
  assert.equal(s.bakiye, 1_000_000 - s.fiyat)
  assert.equal(getStats(chatJid, 's@s').xp, 500)

  // Sigortalı kimse yoksa delici ücreti alınmaz: yalnızca hacizall'ın kendi fiyatı düşer.
  const chat2 = yeniGrup()
  coinAyarla({ chatJid: chat2, userJid: alici, adet: 1_000_000 })
  xpVer(chat2, 'a@s', 1000)
  const bos = topluHaciz({ chatJid: chat2, userJid: alici, kurbanlar: ['a@s'], urun: haciz, delici, now: T })
  assert.equal(bos.deliciBos, true)
  // Delici tabanı hacizall'ın 5 katından fazla: tek sigortalı için ücret hacizall'ı katlar.
  assert.ok(s.deliciBirim > 5 * bos.fiyat)
  assert.equal(bos.bakiye, 1_000_000 - bos.fiyat)
})

test('.hacizall kişi başı 12 saatte bir: coini olsa da hakkı dolmadan kullanamaz (Faz 125)', () => {
  const chatJid = yeniGrup()
  const alici = 'h@s'
  const haciz = urun('topluHaciz')
  coinAyarla({ chatJid, userJid: alici, adet: 1_000_000 })
  xpVer(chatJid, 'a@s', 1000)
  const uygula = (now) => topluHaciz({ chatJid, userJid: alici, kurbanlar: ['a@s'], urun: haciz, now })

  // Haczedilecek para yokken hak yanmaz.
  assert.deepEqual(topluHaciz({ chatJid, userJid: alici, kurbanlar: ['bos@s'], urun: haciz, now: T }), { hedefYok: true })
  const ilk = uygula(T)
  assert.equal(ilk.kurbanlar.length, 1)
  const coin = ilk.bakiye
  assert.deepEqual(uygula(T + 11 * SAAT), { bekle: T + 12 * SAAT })
  assert.equal(coinDurumu(chatJid, alici).bakiye, coin)
  assert.ok(uygula(T + 12 * SAAT).kurbanlar)
})

test('mülk: coinle alınır, kira birikir, 24 saatte durur, satınca %90 döner', () => {
  const chatJid = yeniGrup()
  const userJid = 'a@s'
  const ev = mulkBul('ev')
  assert.equal(mulkBul('Dükkan').kod, 'dukkan')
  assert.equal(kiraHesapla(ev, 1, 1, 1_000_000), 300_000)
  assert.equal(kiraHesapla(ev, 2, 100, 1_000_000), 600_000 * KIRA_AZAMI_SAAT)

  assert.deepEqual(mulkAl({ chatJid, userJid, mulk: ev, now: T }), { yetersiz: true, bakiye: 0, fiyat: 15 })
  coinVer(chatJid, userJid, 15)
  assert.deepEqual(mulkAl({ chatJid, userJid, mulk: ev, now: T }), { bakiye: 0, adet: 1, fiyat: 15 })

  assert.equal(mulkDurumu({ chatJid, userJid, now: T + 3 * SAAT })[0].kira, 900_000)
  // Kira hazineden çıkar, yetmeyeni basılır.
  addXp({ chatJid, userJid: BOT, amount: 500_000 })
  assert.deepEqual(kiraTopla({ chatJid, userJid, now: T + 3 * SAAT }), { kira: 900_000, xp: 900_000 })
  assert.equal(getStats(chatJid, BOT).xp, 0)
  assert.equal(kiraTopla({ chatJid, userJid, now: T + 3 * SAAT }).kira, 0)

  addXp({ chatJid, userJid: BOT, amount: 1_000_000 })
  const s = mulkSat({ chatJid, userJid, mulk: ev, now: T + 4 * SAAT })
  assert.deepEqual(s, { kazanc: 13_500_000, kira: 300_000, xp: 14_700_000 })
  assert.equal(getStats(chatJid, BOT).xp, 700_000)
  assert.equal(mulkDurumu({ chatJid, userJid, now: T }).length, 0)
  assert.deepEqual(mulkSat({ chatJid, userJid, mulk: ev, now: T }), { yok: true })
})

test('mülk anlık fiyattan sayılır: kira, satış ve efsanevi değer alış fiyatıyla büyür (Faz 123)', async () => {
  const { mulkAnlik } = await import('../lib/ayarlar.js')
  const { mulkCoz } = await import('../lib/mulk.js')
  const chatJid = yeniGrup()
  const userJid = 'a@s'
  const ev = mulkBul('ev')
  // İlk 10'un ortalaması 40.000 coin: kat sqrt(40.000 / 100) = 20, ev 15 × 20 = 300 coin.
  coinAyarla({ chatJid, userJid: 'z@s', adet: 400_000 - 300 })
  coinAyarla({ chatJid, userJid, adet: 300 })
  assert.equal(mulkAl({ chatJid, userJid, mulk: ev, now: T }).fiyat, 300)
  assert.equal(mulkAnlik(ev, 20, chatJid), 300)
  assert.equal(mulkAnlik(mulkCoz(['efsane', 'ev']), 20, chatJid), 1200)
  // Kira 300 coinin %2'si: saatte 6 coin × kur.
  assert.equal(mulkDurumu({ chatJid, userJid, now: T + SAAT })[0].kira, 6_000_000)
  addXp({ chatJid, userJid: BOT, amount: 1_000_000_000 })
  assert.equal(mulkSat({ chatJid, userJid, mulk: ev, now: T + SAAT }).kazanc, bozdurmaDegeri(300, 1_000_000))
})

test('sahip mülke haciz koyar: değer kasaya girer, kira sahibinde kalır', () => {
  const chatJid = yeniGrup()
  const userJid = 'a@s'
  const ev = mulkBul('ev')
  coinVer(chatJid, userJid, 15)
  mulkAl({ chatJid, userJid, mulk: ev, now: T })

  assert.deepEqual(mulkHaciz({ chatJid, userJid, mulk: ev, now: T + SAAT }), { kasaya: 13_500_000, kalan: 0 })
  assert.equal(bankaBakiyesi(chatJid, BOT), 13_500_000)
  assert.equal(getStats(chatJid, userJid).xp, 300_000)
  assert.deepEqual(mulkHaciz({ chatJid, userJid, mulk: ev, now: T }), { yok: true })
})

test('coin ya da mülk varken iflas edilemez', () => {
  const chatJid = yeniGrup()
  const userJid = 'a@s'
  coinVer(chatJid, userJid, 15)
  hacizEt({ chatJid, userJid, miktar: 100, now: T })
  assert.deepEqual(iflasEt({ chatJid, userJid, now: T }), { coin: true })

  mulkAl({ chatJid, userJid, mulk: mulkBul('ev'), now: T })
  assert.deepEqual(iflasEt({ chatJid, userJid, now: T }), { mulk: true })

  mulkHaciz({ chatJid, userJid, mulk: mulkBul('ev'), now: T })
  assert.equal(iflasEt({ chatJid, userJid, now: T }).silinen, 100)
})

test('günün ilk mesajı ekonomi kaydını yazar', () => {
  const chatJid = yeniGrup()
  xpVer(chatJid, 'a@s', 299_999_000)
  recordMessage({ chatJid, userJid: 'a@s', at: T })
  xpVer(chatJid, 'a@s', 300_000_000)
  assert.equal(ekonomiDurumu({ chatJid, now: T }).gunKur, 3_000_000)
})

test('botun LID satırı ana hesaba taşınır, devir de oraya gider', () => {
  const chatJid = yeniGrup()
  const lid = '222222222222222@lid'
  xpVer(chatJid, BOT, 1000)
  xpVer(chatJid, lid, 150_000)
  xpVer(chatJid, 'a@s', 500)

  botHesabiniTani({ id: BOT, lid })

  assert.deepEqual(getLeaderboard(chatJid, 10).map((r) => [r.user_jid, r.xp]), [[BOT, 151_000], ['a@s', 500]])
  assert.equal(getStats(chatJid, lid).xp, 151_000)

  xpDevret({ chatJid, kaynak: 'a@s', hedef: lid, miktar: 100 })
  assert.equal(getStats(chatJid, BOT).xp, 151_100)
  xpDevret({ chatJid, kaynak: lid, hedef: 'a@s', miktar: 100, sahipDevri: true })
  assert.equal(getStats(chatJid, BOT).xp, 151_000)
  assert.equal(getLeaderboard(chatJid, 10).length, 2)

  botHesabiniTani({ id: BOT })
})

test('.tüik uyarıları: gün içi değişim ve düşük bozdurma', async () => {
  const { uyariSatirlari } = await import('../commands/tuik.js')
  const [degisim, uyari] = uyariSatirlari({ arz: 8_000_000_000, anlik: 100_000_000_000, kur: 1_000_000_000, bozdurmaKur: 80_000_000 })
  assert.match(degisim, /\+%1\.150/)
  assert.match(uyari, /bozdurmayın: bozdurma 72\.000\.000 XP/)

  const normal = uyariSatirlari({ arz: 100, anlik: 90, kur: 1_000_000, bozdurmaKur: 1_000_000 })
  assert.equal(normal.length, 1)
  assert.match(normal[0], /−%10/)
})

test('darbe: coinin %60\'ı ve mülklerin 3\'te 2\'si bot hesabına geçer, kira eski sahibinde kalır', () => {
  const chatJid = yeniGrup()
  const userJid = 'a@s'
  coinVer(chatJid, userJid, 15 + 15 + 10)
  mulkAl({ chatJid, userJid, mulk: mulkBul('ev'), now: T })
  mulkAl({ chatJid, userJid, mulk: mulkBul('ev'), now: T })
  const once = coinDurumu(chatJid, userJid).bakiye
  const xpOnce = getStats(chatJid, userJid).xp

  const s = darbeSonuc({ chatJid, destekciler: [], muhalifler: [userJid], odul: 0, now: T + SAAT })
  assert.equal(s.ceza[0].coin, Math.floor(once * 0.6))
  assert.equal(coinDurumu(chatJid, userJid).bakiye, once - Math.floor(once * 0.6))
  assert.equal(coinDurumu(chatJid, BOT).bakiye, Math.floor(once * 0.6))
  assert.deepEqual(s.ceza[0].mulkler, [{ kod: 'ev', adet: 1 }])
  assert.equal(mulkDurumu({ chatJid, userJid, now: T + SAAT })[0].adet, 1)
  assert.equal(mulkDurumu({ chatJid, userJid: BOT, now: T + SAAT })[0].adet, 1)
  assert.equal(mulkDurumu({ chatJid, userJid: BOT, now: T + SAAT })[0].kira, 0)
  // Kalan evin kirası sahibinde birikmeye devam eder; cüzdan %60 düşer.
  assert.ok(mulkDurumu({ chatJid, userJid, now: T + SAAT })[0].kira > 0)
  assert.equal(getStats(chatJid, userJid).xp, xpOnce - Math.floor(Math.max(0, xpOnce) * 0.6))
})

test('mülk devri: adet geçer, son tanede birikmiş kira verene ödenir, borçlu veremez', () => {
  const chatJid = yeniGrup()
  const ev = mulkBul('ev')
  xpVer(chatJid, 'a@s', 100_000_000)
  coinAl({ chatJid, userJid: 'a@s', adet: 30, now: T })
  mulkAl({ chatJid, userJid: 'a@s', mulk: ev, now: T })
  mulkAl({ chatJid, userJid: 'a@s', mulk: ev, now: T })

  assert.deepEqual(mulkDevret({ chatJid, kaynak: 'a@s', hedef: 'b@s', mulk: ev, adet: 3, now: T }), { yetersiz: true, adet: 2 })

  const bir = mulkDevret({ chatJid, kaynak: 'a@s', hedef: 'b@s', mulk: ev, adet: 1, now: T + 3 * 3600_000 })
  assert.equal(bir.kaynakAdet, 1)
  assert.equal(bir.hedefAdet, 1)
  assert.equal(bir.kira, 0)

  const once = getStats(chatJid, 'a@s').xp
  const son = mulkDevret({ chatJid, kaynak: 'a@s', hedef: 'b@s', mulk: ev, adet: 1, now: T + 5 * 3600_000 })
  assert.equal(son.kaynakAdet, 0)
  assert.equal(son.hedefAdet, 2)
  assert.ok(son.kira > 0)
  assert.equal(getStats(chatJid, 'a@s').xp, once + son.kira)
  assert.equal(mulkDurumu({ chatJid, userJid: 'a@s', now: T + 5 * 3600_000 }).length, 0)

  hacizEt({ chatJid, userJid: 'b@s', miktar: 1, now: T + 5 * 3600_000 })
  assert.deepEqual(mulkDevret({ chatJid, kaynak: 'b@s', hedef: 'a@s', mulk: ev, now: T + 5 * 3600_000 }), { borclu: true })
})

test('Faz 108 mülkleri adla bulunur, efsanevisi türer, kodlar tekildir', async () => {
  const { MULKLER, efsaneviMulk } = await import('../lib/mulk.js')
  for (const ad of ['yat', 'avm', 'fabrika', 'kumarhane', 'gökdelen', 'stadyum', 'ada', 'uzay']) {
    const m = mulkBul(ad)
    assert.ok(m && !m.efsane, ad)
    assert.equal(efsaneviMulk(m).fiyat, m.fiyat * 4)
  }
  const kodlar = MULKLER.map((m) => m.kod)
  assert.equal(new Set(kodlar).size, kodlar.length)
  const adlar = MULKLER.flatMap((m) => m.adlar)
  assert.equal(new Set(adlar).size, adlar.length)
})

test('büyük bakiyelerde piyasa toplamı taşmaz, coin market açık kalır', () => {
  // SQLite'ın SUM()'ı tam sayı toplamı 9,2 kentilyonu geçince "integer overflow" atar; coin market "kapalı" diyordu.
  const chatJid = yeniGrup()
  const db = getDb()
  for (const u of ['a', 'b', 'c']) {
    db.prepare('INSERT INTO stats (chat_jid, user_jid, xp) VALUES (?, ?, ?)').run(chatJid, `${u}@s.whatsapp.net`, 9_000_000_000_000_000_000)
    db.prepare('INSERT INTO coin (chat_jid, user_jid, bakiye, toplu_hak) VALUES (?, ?, ?, 0)').run(chatJid, `${u}@s.whatsapp.net`, 9_000_000_000_000_000_000)
  }
  const e = ekonomiDurumu({ chatJid, now: T })
  assert.ok(e, 'ekonomi okunmalı')
  assert.ok(e.anlik >= 27e18)
  assert.ok(coinAl({ chatJid, userJid: 'a@s.whatsapp.net', adet: 1, now: T }))
})
