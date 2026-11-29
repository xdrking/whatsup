// Faz 97: İngilizce kurulum. Dil süreç başında okunduğu için ayrı süreçte BOT_DIL=en ile denenir.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'

const calistir = (kod) =>
  execFileSync(process.execPath, ['--input-type=module', '-e', kod], {
    env: { ...process.env, BOT_DIL: 'en', STATS_DB: ':memory:', LOG_LEVEL: 'silent' },
    encoding: 'utf8',
  })

test('İngilizce kurulumda her komutun İngilizce adı ve Türkçe harfsiz açıklaması var', () => {
  const cikti = calistir(`
    const { loadCommands } = await import('./commands/index.js')
    const m = await loadCommands()
    const eksik = [...new Set(m.values())]
      .filter((c) => !c.en || !m.has(c.en) || /[çğıöşüÇĞİÖŞÜ]/.test([c.description, c.usage].join(' ')))
      .map((c) => c.name)
    console.log(JSON.stringify(eksik))
  `)
  assert.deepEqual(JSON.parse(cikti), [])
})

test('İngilizce kurulumda sayı biçimi ve tutar okuma İngilizcedir', () => {
  const cikti = calistir(`
    const { binlik, miktarlariCoz } = await import('./lib/sayi.js')
    console.log(JSON.stringify([binlik(1234567), miktarlariCoz(['1.5', 'billion', '50m'])]))
  `)
  assert.deepEqual(JSON.parse(cikti), ['1,234,567', ['1500000000', '50000000']])
})

test('Türkçe varsayılandır', async () => {
  const { DIL, t } = await import('../lib/dil.js')
  if (process.env.BOT_DIL) return
  assert.equal(DIL, 'tr')
  assert.equal(t('merhaba', 'hello'), 'merhaba')
})
