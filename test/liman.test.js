// Sisli Liman (Faz 107, Faz 134): kurallar ve panel motorunun akışı. Zamanlayıcılar elle çalıştırılır.
import { test } from 'node:test'
import assert from 'node:assert/strict'

process.env.STATS_DB = ':memory:'
// Eski testler son ekonomi seviyesinin rakamlarını bekler (Faz 140).
process.env.YENI_GRUP_SEVIYE = '4'
process.env.LOG_LEVEL = 'silent'

const { gunduzKarari, yargiKarari, geceCoz, kazanan, rolListesi, rolDagit, MIN_OYUNCU, MAX_OYUNCU, ROLLER, kotuMu } = await import('../lib/liman.js')
const { limanMotoru } = await import('../panel/liman.js')
const { limanIcerik } = await import('../panel/limanSayfalari.js')

test('rol listesi kişi sayısına göre, oyun başlar başlamaz bitmez', () => {
  assert.deepEqual(rolListesi(4).sort(), ['bekci', 'hekim', 'halk', 'kacakci'].sort())
  for (let n = MIN_OYUNCU; n <= MAX_OYUNCU; n += 1) {
    for (const rnd of [() => 0, () => 1]) {
      const r = rolListesi(n, rnd)
      assert.equal(r.length, n)
      assert.ok(r.every((x) => ROLLER[x]), 'bilinmeyen rol yok')
      assert.equal(kazanan(r.map((rol) => ({ rol, canli: true }))), null, `${n} kişide oyun başlar başlamaz bitmemeli`)
    }
    assert.equal(rolDagit(n).length, n)
  }
  assert.equal(rolListesi(7).filter(kotuMu).length, 2)
  assert.equal(rolListesi(11).filter(kotuMu).length, 3)
  assert.ok(rolListesi(9).includes('reis'))
  assert.ok(rolListesi(13).includes('korsan'))
  // 15 kişide bütün roller sahnede.
  const on5 = rolListesi(15, () => 0)
  for (const r of ['bekci', 'hekim', 'muhafiz', 'gumrukcu', 'meyhaneci', 'zipkinci', 'kaptan', 'telsizci', 'reis', 'kacakci', 'meczup', 'korsan', 'yolcu']) assert.ok(on5.includes(r), r)
})

test('gündüz ve yargı kararı: eşitlikte kimse, kaptan 3 sayılır', () => {
  assert.equal(gunduzKarari(new Map([['a', 'x'], ['b', 'x'], ['c', 'y']])), 'x')
  assert.equal(gunduzKarari(new Map([['a', 'x'], ['b', 'y']])), null)
  assert.equal(gunduzKarari(new Map([['a', 'pas'], ['b', 'pas'], ['c', 'x']])), null)
  assert.equal(gunduzKarari(new Map([['k', 'y'], ['a', 'x'], ['b', 'x']]), (j) => (j === 'k' ? 3 : 1)), 'y')
  assert.equal(yargiKarari(new Map([['a', 'suclu'], ['b', 'masum']])), false)
  assert.equal(yargiKarari(new Map([['a', 'suclu'], ['b', 'suclu'], ['c', 'masum']])), true)
})

const kisi = (jid, rol, canli = true) => ({ jid, ad: jid.toUpperCase(), rol, canli })
const eylem = (pairs) => new Map(pairs.map(([k, h]) => [k, { hedef: h }]))

test('gece: hekim kurtarır, muhafız saldırganla ölür, meyhaneci oyalar', () => {
  const o = [kisi('k', 'kacakci'), kisi('h', 'hekim'), kisi('m', 'muhafiz'), kisi('y', 'meyhaneci'), kisi('a', 'halk'), kisi('b', 'bekci')]
  let r = geceCoz({ oyuncular: o, eylemler: eylem([['k', 'a'], ['h', 'a']]), gun: 1 }, () => 0)
  assert.equal(r.olenler.length, 0)
  assert.ok(r.notlar.get('h')[0].includes('kurtardın'))

  r = geceCoz({ oyuncular: o, eylemler: eylem([['k', 'a'], ['m', 'a']]), gun: 1 }, () => 0)
  assert.deepEqual(r.olenler.map((x) => x.jid).sort(), ['k', 'm'])

  r = geceCoz({ oyuncular: o, eylemler: eylem([['k', 'a'], ['y', 'k']]), gun: 1 }, () => 0)
  assert.equal(r.olenler.length, 0, 'oyalanan kaçakçı öldüremez')
  assert.ok(r.notlar.get('k')[0].includes('meyhane'))

  r = geceCoz({ oyuncular: o, eylemler: eylem([['k', 'a']]), gun: 1 }, () => 0)
  assert.deepEqual(r.olenler.map((x) => x.jid), ['a'])
})

