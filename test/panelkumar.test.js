// Panel kumarhanesi: oyuncu girişi, oyunların XP'ye yazılması, gruptan çıkanın düşmesi.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const klasor = mkdtempSync(path.join(tmpdir(), 'panelkumar-'))
process.env.LOG_LEVEL = 'silent'
process.env.STATS_DB = path.join(klasor, 'test.db')
// Eski testler son ekonomi seviyesinin rakamlarını bekler (Faz 140).
process.env.YENI_GRUP_SEVIYE = '4'

const { getDb } = await import('../lib/db.js')
const { sifreHashle } = await import('../panel/guvenlik.js')
const { panelKaydet, panelUyeCikar, girisHesaplari } = await import('../lib/panelHesap.js')
const { bahisOyna, bankaDurumu, getStats, kumarYasagi } = await import('../lib/stats.js')
const { kumarMotoru } = await import('../panel/kumar.js')
const { hesapMotoru } = await import('../panel/hesap.js')
const { sunucuKur } = await import('../panel/sunucu.js')
const { oyunSayfasi } = await import('../panel/oyunSayfalari.js')
const { BONUS_FIYATI } = await import('../lib/seker.js')
const { veriAc } = await import('../panel/veri.js')

const GRUP = 'g1@g.us'
const UYE = '111@lid'
const db = getDb()
db.exec(`
  INSERT INTO stats (chat_jid, user_jid, messages, stickers, voices, xp, last_seen) VALUES
    ('${GRUP}', '${UYE}', 10, 0, 0, 100000, 1), ('${GRUP}', 'bot@s.whatsapp.net', 0, 0, 0, 0, 1);
  INSERT INTO ayar (anahtar, deger) VALUES ('bot_jid', 'bot@s.whatsapp.net');
`)

const SIFRE = 'oyuncu-sifresi'
panelKaydet({ uyelikler: [{ chatJid: GRUP, userJid: UYE }], numara: '905551112233', lid: '111', sifre: await sifreHashle(SIFRE) })

const veri = veriAc()
const sunucu = sunucuKur({ sifreHash: await sifreHashle('yonetici'), veri, yedekKlasoru: path.join(klasor, 'yedek') })
await new Promise((tamam) => sunucu.listen(0, '127.0.0.1', tamam))
const adres = `http://127.0.0.1:${sunucu.address().port}`

after(() => {
  sunucu.close()
  veri.db.close()
  rmSync(klasor, { recursive: true, force: true })
})

const post = (yol, alanlar, Cookie = '', ip = '7.7.7.7') => fetch(adres + yol, {
  method: 'POST',
  redirect: 'manual',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-Forwarded-For': ip, ...(Cookie ? { Cookie } : {}) },
  body: new URLSearchParams(alanlar),
})

test('hesap: numara da LID de giriş adıdır, +90 ve boşluk atılır', () => {
  assert.equal(girisHesaplari('+90 555 111 22 33').length, 1)
  assert.equal(girisHesaplari('111').length, 1)
  assert.equal(girisHesaplari('999').length, 0)
})

