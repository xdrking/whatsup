// Panelin Suly borsası ve SulyMarket sayfaları. Fiyat servisi sahtedir, ağa çıkılmaz.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const klasor = mkdtempSync(path.join(tmpdir(), 'panelsuly-'))
process.env.LOG_LEVEL = 'silent'
process.env.STATS_DB = path.join(klasor, 'test.db')
// Eski testler son ekonomi seviyesinin rakamlarını bekler (Faz 140).
process.env.YENI_GRUP_SEVIYE = '4'

const { getDb } = await import('../lib/db.js')
const { BIRIM } = await import('../lib/kripto.js')
const { katliFiyat, URUNLER } = await import('../lib/sulymarket.js')
const { sifreHashle } = await import('../panel/guvenlik.js')
const { panelKaydet } = await import('../lib/panelHesap.js')
const { getStats, karaborsaDurumu, nftListesi } = await import('../lib/stats.js')
const { sunucuKur } = await import('../panel/sunucu.js')
const { veriAc } = await import('../panel/veri.js')

const GRUP = 'g1@g.us'
const UYE = '111@lid'
const db = getDb()
db.exec(`
  INSERT INTO stats (chat_jid, user_jid, messages, stickers, voices, xp, last_seen) VALUES
    ('${GRUP}', '${UYE}', 10, 0, 0, 100000000, 1), ('${GRUP}', 'bot@s.whatsapp.net', 0, 0, 0, 0, 1);
  INSERT INTO ayar (anahtar, deger) VALUES ('bot_jid', 'bot@s.whatsapp.net');
  INSERT INTO ekonomi (chat_jid, day, arz, kur) VALUES ('${GRUP}', '${new Date(Date.now() - 2 * 86_400_000).toISOString().slice(0, 10)}', 1, 900000);
`)
panelKaydet({ uyelikler: [{ chatJid: GRUP, userJid: UYE }], numara: '905551112233', lid: '111', sifre: await sifreHashle('oyuncu-sifresi') })

let usd = 60_000
const simdi = Date.now()
const veri = veriAc()
const sunucu = sunucuKur({
  sifreHash: await sifreHashle('yonetici'), veri, yedekKlasoru: path.join(klasor, 'yedek'),
  fiyat: async () => usd && { usd, zaman: Date.now() },
  gecmis: async (ad) => (usd ? Array.from({ length: 30 }, (_, i) => ({ zaman: simdi - (30 - i) * (ad === '30g' ? 86_400_000 : 900_000), usd: 59_000 + i * 20 })) : []),
})
await new Promise((tamam) => sunucu.listen(0, '127.0.0.1', tamam))
const adres = `http://127.0.0.1:${sunucu.address().port}`
after(() => {
  sunucu.close()
  veri.db.close()
  rmSync(klasor, { recursive: true, force: true })
})

const post = (yol, alanlar, Cookie = '') => fetch(adres + yol, {
  method: 'POST', redirect: 'manual',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...(Cookie ? { Cookie } : {}) },
  body: new URLSearchParams(alanlar),
})
const Cookie = (await post('/giris', { kimlik: '905551112233', sifre: 'oyuncu-sifresi' })).headers.get('set-cookie').split(';')[0]
const al = async (yol) => (await fetch(adres + yol, { headers: { Cookie } })).text()
const g = encodeURIComponent(GRUP)
const bekle = () => new Promise((r) => setTimeout(r, 750))
const islem = async (sayfa, ad, ek = {}) => {
  await bekle()
  await post('/oyun/islem', { grup: GRUP, sayfa, islem: ad, ...ek }, Cookie)
  return al(`/oyun/${sayfa}?grup=${g}`)
}
const birim = () => karaborsaDurumu({ chatJid: GRUP, userJid: UYE }).birim

