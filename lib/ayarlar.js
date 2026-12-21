import { SIBER } from './siber.js'
// Yönetim panelinden değişen sayısal ayarlar (Faz 90). Değer `ayar` tablosunda `yonetim:<anahtar>` olarak durur,
// yoksa koddaki varsayılan geçerlidir. Bot ve panel ayrı süreç olduğu için okunan değer 10 sn bellekte kalır:
// panelde değişen ayar bota en geç 10 sn sonra geçer.
// Faz 115: ayar bir gruba özel de yazılabilir (`yonetim:<anahtar>@<chat_jid>`), varsa genel değerin önüne geçer.
// Okuyan yer grubu açıkça verebilir; vermezse o anki istek ya da mesajın grubu (`grupBaglaminda`) kullanılır.
import { AsyncLocalStorage } from 'node:async_hooks'
import { getDb } from './db.js'
import logger from './logger.js'
import { ANAHTAR_BIRIKME, coinBeklentisi, HAFTALIK_ALIM, HAFTALIK_KUMAR, HAFTALIK_SOYGUN, kasaBul, KASALAR, KUMAR_DUSME, SOYGUN_DUSME } from './sandik.js'
import { t } from './dil.js'
import { katliCoin } from './coin.js'
import { MULKLER, YUKSELTME_ADEDI } from './mulk.js'
import { BASKIN_ARALIGI_MS, HACK_GUNLUK, HACK_KORUNMA_MS } from './sulymarket.js'
import { GUNLUK_DENEME, KORUNMA_MS } from './soygun.js'
import { EKSTRA_GUNLUK, UCRETSIZ_HAK } from './cark.js'
import { BAKAN_GUNLUK, HAZINE_KISI } from './devlet.js'
import { VURGUN_ARALIGI_MS } from './yeralti.js'

const ONBELLEK_MS = 10_000

// Mesaj, panel isteği ya da yönetim işi hangi grup için çalışıyorsa o. 110 okuma yerine grup tek tek taşınmasın diye
// bağlamdır; para yazan lib/stats.js fonksiyonları grubu yine açıkça verir.
const baglam = new AsyncLocalStorage()
/** fn'yi chat grubunun ayarlarıyla çalıştırır. */
export const grupBaglaminda = (chat, fn) => baglam.run({ chat: chat ?? '' }, fn)
/** Özelden yazılan komut grubu sonradan bulunca (lib/ozel.js) bağlamın grubunu değiştirir; bağlam yoksa bir şey yapmaz. */
export function grupBaglaminiAyarla(chat) {
  const s = baglam.getStore()
  if (s) s.chat = chat ?? ''
}
export const aktifGrup = () => baglam.getStore()?.chat ?? ''

/** Gruba özel yazılamayanlar: uyarılar yönetimindir, bir grubun değildir. */
export const GRUBA_OZEL_DEGIL = new Set(['uyari'])

