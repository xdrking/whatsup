import { test } from 'node:test'
import assert from 'node:assert/strict'
import { denemeSayaci, ozetYaz, signalGurultusunuSustur, signalSatiriMi } from '../lib/signalGurultu.js'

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
