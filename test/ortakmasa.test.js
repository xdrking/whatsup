// Faz 139: Tombala ve Bom (ortak masa), Barbut, Penaltı. Veritabanı bellekte, saat elle verilir.
import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'

process.env.STATS_DB = ':memory:'
// Eski testler son ekonomi seviyesinin rakamlarını bekler (Faz 140).
process.env.YENI_GRUP_SEVIYE = '4'
process.env.LOG_LEVEL = 'silent'

const { getDb } = await import('../lib/db.js')
const { botHesabiniTani, coinAyarla, rebornYap } = await import('../lib/stats.js')
const T = await import('../lib/tombala.js')
const B = await import('../lib/bom.js')
const { ortakTuru } = await import('../lib/ortakBot.js')
const { ortakIslem, ortakIzi, ortakPaketi, ortakSayfasi } = await import('../panel/ortakSayfa.js')
const { BARBUT, barbutAt } = await import('../lib/kumar.js')
const { penaltiCarpani, start: penaltiBasla, SUT, sutCek, yonCoz } = await import('../games/penalti.js')
const { endGame, getGame } = await import('../games/gameManager.js')
const { kumarMotoru } = await import('../panel/kumar.js')
const { oyunSayfasi, lobi } = await import('../panel/oyunSayfalari.js')
const bomKomutu = (await import('../commands/bom.js')).default
const tombalaKomutu = (await import('../commands/tombala.js')).default

const G = 'g@g.us'
const BOT = 'bot@s.whatsapp.net'
const db = getDb()
botHesabiniTani({ id: BOT })
db.prepare("INSERT OR REPLACE INTO ayar (anahtar, deger) VALUES ('bot_jid', ?)").run(BOT)
const T0 = 1_800_000_000_000
const xp = (u) => db.prepare('SELECT xp FROM stats WHERE chat_jid = ? AND user_jid = ?').get(G, u)?.xp
const toplam = () => db.prepare('SELECT SUM(xp) AS t FROM stats WHERE chat_jid = ?').get(G).t
const veri = (oyun) => JSON.parse(db.prepare("SELECT veri FROM masa_tur WHERE oyun = ? ORDER BY id DESC").get(oyun).veri)
const fitil = (ms, ilk = 0) => db.prepare("UPDATE masa_tur SET veri = ? WHERE oyun = 'bom' AND durum = 'acik'").run(JSON.stringify({ fitil: ms, ilk, sayac: 0 }))

beforeEach(() => {
  db.exec('DELETE FROM masa_tur; DELETE FROM masa_bilet; DELETE FROM kumar_oyun; DELETE FROM kumar_gun; DELETE FROM stats')
  const ekle = db.prepare('INSERT INTO stats (chat_jid, user_jid, xp, last_seen) VALUES (?, ?, ?, 1)')
  for (const u of ['a@s.whatsapp.net', 'b@s.whatsapp.net', 'c@s.whatsapp.net', 'd@s.whatsapp.net', BOT]) ekle.run(G, u, 10_000)
})
const [a, b, c, d] = ['a', 'b', 'c', 'd'].map((x) => `${x}@s.whatsapp.net`)

test('tombala kartı: 15 numara, satırda 5, sütun onlukları, sütun yukarıdan aşağı büyür', () => {
  for (let i = 0; i < 300; i += 1) {
    const kart = T.kartKur()
    const hepsi = kart.flat().filter(Boolean)
    assert.equal(new Set(hepsi).size, 15)
    assert.ok(kart.every((s) => s.length === 9 && s.filter(Boolean).length === 5))
    for (let s = 0; s < 9; s += 1) {
      const sutun = kart.map((r) => r[s]).filter(Boolean)
      assert.ok(sutun.length)
      assert.deepEqual(sutun, [...sutun].sort((x, y) => x - y))
      assert.ok(sutun.every((n) => (n === 90 ? 8 : Math.floor(n / 10)) === s))
    }
  }
  assert.deepEqual([...T.cekilisKur()].sort((x, y) => x - y), Array.from({ length: 90 }, (_, i) => i + 1))
})

