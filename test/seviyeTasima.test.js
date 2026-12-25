// Faz 140 taşıması: güncelleme oturmuş grupların ödüllerini düşürmemeli, küçük grup yeni sayılmalı.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import Database from 'better-sqlite3'

test('taşıma: zengin ve reborn görmüş grup son seviyede, küçük grup 0', () => {
  const klasor = mkdtempSync(path.join(tmpdir(), 'seviye-'))
  try {
    const yol = path.join(klasor, 's.db')
    const ac = () => {
      const s = spawnSync(process.execPath, ['--input-type=module', '-e', "const { getDb } = await import('./lib/db.js'); getDb().close()"], { env: { ...process.env, STATS_DB: yol, LOG_LEVEL: 'silent' }, encoding: 'utf8' })
      assert.equal(s.status, 0, s.stderr)
    }
    ac()
    const db = new Database(yol)
    db.exec("DELETE FROM ayar WHERE anahtar = 'ekonomi_seviye_tasindi'; INSERT INTO ayar VALUES ('bot_jid', 'bot')")
    const xp = db.prepare('INSERT INTO stats (chat_jid, user_jid, xp, last_seen) VALUES (?, ?, ?, 0)')
    xp.run('zengin@g.us', 'a', 60_000_000)
    xp.run('zengin@g.us', 'b', 60_000_000)
    xp.run('kucuk@g.us', 'a', 5_000_000)
    xp.run('kucuk@g.us', 'bot', 900_000_000)
    xp.run('devirli@g.us', 'a', 10)
    db.exec("INSERT INTO reborn (chat_jid, no, zaman, arz, kur) VALUES ('devirli@g.us', 1, 1, 1, 1)")
    db.close()
    ac()
    ac()
    const son = new Database(yol, { readonly: true })
    assert.deepEqual(son.prepare('SELECT chat_jid, seviye FROM ekonomi_seviye ORDER BY chat_jid').all(), [{ chat_jid: 'devirli@g.us', seviye: 4 }, { chat_jid: 'zengin@g.us', seviye: 4 }])
    son.close()
  } finally {
    rmSync(klasor, { recursive: true, force: true })
  }
})