test('gece: fener reisi temiz, kalpazanın damgasını şüpheli görür; gümrük ziyareti söyler', () => {
  const o = [kisi('r', 'reis'), kisi('f', 'kalpazan'), kisi('b', 'bekci'), kisi('g', 'gumrukcu'), kisi('a', 'halk'), kisi('c', 'halk')]
  let r = geceCoz({ oyuncular: o, eylemler: eylem([['b', 'r'], ['g', 'r'], ['r', 'a']]), gun: 2 }, () => 0)
  assert.match(r.notlar.get('b')[0], /temiz/)
  assert.match(r.notlar.get('g')[0], /A/)
  r = geceCoz({ oyuncular: o, eylemler: eylem([['b', 'c'], ['f', 'c']]), gun: 2 }, () => 0)
  assert.match(r.notlar.get('b')[0], /ŞÜPHELİ/)
  r = geceCoz({ oyuncular: o, eylemler: eylem([['g', 'a']]), gun: 2 }, () => 0)
  assert.match(r.notlar.get('g')[0], /çıkmadı/)
})

test('gece: zıpkıncı masumu vurursa ölür, yelek kurtarır, şantaj not düşer', () => {
  const o = [kisi('z', 'zipkinci'), kisi('a', 'halk'), kisi('k', 'kacakci'), kisi('y', 'yolcu'), kisi('s', 'santajci')]
  let r = geceCoz({ oyuncular: o, eylemler: eylem([['z', 'a']]), gun: 2 }, () => 0)
  assert.deepEqual(r.olenler.map((x) => x.jid).sort(), ['a', 'z'])
  r = geceCoz({ oyuncular: o, eylemler: eylem([['z', 'k']]), gun: 2 }, () => 0)
  assert.deepEqual(r.olenler.map((x) => x.jid), ['k'])
  assert.equal(r.harcanan.get('z'), 'zipkin')
  r = geceCoz({ oyuncular: o, eylemler: eylem([['k', 'y'], ['y', 'y'], ['s', 'a']]), gun: 2 }, () => 0)
  assert.equal(r.olenler.length, 0)
  assert.equal(r.harcanan.get('y'), 'yelek')
  assert.ok(r.susturulan.has('a'))
})

test('kazanan: liman, kaçakçı, korsan ve kimse', () => {
  const o = (rol, canli = true) => ({ rol, canli })
  assert.equal(kazanan([o('kacakci', false), o('halk')]), 'liman')
  assert.equal(kazanan([o('kacakci'), o('halk')]), 'kacakci')
  assert.equal(kazanan([o('kacakci'), o('halk'), o('bekci')]), null)
  assert.equal(kazanan([o('korsan'), o('halk')]), 'korsan')
  assert.equal(kazanan([o('korsan'), o('kacakci')]), null, 'korsan yaşarken kaçakçı kazanamaz')
  assert.equal(kazanan([o('korsan'), o('halk'), o('halk')]), null)
  assert.equal(kazanan([o('halk', false)]), 'yok')
})

function kurulum() {
  let simdi = 1_000_000
  const zamanlar = []
  const oduller = []
  const bultenler = []
  const motor = limanMotoru({
    saat: () => simdi,
    zamanlayici: (fn) => { const z = { fn, iptal: false }; zamanlar.push(z); return z },
    temizle: (z) => { z.iptal = true },
    rnd: () => 0,
    odulVer: (chat, user, taban) => { oduller.push([user, taban, chat]); return taban },
    bulten: (chat, metin) => bultenler.push(metin),
    ad: (jid) => jid.toUpperCase(),
  })
  const islemKim = (kim, alanlar) => {
    simdi += 1000
    return motor.islem(kim, alanlar)
  }
  const islem = (user, alanlar) => islemKim({ chat: 'g', user }, alanlar)
  const sureDoldur = () => {
    const z = zamanlar.filter((x) => !x.iptal).at(-1)
    z.iptal = true
    z.fn()
  }
  return { motor, islem, islemKim, sureDoldur, oduller, bultenler, masa: () => motor._masalar.get('g') }
}

