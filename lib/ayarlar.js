// Yönetim panelinden değişen sayısal ayarlar (Faz 90). Değer `ayar` tablosunda `yonetim:<anahtar>` olarak durur,
// yoksa koddaki varsayılan geçerlidir. Bot ve panel ayrı süreç olduğu için okunan değer 10 sn bellekte kalır:
// panelde değişen ayar bota en geç 10 sn sonra geçer.
import { getDb } from './db.js'
import logger from './logger.js'
import { ANAHTAR_BIRIKME, coinBeklentisi, HAFTALIK_ALIM, HAFTALIK_KUMAR, HAFTALIK_SOYGUN, kasaBul, KASALAR, KUMAR_DUSME, SOYGUN_DUSME } from './sandik.js'
import { t } from './dil.js'
import { BASKIN_ARALIGI_MS, HACK_GUNLUK, HACK_KORUNMA_MS } from './sulymarket.js'
import { GUNLUK_DENEME, KORUNMA_MS } from './soygun.js'
import { EKSTRA_GUNLUK, UCRETSIZ_HAK } from './cark.js'
import { BAKAN_GUNLUK, HAZINE_KISI } from './devlet.js'
import { VURGUN_ARALIGI_MS } from './yeralti.js'

const ONBELLEK_MS = 10_000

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
  hackKorunmaSaat: { grup: 'sure', ad: t('Hacklenen kişinin korunması', 'Protection after being hacked'), birim: 'saat', varsayilan: HACK_KORUNMA_MS / 3_600_000, en: 0, cok: 168 },
  soygunKorunmaSaat: { grup: 'sure', ad: t('Soyulan kişinin korunması', 'Protection after being robbed'), birim: 'saat', varsayilan: KORUNMA_MS / 3_600_000, en: 0, cok: 168 },
  vurgunAralikSaat: { grup: 'sure', ad: t('İki vurgun arası (grupta)', 'Time between heists (per group)'), birim: 'saat', varsayilan: VURGUN_ARALIGI_MS / 3_600_000, en: 0, cok: 168 },
  baskinAralikSaat: { grup: 'sure', ad: t('Çetenin iki baskını arası', 'Time between gang raids'), birim: 'saat', varsayilan: BASKIN_ARALIGI_MS / 3_600_000, en: 0, cok: 168 },
  krediFaizEk: { grup: 'fiyat', ad: t('Bütün kredilere ek faiz', 'Extra interest on all loans'), birim: 'puan', varsayilan: 0, en: 0, cok: 20 },
  // Kasa fiyatı kasanın coin beklentisinin altına inemez: inseydi coinle kasa alıp açmak coin basardı.
  ...Object.fromEntries(KASALAR.flatMap((k) => [
    [`kasaFiyat${k.tier}`, { grup: 'fiyat', ad: t(`T${k.tier} ${k.ad.replace(/^\S+\s/, '')} fiyatı`, `T${k.tier} ${k.ad.replace(/^\S+\s/, '')} price`), birim: 'coin', varsayilan: k.fiyat, en: Math.ceil(coinBeklentisi(k)), cok: 100_000 }],
    [`anahtarFiyat${k.tier}`, { grup: 'fiyat', ad: t(`T${k.tier} anahtar fiyatı`, `T${k.tier} key price`), birim: 'coin', varsayilan: k.anahtar, en: 1, cok: 100_000 }],
  ])),
}

/** Saat cinsinden ayarın milisaniyesi. */
export const ayarMs = (anahtar, simdi) => ayarDeger(anahtar, simdi) * 3_600_000
/** Yüzde katlı fiyat, yukarı yuvarlanır (Faz 114). */
export const yuzdeKatli = (tutar, anahtar) => Math.ceil((tutar * ayarDeger(anahtar)) / 100)
/** Coin market ürününün ve mülk alışının ayarlı taban fiyatı; üstüne coin fiyat katı biner. */
export const coinMarketTaban = (fiyat) => yuzdeKatli(fiyat, 'coinMarketFiyatKati')
export const mulkTaban = (fiyat) => yuzdeKatli(fiyat, 'mulkFiyatKati')

/** Kasanın ve anahtarının geçerli coin fiyatı (Faz 93). */
export const kasaFiyati = (tier) => (kasaBul(tier) ? ayarDeger(`kasaFiyat${tier}`) : 0)
export const anahtarFiyati = (tier) => (kasaBul(tier) ? ayarDeger(`anahtarFiyat${tier}`) : 0)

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

/** Ayarın geçerli değeri; kayıtlı değer bozuk ya da sınır dışıysa varsayılan. */
export function ayarDeger(anahtar, simdi = Date.now()) {
  const ay = AYARLAR[anahtar]
  if (!ay) throw new Error(`Bilinmeyen ayar: ${anahtar}`)
  const d = hepsiniOku(simdi).get(anahtar)
  return Number.isInteger(d) && d >= ay.en && d <= ay.cok ? d : ay.varsayilan
}

/** Yönetim panelinin ayar listesi. */
export const ayarListesi = (grup = null) => Object.entries(AYARLAR)
  .filter(([, ay]) => !grup || ay.grup === grup)
  .map(([anahtar, ay]) => ({ anahtar, ...ay, deger: ayarDeger(anahtar) }))

/** @returns {{ once: number, deger: number } | { hata: string }} */
export function ayarYaz(anahtar, metin) {
  const ay = Object.hasOwn(AYARLAR, anahtar) ? AYARLAR[anahtar] : null
  if (!ay) return { hata: t('Böyle bir ayar yok.', 'No such setting.') }
  const deger = Number(String(metin ?? '').trim())
  if (!Number.isInteger(deger) || deger < ay.en || deger > ay.cok) return { hata: t(`${ay.ad}: ${ay.en} ile ${ay.cok} arasında tam sayı olmalı.`, `${ay.ad}: must be a whole number between ${ay.en} and ${ay.cok}.`) }
  const once = ayarDeger(anahtar)
  try {
    const db = getDb()
    if (!db) return { hata: t('Veritabanı kapalı.', 'The database is closed.') }
    if (deger === ay.varsayilan) db.prepare('DELETE FROM ayar WHERE anahtar = ?').run(`yonetim:${anahtar}`)
    else db.prepare('INSERT OR REPLACE INTO ayar (anahtar, deger) VALUES (?, ?)').run(`yonetim:${anahtar}`, String(deger))
  } catch (err) {
    logger.error({ err, anahtar }, t('Ayar yazılamadı', 'Could not save setting'))
    return { hata: t('Ayar yazılamadı.', 'The setting could not be saved.') }
  }
  onbellek = null
  return { once, deger }
}

/** Testler için: önbelleği boşaltır. */
export const ayarOnbellekSil = () => { onbellek = null }
