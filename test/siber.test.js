import { test } from 'node:test'
import assert from 'node:assert/strict'
process.env.STATS_DB = ':memory:'
// Eski testler son ekonomi seviyesinin rakamlarını bekler (Faz 140).
process.env.YENI_GRUP_SEVIYE = '4'
const { getDb } = await import('../lib/db.js')
const s = await import('../lib/stats.js')
const db = getDb()
const now = Date.UTC(2026, 5, 1, 9)
const saat = 3600000
let no = 0
s.botHesabiniTani({ id: 'bot@s.whatsapp.net' })
function kur(kod) {
  const chatJid = 'siber' + ++no + '@g.us'
  const uyeler = ['a', 'b', 'c', 'd', 'e', 'f']
  s.siberUyeler(chatJid, uyeler, now)
  for (const user of uyeler) {
    db.prepare('INSERT INTO stats(chat_jid,user_jid,xp,messages,stickers,voices,last_seen) VALUES (?,?,10000000,0,0,0,0)').run(
      chatJid,
      user,
    )
    db.prepare('INSERT INTO banka(chat_jid,user_jid,bakiye,faiz_saat) VALUES (?,?,1000000,?)').run(chatJid, user, now / saat)
    for (const urun of new Set([kod, 'antivirus', 'ayna', 'honeypot', 'asi', 'dedektif']))
      db.prepare('INSERT INTO karaborsa VALUES (?,?,?,3)').run(chatJid, user, urun)
  }
  db.prepare('INSERT INTO faiz VALUES (?,0)').run(chatJid)
  return { chatJid, userJid: 'a', hedef: 'b', kod, now, usd: 100000 }
}
const banka = (o, user = 'b') => db.prepare('SELECT bakiye FROM banka WHERE chat_jid=? AND user_jid=?').get(o.chatJid, user).bakiye
const savun = (o, kod = 'antivirus', tur = o.kod) => s.savunmaKullan({ ...o, userJid: 'b', kod, tur })
test('hayalet gizli, saatlik azalan bakiye, tek ödeme ve 12 adım', () => {
  const o = kur('hayalet')
  assert.ok(s.virusKullan(o).id)
  assert.equal(s.bankaDurumu({ ...o, userJid: 'b' }).bakiye, 0)
  assert.ok(s.bankaCek({ ...o, userJid: 'b', miktar: 10 }).hayalet)
  let b = 1000000
  for (let i = 1; i <= 14; i++) {
    if (i <= 12) b -= Math.floor(b * 0.05)
    for (let j = 0; j < 2; j++) s.siberZaman(o.chatJid, now + i * saat)
    assert.equal(banka(o), b)
    assert.equal(banka(o, 'a') + b, 2000000)
  }
})
test('antivirüs temizler, sonra korur, tekrar harcanmaz', () => {
  const o = kur('hayalet')
  s.virusKullan(o)
  o.now += 2 * saat
  assert.deepEqual(savun(o).temiz, ['hayalet'])
  assert.equal(s.bankaDurumu({ ...o, userJid: 'b' }).bakiye, 902500)
  assert.ok(savun(o).bitis)
  assert.equal(savun(o).engel, 'aktif')
  assert.equal(s.virusKullan({ ...o, userJid: 'c' }).engel, 'antivirus')
})
test('fidye sabit, onaylı ve tek, XP kilidi ile çakışır', () => {
  const o = kur('kriptofidye')
  const r = s.virusKullan(o)
  const hedef = { ...o, userJid: 'b' }
  assert.equal(r.fidye, 230000000)
  assert.equal(s.fidyeKilitle({ ...o, hacker: 'a', kurban: 'b' }).engel, 'kilit')
  assert.equal(s.bankaYatir({ ...hedef, miktar: 1 }).kripto, r.fidye)
  hedef.onay = s.siberOdeme(hedef).token
  assert.equal(s.siberOdeme(hedef).engel, 'suly')
  db.prepare("INSERT INTO kripto VALUES (?,'b',?)").run(o.chatJid, r.fidye)
  assert.equal(s.siberOdeme({ ...hedef, usd: 1 }).odendi, r.fidye)
  assert.equal(s.siberOdeme(hedef).engel, 'kilit')
  assert.equal(s.kriptoDurumu(o).birim, r.fidye)
})
test('solucan dört farklı oyuncu, tekrar yok, tek hak', () => {
  const o = kur('solucan')
  s.virusKullan(o)
  s.siberZaman(o.chatJid, now + 5 * saat, () => 0)
  assert.equal(banka(o, 'a'), 1120000)
  assert.equal(s.karaborsaDurumu(o).hackHakki, 1)
  assert.equal(s.siberDurum({ ...o, now: now + 5 * saat }).giden.length, 4)
})
test('taşıyıcının temizliği ve korunan aday zinciri keser', () => {
  for (const userJid of ['b', 'c']) {
    const o = kur('solucan')
    s.virusKullan(o)
    s.savunmaKullan({ ...o, userJid, kod: 'antivirus' })
    s.siberZaman(o.chatJid, now + 5 * saat, () => 0)
    assert.equal(banka(o, 'a'), 1030000)
  }
})
test('truva yalnızca net kârı böler, kayıp ve iade hak yakmaz', () => {
  const o = kur('truva')
  s.virusKullan(o)
  const el = (odeme, sonucId) => s.kumarOde({ ...o, userJid: 'b', oyun: 'mayın', bahis: 1000, odeme, tavansiz: true, sonucId })
  el(0)
  el(1000)
  assert.equal(el(3000, 'test').fark, 1000)
  assert.equal(el(3000, 'test'), null)
  for (let i = 0; i < 4; i++) assert.equal(el(3000).fark, 1000)
  assert.equal(el(3000).fark, 2000)
  assert.equal(s.siberDurum(o).toplam.xp, 5000)
})
test('madenci önceki faizi korur, yalnızca etki dönemi gelirini aktarır', () => {
  const o = kur('madenci')
  db.prepare('UPDATE faiz SET oran=1 WHERE chat_jid=?').run(o.chatJid)
  o.now += saat
  s.virusKullan(o)
  assert.equal(banka(o), 1010000)
  o.now += 12 * saat
  s.siberZaman(o.chatJid, o.now)
  assert.equal(banka(o), 1010000)
  assert.equal(s.siberDurum(o).toplam.xp, Math.floor(1010000 * (1.01 ** 12 - 1)))
})
test('tapu önceden biriken kirayı korur, yeni kirayı bir kez aktarır', () => {
  const o = kur('tapuvirusu')
  assert.equal(s.virusKullan(o).engel, 'mulk')
  db.prepare("INSERT INTO mulk(chat_jid,user_jid,kod,adet,kira_saat,bekleyen) VALUES (?,'b','ev',1,?,100)").run(o.chatJid, now / saat)
  s.virusKullan(o)
  o.now += saat
  assert.equal(s.kiraTopla({ ...o, userJid: 'b' }).kira, 100)
  assert.ok(s.siberDurum(o).toplam.xp > 0)
  assert.equal(s.kiraTopla({ ...o, userJid: 'b' }).kira, 0)
})
test('şaka süreli, kimlik aynı', () => {
  const o = kur('sakavirusu')
  s.virusKullan(o)
  assert.ok(s.sakaAdi(o.chatJid, 'b', now))
  assert.equal(s.sakaAdi(o.chatJid, 'b', now + 6 * saat), '')
})
test('öncelik duvar, aşı, tuzak, ayna ve tek kullanımlı savunmalar', () => {
  const o = kur('hayalet')
  savun(o, 'ayna')
  savun(o, 'honeypot')
  savun(o, 'asi')
  db.prepare("INSERT INTO hack(chat_jid,user_jid,duvar_until) VALUES (?,'b',?)").run(o.chatJid, now + saat)
  assert.equal(s.virusKullan(o).engel, 'duvar')
  o.now += saat
  assert.equal(s.virusKullan(o).engel, 'asi')
  o.kod = 'madenci'
  db.prepare("INSERT INTO karaborsa VALUES (?,'a','madenci',1)").run(o.chatJid)
  assert.ok(s.virusKullan(o).tuzak)
  assert.equal(s.karaborsaDurumu(o).hackHakki, 1)
  assert.ok(s.siberDurum({ ...o, userJid: 'b' }).koruma.some((x) => x.kod === 'ayna'))
})
test('ayna bir kez yansıtır, başarısızsa normal bulaşır', () => {
  for (const zar of [0, 99]) {
    const o = kur('hayalet')
    savun(o, 'ayna')
    s.savunmaKullan({ ...o, kod: 'ayna' })
    const r = s.virusKullan({ ...o, rnd: () => zar })
    assert.equal(!!r.ayna, zar === 0)
    assert.ok(s.bankaDurumu({ ...o, userJid: zar === 0 ? 'a' : 'b' }).hayalet)
  }
})
test('VPN iz bırakmaz, dedektif özel raporu, taramasız görünmez', () => {
  const o = kur('hayalet')
  db.prepare("INSERT INTO karaborsa VALUES (?,'a','vpn',1)").run(o.chatJid)
  assert.equal(savun(o, 'dedektif').engel, 'kayit')
  s.virusKullan(o)
  const b = { ...o, userJid: 'b' }
  assert.equal(s.siberDurum(b).gelen.length, 0)
  assert.equal(s.savunmaKullan({ ...b, kod: 'dedektif', rnd: () => 0 }).rapor[0].ad, '')
  assert.equal(s.siberDurum({ ...b, tara: true }).gelen.length, 1)
})
test('kendisi, bot, ayrılmış üye, envanter, hapis ve ortak hak', () => {
  const o = kur('hayalet')
  for (const hedef of ['a', 'bot@s.whatsapp.net', 'z']) assert.equal(s.virusKullan({ ...o, hedef }).engel, 'uye')
  s.siberUyeCikar(o.chatJid, ['e'])
  assert.equal(s.virusKullan({ ...o, hedef: 'e' }).engel, 'uye')
  assert.equal(s.virusKullan({ ...o, kod: 'truva' }).engel, 'yok')
  db.prepare("INSERT INTO hapis VALUES (?,'a',?,100)").run(o.chatJid, now + 1)
  assert.equal(s.virusKullan(o).engel, 'hapis')
  o.now++
  assert.ok(s.virusKullan(o).id)
  assert.equal(s.virusKullan(o).engel, 'cakisma')
  assert.ok(s.virusKullan({ ...o, hedef: 'c' }).id)
  assert.equal(s.virusKullan({ ...o, hedef: 'd' }).engel, 'hak')
  assert.equal(db.prepare("SELECT adet FROM karaborsa WHERE chat_jid=? AND user_jid='a' AND kod='hayalet'").get(o.chatJid).adet, 1)
})
test('temizleme beklemeyi kaldırmaz, iki ekonomik etki ve bir şaka', () => {
  const o = kur('hayalet')
  s.virusKullan(o)
  savun(o)
  assert.equal(s.virusKullan(o).engel, 'bekle')
  o.now += 6 * saat
  assert.ok(s.virusKullan(o).id)
  for (const [userJid, kod] of [
    ['c', 'truva'],
    ['d', 'sakavirusu'],
    ['e', 'tapuvirusu'],
  ]) {
    db.prepare('INSERT INTO karaborsa VALUES (?,?,?,1)').run(o.chatJid, userJid, kod)
    const r = s.virusKullan({ ...o, userJid, kod })
    if (userJid === 'e') assert.equal(r.engel, 'cakisma')
    else assert.ok(r.id)
  }
  assert.equal(savun(o).temiz.length, 3)
})
test('sıfır fidye reddi, onay süresi, otomatik açılma, temizleme ve eski onay', () => {
  const o = kur('kriptofidye')
  assert.equal(s.virusKullan({ ...o, usd: 1e12 }).engel, 'bos')
  assert.ok(s.virusKullan(o).id)
  const hedef = { ...o, userJid: 'b' }
  const onay = s.siberOdeme(hedef).token
  assert.equal(s.siberOdeme({ ...hedef, onay, now: now + saat }).engel, 'onay')
  o.now += 48 * saat
  assert.equal(s.bankaDurumu({ ...hedef, now: o.now }).bakiye, 1000000)
  assert.ok(s.virusKullan(o).id)
  assert.deepEqual(savun(o).temiz, ['kriptofidye'])
  assert.equal(s.siberOdeme({ ...hedef, onay, now: o.now }).engel, 'kilit')
})
test('aşı sınırı ve önleyici antivirüs süresinin sonu', () => {
  const o = kur('truva')
  assert.ok(savun(o, 'asi').bitis)
  assert.equal(savun(o, 'asi').engel, 'aktif')
  assert.ok(savun(o, 'asi', 'hayalet').bitis)
  assert.equal(savun(o, 'asi', 'madenci').engel, 'limit')
  assert.ok(savun(o).bitis)
  assert.equal(s.virusKullan(o).engel, 'antivirus')
  assert.equal(s.virusKullan({ ...o, now: now + 24 * saat }).engel, 'asi')
  assert.ok(s.virusKullan({ ...o, now: now + 72 * saat }).id)
})
test('işlem günlüğü yazılamazsa iki bakiye de geri alınır', () => {
  const o = kur('hayalet')
  s.virusKullan(o)
  db.exec("CREATE TEMP TRIGGER hata BEFORE INSERT ON siber_islem BEGIN SELECT RAISE(ABORT,'deneme'); END")
  try {
    assert.throws(() => s.siberZaman(o.chatJid, now + saat), /deneme/)
  } finally {
    db.exec('DROP TRIGGER hata')
  }
  assert.equal(banka(o), 1000000)
  assert.equal(banka(o, 'a'), 1000000)
  s.siberZaman(o.chatJid, now + saat)
  assert.equal(banka(o), 950000)
})
test('oyuncu silme ve grup Reborn etkileri geri getirmez', () => {
  const o = kur('solucan')
  s.virusKullan(o)
  db.prepare("DELETE FROM stats WHERE chat_jid=? AND user_jid='b'").run(o.chatJid)
  s.siberZaman(o.chatJid, now + 4 * saat)
  assert.equal(banka(o, 'a'), 1030000)
  const r = kur('kriptofidye')
  s.virusKullan(r)
  s.siberOdeme({ ...r, userJid: 'b' })
  assert.ok(s.rebornYap(r))
  for (const tablo of ['siber_etki', 'siber_islem', 'siber_onay'])
    assert.equal(db.prepare('SELECT COUNT(*) n FROM ' + tablo + ' WHERE chat_jid=?').get(r.chatJid).n, 0)
})
test('coin karı, pozitif net XP ve işlem anahtarı birbirinden ayrılır', () => {
  const o = kur('truva')
  s.virusKullan(o)
  const el = { ...o, userJid: 'b', bahis: 100, odeme: 300, sonucId: 'coin' }
  assert.equal(s.coinOde(el).fark, 100)
  assert.equal(s.coinOde(el), null)
  assert.equal(s.coinDurumu(o.chatJid, 'a').bakiye, 100)
  const vs = { ...o, a: 'b', b: 'c', miktar: 100, sec: () => 'b', sonucId: 'vs' }
  assert.equal(s.vsOyna(vs).net, 50)
  assert.equal(s.vsOyna({ ...vs, sec: () => 'c' }), null)
  assert.deepEqual(s.siberDurum(o).toplam, { coin: 100, xp: 50, birim: 0 })
})
test('grup komutu yanıtı yalnız gönderene gider, tarama iz kaydını açar', async () => {
  const { default: komut } = await import('../commands/virus.js')
  const chatJid = 'yanit@g.us'
  const sender = '123@lid'
  const hedef = '456@lid'
  for (const j of [sender, hedef]) db.prepare('INSERT INTO stats(chat_jid,user_jid,xp) VALUES (?,?,5000)').run(chatJid, j)
  db.prepare("INSERT INTO karaborsa VALUES (?,?,'hayalet',1)").run(chatJid, sender)
  const cevaplar = []
  const sock = {
    groupMetadata: async () => ({ subject: 'test', participants: [{ id: sender }, { id: hedef }] }),
    sendMessage: async (jid, { text }) => cevaplar.push({ jid, text }),
  }
  await komut.execute({ sock, from: chatJid, sender, args: ['ghostvirus'], parsed: { isGroup: true, mentions: [hedef] } })
  assert.equal(cevaplar.length, 1)
  assert.equal(cevaplar[0].jid, sender)
  assert.match(cevaplar[0].text, /Hayalet Virüs|Ghost Virus/)
  assert.equal(s.izListesi(chatJid).length, 0)
  s.siberDurum({ chatJid, userJid: hedef, tara: true })
  assert.equal(s.izListesi(chatJid).length, 1)
})
