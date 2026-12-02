import { test } from 'node:test'
import assert from 'node:assert/strict'
import { adGeciyor, katla, tetikleyiciler, yaraticiKontrol, yaraticiSifirla, YANIT_ARALIGI_MS } from '../lib/yaratici.js'

const AD = 'Ayşe Yılmazoğlu'

test('tetikleyiciler: tam ad ve soyad, ad tek başına değil', () => {
  assert.deepEqual(tetikleyiciler(AD, ''), ['ayse yilmazoglu', 'yilmazoglu'])
  assert.deepEqual(tetikleyiciler('', ''), [])
  assert.deepEqual(tetikleyiciler(AD, 'Ayşe, YILMAZOĞLU'), ['ayse', 'yilmazoglu'])
})

test('adGeciyor: bütün sözcük, Türkçe harf ve noktalama', () => {
  const l = tetikleyiciler(AD, '')
  assert.equal(adGeciyor("Yılmazoğlu'na selam", l), true)
  assert.equal(adGeciyor('YILMAZOGLU geldi mi', l), true)
  assert.equal(adGeciyor('ayşe nerede', l), false)
  assert.equal(adGeciyor('yilmazoglular', l), false)
  assert.equal(katla('Çığ Öşü'), 'cig osu')
})

test('yaraticiKontrol: yanıt 10 dakikada bir, tepki 3 sn aralıkla', () => {
  yaraticiSifirla()
  const a = { chatJid: 'g1', metin: 'yılmazoğlu', ad: AD, kelimeler: '' }
  assert.ok(yaraticiKontrol({ ...a, now: 0 }).yanit.includes(AD))
  const ikinci = yaraticiKontrol({ ...a, now: 20_000 })
  assert.equal(ikinci.tepki, true)
  assert.equal(ikinci.yanit, null)
  assert.equal(yaraticiKontrol({ ...a, now: 21_000 }), null)
  assert.ok(yaraticiKontrol({ ...a, now: YANIT_ARALIGI_MS }).yanit.includes(AD))
  assert.equal(yaraticiKontrol({ ...a, metin: 'merhaba', now: 1e9 }), null)
  assert.equal(yaraticiKontrol({ ...a, ad: '', now: 2e9 }), null)
})