test('tombala ödülleri: aynı kart bölüşür, havuz kuruşu kuruşuna dağılır', () => {
  const kart = T.kartKur()
  const o = T.oduller(T.cekilisKur(), [{ user_jid: 'a', miktar: 7, veri: [kart] }, { user_jid: 'b', miktar: 7, veri: [kart] }, { user_jid: 'c', miktar: 7, veri: [kart] }])
  assert.ok(o[0].sira < o[1].sira && o[1].sira < o[2].sira)
  assert.ok(o.every((x) => x.kazananlar.length === 3))
  for (let i = 0; i < 300; i += 1) {
    const bilet = Array.from({ length: 4 }, (_, j) => ({ user_jid: `u${j}`, miktar: 333, veri: [T.kartKur(), T.kartKur()] }))
    assert.equal(T.oduller(T.cekilisKur(), bilet).flatMap((x) => x.kazananlar).reduce((s, k) => s + k.pay, 0), 1332)
  }
})

test('tombala masası: katılma, kart ekleme, çekiliş gizli, para yalnızca el değiştirir', () => {
  const once = toplam()
  const kat = (u, ek = {}) => T.tombalaKatil({ chatJid: G, userJid: u, kaynak: 'wa', now: T0 + 1000, ...ek })
  assert.ok(kat(a).yok)
  assert.equal(kat(a, { fiyat: 1000, adet: 2 }).acti, true)
  assert.equal(xp(a), 8000)
  assert.ok(kat(b, { fiyat: 500 }).farkli)
  assert.equal(xp(b), 10_000)
  assert.equal(kat(b, { kaynak: 'panel' }).kisi, 2)
  assert.equal(kat(a, { adet: 2 }).bilet.veri.length, 4)
  assert.equal(kat(a).sinir, T.AZAMI_KART)
  assert.equal(xp(a), 6000)
  assert.equal(T.tombalaBaslat({ chatJid: G, userJid: b, now: T0 + 2000 }), 'yok')
  assert.equal(T.tombalaBaslat({ chatJid: G, userJid: a, now: T0 + 2000 }), 'oldu')

  const bas = T0 + 7000
  assert.equal(T.tombalaDurumu(G, bas - 1).faz, 'lobi')
  assert.ok(kat(c, { now: bas + 1 }).basladi)
  const uc = T.tombalaDurumu(G, bas + 3 * T.ARALIK_MS)
  assert.equal(uc.cikan.length, 3)
  assert.equal(uc.veri, undefined, 'çekiliş sırası dışarı verilmez')
  assert.ok(!('cekilis' in uc))
  const cekilis = veri('tombala').cekilis
  assert.ok(!JSON.stringify(ortakPaketi('tombala', { chat: G, user: b }, bas + 3 * T.ARALIK_MS)).includes(cekilis.slice(3, 9).join(',')))

  const son = T.tombalaDurumu(G, bas + 91 * T.ARALIK_MS)
  assert.equal(son.faz, 'bitti')
  assert.ok(son.oduller.every(Boolean))
  assert.equal(son.biletler.reduce((s, x) => s + x.fark, 0), 0)
  assert.equal(toplam(), once, 'XP basılmaz, yanmaz')
  T.tombalaDurumu(G, bas + 95 * T.ARALIK_MS)
  assert.equal(toplam(), once, 'ikinci bakış yeniden ödemez')
  assert.equal(db.prepare("SELECT SUM(games) AS n FROM kumar_oyun WHERE oyun = 'tombala'").get().n, 2)
})