test('panel: oyuncu girer, kumarhaneyi görür, yönetici sayfalarına giremez', async () => {
  assert.equal((await post('/giris', { kimlik: '905551112233', sifre: 'yanlis-sifre' }, '', '6.6.6.6')).status, 401)

  const giris = await post('/giris', { kimlik: '905551112233', sifre: SIFRE })
  assert.equal(giris.status, 303)
  assert.equal(giris.headers.get('location'), '/s')
  const Cookie = giris.headers.get('set-cookie').split(';')[0]

  const sayfa = await fetch(`${adres}/oyun`, { headers: { Cookie } })
  assert.equal(sayfa.status, 200)
  const html = await sayfa.text()
  assert.ok(html.includes('data-xp="100000">100.000<'))
  // Betik yalnızca panelin kendi dosyasıdır, satır içi betik yoktur.
  assert.ok(html.includes('src="/oyun.js'))
  assert.ok(!/<script(?![^>]*src=)/.test(html))
  assert.ok(sayfa.headers.get('content-security-policy').includes("script-src 'self'"))
  for (const dosya of ['/oyun.js', '/kumarhane.css']) assert.equal((await fetch(adres + dosya)).status, 200, dosya)

  for (const yol of ['/', `/grup?id=${encodeURIComponent(GRUP)}`, '/yedek']) {
    const y = await fetch(adres + yol, { redirect: 'manual', headers: { Cookie } })
    assert.equal(y.status, 303, yol)
    assert.equal(y.headers.get('location'), '/s')
  }

  // Lobi oyunları kategorili listeler, her oyunun ve hesabın kendi sayfası vardır.
  assert.ok(html.includes('class="yan"') && html.includes('Çarpan oyunları'))
  assert.ok(html.includes('class="alt-menu"'))
  const al = async (yol) => (await fetch(adres + yol, { headers: { Cookie } })).text()
  const g = encodeURIComponent(GRUP)
  assert.ok((await al(`/oyun?grup=${g}&oyun=crash`)).includes('Hedef çarpan'))
  assert.ok((await al(`/oyun?grup=${g}&oyun=slot`)).includes('ÖDEME TABLOSU'))
  assert.ok((await al(`/oyun/hesap?grup=${g}`)).includes('Net servet'))
  const coinSayfa = await al(`/oyun/coin?grup=${g}`)
  assert.ok(coinSayfa.includes('Coin borsası') && coinSayfa.includes('XP İLE AL') && coinSayfa.includes('id="coin-canli"'))
  assert.ok((await al(`/oyun/coin-canli?grup=${g}`)).includes('Dolaşımdaki coin'))

  const yatir = await post('/oyun/islem', { grup: GRUP, sayfa: 'banka', islem: 'banka-yatir', tutar: '20 bin' }, Cookie)
  assert.equal(yatir.headers.get('location'), `/oyun/banka?grup=${g}`)
  assert.ok((await al(`/oyun/banka?grup=${g}`)).includes('20.000 XP bankaya yatırıldı'))
  assert.equal(bankaDurumu({ chatJid: GRUP, userJid: UYE }).bakiye, 20000)
  assert.equal(getStats(GRUP, UYE).xp, 80000)
  await new Promise((r) => setTimeout(r, 800))
  await post('/oyun/islem', { grup: GRUP, sayfa: 'banka', islem: 'banka-cek', tutar: 'hepsi' }, Cookie)
  assert.equal(getStats(GRUP, UYE).xp, 99000)
  await new Promise((r) => setTimeout(r, 800))
  await post('/oyun/islem', { grup: GRUP, sayfa: 'hesap', islem: 'constructor' }, Cookie)
  assert.ok((await al(`/oyun/hesap?grup=${g}`)).includes('Böyle bir işlem yok.'))
  const bankaSayfa = await al(`/oyun/banka?grup=${g}`)
  assert.ok(bankaSayfa.includes('Ziraat Bankası') && bankaSayfa.includes('Mega Kredi') && bankaSayfa.includes('name="vade"'))

  // Crash hedefi ve rulet seçimi elden sonra formda kalır, varsayılana dönmez.
  await new Promise((r) => setTimeout(r, 800))
  const crash = await post('/oyun/oyna', { grup: GRUP, oyun: 'crash', miktar: '1000', secim: '100' }, Cookie)
  const crashSayfa = await al(new URL(crash.headers.get('location'), adres).pathname + new URL(crash.headers.get('location'), adres).search)
  assert.ok(crashSayfa.includes('name="secim" value="100"'))
  await new Promise((r) => setTimeout(r, 800))
  await post('/oyun/oyna', { grup: GRUP, oyun: 'rulet', miktar: '1000', secim: '17' }, Cookie)
  assert.ok((await al(`/oyun?grup=${g}&oyun=rulet`)).includes('<option value="17" selected>'))
  await new Promise((r) => setTimeout(r, 800))

  const oyna = await post('/oyun/oyna', { grup: GRUP, oyun: 'slot', miktar: '1000' }, Cookie)
  assert.equal(oyna.status, 303)
  assert.equal(oyna.headers.get('location'), `/oyun?grup=${g}&oyun=slot`)
  const sonra = await (await fetch(`${adres}/oyun?grup=${encodeURIComponent(GRUP)}`, { headers: { Cookie } })).text()
  assert.ok(sonra.includes('Slot'))
  const { xp } = getStats(GRUP, UYE)
  // Bakiyeye bakılmaz: kazanç önceki kayıpları tam kapatabilir.
  assert.equal(db.prepare("SELECT games FROM kumar_oyun WHERE chat_jid = ? AND user_jid = ? AND oyun = 'slot'").get(GRUP, UYE).games, 1)

  // Üye olmadığı grubun formu gönderilirse oynanmaz.
  await new Promise((r) => setTimeout(r, 800))
  await post('/oyun/oyna', { grup: 'baska@g.us', oyun: 'slot', miktar: '1000' }, Cookie)
  assert.equal(getStats(GRUP, UYE).xp, xp)

  // Lobi şeridi grubun en büyük vurgunlarını gösterir; ad kaçırılır.
  db.prepare("INSERT OR REPLACE INTO isimler (user_jid, ad, guncelleme) VALUES (?, '<b>Ali</b>', 1)").run(UYE)
  db.prepare("INSERT OR REPLACE INTO kumar_oyun (chat_jid, user_jid, oyun, won, lost, games, en_buyuk, en_kotu) VALUES (?, ?, 'kule', 1, 0, 1, 7500000, 0)").run(GRUP, UYE)
  const lobiHtml = await al(`/oyun?grup=${g}`)
  assert.ok(lobiHtml.includes('+7.500.000 XP') && lobiHtml.includes('&lt;b&gt;Ali&lt;/b&gt;'))

  panelUyeCikar(GRUP, [UYE])
  const atildi = await fetch(`${adres}/oyun`, { redirect: 'manual', headers: { Cookie } })
  assert.equal(atildi.status, 303)
  assert.equal(atildi.headers.get('location'), '/giris')
})