/** Yeni ayar bir satırdır; okuyan yer `ayarDeger(anahtar)` çağırır. */
export const AYARLAR = {
  kasaHaftalikKumar: { grup: 'kasa', ad: t('Kumardan haftalık bedava kasa', 'Free cases from gambling per week'), birim: 'kasa', varsayilan: HAFTALIK_KUMAR, en: 0, cok: 50 },
  kasaHaftalikSoygun: { grup: 'kasa', ad: t('Soygundan haftalık bedava kasa', 'Free cases from robbery per week'), birim: 'kasa', varsayilan: HAFTALIK_SOYGUN, en: 0, cok: 50 },
  kasaKumarDusme: { grup: 'kasa', ad: t('Kumar galibiyetinde düşme şansı', 'Drop chance on a gambling win'), birim: '%', varsayilan: KUMAR_DUSME, en: 0, cok: 100 },
  kasaSoygunDusme: { grup: 'kasa', ad: t('Başarılı soygunda düşme şansı', 'Drop chance on a successful robbery'), birim: '%', varsayilan: SOYGUN_DUSME, en: 0, cok: 100 },
  kasaHaftalikAlim: { grup: 'kasa', ad: t('Coinle haftalık kasa alım sınırı', 'Weekly limit on cases bought with coins'), birim: 'kasa', varsayilan: HAFTALIK_ALIM, en: 0, cok: 1000 },
  kasaGecelikAnahtar: { grup: 'kasa', ad: t('Gecelik bedava anahtar', 'Free nightly key'), birim: 'açık/kapalı', varsayilan: 1, en: 0, cok: 1 },
  kasaAnahtarBirikme: { grup: 'kasa', ad: t('Gecelik anahtarın biriktiği gün', 'Days the nightly key accumulates'), birim: 'gün', varsayilan: ANAHTAR_BIRIKME, en: 1, cok: 30 },
  kumarGunlukTavan: { grup: 'ekonomi', ad: t('Günlük kumar kazanç tavanı (piyasanın yüzdesi)', 'Daily gambling win cap (% of the market)'), birim: '%', varsayilan: 50, en: 1, cok: 1000 },
  // Faz 93: uyarılar. Enflasyon günün açılış kuruna göre anlık kurun artışıdır; 0 kapalı demektir.
  uyariEnflasyon: { grup: 'uyari', ad: t('Günlük kur artışı uyarısı', 'Daily rate rise alert'), birim: '%', varsayilan: 100, en: 0, cok: 100_000 },
  uyariBot: { grup: 'uyari', ad: t('Bot koptuğunda uyar', 'Alert when the bot disconnects'), birim: 'açık/kapalı', varsayilan: 1, en: 0, cok: 1 },
  // Faz 93: fiyatlar. Market çarpanı yalnızca ürünlere işler, random key'lere değil: key'in beklenen XP'si fiyatının
  // altında kalmalı (test/ekonomi.test.js), ucuzlarsa key XP basardı. Kredi eki yalnızca yeni çekilen kredilere işler.
  marketFiyatKati: { grup: 'fiyat', ad: t('Market ürün fiyatı (key hariç)', 'Shop item price (keys excluded)'), birim: '%', varsayilan: 100, en: 25, cok: 1000 },
  // Faz 97: içerik. Küfürlü .roastsert yeni kurulumda kapalı gelir (bot sahibinin kararı), Gruplar sayfasından açılır.
  roastsertAcik: { grup: 'icerik', ad: t('.roastsert (küfürlü roast)', '.roastsert (profane roast)'), birim: 'açık/kapalı', varsayilan: 0, en: 0, cok: 1 },
  // Faz 114: fiyat katları. Mülk alışı %100'ün altına inmez: satış tabandan ödendiği için ucuz mülk alıp satmak coin
  // basardı. SulyMarket %50'nin altına inmez: gizemli kutunun beklentisi fiyatının altında kalmalı (test/yeralti.test.js).
  sulymarketFiyatKati: { grup: 'fiyat', ad: t('SulyMarket ve NFT fiyatı', 'SulyMarket and NFT price'), birim: '%', varsayilan: 100, en: 50, cok: 1000 },
  coinMarketFiyatKati: { grup: 'fiyat', ad: t('Coin market ürün fiyatı (kasa hariç)', 'Coin market item price (cases excluded)'), birim: '%', varsayilan: 100, en: 25, cok: 1000 },
  mulkFiyatKati: { grup: 'fiyat', ad: t('Mülk alış fiyatı', 'Property purchase price'), birim: '%', varsayilan: 100, en: 100, cok: 1000 },
  // Faz 114: günlük haklar ve bekleme süreleri.
  hackGunluk: { grup: 'hak', ad: t('Günlük hack ve fidye hakkı', 'Daily hack and ransom attempts'), birim: 'hak', varsayilan: HACK_GUNLUK, en: 0, cok: 50 },
  soygunGunluk: { grup: 'hak', ad: t('Günlük soygun hakkı', 'Daily robbery attempts'), birim: 'hak', varsayilan: GUNLUK_DENEME, en: 0, cok: 50 },
  carkUcretsiz: { grup: 'hak', ad: t('24 saatte ücretsiz çark', 'Free wheel spins per 24 hours'), birim: 'hak', varsayilan: UCRETSIZ_HAK, en: 0, cok: 20 },
  carkEkstraGunluk: { grup: 'hak', ad: t('Günlük ekstra çark alımı', 'Extra wheel spins bought per day'), birim: 'hak', varsayilan: EKSTRA_GUNLUK, en: 0, cok: 50 },
  bakanGunluk: { grup: 'hak', ad: t('Bakan yetkisi (günde)', 'Minister powers per day'), birim: 'hak', varsayilan: BAKAN_GUNLUK, en: 0, cok: 50 },
  hazineKisi: { grup: 'hak', ad: t('.hazine ver günlük kişi', 'Treasury grants per day (people)'), birim: 'kişi', varsayilan: HAZINE_KISI, en: 0, cok: 100 },
  wordleHak: { grup: 'hak', ad: t('Günlük wordle tahmini (kişi başı)', 'Daily wordle guesses per person'), birim: 'hak', varsayilan: 3, en: 1, cok: 10 },
  siberBeklemeSaat: { grup: 'sure', ad: t('Aynı hedefe virüs beklemesi', 'Virus cooldown per target'), birim: 'saat', varsayilan: SIBER.bekleme / 3_600_000, en: 0, cok: 168 },
  hackKorunmaSaat: { grup: 'sure', ad: t('Hacklenen kişinin korunması', 'Protection after being hacked'), birim: 'saat', varsayilan: HACK_KORUNMA_MS / 3_600_000, en: 0, cok: 168 },
  soygunKorunmaSaat: { grup: 'sure', ad: t('Soyulan kişinin korunması', 'Protection after being robbed'), birim: 'saat', varsayilan: KORUNMA_MS / 3_600_000, en: 0, cok: 168 },
  vurgunAralikSaat: { grup: 'sure', ad: t('İki vurgun arası (grupta)', 'Time between heists (per group)'), birim: 'saat', varsayilan: VURGUN_ARALIGI_MS / 3_600_000, en: 0, cok: 168 },
  baskinAralikSaat: { grup: 'sure', ad: t('Çetenin iki baskını arası', 'Time between gang raids'), birim: 'saat', varsayilan: BASKIN_ARALIGI_MS / 3_600_000, en: 0, cok: 168 },
  krediFaizEk: { grup: 'fiyat', ad: t('Bütün kredilere ek faiz', 'Extra interest on all loans'), birim: 'puan', varsayilan: 0, en: 0, cok: 20 },
  // Kasa fiyatı kasanın coin beklentisinin altına inemez: inseydi coinle kasa alıp açmak coin basardı.
  ...Object.fromEntries(KASALAR.flatMap((k) => [
    [`kasaFiyat${k.tier}`, { grup: 'fiyat', ad: t(`T${k.tier} ${k.ad.replace(/^\S+\s/, '')} fiyatı`, `T${k.tier} ${k.ad.replace(/^\S+\s/, '')} price`), birim: 'coin', varsayilan: k.fiyat, en: Math.ceil(coinBeklentisi(k)), cok: Math.max(100_000, k.fiyat * 100) }],
    [`anahtarFiyat${k.tier}`, { grup: 'fiyat', ad: t(`T${k.tier} anahtar fiyatı`, `T${k.tier} key price`), birim: 'coin', varsayilan: k.anahtar, en: 1, cok: Math.max(100_000, k.anahtar * 100) }],
  ])),
}