test('ikinci kişi gelmezse para iade edilir, karneye yazılmaz', () => {
  T.tombalaKatil({ chatJid: G, userJid: a, fiyat: 1000, kaynak: 'wa', now: T0 })
  assert.equal(T.tombalaBaslat({ chatJid: G, userJid: a, now: T0 + 1 }), 'az')
  assert.equal(T.tombalaDurumu(G, T0 + T.LOBI_MS + 1).faz, 'iptal')
  assert.equal(xp(a), 10_000)
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM kumar_oyun').get().n, 0)
  assert.equal(T.tombalaKatil({ chatJid: G, userJid: a, fiyat: 99_999, kaynak: 'wa', now: T0 }).yetersiz, true)
})

test('bom payları: süreye göre, hiç el değiştirmediyse eşit, artık kaybolmaz', () => {
  assert.deepEqual([...B.paylar(1000, 'a', { a: 9000, b: 3000, c: 1000, d: 0 })], [['b', 750], ['c', 250], ['d', 0]])
  assert.deepEqual([...B.paylar(100, 'a', { a: 5, b: 0, c: 0, d: 0 }).values()], [34, 33, 33])
  for (let i = 0; i < 200; i += 1) {
    const s = Object.fromEntries(['a', 'b', 'c', 'd', 'e'].map((u) => [u, Math.floor(Math.random() * 20_000)]))
    assert.equal([...B.paylar(4321, 'c', s).values()].reduce((x, y) => x + y, 0), 4321)
  }
  for (let i = 0; i < 2000; i += 1) assert.ok(B.fitilKur() >= B.FITIL_EN_AZ && B.fitilKur() <= B.FITIL_EN_COK)
})

test('bom: atma kuralları, süre sayımı, patlama', () => {
  const once = toplam()
  for (const [i, u] of [a, b, c].entries()) B.bomKatil({ chatJid: G, userJid: u, fiyat: i ? 0 : 1000, kaynak: i === 2 ? 'panel' : 'wa', now: T0 })
  assert.ok(B.bomKatil({ chatJid: G, userJid: a, kaynak: 'wa', now: T0 }).sinir)
  fitil(20_000)
  const s = T0 + B.LOBI_MS
  const at = (u, hedef, now) => B.bomAt({ chatJid: G, userJid: u, hedef, now })
  assert.ok(at(a, b, s - 1).yok)
  assert.equal(at(b, a, s + 3000).degil, a)
  assert.ok(at(a, b, s + 500).erken)
  assert.ok(at(a, 'x@s', s + 3000).bulunamadi)
  assert.equal(at(a, b, s + 3000).kime, b)
  assert.ok(at(b, a, s + 5000).geri, 'atana geri atılmaz')
  assert.equal(at(b, 3, s + 9000).kime, c, 'panel sıra numarasıyla atar')
  const d1 = B.bomDurumu(G, s + 10_000)
  assert.deepEqual(d1.sureler, { [a]: 3000, [b]: 6000, [c]: 1000 })
  assert.ok(!JSON.stringify(d1).includes('fitil'))
  assert.ok(at(c, null, s + 20_001).yok, 'patladıktan sonra atılmaz')
  const son = B.bomDurumu(G, s + 20_001)
  assert.equal(son.faz, 'bitti')
  assert.equal(son.tutan, c)
  assert.deepEqual([xp(a), xp(b), xp(c)], [10_000, 11_000, 9000])
  assert.equal(toplam(), once)
})

test('bom iki kişiyle: geri atılır, sağ kalan havuzu alır', () => {
  B.bomKatil({ chatJid: G, userJid: a, fiyat: 1000, kaynak: 'wa', now: T0 })
  B.bomKatil({ chatJid: G, userJid: b, kaynak: 'wa', now: T0 })
  fitil(15_000, 1)
  const s = T0 + B.LOBI_MS
  assert.equal(B.bomAt({ chatJid: G, userJid: b, now: s + 2000 }).kime, a)
  assert.equal(B.bomAt({ chatJid: G, userJid: a, now: s + 4000 }).kime, b)
  B.bomDurumu(G, s + 60_000)
  assert.deepEqual([xp(a), xp(b)], [11_000, 9000])
})