test('motor: mayın bahsi baştan alır, çekince öder; süre dolunca el kapanır', () => {
  db.prepare('INSERT OR REPLACE INTO stats (chat_jid, user_jid, messages, stickers, voices, xp, last_seen) VALUES (?, ?, 0, 0, 0, 50000, 1)').run(GRUP, 'm@lid')
  let simdi = 1_000_000
  const zamanlar = []
  const m = kumarMotoru({ saat: () => simdi, zamanlayici: (f) => zamanlar.push(f), temizle: () => {} })
  const kim = { chat: GRUP, user: 'm@lid' }

  m.basla(kim, { oyun: 'mayın', miktar: '1000' })
  assert.equal(getStats(GRUP, 'm@lid').xp, 49000)
  assert.ok(m.durum(kim).el)

  simdi += 1000
  m.tekOyna(kim, { oyun: 'slot', miktar: '1000' })
  assert.equal(m.durum(kim).sonuc.hata, 'Önce açık elini bitir.')

  simdi += 1000
  m.hamle(kim, { hamle: 'çek' })
  const d = m.durum(kim)
  assert.equal(d.el, null)
  assert.equal(d.sonuc.fark, 0)
  assert.equal(getStats(GRUP, 'm@lid').xp, 50000)

  simdi += 1000
  m.basla(kim, { oyun: 'kule', miktar: '1000', secim: 'orta' })
  zamanlar.at(-1)()
  assert.equal(m.durum(kim).el, null)
  assert.equal(getStats(GRUP, 'm@lid').xp, 50000)

  simdi += 1000
  m.basla(kim, { oyun: 'constructor', miktar: '1000' })
  assert.equal(m.durum(kim).sonuc.hata, 'Böyle bir oyun yok.')
})

