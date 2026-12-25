// .kaçak: beklenen dönüş, sefer akışı ve ödeme. Veritabanı bellekte açılır.
import { test } from 'node:test'
import assert from 'node:assert/strict'

process.env.LOG_LEVEL = 'silent'
process.env.STATS_DB = ':memory:'
// Eski testler son ekonomi seviyesinin rakamlarını bekler (Faz 140).
process.env.YENI_GRUP_SEVIYE = '4'

const { getDb } = await import('../lib/db.js')
const { BIRIM } = await import('../lib/kripto.js')
const { GUNLUK_MAL, gununMallari, KAMYON_AZAMI, MALLAR, RUSVET_IADE, SEHIRLER, seferOrani } = await import('../lib/kacak.js')
const { urunKoduyla } = await import('../lib/sulymarket.js')
const { iflasEt, kacakDurumu, kacakYolla, karaborsaDurumu, xpAyarla } = await import('../lib/stats.js')

const T = new Date('2026-06-10T12:00:00+03:00').getTime()
const SAAT = 3_600_000
const db = getDb()
let sayac = 0
const kisi = (suly = 1000) => {
  const kim = { chatJid: `12036377000${++sayac}@g.us`, userJid: 'a' }
  db.prepare('INSERT INTO kripto (chat_jid, user_jid, birim) VALUES (?, ?, ?)').run(kim.chatJid, 'a', suly * BIRIM)
  return kim
}
const ver = (kim, kod) => db.prepare('INSERT INTO karaborsa (chat_jid, user_jid, kod, adet) VALUES (?, ?, ?, 1)').run(kim.chatJid, 'a', kod)
const elde = (kim, kod) => karaborsaDurumu({ ...kim, now: T }).envanter.find((e) => e.kod === kod)?.adet ?? 0

test('hiçbir sefer Suly basmaz: VPN ve rüşvetin fiyatı düşülünce beklenen dönüş %100\'ün altında', () => {
  const vpnPayi = urunKoduyla('vpn').fiyat / KAMYON_AZAMI
  const rusvetPayi = urunKoduyla('rusvet').fiyat / KAMYON_AZAMI
  for (const sehir of SEHIRLER) {
    for (let carpan = 70; carpan <= 130; carpan++) {
      for (const vpn of [false, true]) {
        const { kar, risk } = seferOrani({ carpan }, sehir, vpn)
        const p = risk / 100
        const donus = (1 - p) * (1 + kar / 100) - (vpn ? vpnPayi : 0)
        const rusvetli = donus + p * (RUSVET_IADE / 100 - rusvetPayi)
        if (!vpn) assert.ok(donus > 0.88 && donus <= 0.93, `${sehir.kod} ${carpan}: ${donus}`)
        assert.ok(donus < 1 && rusvetli < 1, `${sehir.kod} ${carpan} vpn=${vpn}: ${donus} ${rusvetli}`)
      }
    }
  }
})

test('günün malları gün boyu aynı, farklı günde değişir', () => {
  const a = gununMallari('g', '2026-06-10')
  assert.equal(new Set(a.map((m) => m.kod)).size, GUNLUK_MAL)
  assert.deepEqual(a, gununMallari('g', '2026-06-10'))
  assert.ok(Array.from({ length: 10 }, (_, i) => JSON.stringify(gununMallari('g', `2026-07-${10 + i}`))).some((x) => x !== JSON.stringify(a)))
  assert.ok(a.every((m) => m.carpan >= 70 && m.carpan <= 130 && MALLAR.some((x) => x.kod === m.kod)))
})