test('bot haberleri: tombala birkaç mesajda biter, bom atışları seyreltilir, panel masası sessizdir', async () => {
  const giden = []
  const sock = { user: { id: BOT }, sendMessage: async (_g, m) => { giden.push(m) } }
  const kos = async (bas, son, adim = 1000) => { for (let n = bas; n <= son; n += adim) await ortakTuru(sock, n) }
  T.tombalaKatil({ chatJid: G, userJid: a, fiyat: 100, kaynak: 'wa', now: T0 })
  T.tombalaKatil({ chatJid: G, userJid: b, kaynak: 'panel', now: T0 })
  await kos(T0, T0 + T.LOBI_MS + 92 * T.ARALIK_MS)
  assert.match(giden[0].text, /başladı/)
  assert.match(giden.at(-1).text, /TOMBALA!/)
  assert.ok(giden.length >= 5 && giden.length <= 9, String(giden.length))
  assert.ok(giden.every((m) => !m.mentions?.length), 'tombalada kimse etiketlenmez')

  giden.length = 0
  const p0 = T0 + 1e7
  for (let i = 0; i < 3; i += 1) {
    const n = p0 + i * 100_000
    B.bomKatil({ chatJid: G, userJid: a, fiyat: 100, kaynak: 'panel', now: n })
    B.bomKatil({ chatJid: G, userJid: b, kaynak: 'panel', now: n })
    fitil(12_000)
    await kos(n, n + 99_000)
  }
  assert.equal(giden.length, 2, 'üç panel masasından biri duyurulur: açılış ve sonuç')

  giden.length = 0
  const w = p0 + 1e7
  B.bomKatil({ chatJid: G, userJid: a, fiyat: 100, kaynak: 'wa', now: w })
  B.bomKatil({ chatJid: G, userJid: b, kaynak: 'wa', now: w })
  fitil(20_000)
  const s = w + B.LOBI_MS
  await ortakTuru(sock, s + 100)
  assert.deepEqual(giden[0].mentions, [a])
  let kim = a
  for (let n = s + 1600; n < s + 19_000; n += 1600) {
    kim = B.bomAt({ chatJid: G, userJid: kim, now: n }).kime
    await ortakTuru(sock, n + 10)
  }
  await ortakTuru(sock, s + 21_000)
  assert.match(giden.at(-1).text, /BOM!/)
  assert.ok(giden.length <= 9, `20 saniyede ${giden.length} mesaj`)
})

test('komutlar: katıl, at, kullanım hataları', async () => {
  const giden = []
  const sock = { sendMessage: async (_g, m) => { giden.push(m) }, groupMetadata: async () => ({ participants: [] }) }
  const cagir = (komut, sender, ...args) => komut.execute({ sock, msg: { key: { id: '1' } }, from: G, sender, args, parsed: { isGroup: true, sender, senderPn: sender, mentions: [] } })
  await cagir(tombalaKomutu, a, 'katıl')
  assert.match(giden.at(-1).text, /Açık masa yok/)
  await cagir(tombalaKomutu, a, '1000', '9')
  assert.match(giden.at(-1).text, /1-4/)
  await cagir(tombalaKomutu, a, '1000', '2')
  assert.match(giden.at(-1).text, /MASASI AÇILDI/)
  assert.equal(giden.at(-1).text.split('```').length, 5, 'iki kart yazılır')
  await cagir(tombalaKomutu, b, '700')
  assert.match(giden.at(-1).text, /1\.000 XP/)
  await cagir(tombalaKomutu, b, 'join')
  assert.match(giden.at(-1).text, /Masadasın/)
  await cagir(bomKomutu, a, 'at')
  assert.match(giden.at(-1).text, /masada değilsin/)
  await cagir(bomKomutu, a, '500')
  await cagir(bomKomutu, b, 'katıl')
  db.prepare("UPDATE masa_tur SET baslangic = ? WHERE oyun = 'bom'").run(Date.now() - 3000)
  fitil(60_000)
  await cagir(bomKomutu, a, 'at')
  assert.equal(giden.at(-1).react.text, '💨')
  await cagir(bomKomutu, a, 'at')
  assert.match(giden.at(-1).text, /sende değil/)
})

