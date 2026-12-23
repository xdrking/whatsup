import { siberSayfasi } from './siberSayfasi.js'
import { siberUrun } from '../lib/siber.js'
import { siberZaman, siberKimlik, siberForm, siberFormIsle, siberDurum, siberHedefler, oyuncuAdi } from '../lib/stats.js'
// Panelin HTTP tarafı. Yalnızca 127.0.0.1'i dinler, dışarıya nginx açar.
import { okunusHtml } from './okunus.js'
import { grupBaglaminda, grupBaglaminiAyarla } from '../lib/ayarlar.js'
import { createReadStream, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import logger from '../lib/logger.js'
import { getStats } from '../lib/stats.js'
import { girisHesaplari, oturumDeposu, panelHesaplari } from '../lib/panelHesap.js'
import { denemeSiniri, OTURUM_SANIYE, oturumlar, sifreDogru, sifreHashle } from './guvenlik.js'
import { buyukVurgunlar, hazineyiTani, kumarMotoru, TEK_OYUNLAR as TEK } from './kumar.js'
import { hesapMotoru } from './hesap.js'
import { btcFiyati, btcGecmisi, GRAFIK_ARALIKLARI } from '../lib/kripto.js'
import { nftBul } from '../lib/nft.js'
import { nftGorseli, nftHareketi } from '../lib/nftResim.js'
import { coinCanli, coinSayfasi, sulyCanli, sulyMarketSayfasi, sulySayfasi } from './sulySayfalari.js'
import { emlakSayfasi } from './emlakSayfalari.js'
import { kacakSayfasi } from './kacakSayfasi.js'
import { carkSayfasi, coinMarketSayfasi, kasaSayfasi } from './kasaSayfalari.js'
import { bankaSayfasi, HESAP_SAYFALARI, hesapSayfasi } from './hesapSayfalari.js'
import { grupSecimi, hesapLink, lobi, oyunLink, oyunSayfasi, oyunVar } from './oyunSayfalari.js'
import { girisSayfasi, grupListesi, grupSayfasi, hataSayfasi, hisseSayfasi, kisiSayfasi } from './sayfalar.js'
import { sonYedek } from './yedek.js'
import { sosyalIsle, sosyalMotoru } from './sosyal.js'
import { ikonlar, MANIFEST } from './pwa.js'
import { pushMotoru } from './push.js'
import { bildirimKancasiKur } from '../lib/sosyal.js'
import { yonetimIsle, yonetimMotoru } from './yonetim.js'
import { limanMotoru } from './liman.js'
import { roketIslem, roketPaketi, roketSayfasi } from './roketSayfasi.js'
import { roketDurumu } from '../lib/roket.js'
import { ortakIslem, ortakIzi, ortakOzet, ortakPaketi, ortakSayfasi } from './ortakSayfa.js'
import { limanIcerik, limanSayfasi } from './limanSayfalari.js'
import { betikDili, t } from '../lib/dil.js'

const CEREZ = '__Host-panel'
const AZAMI_GOVDE = 1024
const KLASOR = path.dirname(fileURLToPath(import.meta.url))
const STIL = readFileSync(path.join(KLASOR, 'stil.css'))
const KUMARHANE_STIL = readFileSync(path.join(KLASOR, 'kumarhane.css'))
const OYUN_BETIGI = betikDili(readFileSync(path.join(KLASOR, 'oyun.js')))
const SEKER_BETIGI = betikDili(readFileSync(path.join(KLASOR, 'seker.js')))
const ZINCIR_BETIGI = betikDili(readFileSync(path.join(KLASOR, 'zincir.js')))
const YILDIRIM_BETIGI = betikDili(readFileSync(path.join(KLASOR, 'yildirim.js')))
const EMLAK_BETIGI = betikDili(readFileSync(path.join(KLASOR, 'emlak.js')))
const KASA_BETIGI = betikDili(readFileSync(path.join(KLASOR, 'kasa.js')))
const LIMAN_BETIGI = betikDili(readFileSync(path.join(KLASOR, 'liman-istemci.js')))
const ROKET_BETIGI = betikDili(readFileSync(path.join(KLASOR, 'roket-istemci.js')))
const ORTAK_BETIGI = betikDili(readFileSync(path.join(KLASOR, 'ortak-istemci.js')))
// WhatsApp ile aynı turda oynanan canlı oyunlar: `iz` paketin değişip değişmediğini söyler.
const ortakTanim = (oyun) => ({ islem: (kim, f) => ortakIslem(oyun, kim, f), paket: (kim) => ortakPaketi(oyun, kim), iz: ortakIzi, sayfa: (s) => ortakSayfasi(oyun, s) })
const CANLI_OYUNLAR = {
  roket: { islem: roketIslem, paket: roketPaketi, iz: ({ simdi, ...p }) => JSON.stringify(p), sayfa: roketSayfasi },
  tombala: ortakTanim('tombala'),
  bom: ortakTanim('bom'),
}
// 3D katmanı (three.js paketi, ~650 KB) yalnızca 3D'li oyunların sayfasında yüklenir; sıkıştırılmış hali bir kez hazırlanır.
const UC_BOYUT_BETIGI = betikDili(readFileSync(path.join(KLASOR, 'kumar3d.js')))
const UC_BOYUT_GZIP = gzipSync(UC_BOYUT_BETIGI, { level: 9 })
const SOSYAL_STIL = readFileSync(path.join(KLASOR, 'sosyal.css'))
const SOSYAL_BETIGI = betikDili(readFileSync(path.join(KLASOR, 'sosyal-istemci.js')))
const SERVIS_ISCISI = betikDili(readFileSync(path.join(KLASOR, 'sw.js')))

const GUVENLIK_BASLIKLARI = {
  // Betik yalnızca panelin kendi oyun.js dosyasıdır: satır içi betik yasak kalır, ad alanına
  // yazılan <script> çalışmaz. connect-src oyun.js'in formu sayfa yenilemeden göndermesi içindir.
  // img-src blob: seçilen fotoğrafın önizlemesi içindir; manifest ve worker PWA içindir (Faz 66).
  'Content-Security-Policy': "default-src 'none'; style-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self' blob:; manifest-src 'self'; worker-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex',
}

// nginx gerçek adresi X-Forwarded-For'a yazar; zincir olursa öndeki değerleri istemci
// uydurabilir. Panel 127.0.0.1'i dinlediği için bu başlığı nginx'ten başkası veremez.
function istemciIp(req) {
  const zincir = String(req.headers['x-forwarded-for'] ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  return zincir.at(-1) ?? req.socket.remoteAddress ?? ''
}

function cerezOku(req) {
  for (const parca of String(req.headers.cookie ?? '').split(';')) {
    const [ad, deger] = parca.trim().split('=')
    if (ad === CEREZ) return deger
  }
  return ''
}

const cerez = (deger, saniye) => `${CEREZ}=${deger}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${saniye}`

async function govdeOku(req, azami = AZAMI_GOVDE) {
  let govde = ''
  for await (const parca of req) {
    govde += parca
    if (govde.length > azami) return null
  }
  return new URLSearchParams(govde)
}

function bekleMetni(ms) {
  const dakika = Math.ceil(ms / 60_000)
  return t(`Çok fazla deneme. ${dakika} dakika sonra tekrar dene.`, `Too many attempts. Try again in ${dakika} minutes.`)
}

/** @param {{ sifreHash: string, veri: object, yedekKlasoru: string }} ayar */
export function sunucuKur({ sifreHash, veri, yedekKlasoru, kumar = kumarMotoru(), hesap: hesapIsleri = hesapMotoru(), sosyal = sosyalMotoru(), push = pushMotoru(), depo = oturumDeposu(), yonetim = null, liman = limanMotoru(), fiyat = btcFiyati, gecmis = btcGecmisi }) {
  bildirimKancasiKur(push)
  const sinir = denemeSiniri()
  const oturum = oturumlar({ depo })
  const yonetimM = yonetim ?? yonetimMotoru({ depo, veri, yedekKlasoru, push })
  // Yönetim uyarıları dakikada bir denetlenir (Faz 93); süreç kapanırken beklenmez.
  setInterval(() => {
    try {
      yonetimM.uyariTuru()
    } catch (err) {
      logger.error({ err }, t('Yönetim uyarı turu başarısız', 'Admin alert cycle failed'))
    }
  }, 60_000).unref()
  // Kimliği bulunmayan girişte de scrypt çalışır: yanıt süresinden hesabın varlığı anlaşılmasın.
  const sahteHash = sifreHashle('panel-sahte-sifre')

  const gonder = (res, kod, govde, basliklar = {}) => {
    const tur = basliklar['Content-Type'] ?? 'text/html; charset=utf-8'
    res.writeHead(kod, {
      ...GUVENLIK_BASLIKLARI,
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      ...basliklar,
    })
    res.end(tur.startsWith('text/html') ? okunusHtml(govde) : govde)
  }
  const yonlendir = (res, yer, basliklar = {}) => {
    res.writeHead(303, { ...GUVENLIK_BASLIKLARI, Location: yer, 'Cache-Control': 'no-store', ...basliklar })
    res.end()
  }

  const nftGorselleri = new Map()
  async function nftGonder(res, no) {
    const nft = nftBul(no)
    if (!nft) return gonder(res, 404, hataSayfasi(t('Böyle bir NFT yok.', 'No such NFT.')))
    // Görsel `no`'dan türer, değişmez; ilk istekte çizilir. Hareketli NFT hazır WebP'dir.
    if (!nftGorselleri.has(nft.no)) nftGorselleri.set(nft.no, await (nftHareketi(nft, 'webp') ?? nftGorseli(nft)))
    return gonder(res, 200, nftGorselleri.get(nft.no), { 'Content-Type': nft.hareketli ? 'image/webp' : 'image/png', 'Cache-Control': 'public, max-age=604800' })
  }

  /** Suly sayfasının verisi; fiyat ve grafikler aynı anda sorulur. */
  async function sulyVerisi(kim, url) {
    const istenen = url.searchParams.get('aralik') ?? ''
    const aralik = Object.hasOwn(GRAFIK_ARALIKLARI, istenen) ? istenen : '24s'
    const simdi = Date.now()
    const [anlik, noktalar, gunler] = await Promise.all([fiyat(), gecmis(aralik), gecmis('30g')])
    return { chat: kim.chat, aralik, anlik, noktalar, gunler, simdi, ...hesapIsleri.suly(kim) }
  }

  async function girisYap(req, res) {
    const form = await govdeOku(req)
    if (!form) return gonder(res, 413, girisSayfasi(t('İstek çok büyük.', 'Request too large.')))

    const ip = istemciIp(req)
    const { izin, bekleMs } = sinir.dene(ip)
    if (!izin) {
      logger.warn({ ip }, t('Panel girişi sınıra takıldı', 'Panel login hit the rate limit'))
      return gonder(res, 429, girisSayfasi(bekleMetni(bekleMs)), { 'Retry-After': String(Math.ceil(bekleMs / 1000)) })
    }

    const kimlik = (form.get('kimlik') ?? '').trim().slice(0, 40)
    const sifre = form.get('sifre') ?? ''

    // Kimlik boşsa yönetici girişidir (eski panel şifresi), doluysa oyuncu.
    if (!kimlik) {
      if (!(await sifreDogru(sifre, sifreHash))) {
        logger.warn({ ip }, t('Panelde yanlış şifre', 'Wrong panel password'))
        return gonder(res, 401, girisSayfasi(t('Şifre yanlış.', 'Wrong password.')))
      }
      sinir.basarili(ip)
      logger.info({ ip }, t('Panele yönetici girişi yapıldı', 'Admin logged in to panel'))
      return yonlendir(res, '/', { 'Set-Cookie': cerez(oturum.ac({ tur: 'yonetici' }), OTURUM_SANIYE) })
    }

    const hesaplar = girisHesaplari(kimlik)
    const hesap = hesaplar[0]
    if (!(await sifreDogru(sifre, hesap?.sifre ?? (await sahteHash))) || !hesap) {
      logger.warn({ ip }, t('Panelde yanlış oyuncu girişi', 'Wrong player login on panel'))
      return gonder(res, 401, girisSayfasi(t('Numara, LID ya da şifre yanlış.', 'Wrong number, LID or password.'), kimlik))
    }

    sinir.basarili(ip)
    logger.info({ ip }, t('Panele oyuncu girişi yapıldı', 'Player logged in to panel'))
    const veriler = { tur: 'oyuncu', numara: hesap.numara, lid: hesap.lid, surum: hesap.surum }
    return yonlendir(res, '/s', { 'Set-Cookie': cerez(oturum.ac(veriler), OTURUM_SANIYE) })
  }

  /** Oyuncunun hâlâ geçerli grup satırları: gruptan çıkan ya da şifresini değiştiren düşer. */
  function oyuncuHesaplari(o) {
    return panelHesaplari({ numara: o.numara, lid: o.lid }).filter((r) => r.surum === o.surum)
  }

  const grupAdlari = () => new Map(veri.gruplar().map((g) => [g.chat_jid, g.ad]))

  // Betiksiz Sisli Liman formunun hatası bir kez gösterilir.
  const limanHata = new Map()
  // Sisli Liman canlı akışları (SSE), kişi başı en çok LIMAN_AKIS_AZAMI sekme; fazlasında en eskisi kapanır.
  const limanAkislari = new Map()
  const LIMAN_AKIS_AZAMI = 4
  const canliHata = new Map()
  const canliAkislari = new Map()
  const roketOzeti = (chat) => {
    const tur = roketDurumu(chat)
    return tur.faz === 'lobi' || tur.faz === 'ucus' ? { faz: tur.faz, kisi: tur.biletler.length } : null
  }

  const ortak = { gonder, yonlendir, govdeOku, grupAdlari: () => grupAdlari(), guvenlik: GUVENLIK_BASLIKLARI, vurgunAl: (kim) => kumar.vurgunAl(kim) }

  async function oyuncuIsle(req, res, url, yontem, hesaplar) {
    // Bot (hazine) kimliği her istekte tanınır: tanınmadan açılan sayfada hazine en zenginler ortalamasına girip
    // SulyMarket fiyatını şişiriyor, WhatsApp'takinden pahalı satıyordu.
    hazineyiTani()
    if (url.pathname === '/') return yonlendir(res, '/s')
    if (await sosyalIsle({ req, res, url, yontem, hesaplar, ortak, motor: sosyal })) return
    const yol = `${yontem} ${url.pathname}`
    // Bulunan hesabın grubu ayar bağlamına girer (Faz 115): sayfa ve işlem o grubun fiyat ve haklarını kullanır.
    const hesapBul = (chat) => {
      const hesap = hesaplar.find((r) => r.chat_jid === chat)
      if (hesap) {
        grupBaglaminiAyarla(hesap.chat_jid)
        siberZaman(chat)
      }
      return hesap
    }
    // Sisli Liman masası kişinin bütün gruplarından görünür (Faz 135).
    const limanKim = (hesap) => ({
      chat: hesap.chat_jid, user: hesap.user_jid, uyelikler: hesaplar.map((r) => ({ chat: r.chat_jid, user: r.user_jid })),
    })

    if (yol === 'GET /oyun/suly-canli') {
      const hesap = hesapBul(url.searchParams.get('grup') ?? '')
      if (!hesap) return gonder(res, 404, '')
      return gonder(res, 200, sulyCanli(await sulyVerisi({ chat: hesap.chat_jid, user: hesap.user_jid }, url)).metin)
    }

    if (yol === 'GET /oyun/coin-canli') {
      const hesap = hesapBul(url.searchParams.get('grup') ?? '')
      if (!hesap) return gonder(res, 404, '')
      return gonder(res, 200, coinCanli({ chat: hesap.chat_jid, ...hesapIsleri.coinBorsa({ chat: hesap.chat_jid, user: hesap.user_jid }) }).metin)
    }

    const HESAP_CIZIMI = { siber:siberSayfasi, hesap: hesapSayfasi, banka: bankaSayfasi, coin: coinSayfasi, suly: sulySayfasi, sulymarket: sulyMarketSayfasi, emlak: emlakSayfasi, kasa: kasaSayfasi, cark: carkSayfasi, coinmarket: coinMarketSayfasi, kacak: kacakSayfasi }
    const hesapSayfa = yontem === 'GET' ? HESAP_SAYFALARI.find((ad) => url.pathname === `/oyun/${ad}`) : null

    if (yol === 'GET /oyun' || hesapSayfa) {
      const chat = url.searchParams.get('grup') ?? (hesaplar.length === 1 ? hesaplar[0].chat_jid : '')
      const hesap = hesapBul(chat)
      if (!hesap) {
        if (hesapSayfa) return yonlendir(res, '/oyun')
        const adlar = grupAdlari()
        return gonder(res, 200, grupSecimi(hesaplar.map((r) => ({
          chat: r.chat_jid, ad: adlar.get(r.chat_jid) ?? '', xp: getStats(r.chat_jid, r.user_jid).xp,
        }))))
      }
      const kim = { chat, user: hesap.user_jid, numara: hesap.numara, lid: hesap.lid }
      const cokGrup = hesaplar.length > 1
      if (hesapSayfa) {
        const token = ['siber','sulymarket','banka'].includes(hesapSayfa) ? siberForm(chat,kim.user) : ''
        const ek = hesapSayfa === 'siber' ? { market:hesapIsleri.market(kim), siber:{
          ...siberDurum({chatJid:chat,userJid:kim.user}),
          hedefler:siberHedefler(chat).filter(j=>j!==kim.user).map(j=>({id:siberKimlik(chat,j),ad:oyuncuAdi(chat,j)+' #'+siberKimlik(chat,j)})),
        }} : hesapSayfa === 'suly' ? { suly: await sulyVerisi(kim, url) }
          : hesapSayfa === 'coin' ? { borsa: { chat, ...hesapIsleri.coinBorsa(kim) } }
          : hesapSayfa === 'sulymarket' ? { market: hesapIsleri.market(kim), ben: hesap.user_jid }
          : hesapSayfa === 'emlak' ? { emlak: hesapIsleri.emlak(kim) }
          : hesapSayfa === 'kasa' ? { kasalar: hesapIsleri.kasalar(kim) }
          : hesapSayfa === 'cark' ? { cark: hesapIsleri.cark(kim) }
          : hesapSayfa === 'coinmarket' ? { cm: hesapIsleri.coinmarket(kim) }
          : hesapSayfa === 'kacak' ? { kacak: hesapIsleri.kacak(kim) } : {}
        return gonder(res, 200, HESAP_CIZIMI[hesapSayfa]({ token, chat, cokGrup, durum: hesapIsleri.durum(kim), ...ek }))
      }

      const oyun = url.searchParams.get('oyun') ?? ''
      const durum = kumar.durum(kim)
      if (oyunVar(oyun)) return gonder(res, 200, oyunSayfasi({ chat, oyun, cokGrup, durum }))
      return gonder(res, 200, lobi({ chat, grupAdi: grupAdlari().get(chat) ?? '', cokGrup, durum, vurgunlar: buyukVurgunlar(chat), limanLobi: liman.acikLobi(limanKim(hesap)), roketLobi: roketOzeti(chat), masalar: { tombala: ortakOzet('tombala', chat), bom: ortakOzet('bom', chat) } }))
    }

    // Sisli Liman canlı akışı (Faz 134): masa değişince yalnızca yeni sürüm numarası gider, tarayıcı kendi
    // görünümünü /oyun/liman/durum'dan alır (rol gizliliği görünümdedir, akışta hiçbir masa verisi yoktur).
    // nginx tamponlamasın diye X-Accel-Buffering: no; 20 sn'de bir nabız bağlantıyı açık tutar.
    if (url.pathname === '/oyun/liman/akis') {
      if (yontem !== 'GET') return gonder(res, 405, '')
      const hesap = hesapBul(url.searchParams.get('grup') ?? '')
      if (!hesap) return gonder(res, 403, '')
      const kim = limanKim(hesap)
      const anahtar = `${kim.chat}|${kim.user}`
      const akislar = limanAkislari.get(anahtar) ?? []
      while (akislar.length >= LIMAN_AKIS_AZAMI) akislar.shift()()
      res.writeHead(200, {
        ...GUVENLIK_BASLIKLARI, 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store',
        'X-Accel-Buffering': 'no', Connection: 'keep-alive',
      })
      res.write(`retry: 3000\ndata: ${liman.surum(kim)}\n\n`)
      let bekliyor = false
      const birak = liman.dinle(() => {
        // Aynı anda gelen değişiklikler tek bildirime iner.
        if (bekliyor) return
        bekliyor = true
        setImmediate(() => {
          bekliyor = false
          res.write(`data: ${liman.surum(kim)}\n\n`)
        })
      })
      const nabiz = setInterval(() => res.write(': nabiz\n\n'), 20_000)
      let kapandi = false
      const kapat = () => {
        if (kapandi) return
        kapandi = true
        clearInterval(nabiz)
        birak()
        const liste = limanAkislari.get(anahtar) ?? []
        const i = liste.indexOf(kapat)
        if (i >= 0) liste.splice(i, 1)
        if (!liste.length) limanAkislari.delete(anahtar)
        res.end()
      }
      akislar.push(kapat)
      limanAkislari.set(anahtar, akislar)
      req.on('close', kapat)
      return
    }

    // Sisli Liman (Faz 107): masa bellektedir; betik akıştan haber alınca ya da sorarak yeni HTML alır.
    if (url.pathname === '/oyun/liman' || url.pathname === '/oyun/liman/durum') {
      const json = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
      if (yontem === 'POST' && url.pathname === '/oyun/liman') {
        const form = await govdeOku(req, 4096)
        const hesap = form && hesapBul(form.get('grup') ?? '')
        const betikle = req.headers['x-liman'] === '1'
        if (!hesap) return betikle ? gonder(res, 403, JSON.stringify({ git: '/oyun' }), json) : yonlendir(res, '/oyun')
        const kim = limanKim(hesap)
        const sonuc = liman.islem(kim, { islem: form.get('islem') ?? '', hedef: form.get('hedef') ?? '', metin: form.get('metin') ?? '', kanal: form.get('kanal') ?? '' })
        if (betikle) {
          return gonder(res, 200, JSON.stringify({ surum: liman.surum(kim), html: limanIcerik(kim.chat, liman.gorunum(kim), sonuc.hata ?? '').metin }), json)
        }
        if (sonuc.hata) limanHata.set(`${kim.chat}|${kim.user}`, sonuc.hata)
        return yonlendir(res, `/oyun/liman?grup=${encodeURIComponent(kim.chat)}`)
      }
      if (yontem !== 'GET') return gonder(res, 405, '')
      const chat = url.searchParams.get('grup') ?? (hesaplar.length === 1 ? hesaplar[0].chat_jid : '')
      const hesap = hesapBul(chat)
      if (!hesap) return url.pathname === '/oyun/liman' ? yonlendir(res, '/oyun') : gonder(res, 403, '', json)
      const kim = limanKim(hesap)
      if (url.pathname === '/oyun/liman/durum') {
        const surum = liman.surum(kim)
        if (String(surum) === url.searchParams.get('v')) return gonder(res, 204, '', json)
        return gonder(res, 200, JSON.stringify({ surum, html: limanIcerik(chat, liman.gorunum(kim)).metin }), json)
      }
      const anahtar = `${chat}|${hesap.user_jid}`
      const hata = limanHata.get(anahtar) ?? ''
      limanHata.delete(anahtar)
      return gonder(res, 200, limanSayfasi({ chat, cokGrup: hesaplar.length > 1, gorunum: liman.gorunum(kim), hata }))
    }

    // Roket (Faz 138), Tombala ve Bom (Faz 139). Tur veritabanındadır ve WhatsApp'tan da değişir: akış çeyrek saniyede
    // bir bakar, kişinin paketi değiştiyse yollar. Gizli bilgi (patlama noktası, sıradaki numara, fitil) pakette yoktur.
    const [, , canliAd, canliYol = ''] = url.pathname.split('/')
    if (url.pathname.startsWith('/oyun/') && Object.hasOwn(CANLI_OYUNLAR, canliAd) && ['', 'durum', 'akis'].includes(canliYol)) {
      const canli = CANLI_OYUNLAR[canliAd]
      const sayfaYolu = `/oyun/${canliAd}`
      const json = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
      if (yol === `POST ${sayfaYolu}`) {
        const form = await govdeOku(req)
        const hesap = form && hesapBul(form.get('grup') ?? '')
        const betikle = req.headers['x-canli'] === '1'
        if (!hesap) return betikle ? gonder(res, 403, '{}', json) : yonlendir(res, '/oyun')
        const kim = { chat: hesap.chat_jid, user: hesap.user_jid }
        const alan = (ad) => form.get(ad) ?? ''
        const hata = canli.islem(kim, { islem: alan('islem'), miktar: alan('miktar'), hedef: alan('hedef'), adet: alan('adet') })
        if (betikle) return gonder(res, 200, JSON.stringify({ ...canli.paket(kim), hata }), json)
        if (hata) canliHata.set(`${canliAd}|${kim.chat}|${kim.user}`, hata)
        return yonlendir(res, `${sayfaYolu}?grup=${encodeURIComponent(kim.chat)}`)
      }
      if (yontem !== 'GET') return gonder(res, 405, '')
      const chat = url.searchParams.get('grup') ?? (hesaplar.length === 1 ? hesaplar[0].chat_jid : '')
      const hesap = hesapBul(chat)
      if (!hesap) return canliYol ? gonder(res, 403, '{}', json) : yonlendir(res, '/oyun')
      const kim = { chat, user: hesap.user_jid }
      const anahtar = `${canliAd}|${chat}|${hesap.user_jid}`
      if (canliYol === 'durum') return gonder(res, 200, JSON.stringify(canli.paket(kim)), json)
      if (!canliYol) {
        const hata = canliHata.get(anahtar) ?? ''
        canliHata.delete(anahtar)
        return gonder(res, 200, canli.sayfa({ kim, cokGrup: hesaplar.length > 1, hata }))
      }

      const akislar = canliAkislari.get(anahtar) ?? []
      while (akislar.length >= LIMAN_AKIS_AZAMI) akislar.shift()()
      res.writeHead(200, {
        ...GUVENLIK_BASLIKLARI, 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store',
        'X-Accel-Buffering': 'no', Connection: 'keep-alive',
      })
      let son = ''
      const bak = () => {
        const paket = canli.paket(kim)
        const iz = canli.iz(paket)
        if (iz === son) return
        son = iz
        res.write(`data: ${JSON.stringify(paket)}\n\n`)
      }
      res.write('retry: 2000\n\n')
      bak()
      const bakis = setInterval(() => {
        try {
          bak()
        } catch (err) {
          logger.error({ err, oyun: canliAd }, t('Oyun akışı yazılamadı', 'Could not write the game stream'))
        }
      }, 250)
      const nabiz = setInterval(() => res.write(': nabiz\n\n'), 20_000)
      let kapandi = false
      const kapat = () => {
        if (kapandi) return
        kapandi = true
        clearInterval(bakis)
        clearInterval(nabiz)
        const liste = canliAkislari.get(anahtar) ?? []
        const i = liste.indexOf(kapat)
        if (i >= 0) liste.splice(i, 1)
        if (!liste.length) canliAkislari.delete(anahtar)
        res.end()
      }
      akislar.push(kapat)
      canliAkislari.set(anahtar, akislar)
      req.on('close', kapat)
      return
    }

    // Şeker Zinciri hamlesi: sayfa yenilenmez, adımlar JSON gelir, tarayıcı oynatır (panel/zincir.js).
    if (yol === 'POST /oyun/zincir') {
      const form = await govdeOku(req)
      const hesap = form && hesapBul(form.get('grup') ?? '')
      const json = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
      if (!hesap) return gonder(res, 403, JSON.stringify({ hata: t('Giriş gerekiyor.', 'Login required.'), bitti: true }), json)
      const kim = { chat: hesap.chat_jid, user: hesap.user_jid, numara: hesap.numara, lid: hesap.lid }
      const yanit = kumar.hamle(kim, { hamle: form.get('hamle') ?? '', oyun: 'zincir' }) ?? {}
      return gonder(res, 200, JSON.stringify(yanit), json)
    }

    if (yol === 'POST /oyun/oyna' || yol === 'POST /oyun/hamle' || yol === 'POST /oyun/islem') {
      const form = await govdeOku(req)
      if (!form) return gonder(res, 413, hataSayfasi(t('İstek çok büyük.', 'Request too large.')))
      const chat = form.get('grup') ?? ''
      const hesap = hesapBul(chat)
      if (!hesap) return yonlendir(res, '/oyun')
      const kim = { chat, user: hesap.user_jid, numara: hesap.numara, lid: hesap.lid }

      if (yol === 'POST /oyun/islem') {
        const islem = form.get('islem') ?? ''
        const siber = islem.startsWith('siber-') || (islem==='market-al' && siberUrun(form.get('urun')))
        const usd = islem.startsWith('suly-') || (islem==='siber-kullan' && form.get('urun')==='kriptofidye') ? (await fiyat())?.usd : null
        const uygula = () => hesapIsleri.islem(kim, { islem, onay:form.get('onay') ?? '', miktar: form.get('tutar') ?? '', urun: form.get('urun') ?? '', vade: form.get('vade') ?? '', hedef: form.get('hedef') ?? '', vpn: form.get('vpn') === '1', rusvet: form.get('rusvet') === '1', usd })
        if (siber) {
          if (!siberFormIsle(chat,kim.user,form.get('token') ?? '',uygula)) return gonder(res,403,hataSayfasi(t('Formu yenile.', 'Refresh the form.')))
        } else uygula()
        const donus = HESAP_SAYFALARI.find((ad) => ad === form.get('sayfa')) ?? 'hesap'
        return yonlendir(res, hesapLink(chat, donus))
      }

      const alanlar = { oyun: form.get('oyun') ?? '', miktar: form.get('miktar') ?? '', secim: form.get('secim') ?? '', hamle: form.get('hamle') ?? '', para: form.get('para') ?? '' }
      if (yol === 'POST /oyun/hamle') kumar.hamle(kim, alanlar)
      else if (Object.hasOwn(TEK, alanlar.oyun)) kumar.tekOyna(kim, alanlar)
      else kumar.basla(kim, alanlar)
      // Yanıt oyunun kendi sayfasına döner; bilinmeyen oyun adı lobiye düşer.
      return yonlendir(res, oyunLink(chat, oyunVar(alanlar.oyun) ? alanlar.oyun : ''))
    }

    return yonlendir(res, '/s')
  }

  function yedekGonder(res) {
    const dosya = sonYedek(yedekKlasoru)
    if (!dosya) return gonder(res, 404, hataSayfasi(t('Henüz yedek yok.', 'No backup yet.')))

    res.writeHead(200, {
      ...GUVENLIK_BASLIKLARI,
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${path.basename(dosya)}"`,
      'Cache-Control': 'no-store',
    })
    createReadStream(dosya)
      .on('error', (err) => {
        logger.error({ err }, t('Yedek gönderilemedi', 'Could not send backup'))
        res.destroy()
      })
      .pipe(res)
  }

  function sayfa(res, url) {
    if (url.pathname === '/') {
      const gruplar = veri.gruplar()
      if (gruplar.length === 1) return yonlendir(res, `/grup?id=${encodeURIComponent(gruplar[0].chat_jid)}`)
      return gonder(res, 200, grupListesi(gruplar))
    }

    if (url.pathname === '/grup') {
      const chat = url.searchParams.get('id') ?? ''
      const g = veri.grup(chat, url.searchParams.get('sirala'))
      if (!g) return gonder(res, 404, hataSayfasi(t('Böyle bir grup yok.', 'No such group.')))
      return gonder(res, 200, grupSayfasi(chat, g, {
        tekGrup: veri.gruplar().length === 1,
        yedekVar: Boolean(sonYedek(yedekKlasoru)),
      }))
    }

    if (url.pathname === '/kisi') {
      const chat = url.searchParams.get('grup') ?? ''
      const k = veri.kisi(chat, url.searchParams.get('id') ?? '')
      if (!k) return gonder(res, 404, hataSayfasi(t('Böyle bir kişi yok.', 'No such person.')))
      return gonder(res, 200, kisiSayfasi(chat, k))
    }

    if (url.pathname === '/hisse') {
      const chat = url.searchParams.get('grup') ?? ''
      const v = veri.hisse(chat, url.searchParams.get('kod') ?? '', url.searchParams.get('aralik'))
      if (!v) return gonder(res, 404, hataSayfasi(t('Böyle bir hisse yok.', 'No such stock.')))
      return gonder(res, 200, hisseSayfasi(chat, v, url.searchParams.get('tur')))
    }

    if (url.pathname === '/yedek') return yedekGonder(res)

    return gonder(res, 404, hataSayfasi(t('Sayfa bulunamadı.', 'Page not found.')))
  }

  async function isle(req, res) {
    const url = new URL(req.url, 'http://panel')
    // HEAD, GET'in gövdesiz halidir; gövdeyi Node kendisi atar.
    const yontem = req.method === 'HEAD' ? 'GET' : req.method
    const yol = `${yontem} ${url.pathname}`

    if (yol === 'GET /stil.css') {
      return gonder(res, 200, STIL, { 'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': 'public, max-age=3600' })
    }
    if (yol === 'GET /kumarhane.css') {
      return gonder(res, 200, KUMARHANE_STIL, { 'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': 'public, max-age=3600' })
    }
    if (yol === 'GET /oyun.js') {
      return gonder(res, 200, OYUN_BETIGI, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=3600' })
    }
    if (yol === 'GET /seker.js') {
      return gonder(res, 200, SEKER_BETIGI, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=3600' })
    }
    if (yol === 'GET /yildirim.js') {
      return gonder(res, 200, YILDIRIM_BETIGI, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=3600' })
    }
    if (yol === 'GET /liman.js') {
      return gonder(res, 200, LIMAN_BETIGI, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=3600' })
    }
    if (yol === 'GET /roket.js') {
      return gonder(res, 200, ROKET_BETIGI, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=3600' })
    }
    if (yol === 'GET /ortak.js') {
      return gonder(res, 200, ORTAK_BETIGI, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=3600' })
    }
    if (yol === 'GET /kasa.js') {
      return gonder(res, 200, KASA_BETIGI, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=3600' })
    }
    if (yol === 'GET /emlak.js') {
      return gonder(res, 200, EMLAK_BETIGI, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=3600' })
    }
    if (yol === 'GET /kumar3d.js') {
      const sikistir = /\bgzip\b/.test(req.headers['accept-encoding'] ?? '')
      return gonder(res, 200, sikistir ? UC_BOYUT_GZIP : UC_BOYUT_BETIGI, {
        'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=604800', Vary: 'Accept-Encoding',
        ...(sikistir ? { 'Content-Encoding': 'gzip' } : {}),
      })
    }
    if (yol === 'GET /zincir.js') {
      return gonder(res, 200, ZINCIR_BETIGI, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=3600' })
    }
    if (yol === 'GET /sosyal.css') {
      return gonder(res, 200, SOSYAL_STIL, { 'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': 'public, max-age=3600' })
    }
    if (yol === 'GET /sosyal.js') {
      return gonder(res, 200, SOSYAL_BETIGI, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=3600' })
    }
    // Servis işçisi önbelleklenmez: yeni sürüm hemen kurulsun.
    if (yol === 'GET /sw.js') return gonder(res, 200, SERVIS_ISCISI, { 'Content-Type': 'text/javascript; charset=utf-8' })
    if (yol === 'GET /manifest.webmanifest') {
      return gonder(res, 200, MANIFEST, { 'Content-Type': 'application/manifest+json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' })
    }
    if (yol === 'GET /ikon-192.png' || yol === 'GET /ikon-512.png') {
      const ikon = (await ikonlar())[url.pathname]
      return gonder(res, 200, ikon, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' })
    }

    const nftYolu = yontem === 'GET' && /^\/nft\/(\d{1,3})\.png$/.exec(url.pathname)
    if (nftYolu) return nftGonder(res, nftYolu[1])

    // Yönetim paneli (Faz 90) kendi çerezi ve oturumuyla çalışır.
    if (await yonetimIsle({ req, res, url, yontem, motor: yonetimM, ortak: { gonder, yonlendir, govdeOku, sinir, istemciIp, bekleMetni, guvenlik: GUVENLIK_BASLIKLARI } })) return

    const jeton = cerezOku(req)
    // Yönetim oturumunun jetonu bu çereze yazılsa bile eski yönetici sayılmaz: yalnızca bilinen iki tür geçer.
    const okunan = oturum.veri(jeton)
    const kim = okunan?.tur === 'oyuncu' || okunan?.tur === 'yonetici' ? okunan : null
    const girisli = Boolean(kim)

    if (yol === 'POST /giris') return girisYap(req, res)
    if (yol === 'GET /giris') return girisli ? yonlendir(res, kim.tur === 'oyuncu' ? '/s' : '/') : gonder(res, 200, girisSayfasi())

    if (!girisli) return yonlendir(res, '/giris')

    if (yol === 'POST /cikis') {
      oturum.kapat(jeton)
      return yonlendir(res, '/giris', { 'Set-Cookie': cerez('', 0) })
    }

    // Oyuncu yalnızca kumarhaneyi görür; grup istatistikleri yöneticinindir.
    if (kim.tur === 'oyuncu') {
      const hesaplar = oyuncuHesaplari(kim)
      if (!hesaplar.length) {
        oturum.kapat(jeton)
        return yonlendir(res, '/giris', { 'Set-Cookie': cerez('', 0) })
      }
      return grupBaglaminda('', () => oyuncuIsle(req, res, url, yontem, hesaplar))
    }
    if (url.pathname.startsWith('/oyun') || url.pathname === '/s' || url.pathname.startsWith('/s/')) return yonlendir(res, '/')
    if (yontem !== 'GET') return gonder(res, 405, hataSayfasi(t('Bu işlem yapılamaz.', 'This action is not allowed.')))

    return sayfa(res, url)
  }

  const sunucu = http.createServer((req, res) => {
    isle(req, res).catch((err) => {
      logger.error({ err, url: req.url }, t('Panel isteği başarısız', 'Panel request failed'))
      if (!res.headersSent) gonder(res, 500, hataSayfasi(t('Bir şeyler ters gitti.', 'Something went wrong.')))
      else res.destroy()
    })
  })
  sunucu.requestTimeout = 10_000
  sunucu.headersTimeout = 5_000
  return sunucu
}