test('motor: lobi, gece, gündüz, savunma, yargı ve liman zaferi', () => {
  const { motor, islem, sureDoldur, oduller, bultenler, masa } = kurulum()
  let haber = 0
  motor.dinle(() => { haber += 1 })
  assert.deepEqual(islem('a', { islem: 'kur' }), {})
  assert.ok(islem('a', { islem: 'kur' }).hata, 'ikinci masa kurulmaz')
  for (const k of ['b', 'c']) islem(k, { islem: 'katil' })
  assert.ok(islem('a', { islem: 'basla' }).hata, '3 kişiyle başlamaz')
  islem('d', { islem: 'katil' })
  assert.ok(islem('b', { islem: 'basla' }).hata, 'yalnızca kuran başlatır')
  assert.deepEqual(islem('a', { islem: 'basla' }), {})
  assert.equal(masa().durum, 'gece')
  assert.ok(haber > 0, 'dinleyiciye haber gider')

  const rolu = (r) => masa().oyuncular.find((o) => o.rol === r).jid
  const kacakci = rolu('kacakci')
  const hekim = rolu('hekim')
  const bekci = rolu('bekci')
  const halk = rolu('halk')

  // Görünüm: rol yalnızca sahibine görünür, sohbet kimlik taşımaz.
  const g = motor.gorunum({ chat: 'g', user: halk })
  assert.equal(g.ben.rol, 'halk')
  assert.equal(g.masa.oyuncular.find((o) => o.jid === kacakci).rol, null)
  assert.ok(g.masa.sohbet.every((s) => !('kim' in s)))
  assert.ok(islem(halk, { islem: 'yaz', metin: 'selam' }).hata, 'gece genel sohbet kapalı')
  assert.deepEqual(islem(kacakci, { islem: 'yaz', metin: 'kimi alalım' }), {})
  assert.equal(motor.gorunum({ chat: 'g', user: halk }).masa.sohbet.some((s) => s.metin === 'kimi alalım'), false, 'kaçakçı sohbeti gizli')
  assert.equal(motor.gorunum({ chat: 'g', user: kacakci }).masa.oyuncular.find((o) => o.jid === kacakci).balon?.metin, 'kimi alalım', 'balon görünür')

  // Seçilebilir hedefler: kaçakçı kendini seçemez.
  const kg = motor.gorunum({ chat: 'g', user: kacakci })
  assert.equal(kg.masa.oyuncular.find((o) => o.jid === kacakci).secilebilir, false)
  assert.equal(kg.masa.oyuncular.find((o) => o.jid === halk).secilebilir, true)
  assert.ok(islem(kacakci, { islem: 'eylem', hedef: kacakci }).hata)

  // Gece: herkes seçince erken biter; hekim kurtarır.
  islem(kacakci, { islem: 'eylem', hedef: halk })
  islem(hekim, { islem: 'eylem', hedef: halk })
  islem(bekci, { islem: 'eylem', hedef: kacakci })
  assert.equal(masa().durum, 'gunduz')
  assert.ok(masa().oyuncular.every((o) => o.canli), 'hekim kurtardı')
  assert.match(motor.gorunum({ chat: 'g', user: bekci }).ben.notlar[0], /ŞÜPHELİ/)

  // Gündüz oy, oy çizgisi herkese açık; aynı kişiye ikinci oy geri alır.
  islem(hekim, { islem: 'oy', hedef: kacakci })
  assert.equal(motor.gorunum({ chat: 'g', user: halk }).masa.oyuncular.find((o) => o.jid === hekim).oyHedef, kacakci)
  islem(hekim, { islem: 'oy', hedef: kacakci })
  assert.equal(masa().oylar.has(hekim), false)
  for (const k of [hekim, halk, bekci]) islem(k, { islem: 'oy', hedef: kacakci })
  islem(kacakci, { islem: 'oy', hedef: 'pas' })
  assert.equal(masa().durum, 'savunma')
  assert.equal(masa().sanik, kacakci)
  assert.ok(islem(halk, { islem: 'yaz', metin: 'yalan' }).hata, 'savunmada yalnızca sanık konuşur')
  assert.deepEqual(islem(kacakci, { islem: 'yaz', metin: 'masumum' }), {})

  sureDoldur()
  assert.equal(masa().durum, 'yargi')
  assert.ok(islem(kacakci, { islem: 'karar', hedef: 'masum' }).hata, 'sanık kendi davasında oy veremez')
  for (const k of [hekim, halk, bekci]) islem(k, { islem: 'karar', hedef: 'suclu' })
  assert.equal(masa().durum, 'bitti')
  assert.equal(masa().sonuc, 'liman')
  assert.deepEqual(oduller.map(([u]) => u).sort(), [bekci, hekim, halk].sort())
  assert.equal(bultenler.length, 1)
  const son = motor.gorunum({ chat: 'g', user: halk })
  assert.ok(son.masa.oyuncular.every((o) => o.rol), 'bitince bütün roller açılır')
  const html = limanIcerik('g', son).metin
  assert.match(html, /Liman kazandı/)
  assert.match(html, /class="arena-svg arena-genis"/)
  assert.doesNotMatch(html, /style=/, 'CSP: satır içi stil yok')

  assert.deepEqual(islem('b', { islem: 'kur' }), {})
  assert.equal(masa().durum, 'lobi')
})

