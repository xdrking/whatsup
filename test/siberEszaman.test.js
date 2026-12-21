import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'

const saat = 3600000
const now = Date.UTC(2026, 5, 1, 9)
const chatJid = 'oyun@g.us'
if (isMainThread) {
  test('ayrı SQLite bağlantıları tek ürünü ve yeniden açılınca kaçırılan saatleri bir kez işler', async () => {
    const dizin = mkdtempSync(join(tmpdir(), 'siber-'))
    process.env.STATS_DB = join(dizin, 'test.db')
    const { getDb } = await import('../lib/db.js')
    const { siberUyeler } = await import('../lib/stats.js')
    const db = getDb()
    const calistir = (hedef) =>
      new Promise((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: hedef })
        let sonuc
        worker.on('message', (r) => {
          sonuc = r
        })
        worker.on('error', reject)
        worker.on('exit', (code) => (code ? reject(new Error(String(code))) : resolve(sonuc)))
      })
    try {
      siberUyeler(chatJid, ['a', 'b', 'c'], now)
      for (const j of ['a', 'b', 'c']) {
        db.prepare('INSERT INTO stats(chat_jid,user_jid,xp,messages,stickers,voices,last_seen) VALUES (?,?,0,0,0,0,0)').run(chatJid, j)
        db.prepare('INSERT INTO banka(chat_jid,user_jid,bakiye,faiz_saat) VALUES (?,?,1000000,?)').run(chatJid, j, now / saat)
      }
      db.prepare("INSERT INTO karaborsa VALUES (?,'a','hayalet',1)").run(chatJid)
      db.prepare('INSERT INTO faiz VALUES (?,0)').run(chatJid)
      const sonuc = await Promise.all(['b', 'c'].map(calistir))
      assert.equal(sonuc.filter((r) => r.id).length, 1)
      assert.equal(sonuc.filter((r) => r.engel === 'yok').length, 1)
      await calistir(1)
      await Promise.all([5, 5].map(calistir))
      assert.equal(db.prepare('SELECT COUNT(*) n FROM siber_islem').get().n, 5)
      assert.equal(db.prepare('SELECT SUM(bakiye) n FROM banka').get().n, 3000000)
      assert.equal(db.prepare("SELECT bakiye FROM banka WHERE user_jid='a'").get().bakiye, 1226218)
    } finally {
      db.close()
      rmSync(dizin, { recursive: true, force: true })
    }
  })
} else {
  const { virusKullan, siberZaman } = await import('../lib/stats.js')
  if (typeof workerData === 'string') parentPort.postMessage(virusKullan({ chatJid, userJid: 'a', hedef: workerData, kod: 'hayalet', now }))
  else siberZaman(chatJid, now + workerData * saat)
}