test('panelde kumar yasağı ve günlük tavan yok; WhatsApp tarafında sürer', () => {
  const kim = { chat: GRUP, user: 'y@lid' }
  db.prepare('INSERT OR REPLACE INTO stats (chat_jid, user_jid, messages, stickers, voices, xp, last_seen) VALUES (?, ?, 0, 0, 0, 10000, 1)').run(GRUP, 'y@lid')
  // Tavanı WhatsApp yolundan doldur: 1000x kazanç piyasanın yarısını aşar, fazlası kasada kalır.
  const wp = bahisOyna({ chatJid: GRUP, userJid: 'y@lid', miktar: 1000, cevir: () => ({ carpan: 1000 }), oyun: 'slot' })
  assert.ok(wp.kesilen > 0)
  assert.ok(kumarYasagi(GRUP, 'y@lid') > Date.now())

  const once = getStats(GRUP, 'y@lid').xp
  const serbest = bahisOyna({ chatJid: GRUP, userJid: 'y@lid', miktar: 1000, cevir: () => ({ carpan: 1000 }), oyun: 'slot', tavansiz: true })
  assert.equal(serbest.kesilen, 0)
  assert.equal(getStats(GRUP, 'y@lid').xp, once + 999000)

  let simdi = 5_000_000
  const m = kumarMotoru({ saat: () => simdi, zamanlayici: () => {}, temizle: () => {} })
  m.tekOyna(kim, { oyun: 'slot', miktar: '1000' })
  assert.equal(m.durum(kim).sonuc.hata, undefined)
  simdi += 1000
  m.basla(kim, { oyun: 'mayın', miktar: '1000' })
  simdi += 1000
  m.hamle(kim, { hamle: 'çek' })
  assert.equal(m.durum(kim).sonuc.kesilen, 0)
})

test('hesap motoru: günlük ödül bir kez, olmayan coin bozdurulmaz', () => {
  db.prepare('INSERT OR REPLACE INTO stats (chat_jid, user_jid, messages, stickers, voices, xp, last_seen) VALUES (?, ?, 0, 0, 0, 5000, 1)').run(GRUP, 'h@lid')
  let simdi = 9_000_000
  const hm = hesapMotoru({ saat: () => simdi })
  const kim = { chat: GRUP, user: 'h@lid' }
  hm.islem(kim, { islem: 'gunluk' })
  assert.ok(hm.durum(kim).bildirim.tamam.includes('Günlük ödül'))
  assert.equal(hm.durum(kim).bildirim, null)
  simdi += 1000
  hm.islem(kim, { islem: 'gunluk' })
  assert.ok(hm.durum(kim).bildirim.hata.includes('zaten aldın'))
  simdi += 1000
  hm.islem(kim, { islem: 'coin-sat', miktar: '1' })
  assert.ok(hm.durum(kim).bildirim.hata.includes('coinin yok'))
})

test('panel şeker fırtınası: makine sayfada, çevirme ve bonus XP\'ye yazılır', async () => {
  db.prepare('INSERT OR REPLACE INTO stats (chat_jid, user_jid, messages, stickers, voices, xp, last_seen) VALUES (?, ?, 0, 0, 0, 1000000, 1)').run(GRUP, 'sk@lid')
  let simdi = 50_000_000
  const m = kumarMotoru({ saat: () => simdi })
  const kim = { chat: GRUP, user: 'sk@lid' }
  m.tekOyna(kim, { oyun: 'şeker', miktar: '1000' })
  const s = m.durum(kim).sonuc
  assert.equal(s.hata, undefined)
  assert.equal(s.bahis, 1000)
  assert.equal(getStats(GRUP, 'sk@lid').xp, 1_000_000 + s.fark)
  assert.ok(s.sonuc.ana.adimlar.length >= 1)
  const html = String(oyunSayfasi({ chat: GRUP, oyun: 'şeker', durum: { xp: 0, el: null, sonuc: s } }))
  assert.ok(html.includes('data-seker="') && html.includes('seker-tahta'))
  assert.equal(String(oyunSayfasi({ chat: GRUP, oyun: 'şeker', durum: { xp: 0, el: null, sonuc: null } })).match(/class="seker[ "]/g).length, 30)

  simdi += 1000
  const once = getStats(GRUP, 'sk@lid').xp
  m.tekOyna(kim, { oyun: 'şeker', miktar: '1000', secim: 'bonus' })
  const b = m.durum(kim).sonuc
  assert.equal(b.bahis, 1000 * BONUS_FIYATI)
  assert.equal(b.taban, 1000)
  assert.ok(b.sonuc.bedava)
  assert.equal(getStats(GRUP, 'sk@lid').xp, once + b.fark)

  simdi += 1000
  m.tekOyna(kim, { oyun: 'şeker', miktar: 'hepsi', secim: 'bonus' })
  assert.match(m.durum(kim).sonuc.hata, /Bonus .* XP tutar/)
})