test('panel: masa aç, otur, at; ad kaçırılır; iz canlı saniyeyle değişmez', () => {
  db.prepare("INSERT OR REPLACE INTO isimler (user_jid, ad, guncelleme) VALUES (?, '<script>x', 1)").run(a)
  const ka = { chat: G, user: a }
  const kb = { chat: G, user: b }
  assert.ok(ortakIslem('tombala', ka, { islem: 'katil', miktar: 'abc' }))
  assert.ok(ortakIslem('tombala', ka, { islem: 'katil', miktar: '100', adet: '99' }))
  assert.equal(ortakIslem('tombala', ka, { islem: 'katil', miktar: '100', adet: '3' }), '')
  assert.equal(ortakIslem('tombala', kb, { islem: 'katil' }), '')
  const p = ortakPaketi('tombala', ka)
  assert.equal(p.kumanda.split('class="tb-kart"').length, 4)
  assert.ok(p.yan.includes('&lt;script') && !p.yan.includes('<script'))

  assert.equal(ortakIslem('bom', ka, { islem: 'katil', miktar: '100' }), '')
  assert.equal(ortakIslem('bom', kb, { islem: 'katil' }), '')
  assert.equal(ortakIslem('bom', ka, { islem: 'baslat' }), '')
  db.prepare("UPDATE masa_tur SET baslangic = ? WHERE oyun = 'bom'").run(Date.now() - 3000)
  fitil(60_000)
  const n = Date.now()
  assert.equal(ortakIzi(ortakPaketi('bom', ka, n)), ortakIzi(ortakPaketi('bom', ka, n + 700)))
  assert.ok(ortakPaketi('bom', ka, n).kumanda.includes('name="hedef" value="2"'))
  assert.equal(ortakIslem('bom', ka, { islem: 'at', hedef: '2' }), '')
  assert.equal(ortakPaketi('bom', kb).tutan, 2)
  fitil(1)
  const biten = ortakPaketi('bom', ka)
  assert.equal(biten.faz, 'bitti')
  assert.ok(biten.kumanda.includes('name="miktar"'), 'biten turun oyuncusu yeni masa açabilir')
  for (const oyun of ['bom', 'tombala']) assert.ok(!/ style=|<script>/.test(ortakSayfasi(oyun, { kim: ka, cokGrup: false })))
  const l = lobi({ chat: G, grupAdi: '', cokGrup: false, durum: { xp: 1, el: null, sonuc: null }, masalar: { bom: { faz: 'lobi', kisi: 2 } } })
  assert.ok(l.includes('/oyun/bom?grup=') && l.includes('2 kişi bekliyor'))
})

test('reborn açık masayı siler', () => {
  B.bomKatil({ chatJid: G, userJid: a, fiyat: 100, kaynak: 'wa', now: T0 })
  assert.ok(rebornYap({ chatJid: G, now: T0 + 1 }))
  assert.equal(B.bomDurumu(G, T0 + 2).faz, 'bos')
})

test('barbut: beklenen dönüş, son atış karar verir, öncekiler boştur', () => {
  const agirlik = BARBUT.reduce((s, x) => s + x.agirlik, 0)
  const donus = BARBUT.reduce((s, x) => s + x.agirlik * x.carpan, 0) / agirlik
  assert.ok(donus > 0.93 && donus < 1, String(donus))
  const karar = new Map(BARBUT.map((x) => [[...x.zar].sort().join(), x.carpan]))
  let top = 0
  for (let i = 0; i < 40_000; i += 1) {
    const s = barbutAt()
    assert.ok(s.atislar.length <= 5)
    s.atislar.slice(0, -1).forEach((z) => assert.ok(!karar.has([...z].sort().join())))
    assert.equal(karar.get([...s.atislar.at(-1)].sort().join()), s.carpan)
    top += s.carpan
  }
  assert.ok(Math.abs(top / 40_000 - donus) < 0.03)
})

