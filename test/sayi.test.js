// lib/sayi.js: komut argümanlarındaki yazılı tutarlar.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { miktarlariCoz } from '../lib/sayi.js'

const coz = (metin) => miktarlariCoz(metin.split(' '))

test('ayrı ve bitişik birimler sayıya döner', () => {
  assert.deepEqual(coz('çek 50 milyon'), ['çek', '50000000'])
  assert.deepEqual(coz('çek 50milyon'), ['çek', '50000000'])
  assert.deepEqual(coz('çek 50 MİLYON'), ['çek', '50000000'])
  assert.deepEqual(coz('yatır 1,5 milyar'), ['yatır', '1500000000'])
  assert.deepEqual(coz('yatır 2.25milyar'), ['yatır', '2250000000'])
  assert.deepEqual(coz('yatır 50m'), ['yatır', '50000000'])
  assert.deepEqual(coz('yatır 20k'), ['yatır', '20000'])
  assert.deepEqual(coz('yatır 3 bin'), ['yatır', '3000'])
  assert.deepEqual(coz('yatır 1,15 milyar'), ['yatır', '1150000000'])
})

test('binlik noktalı sayı düzleşir, birim alabilir', () => {
  assert.deepEqual(coz('çek 50.000.000'), ['çek', '50000000'])
  assert.deepEqual(coz('çek 1.500 milyon'), ['çek', '1500000000'])
})

test('birimsiz ondalık, sözcükler ve sınırı aşan tutar olduğu gibi kalır', () => {
  assert.deepEqual(coz('0,25'), ['0,25'])
  assert.deepEqual(coz('100 2.5'), ['100', '2.5'])
  assert.deepEqual(coz('çek hepsi'), ['çek', 'hepsi'])
  assert.deepEqual(coz('@222 50 m'), ['@222', '50', 'm'])
  assert.deepEqual(coz('ver kalem bin'), ['ver', 'kalem', 'bin'])
  assert.deepEqual(coz('1000 desilyon'), ['1000', 'desilyon'])
})

test('9 katrilyonun üstü de yazılır, sınır 999 desilyon ve rakamla yazılır', () => {
  assert.deepEqual(coz('99 katrilyon'), ['99000000000000000'])
  assert.deepEqual(coz('2,5 kentilyon'), ['2500000000000000000'])
  assert.deepEqual(coz('100 kentilyon'), ['100000000000000000000'])
  // 1e21 ve üstü "1e+21" değil rakam olarak döner (Faz 105).
  assert.deepEqual(coz('5 sekstilyon'), ['5000000000000000000000'])
  assert.deepEqual(coz('999 sekstilyon'), ['999000000000000000000000'])
  assert.equal(Number(coz('999 sekstilyon')[0]), 999e21)
  // Faz 123: tavan 999 desilyon.
  assert.equal(Number(coz('2 septilyon')[0]), 2e24)
  assert.equal(Number(coz('3 nonilyon')[0]), 3e30)
  assert.equal(Number(coz('999 desilyon')[0]), 999e33)
  assert.equal(Number(coz('5 decillion')[0]), 5e33)
  assert.ok(/^\d+$/.test(coz('999 desilyon')[0]))
})

test('okunuş: 1 milyar ve üstü tutar satırın altına okunuşla yazılır (Faz 126)', async () => {
  const { okunus, okunusEkle } = await import('../lib/sayi.js')
  assert.equal(okunus(16_599_000_000_000_000_000), '16,5 kentilyon')
  assert.equal(okunus(2_000_000_000), '2 milyar')
  assert.equal(okunus(999e33), '999 desilyon')
  assert.equal(okunus(999_999_999), null)
  assert.equal(okunusEkle('💰 Kasa: 16.523.112.000.000.000.000 XP'), '💰 Kasa: 16.523.112.000.000.000.000 XP\n   ↳ 16,5 kentilyon')
  assert.equal(okunusEkle('1. Ali — 2.300.000.000.000 XP • 5.000.000.000'), '1. Ali — 2.300.000.000.000 XP • 5.000.000.000\n   ↳ 2,3 trilyon  •  5 milyar')
  // Küçük tutar, tarih, ondalık ve kopyalanacak ham sayı dokunulmadan kalır.
  const sabit = '1.234.567 XP • 20.12.2026 • %0,5\n.devret @kişi 16523112000000000000'
  assert.equal(okunusEkle(sabit), sabit)
})

test('panelde okunuş HTML metnine eklenir, öznitelik ve betik dokunulmaz (Faz 127)', async () => {
  const { okunusHtml } = await import('../panel/okunus.js')
  const html = '<td data-xp="16523112000000000000">16.523.112.000.000.000.000</td><b>2.500.000.000</b> XP'
  assert.equal(okunusHtml(html), '<td data-xp="16523112000000000000">16.<wbr>523.<wbr>112.<wbr>000.<wbr>000.<wbr>000.<wbr>000<span class="okunus">16,5 kentilyon</span></td><b>2.<wbr>500.<wbr>000.<wbr>000<span class="okunus">2,5 milyar</span></b> XP')
  const sabit = '<script>x="2.500.000.000"</script><option>2.500.000.000</option><textarea>2.500.000.000</textarea><svg><text>2.500.000.000</text></svg><p>1.234.567</p><input value="2.500.000.000">'
  assert.equal(okunusHtml(sabit), sabit)
  assert.equal(okunusHtml('<b>1.000.000.000 XP</b>'), '<b>1.<wbr>000.<wbr>000.<wbr>000 XP<span class="okunus">1 milyar</span></b>')
  const { kisaTutar } = await import('../lib/sayi.js')
  assert.equal(kisaTutar(3_023_931_500_000_000_000_000), '3 Sek')
  assert.equal(kisaTutar(2_500_000_000_000_000), '2,5 Kat')
})