test('motor: yargıda bırakılan geceye döner, kaçan ölür, kaçakçılar sayıca yetişince kazanır', () => {
  const { islem, sureDoldur, masa } = kurulum()
  islem('a', { islem: 'kur' })
  for (const k of ['b', 'c', 'd']) islem(k, { islem: 'katil' })
  islem('a', { islem: 'basla' })
  sureDoldur() // gece biter, kimse bir şey yapmadı
  assert.equal(masa().durum, 'gunduz')
  const limanlilar = masa().oyuncular.filter((o) => o.rol !== 'kacakci')
  const kacakci = masa().oyuncular.find((o) => o.rol === 'kacakci')
  for (const o of limanlilar) islem(o.jid, { islem: 'oy', hedef: limanlilar[0].jid === o.jid ? kacakci.jid : limanlilar[0].jid })
  islem(kacakci.jid, { islem: 'oy', hedef: limanlilar[0].jid })
  assert.equal(masa().durum, 'savunma')
  sureDoldur()
  sureDoldur() // kimse karar vermedi: bırakılır
  assert.equal(masa().durum, 'gece')
  assert.equal(masa().gun, 2)
  islem(limanlilar[0].jid, { islem: 'cik' })
  islem(limanlilar[1].jid, { islem: 'cik' })
  assert.equal(masa().sonuc, 'kacakci')
})

test('motor: kaptan açıklayınca oyu 3 sayılır, telsizci ölülere adsız yazar', () => {
  const { motor, islem, sureDoldur, masa } = kurulum()
  islem('a', { islem: 'kur' })
  for (const k of ['b', 'c', 'd']) islem(k, { islem: 'katil' })
  islem('a', { islem: 'basla' })
  const [k, x, y, z] = masa().oyuncular
  k.rol = 'kaptan'
  x.rol = 'telsizci'
  y.rol = 'kacakci'
  z.rol = 'halk'
  z.canli = false
  assert.deepEqual(islem(x.jid, { islem: 'yaz', metin: 'beni duyan var mı', kanal: 'olu' }), {})
  const oluGorur = motor.gorunum({ chat: 'g', user: z.jid }).masa
  const telsiz = oluGorur.sohbet.find((s) => s.metin === 'beni duyan var mı')
  assert.match(telsiz.ad, /Telsiz/)
  assert.equal(oluGorur.oyuncular.find((o) => o.jid === x.jid).balon, null, 'telsiz balonu ele vermez')
  sureDoldur()
  assert.equal(masa().durum, 'gunduz')
  assert.deepEqual(islem(k.jid, { islem: 'acikla' }), {})
  assert.equal(motor.gorunum({ chat: 'g', user: y.jid }).masa.oyuncular.find((o) => o.jid === k.jid).rol, 'kaptan')
  islem(k.jid, { islem: 'oy', hedef: y.jid })
  islem(y.jid, { islem: 'oy', hedef: x.jid })
  islem(x.jid, { islem: 'oy', hedef: k.jid })
  assert.equal(masa().sanik, y.jid, 'kaptanın 3 oyu kazanır')
})