test('hesap motoru: bankadan seçilen vadeyle kredi, vade dışı reddedilir', () => {
  db.prepare("INSERT OR REPLACE INTO stats (chat_jid, user_jid, messages, stickers, voices, xp, last_seen) VALUES (?, 'bot@s.whatsapp.net', 0, 0, 0, 10000000, 1)").run(GRUP)
  db.prepare('INSERT OR REPLACE INTO stats (chat_jid, user_jid, messages, stickers, voices, xp, last_seen) VALUES (?, ?, 0, 0, 0, 5000, 1)').run(GRUP, 'kr@lid')
  let simdi = 9_000_000
  const hm = hesapMotoru({ saat: () => simdi })
  const kim = { chat: GRUP, user: 'kr@lid' }
  hm.islem(kim, { islem: 'kredi-cek', miktar: '10 bin', urun: '5', vade: '1' })
  assert.ok(hm.durum(kim).bildirim.hata.includes('2-12 saat'))
  simdi += 1000
  hm.islem(kim, { islem: 'kredi-cek', miktar: '10 bin', urun: '5', vade: '3' })
  assert.ok(hm.durum(kim).bildirim.tamam.startsWith('TEB · Mega Kredi'))
  const d = hm.durum(kim)
  assert.equal(d.kredi.kredi.urun, 5)
  assert.equal(d.kredi.urunler.length, 12)
  assert.equal(getStats(GRUP, 'kr@lid').xp, 5000 + 10_000 - 300)
  db.prepare('DELETE FROM kredi WHERE user_jid = ?').run('kr@lid')
})

// Sabit deste: sırayla oyuncu, oyuncu, krupiye (açık), krupiye (kapalı), sonra çekilenler.
function bjMasa(kartlar, xp = 100000) {
  const user = `bj${Math.random()}@lid`
  db.prepare('INSERT INTO stats (chat_jid, user_jid, messages, stickers, voices, xp, last_seen) VALUES (?, ?, 0, 0, 0, ?, 1)').run(GRUP, user, xp)
  let simdi = 20_000_000
  const m = kumarMotoru({
    saat: () => simdi,
    zamanlayici: () => {},
    temizle: () => {},
    deste: () => kartlar.map((deger) => ({ deger, renk: '♠' })).reverse(),
  })
  const kim = { chat: GRUP, user }
  m.basla(kim, { oyun: 'blackjack', miktar: '1000' })
  const hamle = (ad) => {
    simdi += 1000
    m.hamle(kim, { hamle: ad })
    return m.durum(kim)
  }
  return { m, kim, hamle, xp: () => getStats(GRUP, user).xp }
}

