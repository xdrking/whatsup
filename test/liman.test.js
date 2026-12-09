// Sisli Liman (Faz 107): kurallar ve panel motorunun akışı. Zamanlayıcılar elle çalıştırılır.
import { test } from 'node:test'
import assert from 'node:assert/strict'

process.env.STATS_DB = ':memory:'
process.env.LOG_LEVEL = 'silent'

const { gunduzKarari, geceSonucu, kazanan, rolListesi, rolDagit, MIN_OYUNCU } = await import('../lib/liman.js')
const { limanMotoru } = await import('../panel/liman.js')
const { limanIcerik } = await import('../panel/limanSayfalari.js')

test('rol listesi kişi sayısına göre', () => {
  assert.deepEqual(rolListesi(4).sort(), ['bekci', 'hekim', 'halk', 'kacakci'].sort())
  const yedi = rolListesi(7)
  assert.equal(yedi.filter((r) => r === 'kacakci').length, 2)
  assert.ok(yedi.includes('meczup'))
  assert.equal(rolListesi(11).filter((r) => r === 'kacakci').length, 3)
  for (let n = MIN_OYUNCU; n <= 15; n += 1) {
    const r = rolDagit(n)
    assert.equal(r.length, n)
    assert.equal(kazanan(r.map((rol) => ({ rol, canli: true }))), null, `${n} kişide oyun başlar başlamaz bitmemeli`)
  }
})

test('gündüz: eşitlik ve pas kimseyi asmaz', () => {
  assert.equal(gunduzKarari(new Map([['a', 'x'], ['b', 'x'], ['c', 'y']])), 'x')
  assert.equal(gunduzKarari(new Map([['a', 'x'], ['b', 'y']])), null)
  assert.equal(gunduzKarari(new Map([['a', 'pas'], ['b', 'pas'], ['c', 'x']])), null)
  assert.equal(gunduzKarari(new Map()), null)
})

test('gece: hekim koruyunca kurtulur, oy yoksa kimse ölmez', () => {
  assert.deepEqual(geceSonucu({ kacakciOylari: new Map([['k', 'a']]), korunan: 'a' }), { hedef: 'a', kurtuldu: true })
  assert.deepEqual(geceSonucu({ kacakciOylari: new Map([['k', 'a']]), korunan: 'b' }), { hedef: 'a', kurtuldu: false })
  assert.deepEqual(geceSonucu({ kacakciOylari: new Map(), korunan: null }), { hedef: null, kurtuldu: false })
})

test('kazanan', () => {
  const o = (rol, canli = true) => ({ rol, canli })
  assert.equal(kazanan([o('kacakci', false), o('halk')]), 'liman')
  assert.equal(kazanan([o('kacakci'), o('halk')]), 'kacakci')
  assert.equal(kazanan([o('kacakci'), o('halk'), o('bekci')]), null)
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
    odulVer: (chat, user, taban) => { oduller.push([user, taban]); return taban },
    bulten: (chat, metin) => bultenler.push(metin),
    ad: (jid) => jid.toUpperCase(),
  })
  const islem = (user, alanlar) => {
    simdi += 1000
    return motor.islem({ chat: 'g', user }, alanlar)
  }
  const sureDoldur = () => {
    const z = zamanlar.filter((x) => !x.iptal).at(-1)
    z.iptal = true
    z.fn()
  }
  return { motor, islem, sureDoldur, oduller, bultenler, masa: () => motor._masalar.get('g') }
}