/** Saat cinsinden ayarın milisaniyesi. */
export const ayarMs = (anahtar, simdi, chat) => ayarDeger(anahtar, simdi, chat) * 3_600_000
/** Yüzde katlı fiyat, yukarı yuvarlanır (Faz 114). */
export const yuzdeKatli = (tutar, anahtar, chat) => Math.ceil((tutar * ayarDeger(anahtar, undefined, chat)) / 100)
/** Coin market ürününün ve mülk alışının ayarlı taban fiyatı; üstüne coin fiyat katı biner. */
export const coinMarketTaban = (fiyat, chat) => yuzdeKatli(fiyat, 'coinMarketFiyatKati', chat)
export const mulkTaban = (fiyat, chat) => yuzdeKatli(fiyat, 'mulkFiyatKati', chat)
/**
 * Mülkün o anki coin değeri (Faz 123, bot sahibinin isteği): alış fiyatıyla aynıdır, efsanevide konan
 * YUKSELTME_ADEDI mülkün alış fiyatı. Kira, satış, servet, haciz ve mülkle kumar bunu kullanır.
 */
export function mulkAnlik(mulk, kat, chat) {
  const taban = mulk.efsane ? MULKLER.find((m) => m.kod === mulk.taban) : mulk
  return (mulk.efsane ? YUKSELTME_ADEDI : 1) * katliCoin(mulkTaban(taban.fiyat, chat), kat)
}

/** Kasanın ve anahtarının geçerli coin fiyatı (Faz 93). */
export const kasaFiyati = (tier, chat) => (kasaBul(tier) ? ayarDeger(`kasaFiyat${tier}`, undefined, chat) : 0)
export const anahtarFiyati = (tier, chat) => (kasaBul(tier) ? ayarDeger(`anahtarFiyat${tier}`, undefined, chat) : 0)

let onbellek = null
let okunma = 0

function hepsiniOku(simdi) {
  if (onbellek && simdi - okunma < ONBELLEK_MS) return onbellek
  const yeni = new Map()
  try {
    for (const r of getDb()?.prepare("SELECT anahtar, deger FROM ayar WHERE anahtar LIKE 'yonetim:%'").all() ?? []) {
      yeni.set(r.anahtar.slice('yonetim:'.length), Number(r.deger))
    }
  } catch (err) {
    logger.error({ err }, t('Ayarlar okunamadı, varsayılanlar kullanılıyor', 'Could not read settings, using defaults'))
  }
  onbellek = yeni
  okunma = simdi
  return yeni
}