test('sayfa: masa yokken kurma düğmesi, değerler kaçırılır', () => {
  assert.match(limanIcerik('g<x>', { masa: null }).metin, /name="islem" value="kur"/)
  assert.doesNotMatch(limanIcerik('g<x>', { masa: null }).metin, /g<x>/)
})

test('masa: kuranla ortak grubu olan herkes, hangi grubu seçerse seçsin aynı lobiyi görür', () => {
  const { motor, islemKim, oduller, bultenler } = kurulum()
  const iki = (chat, a, b) => ({ chat, user: chat === 'g1' ? a : b, uyelikler: [{ chat: 'g1', user: a }, { chat: 'g2', user: b }] })
  // Ali g1'de numarasıyla, g2'de LID'iyle görünür.
  const ali = iki('g1', 'ali', 'ali-lid')
  const ayse = iki('g2', 'ayse', 'ayse')
  const can = { chat: 'g2', user: 'can', uyelikler: [{ chat: 'g2', user: 'can' }] }
  const ece = { chat: 'g1', user: 'ece', uyelikler: [{ chat: 'g1', user: 'ece' }] }
  const yabanci = { chat: 'g3', user: 'x', uyelikler: [{ chat: 'g3', user: 'x' }] }

  assert.equal(motor.surum(can), 0)
  assert.deepEqual(islemKim(ali, { islem: 'kur' }), {})
  for (const k of [ayse, can, ece]) {
    assert.equal(motor.gorunum(k).masa?.durum, 'lobi')
    assert.equal(motor.acikLobi(k), 1)
    assert.equal(motor.surum(k), motor.surum(ali))
  }
  assert.equal(motor.gorunum(yabanci).masa, null, 'ortak grubu olmayan görmez')
  assert.ok(islemKim(can, { islem: 'kur' }).hata, 'açık lobi varken ikinci lobi kurulmaz')
  const aliG2 = iki('g2', 'ali', 'ali-lid')
  assert.equal(motor.gorunum(aliG2).ben.jid, 'ali', 'öteki gruptan da aynı koltukta')
  islemKim(aliG2, { islem: 'katil' })
  assert.equal(motor._masalar.get('g1').oyuncular.length, 1, 'iki kez oturulmaz')

  for (const k of [ayse, ece]) assert.deepEqual(islemKim(k, { islem: 'katil' }), {})
  assert.deepEqual(islemKim(can, { islem: 'katil' }), {})
  const surum = motor.surum(aliG2)
  assert.deepEqual(islemKim(aliG2, { islem: 'basla' }), {}, 'kuran öteki grubundan da başlatır')
  assert.ok(motor.surum(can) > surum)

  // Süren oyunu izleyen başka gruptaki kişi kendi grubunda lobi açabilir; oynayan kendi masasında kalır.
  const deniz = { chat: 'g2', user: 'deniz', uyelikler: [{ chat: 'g2', user: 'deniz' }] }
  assert.equal(motor.gorunum(deniz).masa.durum, 'gece')
  assert.deepEqual(islemKim(deniz, { islem: 'kur' }), {})
  assert.equal(motor.gorunum(deniz).masa.durum, 'lobi')
  assert.equal(motor.gorunum(can).masa.durum, 'gece')

  // Kaçakçı kaçınca liman kazanır: ödül herkesin oturduğu gruba, bülten iki gruba da düşer.
  const kacakci = motor._masalar.get('g1').oyuncular.find((o) => o.rol === 'kacakci').jid
  islemKim([ali, ayse, can, ece].find((k) => k.user === kacakci), { islem: 'cik' })
  assert.equal(motor._masalar.get('g1').sonuc, 'liman')
  for (const [user, , chat] of oduller) assert.equal(chat, ['ayse', 'can'].includes(user) ? 'g2' : 'g1')
  assert.equal(oduller.length, 3)
  assert.equal(bultenler.length, 2)
})

test('sürüm numarası kapanıp yeniden kurulan masada tekrar etmez', () => {
  const { motor, islem } = kurulum()
  islem('a', { islem: 'kur' })
  const ilk = motor.surum({ chat: 'g', user: 'b' })
  islem('a', { islem: 'iptal' })
  assert.equal(motor.surum({ chat: 'g', user: 'b' }), 0)
  islem('a', { islem: 'kur' })
  assert.ok(motor.surum({ chat: 'g', user: 'b' }) > ilk)
})