test('penaltı: her golde dönüş ~%96, gol kaleci başka yerdeyken', () => {
  for (let n = 1; n <= SUT; n += 1) {
    const donus = penaltiCarpani(n) * (2 / 3) ** n
    assert.ok(donus > 0.93 && donus <= 0.96, `${n}: ${donus}`)
  }
  assert.equal(penaltiCarpani(0), 1)
  assert.equal(sutCek('sol', false, () => 0).gol, false)
  assert.equal(sutCek('sol', false, () => 1).gol, true)
  assert.equal(yonCoz('SAĞ'), 'sağ')
  assert.equal(yonCoz('left'), 'sol')
  assert.equal(yonCoz('x'), null)
})

test('penaltı WhatsApp: gol, çek, kaçırınca yanar', async () => {
  const giden = []
  const sock = { sendMessage: async (_g, m) => { giden.push(m.text); return { key: { id: `m${giden.length}` } } } }
  const cevap = (body) => getGame(G).onAnswer({ sock, msg: {}, parsed: { sender: a }, state: getGame(G), body })
  let cekti = false
  let yandi = false
  for (let i = 0; i < 200 && !(cekti && yandi); i += 1) {
    const once = xp(a)
    await penaltiBasla({ sock, msg: {}, from: G, sender: a, miktar: 10 })
    await cevap('sol')
    if (getGame(G)) {
      await cevap('çek')
      assert.equal(xp(a) - once, Math.floor(10 * penaltiCarpani(1)) - 10)
      cekti = true
    } else {
      assert.equal(xp(a) - once, -10)
      yandi = true
    }
    assert.equal(getGame(G), null)
  }
  assert.ok(cekti && yandi)
  endGame(G)
})

test('panel: barbut XP ve coinle, penaltı eli ve sayfaları', () => {
  let saat = 1
  const m = kumarMotoru({ saat: () => (saat += 1000), zamanlayici: () => 0, temizle: () => {} })
  const kim = { chat: G, user: a, numara: '1', lid: '1' }
  m.tekOyna(kim, { oyun: 'barbut', miktar: '100', secim: '' })
  let dr = m.durum(kim)
  assert.ok(dr.sonuc.sonuc.atislar.length)
  assert.ok(oyunSayfasi({ chat: G, oyun: 'barbut', cokGrup: false, durum: dr }).includes('zar-cift'))
  coinAyarla({ chatJid: G, userJid: a, adet: 50 })
  m.tekOyna(kim, { oyun: 'barbut', miktar: '5', secim: '', para: 'coin' })
  assert.equal(m.durum(kim).sonuc.varlik?.tur, 'coin')

  m.basla(kim, { oyun: 'penaltı', miktar: '100', secim: '' })
  dr = m.durum(kim)
  assert.equal(dr.el.oyun, 'penaltı')
  assert.ok(oyunSayfasi({ chat: G, oyun: 'penaltı', cokGrup: false, durum: dr }).includes('bekliyor'))
  m.hamle(kim, { hamle: 'yukarı' })
  assert.ok(m.durum(kim).el.uyari)
  m.hamle(kim, { hamle: 'sol' })
  dr = m.durum(kim)
  const sayfa = oyunSayfasi({ chat: G, oyun: 'penaltı', cokGrup: false, durum: dr })
  assert.ok(sayfa.includes(dr.el ? 'pn-sahne gol' : 'pn-sahne kurtardi'))
  if (dr.el) {
    m.hamle(kim, { hamle: 'çek' })
    assert.equal(m.durum(kim).sonuc.fark, 44)
  }
})