test('sefer: bedel düşer, süre dolunca bir kez ödenir, tek kamyon', () => {
  const kim = kisi()
  const [mal] = kacakDurumu({ ...kim, now: T }).mallar
  const s = kacakYolla({ ...kim, mal: mal.kod, sehir: 'bursa', adet: 2, rnd: () => 99, now: T })
  assert.equal(s.bedel, 2 * mal.birimFiyat * BIRIM)
  assert.equal(kacakDurumu({ ...kim, now: T }).birim, 1000 * BIRIM - s.bedel)
  assert.ok(kacakYolla({ ...kim, mal: mal.kod, sehir: 'bursa', adet: 1, now: T }).hata.includes('zaten yolda'))
  const yolda = kacakDurumu({ ...kim, now: T + SAAT - 1 })
  assert.equal(yolda.sefer.durum, 'yolda')
  assert.equal('baskin' in yolda.sefer, false)
  xpAyarla({ ...kim, miktar: 1 })
  db.prepare('UPDATE stats SET xp = -5 WHERE chat_jid = ?').run(kim.chatJid)
  db.prepare('DELETE FROM kripto WHERE chat_jid = ?').run(kim.chatJid)
  assert.equal(iflasEt({ ...kim, now: T }).kacak, true)

  const bitti = kacakDurumu({ ...kim, now: T + SAAT })
  assert.equal(bitti.yeni, true)
  assert.equal(bitti.birim, s.kazanc)
  const tekrar = kacakDurumu({ ...kim, now: T + 2 * SAAT })
  assert.equal(tekrar.yeni, false)
  assert.equal(tekrar.birim, s.kazanc)
})

test('yakalanınca mal gider; rüşvet bir kısmını kurtarır, varınca çanta geri gelir', () => {
  const yalin = kisi()
  const mal = kacakDurumu({ ...yalin, now: T }).mallar[0].kod
  const s = kacakYolla({ ...yalin, mal, sehir: 'berlin', adet: 1, rnd: () => 0, now: T })
  assert.equal(kacakDurumu({ ...yalin, now: s.bitis }).birim, 1000 * BIRIM - s.bedel)

  for (const [zar, kalan] of [[0, 0], [99, 1]]) {
    const kim = kisi()
    ver(kim, 'vpn')
    ver(kim, 'rusvet')
    const m = kacakDurumu({ ...kim, now: T }).mallar[0].kod
    const r = kacakYolla({ ...kim, mal: m, sehir: 'berlin', adet: 'hepsi', vpn: true, rusvet: true, rnd: () => zar, now: T })
    assert.ok(r.bedel <= KAMYON_AZAMI * 2 * BIRIM)
    assert.equal(elde(kim, 'vpn'), 0)
    assert.equal(elde(kim, 'rusvet'), 0)
    const d = kacakDurumu({ ...kim, now: r.bitis })
    assert.equal(d.sefer.odeme, zar ? r.kazanc : Math.floor(r.bedel * RUSVET_IADE / 100))
    assert.equal(elde(kim, 'rusvet'), kalan)
  }
})

test('sefer engelleri hiçbir şey harcamaz', () => {
  const kim = kisi(1)
  const { mallar } = kacakDurumu({ ...kim, now: T })
  const pahali = mallar.at(-1)
  const dene = (ek) => kacakYolla({ ...kim, mal: pahali.kod, sehir: 'bursa', adet: 1, now: T, ...ek })
  assert.ok(dene({}).hata.includes('Suly gerekiyor'))
  assert.ok(dene({ adet: 1_000_000 }).hata.includes('en çok'))
  assert.ok(dene({ mal: MALLAR.find((m) => !mallar.some((x) => x.kod === m.kod)).kod }).hata.includes('satılmıyor'))
  db.prepare('UPDATE kripto SET birim = ? WHERE chat_jid = ?').run(1000 * BIRIM, kim.chatJid)
  assert.ok(dene({ vpn: true }).hata.includes('VPN'))
  assert.ok(dene({ rusvet: true }).hata.includes('Rüşvet'))
  db.prepare('INSERT INTO hapis (chat_jid, user_jid, bitis, kefalet) VALUES (?, ?, ?, 0)').run(kim.chatJid, 'a', T + SAAT)
  assert.ok(dene({}).hata.includes('Hapisteyken'))
  assert.equal(kacakDurumu({ ...kim, now: T }).birim, 1000 * BIRIM)
})