test('motor: lobi, başlatma, gece, gündüz ve liman zaferi', () => {
  const { motor, islem, sureDoldur, oduller, bultenler, masa } = kurulum()
  const kisiler = ['a', 'b', 'c', 'd']
  assert.deepEqual(islem('a', { islem: 'kur' }), {})
  assert.ok(islem('a', { islem: 'kur' }).hata, 'ikinci masa kurulmaz')
  for (const k of kisiler.slice(1, 3)) islem(k, { islem: 'katil' })
  assert.ok(islem('a', { islem: 'basla' }).hata, '3 kişiyle başlamaz')
  islem('d', { islem: 'katil' })
  assert.ok(islem('b', { islem: 'basla' }).hata, 'yalnızca kuran başlatır')
  assert.deepEqual(islem('a', { islem: 'basla' }), {})
  assert.equal(masa().durum, 'gece')

  const rolu = (r) => masa().oyuncular.find((o) => o.rol === r).jid
  const kacakci = rolu('kacakci')
  const hekim = rolu('hekim')
  const bekci = rolu('bekci')
  const halk = rolu('halk')

  // Görünüm: rol yalnızca sahibine görünür.
  const g = motor.gorunum({ chat: 'g', user: halk })
  assert.equal(g.ben.rol, 'halk')
  assert.equal(g.masa.oyuncular.find((o) => o.jid === kacakci).rol, null)
  assert.ok(islem(halk, { islem: 'yaz', metin: 'selam' }).hata, 'gece genel sohbet kapalı')
  assert.deepEqual(islem(kacakci, { islem: 'yaz', metin: 'kimi alalım' }), {})
  assert.equal(motor.gorunum({ chat: 'g', user: halk }).masa.sohbet.some((s) => s.metin === 'kimi alalım'), false, 'kaçakçı sohbeti gizli')

  // Gece: kaçakçı halkı hedef alır, hekim halkı korur, bekçi kaçakçıya bakar. Herkes yapınca gece erken biter.
  assert.ok(islem(kacakci, { islem: 'eylem', hedef: kacakci }).hata)
  islem(kacakci, { islem: 'eylem', hedef: halk })
  islem(hekim, { islem: 'eylem', hedef: halk })
  islem(bekci, { islem: 'eylem', hedef: kacakci })
  assert.equal(masa().durum, 'gunduz')
  assert.ok(masa().oyuncular.every((o) => o.canli), 'hekim kurtardı')
  assert.match(motor.gorunum({ chat: 'g', user: bekci }).ben.notlar[0], /KAÇAKÇI/)

  // Gündüz: süre dolunca oy yoksa kimse asılmaz, ikinci geceye geçilir.
  sureDoldur()
  assert.equal(masa().durum, 'gece')
  assert.equal(masa().gun, 2)
  islem(kacakci, { islem: 'eylem', hedef: bekci })
  islem(hekim, { islem: 'eylem', hedef: hekim })
  assert.ok(islem(bekci, { islem: 'eylem', hedef: bekci }).hata, 'bekçi kendine bakamaz')
  sureDoldur()
  assert.equal(masa().oyuncular.find((o) => o.jid === bekci).canli, false)
  assert.ok(islem(hekim, { islem: 'eylem', hedef: hekim }).hata, 'gündüz eylem yok')

  // Gündüz: üç canlı kaçakçıyı asar, liman kazanır.
  for (const k of [hekim, halk]) islem(k, { islem: 'oy', hedef: kacakci })
  islem(kacakci, { islem: 'oy', hedef: 'pas' })
  assert.equal(masa().durum, 'bitti')
  assert.equal(masa().sonuc, 'liman')
  assert.deepEqual(oduller.map(([u]) => u).sort(), [bekci, hekim, halk].sort(), 'ölü bekçi de ödül alır')
  assert.equal(bultenler.length, 1)
  const son = motor.gorunum({ chat: 'g', user: halk })
  assert.ok(son.masa.oyuncular.every((o) => o.rol), 'bitince bütün roller açılır')
  assert.match(limanIcerik('g', son).metin, /Liman kazandı/)

  // Biten masada yeni masa kurulabilir.
  assert.deepEqual(islem('b', { islem: 'kur' }), {})
  assert.equal(masa().durum, 'lobi')
})

test('motor: oyundan kaçan ölür, kaçakçılar sayıca yetişince kazanır', () => {
  const { islem, masa } = kurulum()
  islem('a', { islem: 'kur' })
  for (const k of ['b', 'c', 'd']) islem(k, { islem: 'katil' })
  islem('a', { islem: 'basla' })
  const limanlilar = masa().oyuncular.filter((o) => o.rol !== 'kacakci')
  islem(limanlilar[0].jid, { islem: 'cik' })
  assert.equal(masa().durum, 'gece')
  islem(limanlilar[1].jid, { islem: 'cik' })
  assert.equal(masa().sonuc, 'kacakci')
})

test('sayfa: masa yokken kurma düğmesi, değerler kaçırılır', () => {
  assert.match(limanIcerik('g<x>', { masa: null }).metin, /name="islem" value="kur"/)
  assert.doesNotMatch(limanIcerik('g<x>', { masa: null }).metin, /g<x>/)
})