const gecerli = (ay, d) => Number.isInteger(d) && d >= ay.en && d <= ay.cok
const ozelAnahtar = (anahtar, chat) => `${anahtar}@${chat}`

/** Ayarın geçerli değeri: önce grubun kendi değeri, sonra genel değer; bozuk ya da sınır dışıysa varsayılan. */
export function ayarDeger(anahtar, simdi = Date.now(), chat = aktifGrup()) {
  const ay = AYARLAR[anahtar]
  if (!ay) throw new Error(`Bilinmeyen ayar: ${anahtar}`)
  const hepsi = hepsiniOku(simdi)
  if (chat && !GRUBA_OZEL_DEGIL.has(ay.grup)) {
    const o = hepsi.get(ozelAnahtar(anahtar, chat))
    if (gecerli(ay, o)) return o
  }
  const d = hepsi.get(anahtar)
  return gecerli(ay, d) ? d : ay.varsayilan
}

/** Grubun kendi değeri; yoksa null (genel değer geçerlidir). */
export function grupAyari(anahtar, chat, simdi = Date.now()) {
  const ay = AYARLAR[anahtar]
  if (!ay || !chat) return null
  const o = hepsiniOku(simdi).get(ozelAnahtar(anahtar, chat))
  return gecerli(ay, o) ? o : null
}

/** Yönetim panelinin ayar listesi. chat verilirse o grubun geçerli değeri ve kendi değeri (`ozel`) de gelir. */
export const ayarListesi = (grup = null, chat = '') => Object.entries(AYARLAR)
  .filter(([, ay]) => !grup || ay.grup === grup)
  .map(([anahtar, ay]) => {
    const genel = ayarDeger(anahtar, undefined, '')
    if (!chat) return { anahtar, ...ay, deger: genel }
    const ozel = grupAyari(anahtar, chat)
    return { anahtar, ...ay, deger: ozel ?? genel, genel, ozel }
  })

/** Gruba özel ayarı olan grupların kimlikleri. */
export function ozelGruplar() {
  const gruplar = new Set()
  for (const k of hepsiniOku(Date.now()).keys()) {
    const i = k.indexOf('@')
    if (i > 0) gruplar.add(k.slice(i + 1))
  }
  return gruplar
}

/**
 * Ayarı yazar. chat verilirse yalnızca o grubun değeri yazılır; boş metin o grubun değerini siler (genel değere döner).
 * @returns {{ once: number, deger: number|null } | { hata: string }}
 */
export function ayarYaz(anahtar, metin, chat = '') {
  const ay = Object.hasOwn(AYARLAR, anahtar) ? AYARLAR[anahtar] : null
  if (!ay) return { hata: t('Böyle bir ayar yok.', 'No such setting.') }
  if (chat && (GRUBA_OZEL_DEGIL.has(ay.grup) || !/^[\w.-]+@[\w.-]+$/.test(chat))) return { hata: t('Bu ayar gruba özel yazılamaz.', 'This setting cannot be set per group.') }
  const ham = String(metin ?? '').trim()
  const sil = Boolean(chat) && ham === ''
  const deger = ham === '' ? NaN : Number(ham)
  if (!sil && (!Number.isInteger(deger) || deger < ay.en || deger > ay.cok)) return { hata: t(`${ay.ad}: ${ay.en} ile ${ay.cok} arasında tam sayı olmalı.`, `${ay.ad}: must be a whole number between ${ay.en} and ${ay.cok}.`) }
  const once = ayarDeger(anahtar, undefined, chat)
  try {
    const db = getDb()
    if (!db) return { hata: t('Veritabanı kapalı.', 'The database is closed.') }
    if (chat) {
      if (sil) db.prepare('DELETE FROM ayar WHERE anahtar = ?').run(`yonetim:${ozelAnahtar(anahtar, chat)}`)
      else db.prepare('INSERT OR REPLACE INTO ayar (anahtar, deger) VALUES (?, ?)').run(`yonetim:${ozelAnahtar(anahtar, chat)}`, String(deger))
    } else if (deger === ay.varsayilan) db.prepare('DELETE FROM ayar WHERE anahtar = ?').run(`yonetim:${anahtar}`)
    else db.prepare('INSERT OR REPLACE INTO ayar (anahtar, deger) VALUES (?, ?)').run(`yonetim:${anahtar}`, String(deger))
  } catch (err) {
    logger.error({ err, anahtar }, t('Ayar yazılamadı', 'Could not save setting'))
    return { hata: t('Ayar yazılamadı.', 'The setting could not be saved.') }
  }
  onbellek = null
  return { once, deger: sil ? null : deger }
}

/** Testler için: önbelleği boşaltır. */
export const ayarOnbellekSil = () => { onbellek = null }
