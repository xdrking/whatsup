import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CIHAZ_KOTA, CIHAZ_PENCERE_MS, denemeSayaci, ozetYaz, signalGurultusunuSustur, signalSatiriMi } from '../lib/signalGurultu.js'

test('libsignal oturum dökümleri tanınır, öteki satırlar geçer', () => {
  assert.equal(signalSatiriMi(['Closing session:', { privKey: 1 }]), true)
  assert.equal(signalSatiriMi(['Removing old closed session:', {}]), true)
  assert.equal(signalSatiriMi(['Opening session:', {}]), true)
  assert.equal(signalSatiriMi(['Komut çalıştırılıyor']), false)
  assert.equal(signalSatiriMi([{ a: 1 }]), false)
})

test('susturulan döküm konsola yazılmaz, sayılır', () => {
  const yazilan = []
  const asil = console.info
  console.info = (...args) => yazilan.push(args)
  try {
    signalGurultusunuSustur()
    for (let i = 0; i < 25; i++) console.info('Closing session:', { privKey: 'gizli' })
    console.info('normal satır')
  } finally {
    console.info = asil
  }
  assert.deepEqual(yazilan, [['normal satır']])
  assert.equal(ozetYaz()?.oturumYenileme, 25)
  assert.equal(ozetYaz(), null)
})

test('deneme sayacı Baileys’in beklediği gibi çalışır', () => {
  const c = denemeSayaci()
  assert.equal(c.get('a'), undefined)
  c.set('a', 2)
  assert.equal(c.get('a'), 2)
  assert.equal(c.del('a'), 1)
  assert.equal(c.get('a'), undefined)
})

test('mesajları çözemeyen cihaz kotayı aşınca yeniden deneme durur, pencere bitince açılır', () => {
  let simdi = 0
  const uyarilan = []
  const c = denemeSayaci({ now: () => simdi, uyar: (cihaz) => uyarilan.push(cihaz) })
  const cihaz = '123:5@lid'
  for (let i = 0; i < CIHAZ_KOTA; i++) {
    assert.ok((c.get(`m${i}:${cihaz}`) ?? 0) < 5)
    c.set(`m${i}:${cihaz}`, 1)
  }
  assert.deepEqual(uyarilan, [cihaz])
  assert.ok(c.get(`yeni:${cihaz}`) >= 5)
  assert.equal(c.get('yeni:456@s.whatsapp.net'), undefined)
  simdi += CIHAZ_PENCERE_MS
  assert.equal(c.get(`yeni:${cihaz}`), undefined)
})

test('katılımcısız anahtarlar kotaya girmez', () => {
  const c = denemeSayaci({ uyar: () => {} })
  for (let i = 0; i < CIHAZ_KOTA * 2; i++) c.set(`m${i}:undefined`, 1)
  assert.equal(c.get('yeni:undefined'), undefined)
})

test('gelen mesajı yeniden isteme kotaya girmez: kişinin mesajları kaybolmaz', () => {
  const c = denemeSayaci({ uyar: () => {}, gelenMi: (id) => id.startsWith('gelen') })
  const cihaz = '123:5@lid'
  for (let i = 0; i < CIHAZ_KOTA * 3; i++) c.set(`gelen${i}:${cihaz}`, 1)
  assert.equal(c.get(`gelenYeni:${cihaz}`), undefined)
  for (let i = 0; i < CIHAZ_KOTA; i++) c.set(`bot${i}:${cihaz}`, 1)
  assert.ok(c.get(`botYeni:${cihaz}`) >= 5)
  assert.equal(c.get(`gelenSon:${cihaz}`), undefined)
})