test('Suly sayfası: fiyat, grafikler, satır içi betik ve stil yok', async () => {
  const html = await al(`/oyun/suly?grup=${g}&aralik=1s`)
  assert.ok(html.includes('$60.000'))
  assert.ok(html.includes('Canlı'))
  assert.equal(html.match(/<svg class="cizgi-grafik/g).length, 6, 'üç grafik, iki boy')
  assert.ok(html.includes('aria-current="true">1 saat'))
  assert.ok(!/ style="/.test(html) && !/<script(?![^>]*src=)/.test(html))
  assert.ok(!html.includes('NaN') && !html.includes('undefined'))
  assert.ok((await al(`/oyun/suly?grup=${g}&aralik=constructor`)).includes('aria-current="true">24 saat'))

  const canli = await al(`/oyun/suly-canli?grup=${g}&aralik=24s`)
  assert.ok(canli.trim().startsWith('<div id="suly-canli"'))
  assert.equal((await fetch(`${adres}/oyun/suly-canli?grup=baska`, { headers: { Cookie } })).status, 404)
  assert.ok((await fetch(`${adres}/oyun/suly-canli?grup=${g}`)).url.endsWith('/giris'))
})

test('Suly alım satımı: fiyat formdan gelmez, kesinti hazineye', async () => {
  assert.ok((await islem('suly', 'suly-al', { tutar: '2', usd: '0.01' })).includes('2 Suly aldın'))
  assert.equal(birim(), 2 * BIRIM)
  const { xp } = getStats(GRUP, UYE)
  assert.ok(100_000_000 - xp > 40_000, 'formdaki usd yok sayılır')
  assert.ok((await islem('suly', 'suly-al', { tutar: 'abc' })).includes('Kaç Suly'))
  assert.ok((await islem('suly', 'suly-sat', { tutar: '0,5' })).includes('0,5 Suly sattın'))
  assert.ok((await islem('suly', 'suly-sat', { tutar: 'hepsi' })).includes('1,5 Suly sattın'))
  assert.equal(birim(), 0)
  assert.ok(getStats(GRUP, UYE).xp > xp && getStats(GRUP, UYE).xp < 100_000_000)
})

test('fiyat servisi düşünce alım satım kapanır, sayfa açılır', async () => {
  usd = 0
  const html = await islem('suly', 'suly-al', { tutar: '1' })
  assert.ok(html.includes('alım satım kapalı'))
  assert.equal(birim(), 0)
  usd = 60_000
})

test('SulyMarket: ürün, kutu, NFT al ve boz', async () => {
  db.prepare('INSERT OR REPLACE INTO kripto (chat_jid, user_jid, birim) VALUES (?, ?, ?)').run(GRUP, UYE, 1_000_000 * BIRIM)
  const kat = () => karaborsaDurumu({ chatJid: GRUP, userJid: UYE }).kat
  let once = birim()
  let ucret = katliFiyat(15, kat()) * 2 * BIRIM
  const html = await al(`/oyun/sulymarket?grup=${g}`)
  for (const u of URUNLER) assert.ok(html.includes(`name="urun" value="${u.kod}"`), u.kod)
  // Adres çizimin sürümünü taşır: çizim değişince tarayıcı önbelleği eski görseli göstermesin.
  assert.match(html, /src="\/nft\/30\.png\?v=[^"]+"/)

  assert.ok((await islem('sulymarket', 'market-al', { urun: 'vpn', tutar: '2' })).includes('VPN x2'))
  assert.ok(kat() > 1 && html.includes('taban x'))
  assert.equal(birim(), once - ucret, 'sayfada yazan anlık fiyat düşer')
  assert.ok((await islem('sulymarket', 'market-al', { urun: 'tabanca', tutar: '1' })).includes('çeten olmalı'))
  assert.ok((await islem('sulymarket', 'market-al', { urun: 'kutu', tutar: '3' })).includes('tek tek'))
  assert.ok((await islem('sulymarket', 'market-al', { urun: 'constructor' })).includes('Böyle bir ürün yok'))
  assert.ok((await islem('sulymarket', 'nft-al', { urun: '30' })).includes('artık senin'))
  assert.deepEqual(nftListesi(GRUP, UYE).map((r) => r.no), [30])
  assert.ok((await al(`/s/profil?grup=${g}&id=${encodeURIComponent(UYE)}`)).includes('NFT koleksiyonu'))
  assert.ok((await islem('sulymarket', 'nft-boz', { urun: '30' })).includes('markete döndü'))
  assert.ok((await islem('sulymarket', 'nft-boz', { urun: '30' })).includes('senin değil'))
  await bekle()
  once = birim()
  ucret = katliFiyat(25, kat()) * BIRIM
  await post('/oyun/islem', { grup: GRUP, sayfa: 'sulymarket', islem: 'market-al', urun: 'kutu' }, Cookie)
  assert.equal(birim(), once - ucret)
  // Kutudan rastgele polis ya da güvenlik duvarı çıkabilir; ikisi de sonraki testleri engellerdi.
  db.prepare('DELETE FROM hapis').run()
  db.prepare('UPDATE hack SET duvar_until = 0').run()
})

test('NFT görseli PNG olarak gelir, bilinmeyen numara 404', async () => {
  const y = await fetch(`${adres}/nft/1.png`)
  assert.equal(y.headers.get('content-type'), 'image/png')
  assert.ok((await y.arrayBuffer()).byteLength > 500)
  assert.equal((await fetch(`${adres}/nft/181.png`)).headers.get('content-type'), 'image/webp', 'hareketli NFT')
  assert.equal((await fetch(`${adres}/nft/0.png`)).status, 404)
  assert.equal((await fetch(`${adres}/nft/999.png`)).status, 404)
})

test('Kaçak mal: panelden sefer yola çıkar, harita kamyonu gösterir', async () => {
  db.prepare('INSERT OR REPLACE INTO kripto (chat_jid, user_jid, birim) VALUES (?, ?, ?)').run(GRUP, UYE, 100_000 * BIRIM)
  const html = await al(`/oyun/kacak?grup=${g}`)
  assert.ok(html.includes('Bugünün malları') && !html.includes('animateTransform'))
  const mal = html.match(/<select name="urun"><option value="(\w+)"/)[1]
  assert.ok((await islem('kacak', 'kacak-yolla', { urun: mal, hedef: 'constructor', tutar: '1' })).includes('Mal ve şehir seç'))
  const yolda = await islem('kacak', 'kacak-yolla', { urun: mal, hedef: 'ankara', tutar: '2' })
  assert.ok(yolda.includes('Ankara yolunda') && yolda.includes('animateTransform'))
  assert.ok(!yolda.includes('YOLA ÇIKAR'))
  assert.ok(!yolda.includes(' style='))
})

test('Siber Savaş: CSRF, tek gönderim, envanter ve gizli banka', async () => {
  const stats = await import('../lib/stats.js')
  const kim = { chatJid: GRUP, userJid: UYE }
  const diger = '222@lid'
  db.prepare('INSERT INTO stats(chat_jid,user_jid,xp) VALUES (?,?,1)').run(GRUP, diger)
  stats.siberUyeler(GRUP, [UYE, diger])
  db.prepare('INSERT OR REPLACE INTO kripto VALUES (?,?,?)').run(GRUP, UYE, 1000 * BIRIM)
  const sayfa = await al('/oyun/sulymarket?grup=' + g)
  const kartlar = sayfa.match(/<li class="mal">[\s\S]*?<\/li>/g)
  const siberKartlar = kartlar.filter((kart) => kart.includes('name="token"'))
  assert.equal(siberKartlar.length, 12)
  for (const kart of siberKartlar) {
    assert.doesNotMatch(kart, /<summary|<details|data-soru/)
    assert.match(kart, /<form class="islem duz"/)
    assert.match(kart, /<button class="">SATIN AL<\/button>/)
    assert.match(kart, /<b>🟠 /)
  }
  const token = sayfa.match(/name="token" value="([^"]+)"/)[1]
  const form = { grup: GRUP, sayfa: 'siber', islem: 'market-al', urun: 'antivirus', onay: katliFiyat(60, karaborsaDurumu(kim).kat) }
  assert.equal((await post('/oyun/islem', form, Cookie)).status, 403)
  const html = await islem('siber', 'market-al', { ...form, token })
  assert.match(html, /Antivirüs ×1/)
  assert.match(html, /class="karanlik"><ul class="mallar">/)
  assert.match(html, /<button class="" data-soru="[^"]+">KULLAN<\/button>/)
  assert.match(html, /<button class="">🔎 Tara<\/button>/)
  assert.doesNotMatch(html, /siber-form|<summary>Kullan/)
  assert.ok(html.includes('🟠</span> Suly'))
  assert.ok(!html.includes('💎</span> Suly'))
  assert.doesNotMatch(html, / style="|<script(?![^>]*src=)/)
  assert.equal((await post('/oyun/islem', { ...form, token }, Cookie)).status, 403)
  db.prepare("INSERT INTO karaborsa VALUES (?,?,'hayalet',1)").run(GRUP, diger)
  db.prepare('INSERT OR REPLACE INTO banka(chat_jid,user_jid,bakiye,faiz_saat) VALUES (?,?,9876543,?)').run(
    GRUP,
    UYE,
    Math.floor(Date.now() / 3600000),
  )
  assert.ok(stats.virusKullan({ ...kim, userJid: diger, hedef: UYE, kod: 'hayalet' }).id)
  for (const ad of ['banka', 'hesap', 'siber']) {
    const body = await al('/oyun/' + ad + '?grup=' + g)
    assert.doesNotMatch(body, /9[.,]?876[.,]?543|Hayalet Virüs/)
    assert.match(body, /Siber Savaş/)
  }
  // Aynı oturumda tarama, temizleme, saldırı ve onaylı fidye.
  const formToken = (html) => html.match(/name="token" value="([^"]+)"/)[1]
  const siberGorunum = () => al('/oyun/siber?grup=' + g)
  const tara = await islem('siber', 'siber-tara', { token: formToken(await siberGorunum()) })
  assert.match(tara, /Hayalet Virüs/)
  const temiz = await islem('siber', 'siber-kullan', { token: formToken(tara), urun: 'antivirus' })
  assert.match(temiz, /Sistem temizlendi/)
  db.prepare("INSERT INTO karaborsa VALUES (?,?,'sakavirusu',1)").run(GRUP, UYE)
  const liste = await siberGorunum()
  assert.doesNotMatch(liste, /222@lid/)
  const hedef = stats.siberKimlik(GRUP, diger)
  assert.ok(liste.includes(hedef))
  assert.ok(liste.includes('<button class="">KULLAN</button>'))
  await islem('siber', 'siber-kullan', { token: formToken(liste), urun: 'sakavirusu', hedef })
  assert.ok(stats.sakaAdi(GRUP, diger))
  // SulyMarket'in EMP'si buradan kullanılır; duvarı olmayan hedefte harcanmaz.
  db.prepare("INSERT INTO karaborsa VALUES (?,?,'emp',1)").run(GRUP, UYE)
  const empSayfa = await siberGorunum()
  assert.match(empSayfa, /EMP bombası ×1/)
  const duvarsiz = await islem('siber', 'siber-emp', { token: formToken(empSayfa), urun: 'emp', hedef })
  assert.match(duvarsiz, /EMP harcanmadı/)
  db.prepare('INSERT INTO hack (chat_jid, user_jid, duvar_until) VALUES (?, ?, ?) ON CONFLICT (chat_jid, user_jid) DO UPDATE SET duvar_until = excluded.duvar_until').run(GRUP, diger, Date.now() + 3600000)
  assert.match(await islem('siber', 'siber-emp', { token: formToken(duvarsiz), urun: 'emp', hedef }), /duvarı yandı/)
  assert.equal(db.prepare('SELECT duvar_until AS d FROM hack WHERE chat_jid = ? AND user_jid = ?').get(GRUP, diger).d, 0)
  assert.doesNotMatch(await siberGorunum(), /EMP bombası ×/)
  db.prepare("INSERT INTO karaborsa VALUES (?,?,'kriptofidye',1)").run(GRUP, diger)
  db.prepare('UPDATE siber_etki SET bas=bas-86400000 WHERE chat_jid=? AND kod=?').run(GRUP, 'hayalet')
  const r = stats.virusKullan({ ...kim, userJid: diger, hedef: UYE, kod: 'kriptofidye', usd: 0.01 })
  assert.ok(r.fidye)
  const kilit = await al('/oyun/banka?grup=' + g)
  assert.match(kilit, /Hesabınız kilitlendi/)
  assert.match(kilit, /<button class="">Fidye öde<\/button>/)
  assert.match(kilit, /<button class="ikincil" data-soru="[^"]+">Antivirüs kullan<\/button>/)
  assert.doesNotMatch(kilit, /9[.,]?876[.,]?543|banka-yatir|banka-cek/)
  const once = birim()
  const ozet = await islem('siber', 'siber-ode', { token: formToken(kilit) })
  const onay = ozet.match(/name="onay" value="([^"]+)"/)[1]
  assert.equal(birim(), once)
  await islem('siber', 'siber-ode', { token: formToken(ozet), onay })
  assert.equal(birim(), once - r.fidye)
  assert.equal(stats.kriptoDurumu({ ...kim, userJid: diger }).birim, r.fidye)
})
