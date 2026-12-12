// panel/kumar3d.js derlenmiş pakettir (npm run panel:3d); kaynak değişip paket yeniden üretilmezse
// sunucu eski 3D'yi verir. Paketin başındaki özet kaynaklarla tutmalı.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CIKTI, kaynakOzeti, ozetSatiri } from '../scripts/kumar3d.js'

test('3D paketi kaynaklarla güncel', () => {
  const bas = readFileSync(CIKTI, 'utf8').slice(0, 80)
  assert.ok(bas.startsWith(ozetSatiri(kaynakOzeti())), 'panel/3d değişti: `npm run panel:3d` çalıştırılmalı')
})

test('3D paketi window.Kumar3D verir ve satır içi betik gerektirmez', () => {
  const paket = readFileSync(CIKTI, 'utf8')
  assert.match(paket, /Kumar3D/)
  assert.doesNotMatch(paket, /\beval\(/)
})