test('blackjack çift: bahis ikiye katlanır, tek kart çekilir, el kapanır', () => {
  const t = bjMasa(['5', '6', '9', '8', '10'])
  assert.equal(t.xp(), 99000)
  const d = t.hamle('çift')
  assert.equal(d.el, null)
  assert.equal(d.sonuc.bahis, 2000)
  assert.equal(d.sonuc.fark, 2000)
  assert.equal(t.xp(), 102000)

  // Üç kartla çift olmaz, XP yetmezse de olmaz.
  const u = bjMasa(['2', '3', '9', '8', '2', '10'])
  u.hamle('kart')
  assert.ok(u.hamle('çift').el.uyari.includes('ilk iki kart'))
  const fakir = bjMasa(['5', '6', '9', '8', '10'], 1500)
  assert.ok(fakir.hamle('çift').el.uyari.includes('yetmiyor'))
  assert.equal(fakir.xp(), 500)
})

test('blackjack böl: iki el ayrı oynanır, 21 doğal sayılmaz', () => {
  // 8-8 bölünür: ilk el 8+3 → kart 10 = 21, ikinci el 8+10 = 18 dur; krupiye 9+8 = 17.
  const t = bjMasa(['8', '8', '9', '8', '3', '10', '10'])
  const bolundu = t.hamle('böl')
  assert.equal(bolundu.el.eller.length, 2)
  assert.equal(t.xp(), 98000)
  assert.equal(bolundu.el.bol, false)
  const ilk = t.hamle('kart')
  assert.equal(ilk.el.eller[1].aktif, true)
  const son = t.hamle('dur')
  assert.equal(son.el, null)
  assert.equal(son.sonuc.fark, 2000)
  assert.equal(t.xp(), 102000)

  // As bölünce birer kart gelir, el hemen biter; A+K blackjack değil 2x öder.
  const as = bjMasa(['A', 'A', '9', '8', 'K', '5'])
  const d = as.hamle('böl')
  assert.equal(d.el, null)
  assert.equal(d.sonuc.fark, 0) // A+K kazanır (+1000), A+5 = 16 kaybeder (-1000)

  const farkli = bjMasa(['8', '9', '9', '8'])
  assert.ok(farkli.hamle('böl').el.uyari.includes('aynı değerde'))
})

test('blackjack sigorta ve teslim', () => {
  // Açık kart as, kapalı kart K: sigorta 500 tutar, 1500 döner; ana bahis yanar.
  const t = bjMasa(['10', '9', 'A', 'K'])
  assert.equal(t.m.durum(t.kim).el.sigortaSor, true)
  const d = t.hamle('sigorta')
  assert.equal(d.el, null)
  assert.equal(d.sonuc.fark, 0)
  assert.equal(t.xp(), 100000)

  // Sigortasız devam: krupiyede blackjack yoksa oyun sürer.
  const u = bjMasa(['10', '9', 'A', '6', '10'])
  const devam = u.hamle('devam')
  assert.equal(devam.el.sigortaSor, false)
  assert.equal(u.hamle('dur').sonuc.fark, 1000) // krupiye A+6 = 17, 19 kazanır

  // Açık kart 10, kapalı as: krupiye bakar, el hamle yapılmadan biter.
  const bakti = bjMasa(['10', '9', 'K', 'A'])
  assert.equal(bakti.m.durum(bakti.kim).el, null)
  assert.equal(bakti.xp(), 99000)

  const teslim = bjMasa(['10', '6', '10', '9'])
  assert.equal(teslim.hamle('teslim').sonuc.fark, -500)
  assert.equal(teslim.xp(), 99500)
})

test('motor: büyük kazanç akışta bir kez paylaşılır, küçüğü paylaşılmaz', () => {
  const kim = { chat: GRUP, user: 'v@lid' }
  db.prepare('INSERT OR REPLACE INTO stats (chat_jid, user_jid, messages, stickers, voices, xp, last_seen) VALUES (?, ?, 0, 0, 0, 10000000, 1)').run(GRUP, 'v@lid')
  let simdi = 20_000_000
  const m = kumarMotoru({ saat: () => simdi, zamanlayici: () => {}, temizle: () => {} })
  assert.equal(m.vurgunAl(kim), null)
  // Crash 5x hedefi kazanınca net kazanç bahsin 4 katıdır, yani büyük kazanç; ~%19 tutar.
  let kazandi = null
  for (let i = 0; i < 200 && !kazandi; i++) {
    simdi += 1000
    m.tekOyna(kim, { oyun: 'crash', miktar: '1000', secim: '5' })
    const s = m.durum(kim).sonuc
    if (s.fark > 0) kazandi = s
    else assert.equal(m.vurgunVar(kim), false)
  }
  assert.ok(kazandi)
  const v = m.vurgunAl(kim)
  assert.deepEqual([v.oyun, v.bahis, v.kazanc, v.carpan], ['crash', 1000, 4000, 5])
  assert.equal(m.vurgunAl(kim), null)
})

test('hesap motoru: panelde mülk al, sat, devret, yükselt; sayfa sandığı çizer', async () => {
  const { coinAyarla, mulkDurumu } = await import('../lib/stats.js')
  const { emlakSayfasi } = await import('../panel/emlakSayfalari.js')
  for (const u of ['em@lid', 'em2@lid']) {
    db.prepare('INSERT OR REPLACE INTO stats (chat_jid, user_jid, messages, stickers, voices, xp, last_seen) VALUES (?, ?, 1, 0, 0, 5000, 1)').run(GRUP, u)
  }
  coinAyarla({ chatJid: GRUP, userJid: 'em@lid', adet: 100 })
  let simdi = 70_000_000
  const hm = hesapMotoru({ saat: () => simdi })
  const kim = { chat: GRUP, user: 'em@lid' }
  const yap = (alanlar) => {
    simdi += 1000
    hm.islem(kim, alanlar)
    return hm.durum(kim).bildirim
  }
  const adet = (u, kod) => mulkDurumu({ chatJid: GRUP, userJid: u }).find((m) => m.mulk.kod === kod)?.adet ?? 0

  for (let i = 0; i < 6; i += 1) assert.ok(yap({ islem: 'mulk-al', urun: 'ev' }).tamam)
  assert.equal(adet('em@lid', 'ev'), 6)
  assert.ok(yap({ islem: 'mulk-al', urun: 'ev_efsane' }).hata.includes('satın alınmaz'))
  assert.ok(yap({ islem: 'mulk-al', urun: 'otel' }).hata.includes('coin gerekiyor'))

  assert.ok(yap({ islem: 'mulk-sat', urun: 'ev', miktar: '1' }).tamam.includes('satıldı'))
  assert.ok(yap({ islem: 'mulk-devret', urun: 'ev', miktar: '1', hedef: 'bot@s.whatsapp.net' }).hata, 'bota verilmez')
  assert.ok(yap({ islem: 'mulk-devret', urun: 'ev', miktar: '1', hedef: 'em@lid' }).hata, 'kendine verilmez')
  assert.ok(yap({ islem: 'mulk-devret', urun: 'ev', miktar: '1', hedef: 'em2@lid' }).tamam)
  assert.equal(adet('em2@lid', 'ev'), 1)
  assert.equal(adet('em@lid', 'ev'), 4)

  simdi += 1000
  hm.islem(kim, { islem: 'mulk-yukselt', urun: 'ev', miktar: '4' })
  const d = hm.durum(kim)
  assert.deepEqual([d.bildirim.yukselt.basarili, d.bildirim.yukselt.sans], [true, 100])
  assert.equal(adet('em@lid', 'ev_efsane'), 1)
  const html = String(emlakSayfasi({ chat: GRUP, durum: d, emlak: hm.emlak(kim) }))
  assert.ok(html.includes('id="sandik"') && html.includes('kazandi') && !html.includes('id="bildirim"'))
  assert.ok(html.includes('em2@lid') && !html.includes('value="em@lid"'), 'devir listesi kendini içermez')
  assert.ok(yap({ islem: 'mulk-yukselt', urun: 'ev', miktar: '1' }).hata.includes('gerekiyor'))
})
