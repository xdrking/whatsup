import { randomUUID, randomInt, createHash } from 'node:crypto'
import { SIBER, siberUrun, uyumsuz, bankaVirusu } from './siber.js'
import { donmaAni } from './paraTavani.js'

import { jidNormalizedUser } from '@whiskeysockets/baileys'
import logger from './logger.js'
import { getDb } from './db.js'
import { istanbulDay } from './dataset.js'
import { binlik } from './sayi.js'
import { botGonderisi } from './sosyal.js'
import { gununGorevleri } from './gorev.js'
import { HACIZ_BEKLEME_MS, bozdurmaDegeri, COIN_TABAN, coinKati, coinKuru, hacizPayi, katliCoin, kurOlcegi, kurTabani, odulOlcegi, oyunOlcegi, SON_SEVIYE } from './coin.js'
import { BIRIM, SULY, sulyDegeri, sulyFiyati, sulySatisDegeri, sulyYaz } from './kripto.js'
import { gununMallari, KAMYON_AZAMI, RUSVET_IADE, seferMs, seferOrani, sehirKoduyla } from './kacak.js'
import { efsaneviMulk, kiraHesapla, MULKLER, YUKSELTME_ADEDI, yukseltmeSansi } from './mulk.js'
import { odulOlcekle } from './kasa.js'
import { KALKAN_SURESI_MS } from './market.js'
import {
  MIN_HIRSIZ_XP, MIN_KURBAN_XP, ODUL_KESINTI_YUZDESI, soygunPayi,
} from './soygun.js'
import { cekimKesintisi, FAIZ_YUZDESI, faizIslet, servetVergisi, TESVIK_AKTIF_GUN, kacisSonucu } from './banka.js'
import { borcIslet, krediFaizi, krediLimiti, krediUrunu, IFLAS_KREDI_YASAK_SAATI, IFLAS_YASAK_SAATI, KREDI_FAIZ_FARKI, KREDI_URUNLERI, tahsisUcreti, urunLimiti } from './kredi.js'
import {
  ADIM_MS, AZAMI_ADIM, BASLANGIC_FIYATI, fiyatAdimi, GECMIS_SAATI, HABER_OMRU, HISSELER, IFLAS_FIYATI,
  komisyon, piyasaAdimi, piyasaHavasi, SAAT_MS, SAATTEKI_ADIM,
} from './borsa.js'
import { haftaAnahtari, haftaBitisi, SEZON_ODULLERI } from './sezon.js'
import { esKefaleti, HAPIS_SAATI, kefaletTutari } from './hapis.js'
import { adaylikUcreti, OY_UCRETI, SECIM_SURE_MS } from './secim.js'
import { AMBARGO_MS, DARBE_BORSA_DUSUS, darbeCezasi, spamCezasi, darbeOdulu, hazineLimiti, KALKAN_MS, MAKAMLAR, makamKoduyla, TUTUKLAMA_SAATI } from './devlet.js'
import { nafakaTutari } from './evlilik.js'
import { CALISMA_DAKIKASI, EVLI_MAAS_YUZDESI, ISSIZ, maasHesapla, MESLEK_DEGISIM_SAATI, meslekKoduyla } from './meslek.js'
import { AZAMI_UYE, CETE_SEZON_ODULU, KASA_KESINTI_YUZDESI, kurulusUcreti } from './cete.js'
import { azamiDava, davaHarci } from './dava.js'
import {
  BASKIN_AZAMI_BOMBA, BASKIN_KORUNMA_MS, baskinSansi, ceteGucu, DUVAR_MS, GANIMET_YUZDESI, HACK_GUNLUK,
  HACKERLAR, hackPayi, katliFiyat, KAYBEDEN_KAYIP_YUZDESI, KAZANAN_KAYIP_YUZDESI, marketKati, silahGucu, silahKaybi, soygunBonusu, urunKoduyla,
  IHBAR_CEZA_SAATI, IHBAR_SAATI, IHBAR_YAKALANMA, KORSAN_MS, MAKINE_SANSI, MANTIK_MS, MANTIK_YUZDE,
  ZAR_MS, ZAR_SANSI, zarliCevir, ZENGIN_SAYISI,
} from './sulymarket.js'
import { nftBul, nftGeriAlim, nftKomisyonu, NFTLER } from './nft.js'
import { BEDAVA_AZAMI_TIER, DAGITIM_AZAMI_TIER, KASALAR as SANDIKLAR, kasaBul, odulCek, rastgeleTier } from './sandik.js'
import { anahtarFiyati, ayarDeger, ayarMs, coinMarketTaban, kasaFiyati, mulkAnlik, mulkTaban } from './ayarlar.js'
import { kartCek, SETLER as KART_SETLERI } from './kart.js'
import {
  FIDYE_MS, FIDYE_SANSI, fidyeTutari, IZ_SANSI, IZ_SURESI_MS, KUTU_HAPIS_SAATI, kutuCek, MASKE_MS, MUHBIR_DOSYA, MUHBIR_KIM, MUHBIR_SURE_MS,
  OFFSHORE_BASKIN_YUZDESI, OFFSHORE_RISK, offshoreBitis, offshoreKomisyonu, vurgunGanimeti, vurgunSansi,
} from './yeralti.js'
import { olayUygula, piyasaOlayi } from './olay.js'
import { RISKLER, YATIRIM_SAATI, yatirimSonucu } from './yatirim.js'
import { geriOdeme, TEKLIF_SURESI_MS } from './tefeci.js'
import { REBORN_SANS_MS, SILINEN_TABLOLAR, YILDIZ_ADEDI } from './reborn.js'
import {
  asgariTeklif, BAKIM_AZAMI_GUN, BAKIM_GUN_MS, BAKIM_ILK_MS, bakimli, ganimetYuzdesi, gunlukBakim, haftaninLotu,
  lotBul, rozetEmojisi, susBul, usBilgisi, usGucu,
} from './prestij.js'
import { aktifBonus, bonusluXp, BONUS_SURESI_MS, carkEtiketi, carkXp, EKSTRA_FIYATI, hakDurumu, HAK_PENCERESI_MS, ODULLER as CARK_ODULLERI } from './cark.js'
import {
  BESLE_PET_XP, durum as petDurumu, HEDIYE_BEKLEME_MS, HEDIYE_ESIGI, hediyeTabani, kactiMi, MAMA_FIYATI, MAMA_TOKLUK,
  OYNA_PET_XP, OYUN_BEKLEME_MS, OYUN_MUTLULUK, TURLER as PET_TURLERI,
} from './pet.js'
import { t } from './dil.js'
import { paraCoz, paraDonukMu } from './paraTavani.js'

const XP_KAZANC = { mesaj: 1, sticker: 2, ses: 2 }

// Aynı kişi arka arkaya mesaj yağdırarak XP kasmasın. Sayaçlar yine artar,
// yalnızca XP verilmez. Bellekte tutulur; bot yeniden başlarsa sıfırlanır.
const XP_BEKLEME_MS = 30_000
const sonXp = new Map()

// Servet vergisi her mesajda veritabanına sorulmasın diye kişinin o gün
// denetlendiği bellekte tutulur. Yeniden başlatmada banka.vergi_day korur.
const vergiDenetimi = new Map()
const ekonomiDenetimi = new Map()

// Seviye eğrisi tek yerde: 2. seviye 50 XP, 3. seviye 200 XP, 4. seviye 450 XP…
const XP_KATSAYI = 50

// Sayılmayan mesaj tipleri: tepki, protokol mesajı, anket güncellemesi.
// Bunlar sohbette "mesaj" olarak görünmez, istatistikte de görünmemeli.
const SAYILMAZ = new Set([
  'reactionMessage',
  'protocolMessage',
  'senderKeyDistributionMessage',
  'pollUpdateMessage',
])

// Saat sayısı hesaplanır, gösterilmez: dile bağlanmaz (en-US gece yarısını "24" yazabiliyor).
const saatBicimi = new Intl.DateTimeFormat('tr-TR', {
  timeZone: 'Europe/Istanbul',
  hour: '2-digit',
  hour12: false,
})

function istanbulSaati(at) {
  return Number.parseInt(saatBicimi.format(new Date(at)), 10)
}

/** Mesaj tipi → sayaç adı. */
export function tipiCozumle(type) {
  if (type === 'stickerMessage') return 'sticker'
  if (type === 'audioMessage') return 'ses'
  return 'mesaj'
}

export function seviye(xp) {
  return Math.floor(Math.sqrt(Math.max(0, xp) / XP_KATSAYI)) + 1
}

export function seviyeIcinXp(level) {
  return XP_KATSAYI * (level - 1) ** 2
}

/** Seviye çubuğu için: mevcut seviyede kazanılan XP ve seviyeyi bitirmeye gereken. */
export function seviyeIlerlemesi(xp) {
  const level = seviye(xp)
  const taban = seviyeIcinXp(level)
  const tavan = seviyeIcinXp(level + 1)

  return { level, kazanilan: xp - taban, gereken: tavan - taban, sonraki: tavan }
}

// Hazırlanmış sorgular bir kez derlenir; her mesajda yeniden derlenmez.
let sorgular = null

function hazirla() {
  if (sorgular) return sorgular

  const db = getDb()
  if (!db) return null

  const stats = db.prepare(`
    INSERT INTO stats (chat_jid, user_jid, messages, stickers, voices, xp, last_seen)
    VALUES (@chat, @user, @mesaj, @sticker, @ses, @xp, @at)
    ON CONFLICT (chat_jid, user_jid) DO UPDATE SET
      messages  = messages + excluded.messages,
      stickers  = stickers + excluded.stickers,
      voices    = voices + excluded.voices,
      xp        = xp + excluded.xp,
      last_seen = excluded.last_seen
  `)

  const hours = db.prepare(`
    INSERT INTO hours (chat_jid, user_jid, hour, count)
    VALUES (@chat, @user, @saat, 1)
    ON CONFLICT (chat_jid, user_jid, hour) DO UPDATE SET count = count + 1
  `)

  // Oyun ödülleri: yalnızca XP artar. Sayaçlara ve saat dağılımına dokunulmaz,
  // çünkü oyun cevabı zaten normal mesaj olarak recordMessage'a da düşmüştür.
  const xpEkle = db.prepare(`
    INSERT INTO stats (chat_jid, user_jid, messages, stickers, voices, xp, last_seen)
    VALUES (@chat, @user, 0, 0, 0, @xp, @at)
    ON CONFLICT (chat_jid, user_jid) DO UPDATE SET
      xp        = xp + excluded.xp,
      last_seen = excluded.last_seen
  `)

  // Devirde kişi mesaj yazmış sayılmaz: last_seen (.stats "Son mesaj") değişmez.
  const xpAktar = db.prepare(`
    INSERT INTO stats (chat_jid, user_jid, xp) VALUES (@chat, @user, @xp)
    ON CONFLICT (chat_jid, user_jid) DO UPDATE SET xp = xp + excluded.xp
  `)

  sorgular = {
    siberVade: db.prepare("SELECT 1 FROM siber_etki WHERE chat_jid=? AND son='' AND sonraki<=?"),
    siberAktif: db.prepare("SELECT * FROM siber_etki WHERE chat_jid=? AND hedef=? AND son='' AND bitis>?"),
    // İki tablo tek işlemde yazılır: sayaç artıp saat dağılımı yazılmadan
    // süreç ölürse veriler birbirini tutmaz.
    kaydet: db.transaction((params) => {
      stats.run(params)
      hours.run(params)
    }),
    xpEkle,
    xpAktar,
    gunlukOku: db.prepare('SELECT last_day, streak FROM daily WHERE chat_jid = ? AND user_jid = ?'),
    gunlukYaz: db.prepare(`
      INSERT INTO daily (chat_jid, user_jid, last_day, streak)
      VALUES (@chat, @user, @gun, @seri)
      ON CONFLICT (chat_jid, user_jid) DO UPDATE SET
        last_day = excluded.last_day,
        streak   = excluded.streak
    `),
    kumarYaz: db.prepare(`
      INSERT INTO kumar (chat_jid, user_jid, won, lost, games)
      VALUES (@chat, @user, @kazanc, @kayip, 1)
      ON CONFLICT (chat_jid, user_jid) DO UPDATE SET
        won   = won + excluded.won,
        lost  = lost + excluded.lost,
        games = games + 1
    `),
    kumarOyunYaz: db.prepare(`
      INSERT INTO kumar_oyun (chat_jid, user_jid, oyun, won, lost, games, en_buyuk, en_kotu)
      VALUES (@chat, @user, @oyun, @kazanc, @kayip, 1, @kazanc, @kayip)
      ON CONFLICT (chat_jid, user_jid, oyun) DO UPDATE SET
        won      = won + excluded.won,
        lost     = lost + excluded.lost,
        games    = games + 1,
        en_buyuk = MAX(en_buyuk, excluded.en_buyuk),
        en_kotu  = MAX(en_kotu, excluded.en_kotu)
    `),
    kumarGunOku: db.prepare('SELECT day, net, tavan FROM kumar_gun WHERE chat_jid = ? AND user_jid = ?'),
    kumarGunYaz: db.prepare(`
      INSERT INTO kumar_gun (chat_jid, user_jid, day, net, tavan) VALUES (@chat, @user, @gun, @net, @tavan)
      ON CONFLICT (chat_jid, user_jid) DO UPDATE SET day = excluded.day, net = excluded.net, tavan = excluded.tavan
    `),
    kumarKarneOku: db.prepare('SELECT won, lost, games FROM kumar WHERE chat_jid = ? AND user_jid = ?'),
    kumarOyunlariOku: db.prepare('SELECT * FROM kumar_oyun WHERE chat_jid = ? AND user_jid = ? ORDER BY won - lost DESC'),
    kumarOyunSayisiOku: db.prepare('SELECT games FROM kumar_oyun WHERE chat_jid = ? AND user_jid = ? AND oyun = ?'),
    portfoyDegerleri: db.prepare(`
      SELECT p.hisse, p.adet, b.fiyat FROM portfoy p
      JOIN borsa b ON b.chat_jid = p.chat_jid AND b.hisse = p.hisse
      WHERE p.chat_jid = ? AND p.user_jid = ?
    `),
    servetUyeleri: db.prepare('SELECT user_jid FROM stats WHERE chat_jid = ?'),
    kriptoGrup: db.prepare('SELECT user_jid, birim FROM kripto WHERE chat_jid = ?'),
    coinGrup: db.prepare('SELECT user_jid, bakiye FROM coin WHERE chat_jid = ?'),
    mulkGrup: db.prepare('SELECT user_jid, kod, adet FROM mulk WHERE chat_jid = ?'),
    kumarKazananlar: db.prepare(`
      SELECT user_jid, won - lost AS net, games FROM kumar
      WHERE chat_jid = ? AND won > lost ORDER BY net DESC LIMIT ?
    `),
    kumarKaybedenler: db.prepare(`
      SELECT user_jid, won - lost AS net, games FROM kumar
      WHERE chat_jid = ? AND won < lost ORDER BY net ASC LIMIT ?
    `),
    piyangoEkle: db.prepare(`
      INSERT INTO piyango (chat_jid, user_jid, xp) VALUES (@chat, @user, @xp)
      ON CONFLICT (chat_jid, user_jid) DO UPDATE SET xp = xp + excluded.xp
    `),
    piyangoOku: db.prepare('SELECT user_jid, xp FROM piyango WHERE chat_jid = ? ORDER BY xp DESC'),
    piyangoSil: db.prepare('DELETE FROM piyango WHERE chat_jid = ?'),
    gorevYaz: db.prepare(`
      INSERT INTO gorev (chat_jid, user_jid, anahtar, day, sayac) VALUES (@chat, @user, @anahtar, @gun, 1)
      ON CONFLICT (chat_jid, user_jid, anahtar) DO UPDATE SET
        sayac  = CASE WHEN day = excluded.day THEN sayac + 1 ELSE 1 END,
        alindi = CASE WHEN day = excluded.day THEN alindi ELSE 0 END,
        day    = excluded.day
    `),
    gorevOku: db.prepare('SELECT * FROM gorev WHERE chat_jid = ? AND user_jid = ? AND anahtar = ?'),
    gorevAl: db.prepare('UPDATE gorev SET alindi = 1 WHERE chat_jid = ? AND user_jid = ? AND anahtar = ?'),
    marketOku: db.prepare('SELECT * FROM market WHERE chat_jid = ? AND user_jid = ?'),
    marketYaz: db.prepare(`
      INSERT INTO market (chat_jid, user_jid, unvan, kalkan_until) VALUES (@chat, @user, @unvan, @kalkan)
      ON CONFLICT (chat_jid, user_jid) DO UPDATE SET
        unvan        = excluded.unvan,
        kalkan_until = excluded.kalkan_until
    `),
    arzCuzdan: db.prepare('SELECT TOTAL(xp) AS t FROM stats WHERE chat_jid = ? AND user_jid != ? AND xp > 0'),
    arzBanka: db.prepare('SELECT * FROM banka WHERE chat_jid = ? AND user_jid != ? AND bakiye > 0'),
    ekonomiOku: db.prepare('SELECT * FROM ekonomi WHERE chat_jid = ? AND day = ?'),
    ekonomiYaz: db.prepare('INSERT OR IGNORE INTO ekonomi (chat_jid, day, arz, kur, kasa) VALUES (?, ?, ?, ?, ?)'),
    ekonomiGecmis: db.prepare('SELECT * FROM ekonomi WHERE chat_jid = ? AND day < ? ORDER BY day DESC LIMIT 7'),
    zenginler: db.prepare(`
      SELECT s.user_jid, s.xp + CASE WHEN EXISTS (SELECT 1 FROM siber_etki WHERE chat_jid=s.chat_jid AND hedef=s.user_jid AND son='' AND bitis>? AND kod IN ('hayalet','kriptofidye')) THEN 0 ELSE COALESCE(b.bakiye,0) END AS servet
      FROM stats s LEFT JOIN banka b ON b.chat_jid = s.chat_jid AND b.user_jid = s.user_jid
      WHERE s.chat_jid = ? AND s.user_jid != ? ORDER BY servet DESC LIMIT 5
    `),
    sigortaOku: db.prepare('SELECT bitis FROM sigorta WHERE chat_jid = ? AND user_jid = ?'),
    hacizHakOku: db.prepare("SELECT bitis FROM sureli WHERE chat_jid = ? AND user_jid = ? AND kod = 'hacizall'"),
    hacizHakYaz: db.prepare("INSERT OR REPLACE INTO sureli (chat_jid, user_jid, kod, bitis, sahip) VALUES (?, ?, 'hacizall', ?, '')"),
    sigortaYaz: db.prepare(`
      INSERT INTO sigorta (chat_jid, user_jid, bitis) VALUES (?, ?, ?)
      ON CONFLICT(chat_jid, user_jid) DO UPDATE SET bitis = excluded.bitis
    `),
    mulkleriOku: db.prepare('SELECT * FROM mulk WHERE chat_jid = ? AND user_jid = ?'),
    mulkOku: db.prepare('SELECT * FROM mulk WHERE chat_jid = ? AND user_jid = ? AND kod = ?'),
    mulkYaz: db.prepare(`
      INSERT INTO mulk (chat_jid, user_jid, kod, adet, kira_saat, bekleyen) VALUES (@chat, @user, @kod, @adet, @saat, @bekleyen)
      ON CONFLICT(chat_jid, user_jid, kod) DO UPDATE SET adet = excluded.adet, kira_saat = excluded.kira_saat, bekleyen = excluded.bekleyen
    `),
    mulkSil: db.prepare('DELETE FROM mulk WHERE chat_jid = ? AND user_jid = ? AND kod = ?'),
    faizOku: db.prepare('SELECT oran FROM faiz WHERE chat_jid = ?'),
    faizYaz: db.prepare(`
      INSERT INTO faiz (chat_jid, oran) VALUES (?, ?)
      ON CONFLICT(chat_jid) DO UPDATE SET oran = excluded.oran
    `),
    grupBankalari: db.prepare('SELECT user_jid FROM banka WHERE chat_jid = ?'),
    grupKredileri: db.prepare('SELECT user_jid FROM kredi WHERE chat_jid = ?'),
    kullaniciSatirlari: db.prepare('SELECT chat_jid, xp FROM stats WHERE user_jid = ?'),
    kullaniciBankalari: db.prepare('SELECT chat_jid, bakiye FROM banka WHERE user_jid = ?'),
    kullaniciSil: db.prepare('DELETE FROM stats WHERE user_jid = ?'),
    kullaniciBankaSil: db.prepare('DELETE FROM banka WHERE user_jid = ?'),
    coinOku: db.prepare('SELECT * FROM coin WHERE chat_jid = ? AND user_jid = ?'),
    coinYaz: db.prepare(`
      INSERT INTO coin (chat_jid, user_jid, bakiye, toplu_hak) VALUES (@chat, @user, @bakiye, @toplu)
      ON CONFLICT(chat_jid, user_jid) DO UPDATE SET bakiye = excluded.bakiye, toplu_hak = excluded.toplu_hak
    `),
    soygunOku: db.prepare('SELECT * FROM soygun WHERE chat_jid = ? AND user_jid = ?'),
    soygunYaz: db.prepare(`
      INSERT INTO soygun (chat_jid, user_jid, day, deneme, korunma_until) VALUES (@chat, @user, @gun, @deneme, @korunma)
      ON CONFLICT (chat_jid, user_jid) DO UPDATE SET
        day           = excluded.day,
        deneme        = excluded.deneme,
        korunma_until = excluded.korunma_until
    `),
    odulOku: db.prepare('SELECT xp FROM odul WHERE chat_jid = ? AND user_jid = ?'),
    odulEkle: db.prepare(`
      INSERT INTO odul (chat_jid, user_jid, xp) VALUES (@chat, @user, @xp)
      ON CONFLICT (chat_jid, user_jid) DO UPDATE SET xp = xp + excluded.xp
    `),
    odulSil: db.prepare('DELETE FROM odul WHERE chat_jid = ? AND user_jid = ?'),
    odulListe: db.prepare('SELECT user_jid, xp FROM odul WHERE chat_jid = ? ORDER BY xp DESC LIMIT 10'),
    iflasOku: db.prepare('SELECT yasak_bitis FROM iflas WHERE chat_jid = ? AND user_jid = ?'),
    iflasYaz: db.prepare(`
      INSERT INTO iflas (chat_jid, user_jid, yasak_bitis) VALUES (@chat, @user, @bitis)
      ON CONFLICT (chat_jid, user_jid) DO UPDATE SET yasak_bitis = excluded.yasak_bitis
    `),
    portfoyVar: db.prepare('SELECT 1 FROM portfoy WHERE chat_jid = ? AND user_jid = ? LIMIT 1'),
    krediOku: db.prepare('SELECT * FROM kredi WHERE chat_jid = ? AND user_jid = ?'),
    krediYaz: db.prepare(`
      INSERT INTO kredi (chat_jid, user_jid, borc, faiz_saat, vade)
      VALUES (@chat, @user, @borc, @faizSaat, @vade)
      ON CONFLICT (chat_jid, user_jid) DO UPDATE SET
        borc = excluded.borc, faiz_saat = excluded.faiz_saat, vade = excluded.vade
    `),
    krediAc: db.prepare(`
      INSERT INTO kredi (chat_jid, user_jid, borc, faiz_saat, vade, urun, fark, anapara, baslangic)
      VALUES (@chat, @user, @borc, @faizSaat, @vade, @urun, @fark, @borc, @baslangic)
    `),
    krediSil: db.prepare('DELETE FROM kredi WHERE chat_jid = ? AND user_jid = ?'),
    bankaOku: db.prepare('SELECT * FROM banka WHERE chat_jid = ? AND user_jid = ?'),
    bankaYaz: db.prepare(`
      INSERT INTO banka (chat_jid, user_jid, bakiye, faiz_saat, faiz_artik, bekleyen, vergi_day, son_vergi)
      VALUES (@chat, @user, @bakiye, @faizSaat, @faizArtik, @bekleyen, @vergiGun, @sonVergi)
      ON CONFLICT (chat_jid, user_jid) DO UPDATE SET
        bakiye    = excluded.bakiye,
        faiz_saat  = excluded.faiz_saat,
        faiz_artik = excluded.faiz_artik,
        bekleyen   = excluded.bekleyen,
        vergi_day = excluded.vergi_day,
        son_vergi = excluded.son_vergi
    `),
    sezonYaz: db.prepare(`
      INSERT INTO sezon (chat_jid, user_jid, hafta, puan) VALUES (@chat, @user, @hafta, @puan)
      ON CONFLICT (chat_jid, user_jid, hafta) DO UPDATE SET puan = puan + excluded.puan
    `),
    sezonSira: db.prepare(`
      SELECT user_jid, puan FROM sezon WHERE chat_jid = ? AND hafta = ?
      ORDER BY puan DESC, user_jid LIMIT ?
    `),
    sezonEskiler: db.prepare('SELECT DISTINCT hafta FROM sezon WHERE chat_jid = ? AND hafta < ? ORDER BY hafta'),
    sezonSil: db.prepare('DELETE FROM sezon WHERE chat_jid = ? AND hafta = ?'),
    sampiyonYaz: db.prepare(`
      INSERT INTO sampiyon (chat_jid, user_jid, kez, son_hafta) VALUES (@chat, @user, 1, @hafta)
      ON CONFLICT (chat_jid, user_jid) DO UPDATE SET kez = kez + 1, son_hafta = excluded.son_hafta
    `),
    sampiyonOku: db.prepare('SELECT kez FROM sampiyon WHERE chat_jid = ? AND user_jid = ?'),
    sonSampiyon: db.prepare('SELECT user_jid, kez FROM sampiyon WHERE chat_jid = ? ORDER BY son_hafta DESC LIMIT 1'),
    gecmisYaz: db.prepare(`
      INSERT INTO gecmis (chat_jid, user_jid, gun, xp, mesaj)
      VALUES (@chat, @user, @gun, (SELECT xp FROM stats WHERE chat_jid = @chat AND user_jid = @user), 1)
      ON CONFLICT (chat_jid, user_jid, gun) DO UPDATE SET xp = excluded.xp, mesaj = mesaj + 1
    `),
    borsaGecmisYaz: db.prepare(`
      INSERT OR REPLACE INTO borsa_gecmis (chat_jid, hisse, saat, fiyat) VALUES (@chat, @hisse, @saat, @fiyat)
    `),
    borsaGecmisSil: db.prepare('DELETE FROM borsa_gecmis WHERE chat_jid = ? AND saat < ?'),
    borsaOku: db.prepare('SELECT * FROM borsa WHERE chat_jid = ? AND hisse = ?'),
    borsaYaz: db.prepare(`
      INSERT INTO borsa (chat_jid, hisse, fiyat, onceki, adim, haber, haber_adim)
      VALUES (@chat, @hisse, @fiyat, @onceki, @adim, @haber, @haberAdim)
      ON CONFLICT (chat_jid, hisse) DO UPDATE SET
        fiyat      = excluded.fiyat,
        onceki     = excluded.onceki,
        adim       = excluded.adim,
        haber      = excluded.haber,
        haber_adim = excluded.haber_adim
    `),
    portfoyOku: db.prepare('SELECT * FROM portfoy WHERE chat_jid = ? AND user_jid = ? AND hisse = ?'),
    portfoyYaz: db.prepare(`
      INSERT INTO portfoy (chat_jid, user_jid, hisse, adet, maliyet) VALUES (@chat, @user, @hisse, @adet, @maliyet)
      ON CONFLICT (chat_jid, user_jid, hisse) DO UPDATE SET
        adet    = excluded.adet,
        maliyet = excluded.maliyet
    `),
    portfoySil: db.prepare('DELETE FROM portfoy WHERE chat_jid = ? AND user_jid = ? AND hisse = ?'),
    portfoyBatir: db.prepare('DELETE FROM portfoy WHERE chat_jid = ? AND hisse = ?'),
    kartOku: db.prepare('SELECT no, adet FROM kart WHERE chat_jid = ? AND user_jid = ? AND adet > 0 ORDER BY no'),
    kartEkle: db.prepare(`
      INSERT INTO kart (chat_jid, user_jid, no, adet) VALUES (@chat, @user, @no, 1)
      ON CONFLICT (chat_jid, user_jid, no) DO UPDATE SET adet = adet + 1
    `),
    kartAzalt: db.prepare('UPDATE kart SET adet = adet - 1 WHERE chat_jid = ? AND user_jid = ? AND no = ? AND adet > 0'),
    vitrinTemizle: db.prepare('DELETE FROM vitrin WHERE chat_jid = ? AND hafta <> ?'),
    vitrinSayi: db.prepare('SELECT COUNT(*) AS n FROM vitrin WHERE chat_jid = ? AND hafta = ?'),
    vitrinKisi: db.prepare('SELECT 1 FROM vitrin WHERE chat_jid = ? AND hafta = ? AND user_jid = ?'),
    vitrinYaz: db.prepare('INSERT INTO vitrin (chat_jid, hafta, user_jid) VALUES (?, ?, ?)'),
    hapisOku: db.prepare('SELECT * FROM hapis WHERE chat_jid = ? AND user_jid = ?'),
    hapisYaz: db.prepare(`
      INSERT INTO hapis (chat_jid, user_jid, bitis, kefalet) VALUES (@chat, @user, @bitis, @kefalet)
      ON CONFLICT (chat_jid, user_jid) DO UPDATE SET bitis = excluded.bitis, kefalet = excluded.kefalet
    `),
    hapisSil: db.prepare('DELETE FROM hapis WHERE chat_jid = ? AND user_jid = ?'),
    hapisListe: db.prepare('SELECT * FROM hapis WHERE chat_jid = ? AND bitis > ? ORDER BY bitis'),
    makamSecimOku: db.prepare('SELECT * FROM makam_secim WHERE chat_jid = ? AND makam = ?'),
    makamSecimler: db.prepare('SELECT * FROM makam_secim WHERE chat_jid = ? ORDER BY baslangic'),
    makamSecimYaz: db.prepare('INSERT INTO makam_secim (chat_jid, makam, baslangic) VALUES (?, ?, ?)'),
    makamSecimSil: db.prepare('DELETE FROM makam_secim WHERE chat_jid = ? AND makam = ?'),
    makamAdaylar: db.prepare('SELECT user_jid, oy FROM makam_aday WHERE chat_jid = ? AND secim = ? AND makam = ? ORDER BY oy DESC, sira'),
    makamAday: db.prepare('SELECT 1 FROM makam_aday WHERE chat_jid = ? AND secim = ? AND makam = ? AND user_jid = ?'),
    makamAdayYaz: db.prepare('INSERT INTO makam_aday (chat_jid, secim, makam, user_jid, sira) VALUES (?, ?, ?, ?, ?)'),
    makamOyEkle: db.prepare('UPDATE makam_aday SET oy = oy + 1 WHERE chat_jid = ? AND secim = ? AND makam = ? AND user_jid = ?'),
    makamAdaySil: db.prepare('DELETE FROM makam_aday WHERE chat_jid = ? AND secim = ? AND makam = ?'),
    makamOyVar: db.prepare('SELECT 1 FROM makam_oy WHERE chat_jid = ? AND secim = ? AND makam = ? AND user_jid = ?'),
    makamOyYaz: db.prepare('INSERT INTO makam_oy (chat_jid, secim, makam, user_jid) VALUES (?, ?, ?, ?)'),
    makamOySil: db.prepare('DELETE FROM makam_oy WHERE chat_jid = ? AND secim = ? AND makam = ?'),
    makamOku: db.prepare('SELECT * FROM makam WHERE chat_jid = ? AND makam = ?'),
    makamYaz: db.prepare(`
      INSERT INTO makam (chat_jid, makam, user_jid, kalici) VALUES (@chat, @makam, @user, @kalici)
      ON CONFLICT (chat_jid, makam) DO UPDATE SET user_jid = excluded.user_jid, kalici = excluded.kalici, karar_gun = ''
    `),
    makamKarar: db.prepare('UPDATE makam SET karar_gun = ? WHERE chat_jid = ? AND makam = ?'),
    makamKalici: db.prepare('UPDATE makam SET kalici = ? WHERE chat_jid = ? AND makam = ?'),
    makamKaliciHepsi: db.prepare('UPDATE makam SET kalici = 0 WHERE chat_jid = ?'),
    bakanHakOku: db.prepare('SELECT * FROM bakan_hak WHERE chat_jid = ? AND makam = ?'),
    bakanHakYaz: db.prepare('INSERT OR REPLACE INTO bakan_hak (chat_jid, makam, user_jid, day, adet) VALUES (?, ?, ?, ?, ?)'),
    ambargoOku: db.prepare('SELECT bitis FROM ambargo WHERE chat_jid = ? AND user_jid = ?'),
    ambargoYaz: db.prepare('INSERT OR REPLACE INTO ambargo (chat_jid, user_jid, bitis) VALUES (?, ?, ?)'),
    hazineBugun: db.prepare('SELECT user_jid, miktar FROM hazine_aktarim WHERE chat_jid = ? AND day = ?'),
    hazineYaz: db.prepare(`
      INSERT INTO hazine_aktarim (chat_jid, day, user_jid, miktar) VALUES (?, ?, ?, ?)
      ON CONFLICT (chat_jid, day, user_jid) DO UPDATE SET miktar = miktar + excluded.miktar
    `),
    hazineEskiSil: db.prepare('DELETE FROM hazine_aktarim WHERE chat_jid = ? AND day <> ?'),
    esOku: db.prepare('SELECT * FROM evlilik WHERE chat_jid = ? AND user_jid = ?'),
    esYaz: db.prepare('INSERT INTO evlilik (chat_jid, user_jid, es_jid, tarih) VALUES (?, ?, ?, ?)'),
    esSil: db.prepare('DELETE FROM evlilik WHERE chat_jid = ? AND user_jid = ?'),
    meslekOku: db.prepare('SELECT * FROM meslek WHERE chat_jid = ? AND user_jid = ?'),
    meslekYaz: db.prepare(`
      INSERT INTO meslek (chat_jid, user_jid, kod, secim, son_calisma) VALUES (@chat, @user, @kod, @secim, @son)
      ON CONFLICT (chat_jid, user_jid) DO UPDATE SET
        kod = excluded.kod, secim = excluded.secim, son_calisma = excluded.son_calisma
    `),
    kacakOku: db.prepare('SELECT * FROM vergi_kacak WHERE chat_jid = ? AND user_jid = ?'),
    kacakYaz: db.prepare(`
      INSERT INTO vergi_kacak (chat_jid, user_jid, aktif, sonuc, tutar) VALUES (@chat, @user, @aktif, @sonuc, @tutar)
      ON CONFLICT (chat_jid, user_jid) DO UPDATE SET
        aktif = excluded.aktif, sonuc = excluded.sonuc, tutar = excluded.tutar
    `),
    maasEkle: db.prepare(`
      INSERT INTO maas_gun (chat_jid, day, toplam) VALUES (?, ?, ?)
      ON CONFLICT (chat_jid, day) DO UPDATE SET toplam = toplam + excluded.toplam
    `),
    maasOku: db.prepare('SELECT toplam FROM maas_gun WHERE chat_jid = ? AND day = ?'),
    krediOzeti: db.prepare('SELECT COUNT(*) AS adet, TOTAL(borc) AS toplam FROM kredi WHERE chat_jid = ?'),
    vergiEkle: db.prepare(`
      INSERT INTO vergi (chat_jid, user_jid, toplam) VALUES (?, ?, ?)
      ON CONFLICT (chat_jid, user_jid) DO UPDATE SET toplam = toplam + excluded.toplam
    `),
    vergiSiralama: db.prepare('SELECT user_jid, toplam FROM vergi WHERE chat_jid = ? AND toplam > 0 ORDER BY toplam DESC LIMIT ?'),
    meslekSil: db.prepare('DELETE FROM meslek WHERE chat_jid = ? AND user_jid = ?'),
    meslekBitenOku: db.prepare('SELECT 1 FROM meslek_biten WHERE chat_jid = ? AND user_jid = ? AND kod = ?'),
    meslekBitenYaz: db.prepare('INSERT OR IGNORE INTO meslek_biten (chat_jid, user_jid, kod) VALUES (?, ?, ?)'),
    ceteOku: db.prepare('SELECT * FROM cete WHERE chat_jid = ? AND anahtar = ?'),
    ceteYaz: db.prepare('INSERT INTO cete (chat_jid, anahtar, ad, lider) VALUES (?, ?, ?, ?)'),
    ceteSil: db.prepare('DELETE FROM cete WHERE chat_jid = ? AND anahtar = ?'),
    ceteKasa: db.prepare('UPDATE cete SET kasa = kasa + ? WHERE chat_jid = ? AND anahtar = ?'),
    ceteLiderYaz: db.prepare('UPDATE cete SET lider = ? WHERE chat_jid = ? AND anahtar = ?'),
    ceteLiderKasasi: db.prepare('SELECT 1 FROM cete WHERE chat_jid = ? AND lider = ? AND kasa > 0'),
    ceteUyeOku: db.prepare('SELECT * FROM cete_uye WHERE chat_jid = ? AND user_jid = ?'),
    ceteUyeYaz: db.prepare('INSERT INTO cete_uye (chat_jid, user_jid, anahtar, katilma) VALUES (?, ?, ?, ?)'),
    ceteUyeSil: db.prepare('DELETE FROM cete_uye WHERE chat_jid = ? AND user_jid = ?'),
    ceteUyeleri: db.prepare('SELECT user_jid FROM cete_uye WHERE chat_jid = ? AND anahtar = ? ORDER BY katilma, user_jid'),
    ceteSira: db.prepare(`
      SELECT c.anahtar, c.ad, c.kasa, COUNT(u.user_jid) AS uye, COALESCE(SUM(s.puan), 0) AS puan
      FROM cete c
      LEFT JOIN cete_uye u ON u.chat_jid = c.chat_jid AND u.anahtar = c.anahtar
      LEFT JOIN sezon s ON s.chat_jid = u.chat_jid AND s.user_jid = u.user_jid AND s.hafta = ?
      WHERE c.chat_jid = ? GROUP BY c.anahtar ORDER BY puan DESC, c.kasa DESC, c.anahtar LIMIT 10
    `),
    arzCete: db.prepare('SELECT TOTAL(kasa) AS t FROM cete WHERE chat_jid = ?'),
    arzOffshore: db.prepare('SELECT TOTAL(miktar) AS t FROM offshore WHERE chat_jid = ?'),
    arzYatirim: db.prepare('SELECT TOTAL(miktar) AS t FROM yatirim WHERE chat_jid = ?'),
    kurGecmisi: db.prepare('SELECT day, kur FROM ekonomi WHERE chat_jid = ? AND day >= ? ORDER BY day'),
    arzKripto: db.prepare('SELECT TOTAL(birim) AS t FROM kripto WHERE chat_jid = ? AND user_jid != ?'),
    arzCoin: db.prepare('SELECT TOTAL(bakiye) AS t FROM coin WHERE chat_jid = ? AND user_jid != ?'),
    ekonomiSerisi: db.prepare('SELECT day, arz, kur FROM ekonomi WHERE chat_jid = ? AND day >= ? ORDER BY day'),
    kriptoOku: db.prepare('SELECT * FROM kripto WHERE chat_jid = ? AND user_jid = ?'),
    kriptoYaz: db.prepare(`
      INSERT INTO kripto (chat_jid, user_jid, birim) VALUES (?, ?, ?)
      ON CONFLICT(chat_jid, user_jid) DO UPDATE SET birim = excluded.birim
    `),
    kriptoSil: db.prepare('DELETE FROM kripto WHERE chat_jid = ? AND user_jid = ?'),
    kriptoFiyatOku: db.prepare('SELECT * FROM kripto_fiyat WHERE sembol = ?'),
    kriptoFiyatYaz: db.prepare(`
      INSERT INTO kripto_fiyat (sembol, usd, zaman) VALUES (?, ?, ?)
      ON CONFLICT(sembol) DO UPDATE SET usd = excluded.usd, zaman = excluded.zaman
    `),
    yatirimOku: db.prepare('SELECT * FROM yatirim WHERE chat_jid = ? AND user_jid = ?'),
    yatirimYaz: db.prepare(`
      INSERT INTO yatirim (chat_jid, user_jid, miktar, risk, carpan, bitis)
      VALUES (@chat, @user, @miktar, @risk, @carpan, @bitis)
    `),
    yatirimSil: db.prepare('DELETE FROM yatirim WHERE chat_jid = ? AND user_jid = ?'),
    tefeciOku: db.prepare('SELECT * FROM tefeci WHERE chat_jid = ? AND borclu = ?'),
    tefeciAlacaklar: db.prepare(`SELECT * FROM tefeci WHERE chat_jid = ? AND alacakli = ? AND durum = 'acik' ORDER BY vade`),
    tefeciYaz: db.prepare(`
      INSERT INTO tefeci (chat_jid, borclu, alacakli, anapara, borc, saat, vade, durum, teklif_bitis)
      VALUES (@chat, @borclu, @alacakli, @anapara, @borc, @saat, @vade, @durum, @teklifBitis)
      ON CONFLICT (chat_jid, borclu) DO UPDATE SET
        alacakli = excluded.alacakli, anapara = excluded.anapara, borc = excluded.borc, saat = excluded.saat,
        vade = excluded.vade, durum = excluded.durum, teklif_bitis = excluded.teklif_bitis
    `),
    tefeciBorc: db.prepare('UPDATE tefeci SET borc = ? WHERE chat_jid = ? AND borclu = ?'),
    tefeciSil: db.prepare('DELETE FROM tefeci WHERE chat_jid = ? AND borclu = ?'),
    wordleOku: db.prepare('SELECT deneme, cozuldu FROM wordle WHERE chat_jid = ? AND user_jid = ? AND day = ?'),
    wordleYaz: db.prepare(`
      INSERT INTO wordle (chat_jid, user_jid, day, deneme, cozuldu) VALUES (@chat, @user, @gun, @deneme, @cozuldu)
      ON CONFLICT (chat_jid, user_jid) DO UPDATE SET
        day = excluded.day, deneme = excluded.deneme, cozuldu = excluded.cozuldu
    `),
    wordleGrupOku: db.prepare('SELECT toplam, cozen FROM wordle_grup WHERE chat_jid = ? AND day = ?'),
    wordleGrupYaz: db.prepare(`
      INSERT INTO wordle_grup (chat_jid, day, toplam, cozen) VALUES (@chat, @gun, @toplam, @cozen)
      ON CONFLICT (chat_jid) DO UPDATE SET day = excluded.day, toplam = excluded.toplam, cozen = excluded.cozen
    `),
    ozetYazanlar: db.prepare(`
      SELECT user_jid, SUM(mesaj) AS mesaj FROM gecmis
      WHERE chat_jid = ? AND gun >= ? AND user_jid != ? GROUP BY user_jid ORDER BY mesaj DESC, user_jid
    `),
    ozetGeceKusu: db.prepare(`
      SELECT user_jid, SUM(count) AS mesaj FROM hours
      WHERE chat_jid = ? AND hour < 6 AND user_jid != ? GROUP BY user_jid ORDER BY mesaj DESC, user_jid LIMIT 1
    `),
    carkOku: db.prepare('SELECT * FROM cark WHERE chat_jid = ? AND user_jid = ?'),
    ekstraOku: db.prepare('SELECT adet FROM cark_ekstra WHERE chat_jid = ? AND user_jid = ? AND day = ?'),
    ekstraYaz: db.prepare(`
      INSERT INTO cark_ekstra (chat_jid, user_jid, day, adet) VALUES (@chat, @user, @gun, 1)
      ON CONFLICT (chat_jid, user_jid) DO UPDATE SET
        adet = CASE WHEN day = excluded.day THEN adet + 1 ELSE 1 END,
        day  = excluded.day
    `),
    carkYaz: db.prepare(`
      INSERT INTO cark (chat_jid, user_jid, window_start, spins, bonus_percent, bonus_until)
      VALUES (@chat, @user, @pencere, @cevirme, @yuzde, @bitis)
      ON CONFLICT (chat_jid, user_jid) DO UPDATE SET
        window_start  = excluded.window_start,
        spins         = excluded.spins,
        bonus_percent = excluded.bonus_percent,
        bonus_until   = excluded.bonus_until
    `),
    oku: db.prepare('SELECT * FROM stats WHERE chat_jid = ? AND user_jid = ?'),
    enAktifSaat: db.prepare(`
      SELECT hour, count FROM hours
      WHERE chat_jid = ? AND user_jid = ?
      ORDER BY count DESC, hour ASC
      LIMIT 1
    `),
    siralama: db.prepare(`
      SELECT user_jid, xp, messages FROM stats
      WHERE chat_jid = ? AND xp > 0
      ORDER BY xp DESC, messages DESC
      LIMIT ?
    `),
  }

  return sorgular
}

/**
 * Gelen mesajı istatistiklere işler. İstatistik yan iştir: buradaki bir hata
 * mesaj işlemeyi durdurmaz, yalnızca loglanır.
 */
export function recordMessage({ chatJid, userJid, type, at = Date.now(), rnd = randomInt }) {
  if (!chatJid || !userJid || SAYILMAZ.has(type)) return

  try {
    const q = hazirla()
    if (!q) return

    siberZaman(chatJid,at)
    const tip = tipiCozumle(type)
    const anahtar = `${chatJid}|${userJid}`

    const sonuncu = sonXp.get(anahtar) || 0
    const xpVer = at - sonuncu >= XP_BEKLEME_MS
    if (xpVer) sonXp.set(anahtar, at)

    q.kaydet({
      chat: chatJid,
      user: userJid,
      mesaj: tip === 'mesaj' ? 1 : 0,
      sticker: tip === 'sticker' ? 1 : 0,
      ses: tip === 'ses' ? 1 : 0,
      xp: xpVer ? XP_KAZANC[tip] : 0,
      at,
      saat: istanbulSaati(at),
    })
    gorevIlerlet(q, chatJid, userJid, 'mesaj', at)
    if (xpVer) sezonPuani(q, chatJid, userJid, XP_KAZANC[tip], at)

    // Bot kendiliğinden yazmadığı için vade, kişinin ilk mesajında tahsil edilir.
    getDb().transaction(() => {
      krediGuncelle(q, chatJid, userJid, at)
      tefeciTahsil(q, chatJid, userJid, at)
    })()

    const gun = istanbulDay(new Date(at))
    q.gecmisYaz.run({ chat: chatJid, user: userJid, gun })
    if (ekonomiDenetimi.get(chatJid) !== gun) {
      ekonomiDenetimi.set(chatJid, gun)
      gununEkonomisi(q, chatJid, at)
    }
    if (vergiDenetimi.get(anahtar) !== gun) {
      vergiDenetimi.set(anahtar, gun)
      vergiAl(q, chatJid, userJid, gun, at, rnd)
    }
  } catch (err) {
    logger.error({ err, chatJid }, t('İstatistik yazılamadı', 'Could not write stats'))
  }
}

/** Kumar ve soygun buradan geçmez: sezon emekle kazanılan XP'nin yarışıdır. */
function sezonPuani(q, chatJid, userJid, puan, at) {
  q.sezonYaz.run({ chat: chatJid, user: userJid, hafta: haftaAnahtari(new Date(at)), puan })
}

/**
 * Bitmiş haftaları kapatır (ödüller yazılır), bu haftanın sıralamasını döner.
 *
 * @returns {{ hafta: string, siralama: object[], sonSampiyon: object | undefined,
 *   kapanan: { hafta: string, kazananlar: { user_jid: string, puan: number, odul: number }[] }[] } | null}
 */
export function sezonDurumu({ chatJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    const hafta = haftaAnahtari(new Date(now))

    return getDb().transaction(() => {
      const kapanan = q.sezonEskiler.all(chatJid, hafta).map((eski) => {
        const kur = anlikKur(q, chatJid, now)
        const kazananlar = q.sezonSira.all(chatJid, eski.hafta, SEZON_ODULLERI.length)
          .map((k, i) => ({ ...k, odul: oyunOlcegi(SEZON_ODULLERI[i], kur, seviyeOku(chatJid)) }))

        for (const k of kazananlar) q.xpAktar.run({ chat: chatJid, user: k.user_jid, xp: k.odul })
        q.sampiyonYaz.run({ chat: chatJid, user: kazananlar[0].user_jid, hafta: eski.hafta })

        // Puanlar silinmeden okunmalı: çete sıralaması aynı satırlardan çıkar.
        const birinci = q.ceteSira.get(eski.hafta, chatJid)
        const cete = birinci?.puan ? { ad: birinci.ad, odul: oyunOlcegi(CETE_SEZON_ODULU, kur, seviyeOku(chatJid)) } : null
        if (cete) q.ceteKasa.run(cete.odul, chatJid, birinci.anahtar)

        q.sezonSil.run(chatJid, eski.hafta)

        return { hafta: eski.hafta, kazananlar, cete }
      })

      return {
        hafta,
        kapanan,
        siralama: q.sezonSira.all(chatJid, hafta, 10),
        sonSampiyon: q.sonSampiyon.get(chatJid),
      }
    })()
  } catch (err) {
    logger.error({ err, chatJid }, t('Sezon okunamadı', 'Could not read season'))
    return null
  }
}

/** Kişinin sezon birinciliği sayısı (.profil). */
export function sampiyonlukSayisi(chatJid, userJid) {
  try {
    return hazirla()?.sampiyonOku.get(chatJid, userJid)?.kez ?? 0
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Şampiyonluk okunamadı', 'Could not read championships'))
    return 0
  }
}

/**
 * Günün ilk mesajında servet vergisini keser. Komut yazınca kesilseydi zengin
 * olan o komutu yazmayarak kaçardı. Vergi bot hesabına gider.
 * `.vergikaçır` planı varsa zar burada atılır: kaçan ödemez, yakalanan ceza öder ve hapse girer.
 */
function vergiAl(q, chatJid, userJid, gun, now, rnd) {
  if (botKimlikleri.has(userJid)) return

  getDb().transaction(() => {
    if (q.bankaOku.get(chatJid, userJid)?.vergi_day === gun) return

    const { hesap } = faizIsle(q, chatJid, userJid, now)
    const cuzdan = Math.max(0, q.oku.get(chatJid, userJid)?.xp ?? 0)
    const servet = cuzdan + hesap.bakiye
    const vergi = servetVergisi(servet, gununEkonomisi(q, chatJid, now).kur)
    if (!vergi) return

    const plan = q.kacakOku.get(chatJid, userJid)?.aktif ? kacisSonucu(vergi, servet, rnd(0, 100)) : null
    if (plan) {
      q.kacakYaz.run({ chat: chatJid, user: userJid, aktif: 0, sonuc: plan.kacti ? 'kacti' : 'yakalandi', tutar: plan.tutar })
    }
    if (plan?.kacti) {
      bankaKaydet(q, chatJid, userJid, { ...hesap, vergi_day: gun, son_vergi: 0 })
      return
    }

    const odenecek = plan?.tutar ?? vergi
    const cuzdandan = Math.min(cuzdan, odenecek)
    const bankadan = odenecek - cuzdandan
    if (cuzdandan) q.xpAktar.run({ chat: chatJid, user: userJid, xp: -cuzdandan })
    botaYaz(q, chatJid, userJid, -odenecek)
    q.vergiEkle.run(chatJid, userJid, odenecek)
    if (plan) {
      q.hapisYaz.run({
        chat: chatJid, user: userJid, bitis: now + HAPIS_SAATI * SAAT_MS, kefalet: kefaletTutari(servet - odenecek),
      })
    }
    bankaKaydet(q, chatJid, userJid, {
      ...hesap,
      bakiye: hesap.bakiye - bankadan,
      bekleyen: Math.max(0, hesap.bekleyen - bankadan),
      vergi_day: gun,
      son_vergi: odenecek,
    })
  })()
}

/**
 * Bugünkü vergi ilk mesajda kesildiği için plan bir sonraki kesime işler.
 * @returns {{ zatenVar: boolean, sonuc: string, tutar: number } | null}
 */
export function vergiKacirPlani({ chatJid, userJid }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const kayit = q.kacakOku.get(chatJid, userJid)
      const sonuc = kayit?.sonuc ?? ''
      const tutar = kayit?.tutar ?? 0
      if (kayit?.aktif) return { zatenVar: true, sonuc, tutar }

      q.kacakYaz.run({ chat: chatJid, user: userJid, aktif: 1, sonuc, tutar })
      return { zatenVar: false, sonuc, tutar }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Vergi kaçırma planı yazılamadı', 'Could not save tax evasion plan'))
    return null
  }
}

/** @returns {{ user_jid: string, toplam: number }[]} */
export function vergiSiralama(chatJid, limit = 10) {
  try {
    return hazirla()?.vergiSiralama.all(chatJid, limit) ?? []
  } catch (err) {
    logger.error({ err, chatJid }, t('Vergi sıralaması okunamadı', 'Could not read tax ranking'))
    return []
  }
}

/** Çağıran `hazirla()`'dan aldığı `q`'yu verir. */
function bankaFaizi(q, chatJid) {
  return q.faizOku.get(chatJid)?.oran ?? FAIZ_YUZDESI
}

/** @returns {{ banka: number, kredi: number }} grubun saatlik faizleri */
export function faizDurumu(chatJid) {
  try {
    const q = hazirla()
    const banka = q ? bankaFaizi(q, chatJid) : FAIZ_YUZDESI
    return { banka, kredi: krediFaizi(banka) }
  } catch (err) {
    logger.error({ err, chatJid }, t('Faiz okunamadı', 'Could not read interest'))
    return { banka: FAIZ_YUZDESI, kredi: krediFaizi(FAIZ_YUZDESI) }
  }
}

/**
 * Faiz kararı. Birikmiş faiz önce eski orandan işlenir, yoksa yeni oran geçmiş
 * saatlere de uygulanırdı. Kredi faizi hep bankanın üstünde kalır.
 *
 * Başkan günde bir karar verebilir, sahip sınırsızdır.
 *
 * @returns {{ bugunVar: true } | { once: number, banka: number, kredi: number } | null}
 */
export function faizKarari({ chatJid, oran, baskan = false, now = Date.now() }) {
  siberZaman(chatJid, now)
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      if (baskan) {
        const gun = istanbulDay(new Date(now))
        if (q.makamOku.get(chatJid, 'baskan')?.karar_gun === gun) return { bugunVar: true }
        q.makamKarar.run(gun, chatJid, 'baskan')
      }

      const once = bankaFaizi(q, chatJid)
      for (const { user_jid: jid } of q.grupBankalari.all(chatJid)) faizIsle(q, chatJid, jid, now)
      for (const { user_jid: jid } of q.grupKredileri.all(chatJid)) krediGuncelle(q, chatJid, jid, now)
      q.faizYaz.run(chatJid, oran)
      return { once, banka: oran, kredi: krediFaizi(oran) }
    })()
  } catch (err) {
    logger.error({ err, chatJid }, t('Faiz kararı yazılamadı', 'Could not save rate decision'))
    return null
  }
}

/**
 * Kasadan son günlerde yazmış üyelere eşit XP dağıtır. Bölünmeyen artık kasada kalır.
 * Eksi cüzdana giden pay önce eksiyi kapatır.
 *
 * @returns {{ kapali: true } | { yetersiz: true, kasa: number } | { kimseYok: true }
 *   | { kisi: number, pay: number, toplam: number, kasa: number } | null}
 */
export function tesvikDagit({ chatJid, uyeler, miktar, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null
    if (!botJid) return { kapali: true }

    return getDb().transaction(() => {
      const kasa = kasaToplami(q, chatJid, now)
      if (miktar > kasa) return { yetersiz: true, kasa }

      const sinir = now - TESVIK_AKTIF_GUN * 86_400_000
      const aktifler = uyeler.filter((jid) => !botKimlikleri.has(jid) && (q.oku.get(chatJid, jid)?.last_seen ?? 0) >= sinir)
      const pay = aktifler.length ? Math.floor(miktar / aktifler.length) : 0
      if (!pay) return { kimseYok: true }

      const toplam = pay * aktifler.length
      kasadanCek(q, chatJid, toplam, now)
      for (const jid of aktifler) q.xpAktar.run({ chat: chatJid, user: jid, xp: pay })

      return { kisi: aktifler.length, pay, toplam, kasa: kasa - toplam }
    })()
  } catch (err) {
    logger.error({ err, chatJid }, t('Teşvik dağıtılamadı', 'Could not distribute stimulus'))
    return null
  }
}

function bankaKaydet(q, chatJid, userJid, hesap) {
  q.bankaYaz.run({
    chat: chatJid,
    user: userJid,
    bakiye: hesap.bakiye ?? 0,
    faizSaat: hesap.faiz_saat ?? 0,
    faizArtik: hesap.faiz_artik ?? 0,
    bekleyen: hesap.bekleyen ?? 0,
    vergiGun: hesap.vergi_day ?? '',
    sonVergi: hesap.son_vergi ?? 0,
  })
}

/** Botun bankasına XP koyar; kredi ödemeleri buraya gelir. Çağıran transaction içindedir. */
function kasayaYatir(q, chatJid, miktar, now) {
  if (!botJid || !miktar) return
  const { hesap } = faizIsle(q, chatJid, botJid, now)
  bankaKaydet(q, chatJid, botJid, { ...hesap, bakiye: hesap.bakiye + miktar, bekleyen: hesap.bekleyen + miktar })
}

/**
 * Kasa botun bankası ve cüzdanıdır: kumar kayıpları cüzdana düştüğü için yalnızca
 * banka sayılsaydı kasa boş görünürdü. Çağıran transaction içindedir.
 */
function kasaToplami(q, chatJid, now) {
  if (!botJid) return 0
  const { hesap } = faizIsle(q, chatJid, botJid, now)
  return hesap.bakiye + Math.max(0, q.oku.get(chatJid, botJid)?.xp ?? 0)
}

/**
 * Hazineden çıkan para önce botun cüzdanından, yetmezse bankasından alınır (bot sahibinin kararı):
 * banka önce harcanınca sahibin faiz için yatırdığı para gün içinde ödemelerle eriyordu.
 */
function kasadanCek(q, chatJid, miktar, now) {
  const cuzdandan = Math.min(miktar, Math.max(0, q.oku.get(chatJid, botJid)?.xp ?? 0))
  if (cuzdandan) q.xpAktar.run({ chat: chatJid, user: botJid, xp: -cuzdandan })
  const bankadan = miktar - cuzdandan
  if (!bankadan) return
  const { hesap } = faizIsle(q, chatJid, botJid, now)
  bankaKaydet(q, chatJid, botJid, {
    ...hesap, bakiye: hesap.bakiye - bankadan, bekleyen: Math.max(0, hesap.bekleyen - bankadan),
  })
}

/** Vadesi dolan borcu cüzdandan, sonra bankadan alır; kalanı cüzdana eksi yazar. */
function krediTahsil(q, chatJid, userJid, borc, now) {
  const { hesap } = faizIsle(q, chatJid, userJid, now)
  const cuzdan = Math.max(0, q.oku.get(chatJid, userJid)?.xp ?? 0)
  const cuzdandan = Math.min(cuzdan, borc)
  const bankadan = Math.min(hesap.bakiye, borc - cuzdandan)
  const kalan = borc - cuzdandan - bankadan

  q.xpAktar.run({ chat: chatJid, user: userJid, xp: -(cuzdandan + kalan) })
  bankaKaydet(q, chatJid, userJid, {
    ...hesap, bakiye: hesap.bakiye - bankadan, bekleyen: Math.max(0, hesap.bekleyen - bankadan),
  })
  kasayaYatir(q, chatJid, cuzdandan + bankadan, now)
  q.krediSil.run(chatJid, userJid)
}

/**
 * Faizi işler, vadesi geçtiyse tahsil eder. Faiz vadede durur: eksi bakiye
 * büyümeye devam etseydi hiç kapanmazdı. Çağıran transaction içindedir.
 *
 * @returns {{ borc: number, vade: number } | null} null: açık kredi yok.
 */
function krediGuncelle(q, chatJid, userJid, now) {
  const kredi = q.krediOku.get(chatJid, userJid)
  if (!kredi) return null

  const saat = Math.min(Math.floor(now / SAAT_MS), Math.floor(kredi.vade / SAAT_MS))
  const borc = borcIslet(kredi.borc, Math.max(0, saat - kredi.faiz_saat), krediFaizi(bankaFaizi(q, chatJid), kredi.fark ?? KREDI_FAIZ_FARKI))

  if (now >= kredi.vade) {
    krediTahsil(q, chatJid, userJid, borc, now)
    return null
  }

  q.krediYaz.run({ chat: chatJid, user: userJid, borc, faizSaat: saat, vade: kredi.vade })
  return {
    borc, vade: kredi.vade, urun: kredi.urun ?? 0, fark: kredi.fark ?? KREDI_FAIZ_FARKI,
    anapara: kredi.anapara ?? 0, baslangic: kredi.baslangic ?? 0,
  }
}

/** Borçtan `miktar` düşer, ödeme botun bankasına gider. Çağıran transaction içindedir. */
function krediyeOde(q, chatJid, userJid, kredi, miktar, now) {
  const kalan = kredi.borc - miktar
  if (kalan > 0) {
    q.krediYaz.run({
      chat: chatJid, user: userJid, borc: kalan, faizSaat: Math.floor(now / SAAT_MS), vade: kredi.vade,
    })
  } else {
    q.krediSil.run(chatJid, userJid)
  }
  kasayaYatir(q, chatJid, miktar, now)
  return kalan
}

/**
 * Kişinin kredisi ve bütün bankaların teklifleri. Limitler anlık kurla (enflasyonla) büyür,
 * hepsi aynı merkez hazineden çıktığı için kasanın yarısını geçemez.
 *
 * @returns {{ borc: number, vade: number, kredi: object | null, xp: number, limit: number, tabanLimit: number,
 *   kur: number, kasa: number, bankaFaizi: number, urunler: object[] } | null}
 */
export function krediDurumu({ chatJid, userJid, now = Date.now() }) {
  siberZaman(chatJid, now)
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const kredi = krediGuncelle(q, chatJid, userJid, now)
      const xp = q.oku.get(chatJid, userJid)?.xp ?? 0
      const kur = anlikKur(q, chatJid, now)
      const kasa = kasaToplami(q, chatJid, now)
      const banka = bankaFaizi(q, chatJid)
      const urunler = KREDI_URUNLERI.map((u) => ({ ...u, fark: u.fark + ayarDeger('krediFaizEk', now, chatJid), limit: urunLimiti(u, kur, kasa), faiz: krediFaizi(banka, u.fark + ayarDeger('krediFaizEk', now, chatJid)) }))
      return {
        borc: kredi?.borc ?? 0,
        vade: kredi?.vade ?? 0,
        kredi: kredi ? { ...kredi, faiz: krediFaizi(banka, kredi.fark) } : null,
        xp,
        limit: Math.max(...urunler.map((u) => u.limit)),
        tabanLimit: krediLimiti(kur),
        kur,
        kasa,
        bankaFaizi: banka,
        urunler,
      }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Kredi okunamadı', 'Could not read loan'))
    return null
  }
}

/**
 * Seçilen bankanın ürününden kredi çeker. Tahsis ücreti peşin kesilir, hazineye kalır.
 * `vade` saat cinsindendir, ürünün aralığında olmalı.
 *
 * @returns {{ kapali: true } | { urunYok: true } | { vadeHata: [number, number] } | { acik: true, borc: number }
 *   | { eksi: true, xp: number } | { yasak: number } | { limit: number } | { kasaLimit: number }
 *   | { xp: number, ucret: number, net: number, vade: number, faiz: number, urun: object } | null}
 */
export function krediCek({ chatJid, userJid, miktar, urun: urunNo = 11, vade, now = Date.now() }) {
  siberZaman(chatJid, now)
  try {
    const q = hazirla()
    if (!q) return null
    if (!botJid || botKimlikleri.has(userJid)) return { kapali: true }
    const urun = krediUrunu(urunNo)
    if (!urun) return { urunYok: true }
    const saat = vade ?? urun.vade[1]
    if (!Number.isInteger(saat) || saat < urun.vade[0] || saat > urun.vade[1]) return { vadeHata: urun.vade }

    return getDb().transaction(() => {
      const kredi = krediGuncelle(q, chatJid, userJid, now)
      if (kredi) return { acik: true, borc: kredi.borc }

      const xp = q.oku.get(chatJid, userJid)?.xp ?? 0
      if (xp < 0) return { eksi: true, xp }

      // Yasağın başlangıcı saklanmaz: kumar yasağının bitişinden geri hesaplanır.
      const iflas = q.iflasOku.get(chatJid, userJid)?.yasak_bitis ?? 0
      const yasak = iflas + (IFLAS_KREDI_YASAK_SAATI - IFLAS_YASAK_SAATI) * SAAT_MS
      if (iflas && yasak > now) return { yasak }

      const kur = anlikKur(q, chatJid, now)
      const kasa = kasaToplami(q, chatJid, now)
      const urunTavani = Math.floor(krediLimiti(kur) * urun.limitKat)
      if (miktar > urunTavani) return { limit: urunTavani }
      const azami = urunLimiti(urun, kur, kasa)
      if (miktar > azami) return { kasaLimit: azami }

      const ucret = tahsisUcreti(urun, miktar)
      const net = miktar - ucret
      kasadanCek(q, chatJid, net, now)
      q.xpAktar.run({ chat: chatJid, user: userJid, xp: net })
      q.krediAc.run({
        chat: chatJid,
        user: userJid,
        borc: miktar,
        faizSaat: Math.floor(now / SAAT_MS),
        vade: now + saat * SAAT_MS,
        urun: urun.no,
        // Yönetimin ek faizi çekilirken yazılır (Faz 93): sonradan değişse de açık kredi eski farkla işler.
        fark: urun.fark + ayarDeger('krediFaizEk', now, chatJid),
        baslangic: now,
      })
      return { xp: xp + net, ucret, net, vade: saat, faiz: krediFaizi(bankaFaizi(q, chatJid), urun.fark + ayarDeger('krediFaizEk', now, chatJid)), urun }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Kredi verilemedi', 'Could not grant loan'))
    return null
  }
}

/** @returns {{ yetersiz: true, xp: number } | { odenen: number, borc: number, xp: number } | null} */
export function krediOde({ chatJid, userJid, miktar, now = Date.now() }) {
  siberZaman(chatJid, now)
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const kredi = krediGuncelle(q, chatJid, userJid, now)
      const xp = q.oku.get(chatJid, userJid)?.xp ?? 0
      const odenen = Math.min(miktar, kredi?.borc ?? 0, xp)
      if (odenen <= 0) return { yetersiz: true, xp }

      q.xpAktar.run({ chat: chatJid, user: userJid, xp: -odenen })
      const borc = krediyeOde(q, chatJid, userJid, kredi, odenen, now)
      return { odenen, borc: Math.max(0, borc), xp: xp - odenen }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Kredi ödenemedi', 'Could not repay loan'))
    return null
  }
}

/**
 * Eksi cüzdanı sıfırlar ve kumar yasağı yazar. Yalnızca eksi bakiye silinir: açık
 * kredi silinseydi kredi çekip harcamak bedava olurdu. Hisseler önce satılmalı,
 * yoksa krediyle alınan hisse iflastan sonra satılıp borçsuz paraya dönerdi.
 *
 * @returns {{ kredili: true, borc: number } | { borcYok: true } | { portfoy: true }
 *   | { silinen: number, yasakBitis: number } | null}
 */
export function iflasEt({ chatJid, userJid, now = Date.now() }) {
  siberZaman(chatJid, now)
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const kredi = krediGuncelle(q, chatJid, userJid, now)
      if (kredi) return { kredili: true, borc: kredi.borc }

      const xp = q.oku.get(chatJid, userJid)?.xp ?? 0
      if (xp >= 0) return { borcYok: true }
      if (q.portfoyVar.get(chatJid, userJid)) return { portfoy: true }
      if (q.coinOku.get(chatJid, userJid)?.bakiye) return { coin: true }
      if (q.kriptoOku.get(chatJid, userJid)?.birim) return { kripto: true }
      if (q.mulkleriOku.all(chatJid, userJid).length) return { mulk: true }
      if (kbHazirla().nftlerim.all(chatJid, userJid).length) return { nft: true }
      if (kbHazirla().offshoreOku.get(chatJid, userJid)) return { offshore: true }
      if (kacakYolda(chatJid, userJid)) return { kacak: true }
      if (q.ceteLiderKasasi.get(chatJid, userJid)) return { cete: true }
      if (q.yatirimOku.get(chatJid, userJid)) return { yatirim: true }

      const yasakBitis = now + IFLAS_YASAK_SAATI * SAAT_MS
      q.xpAktar.run({ chat: chatJid, user: userJid, xp: -xp })
      q.iflasYaz.run({ chat: chatJid, user: userJid, bitis: yasakBitis })
      return { silinen: -xp, yasakBitis }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('İflas yazılamadı', 'Could not save bankruptcy'))
    return null
  }
}

/** @returns {number} iflas, hapis ya da dolan günlük kumar tavanının bitişi (ms); yasak yoksa 0. */
export function kumarYasagi(chatJid, userJid, now = Date.now()) {
  try {
    const q = hazirla()
    if (!q) return 0
    const { net, tavan } = kumarGunDurumu(q, chatJid, userJid, now)
    const tavanDolu = userJid !== botJid && net > 0 && net >= tavan ? yarinBaslangici(now) : 0
    return Math.max(q.iflasOku.get(chatJid, userJid)?.yasak_bitis ?? 0, q.hapisOku.get(chatJid, userJid)?.bitis ?? 0, tavanDolu)
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Kumar yasağı okunamadı', 'Could not read gambling ban'))
    return 0
  }
}

/** Birikmiş faizi hesaba işler; çağıran transaction içindedir. */
function faizIsle(q, chatJid, userJid, now) {
  const saat = Math.floor(now / SAAT_MS)
  const hesap = q.bankaOku.get(chatJid, userJid) ?? {}
  const bakiye = hesap.bakiye ?? 0

  const gecen = saat - (hesap.faiz_saat ?? saat)
  let { faiz, artik } = bakiye && hesap.faiz_saat
    ? faizIslet(bakiye, hesap.bekleyen ?? 0, gecen, hesap.faiz_artik, bankaFaizi(q, chatJid))
    : { faiz: 0, artik: 0 }
  faiz = gelirAktar(q,chatJid,userJid,'madenci',now,faiz,'faiz')
  const bekleyen = gecen > 0 ? 0 : hesap.bekleyen ?? 0
  const yeni = { ...hesap, bakiye: bakiye + faiz, faiz_saat: saat, faiz_artik: artik, bekleyen }
  bankaKaydet(q, chatJid, userJid, yeni)
  return { hesap: yeni, faiz }
}

/**
 * Hesabı faizi işleyerek okur (.banka).
 *
 * @returns {{ bakiye: number, xp: number, faiz: number, sonVergi: number, borc: number } | null}
 */
export function bankaDurumu({ chatJid, userJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      ilerletSiber(chatJid,now)
      const engel = bankaEngel(chatJid,userJid,now)
      const kredi = krediGuncelle(q, chatJid, userJid, now)
      const { hesap, faiz } = faizIsle(q, chatJid, userJid, now)
      if (engel) return {...engel,bakiye:0,faiz:0,sonVergi:0,xp:q.oku.get(chatJid,userJid)?.xp ?? 0,borc:kredi?.borc ?? 0}
      return {
        borc: kredi?.borc ?? 0,
        bakiye: hesap.bakiye,
        xp: q.oku.get(chatJid, userJid)?.xp ?? 0,
        faiz,
        sonVergi: hesap.son_vergi ?? 0,
      }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Banka okunamadı', 'Could not read bank'))
    return null
  }
}

/**
 * Açık kredi varsa yatırılan XP önce borcu keser, kalanı hesaba girer.
 *
 * @returns {{ yetersiz: true, xp: number }
 *   | { bakiye: number, xp: number, krediOdeme: number, kalanBorc: number } | null}
 */
export function bankaYatir({ chatJid, userJid, miktar, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      ilerletSiber(chatJid,now)
      const engel = bankaEngel(chatJid,userJid,now)
      if (engel?.kripto) return engel
      const kredi = krediGuncelle(q, chatJid, userJid, now)
      const xp = q.oku.get(chatJid, userJid)?.xp ?? 0
      if (miktar > xp) return { yetersiz: true, xp }

      const krediOdeme = Math.min(miktar, kredi?.borc ?? 0)
      const kalanBorc = krediOdeme ? krediyeOde(q, chatJid, userJid, kredi, krediOdeme, now) : 0
      const yatan = miktar - krediOdeme

      const { hesap } = faizIsle(q, chatJid, userJid, now)
      const bakiye = hesap.bakiye + yatan
      q.xpAktar.run({ chat: chatJid, user: userJid, xp: -miktar })
      bankaKaydet(q, chatJid, userJid, { ...hesap, bakiye, bekleyen: hesap.bekleyen + yatan })
      return { bakiye: engel ? 0 : bakiye, xp: xp - miktar, krediOdeme, kalanBorc }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Bankaya yatırılamadı', 'Could not deposit'))
    return null
  }
}

/**
 * `miktar` hesaptan düşer, kesinti yanar, kalanı cüzdana geçer.
 *
 * @returns {{ yetersiz: true, bakiye: number } | { kilitli: number, fidye: number }
 *   | { bakiye: number, xp: number, kesinti: number } | null}
 */
/**
 * Kurulu mantık bombası çekimde patlar: çekilen paranın bir yüzdesi cüzdandan kuranın bankasına geçer. Kuranın
 * kim olduğu söylenmez. Çağıran transaction içindedir. @returns {number} aktarılan (yoksa 0)
 */
function mantikPatlat(q, chatJid, userJid, cekilen, now) {
  const k = kbHazirla()
  const bomba = k?.sureliOku.get(chatJid, userJid, 'mantik')
  if (!bomba) return 0
  k.sureliSil.run(chatJid, userJid, 'mantik')
  if (bomba.bitis <= now || !bomba.sahip || bomba.sahip === userJid) return 0
  const tutar = Math.min(Math.floor((cekilen * MANTIK_YUZDE) / 100), Math.max(0, q.oku.get(chatJid, userJid)?.xp ?? 0))
  if (tutar < 1) return 0
  q.xpAktar.run({ chat: chatJid, user: userJid, xp: -tutar })
  const alan = faizIsle(q, chatJid, bomba.sahip, now).hesap
  bankaKaydet(q, chatJid, bomba.sahip, { ...alan, bakiye: alan.bakiye + tutar, bekleyen: alan.bekleyen + tutar })
  return tutar
}

export function bankaCek({ chatJid, userJid, miktar, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      ilerletSiber(chatJid,now)
      const engel = bankaEngel(chatJid,userJid,now)
      if (engel) return engel
      const kilit = kbHazirla().fidyeOku.get(chatJid, userJid)
      if (kilit?.bitis > now) return { kilitli: kilit.bitis, fidye: kilit.tutar }

      const { hesap } = faizIsle(q, chatJid, userJid, now)
      if (miktar > hesap.bakiye) return { yetersiz: true, bakiye: hesap.bakiye }

      const kesinti = cekimKesintisi(miktar)
      const bakiye = hesap.bakiye - miktar
      q.xpAktar.run({ chat: chatJid, user: userJid, xp: miktar - kesinti })
      botaYaz(q, chatJid, userJid, -kesinti)
      // Önce faiz almayan para çıkar: yeni yatıran eski parasının faizini kaybetmesin.
      bankaKaydet(q, chatJid, userJid, { ...hesap, bakiye, bekleyen: Math.max(0, hesap.bekleyen - miktar) })
      const mantik = mantikPatlat(q, chatJid, userJid, miktar - kesinti, now)
      return { bakiye, xp: q.oku.get(chatJid, userJid).xp, kesinti, ...(mantik ? { mantik } : {}) }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Bankadan çekilemedi', 'Could not withdraw'))
    return null
  }
}

/**
 * Sahibin elle yaptığı haciz: önce banka, yetmezse cüzdan, o da yetmezse kalanı eksi
 * yazılır. Kasaya yalnızca gerçekten alınan girer: eksi kısım yoktan XP basmasın.
 * Kesinti yoktur, kredi borcundan düşmez.
 *
 * @returns {{ kapali: true } | { bakiye: number, xp: number, kasaya: number, eksi: number } | null}
 */
export function hacizEt({ chatJid, userJid, miktar, now = Date.now() }) {
  siberZaman(chatJid, now)
  try {
    const q = hazirla()
    if (!q) return null
    if (!botJid) return { kapali: true }

    return getDb().transaction(() => {
      const { hesap } = faizIsle(q, chatJid, userJid, now)
      const once = q.oku.get(chatJid, userJid)?.xp ?? 0

      const bankadan = Math.min(miktar, hesap.bakiye)
      const kalan = miktar - bankadan
      const cuzdandan = Math.min(kalan, Math.max(0, once))
      const bakiye = hesap.bakiye - bankadan

      bankaKaydet(q, chatJid, userJid, { ...hesap, bakiye, bekleyen: Math.max(0, hesap.bekleyen - bankadan) })
      if (kalan) q.xpAktar.run({ chat: chatJid, user: userJid, xp: -kalan })
      kasayaYatir(q, chatJid, bankadan + cuzdandan, now)

      return { bakiye: bankaEngel(chatJid,userJid,now) ? 0 : bakiye, xp: once - kalan, kasaya: bankadan + cuzdandan, eksi: kalan - cuzdandan }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Haciz yazılamadı', 'Could not save seizure'))
    return null
  }
}

/** .profil için; faiz işlemez. */
export function bankaBakiyesi(chatJid, userJid) {
  try {
    if (bankaEngel(chatJid,userJid,Date.now())) return 0
    return hazirla()?.bankaOku.get(chatJid, userJid)?.bakiye ?? 0
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Banka bakiyesi okunamadı', 'Could not read bank balance'))
    return 0
  }
}

/**
 * Elle XP verir, kurla büyümez; oyun ödülü için `oyunOdulu` kullanılır. `recordMessage`'ın
 * 30 sn'lik cooldown'u burada uygulanmaz. Kişinin aktif `.çark` bonusu varsa uygulanır.
 *
 * @returns {number} kazanılan XP (bonus dahil); oyunlar bunu mesajda gösterir.
 */
export function addXp({ chatJid, userJid, amount, at = Date.now() }) {
  if (!chatJid || !userJid || !amount) return 0
  // Donmuş ekonomide oyun XP vermez (Faz 105); yazılsa tetikleyici geri alırdı, mesaj yalan söylerdi.
  if (paraDonukMu(chatJid)) return 0

  try {
    const q = hazirla()
    if (!q) return amount

    const bonus = aktifBonus(q.carkOku.get(chatJid, userJid), at)
    const kazanc = bonus ? bonusluXp(amount, bonus.yuzde) : amount

    q.xpEkle.run({ chat: chatJid, user: userJid, xp: kazanc, at })
    gorevIlerlet(q, chatJid, userJid, 'oyun', at)
    sezonPuani(q, chatJid, userJid, kazanc, at)
    return kazanc
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Oyun XP\'si yazılamadı', 'Could not write game XP'))
    return amount
  }
}

/**
 * Kazanılan oyun ödülü. `amount` taban sayıdır, XP'ye kurla çevrilir. Sezon puanı taban
 * kalır, yoksa oyun puanı mesaj ve görev puanlarını ezerdi.
 *
 * @returns {number} kazanılan XP (bonus dahil); oyunlar bunu mesajda gösterir.
 */
export function oyunOdulu({ chatJid, userJid, amount, at = Date.now() }) {
  if (!chatJid || !userJid || !amount) return 0
  if (paraDonukMu(chatJid)) return 0

  try {
    const q = hazirla()
    if (!q) return 0

    return getDb().transaction(() => {
      const xp = olayUygula(piyasaOlayi(chatJid, at), 'oyun', odulOlcegi(amount, anlikKur(q, chatJid, at), seviyeOku(chatJid)))
      const bonus = aktifBonus(q.carkOku.get(chatJid, userJid), at)
      const kazanc = bonus ? bonusluXp(xp, bonus.yuzde) : xp

      q.xpEkle.run({ chat: chatJid, user: userJid, xp: kazanc, at })
      gorevIlerlet(q, chatJid, userJid, 'oyun', at)
      sezonPuani(q, chatJid, userJid, bonus ? bonusluXp(amount, bonus.yuzde) : amount, at)
      return kazanc
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Oyun ödülü yazılamadı', 'Could not write game reward'))
    return 0
  }
}

/** Oyun mesajında yazan güncel ödül. */
export function oyunTutari(chatJid, amount, now = Date.now()) {
  try {
    const q = hazirla()
    return q ? olayUygula(piyasaOlayi(chatJid, now), 'oyun', odulOlcegi(amount, anlikKur(q, chatJid, now), seviyeOku(chatJid))) : amount
  } catch (err) {
    logger.error({ err, chatJid }, t('Oyun ödülü okunamadı', 'Could not read game reward'))
    return amount
  }
}

/** Günlük görev sayacını artırır. Gün Türkiye takvim günüdür. */
function gorevIlerlet(q, chatJid, userJid, anahtar, at = Date.now()) {
  q.gorevYaz.run({ chat: chatJid, user: userJid, anahtar, gun: istanbulDay(new Date(at)) })
}

/**
 * Tek kumar sonucunu karneye yazar; çağıran transaction içindedir. `oyun` verilirse
 * `.kumarkarnem` dökümüne de girer.
 */
function kumarKaydet(q, chatJid, userJid, fark, oyun) {
  gorevIlerlet(q, chatJid, userJid, 'kumar')
  const satir = { chat: chatJid, user: userJid, kazanc: Math.max(fark, 0), kayip: Math.max(-fark, 0) }
  q.kumarYaz.run(satir)
  if (!oyun) return
  // Grubun tek el rekoru kırılınca sosyal akışa düşer (Faz 66). İlk kayıt rekor sayılmaz.
  const rekor = fark > 0 ? getDb().prepare('SELECT MAX(en_buyuk) AS en FROM kumar_oyun WHERE chat_jid = ?').get(chatJid)?.en ?? 0 : 0
  q.kumarOyunYaz.run({ ...satir, oyun })
  if (rekor > 0 && fark > rekor) {
    const ad = getDb().prepare('SELECT ad FROM isimler WHERE user_jid = ?').get(userJid)?.ad || 'Biri'
    botGonderisi(chatJid, t(`🏆 ${ad} ${oyun} masasında tek elde ${binlik(fark)} XP vurdu. Grubun yeni rekoru.`, `🏆 ${ad} won ${binlik(fark)} XP in a single hand of ${oyun}. A new group record.`))
  }
}

// Bota karşı oyunlardan günlük net kazanç anlık piyasanın yarısını geçemez (bot sahibinin kararı, %10 az bulundu):
// darbeden sonra kasa piyasadan kat kat büyüdü, tek kişi bir gecede kasadan 1 trilyon çekip kuru şişirdi.
// Tavanı aşan kazanç ödenmez, kasada kalır. Kayıp net'i düşürür: kaybedip geri kazanmak serbesttir.
// Tavan günün ilk kumarında sabitlenir: kazanç piyasayı büyüttüğü için kayan tavan hiç dolmazdı.
// Oran yönetim panelinden değişir (`kumarGunlukTavan`, yüzde, Faz 90); bu varsayılandır.
export const KUMAR_GUNLUK_TAVAN = 0.5

const ISTANBUL_OFSET_MS = 3 * SAAT_MS

/** İstanbul'da bir sonraki gece yarısı (ms). Türkiye 2016'dan beri yaz saati uygulamıyor, ofset sabittir. */
function yarinBaslangici(now) {
  const gun = 24 * SAAT_MS
  return Math.floor((now + ISTANBUL_OFSET_MS) / gun) * gun + gun - ISTANBUL_OFSET_MS
}

function kumarGunDurumu(q, chatJid, userJid, now) {
  const satir = q.kumarGunOku.get(chatJid, userJid)
  const gun = istanbulDay(new Date(now))
  if (satir?.day === gun) return { gun, net: satir.net, tavan: satir.tavan }
  return { gun, net: 0, tavan: Math.floor((paraArzi(q, chatJid, now) * ayarDeger('kumarGunlukTavan', now, chatJid)) / 100) }
}

/**
 * Kazancı günlük tavana göre kırpar ve günün net'ine yazar; çağıran transaction içindedir.
 * @returns {{ fark: number, kesilen: number }}  `kesilen`: tavan yüzünden ödenmeyen kazanç.
 */
function kumarTavaniUygula(q, chatJid, userJid, fark, now) {
  if (!fark || userJid === botJid) return { fark, kesilen: 0 }
  const { gun, net, tavan } = kumarGunDurumu(q, chatJid, userJid, now)
  const kesilen = fark > 0 ? Math.max(0, fark - Math.max(0, tavan - net)) : 0
  fark -= kesilen
  q.kumarGunYaz.run({ chat: chatJid, user: userJid, gun, net: net + fark, tavan })
  return { fark, kesilen }
}

let botJid = ''
let botKimlikleri = new Set()

/**
 * QR ile bağlı numarayı tanıtır. Hesap `id`'den türeyen numaralı JID'dir: bot
 * numarasından yazılan mesajlar da o satıra işlenir (`parseMessage`). `lid`
 * yalnızca etiketleri tanımak içindir, LID'li grupta etiket "...@lid" gelir.
 */
export function botHesabiniTani(user) {
  const kimlikler = [user?.id, user?.lid].filter(Boolean).map((jid) => jidNormalizedUser(jid))
  const degisti = kimlikler.length !== botKimlikleri.size || kimlikler[0] !== botJid
  botJid = kimlikler[0] ?? ''
  botKimlikleri = new Set(kimlikler)
  if (degisti) {
    kimlikler.slice(1).forEach(botSatiriniBirlestir)
    botKimliginiKaydet()
  }
}

/** Panel WhatsApp'a bağlanmadığı için hazineyi (bot hesabını) bu kayıttan tanır. */
function botKimliginiKaydet() {
  if (!botJid) return
  try {
    getDb()?.prepare("INSERT OR REPLACE INTO ayar (anahtar, deger) VALUES ('bot_jid', ?)").run(botJid)
  } catch (err) {
    logger.error({ err }, t('Bot kimliği kaydedilemedi', 'Could not save bot identity'))
  }
}

export function botHesabiMi(jid) {
  return botKimlikleri.has(jid)
}

/** LID'li grupta bot üye listesinde "...@lid" görünür, hesabı ise numaralı JID'dir. */
function hesapKimligi(jid) {
  return botKimlikleri.has(jid) ? botJid : jid
}

/** Dışarıdan: bot kimliklerinden biriyse ana hesap, değilse kendisi (`.panel kayıt`). */
export const anaHesap = (jid) => hesapKimligi(jid)

/**
 * Bot etiketlenerek yapılan eski devirler LID'e ayrı satır açtı: `.top`'ta bot iki kez
 * görünüyor, o XP kasaya da sayılmıyordu. Para ana hesaba taşınır, satırlar silinir.
 */
function botSatiriniBirlestir(lid) {
  try {
    const q = hazirla()
    if (!q) return

    getDb().transaction(() => {
      for (const { chat_jid: chat, xp } of q.kullaniciSatirlari.all(lid)) {
        if (xp) q.xpAktar.run({ chat, user: botJid, xp })
      }
      for (const { chat_jid: chat, bakiye } of q.kullaniciBankalari.all(lid)) {
        kasayaYatir(q, chat, bakiye, Date.now())
      }
      q.kullaniciSil.run(lid)
      q.kullaniciBankaSil.run(lid)
    })()
  } catch (err) {
    logger.error({ err }, t('Bot satırları birleştirilemedi', 'Could not merge bot rows'))
  }
}

/**
 * Kumar kaybını, banka ve borsa kesintisini bot numarasının XP'sine ekler;
 * çağıran transaction içindedir. .vs ve .piyango buradan geçmez: orada
 * kaybedilen XP rakibe gider, bota da yazılsaydı aynı XP iki kez sayılırdı.
 * Bot numarasının kendi kaybı kendine dönmesin diye yazılmaz.
 */
function botaYaz(q, chatJid, userJid, fark) {
  if (fark >= 0 || !botJid || userJid === botJid) return
  q.xpAktar.run({ chat: chatJid, user: botJid, xp: -fark })
}

/**
 * Kumar kazancı ve kira hazineden (botun kasası) çıkar, yetmeyen kısım yeni basılır (bot sahibinin
 * kararı: hazine kumarın ve devletin ortak kasasıdır). Alan kişi her durumda tamamını alır, bu
 * fonksiyon yalnızca kasadan düşer. Çağıran transaction içindedir. @returns kasadan çıkan
 */
function hazinedenOde(q, chatJid, userJid, miktar, now) {
  if (miktar <= 0 || !botJid || userJid === botJid) return 0
  const kasadan = Math.min(miktar, kasaToplami(q, chatJid, now))
  if (kasadan > 0) kasadanCek(q, chatJid, kasadan, now)
  return Math.max(0, kasadan)
}

/**
 * Bot sahibinin elle XP vermesi/alması (.xpver). Eksi miktar XP'yi en fazla
 * sıfıra indirir, zaten eksideki bakiyeyi daha da indirmez; okuma ve yazma tek transaction'dadır.
 *
 * @returns {{ once: number, xp: number } | null}  null: veritabanı kullanılamıyor.
 */
export function xpAyarla({ chatJid, userJid, miktar, at = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    userJid = hesapKimligi(userJid)

    return getDb().transaction(() => {
      const once = q.oku.get(chatJid, userJid)?.xp ?? 0
      const fark = Math.max(miktar, -Math.max(0, once))
      if (fark) q.xpEkle.run({ chat: chatJid, user: userJid, xp: fark, at })
      return { once, xp: once + fark }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Elle XP yazılamadı', 'Could not write manual XP'))
    return null
  }
}

/**
 * Bir kişinin XP'sini başkasına aktarır (.devret). Toplam XP değişmez; bakiye
 * kontrolü ve iki yazma tek transaction'dadır, aynı XP iki kez devredilemez.
 *
 * Kredili kişi devredemez: yoksa parayı arkadaşına aktarıp borçtan kaçardı.
 * `sahipDevri`: sahip başkasının XP'sini taşıyordur, bu kural ona uygulanmaz.
 *
 * @returns {{ yetersiz: true, xp: number } | { kredili: true }
 *   | { yetersiz: false, kaynakXp: number, hedefXp: number }
 *   | null}  null: veritabanı kullanılamıyor.
 */
export function xpDevret({ chatJid, kaynak, hedef, miktar, sahipDevri = false, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    kaynak = hesapKimligi(kaynak)
    hedef = hesapKimligi(hedef)

    return getDb().transaction(() => {
      if (krediGuncelle(q, chatJid, kaynak, now) && !sahipDevri) return { kredili: true }
      const ambargo = !sahipDevri && ambargoBitisi(q, chatJid, kaynak, now)
      if (ambargo) return { ambargo }

      const bakiye = q.oku.get(chatJid, kaynak)?.xp ?? 0
      if (miktar > bakiye) return { yetersiz: true, xp: bakiye }

      q.xpAktar.run({ chat: chatJid, user: kaynak, xp: -miktar })
      q.xpAktar.run({ chat: chatJid, user: hedef, xp: miktar })

      return {
        yetersiz: false,
        kaynakXp: bakiye - miktar,
        hedefXp: q.oku.get(chatJid, hedef).xp,
      }
    })()
  } catch (err) {
    logger.error({ err, chatJid, kaynak, hedef }, t('XP devredilemedi', 'Could not transfer XP'))
    return null
  }
}

/**
 * XP ile şans oyunu (.bahis, .slot, .rulet). Bakiye kontrolü, çekiliş ve XP
 * güncellemesi tek transaction'dadır: çekiliş ancak XP yetiyorsa yapılır ve
 * aynı XP iki bahse birden basılamaz.
 *
 * `tavansiz`: panel kumarhanesi günlük tavana girmez ve günün net'ine yazmaz (bot sahibinin kararı).
 *
 * @param {(miktar: number) => { carpan: number }} cevir  sonucu üretir;
 *   çarpan 0 = bahis yandı, 2 = iki katı geri döndü
 * @returns {{ yetersiz: true, xp: number }
 *   | { yetersiz: false, once: number, xp: number, fark: number, sonuc: object }
 *   | null}  null: veritabanı kullanılamıyor.
 */
/** Kişinin kendi aldığı süreli etki (soğuk cüzdan, ayarlı makine) sürüyor mu. */
function sureliAktif(k, chatJid, userJid, kod, now) {
  return (k?.sureliOku.get(chatJid, userJid, kod)?.bitis ?? 0) > now
}

/** Kayıpta nazar boncuğu varsa harcanır, kaybın yarısı geri döner. @returns {number} geri dönen XP (yoksa 0) */
function nazarUygula(k, chatJid, userJid, fark) {
  if (fark >= 0 || !k?.azalt.run(chatJid, userJid, 'nazar').changes) return 0
  return Math.floor(-fark / 2)
}

export function bahisOyna({ chatJid, userJid, miktar, cevir, oyun, at = Date.now(), tavansiz = false, sonucId = randomUUID() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      if (oyunIslendi(chatJid, sonucId, userJid)) return null
      const once = q.oku.get(chatJid, userJid)?.xp ?? 0
      if (miktar <= 0 || miktar > once) return { yetersiz: true, xp: once }

      const k = kbHazirla()
      let cek = (k?.zarOku.get(chatJid, userJid)?.bitis ?? 0) > at ? zarliCevir(cevir, ZAR_SANSI, randomInt) : cevir
      if (oyun === 'slot' && sureliAktif(k, chatJid, userJid, 'makine', at)) cek = zarliCevir(cek, MAKINE_SANSI, randomInt)
      const sonuc = cek(miktar)
      let ham = Math.floor(miktar * sonuc.carpan) - miktar
      const nazar = nazarUygula(k, chatJid, userJid, ham)
      ham += nazar
      const { fark: brut, kesilen } = tavansiz ? { fark: ham, kesilen: 0 } : kumarTavaniUygula(q, chatJid, userJid, ham, at)
      const fark = brut - truvaPayi(q,chatJid,userJid,brut,at,false,sonucId)
      if (fark) q.xpEkle.run({ chat: chatJid, user: userJid, xp: fark, at })
      kumarKaydet(q, chatJid, userJid, fark, oyun)
      botaYaz(q, chatJid, userJid, brut)
      hazinedenOde(q, chatJid, userJid, brut, at)
      // Kasa yalnızca WhatsApp kumarında düşer; panel `tavansiz` çağırır (bot sahibinin kararı).
      const kasa = !tavansiz && fark > 0 ? kasaDusur(chatJid, userJid, 'kumar', at) : null

      return { yetersiz: false, once, xp: once + fark, fark, kesilen, sonuc, ...(nazar ? { nazar } : {}), ...(kasa ? { kasa } : {}) }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Bahis yazılamadı', 'Could not write bet'))
    return null
  }
}

/** Kişinin elindeki mülkler (adet > 0), kira işlenmeden. Panelde bahis seçimi için. @returns {{ kod: string, adet: number }[]} */
export function mulkListesi(chatJid, userJid) {
  try {
    return getDb()?.prepare('SELECT kod, adet FROM mulk WHERE chat_jid = ? AND user_jid = ? AND adet > 0').all(chatJid, userJid) ?? []
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Mülkler okunamadı', 'Could not read properties'))
    return []
  }
}

/** Coin bakiyesine `fark` ekler, sıfırın altına inmez. Toplu soygun hakkı korunur. */
function coinFark(q, chatJid, userJid, fark) {
  const c = q.coinOku.get(chatJid, userJid)
  const bakiye = Math.max(0, (c?.bakiye ?? 0) + fark)
  q.coinYaz.run({ chat: chatJid, user: userJid, bakiye, toplu: c?.toplu_hak ?? 0 })
  return bakiye
}

/**
 * Coin ya da mülkle tek adımlı kumar (Faz 106, bot sahibinin isteği). Karşı taraf botun coin bakiyesidir:
 * kayıp ona gider, kazanç ondan ödenir, yetmezse basılır (XP kazancının hazineden ödenmesi gibi).
 * - coin: `adet` coin basılır, `floor(adet × çarpan)` döner.
 * - mülk: bir tane mülk konur, değeri coin fiyatıdır. Çarpan 1 ve üstündeyse mülk kalır, `floor(değer × (çarpan − 1))`
 *   coin kazanılır; altındaysa mülk bota geçer, `floor(değer × çarpan)` coin geri döner. Beklenen dönüş XP oyunuyla aynı.
 * Kumar karnesine, günlük tavana ve kasa düşmesine girmez (hepsi XP üzerinden işler). Hileli zar ve ayarlı makine işler.
 *
 * @returns {{ yetersiz: true, bakiye: number } | { yok: true } | object | null}
 */
export function varlikBahsi({ chatJid, userJid, tur, adet = 0, mulk = null, cevir, oyun, at = Date.now(), sonucId = randomUUID() }) {
  siberZaman(chatJid, at)
  try {
    const q = hazirla()
    if (!q || !botJid) return null

    return getDb().transaction(() => {
      if (oyunIslendi(chatJid, sonucId, userJid)) return null
      const k = kbHazirla()
      let cek = (k?.zarOku.get(chatJid, userJid)?.bitis ?? 0) > at ? zarliCevir(cevir, ZAR_SANSI, randomInt) : cevir
      if (oyun === 'slot' && sureliAktif(k, chatJid, userJid, 'makine', at)) cek = zarliCevir(cek, MAKINE_SANSI, randomInt)

      if (tur === 'coin') {
        const bakiye = q.coinOku.get(chatJid, userJid)?.bakiye ?? 0
        if (!Number.isSafeInteger(adet) || adet < 1 || adet > bakiye) return { yetersiz: true, bakiye }
        const sonuc = cek(adet)
        const brut = Math.floor(adet * sonuc.carpan) - adet
        const fark = brut - truvaPayi(q,chatJid,userJid,brut,at,true,sonucId)
        const yeni = coinFark(q, chatJid, userJid, fark)
        coinFark(q, chatJid, botJid, -brut)
        return { tur, adet, sonuc, fark, once: bakiye, bakiye: yeni }
      }

      const satir = mulk && q.mulkOku.get(chatJid, userJid, mulk.kod)
      if (!satir?.adet) return { yok: true }
      const deger = mulkAnlik(mulk, coinFiyatKati(q, chatJid), chatJid)
      const sonuc = cek(deger)
      let coin
      let kaybetti = false
      if (sonuc.carpan >= 1) {
        coin = Math.floor(deger * (sonuc.carpan - 1))
      } else {
        mulkTasi(q, chatJid, userJid, botJid, satir, mulk, 1, at)
        coin = Math.floor(deger * sonuc.carpan)
        kaybetti = true
      }
      const brut = coin
      if (!kaybetti) coin -= truvaPayi(q,chatJid,userJid,coin,at,true,sonucId)
      const bakiye = coinFark(q, chatJid, userJid, coin)
      coinFark(q, chatJid, botJid, -brut)
      return { tur: 'mulk', mulk, deger, sonuc, coin, kaybetti, bakiye, kalan: satir.adet - (kaybetti ? 1 : 0) }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Varlık bahsi yazılamadı', 'Could not write asset bet'))
    return null
  }
}

/**
 * Çok adımlı oyuna (mayın, kule, hi-lo, blackjack) coinle girerken bahsi baştan alır (panel, bot sahibinin isteği).
 * Coin el sürerken kimsede durmaz; `coinOde` kapanışta kazancı yazar, kaybı bota verir.
 *
 * @returns {{ yetersiz: boolean, bakiye: number } | null}
 */
export function coinCek({ chatJid, userJid, adet }) {
  try {
    const q = hazirla()
    if (!q) return null
    return getDb().transaction(() => {
      const bakiye = q.coinOku.get(chatJid, userJid)?.bakiye ?? 0
      if (!Number.isSafeInteger(adet) || adet < 1 || adet > bakiye) return { yetersiz: true, bakiye }
      return { yetersiz: false, bakiye: coinFark(q, chatJid, userJid, -adet) }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Coin bahsi alınamadı', 'Could not take coin bet'))
    return null
  }
}

/**
 * `coinCek` ile açılan eli kapatır: oyuncuya `odeme` coin yazılır, net fark botun coininden çıkar ya da ona girer
 * (`varlikBahsi` gibi, bot yetmezse basılır).
 */
export function coinOde({ chatJid, userJid, bahis, odeme, sonucId = randomUUID(), now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q || !botJid) return null
    return getDb().transaction(() => {
      if (oyunIslendi(chatJid, sonucId, userJid)) return null
      const once = (q.coinOku.get(chatJid, userJid)?.bakiye ?? 0) + bahis
      const brut = odeme
      odeme -= truvaPayi(q,chatJid,userJid,odeme-bahis,now,true,sonucId)
      const bakiye = coinFark(q, chatJid, userJid, odeme)
      coinFark(q, chatJid, botJid, bahis - brut)
      return { once, bakiye, fark: odeme - bahis }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid, odeme }, t('Coin ödemesi yazılamadı', 'Could not write coin payout'))
    return null
  }
}

/**
 * Çok adımlı kumar oyununa (.blackjack, .mayın) girerken bahsi kasaya alır;
 * oyun sürerken aynı XP başka bahse basılamaz.
 *
 * @returns {{ yetersiz: boolean, xp: number } | null}  null: veritabanı kullanılamıyor.
 */
export function xpCek({ chatJid, userJid, miktar }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const xp = q.oku.get(chatJid, userJid)?.xp ?? 0
      if (miktar <= 0 || miktar > xp) return { yetersiz: true, xp }

      q.xpAktar.run({ chat: chatJid, user: userJid, xp: -miktar })
      return { yetersiz: false, xp: xp - miktar }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Bahis kasaya alınamadı', 'Could not take bet into treasury'))
    return null
  }
}

/** Girişli oyunun (Şeker Zinciri) giriş ücreti: `taban` REFERANS_KUR'daki XP'dir, anlık kurla büyür. */
export function girisUcreti(chatJid, taban, now = Date.now()) {
  try {
    const q = hazirla()
    return Math.max(1, q ? kurOlcegi(taban, anlikKur(q, chatJid, now)) : taban)
  } catch (err) {
    logger.error({ err, chatJid }, t('Giriş ücreti hesaplanamadı', 'Could not compute entry fee'))
    return taban
  }
}

/**
 * Girişli oyuna oturma: bahis `xpCek` gibi kasaya alınır, giriş ücreti doğrudan hazineye (botun bankası)
 * gider (bot sahibinin kararı). Giriş kumar karnesine yazılmaz, oyunun sonucundan bağımsızdır.
 * @returns {{ yetersiz: boolean, xp: number } | null}
 */
export function girisliCek({ chatJid, userJid, miktar, giris, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q || !botJid) return null

    return getDb().transaction(() => {
      const xp = q.oku.get(chatJid, userJid)?.xp ?? 0
      if (miktar <= 0 || giris < 0 || miktar + giris > xp) return { yetersiz: true, xp }
      q.xpAktar.run({ chat: chatJid, user: userJid, xp: -(miktar + giris) })
      kasayaYatir(q, chatJid, giris, now)
      return { yetersiz: false, xp: xp - miktar - giris }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Girişli bahis alınamadı', 'Could not take bet with entry fee'))
    return null
  }
}

/**
 * `xpCek` ile başlayan oyunu kapatır: `odeme` kadar XP geri verir ve sonucu
 * karneye yazar. Çarpan bonusu uygulanmaz, kumar kazancı oyun XP'si değildir.
 *
 * @returns {{ xp: number, fark: number, kesilen: number } | null}  `fark` bahse göre net sonuç,
 *   `kesilen` günlük tavan yüzünden ödenmeyen kazanç.
 */
export function kumarOde({ chatJid, userJid, bahis, odeme, oyun, tavansiz = false, sonucId = randomUUID(), now = Date.now(), giris = 0 }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      if (oyunIslendi(chatJid, sonucId, userJid)) return null
      const nazar = nazarUygula(kbHazirla(), chatJid, userJid, odeme - bahis)
      const { fark: brut, kesilen } = tavansiz
        ? { fark: odeme + nazar - bahis, kesilen: 0 }
        : kumarTavaniUygula(q, chatJid, userJid, odeme + nazar - bahis, now)
      const fark = brut - truvaPayi(q,chatJid,userJid,brut - giris,now,false,sonucId)
      odeme = bahis + fark
      if (odeme) q.xpAktar.run({ chat: chatJid, user: userJid, xp: odeme })
      kumarKaydet(q, chatJid, userJid, fark, oyun)
      botaYaz(q, chatJid, userJid, brut)
      hazinedenOde(q, chatJid, userJid, brut, now)
      const kasa = !tavansiz && fark > 0 ? kasaDusur(chatJid, userJid, 'kumar', now) : null
      return { xp: q.oku.get(chatJid, userJid)?.xp ?? 0, fark, kesilen, ...(nazar ? { nazar } : {}), ...(kasa ? { kasa } : {}) }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid, odeme }, t('Kumar ödemesi yazılamadı', 'Could not write gambling payout'))
    return null
  }
}

/**
 * İki kişilik bahis (.vs). Bakiyeler ancak kabul anında denetlenir, çünkü
 * meydan okuma ile kabul arasında XP harcanmış olabilir.
 *
 * @param {() => string} sec  iki oyuncudan kazananın JID'ini döner
 * @returns {{ yetersiz: string, xp: number }
 *   | { kazanan: string, kaybeden: string, kazananXp: number, kaybedenXp: number }
 *   | null}  `yetersiz`: bakiyesi yetmeyen oyuncu.
 */
export function vsOyna({ chatJid, a, b, miktar, sec, sonucId = randomUUID(), now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      if (oyunIslendi(chatJid, sonucId)) return null
      for (const jid of [a, b]) {
        const xp = q.oku.get(chatJid, jid)?.xp ?? 0
        if (xp < miktar) return { yetersiz: jid, xp }
      }

      const kazanan = sec()
      const kaybeden = kazanan === a ? b : a
      const net = miktar - truvaPayi(q,chatJid,kazanan,miktar,now,false,sonucId,'')
      q.xpAktar.run({ chat: chatJid, user: kazanan, xp: net })
      q.xpAktar.run({ chat: chatJid, user: kaybeden, xp: -miktar })
      kumarKaydet(q, chatJid, kazanan, net, 'vs')
      kumarKaydet(q, chatJid, kaybeden, -miktar, 'vs')

      return {
        kazanan,
        kaybeden,
        ...(net !== miktar ? { net } : {}),
        kazananXp: q.oku.get(chatJid, kazanan).xp,
        kaybedenXp: q.oku.get(chatJid, kaybeden).xp,
      }
    })()
  } catch (err) {
    logger.error({ err, chatJid }, t('.vs yazılamadı', 'Could not write .vs'))
    return null
  }
}

/**
 * .poker masasından kalkış: önündeki çip cüzdana döner. Giriş `xpCek` ile alınmıştı. Para oyuncular
 * arasında el değiştirir, kasaya ve hazineye dokunmaz (`.vs` gibi), günlük tavana girmez.
 * `kaydet` false ise (masa açılmadan ayrılan) karneye yazılmaz.
 *
 * @returns {{ xp: number, fark: number } | null}
 */
export function pokerKalk({ chatJid, userJid, giris, kalan, kaydet = true, oyun = 'poker', sonucId = randomUUID(), now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      if (oyunIslendi(chatJid, sonucId, userJid)) return null
      if (kaydet) kalan -= truvaPayi(q,chatJid,userJid,kalan-giris,now,false,sonucId)
      if (kalan) q.xpAktar.run({ chat: chatJid, user: userJid, xp: kalan })
      const fark = kalan - giris
      if (kaydet) kumarKaydet(q, chatJid, userJid, fark, oyun)
      return { xp: q.oku.get(chatJid, userJid)?.xp ?? 0, fark }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid, kalan }, t('Poker çipi cüzdana yazılamadı', 'Could not write poker chips to wallet'))
    return null
  }
}

/** @returns {{ yetersiz: boolean, xp: number } | null} */
export function piyangoBilet({ chatJid, userJid, miktar }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const xp = q.oku.get(chatJid, userJid)?.xp ?? 0
      if (miktar <= 0 || miktar > xp) return { yetersiz: true, xp }

      q.xpAktar.run({ chat: chatJid, user: userJid, xp: -miktar })
      q.piyangoEkle.run({ chat: chatJid, user: userJid, xp: miktar })
      return { yetersiz: false, xp: xp - miktar }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Piyango bileti yazılamadı', 'Could not write lottery ticket'))
    return null
  }
}

/** Biletler, en çok yatırandan aza; veritabanı yoksa boş. */
export function piyangoBiletleri(chatJid) {
  try {
    const q = hazirla()
    return q ? q.piyangoOku.all(chatJid) : []
  } catch (err) {
    logger.error({ err, chatJid }, t('Piyango okunamadı', 'Could not read lottery'))
    return []
  }
}

/**
 * Çekilişi yapar: havuzun tamamı kazananındır, biletler silinir. En az iki kişi
 * gerekir; tek kişilik çekiliş yatırılanı geri vermekten ibaret olurdu.
 *
 * @param {(biletler: object[]) => string} sec  kazananın JID'ini döner
 * @returns {{ yetersiz: true } | { kazanan: string, havuz: number, kisi: number } | null}
 */
export function piyangoCek({ chatJid, sec, sonucId = randomUUID(), now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      if (oyunIslendi(chatJid, sonucId)) return null
      const biletler = q.piyangoOku.all(chatJid)
      if (biletler.length < 2) return { yetersiz: true }

      let havuz = biletler.reduce((t, b) => t + b.xp, 0)
      const kazanan = sec(biletler)
      havuz -= truvaPayi(q,chatJid,kazanan,havuz-biletler.find(b => b.user_jid===kazanan).xp,now,false,sonucId,'')

      q.xpAktar.run({ chat: chatJid, user: kazanan, xp: havuz })
      for (const b of biletler) {
        kumarKaydet(q, chatJid, b.user_jid, b.user_jid === kazanan ? havuz - b.xp : -b.xp, 'piyango')
      }
      q.piyangoSil.run(chatJid)

      return { kazanan, havuz, kisi: biletler.length }
    })()
  } catch (err) {
    logger.error({ err, chatJid }, t('Çekiliş yapılamadı', 'Could not run draw'))
    return null
  }
}

/** Kumar karnesi: net kazananlar ve net kaybedenler. */
export function kumarSiralama(chatJid, limit = 5) {
  try {
    const q = hazirla()
    if (!q) return { kazananlar: [], kaybedenler: [] }

    return {
      kazananlar: q.kumarKazananlar.all(chatJid, limit),
      kaybedenler: q.kumarKaybedenler.all(chatJid, limit),
    }
  } catch (err) {
    logger.error({ err, chatJid }, t('Kumar sıralaması okunamadı', 'Could not read gambling ranking'))
    return { kazananlar: [], kaybedenler: [] }
  }
}

/** Yeni bonus eskisini ezmez: güçlü olan yüzde kalır, süre yeniden 1 saat olur. */
function yeniBonus(kayit, yuzde, now) {
  return { yuzde: Math.max(yuzde, aktifBonus(kayit, now)?.yuzde ?? 0), bitis: now + BONUS_SURESI_MS }
}

/**
 * Çarkı çevirir (.çark). Ücretsiz hak varsa o kullanılır, `ekstra` istense bile
 * XP alınmaz. Hak, ücret, ödül ve bonus tek transaction'dadır.
 *
 * @param {() => { xp?: number, bonus?: number }} cevir  ödülü seçer
 * @returns {{ hakYok: true, yenilenme: number }
 *   | { yetersiz: true, xp: number }
 *   | { odul: object, ucret: number, once: number, xp: number, kalan: number,
 *       yenilenme: number | null, bonus: { yuzde: number, bitis: number } | null }
 *   | null}  null: veritabanı kullanılamıyor.
 */
export function carkOyna({ chatJid, userJid, ekstra = false, cevir, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const kayit = q.carkOku.get(chatJid, userJid)
      const hak = hakDurumu(kayit, now, ayarDeger('carkUcretsiz', now, chatJid))
      const once = q.oku.get(chatJid, userJid)?.xp ?? 0

      const ucretsiz = hak.kalan > 0
      const ekstraFiyat = kurOlcegi(EKSTRA_FIYATI, anlikKur(q, chatJid, now))
      const gun = istanbulDay(new Date(now))
      const ekstraKalan = ayarDeger('carkEkstraGunluk', now, chatJid) - (q.ekstraOku.get(chatJid, userJid, gun)?.adet ?? 0)
      if (!ucretsiz && !ekstra) return { hakYok: true, yenilenme: hak.yenilenme, ekstraFiyat, ekstraKalan }
      if (!ucretsiz && ekstraKalan <= 0) return { ekstraBitti: true }
      if (!ucretsiz && once < ekstraFiyat) return { yetersiz: true, xp: once, ekstraFiyat }

      const ucret = ucretsiz ? 0 : ekstraFiyat
      if (!ucretsiz) q.ekstraYaz.run({ chat: chatJid, user: userJid, gun })
      const odul = cevir()
      const kur = anlikKur(q, chatJid, now)
      const kazanc = carkXp(odul, kur, seviyeOku(chatJid))

      const fark = kazanc - ucret
      if (fark) q.xpEkle.run({ chat: chatJid, user: userJid, xp: fark, at: now })

      const bonus = odul.bonus ? yeniBonus(kayit, odul.bonus, now) : aktifBonus(kayit, now)

      const pencere = ucretsiz && hak.yenilenme === null ? now : kayit?.window_start ?? 0
      const cevirme = hak.yenilenme === null ? 0 : kayit.spins

      q.carkYaz.run({
        chat: chatJid,
        user: userJid,
        pencere,
        cevirme: cevirme + (ucretsiz ? 1 : 0),
        yuzde: bonus?.yuzde ?? 0,
        bitis: bonus?.bitis ?? 0,
      })
      gorevIlerlet(q, chatJid, userJid, 'cark', now)

      return {
        odul,
        etiket: carkEtiketi(odul, kur, seviyeOku(chatJid)),
        kazanc,
        ucret,
        once,
        xp: once + fark,
        kalan: hak.kalan - (ucretsiz ? 1 : 0),
        yenilenme: ucretsiz ? hak.yenilenme ?? now + HAK_PENCERESI_MS : hak.yenilenme,
        bonus,
        ekstraKalan: ekstraKalan - (ucretsiz ? 0 : 1),
      }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Çark yazılamadı', 'Could not write wheel spin'))
    return null
  }
}

/** Çark dilimlerinin o kurdaki yazısı ve XP'si, ODULLER sırasıyla. */
const carkDilimleri = (kur, seviye) => CARK_ODULLERI.map((o) => ({ etiket: carkEtiketi(o, kur, seviye), xp: carkXp(o, kur, seviye) }))

/** Kalan hak ve aktif bonus (.çark durum); null: veritabanı kullanılamıyor. */
export function carkDurumu({ chatJid, userJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    const kayit = q.carkOku.get(chatJid, userJid)
    const ekstra = q.ekstraOku.get(chatJid, userJid, istanbulDay(new Date(now)))?.adet ?? 0
    return {
      ...hakDurumu(kayit, now, ayarDeger('carkUcretsiz', now, chatJid)),
      bonus: aktifBonus(kayit, now),
      ekstraKalan: ayarDeger('carkEkstraGunluk', now, chatJid) - ekstra,
      ekstraFiyat: kurOlcegi(EKSTRA_FIYATI, anlikKur(q, chatJid, now)),
      dilimler: carkDilimleri(anlikKur(q, chatJid, now), seviyeOku(chatJid)),
    }
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Çark durumu okunamadı', 'Could not read wheel status'))
    return null
  }
}

/**
 * Günün görevlerini okur, tamamlanıp ödülü alınmamışları öder. Bot kendiliğinden
 * mesaj atmadığı için ödül `.görev` yazılınca verilir.
 *
 * @returns {{ gorevler: object[], kazanilan: number } | null}
 */
export function gorevTopla({ chatJid, userJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    const gun = istanbulDay(new Date(now))

    return getDb().transaction(() => {
      let kazanilan = 0
      const kur = anlikKur(q, chatJid, now)

      const gorevler = gununGorevleri(gun).map((g) => {
        const odul = odulOlcegi(g.odul, kur, seviyeOku(chatJid))
        const satir = q.gorevOku.get(chatJid, userJid, g.anahtar)
        const bugun = satir?.day === gun
        const sayac = bugun ? satir.sayac : 0
        const tamam = sayac >= g.hedef
        const yeni = tamam && !satir.alindi

        if (yeni) {
          q.gorevAl.run(chatJid, userJid, g.anahtar)
          q.xpEkle.run({ chat: chatJid, user: userJid, xp: odul, at: now })
          sezonPuani(q, chatJid, userJid, g.odul, now)
          kazanilan += odul
        }

        return { ...g, taban: g.odul, odul, sayac: Math.min(sayac, g.hedef), tamam, yeni }
      })

      return { gorevler, kazanilan }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Görevler okunamadı', 'Could not read quests'))
    return null
  }
}

/** Kişinin unvanı ve kalkanının bitişi (kalkan yoksa 0). */
export function marketDurumu(chatJid, userJid, now = Date.now()) {
  try {
    const q = hazirla()
    const satir = q?.marketOku.get(chatJid, userJid)
    return {
      unvan: satir?.unvan ?? null,
      kalkan: satir?.kalkan_until > now ? satir.kalkan_until : 0,
    }
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Market durumu okunamadı', 'Could not read shop status'))
    return { unvan: null, kalkan: 0 }
  }
}

/** Bonusu çark satırına yazar, çark hakkına dokunmaz; çağıran transaction içindedir. */
function bonusYaz(q, chatJid, userJid, yuzde, now) {
  const cark = q.carkOku.get(chatJid, userJid)
  const bonus = yeniBonus(cark, yuzde, now)
  q.carkYaz.run({
    chat: chatJid,
    user: userJid,
    pencere: cark?.window_start ?? 0,
    cevirme: cark?.spins ?? 0,
    yuzde: bonus.yuzde,
    bitis: bonus.bitis,
  })
  return bonus
}

/** Fazladan çark hakkı: harcanan sayı eksiye iner. Pencere kapalıysa şimdi açılır, yoksa hakDurumu() eksiyi yok sayardı. */
function carkHakkiEkle(q, chatJid, userJid, adet, now) {
  const cark = q.carkOku.get(chatJid, userJid)
  const acik = hakDurumu(cark, now, ayarDeger('carkUcretsiz', now, chatJid)).yenilenme !== null
  const bonus = aktifBonus(cark, now)
  q.carkYaz.run({
    chat: chatJid,
    user: userJid,
    pencere: acik ? cark.window_start : now,
    cevirme: (acik ? cark.spins : 0) - adet,
    yuzde: bonus?.yuzde ?? 0,
    bitis: bonus?.bitis ?? 0,
  })
}

/** Harcanan hak sayısı eksiye inerek fazladan hak olur. */
function soygunHakkiEkle(q, chatJid, userJid, adet, now) {
  const gun = istanbulDay(new Date(now))
  const soygun = q.soygunOku.get(chatJid, userJid)
  q.soygunYaz.run({
    chat: chatJid,
    user: userJid,
    gun,
    deneme: (soygun?.day === gun ? soygun.deneme : 0) - adet,
    korunma: soygun?.korunma_until ?? 0,
  })
}

/**
 * Ürün satın alır; ücret ve etkisi tek transaction'dadır.
 *
 * @returns {{ yetersiz: true, xp: number } | { zatenVar: true }
 *   | { xp: number, kalkan: number, bonus: object | null } | null}
 */
export function marketAl({ chatJid, userJid, urun, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const xp = q.oku.get(chatJid, userJid)?.xp ?? 0
      const market = q.marketOku.get(chatJid, userJid)
      let unvan = market?.unvan ?? null
      let kalkan = market?.kalkan_until ?? 0

      if (urun.tur === 'unvan' && unvan === urun.unvan) return { zatenVar: true }
      const fiyat = olayUygula(piyasaOlayi(chatJid, now), 'market', marketKatli(kurOlcegi(urun.fiyat, anlikKur(q, chatJid, now)), chatJid))
      if (fiyat > xp) return { yetersiz: true, xp, fiyat }

      q.xpAktar.run({ chat: chatJid, user: userJid, xp: -fiyat })

      let bonus = null
      if (urun.tur === 'bonus') {
        bonus = bonusYaz(q, chatJid, userJid, urun.bonus, now)
      } else {
        if (urun.tur === 'unvan') unvan = urun.unvan
        if (urun.tur === 'kalkan') kalkan = Math.max(kalkan, now) + KALKAN_SURESI_MS
        q.marketYaz.run({ chat: chatJid, user: userJid, unvan, kalkan })
      }

      return { xp: xp - fiyat, kalkan, bonus }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Market satışı yazılamadı', 'Could not write shop sale'))
    return null
  }
}

/**
 * Random key açar; ücret, çekiliş ve ödül tek transaction'dadır. Kumar karnesine
 * yazılmaz: ödül XP olmayabilir, net kazanç hesabı anlamsız kalırdı.
 *
 * Kişinin unvanı varsa çıkan unvan yazılmaz, yerine `yedekXp` verilir: 25.000 XP'lik
 * Kral unvanı şansla gelen bir unvanla ezilmesin.
 *
 * @param {() => object} cek  ödülü seçer, ancak XP yetiyorsa çağrılır
 * @param {string} [vitrinHafta]  verilirse `kasa.stok` ve kişi başı hak uygulanır
 * @returns {{ yetersiz: true, xp: number } | { tukendi: true } | { zatenAldin: true }
 *   | { odul: object, xp: number, yedekXp: number } | null}
 */
export function kasaAc({ chatJid, userJid, kasa, cek, vitrinHafta, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      if (vitrinHafta) {
        q.vitrinTemizle.run(chatJid, vitrinHafta)
        if (q.vitrinKisi.get(chatJid, vitrinHafta, userJid)) return { zatenAldin: true }
        if (q.vitrinSayi.get(chatJid, vitrinHafta).n >= kasa.stok) return { tukendi: true }
      }

      const kur = anlikKur(q, chatJid, now)
      const fiyat = kurOlcegi(kasa.fiyat, kur)
      const once = q.oku.get(chatJid, userJid)?.xp ?? 0
      if (fiyat > once) return { yetersiz: true, xp: once, fiyat }

      if (vitrinHafta) q.vitrinYaz.run(chatJid, vitrinHafta, userJid)

      const odul = odulOlcekle(cek(), kur)
      const market = q.marketOku.get(chatJid, userJid)
      const yedekXp = odul.unvan && market?.unvan ? odul.yedekXp : 0
      const fark = (odul.xp || 0) + yedekXp - fiyat
      q.xpAktar.run({ chat: chatJid, user: userJid, xp: fark })

      if (odul.bonus) bonusYaz(q, chatJid, userJid, odul.bonus, now)
      if (odul.kart) q.kartEkle.run({ chat: chatJid, user: userJid, no: odul.kart })

      if (odul.kalkanMs || (odul.unvan && !yedekXp)) {
        const kalkan = market?.kalkan_until ?? 0
        q.marketYaz.run({
          chat: chatJid,
          user: userJid,
          unvan: market?.unvan ?? odul.unvan ?? null,
          kalkan: odul.kalkanMs ? Math.max(kalkan, now) + odul.kalkanMs : kalkan,
        })
      }

      // Harcanan hak sayısı eksiye inerek fazladan hak olur. Pencere kapalıysa
      // şimdi açılır, yoksa hakDurumu() eksi sayıyı görmezden gelirdi.
      if (odul.carkHakki) carkHakkiEkle(q, chatJid, userJid, odul.carkHakki, now)

      if (odul.soygunHakki) soygunHakkiEkle(q, chatJid, userJid, odul.soygunHakki, now)

      return { odul, xp: once + fark, yedekXp }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Key açılamadı', 'Could not open key'))
    return null
  }
}

/**
 * Birinin başına ödül koyar. Kesinti yanar, kalanı hedefin ödülüne eklenir.
 *
 * @returns {{ yetersiz: true, xp: number } | { havuz: number, kesinti: number, xp: number } | null}
 */
export function odulKoy({ chatJid, koyan, hedef, miktar }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const xp = q.oku.get(chatJid, koyan)?.xp ?? 0
      if (miktar > xp) return { yetersiz: true, xp }

      const kesinti = Math.floor((miktar * ODUL_KESINTI_YUZDESI) / 100)
      q.xpAktar.run({ chat: chatJid, user: koyan, xp: -miktar })
      q.odulEkle.run({ chat: chatJid, user: hedef, xp: miktar - kesinti })

      return { havuz: q.odulOku.get(chatJid, hedef).xp, kesinti, xp: xp - miktar }
    })()
  } catch (err) {
    logger.error({ err, chatJid, koyan, hedef }, t('Ödül koyulamadı', 'Could not place bounty'))
    return null
  }
}

/** En yüksek ödüllü 10 kişi. */
export function odulListesi(chatJid) {
  try {
    return hazirla()?.odulListe.all(chatJid) ?? []
  } catch (err) {
    logger.error({ err, chatJid }, t('Ödüller okunamadı', 'Could not read bounties'))
    return []
  }
}

/** Fiyatları şimdiki adıma getirir; çağıran transaction içindedir. */
function borsaGuncelle(q, chatJid, now, rnd) {
  const simdi = Math.floor(now / ADIM_MS)

  const hisseler = HISSELER.map((hisse) => {
    const satir = q.borsaOku.get(chatJid, hisse.kod)
    return {
      ...hisse,
      fiyat: satir?.fiyat ?? BASLANGIC_FIYATI,
      onceki: satir?.onceki ?? BASLANGIC_FIYATI,
      adim: satir?.adim ?? simdi,
      haber: satir?.haber ?? '',
      haberAdim: satir?.haber_adim ?? 0,
    }
  })

  // Adımlar dışta döner: ortak piyasa hareketi o adımda bütün hisseleri birlikte itmeli.
  const ilk = Math.max(Math.min(...hisseler.map((h) => h.adim)) + 1, simdi - AZAMI_ADIM + 1)
  for (let adim = ilk; adim <= simdi; adim += 1) {
    const { carpan } = piyasaHavasi(chatJid, adim)
    const piyasa = piyasaAdimi(rnd)

    for (const h of hisseler) {
      if (h.adim >= adim) continue

      const sonuc = fiyatAdimi(h.fiyat, h, { carpan, piyasa }, rnd)
      h.onceki = h.fiyat
      h.fiyat = sonuc.fiyat
      if (sonuc.haber) Object.assign(h, { haber: sonuc.haber, haberAdim: adim })

      if (h.fiyat < IFLAS_FIYATI) {
        q.portfoyBatir.run(chatJid, h.kod)
        Object.assign(h, {
          fiyat: BASLANGIC_FIYATI, onceki: BASLANGIC_FIYATI, haber: t(`${h.ad} battı`, `${h.ad} went bust`), haberAdim: adim,
        })
      }

      if (adim % SAATTEKI_ADIM === 0) {
        q.borsaGecmisYaz.run({ chat: chatJid, hisse: h.kod, saat: adim / SAATTEKI_ADIM, fiyat: h.fiyat })
      }
    }
  }
  q.borsaGecmisSil.run(chatJid, Math.floor(simdi / SAATTEKI_ADIM) - GECMIS_SAATI)

  for (const h of hisseler) {
    q.borsaYaz.run({
      chat: chatJid, hisse: h.kod, fiyat: h.fiyat, onceki: h.onceki, adim: simdi, haber: h.haber, haberAdim: h.haberAdim,
    })
  }
  return hisseler
}

/**
 * Fiyatlar ve kişinin portföyü (.borsa).
 *
 * @returns {{ hisseler: object[], xp: number, hava: string, haberler: string[],
 *   portfoy: { kod: string, ad: string, deger: number, maliyet: number }[] } | null}
 */
export function borsaDurumu({ chatJid, userJid, now = Date.now(), rnd }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const hisseler = borsaGuncelle(q, chatJid, now, rnd)
      const portfoy = hisseler.flatMap((h) => {
        const p = q.portfoyOku.get(chatJid, userJid, h.kod)
        return p ? [{ kod: h.kod, ad: h.ad, deger: Math.floor(p.adet * h.fiyat), maliyet: p.maliyet }] : []
      })
      const simdi = Math.floor(now / ADIM_MS)
      const haberler = hisseler
        .filter((h) => h.haber && simdi - h.haberAdim < HABER_OMRU)
        .sort((a, b) => b.haberAdim - a.haberAdim)
        .slice(0, 3)
        .map((h) => h.haber)
      return {
        hisseler, portfoy, haberler,
        hava: piyasaHavasi(chatJid, simdi).ad,
        xp: q.oku.get(chatJid, userJid)?.xp ?? 0,
      }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Borsa okunamadı', 'Could not read stock market'))
    return null
  }
}

/** @returns {{ yetersiz: true, xp: number } | { fiyat: number, komisyon: number, xp: number } | null} */
export function borsaAl({ chatJid, userJid, hisse, miktar, now = Date.now(), rnd }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const xp = q.oku.get(chatJid, userJid)?.xp ?? 0
      if (miktar > xp) return { yetersiz: true, xp }

      const { fiyat } = borsaGuncelle(q, chatJid, now, rnd).find((h) => h.kod === hisse.kod)
      const kesinti = komisyon(miktar)
      const p = q.portfoyOku.get(chatJid, userJid, hisse.kod)

      q.xpAktar.run({ chat: chatJid, user: userJid, xp: -miktar })
      botaYaz(q, chatJid, userJid, -kesinti)
      q.portfoyYaz.run({
        chat: chatJid,
        user: userJid,
        hisse: hisse.kod,
        adet: (p?.adet ?? 0) + (miktar - kesinti) / fiyat,
        maliyet: (p?.maliyet ?? 0) + miktar,
      })

      return { fiyat, komisyon: kesinti, xp: xp - miktar }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Hisse alınamadı', 'Could not buy stock'))
    return null
  }
}

/**
 * Payın `miktar` XP'lik kısmını satar; `miktar` null ise tamamını.
 *
 * @returns {{ yok: true } | { yetersiz: true, deger: number }
 *   | { satilan: number, komisyon: number, kar: number, xp: number } | null}
 */
export function borsaSat({ chatJid, userJid, hisse, miktar = null, now = Date.now(), rnd }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const { fiyat } = borsaGuncelle(q, chatJid, now, rnd).find((h) => h.kod === hisse.kod)
      const p = q.portfoyOku.get(chatJid, userJid, hisse.kod)
      if (!p) return { yok: true }

      const deger = Math.floor(p.adet * fiyat)
      const satilan = miktar ?? deger
      if (satilan > deger) return { yetersiz: true, deger }

      const hepsi = miktar === null || satilan === deger
      const oran = hepsi ? 1 : satilan / deger
      const kesinti = komisyon(satilan)
      const payMaliyet = hepsi ? p.maliyet : Math.round(p.maliyet * oran)

      if (hepsi) q.portfoySil.run(chatJid, userJid, hisse.kod)
      else {
        q.portfoyYaz.run({
          chat: chatJid,
          user: userJid,
          hisse: hisse.kod,
          adet: p.adet * (1 - oran),
          maliyet: p.maliyet - payMaliyet,
        })
      }
      q.xpAktar.run({ chat: chatJid, user: userJid, xp: satilan - kesinti })
      botaYaz(q, chatJid, userJid, -kesinti)

      return {
        satilan,
        komisyon: kesinti,
        kar: satilan - kesinti - payMaliyet,
        xp: q.oku.get(chatJid, userJid).xp,
      }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Hisse satılamadı', 'Could not sell stock'))
    return null
  }
}

/** Vitrinde kalan stok. */
export function vitrinKalan(chatJid, hafta, stok) {
  try {
    const n = hazirla()?.vitrinSayi.get(chatJid, hafta).n ?? 0
    return Math.max(0, stok - n)
  } catch (err) {
    logger.error({ err, chatJid }, t('Vitrin okunamadı', 'Could not read showcase'))
    return 0
  }
}

/** @returns {{ no: number, adet: number }[]} */
export function kartlariOku(chatJid, userJid) {
  try {
    return hazirla()?.kartOku.all(chatJid, userJid) ?? []
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Kartlar okunamadı', 'Could not read cards'))
    return []
  }
}

/** @returns {{ yok: true } | { verildi: true } | null} */
export function kartVer({ chatJid, kaynak, hedef, no }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      if (!q.kartAzalt.run(chatJid, kaynak, no).changes) return { yok: true }
      q.kartEkle.run({ chat: chatJid, user: hedef, no })
      return { verildi: true }
    })()
  } catch (err) {
    logger.error({ err, chatJid, kaynak, hedef }, t('Kart verilemedi', 'Could not give card'))
    return null
  }
}

/**
 * Set ödülünün bugünkü XP'si. Key fiyatı gibi kurla doğrusal büyür: kartın değeri key beklentisine
 * girdiği için (test/ekonomi.test.js) ikisi aynı oranda büyümeli.
 */
export function setOdulu(chatJid, set, now = Date.now()) {
  try {
    const q = hazirla()
    return q ? kurOlcegi(set.odul, anlikKur(q, chatJid, now)) : set.odul
  } catch (err) {
    logger.error({ err, chatJid }, t('Set ödülü okunamadı', 'Could not read set reward'))
    return set.odul
  }
}

/**
 * Setin her kartından birer tane harcayıp ödülü verir.
 *
 * @returns {{ eksik: object[] } | { xp: number } | null}
 */
export function setTamamla({ chatJid, userJid, set }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const sahip = new Set(q.kartOku.all(chatJid, userJid).map((k) => k.no))
      const eksik = set.kartlar.filter((k) => !sahip.has(k.no))
      if (eksik.length) return { eksik }

      for (const k of set.kartlar) q.kartAzalt.run(chatJid, userJid, k.no)
      const odul = kurOlcegi(set.odul, anlikKur(q, chatJid, Date.now()))
      q.xpAktar.run({ chat: chatJid, user: userJid, xp: odul })
      return { odul, xp: q.oku.get(chatJid, userJid).xp }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Set tamamlanamadı', 'Could not complete set'))
    return null
  }
}

/**
 * Soygun denemesi. Engeller (hak, kalkan, korunma, bakiye) denemeyi yakmaz.
 * Başarıda kurbanın payı ve başındaki `.ödül` hırsıza geçer, kurban korunur;
 * başarısızlıkta hırsız kendi payını kurbana öder.
 *
 * @param {() => boolean} sans  soygun başarılı mı
 * @returns {{ engel: string, bitis?: number }
 *   | { basarili: boolean, miktar: number, odul: number, hirsizXp: number, kurbanXp: number }
 *   | null}  `engel`: hak | kalkan | korunma | kurban-fakir | hirsiz-fakir
 */
function kurbanEngeli({ kalkan, korunma, kurbanXp, baslik, now }) {
  if (kalkan > now) return { engel: 'kalkan', bitis: kalkan }
  if (korunma > now) return { engel: 'korunma', bitis: korunma }
  // Eksideki kişiden alınacak bir şey yok, ödülü olsa da soyulamaz.
  if (kurbanXp < 0) return { engel: 'kurban-fakir' }
  // Başında ödül olan fakir kişi de soyulabilir, yoksa o ödül hiç alınamazdı.
  if (kurbanXp < MIN_KURBAN_XP && !baslik) return { engel: 'kurban-fakir' }
  return null
}

export function soygunYap({ chatJid, hirsiz, kurban, sans, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    const gun = istanbulDay(new Date(now))

    return getDb().transaction(() => {
      const h = q.soygunOku.get(chatJid, hirsiz)
      const k = q.soygunOku.get(chatJid, kurban)
      const deneme = h?.day === gun ? h.deneme : 0
      const kalkan = q.marketOku.get(chatJid, kurban)?.kalkan_until ?? 0
      const hirsizXp = q.oku.get(chatJid, hirsiz)?.xp ?? 0
      const kurbanXp = q.oku.get(chatJid, kurban)?.xp ?? 0
      const baslik = q.odulOku.get(chatJid, kurban)?.xp ?? 0

      if (deneme >= ayarDeger('soygunGunluk', now, chatJid)) return { engel: 'hak' }
      const engel = kurbanEngeli({ kalkan, korunma: k?.korunma_until ?? 0, kurbanXp, baslik, now })
      if (engel) return engel
      if (hirsizXp < MIN_HIRSIZ_XP) return { engel: 'hirsiz-fakir' }

      const basarili = sans()
      const miktar = soygunPayi(basarili ? kurbanXp : hirsizXp)
      const yon = basarili ? miktar : -miktar

      q.xpAktar.run({ chat: chatJid, user: hirsiz, xp: yon })
      q.xpAktar.run({ chat: chatJid, user: kurban, xp: -yon })
      q.soygunYaz.run({
        chat: chatJid, user: hirsiz, gun, deneme: deneme + 1, korunma: h?.korunma_until ?? 0,
      })
      const odul = basarili ? baslik : 0
      if (basarili) {
        q.soygunYaz.run({
          chat: chatJid, user: kurban, gun: k?.day ?? '', deneme: k?.deneme ?? 0, korunma: now + ayarMs('soygunKorunmaSaat', now, chatJid),
        })
      }
      if (odul) {
        q.xpAktar.run({ chat: chatJid, user: hirsiz, xp: odul })
        q.odulSil.run(chatJid, kurban)
      }
      gorevIlerlet(q, chatJid, hirsiz, 'soygun', now)

      const hapis = basarili ? null : {
        bitis: now + HAPIS_SAATI * SAAT_MS,
        kefalet: kefaletTutari(hirsizXp + yon + faizIsle(q, chatJid, hirsiz, now).hesap.bakiye),
      }
      if (hapis) q.hapisYaz.run({ chat: chatJid, user: hirsiz, ...hapis })
      const kasa = basarili ? kasaDusur(chatJid, hirsiz, 'soygun', now) : null

      return { basarili, miktar, odul, ...(hapis && { hapis }), ...(kasa && { kasa }), hirsizXp: hirsizXp + yon + odul, kurbanXp: kurbanXp - yon }
    })()
  } catch (err) {
    logger.error({ err, chatJid, hirsiz, kurban }, t('Soygun yazılamadı', 'Could not write robbery'))
    return null
  }
}

/**
 * Toplu soygun: her kurban için ayrı zar atılır. Hak coinle alındığı için yakalanmanın
 * cezası yoktur, günlük soygun hakkı da harcanmaz. Kalkan ve korunma yine geçerlidir.
 * Soyulacak kimse yoksa hak yanmaz.
 *
 * @returns {{ hakYok: true } | { hedefYok: true }
 *   | { soyulanlar: { jid: string, miktar: number, odul: number }[], kacanlar: string[], toplam: number, xp: number } | null}
 */
export function topluSoygun({ chatJid, hirsiz, kurbanlar, sans, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const coin = q.coinOku.get(chatJid, hirsiz)
      if (!coin?.toplu_hak) return { hakYok: true }

      const hedefler = kurbanlar.filter((jid) => !kurbanEngeli({
        kalkan: q.marketOku.get(chatJid, jid)?.kalkan_until ?? 0,
        korunma: q.soygunOku.get(chatJid, jid)?.korunma_until ?? 0,
        kurbanXp: q.oku.get(chatJid, jid)?.xp ?? 0,
        baslik: q.odulOku.get(chatJid, jid)?.xp ?? 0,
        now,
      }))
      if (!hedefler.length) return { hedefYok: true }

      const soyulanlar = []
      const kacanlar = []
      for (const jid of hedefler) {
        if (!sans()) {
          kacanlar.push(jid)
          continue
        }
        const miktar = soygunPayi(q.oku.get(chatJid, jid)?.xp ?? 0)
        const odul = q.odulOku.get(chatJid, jid)?.xp ?? 0
        const k = q.soygunOku.get(chatJid, jid)
        q.xpAktar.run({ chat: chatJid, user: hirsiz, xp: miktar + odul })
        q.xpAktar.run({ chat: chatJid, user: jid, xp: -miktar })
        q.soygunYaz.run({
          chat: chatJid, user: jid, gun: k?.day ?? '', deneme: k?.deneme ?? 0, korunma: now + ayarMs('soygunKorunmaSaat', now, chatJid),
        })
        if (odul) q.odulSil.run(chatJid, jid)
        soyulanlar.push({ jid, miktar, odul })
      }

      q.coinYaz.run({ chat: chatJid, user: hirsiz, bakiye: coin.bakiye, toplu: coin.toplu_hak - 1 })
      gorevIlerlet(q, chatJid, hirsiz, 'soygun', now)

      return {
        soyulanlar,
        kacanlar,
        toplam: soyulanlar.reduce((t, s) => t + s.miktar + s.odul, 0),
        xp: q.oku.get(chatJid, hirsiz)?.xp ?? 0,
      }
    })()
  } catch (err) {
    logger.error({ err, chatJid, hirsiz }, t('Toplu soygun yazılamadı', 'Could not write mass robbery'))
    return null
  }
}

export function coinDurumu(chatJid, userJid) {
  try {
    const satir = hazirla()?.coinOku.get(chatJid, userJid)
    return { bakiye: satir?.bakiye ?? 0, topluHak: satir?.toplu_hak ?? 0 }
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Coin durumu okunamadı', 'Could not read coin status'))
    return { bakiye: 0, topluHak: 0 }
  }
}

/**
 * Üyelerin parası: artı cüzdanlar, bankalar ve çete kasaları. Bot hariçtir, kasa kendi faiziyle büyür.
 * Banka faizi yazılmadan hesaplanır: işlenmemiş faizi olan kişi önce ucuza coin alıp sonra
 * `.banka` yazarak kuru sıçratamasın.
 */
function paraArzi(q, chatJid, now) {
  const haric = botJid ?? ''
  const saat = Math.floor(now / SAAT_MS)
  const oran = bankaFaizi(q, chatJid)
  const banka = q.arzBanka.all(chatJid, haric).reduce((t, h) => {
    const { faiz } = h.faiz_saat
      ? faizIslet(h.bakiye, h.bekleyen, saat - h.faiz_saat, h.faiz_artik, oran)
      : { faiz: 0 }
    return t + h.bakiye + faiz
  }, 0)
  // Suly piyasaya sayılmaz (Faz 87): XP fiyatı kurla büyüdüğü için sayılınca kur kendini besliyordu
  // (kur → Suly değeri → piyasa → kur); gruptaki Suly 100 × REFERANS_KUR / dolar fiyatını geçince her gün katlanıyordu.
  return q.arzCuzdan.get(chatJid, haric).t + banka + q.arzCete.get(chatJid).t + q.arzYatirim.get(chatJid).t + q.arzOffshore.get(chatJid).t
}

/**
 * Suly'nin satış ve değerleme kuru: coin bozdurması gibi anlık kurla günün kurundan düşük olanı. Alış
 * `alisKuru`'dur (yüksek olanı). Böylece gün içinde kuru düşürüp ucuza alan ya da açılışta şişmiş kurdan
 * satan XP basamaz.
 */
function kriptoKuru(q, chatJid, now) {
  return bozdurmaKuru(q, chatJid, now)
}

/** Coin ve Suly alışı: anlık kurla günün kurundan yüksek olanı (bozdurmanın tersi). */
function alisKuru(q, chatJid, now) {
  return Math.max(anlikKur(q, chatJid, now), gununEkonomisi(q, chatJid, now).kur)
}

/**
 * Grubun ekonomi seviyesi (Faz 140): satır yoksa yeni gruptur ve `.env`'deki YENI_GRUP_SEVIYE'den (varsayılan 0)
 * başlar. Her reborn bir yükseltir (`rebornYap`), en çok SON_SEVIYE.
 */
function seviyeOku(chatJid) {
  const kayit = getDb().prepare('SELECT seviye FROM ekonomi_seviye WHERE chat_jid = ?').get(chatJid)
  const seviye = kayit?.seviye ?? (Number.parseInt(process.env.YENI_GRUP_SEVIYE ?? '', 10) || 0)
  return Math.min(Math.max(0, seviye), SON_SEVIYE)
}

/** Anlık kur piyasadaki paraya bakar. Maaş, kira ve vergi günün sabit kurunu kullanır. */
function anlikKur(q, chatJid, now) {
  return coinKuru(paraArzi(q, chatJid, now), seviyeOku(chatJid))
}

/**
 * Bozdurma, anlık kurla günün kurundan düşük olanıdır: kredi çekip kuru şişiren kişi
 * coinini aynı gün şişmiş kurdan bozup XP basamasın.
 */
function bozdurmaKuru(q, chatJid, now) {
  return Math.min(anlikKur(q, chatJid, now), gununEkonomisi(q, chatJid, now).kur)
}

/** Günün kaydı: maaş, kira, vergi ve enflasyon gün içinde sabit kalsın. */
function gununEkonomisi(q, chatJid, now) {
  const gun = istanbulDay(new Date(now))
  const kayit = q.ekonomiOku.get(chatJid, gun)
  if (kayit) return kayit

  const arz = paraArzi(q, chatJid, now)
  const kur = coinKuru(arz, seviyeOku(chatJid))
  // Hazine de günün açılışında yazılır (Faz 93): yönetim panelinin grafiği okur, başka yer kullanmaz.
  q.ekonomiYaz.run(chatJid, gun, arz, kur, kasaToplami(q, chatJid, now))
  return { arz, kur, day: gun }
}

/** Piyasadaki anlık para (bot hariç), para tavanı denetimi için. @returns {number | null} */
export function piyasaParasi(chatJid, now = Date.now()) {
  try {
    const q = hazirla()
    return q ? paraArzi(q, chatJid, now) : null
  } catch (err) {
    logger.error({ err, chatJid }, t('Piyasadaki para okunamadı', 'Could not read the money supply'))
    return null
  }
}

/** @returns {{ anlik: number, arz: number, kur: number, gunKur: number, bozdurmaKur: number, kasa: number, kredi: { adet: number, toplam: number }, maas: number, dun: object | null, hafta: object | null, zenginler: object[] } | null} */
export function ekonomiDurumu({ chatJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const bugun = gununEkonomisi(q, chatJid, now)
      const gecmis = q.ekonomiGecmis.all(chatJid, istanbulDay(new Date(now)))
      return {
        anlik: paraArzi(q, chatJid, now),
        arz: bugun.arz,
        kur: anlikKur(q, chatJid, now),
        gunKur: bugun.kur,
        alisKur: alisKuru(q, chatJid, now),
        bozdurmaKur: bozdurmaKuru(q, chatJid, now),
        kasa: kasaToplami(q, chatJid, now),
        kredi: q.krediOzeti.get(chatJid),
        maas: q.maasOku.get(chatJid, istanbulDay(new Date(now)))?.toplam ?? 0,
        dun: gecmis[0] ?? null,
        hafta: gecmis.at(-1) ?? null,
        zenginler: q.zenginler.all(now,chatJid, botJid ?? ''),
        // Suly: son işlem fiyatı (dolar), XP fiyatının kuru ve üyelerin elindeki toplam (bot hariç).
        suly: { usd: q.kriptoFiyatOku.get(SULY.sembol)?.usd ?? 0, kur: kriptoKuru(q, chatJid, now), birim: q.arzKripto.get(chatJid, botJid ?? '').t },
      }
    })()
  } catch (err) {
    logger.error({ err, chatJid }, t('Ekonomi durumu okunamadı', 'Could not read economy status'))
    return null
  }
}

/**
 * XP ile günün kurundan coin alır, ödenen XP yanar. Açık krediyle alınamaz: coin borç
 * tahsilatına girmediği için kredi parası coine çevrilip borçtan kaçılırdı. `xpButce` verilirse adet o
 * XP'nin aldığı en çok tam coindir (coin küsuratlı olmaz), artan XP cüzdanda kalır.
 *
 * @returns {{ kredili: true } | { azXp: true, kur: number } | { yetersiz: true, xp: number, ucret: number }
 *   | { bakiye: number, adet: number, xp: number, ucret: number } | null}
 */
export function coinAl({ chatJid, userJid, adet, xpButce, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      if (q.krediOku.get(chatJid, userJid)) return { kredili: true }

      const xp = q.oku.get(chatJid, userJid)?.xp ?? 0
      // Alış günün kurunun altına inmez: kuru gün içinde düşürüp ucuz coin alan, bozdurmada açılış kurundan satamasın.
      const kur = alisKuru(q, chatJid, now)
      if (xpButce !== undefined) {
        adet = Math.floor(xpButce / kur)
        if (adet < 1) return { azXp: true, kur }
      }
      const ucret = adet * kur
      if (ucret > xp) return { yetersiz: true, xp, ucret }

      const coin = q.coinOku.get(chatJid, userJid)
      const bakiye = (coin?.bakiye ?? 0) + adet
      q.xpAktar.run({ chat: chatJid, user: userJid, xp: -ucret })
      q.coinYaz.run({ chat: chatJid, user: userJid, bakiye, toplu: coin?.toplu_hak ?? 0 })

      return { bakiye, adet, xp: xp - ucret, ucret }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Coin satışı yazılamadı', 'Could not write coin sale'))
    return null
  }
}

/**
 * Coini başka üyeye aktarır, toplam coin değişmez. Borçlu (kredi ya da eksi cüzdan) devredemez:
 * coin tahsilata ve hacze girmediği için arkadaşa aktarılıp iflasla borçtan kaçılırdı.
 *
 * @returns {{ borclu: true } | { yetersiz: true, bakiye: number } | { kaynakBakiye: number, hedefBakiye: number } | null}
 */
export function coinDevret({ chatJid, kaynak, hedef, adet, sahipDevri = false, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    kaynak = hesapKimligi(kaynak)
    hedef = hesapKimligi(hedef)

    return getDb().transaction(() => {
      if (!sahipDevri && borcluMu(q, chatJid, kaynak, now)) return { borclu: true }
      const ambargo = !sahipDevri && ambargoBitisi(q, chatJid, kaynak, now)
      if (ambargo) return { ambargo }

      const k = q.coinOku.get(chatJid, kaynak)
      const eldeki = k?.bakiye ?? 0
      if (adet <= 0 || adet > eldeki) return { yetersiz: true, bakiye: eldeki }

      const h = q.coinOku.get(chatJid, hedef)
      const hedefBakiye = (h?.bakiye ?? 0) + adet
      q.coinYaz.run({ chat: chatJid, user: kaynak, bakiye: eldeki - adet, toplu: k.toplu_hak })
      q.coinYaz.run({ chat: chatJid, user: hedef, bakiye: hedefBakiye, toplu: h?.toplu_hak ?? 0 })
      return { kaynakBakiye: eldeki - adet, hedefBakiye }
    })()
  } catch (err) {
    logger.error({ err, chatJid, kaynak, hedef }, t('Coin devredilemedi', 'Could not transfer coins'))
    return null
  }
}

/**
 * Sahibin elle coin vermesi ya da alması (.coinver). Bakiye sıfırın altına inmez.
 * @returns {{ once: number, bakiye: number } | null}
 */
export function coinAyarla({ chatJid, userJid, adet }) {
  try {
    const q = hazirla()
    if (!q) return null

    userJid = hesapKimligi(userJid)

    return getDb().transaction(() => {
      const coin = q.coinOku.get(chatJid, userJid)
      const once = coin?.bakiye ?? 0
      const bakiye = Math.max(0, once + adet)
      if (bakiye !== once) q.coinYaz.run({ chat: chatJid, user: userJid, bakiye, toplu: coin?.toplu_hak ?? 0 })
      return { once, bakiye }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Elle coin yazılamadı', 'Could not write manual coins'))
    return null
  }
}

/** @returns {{ yetersiz: true, bakiye: number } | { bakiye: number, xp: number, kazanc: number } | null} */
export function coinSat({ chatJid, userJid, adet, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const coin = q.coinOku.get(chatJid, userJid)
      const eldeki = coin?.bakiye ?? 0
      if (adet > eldeki) return { yetersiz: true, bakiye: eldeki }

      const kazanc = bozdurmaDegeri(adet, bozdurmaKuru(q, chatJid, now))
      q.coinYaz.run({ chat: chatJid, user: userJid, bakiye: eldeki - adet, toplu: coin.toplu_hak })
      q.xpAktar.run({ chat: chatJid, user: userJid, xp: kazanc })

      return { bakiye: eldeki - adet, xp: (q.oku.get(chatJid, userJid)?.xp ?? 0), kazanc }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Coin bozdurulamadı', 'Could not cash out coins'))
    return null
  }
}

/** @returns {number} sigortanın bitişi (ms); yoksa 0. */
export function sigortaBitisi(chatJid, userJid, now = Date.now()) {
  try {
    const bitis = hazirla()?.sigortaOku.get(chatJid, userJid)?.bitis ?? 0
    return bitis > now ? bitis : 0
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Sigorta okunamadı', 'Could not read insurance'))
    return 0
  }
}

/** Geçen saatlerin kirasını `bekleyen`e işler; çağıran transaction içindedir. */
function kiraIsle(q, chatJid, userJid, satir, mulk, now, kat = coinFiyatKati(q, chatJid), yaz = true) {
  const saat = Math.floor(now / SAAT_MS)
  const { kur } = gununEkonomisi(q, chatJid, now)
  // Bakımı ödenmeyen büyük mülkün kirası bakımın bittiği saatte durur, saat yine ilerler: geçen saatler yanar (Faz 109).
  const son = bakimli(mulk) && userJid !== botJid ? Math.min(saat, Math.floor(bakimBitisi(chatJid, userJid) / SAAT_MS)) : saat
  const kira = mulk.kiraYuzde ? kiraHesapla(mulk, satir.adet, son - satir.kira_saat, kur, mulkAnlik(mulk, kat, chatJid)) : 0
  const bekleyen = satir.bekleyen + gelirAktar(q,chatJid,userJid,'tapuvirusu',now,olayUygula(piyasaOlayi(chatJid, now), 'kira', kira),mulk.kod,yaz)
  return { adet: satir.adet, saat, bekleyen }
}

function mulkKaydet(q, chatJid, userJid, kod, { adet, saat, bekleyen }) {
  if (adet > 0) q.mulkYaz.run({ chat: chatJid, user: userJid, kod, adet, saat, bekleyen })
  else q.mulkSil.run(chatJid, userJid, kod)
}

/**
 * Mülkü sahibinden alıp hedefe verir. Son tanesi giderse birikmiş kira eski sahibine ödenir, yeni
 * sahip kirayı bu andan biriktirir. Çağıran transaction içindedir, adedi denetlemiştir.
 */
function mulkTasi(q, chatJid, kaynak, hedef, satir, mulk, adet, now) {
  const durum = kiraIsle(q, chatJid, kaynak, satir, mulk, now)
  const kira = durum.adet === adet ? durum.bekleyen : 0
  if (kira) {
    q.xpAktar.run({ chat: chatJid, user: kaynak, xp: kira })
    hazinedenOde(q, chatJid, kaynak, kira, now)
  }
  mulkKaydet(q, chatJid, kaynak, mulk.kod, { ...durum, adet: durum.adet - adet })

  const hedefSatir = q.mulkOku.get(chatJid, hedef, mulk.kod)
  const hedefDurum = hedefSatir
    ? kiraIsle(q, chatJid, hedef, hedefSatir, mulk, now)
    : { adet: 0, saat: Math.floor(now / SAAT_MS), bekleyen: 0 }
  mulkKaydet(q, chatJid, hedef, mulk.kod, { ...hedefDurum, adet: hedefDurum.adet + adet })

  return { kaynakAdet: durum.adet - adet, hedefAdet: hedefDurum.adet + adet, kira }
}

/**
 * Coinle satılan her şeyin o andaki fiyat katı (Faz 110): en zengin üyelerin coin serveti (coin + mülklerin taban
 * coin fiyatı, bot hariç). Saklanmaz. Kat taban fiyatla hesaplanır: anlık değerle hesaplansaydı mülk katı, kat da mülkü büyütürdü.
 */
function coinFiyatKati(q, chatJid) {
  const servet = new Map()
  const ekle = (jid, n) => { if (!botKimlikleri.has(jid) && jid !== botJid) servet.set(jid, (servet.get(jid) ?? 0) + n) }
  for (const r of q.coinGrup.all(chatJid)) ekle(r.user_jid, r.bakiye)
  for (const r of q.mulkGrup.all(chatJid)) {
    const mulk = MULKLER.find((m) => m.kod === r.kod)
    if (mulk) ekle(r.user_jid, r.adet * mulk.fiyat)
  }
  return coinKati([...servet.values()])
}

/** Coin fiyat katı; komutlar ve panel fiyat yazarken okur. */
export function coinFiyatKatiOku(chatJid) {
  try {
    const q = hazirla()
    return q ? coinFiyatKati(q, chatJid) : 1
  } catch (err) {
    logger.error({ err, chatJid }, t('Coin fiyat katı okunamadı', 'Could not read coin price multiplier'))
    return 1
  }
}

/** @returns {{ yetersiz: true, bakiye: number } | { bakiye: number, adet: number } | null} */
export function mulkAl({ chatJid, userJid, mulk, now = Date.now() }) {
  siberZaman(chatJid, now)
  try {
    const q = hazirla()
    if (!q) return null

    if (mulk.efsane) return { satilmaz: true }

    return getDb().transaction(() => {
      const coin = q.coinOku.get(chatJid, userJid)
      const eldeki = coin?.bakiye ?? 0
      const fiyat = katliCoin(mulkTaban(mulk.fiyat, chatJid), coinFiyatKati(q, chatJid))
      if (fiyat > eldeki) return { yetersiz: true, bakiye: eldeki, fiyat }

      if (bakimli(mulk)) bakimIlkGun(q, chatJid, userJid, now)
      const satir = q.mulkOku.get(chatJid, userJid, mulk.kod)
      const durum = satir
        ? kiraIsle(q, chatJid, userJid, satir, mulk, now)
        : { adet: 0, saat: Math.floor(now / SAAT_MS), bekleyen: 0 }
      const adet = durum.adet + 1

      q.coinYaz.run({ chat: chatJid, user: userJid, bakiye: eldeki - fiyat, toplu: coin.toplu_hak })
      mulkKaydet(q, chatJid, userJid, mulk.kod, { ...durum, adet })

      return { bakiye: eldeki - fiyat, adet, fiyat }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Mülk alınamadı', 'Could not buy property'))
    return null
  }
}

/** Bir tane satar, birikmiş kira da ödenir. @returns {{ yok: true } | { kazanc: number, kira: number, xp: number } | null} */
export function mulkSat({ chatJid, userJid, mulk, now = Date.now() }) {
  siberZaman(chatJid, now)
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const satir = q.mulkOku.get(chatJid, userJid, mulk.kod)
      if (!satir) return { yok: true }

      const durum = kiraIsle(q, chatJid, userJid, satir, mulk, now)
      const kazanc = bozdurmaDegeri(mulkAnlik(mulk, coinFiyatKati(q, chatJid), chatJid), gununEkonomisi(q, chatJid, now).kur)
      mulkKaydet(q, chatJid, userJid, mulk.kod, { ...durum, adet: durum.adet - 1, bekleyen: 0 })
      q.xpAktar.run({ chat: chatJid, user: userJid, xp: kazanc + durum.bekleyen })
      hazinedenOde(q, chatJid, userJid, durum.bekleyen, now)

      return { kazanc, kira: durum.bekleyen, xp: q.oku.get(chatJid, userJid)?.xp ?? 0 }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Mülk satılamadı', 'Could not sell property'))
    return null
  }
}

/** @returns {{ kira: number, xp: number } | null} */
export function kiraTopla({ chatJid, userJid, now = Date.now() }) {
  siberZaman(chatJid, now)
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      let kira = 0
      for (const satir of q.mulkleriOku.all(chatJid, userJid)) {
        const mulk = MULKLER.find((m) => m.kod === satir.kod)
        if (!mulk) continue
        const durum = kiraIsle(q, chatJid, userJid, satir, mulk, now)
        kira += durum.bekleyen
        mulkKaydet(q, chatJid, userJid, mulk.kod, { ...durum, bekleyen: 0 })
      }
      if (kira) q.xpAktar.run({ chat: chatJid, user: userJid, xp: kira })
      hazinedenOde(q, chatJid, userJid, kira, now)
      return { kira, xp: q.oku.get(chatJid, userJid)?.xp ?? 0 }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Kira toplanamadı', 'Could not collect rent'))
    return null
  }
}

/** .mülk ve .profil için; kirayı yazmadan hesaplar. */
export function mulkDurumu({ chatJid, userJid, now = Date.now() }) {
  siberZaman(chatJid, now)
  try {
    const q = hazirla()
    if (!q) return []

    return getDb().transaction(() => q.mulkleriOku.all(chatJid, userJid).flatMap((satir) => {
      const mulk = MULKLER.find((m) => m.kod === satir.kod)
      if (!mulk) return []
      return [{ mulk, adet: satir.adet, kira: kiraIsle(q, chatJid, userJid, satir, mulk, now, undefined, false).bekleyen }]
    }))()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Mülk durumu okunamadı', 'Could not read property status'))
    return []
  }
}

/**
 * Mülkü başka üyeye verir. Birikmiş kira verende kalır: son tanesi giderse kira ona ödenir,
 * alan kirayı devir anından biriktirir. Borçlu veremez, yoksa mülk tahsilattan kaçırılırdı.
 *
 * @returns {{ borclu: true } | { yetersiz: true, adet: number } | { kaynakAdet: number, hedefAdet: number, kira: number } | null}
 */
export function mulkDevret({ chatJid, kaynak, hedef, mulk, adet = 1, now = Date.now() }) {
  siberZaman(chatJid, now)
  try {
    const q = hazirla()
    if (!q) return null

    kaynak = hesapKimligi(kaynak)
    hedef = hesapKimligi(hedef)

    return getDb().transaction(() => {
      if (borcluMu(q, chatJid, kaynak, now)) return { borclu: true }
      const ambargo = ambargoBitisi(q, chatJid, kaynak, now)
      if (ambargo) return { ambargo }

      const satir = q.mulkOku.get(chatJid, kaynak, mulk.kod)
      if (!satir || adet <= 0 || adet > satir.adet) return { yetersiz: true, adet: satir?.adet ?? 0 }

      return mulkTasi(q, chatJid, kaynak, hedef, satir, mulk, adet, now)
    })()
  } catch (err) {
    logger.error({ err, chatJid, kaynak, hedef }, t('Mülk devredilemedi', 'Could not transfer property'))
    return null
  }
}

/**
 * Sahibin mülke koyduğu haciz: bir tane silinir, geri satış değeri kasaya girer.
 * Birikmiş kira sahibinde kalır.
 *
 * @returns {{ kapali: true } | { yok: true } | { kasaya: number, kalan: number } | null}
 */
export function mulkHaciz({ chatJid, userJid, mulk, now = Date.now() }) {
  siberZaman(chatJid, now)
  try {
    const q = hazirla()
    if (!q) return null
    if (!botJid) return { kapali: true }

    return getDb().transaction(() => {
      const satir = q.mulkOku.get(chatJid, userJid, mulk.kod)
      if (!satir) return { yok: true }

      const durum = kiraIsle(q, chatJid, userJid, satir, mulk, now)
      const kasaya = bozdurmaDegeri(mulkAnlik(mulk, coinFiyatKati(q, chatJid), chatJid), gununEkonomisi(q, chatJid, now).kur)
      mulkKaydet(q, chatJid, userJid, mulk.kod, { ...durum, adet: durum.adet - 1 })
      // Son mülk gidince satır silinir, kira kaybolmasın.
      if (durum.adet === 1 && durum.bekleyen) q.xpAktar.run({ chat: chatJid, user: userJid, xp: durum.bekleyen })
      kasayaYatir(q, chatJid, kasaya, now)

      return { kasaya, kalan: durum.adet - 1 }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Mülk haczedilemedi', 'Could not seize property'))
    return null
  }
}

/**
 * Yükseltme: aynı mülkten `adet` tanesi konur, `yukseltmeSansi(adet)` olasılıkla tek bir efsanevi gelir, gelmezse
 * konanlar yanar (kimseye gitmez). Konanların birikmiş kirası sahibine ödenir, yoksa yanan mülkle giderdi.
 *
 * @returns {{ efsaneYok: true } | { yetersiz: true, adet: number } | { basarili: boolean, sans: number, kira: number,
 *   kalan: number, efsane: object, efsaneAdet: number } | null}
 */
export function mulkYukselt({ chatJid, userJid, mulk, adet = YUKSELTME_ADEDI, rnd = randomInt, now = Date.now() }) {
  siberZaman(chatJid, now)
  try {
    const q = hazirla()
    if (!q) return null
    const efsane = !mulk.efsane && efsaneviMulk(mulk)
    if (!efsane) return { efsaneYok: true }

    return getDb().transaction(() => {
      const satir = q.mulkOku.get(chatJid, userJid, mulk.kod)
      if (!satir || adet < 1 || adet > YUKSELTME_ADEDI || adet > satir.adet) return { yetersiz: true, adet: satir?.adet ?? 0 }

      const durum = kiraIsle(q, chatJid, userJid, satir, mulk, now)
      const kira = durum.bekleyen
      if (kira) {
        q.xpAktar.run({ chat: chatJid, user: userJid, xp: kira })
        hazinedenOde(q, chatJid, userJid, kira, now)
      }
      mulkKaydet(q, chatJid, userJid, mulk.kod, { ...durum, adet: durum.adet - adet, bekleyen: 0 })

      const sans = yukseltmeSansi(adet)
      const basarili = rnd(100) < sans
      const eskiEfsane = q.mulkOku.get(chatJid, userJid, efsane.kod)
      let efsaneAdet = eskiEfsane?.adet ?? 0
      if (basarili) {
        if (bakimli(efsane)) bakimIlkGun(q, chatJid, userJid, now)
        const e = eskiEfsane
          ? kiraIsle(q, chatJid, userJid, eskiEfsane, efsane, now)
          : { adet: 0, saat: Math.floor(now / SAAT_MS), bekleyen: 0 }
        efsaneAdet = e.adet + 1
        mulkKaydet(q, chatJid, userJid, efsane.kod, { ...e, adet: efsaneAdet })
      }
      return { basarili, sans, kira, kalan: durum.adet - adet, efsane, efsaneAdet }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Mülk yükseltilemedi', 'Could not upgrade property'))
    return null
  }
}

/**
 * Coin marketten ürün alır; ücret ve etkisi tek transaction'dadır.
 *
 * Gereksiz ürün (hapiste değilken af, tavana takılmamışken kumar affı) coin harcamaz: `{ gereksiz: true }`.
 *
 * @returns {{ zatenVar: true } | { gereksiz: true } | { yetersiz: true, bakiye: number } | { bakiye: number } | null}
 */
export function coinMarketAl({ chatJid, userJid, urun, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const coin = q.coinOku.get(chatJid, userJid)
      const market = q.marketOku.get(chatJid, userJid)
      const eldeki = coin?.bakiye ?? 0

      if (urun.topluHaciz || urun.sigortaDelici) return { satilmaz: true }
      if (urun.unvan && market?.unvan === urun.unvan) return { zatenVar: true }
      if (urun.hapisAf && !((q.hapisOku.get(chatJid, userJid)?.bitis ?? 0) > now)) return { gereksiz: true }
      const kumarGun = urun.kumarAf ? kumarGunDurumu(q, chatJid, userJid, now) : null
      if (kumarGun && !(kumarGun.net > 0 && kumarGun.net >= kumarGun.tavan)) return { gereksiz: true }
      const fiyat = katliCoin(coinMarketTaban(urun.fiyat, chatJid), coinFiyatKati(q, chatJid))
      if (fiyat > eldeki) return { yetersiz: true, bakiye: eldeki, fiyat }

      const bakiye = eldeki - fiyat
      q.coinYaz.run({
        chat: chatJid, user: userJid, bakiye, toplu: (coin?.toplu_hak ?? 0) + (urun.topluHak ?? 0),
      })

      if (urun.bonus) bonusYaz(q, chatJid, userJid, urun.bonus, now)
      if (urun.soygunHakki) soygunHakkiEkle(q, chatJid, userJid, urun.soygunHakki, now)
      if (urun.carkHakki) carkHakkiEkle(q, chatJid, userJid, urun.carkHakki, now)
      if (urun.hapisAf) q.hapisSil.run(chatJid, userJid)
      // Kumar affı `.kumaraf` gibi neti sıfırlar, tavan aynı kalır (Faz 57).
      if (kumarGun) q.kumarGunYaz.run({ chat: chatJid, user: userJid, gun: kumarGun.gun, net: 0, tavan: kumarGun.tavan })
      if (urun.anahtarSeti) {
        const sq = sandikHazirla()
        // T6 ve üstünün anahtarı setin fiyatından pahalı: set yalnızca bedava tier'leri verir (Faz 119).
        for (const k of SANDIKLAR.filter((x) => x.tier <= BEDAVA_AZAMI_TIER)) sandikEkle(sq, chatJid, userJid, 'anahtar', k.tier, 1)
      }
      if (urun.sigortaMs) {
        const sigorta = q.sigortaOku.get(chatJid, userJid)?.bitis ?? 0
        q.sigortaYaz.run(chatJid, userJid, Math.max(sigorta, now) + urun.sigortaMs)
      }
      if (urun.kalkanMs || urun.unvan) {
        const kalkan = market?.kalkan_until ?? 0
        q.marketYaz.run({
          chat: chatJid,
          user: userJid,
          unvan: urun.unvan ?? market?.unvan ?? null,
          kalkan: urun.kalkanMs ? Math.max(kalkan, now) + urun.kalkanMs : kalkan,
        })
      }

      return { bakiye, fiyat }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Coin market satışı yazılamadı', 'Could not write coin market sale'))
    return null
  }
}

/**
 * Coinle alınan toplu haciz: herkesin parasının ve coininin payı alıcıya geçer. Soygun değildir,
 * kalkan korumaz, sigorta korur. Alınacak para yoksa coin harcanmaz.
 *
 * @returns {{ yetersiz: true, bakiye: number } | { hedefYok: true }
 *   | { kurbanlar: { jid: string, miktar: number }[], sigortalilar: string[], toplam: number, xp: number, bakiye: number } | null}
 */
/**
 * `delici` verilirse (Faz 124) sigorta korumaz. Delici ücreti delinen her sigortalı başınadır: tek ücret olsaydı
 * kalabalık grupta herkesin sigortası tek seferde boşa giderdi. Baştan bütün sigortalılara yetecek coin aranır,
 * yalnızca gerçekten haczedilen sigortalılar için alınır.
 */
export function topluHaciz({ chatJid, userJid, kurbanlar, urun, delici = null, now = Date.now() }) {
  siberZaman(chatJid, now)
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const hakBitis = q.hacizHakOku.get(chatJid, userJid)?.bitis ?? 0
      if (hakBitis > now) return { bekle: hakBitis }
      const coin = q.coinOku.get(chatJid, userJid)
      const eldeki = coin?.bakiye ?? 0
      const kat = coinFiyatKati(q, chatJid)
      const tabanFiyat = katliCoin(coinMarketTaban(urun.fiyat, chatJid), kat)
      const deliciBirim = delici ? katliCoin(coinMarketTaban(delici.fiyat, chatJid), kat) : 0
      const sigortaliSayi = delici ? kurbanlar.filter((jid) => (q.sigortaOku.get(chatJid, jid)?.bitis ?? 0) > now).length : 0
      const gereken = tabanFiyat + deliciBirim * sigortaliSayi
      if (gereken > eldeki) return { yetersiz: true, bakiye: eldeki, fiyat: gereken, ...(delici ? { deliciBirim, sigortaliSayi } : {}) }

      const alinanlar = []
      const sigortalilar = []
      for (const jid of kurbanlar) {
        const sigortali = (q.sigortaOku.get(chatJid, jid)?.bitis ?? 0) > now
        if (sigortali && !delici) {
          sigortalilar.push(jid)
          continue
        }
        const { hesap } = faizIsle(q, chatJid, jid, now)
        const kurbanCoin = q.coinOku.get(chatJid, jid)
        const pay = hacizPayi(bankaEngel(chatJid,jid,now) ? 0 : hesap.bakiye, q.oku.get(chatJid, jid)?.xp ?? 0, kurbanCoin?.bakiye ?? 0)
        if (!pay.banka && !pay.cuzdan && !pay.coin) continue

        if (pay.banka) {
          bankaKaydet(q, chatJid, jid, {
            ...hesap, bakiye: hesap.bakiye - pay.banka, bekleyen: Math.max(0, hesap.bekleyen - pay.banka),
          })
        }
        if (pay.cuzdan) q.xpAktar.run({ chat: chatJid, user: jid, xp: -pay.cuzdan })
        if (pay.coin) q.coinYaz.run({ chat: chatJid, user: jid, bakiye: kurbanCoin.bakiye - pay.coin, toplu: kurbanCoin.toplu_hak })
        alinanlar.push({ jid, miktar: pay.banka + pay.cuzdan, coin: pay.coin, delindi: sigortali })
      }
      if (!alinanlar.length) return { hedefYok: true }
      const delinen = alinanlar.filter((k) => k.delindi).length
      const delindi = delinen > 0
      const fiyat = tabanFiyat + deliciBirim * delinen

      const toplam = alinanlar.reduce((t, k) => t + k.miktar, 0)
      const coinToplam = alinanlar.reduce((t, k) => t + k.coin, 0)
      const bakiye = eldeki - fiyat + coinToplam
      q.xpAktar.run({ chat: chatJid, user: userJid, xp: toplam })
      q.coinYaz.run({ chat: chatJid, user: userJid, bakiye, toplu: coin.toplu_hak })
      q.hacizHakYaz.run(chatJid, userJid, now + HACIZ_BEKLEME_MS)

      return { kurbanlar: alinanlar, sigortalilar, toplam, coinToplam, xp: q.oku.get(chatJid, userJid)?.xp ?? 0, bakiye, fiyat, delindi, delinen, deliciBirim, deliciBos: Boolean(delici) && !delindi }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Toplu haciz yazılamadı', 'Could not write mass seizure'))
    return null
  }
}

// Günlük ödül: seri her gün +5 XP büyür, 7. günde tavana (50) ulaşır.
const GUNLUK_TABAN = 100
const GUNLUK_SERI_ARTIS = 25
const GUNLUK_SERI_TAVAN = 7

/** Seri uzunluğuna göre günlük ödül miktarı. */
export function gunlukOdul(seri) {
  return GUNLUK_TABAN + GUNLUK_SERI_ARTIS * (Math.min(seri, GUNLUK_SERI_TAVAN) - 1)
}

/**
 * Günlük ödülü verir. Gün sınırı Türkiye takvim günüdür; aynı gün ikinci kez
 * çağrılırsa XP verilmez.
 *
 * @returns {{ alindi: boolean, seri: number, miktar: number } | null}
 *   null: veritabanı kullanılamıyor.
 */
export function claimDaily({ chatJid, userJid, now = new Date() }) {
  try {
    const q = hazirla()
    if (!q) return null

    const bugun = istanbulDay(now)
    // Türkiye 2016'dan beri yaz saati uygulamıyor: 24 saat geri gitmek her
    // zaman bir önceki takvim gününe düşer.
    const dun = istanbulDay(new Date(now.getTime() - 86_400_000))

    // Okuma + yazma tek işlemde: senkron olduğu için zaten araya mesaj
    // giremez, ama yarıda kalan yazma seriyi ödülsüz ilerletmesin.
    return getDb().transaction(() => {
      const kayit = q.gunlukOku.get(chatJid, userJid)
      if (kayit?.last_day === bugun) {
        return { alindi: false, seri: kayit.streak, miktar: 0, yarin: odulOlcegi(gunlukOdul(kayit.streak + 1), anlikKur(q, chatJid, now.getTime()), seviyeOku(chatJid)) }
      }

      const seri = kayit?.last_day === dun ? kayit.streak + 1 : 1
      const kur = anlikKur(q, chatJid, now.getTime())
      const miktar = odulOlcegi(gunlukOdul(seri), kur, seviyeOku(chatJid))

      q.gunlukYaz.run({ chat: chatJid, user: userJid, gun: bugun, seri })
      q.xpEkle.run({ chat: chatJid, user: userJid, xp: miktar, at: now.getTime() })
      sezonPuani(q, chatJid, userJid, gunlukOdul(seri), now.getTime())

      return { alindi: true, seri, miktar, yarin: odulOlcegi(gunlukOdul(seri + 1), kur, seviyeOku(chatJid)) }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Günlük ödül yazılamadı', 'Could not write daily reward'))
    return null
  }
}

/** Süren günlük seri; son ödül bugün ya da dün alınmadıysa seri bozulmuştur, 0 döner. */
export function getDailyStreak(chatJid, userJid, now = new Date()) {
  try {
    const q = hazirla()
    if (!q) return 0

    const kayit = q.gunlukOku.get(chatJid, userJid)
    if (!kayit) return 0

    const dun = istanbulDay(new Date(now.getTime() - 86_400_000))
    return kayit.last_day === istanbulDay(now) || kayit.last_day === dun ? kayit.streak : 0
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Günlük seri okunamadı', 'Could not read daily streak'))
    return 0
  }
}

const BOS = { messages: 0, stickers: 0, voices: 0, xp: 0, last_seen: 0 }

/** Tek kullanıcının sayaçları; kaydı yoksa sıfırlarla döner. */
export function getStats(chatJid, userJid) {
  try {
    const q = hazirla()
    if (!q) return { ...BOS }

    return q.oku.get(chatJid, hesapKimligi(userJid)) || { ...BOS }
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('İstatistik okunamadı', 'Could not read stats'))
    return { ...BOS }
  }
}

/** En çok mesaj yazılan saat (0-23) ve o saatteki mesaj sayısı; veri yoksa null. */
export function getBusiestHour(chatJid, userJid) {
  try {
    const q = hazirla()
    if (!q) return null

    return q.enAktifSaat.get(chatJid, userJid) || null
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('En aktif saat okunamadı', 'Could not read most active hour'))
    return null
  }
}

/** Sohbetin XP sıralaması. */
export function getLeaderboard(chatJid, limit = 10) {
  try {
    const q = hazirla()
    if (!q) return []

    return q.siralama.all(chatJid, limit)
  } catch (err) {
    logger.error({ err, chatJid }, t('Sıralama okunamadı', 'Could not read ranking'))
    return []
  }
}

/** @returns {{ bitis: number, kefalet: number } | null} hapiste değilse null */
export function hapisDurumu(chatJid, userJid, now = Date.now()) {
  try {
    const h = hazirla()?.hapisOku.get(chatJid, userJid)
    return h && h.bitis > now ? { bitis: h.bitis, kefalet: h.kefalet } : null
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Hapis durumu okunamadı', 'Could not read jail status'))
    return null
  }
}

export function hapistekiler(chatJid, now = Date.now()) {
  try {
    return hazirla()?.hapisListe.all(chatJid, now) ?? []
  } catch (err) {
    logger.error({ err, chatJid }, t('Hapis listesi okunamadı', 'Could not read jail list'))
    return []
  }
}

/**
 * Kefalet botun bankasına gider. Başkası da ödeyebilir, eşi yarı fiyata öder.
 *
 * @returns {{ yok: true } | { yetersiz: true, xp: number, ucret: number }
 *   | { ucret: number, es: boolean, xp: number } | null}
 */
export function kefaletOde({ chatJid, odeyen, mahkum, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const h = q.hapisOku.get(chatJid, mahkum)
      if (!h || h.bitis <= now) return { yok: true }

      const es = q.esOku.get(chatJid, mahkum)?.es_jid === odeyen
      const ucret = es ? esKefaleti(h.kefalet) : h.kefalet
      const xp = q.oku.get(chatJid, odeyen)?.xp ?? 0
      if (xp < ucret) return { yetersiz: true, xp, ucret }

      q.xpAktar.run({ chat: chatJid, user: odeyen, xp: -ucret })
      kasayaYatir(q, chatJid, ucret, now)
      q.hapisSil.run(chatJid, mahkum)
      return { ucret, es, xp: xp - ucret }
    })()
  } catch (err) {
    logger.error({ err, chatJid, mahkum }, t('Kefalet yazılamadı', 'Could not write bail'))
    return null
  }
}

/**
 * Süresi dolan seçimleri kapatır, her makam için ayrı. Kazanan en çok oyu alandır (en az 1 oy),
 * yenisi seçilene kadar makamda kalır. Bot kendiliğinden yazmadığı için her seçim okumasında çalışır,
 * `.seçim` ayrıca süre dolunca sonucu duyurur. Darbe ya da kayyum varken (kalici) o makamın seçimi işlenmez.
 * Çağıran transaction içindedir.
 *
 * @returns {{ makam: string, user_jid: string | null, oy: number }[]} kapanan seçimler; kazanan yoksa user_jid null
 */
function secimKapat(q, chatJid, now) {
  const kapananlar = []

  for (const { makam, baslangic } of q.makamSecimler.all(chatJid)) {
    if (now < baslangic + SECIM_SURE_MS) continue
    const anahtar = String(baslangic)
    const [ilk] = q.makamAdaylar.all(chatJid, anahtar, makam)
    const askida = q.makamOku.get(chatJid, makam)?.kalici
    if (ilk?.oy && !askida) {
      q.makamYaz.run({ chat: chatJid, makam, user: ilk.user_jid, kalici: 0 })
      kapananlar.push({ makam, ...ilk })
    } else {
      kapananlar.push({ makam, user_jid: null, oy: 0 })
    }
    q.makamAdaySil.run(chatJid, anahtar, makam)
    q.makamOySil.run(chatJid, anahtar, makam)
    q.makamSecimSil.run(chatJid, makam)
  }
  return kapananlar
}

/** Açık seçimin anahtarı; seçim yoksa null. Çağıran secimKapat'ı önce çağırmış olmalı. */
function acikSecim(q, chatJid, makam) {
  const s = q.makamSecimOku.get(chatJid, makam)
  return s ? { anahtar: String(s.baslangic), bitis: s.baslangic + SECIM_SURE_MS } : null
}

function makamSahibi(q, chatJid, makam) {
  return q.makamOku.get(chatJid, makam)?.user_jid ?? null
}

function gorevdekiBaskan(q, chatJid) {
  return makamSahibi(q, chatJid, 'baskan')
}

/** Süresi dolan seçimleri kapatır; `.seçim`'in zamanlayıcısı sonucu duyurmak için çağırır. @returns {object[] | null} */
export function secimleriKapat({ chatJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null
    return getDb().transaction(() => secimKapat(q, chatJid, now))()
  } catch (err) {
    logger.error({ err, chatJid }, t('Seçim kapatılamadı', 'Could not close election'))
    return null
  }
}

/**
 * Makam satırı yoksa başkan bot sahibidir; bunu komut katmanı gösterir, burada `sahip` null'dır.
 * `secimler[kod]` açık seçimdir: { bitis, adaylar, oyVerdi } ya da null.
 *
 * @returns {{ yeniler: object[], yeniBaskan: object | null, makamlar: object[], secimler: Record<string, object | null>,
 *   ucret: number, darbe: boolean } | null}
 */
export function secimDurumu({ chatJid, userJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const yeniler = secimKapat(q, chatJid, now).filter((k) => k.user_jid)
      const secimler = {}
      for (const m of MAKAMLAR) {
        const s = acikSecim(q, chatJid, m.kod)
        secimler[m.kod] = s && {
          bitis: s.bitis,
          adaylar: q.makamAdaylar.all(chatJid, s.anahtar, m.kod),
          oyVerdi: Boolean(q.makamOyVar.get(chatJid, s.anahtar, m.kod, userJid)),
        }
      }
      return {
        yeniler,
        yeniBaskan: yeniler.find((y) => y.makam === 'baskan') ?? null,
        makamlar: MAKAMLAR.map((m) => ({ kod: m.kod, sahip: makamSahibi(q, chatJid, m.kod), askida: Boolean(q.makamOku.get(chatJid, m.kod)?.kalici) })),
        secimler,
        ucret: adaylikUcreti(gununEkonomisi(q, chatJid, now).kur),
        darbe: Boolean(q.makamOku.get(chatJid, 'baskan')?.kalici),
      }
    })()
  } catch (err) {
    logger.error({ err, chatJid }, t('Seçim okunamadı', 'Could not read election'))
    return null
  }
}

/**
 * Makamda açık seçim yoksa bu adaylık seçimi başlatır (`basladi`).
 *
 * @returns {{ askida: true } | { zaten: true } | { yetersiz: true, xp: number, ucret: number } |
 *   { ucret: number, xp: number, bitis: number, basladi: boolean } | null}
 */
export function adayOl({ chatJid, userJid, makam = 'baskan', now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      secimKapat(q, chatJid, now)
      if (q.makamOku.get(chatJid, makam)?.kalici) return { askida: true }
      const acik = acikSecim(q, chatJid, makam)
      if (acik && q.makamAday.get(chatJid, acik.anahtar, makam, userJid)) return { zaten: true }

      const ucret = adaylikUcreti(gununEkonomisi(q, chatJid, now).kur)
      const xp = q.oku.get(chatJid, userJid)?.xp ?? 0
      if (xp < ucret) return { yetersiz: true, xp, ucret }

      if (!acik) q.makamSecimYaz.run(chatJid, makam, now)
      const secim = acik ?? { anahtar: String(now), bitis: now + SECIM_SURE_MS }
      q.xpAktar.run({ chat: chatJid, user: userJid, xp: -ucret })
      q.makamAdayYaz.run(chatJid, secim.anahtar, makam, userJid, now)
      return { ucret, xp: xp - ucret, bitis: secim.bitis, basladi: !acik }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Adaylık yazılamadı', 'Could not write candidacy'))
    return null
  }
}

/**
 * Seçim başına makamda tek oy, değiştirilemez. Ücret yanar: oy satın alınamaz, yalnızca bedeli vardır.
 *
 * @returns {{ askida: true } | { secimYok: true } | { adayDegil: true } | { zaten: true } | { yetersiz: true, xp: number } |
 *   { xp: number, bitis: number } | null}
 */
export function oyVer({ chatJid, secmen, aday, makam = 'baskan', now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      secimKapat(q, chatJid, now)
      if (q.makamOku.get(chatJid, makam)?.kalici) return { askida: true }
      const acik = acikSecim(q, chatJid, makam)
      if (!acik) return { secimYok: true }
      if (!q.makamAday.get(chatJid, acik.anahtar, makam, aday)) return { adayDegil: true }
      if (q.makamOyVar.get(chatJid, acik.anahtar, makam, secmen)) return { zaten: true }

      const xp = q.oku.get(chatJid, secmen)?.xp ?? 0
      if (xp < OY_UCRETI) return { yetersiz: true, xp }

      q.xpAktar.run({ chat: chatJid, user: secmen, xp: -OY_UCRETI })
      q.makamOyYaz.run(chatJid, acik.anahtar, makam, secmen)
      q.makamOyEkle.run(chatJid, acik.anahtar, makam, aday)
      return { xp: xp - OY_UCRETI, bitis: acik.bitis }
    })()
  } catch (err) {
    logger.error({ err, chatJid, secmen }, t('Oy yazılamadı', 'Could not write vote'))
    return null
  }
}

export function makamMi(chatJid, userJid, makam, now = Date.now()) {
  try {
    const q = hazirla()
    if (!q) return false

    return getDb().transaction(() => {
      secimKapat(q, chatJid, now)
      return makamSahibi(q, chatJid, makam) === userJid
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid, makam }, t('Makam okunamadı', 'Could not read office'))
    return false
  }
}

export const baskanMi = (chatJid, userJid, now = Date.now()) => makamMi(chatJid, userJid, 'baskan', now)

/**
 * Bakanlık yetkisi, makam başına günde BAKAN_GUNLUK kez. Hedef engeli (hapiste değil, zaten hapiste,
 * zaten ambargolu) hakkı yakmaz. Makama yeni gelen sayaca sıfırdan başlar.
 *
 * @returns {{ degil: true } | { bugunVar: true } | { hapisteDegil: true } | { zatenHapiste: true } |
 *   { zatenAmbargo: number } | ({ af: true } | { tutuklama: { bitis: number, kefalet: number } } | { kalkan: number } |
 *   { ambargo: number }) & { kalan: number } | null}
 */
export function bakanYetkisi({ chatJid, userJid, makam, hedef, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null
    const tanim = makamKoduyla(makam)
    if (!tanim?.yetki) return { degil: true }

    return getDb().transaction(() => {
      secimKapat(q, chatJid, now)
      const satir = q.makamOku.get(chatJid, makam)
      if (satir?.user_jid !== userJid) return { degil: true }
      const gun = istanbulDay(new Date(now))
      const hak = q.bakanHakOku.get(chatJid, makam)
      const kullanilan = hak?.day === gun && hak.user_jid === userJid ? hak.adet : 0
      if (kullanilan >= ayarDeger('bakanGunluk', now, chatJid)) return { bugunVar: true }

      const hapis = q.hapisOku.get(chatJid, hedef)
      const hapiste = hapis && hapis.bitis > now
      let sonuc

      if (tanim.yetki === 'af') {
        if (!hapiste) return { hapisteDegil: true }
        q.hapisSil.run(chatJid, hedef)
        sonuc = { af: true }
      } else if (tanim.yetki === 'tutukla') {
        if (hapiste) return { zatenHapiste: true }
        const servet = Math.max(0, q.oku.get(chatJid, hedef)?.xp ?? 0) + faizIsle(q, chatJid, hedef, now).hesap.bakiye
        const tutuklama = { bitis: now + TUTUKLAMA_SAATI * SAAT_MS, kefalet: kefaletTutari(servet) }
        q.hapisYaz.run({ chat: chatJid, user: hedef, ...tutuklama })
        sonuc = { tutuklama }
      } else if (tanim.yetki === 'ambargo') {
        const bitis = q.ambargoOku.get(chatJid, hedef)?.bitis ?? 0
        if (bitis > now) return { zatenAmbargo: bitis }
        q.ambargoYaz.run(chatJid, hedef, now + AMBARGO_MS)
        sonuc = { ambargo: now + AMBARGO_MS }
      } else {
        const market = q.marketOku.get(chatJid, hedef)
        const kalkan = Math.max(market?.kalkan_until ?? 0, now + KALKAN_MS)
        q.marketYaz.run({ chat: chatJid, user: hedef, unvan: market?.unvan ?? null, kalkan })
        sonuc = { kalkan }
      }

      q.bakanHakYaz.run(chatJid, makam, userJid, gun, kullanilan + 1)
      return { ...sonuc, kalan: ayarDeger('bakanGunluk', now, chatJid) - kullanilan - 1 }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid, makam }, t('Bakan yetkisi kullanılamadı', 'Could not use minister power'))
    return null
  }
}

/**
 * Günlük kumar tavanı yüzünden gelen yasağı kaldırır: günün net'i sıfırlanır, tavan aynı kalır.
 * Net silinmeden yasak kalksaydı tavan dolu olduğu için her kazanç kasada kalırdı. Sahip sınırsız kullanır,
 * İçişleri Bakanı `.bakan af` ile aynı günlük hakkı harcar. İflas ve hapis yasağına dokunmaz.
 *
 * @returns {{ degil: true } | { bugunVar: true } | { yasakYok: true } | { kalan: number | null } | null}
 */
export function kumarAffet({ chatJid, userJid, hedef, sahip = false, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const gun = istanbulDay(new Date(now))
      let kullanilan = 0
      if (!sahip) {
        secimKapat(q, chatJid, now)
        if (makamSahibi(q, chatJid, 'icisleri') !== userJid) return { degil: true }
        const hak = q.bakanHakOku.get(chatJid, 'icisleri')
        kullanilan = hak?.day === gun && hak.user_jid === userJid ? hak.adet : 0
        if (kullanilan >= ayarDeger('bakanGunluk', now, chatJid)) return { bugunVar: true }
      }

      const durum = kumarGunDurumu(q, chatJid, hedef, now)
      if (hedef === botJid || !(durum.net > 0 && durum.net >= durum.tavan)) return { yasakYok: true }
      q.kumarGunYaz.run({ chat: chatJid, user: hedef, gun: durum.gun, net: 0, tavan: durum.tavan })

      if (sahip) return { kalan: null }
      q.bakanHakYaz.run(chatJid, 'icisleri', userJid, gun, kullanilan + 1)
      return { kalan: ayarDeger('bakanGunluk', now, chatJid) - kullanilan - 1 }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid, hedef }, t('Kumar affı yazılamadı', 'Could not write gambling pardon'))
    return null
  }
}

/** Bugünkü aktarım durumu; `.hazine` gösterir. Çağıran transaction içindedir. */
function hazineBugun(q, chatJid, now) {
  const gun = istanbulDay(new Date(now))
  const satirlar = q.hazineBugun.all(chatJid, gun)
  // Kişi başı sınır anlık piyasaya bakar (bot sahibinin kararı): günün açılışı hiperenflasyonda çok geride kalıyordu.
  // Bugün hazineden aktarılan piyasadan düşülür: yoksa her aktarım sınırı büyütür, 5+ alıcıyla sınır kalmazdı.
  const kullanilan = satirlar.reduce((t, s) => t + s.miktar, 0)
  const limit = hazineLimiti(paraArzi(q, chatJid, now) - kullanilan)
  return { gun, satirlar, limit, kullanilan, kasa: kasaToplami(q, chatJid, now) }
}

/** @returns {{ kasa: number, limit: number, kullanilan: number, kisiler: string[], baskan: string | null, darbe: boolean } | null} */
export function hazineDurumu({ chatJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q || !botJid) return null

    return getDb().transaction(() => {
      secimKapat(q, chatJid, now)
      const h = hazineBugun(q, chatJid, now)
      return {
        kasa: h.kasa, limit: h.limit, kullanilan: h.kullanilan,
        kisiler: h.satirlar.map((s) => s.user_jid),
        baskan: gorevdekiBaskan(q, chatJid),
        darbe: Boolean(q.makamOku.get(chatJid, 'baskan')?.kalici),
      }
    })()
  } catch (err) {
    logger.error({ err, chatJid }, t('Hazine okunamadı', 'Could not read treasury'))
    return null
  }
}

/**
 * Başkan hazineden (botun kasası) aktarır: günde en çok HAZINE_KISI kişi, kişi başı anlık
 * piyasanın HAZINE_YUZDESI'si. Başkan kendine aktaramaz. `sahip` bot sahibidir, başkan gibi sayılır.
 *
 * @returns {{ degil: true } | { kendine: true } | { kisiSiniri: true } | { limit: number, kalan: number } |
 *   { kasaYetersiz: true, kasa: number } | { miktar: number, kalan: number, kisi: number } | null}
 */
export function hazineAktar({ chatJid, userJid, hedef, miktar, sahip = false, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q || !botJid) return null

    return getDb().transaction(() => {
      secimKapat(q, chatJid, now)
      if (!sahip && gorevdekiBaskan(q, chatJid) !== userJid) return { degil: true }
      if (hedef === userJid) return { kendine: true }

      const h = hazineBugun(q, chatJid, now)
      const kisiler = new Set(h.satirlar.map((s) => s.user_jid))
      if (!kisiler.has(hedef) && kisiler.size >= ayarDeger('hazineKisi', now, chatJid)) return { kisiSiniri: true }
      const verilen = h.satirlar.find((s) => s.user_jid === hedef)?.miktar ?? 0
      const kalan = Math.max(0, h.limit - verilen)
      if (miktar > kalan) return { limit: h.limit, kalan }
      if (miktar > h.kasa) return { kasaYetersiz: true, kasa: h.kasa }

      kasadanCek(q, chatJid, miktar, now)
      q.xpAktar.run({ chat: chatJid, user: hedef, xp: miktar })
      q.hazineYaz.run(chatJid, h.gun, hedef, miktar)
      q.hazineEskiSil.run(chatJid, h.gun)
      kisiler.add(hedef)
      return { miktar, kalan: kalan - miktar, kisi: kisiler.size }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Hazine aktarımı yazılamadı', 'Could not write treasury transfer'))
    return null
  }
}

/**
 * Darbe başlar başlamaz yönetim darbeciye geçer, başkan seçimi askıya alınır.
 *
 * @returns {{ odul: number, kasa: number } | null}
 */
export function darbeBaslat({ chatJid, userJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q || !botJid) return null

    return getDb().transaction(() => {
      secimKapat(q, chatJid, now)
      q.makamYaz.run({ chat: chatJid, makam: 'baskan', user: userJid, kalici: 1 })
      return { odul: darbeOdulu(gununEkonomisi(q, chatJid, now).kur), kasa: kasaToplami(q, chatJid, now) }
    })()
  } catch (err) {
    logger.error({ err, chatJid }, t('Darbe başlatılamadı', 'Could not start coup'))
    return null
  }
}

/**
 * Destekçiye hazineden ödül, muhalife el koyma: banka ve cüzdanın %60'ı hazineye, coin ve Suly'nin %60'ı ile
 * mülklerin 3'te 2'si bot hesabına geçer. Sonra borsa çöker. Bot hariçtir. Sigorta ve kalkan korumaz.
 *
 * @returns {{ destek: { jid: string, odul: number }[], ceza: object[], borsa: { kod: string, dusus: number }[] } | null}
 */
export function darbeSonuc({ chatJid, destekciler, muhalifler, odul, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q || !botJid) return null

    return getDb().transaction(() => {
      const ceza = []
      for (const jid of muhalifler) {
        if (botKimlikleri.has(jid)) continue
        ceza.push({ jid, ...varlikElKoy(q, chatJid, jid, darbeCezasi, now) })
      }

      const borsa = darbeBorsaCokusu(q, chatJid, now)

      const destek = []
      for (const jid of destekciler) {
        if (botKimlikleri.has(jid)) continue
        const pay = Math.min(odul, kasaToplami(q, chatJid, now))
        if (pay > 0) {
          kasadanCek(q, chatJid, pay, now)
          q.xpAktar.run({ chat: chatJid, user: jid, xp: pay })
        }
        destek.push({ jid, odul: Math.max(0, pay) })
      }

      return { destek, ceza, borsa }
    })()
  } catch (err) {
    logger.error({ err, chatJid }, t('Darbe sonucu yazılamadı', 'Could not write coup result'))
    return null
  }
}

/**
 * Kişinin varlığından `payHesapla`'nın verdiği payı alır: banka ve cüzdan hazineye, coin, Suly ve
 * mülkler bot hesabına geçer. Çağıran transaction içindedir, bot hariç tutulmuştur.
 */
function varlikElKoy(q, chatJid, jid, payHesapla, now) {
  const { hesap } = faizIsle(q, chatJid, jid, now)
  const c = payHesapla({
    banka: bankaEngel(chatJid,jid,now) ? 0 : hesap.bakiye,
    cuzdan: q.oku.get(chatJid, jid)?.xp ?? 0,
    coin: q.coinOku.get(chatJid, jid)?.bakiye ?? 0,
    suly: q.kriptoOku.get(chatJid, jid)?.birim ?? 0,
    mulkler: q.mulkleriOku.all(chatJid, jid).map((m) => ({ ...m, fiyat: MULKLER.find((x) => x.kod === m.kod)?.fiyat ?? 0 })),
  })

  if (c.banka) {
    const bakiye = hesap.bakiye - c.banka
    bankaKaydet(q, chatJid, jid, { ...hesap, bakiye, bekleyen: Math.min(hesap.bekleyen ?? 0, bakiye) })
  }
  if (c.cuzdan) q.xpAktar.run({ chat: chatJid, user: jid, xp: -c.cuzdan })
  kasayaYatir(q, chatJid, c.banka + c.cuzdan, now)

  if (c.coin) {
    const coin = q.coinOku.get(chatJid, jid)
    q.coinYaz.run({ chat: chatJid, user: jid, bakiye: coin.bakiye - c.coin, toplu: coin.toplu_hak })
    const botCoin = q.coinOku.get(chatJid, botJid)
    q.coinYaz.run({ chat: chatJid, user: botJid, bakiye: (botCoin?.bakiye ?? 0) + c.coin, toplu: botCoin?.toplu_hak ?? 0 })
  }
  if (c.suly) {
    const kalan = q.kriptoOku.get(chatJid, jid).birim - c.suly
    if (kalan > 0) q.kriptoYaz.run(chatJid, jid, kalan)
    else q.kriptoSil.run(chatJid, jid)
    q.kriptoYaz.run(chatJid, botJid, (q.kriptoOku.get(chatJid, botJid)?.birim ?? 0) + c.suly)
  }
  // Birikmiş kira eski sahibinde kalır; bot kirayı alınan andan itibaren biriktirir.
  for (const m of c.mulkler) {
    const mulk = MULKLER.find((x) => x.kod === m.kod)
    const durum = kiraIsle(q, chatJid, jid, q.mulkOku.get(chatJid, jid, m.kod), mulk, now)
    if (durum.adet === m.adet && durum.bekleyen) q.xpAktar.run({ chat: chatJid, user: jid, xp: durum.bekleyen })
    mulkKaydet(q, chatJid, jid, m.kod, { ...durum, adet: durum.adet - m.adet })

    const botSatir = q.mulkOku.get(chatJid, botJid, m.kod)
    const botDurum = botSatir
      ? kiraIsle(q, chatJid, botJid, botSatir, mulk, now)
      : { adet: 0, saat: Math.floor(now / SAAT_MS), bekleyen: 0 }
    mulkKaydet(q, chatJid, botJid, m.kod, { ...botDurum, adet: botDurum.adet + m.adet })
  }

  return c
}

/**
 * Susturulduğu halde yazmaya devam eden üyenin bütün varlığının yarısına el konur (bot sahibinin kararı).
 * Darbe gibi: banka ve cüzdan hazineye, coin, Suly ve mülkler bot hesabına. Eksi cüzdan alınmaz.
 *
 * @returns {{ banka: number, cuzdan: number, coin: number, suly: number, mulkler: { kod: string, adet: number }[] } | null}
 */
export function spamElKoy({ chatJid, userJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q || !botJid || botKimlikleri.has(userJid)) return null
    return getDb().transaction(() => varlikElKoy(q, chatJid, userJid, spamCezasi, now))()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Spam cezası yazılamadı', 'Could not write spam penalty'))
    return null
  }
}

/** Darbe şoku: borsa bugüne getirilir, her hisse %45-55 düşer; çağıran transaction içindedir. */
function darbeBorsaCokusu(q, chatJid, now, rnd = randomInt) {
  const adim = Math.floor(now / ADIM_MS)
  return borsaGuncelle(q, chatJid, now).map((h) => {
    const dusus = rnd(DARBE_BORSA_DUSUS[0], DARBE_BORSA_DUSUS[1] + 1)
    let fiyat = (h.fiyat * (100 - dusus)) / 100
    let haber = t(`🪖 Darbe şoku: ${h.ad} çakıldı`, `🪖 Coup shock: ${h.ad} crashed`)
    if (fiyat < IFLAS_FIYATI) {
      q.portfoyBatir.run(chatJid, h.kod)
      fiyat = BASLANGIC_FIYATI
      haber = t(`${h.ad} darbede battı`, `${h.ad} went bust in the coup`)
    }
    q.borsaYaz.run({
      chat: chatJid, hisse: h.kod, fiyat, onceki: h.fiyat, adim, haber, haberAdim: adim,
    })
    return { kod: h.kod, ad: h.ad, dusus }
  })
}

/**
 * Darbeyi sona erdirir: başkan ve kayyumlar yerinde kalır, bütün seçimler yeniden açılır.
 * @returns {boolean | null} başkan seçimi askıda mıydı
 */
export function darbeBitir({ chatJid }) {
  try {
    const q = hazirla()
    if (!q) return null
    return getDb().transaction(() => {
      const darbe = Boolean(q.makamOku.get(chatJid, 'baskan')?.kalici)
      q.makamKaliciHepsi.run(chatJid)
      return darbe
    })()
  } catch (err) {
    logger.error({ err, chatJid }, t('Darbe bitirilemedi', 'Could not end coup'))
    return null
  }
}

/**
 * Başkan bir bakanlığa kayyum atar: makam hemen hedefe geçer, o makamın seçimi askıya alınır,
 * açık seçim iptal olur (adaylık ve oy ücretleri yanar). Yetki denetimi komut katmanındadır.
 *
 * @returns {{ degil: true } | { zaten: true } | { onceki: string | null, iptal: boolean } | null}
 */
export function kayyumAta({ chatJid, makam, hedef, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null
    if (!makamKoduyla(makam)?.yetki) return { degil: true }

    return getDb().transaction(() => {
      secimKapat(q, chatJid, now)
      const satir = q.makamOku.get(chatJid, makam)
      if (satir?.user_jid === hedef && satir.kalici) return { zaten: true }

      const acik = acikSecim(q, chatJid, makam)
      if (acik) {
        q.makamAdaySil.run(chatJid, acik.anahtar, makam)
        q.makamOySil.run(chatJid, acik.anahtar, makam)
        q.makamSecimSil.run(chatJid, makam)
      }
      q.makamYaz.run({ chat: chatJid, makam, user: hedef, kalici: 1 })
      return { onceki: satir && satir.user_jid !== hedef ? satir.user_jid : null, iptal: Boolean(acik) }
    })()
  } catch (err) {
    logger.error({ err, chatJid, makam }, t('Kayyum atanamadı', 'Could not appoint trustee'))
    return null
  }
}

/** Kayyumu kaldırır: kişi makamda kalır, seçim yeniden açılır. @returns {{ kayyumYok: true } | { sahip: string } | null} */
export function kayyumKaldir({ chatJid, makam }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const satir = q.makamOku.get(chatJid, makam)
      if (!satir?.kalici || !makamKoduyla(makam)?.yetki) return { kayyumYok: true }
      q.makamKalici.run(0, chatJid, makam)
      return { sahip: satir.user_jid }
    })()
  } catch (err) {
    logger.error({ err, chatJid, makam }, t('Kayyum kaldırılamadı', 'Could not remove trustee'))
    return null
  }
}

// Yönetim paneli (Faz 91): sahip ve yöneticilerin elle düzeltmeleri. Kural kopyalanmaz, satırlar doğrudan yazılır.

/** Açık seçimi iptal eder: adaylık ve oy ücretleri yanar (kayyumdaki gibi). @returns {boolean | null} seçim var mıydı */
export function secimIptal({ chatJid, makam, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null
    return getDb().transaction(() => {
      secimKapat(q, chatJid, now)
      const acik = acikSecim(q, chatJid, makam)
      if (!acik) return false
      q.makamAdaySil.run(chatJid, acik.anahtar, makam)
      q.makamOySil.run(chatJid, acik.anahtar, makam)
      q.makamSecimSil.run(chatJid, makam)
      return true
    })()
  } catch (err) {
    logger.error({ err, chatJid, makam }, t('Seçim iptal edilemedi', 'Could not cancel election'))
    return null
  }
}

/** Hapisten çıkarır (`.bakan af` gibi ama hak harcamaz). @returns {boolean | null} hapiste miydi */
export function hapistenCikar({ chatJid, userJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null
    const h = q.hapisOku.get(chatJid, userJid)
    if (!h || h.bitis <= now) return false
    q.hapisSil.run(chatJid, userJid)
    return true
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Hapisten çıkarılamadı', 'Could not release from jail'))
    return null
  }
}

/** Ambargoyu kaldırır. @returns {boolean | null} ambargo var mıydı */
export function ambargoKaldir({ chatJid, userJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null
    return getDb().prepare('DELETE FROM ambargo WHERE chat_jid = ? AND user_jid = ? AND bitis > ?').run(chatJid, userJid, now).changes > 0
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Ambargo kaldırılamadı', 'Could not lift embargo'))
    return null
  }
}

/** Unvanı yazar ya da (`unvan` boşsa) siler; kalkan korunur. @returns {{ once: string | null } | null} */
export function unvanAyarla({ chatJid, userJid, unvan }) {
  try {
    const q = hazirla()
    if (!q) return null
    userJid = hesapKimligi(userJid)
    return getDb().transaction(() => {
      const m = q.marketOku.get(chatJid, userJid)
      q.marketYaz.run({ chat: chatJid, user: userJid, unvan: unvan || null, kalkan: m?.kalkan_until ?? 0 })
      return { once: m?.unvan ?? null }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Unvan yazılamadı', 'Could not write title'))
    return null
  }
}

/** Yönetim panelinin üye kartı: varlıklar dışındaki durumlar. Hiçbir şey yazmaz. */
export function uyeDurumu({ chatJid, userJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null
    const hapis = q.hapisOku.get(chatJid, userJid)
    const market = q.marketOku.get(chatJid, userJid)
    return {
      hapis: hapis && hapis.bitis > now ? hapis : null,
      ambargo: ambargoBitisi(q, chatJid, userJid, now),
      unvan: market?.unvan ?? null,
      kalkan: (market?.kalkan_until ?? 0) > now ? market.kalkan_until : 0,
      makamlar: MAKAMLAR.filter((m) => q.makamOku.get(chatJid, m.kod)?.user_jid === userJid).map((m) => m.kod),
    }
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Üye durumu okunamadı', 'Could not read member status'))
    return null
  }
}

/** Ambargonun bitişi; ambargo yoksa 0. Çağıran transaction içindedir. */
function ambargoBitisi(q, chatJid, userJid, now) {
  const bitis = q.ambargoOku.get(chatJid, userJid)?.bitis ?? 0
  return bitis > now ? bitis : 0
}

/** @returns {{ es_jid: string, tarih: number } | null} */
export function esBul(chatJid, userJid) {
  try {
    return hazirla()?.esOku.get(chatJid, userJid) ?? null
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Eş okunamadı', 'Could not read spouse'))
    return null
  }
}

/** @returns {{ evli: string } | { tamam: true } | null} */
export function evlen({ chatJid, a, b, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const evli = [a, b].find((jid) => q.esOku.get(chatJid, jid))
      if (evli) return { evli }

      q.esYaz.run(chatJid, a, b, now)
      q.esYaz.run(chatJid, b, a, now)
      return { tamam: true }
    })()
  } catch (err) {
    logger.error({ err, chatJid }, t('Evlilik yazılamadı', 'Could not write marriage'))
    return null
  }
}

/** Kredi ya da eksi cüzdan varken para başkasına geçmesin: `.devret` kapısıyla aynı. Çağıran transaction içindedir. */
function borcluMu(q, chatJid, userJid, now) {
  return Boolean(krediGuncelle(q, chatJid, userJid, now)) || (q.oku.get(chatJid, userJid)?.xp ?? 0) < 0
}

/**
 * Boşanmayı isteyen, cüzdan ve bankasının toplamından nafaka öder; önce cüzdandan alınır.
 * Borçluyken kapalıdır, yoksa evlenip boşanarak para borçtan kaçırılırdı.
 *
 * @returns {{ bekar: true } | { borclu: true } | { onayGerek: true, nafaka: number, es: string }
 *   | { nafaka: number, es: string, xp: number } | null}
 */
export function bosan({ chatJid, userJid, onay = false, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      ilerletSiber(chatJid,now)
      const engel = bankaEngel(chatJid,userJid,now)
      if (engel) return { kilitli:true }
      const evlilik = q.esOku.get(chatJid, userJid)
      if (!evlilik) return { bekar: true }
      if (borcluMu(q, chatJid, userJid, now)) return { borclu: true }

      const es = evlilik.es_jid
      const xp = q.oku.get(chatJid, userJid)?.xp ?? 0
      const { hesap } = faizIsle(q, chatJid, userJid, now)
      const nafaka = nafakaTutari(xp + hesap.bakiye)
      if (!onay) return { onayGerek: true, nafaka, es }

      const cuzdandan = Math.min(xp, nafaka)
      const bankadan = nafaka - cuzdandan
      q.xpAktar.run({ chat: chatJid, user: userJid, xp: -cuzdandan })
      bankaKaydet(q, chatJid, userJid, {
        ...hesap, bakiye: hesap.bakiye - bankadan, bekleyen: Math.max(0, hesap.bekleyen - bankadan),
      })
      q.xpAktar.run({ chat: chatJid, user: es, xp: nafaka })
      q.esSil.run(chatJid, userJid)
      q.esSil.run(chatJid, es)

      return { nafaka, es, xp: xp - cuzdandan }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Boşanma yazılamadı', 'Could not write divorce'))
    return null
  }
}

/** Bot kendiliğinden yazmadığı için süresi dolan kariyer, kişinin ilk meslek okumasında kapanır. */
function aktifMeslek(q, chatJid, userJid, now) {
  const m = q.meslekOku.get(chatJid, userJid)
  const saat = meslekKoduyla(m?.kod)?.kariyerSaati
  if (!saat || now < m.secim + saat * SAAT_MS) return m

  q.meslekBitenYaz.run(chatJid, userJid, m.kod)
  q.meslekSil.run(chatJid, userJid)
  return undefined
}

/** @returns {{ meslek: object, sonraki: number, kariyerBitis: number } | null} kariyerBitis: süresiz meslekte 0. */
export function meslekDurumu(chatJid, userJid, now = Date.now()) {
  try {
    const q = hazirla()
    const m = q && aktifMeslek(q, chatJid, userJid, now)
    const meslek = m && meslekKoduyla(m.kod)
    if (!meslek) return null
    return {
      meslek,
      sonraki: m.son_calisma + CALISMA_DAKIKASI * 60_000,
      kariyerBitis: meslek.kariyerSaati ? m.secim + meslek.kariyerSaati * SAAT_MS : 0,
    }
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Meslek okunamadı', 'Could not read job'))
    return null
  }
}

/** Değiştirmek son çalışma anını sıfırlamaz, yoksa meslek değiştirerek bekleme atlanırdı. */
export function meslekSec({ chatJid, userJid, meslek, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const m = aktifMeslek(q, chatJid, userJid, now)
      if (m?.kod === meslek.kod) return { ayni: true }
      if (meslek.kariyerSaati && q.meslekBitenOku.get(chatJid, userJid, meslek.kod)) return { hakBitti: true }

      const bitis = (m?.secim ?? 0) + MESLEK_DEGISIM_SAATI * SAAT_MS
      if (m && bitis > now) return { bekle: true, bitis }

      if (meslekKoduyla(m?.kod)?.kariyerSaati) q.meslekBitenYaz.run(chatJid, userJid, m.kod)
      q.meslekYaz.run({ chat: chatJid, user: userJid, kod: meslek.kod, secim: now, son: m?.son_calisma ?? 0 })
      return { tamam: true }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Meslek yazılamadı', 'Could not write job'))
    return null
  }
}

/**
 * Meslekten çıkar. Satır silinmez, `ISSIZ` yazılır: silinseydi istifa edip hemen yeni meslek
 * seçerek değişim beklemesi atlanırdı. Kariyerli meslekte (futbolcu) istifa kariyeri bitirir,
 * o meslek bir daha seçilemez; süresi dolan kariyer gibi yeni meslek hemen seçilir.
 *
 * @returns {{ yok: true } | { meslek: object, sonraki: number } | null}  sonraki: yeni meslek seçilebilecek an.
 */
export function meslekIstifa({ chatJid, userJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const m = aktifMeslek(q, chatJid, userJid, now)
      const meslek = m && meslekKoduyla(m.kod)
      if (!meslek) return { yok: true }

      if (meslek.kariyerSaati) {
        q.meslekBitenYaz.run(chatJid, userJid, m.kod)
        q.meslekSil.run(chatJid, userJid)
        return { meslek, sonraki: now }
      }

      q.meslekYaz.run({ chat: chatJid, user: userJid, kod: ISSIZ, secim: m.secim, son: m.son_calisma })
      return { meslek, sonraki: Math.max(now, m.secim + MESLEK_DEGISIM_SAATI * SAAT_MS) }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('İstifa yazılamadı', 'Could not write resignation'))
    return null
  }
}

/**
 * Maaş coin kuruna bağlıdır, XP basar. `addXp`'den geçmez: çark bonusu oyun ödülü içindir.
 * Sezon puanı da yazılmaz, yoksa maaş mesaj ve oyun puanlarını ezerdi.
 *
 * @returns {{ meslekYok: true } | { kariyerBitti: object } | { hapis: number } | { bekle: number }
 *   | { meslek: object, maas: number, esBonusu: number, xp: number } | null}
 */
export function calis({ chatJid, userJid, rnd, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const onceki = q.meslekOku.get(chatJid, userJid)
      const m = aktifMeslek(q, chatJid, userJid, now)
      if (onceki && !m) return { kariyerBitti: meslekKoduyla(onceki.kod) }

      const meslek = m && meslekKoduyla(m.kod)
      if (!meslek) return { meslekYok: true }

      const hapis = q.hapisOku.get(chatJid, userJid)?.bitis ?? 0
      if (hapis > now) return { hapis }

      const sonraki = m.son_calisma + CALISMA_DAKIKASI * 60_000
      if (sonraki > now) return { bekle: sonraki }

      const maas = olayUygula(piyasaOlayi(chatJid, now), 'maas', maasHesapla(gununEkonomisi(q, chatJid, now).kur, meslek, rnd))
      const esBonusu = q.esOku.get(chatJid, userJid) ? Math.floor((maas * EVLI_MAAS_YUZDESI) / 100) : 0

      q.xpAktar.run({ chat: chatJid, user: userJid, xp: maas + esBonusu })
      q.maasEkle.run(chatJid, istanbulDay(new Date(now)), maas + esBonusu)
      q.meslekYaz.run({ chat: chatJid, user: userJid, kod: m.kod, secim: m.secim, son: now })
      return { meslek, maas, esBonusu, xp: q.oku.get(chatJid, userJid).xp }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Maaş yazılamadı', 'Could not write wage'))
    return null
  }
}

/** Kişinin çetesi; üye değilse null. Çağıran transaction içindedir. */
function ceteBul(q, chatJid, userJid) {
  const uye = q.ceteUyeOku.get(chatJid, userJid)
  return uye ? q.ceteOku.get(chatJid, uye.anahtar) : null
}

/** @returns {{ cete: object | null, uyeler: string[], siralama: object[], ucret: number } | null} */
export function ceteDurumu({ chatJid, userJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const cete = ceteBul(q, chatJid, userJid) ?? null
      const k = kbHazirla()
      const silahlar = cete ? k.cephane.all(chatJid, cete.anahtar) : []
      return {
        cete,
        silahlar,
        bonus: soygunBonusu(silahGucu(silahlar)),
        uyeler: cete ? q.ceteUyeleri.all(chatJid, cete.anahtar).map((u) => u.user_jid) : [],
        siralama: q.ceteSira.all(haftaAnahtari(new Date(now)), chatJid)
          .map((c) => ({ ...c, guc: ceteGucu(c.uye, k.cephane.all(chatJid, c.anahtar)) + usGucu(usSeviyesi(chatJid, c.anahtar)) })),
        us: cete ? usSeviyesi(chatJid, cete.anahtar) : 0,
        ucret: kurulusUcreti(gununEkonomisi(q, chatJid, now).kur),
      }
    })()
  } catch (err) {
    logger.error({ err, chatJid }, t('Çete okunamadı', 'Could not read gang'))
    return null
  }
}

/** Kuruluş ücreti yanar. @returns {{ uye: true } | { adVar: true } | { yetersiz: true, xp: number, ucret: number } | { ucret: number, xp: number } | null} */
export function ceteKur({ chatJid, userJid, ad, anahtar, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      if (q.ceteUyeOku.get(chatJid, userJid)) return { uye: true }
      if (q.ceteOku.get(chatJid, anahtar)) return { adVar: true }

      const ucret = kurulusUcreti(gununEkonomisi(q, chatJid, now).kur)
      const xp = q.oku.get(chatJid, userJid)?.xp ?? 0
      if (xp < ucret) return { yetersiz: true, xp, ucret }

      q.xpAktar.run({ chat: chatJid, user: userJid, xp: -ucret })
      q.ceteYaz.run(chatJid, anahtar, ad, userJid)
      q.ceteUyeYaz.run(chatJid, userJid, anahtar, now)
      return { ucret, xp: xp - ucret }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Çete kurulamadı', 'Could not create gang'))
    return null
  }
}

/** @returns {{ uye: true } | { yok: true } | { dolu: true } | { ad: string } | null} */
export function ceteKatil({ chatJid, userJid, anahtar, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      if (q.ceteUyeOku.get(chatJid, userJid)) return { uye: true }
      const cete = q.ceteOku.get(chatJid, anahtar)
      if (!cete) return { yok: true }
      if (q.ceteUyeleri.all(chatJid, anahtar).length >= AZAMI_UYE) return { dolu: true }

      q.ceteUyeYaz.run(chatJid, userJid, anahtar, now)
      return { ad: cete.ad }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Çeteye katılınamadı', 'Could not join gang'))
    return null
  }
}

/** Üyeyi çıkarır; lider giderse en eski üye lider olur, son kişi giderse kasa ona döner. Çağıran transaction içindedir. */
function ceteAyrilt(q, chatJid, userJid, cete) {
  q.ceteUyeSil.run(chatJid, userJid)
  const [yeniLider] = q.ceteUyeleri.all(chatJid, cete.anahtar)

  if (!yeniLider) {
    q.xpAktar.run({ chat: chatJid, user: userJid, xp: cete.kasa })
    q.ceteSil.run(chatJid, cete.anahtar)
    kbHazirla().cephaneSil.run(chatJid, cete.anahtar)
    getDb().prepare('DELETE FROM cete_us WHERE chat_jid = ? AND anahtar = ?').run(chatJid, cete.anahtar)
    kbHazirla().baskinSil.run(chatJid, cete.anahtar)
    return { kapandi: true, iade: cete.kasa }
  }
  if (cete.lider !== userJid) return { ayrildi: true }

  q.ceteLiderYaz.run(yeniLider.user_jid, chatJid, cete.anahtar)
  return { yeniLider: yeniLider.user_jid }
}

/** @returns {{ yok: true } | { kapandi: true, iade: number } | { yeniLider: string } | { ayrildi: true } | null} */
export function ceteAyril({ chatJid, userJid }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const cete = ceteBul(q, chatJid, userJid)
      return cete ? ceteAyrilt(q, chatJid, userJid, cete) : { yok: true }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Çeteden ayrılınamadı', 'Could not leave gang'))
    return null
  }
}

/** @returns {{ yok: true } | { liderDegil: true } | { uyeDegil: true } | { atildi: true } | null} */
export function ceteAt({ chatJid, lider, hedef }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const cete = ceteBul(q, chatJid, lider)
      if (!cete) return { yok: true }
      if (cete.lider !== lider) return { liderDegil: true }
      if (hedef === lider || q.ceteUyeOku.get(chatJid, hedef)?.anahtar !== cete.anahtar) return { uyeDegil: true }

      q.ceteUyeSil.run(chatJid, hedef)
      return { atildi: true }
    })()
  } catch (err) {
    logger.error({ err, chatJid, lider }, t('Çeteden atılamadı', 'Could not kick from gang'))
    return null
  }
}

/**
 * Kesinti bota gider. Kasa faiz almaz, vergi ve hacizden muaftır; kesinti olmasaydı parayı
 * saklamanın bedavası olurdu. Borçlu yatıramaz, yoksa para tahsilattan kaçırılırdı.
 *
 * @returns {{ yok: true } | { borclu: true } | { yetersiz: true, xp: number }
 *   | { kesinti: number, kasa: number, xp: number } | null}
 */
export function ceteYatir({ chatJid, userJid, miktar, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const cete = ceteBul(q, chatJid, userJid)
      if (!cete) return { yok: true }
      if (borcluMu(q, chatJid, userJid, now)) return { borclu: true }

      const xp = q.oku.get(chatJid, userJid)?.xp ?? 0
      if (miktar > xp) return { yetersiz: true, xp }

      const kesinti = Math.floor((miktar * KASA_KESINTI_YUZDESI) / 100)
      q.xpAktar.run({ chat: chatJid, user: userJid, xp: -miktar })
      botaYaz(q, chatJid, userJid, -kesinti)
      q.ceteKasa.run(miktar - kesinti, chatJid, cete.anahtar)
      return { kesinti, kasa: cete.kasa + miktar - kesinti, xp: xp - miktar }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Çete kasasına yatırılamadı', 'Could not deposit to gang vault'))
    return null
  }
}

/** @returns {{ yok: true } | { liderDegil: true } | { yetersiz: true, kasa: number } | { kasa: number, xp: number } | null} */
export function ceteCek({ chatJid, userJid, miktar }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const cete = ceteBul(q, chatJid, userJid)
      if (!cete) return { yok: true }
      if (cete.lider !== userJid) return { liderDegil: true }
      if (miktar > cete.kasa) return { yetersiz: true, kasa: cete.kasa }

      q.ceteKasa.run(-miktar, chatJid, cete.anahtar)
      q.xpAktar.run({ chat: chatJid, user: userJid, xp: miktar })
      return { kasa: cete.kasa - miktar, xp: q.oku.get(chatJid, userJid).xp }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Çete kasasından çekilemedi', 'Could not withdraw from gang vault'))
    return null
  }
}

/**
 * Harç peşin kesilir ve bota gider, dava düşse de iade edilmez. Davacı kaybederse aynı
 * miktarı öder, bu yüzden XP'si miktara yetmelidir.
 *
 * @returns {{ borclu: string } | { yetersiz: true, xp: number } | { fazla: true, azami: number }
 *   | { harc: number } | null}
 */
export function davaAc({ chatJid, davaci, sanik, miktar, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const borclu = [davaci, sanik].find((jid) => borcluMu(q, chatJid, jid, now))
      if (borclu) return { borclu }

      const harc = davaHarci(miktar)
      const xp = q.oku.get(chatJid, davaci)?.xp ?? 0
      if (xp < miktar + harc) return { yetersiz: true, xp }

      const azami = azamiDava(q.oku.get(chatJid, sanik)?.xp ?? 0)
      if (miktar > azami) return { fazla: true, azami }

      q.xpAktar.run({ chat: chatJid, user: davaci, xp: -harc })
      botaYaz(q, chatJid, davaci, -harc)
      return { harc }
    })()
  } catch (err) {
    logger.error({ err, chatJid, davaci }, t('Dava açılamadı', 'Could not open lawsuit'))
    return null
  }
}

/**
 * Kaybeden en çok cüzdanı kadar öder, eksiye düşmez. Kaybeden oylama sırasında borçlandıysa
 * ödeme yapılmaz, yoksa dava para kaçırma yolu olurdu.
 *
 * @returns {{ borclu: true } | { odenen: number, kazananXp: number, kaybedenXp: number } | null}
 */
export function davaOde({ chatJid, kazanan, kaybeden, miktar, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      if (borcluMu(q, chatJid, kaybeden, now)) return { borclu: true }

      const odenen = Math.min(miktar, q.oku.get(chatJid, kaybeden)?.xp ?? 0)
      q.xpAktar.run({ chat: chatJid, user: kaybeden, xp: -odenen })
      q.xpAktar.run({ chat: chatJid, user: kazanan, xp: odenen })
      return {
        odenen,
        kazananXp: q.oku.get(chatJid, kazanan).xp,
        kaybedenXp: q.oku.get(chatJid, kaybeden).xp,
      }
    })()
  } catch (err) {
    logger.error({ err, chatJid, kaybeden }, t('Dava ödemesi yazılamadı', 'Could not write lawsuit payment'))
    return null
  }
}

/**
 * Son 7 günün mesajları `gecmis`'ten, gece kuşu ve kumar sonuçları tüm zamanlardan gelir:
 * o tablolar haftalık tutulmaz.
 */
export function haftaOzeti({ chatJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    const haric = botJid ?? ''
    const yazanlar = q.ozetYazanlar.all(chatJid, istanbulDay(new Date(now - 6 * 86_400_000)), haric)
    return {
      toplamMesaj: yazanlar.reduce((t, y) => t + y.mesaj, 0),
      yazanlar: yazanlar.slice(0, 3),
      geceKusu: q.ozetGeceKusu.get(chatJid, haric) ?? null,
      kumarKazanan: q.kumarKazananlar.get(chatJid, 1) ?? null,
      kumarKaybeden: q.kumarKaybedenler.get(chatJid, 1) ?? null,
      sezonLideri: q.sezonSira.get(chatJid, haftaAnahtari(new Date(now)), 1) ?? null,
      baskan: gorevdekiBaskan(q, chatJid),
      hapiste: q.hapisListe.all(chatJid, now).length,
    }
  } catch (err) {
    logger.error({ err, chatJid }, t('Hafta özeti okunamadı', 'Could not read weekly summary'))
    return null
  }
}

/** `.profil` satırları için. */
export function sosyalDurum(chatJid, userJid, now = Date.now()) {
  try {
    const q = hazirla()
    if (!q) return {}

    return {
      es: q.esOku.get(chatJid, userJid)?.es_jid ?? null,
      meslek: meslekKoduyla(aktifMeslek(q, chatJid, userJid, now)?.kod) ?? null,
      cete: ceteBul(q, chatJid, userJid)?.ad ?? null,
      hapis: hapisDurumu(chatJid, userJid, now),
      baskan: gorevdekiBaskan(q, chatJid) === userJid,
    }
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Sosyal durum okunamadı', 'Could not read social status'))
    return {}
  }
}

/** .market fiyatı, olay dahil; komut listesi bunu yazar. */
// Yönetim panelinin market çarpanı (Faz 93, yüzde). Yalnızca ürünlere; key ve vitrin kendi ölçeğindedir.
const marketKatli = (tutar, chatJid) => Math.ceil((tutar * ayarDeger('marketFiyatKati', undefined, chatJid)) / 100)

export function marketFiyati(chatJid, fiyat, now = Date.now()) {
  const q = hazirla()
  const tutar = marketKatli(q ? kurOlcegi(fiyat, anlikKur(q, chatJid, now)) : fiyat, chatJid)
  return olayUygula(piyasaOlayi(chatJid, now), 'market', tutar)
}

/**
 * @returns {{ acik: object } | { borclu: true } | { yetersiz: true, xp: number }
 *   | { miktar: number, bitis: number, xp: number } | null}
 */
export function yatirimYap({ chatJid, userJid, miktar, risk, rnd = randomInt, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const acik = q.yatirimOku.get(chatJid, userJid)
      if (acik) return { acik }
      // Kredi parası tahsilatın dokunmadığı yatırıma kaçırılmasın.
      if (borcluMu(q, chatJid, userJid, now)) return { borclu: true }

      const xp = q.oku.get(chatJid, userJid)?.xp ?? 0
      if (xp < miktar) return { yetersiz: true, xp }

      const carpan = yatirimSonucu(risk, rnd(100), piyasaOlayi(chatJid, now).yatirim ?? 100)
      const bitis = now + YATIRIM_SAATI * SAAT_MS
      q.xpAktar.run({ chat: chatJid, user: userJid, xp: -miktar })
      q.yatirimYaz.run({ chat: chatJid, user: userJid, miktar, risk, carpan, bitis })
      return { miktar, bitis, xp: xp - miktar }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Yatırım yazılamadı', 'Could not write investment'))
    return null
  }
}

/**
 * Vadesi dolan yatırımı öder; dolmadıysa yalnızca durumu döner.
 *
 * @returns {{ yok: true } | { bekle: number, miktar: number, risk: string }
 *   | { miktar: number, odeme: number, carpan: number, risk: string, xp: number } | null}
 */
export function yatirimTopla({ chatJid, userJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const y = q.yatirimOku.get(chatJid, userJid)
      if (!y) return { yok: true }
      if (y.bitis > now) return { bekle: y.bitis, miktar: y.miktar, risk: y.risk }

      const odeme = Math.floor((y.miktar * y.carpan) / 100)
      q.yatirimSil.run(chatJid, userJid)
      if (odeme) q.xpAktar.run({ chat: chatJid, user: userJid, xp: odeme })
      return { miktar: y.miktar, odeme, carpan: y.carpan, risk: y.risk, xp: q.oku.get(chatJid, userJid)?.xp ?? 0 }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Yatırım toplanamadı', 'Could not collect investment'))
    return null
  }
}

/**
 * Vadesi geçmiş tefeci borcunu cüzdan ve bankadan alır, alacaklıya öder. Yetmezse borç
 * kalır, sonraki mesajlarda gelen paradan alınır. Cüzdan eksiye düşmez. Çağıran transaction içindedir.
 */
function tefeciTahsil(q, chatJid, userJid, now) {
  const tf = q.tefeciOku.get(chatJid, userJid)
  if (!tf) return
  if (tf.durum === 'teklif') {
    if (tf.teklif_bitis <= now) q.tefeciSil.run(chatJid, userJid)
    return
  }
  if (tf.vade > now) return

  const cuzdan = Math.max(0, q.oku.get(chatJid, userJid)?.xp ?? 0)
  const cuzdandan = Math.min(cuzdan, tf.borc)
  let bankadan = 0
  if (cuzdandan < tf.borc) {
    const { hesap } = faizIsle(q, chatJid, userJid, now)
    bankadan = Math.min(hesap.bakiye, tf.borc - cuzdandan)
    if (bankadan) {
      bankaKaydet(q, chatJid, userJid, {
        ...hesap, bakiye: hesap.bakiye - bankadan, bekleyen: Math.max(0, hesap.bekleyen - bankadan),
      })
    }
  }
  const alinan = cuzdandan + bankadan
  if (!alinan) return

  if (cuzdandan) q.xpAktar.run({ chat: chatJid, user: userJid, xp: -cuzdandan })
  q.xpAktar.run({ chat: chatJid, user: tf.alacakli, xp: alinan })
  if (alinan >= tf.borc) q.tefeciSil.run(chatJid, userJid)
  else q.tefeciBorc.run(tf.borc - alinan, chatJid, userJid)
}

/**
 * @returns {{ borclu: true } | { yetersiz: true, xp: number } | { borcVar: true } | { teklifVar: true }
 *   | { borc: number } | null}
 */
export function tefeciTeklif({ chatJid, alacakli, borclu, miktar, faiz, saat, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      tefeciTahsil(q, chatJid, borclu, now)
      const mevcut = q.tefeciOku.get(chatJid, borclu)
      if (mevcut?.durum === 'acik') return { borcVar: true }
      if (mevcut) return { teklifVar: true }
      if (borcluMu(q, chatJid, alacakli, now)) return { borclu: true }

      const xp = q.oku.get(chatJid, alacakli)?.xp ?? 0
      if (xp < miktar) return { yetersiz: true, xp }

      const borc = geriOdeme(miktar, faiz)
      q.tefeciYaz.run({
        chat: chatJid, borclu, alacakli, anapara: miktar, borc, saat, vade: 0,
        durum: 'teklif', teklifBitis: now + TEKLIF_SURESI_MS,
      })
      return { borc }
    })()
  } catch (err) {
    logger.error({ err, chatJid, alacakli, borclu }, t('Tefeci teklifi yazılamadı', 'Could not write loan shark offer'))
    return null
  }
}

/**
 * Borçlu teklifi kabul eder ya da reddeder. Alacaklının parası kabulde yeniden denetlenir.
 *
 * @returns {{ yok: true } | { reddedildi: true, alacakli: string } | { alacakliYetersiz: true, alacakli: string }
 *   | { anapara: number, borc: number, vade: number, alacakli: string, xp: number } | null}
 */
export function tefeciCevap({ chatJid, borclu, kabul, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      tefeciTahsil(q, chatJid, borclu, now)
      const tf = q.tefeciOku.get(chatJid, borclu)
      if (tf?.durum !== 'teklif') return { yok: true }

      if (!kabul) {
        q.tefeciSil.run(chatJid, borclu)
        return { reddedildi: true, alacakli: tf.alacakli }
      }
      const xp = q.oku.get(chatJid, tf.alacakli)?.xp ?? 0
      if (xp < tf.anapara || borcluMu(q, chatJid, tf.alacakli, now)) {
        q.tefeciSil.run(chatJid, borclu)
        return { alacakliYetersiz: true, alacakli: tf.alacakli }
      }

      const vade = now + tf.saat * SAAT_MS
      q.xpAktar.run({ chat: chatJid, user: tf.alacakli, xp: -tf.anapara })
      q.xpAktar.run({ chat: chatJid, user: borclu, xp: tf.anapara })
      q.tefeciYaz.run({
        chat: chatJid, borclu, alacakli: tf.alacakli, anapara: tf.anapara, borc: tf.borc, saat: tf.saat, vade,
        durum: 'acik', teklifBitis: 0,
      })
      return { anapara: tf.anapara, borc: tf.borc, vade, alacakli: tf.alacakli, xp: q.oku.get(chatJid, borclu).xp }
    })()
  } catch (err) {
    logger.error({ err, chatJid, borclu }, t('Tefeci cevabı yazılamadı', 'Could not write loan shark answer'))
    return null
  }
}

/**
 * Borçlu cüzdanından öder. `miktar` null ise borcun tamamı.
 *
 * @returns {{ yok: true } | { yetersiz: true, xp: number } | { odenen: number, kalan: number, alacakli: string, xp: number } | null}
 */
export function tefeciOde({ chatJid, borclu, miktar = null, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      tefeciTahsil(q, chatJid, borclu, now)
      const tf = q.tefeciOku.get(chatJid, borclu)
      if (tf?.durum !== 'acik') return { yok: true }

      const odenen = Math.min(miktar ?? tf.borc, tf.borc)
      const xp = q.oku.get(chatJid, borclu)?.xp ?? 0
      if (odenen <= 0 || xp < odenen) return { yetersiz: true, xp }

      q.xpAktar.run({ chat: chatJid, user: borclu, xp: -odenen })
      q.xpAktar.run({ chat: chatJid, user: tf.alacakli, xp: odenen })
      if (odenen >= tf.borc) q.tefeciSil.run(chatJid, borclu)
      else q.tefeciBorc.run(tf.borc - odenen, chatJid, borclu)
      return { odenen, kalan: tf.borc - odenen, alacakli: tf.alacakli, xp: xp - odenen }
    })()
  } catch (err) {
    logger.error({ err, chatJid, borclu }, t('Tefeci ödemesi yazılamadı', 'Could not write loan shark payment'))
    return null
  }
}

/** @returns {{ borc: object | null, alacaklar: object[] } | null} */
export function tefeciDurumu({ chatJid, userJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      tefeciTahsil(q, chatJid, userJid, now)
      return { borc: q.tefeciOku.get(chatJid, userJid) ?? null, alacaklar: q.tefeciAlacaklar.all(chatJid, userJid) }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Tefeci durumu okunamadı', 'Could not read loan shark status'))
    return null
  }
}

export { RISKLER }

/**
 * Grubun bugünkü wordle tahtası ve kişinin kalan hakkı. Tahta gruba aittir: biri bilince
 * kelime herkese görünür, gün kapanır. Kişi tahtası olsaydı bilenin mesajı kopyalanırdı.
 *
 * @returns {{ deneme: number, toplam: number, cozen: string | null }}
 */
export function wordleDurumu(chatJid, userJid, gun) {
  try {
    const q = hazirla()
    const grup = q?.wordleGrupOku.get(chatJid, gun)
    return {
      deneme: q?.wordleOku.get(chatJid, userJid, gun)?.deneme ?? 0,
      toplam: grup?.toplam ?? 0,
      cozen: grup?.cozen ?? null,
    }
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Wordle durumu okunamadı', 'Could not read wordle status'))
    return { deneme: 0, toplam: 0, cozen: null }
  }
}

/**
 * Bir wordle tahminini sayar. Gün kapandıysa ya da kişinin hakkı bittiyse yazmaz: TDK
 * isteğini beklerken başkası kelimeyi bilmiş ya da aynı kişinin iki tahmini gelmiş olabilir.
 *
 * @returns {{ kapandi: string } | { hakYok: true } | { kabul: true, deneme: number, toplam: number } | null}
 *   kapandi: bilenin JID'i. null: veritabanı yok.
 */
export function wordleKaydet({ chatJid, userJid, gun, dogru, hak }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const grup = q.wordleGrupOku.get(chatJid, gun)
      if (grup?.cozen) return { kapandi: grup.cozen }

      const kisi = q.wordleOku.get(chatJid, userJid, gun)
      const deneme = kisi?.deneme ?? 0
      // cozuldu: aynı gün eski (kişisel tahtalı) sürümde bilen ikinci kez ödül almasın.
      if (deneme >= hak || kisi?.cozuldu) return { hakYok: true }

      const toplam = (grup?.toplam ?? 0) + 1
      q.wordleYaz.run({ chat: chatJid, user: userJid, gun, deneme: deneme + 1, cozuldu: dogru ? 1 : 0 })
      q.wordleGrupYaz.run({ chat: chatJid, gun, toplam, cozen: dogru ? userJid : null })
      return { kabul: true, deneme: deneme + 1, toplam }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Wordle tahmini yazılamadı', 'Could not write wordle guess'))
    return null
  }
}

/**
 * Kişinin bütün varlığı, bugün nakde çevrilse ne edeceğiyle (.servet). Hiçbir şey yazmaz:
 * faiz, kira ve kredi faizi yalnızca gösterim için hesaplanır. Coin bozdurma kuruyla, mülk
 * satış fiyatıyla, hisse son işlenen fiyatla sayılır; borsa burada ilerletilmez.
 */
function servetHesapla(q, chatJid, userJid, now, { coinKur, gunKur, faiz, kriptoUsd, kriptoKur }, gercek = false) {
  const saat = Math.floor(now / SAAT_MS)
  const cuzdan = q.oku.get(chatJid, userJid)?.xp ?? 0

  const h = q.bankaOku.get(chatJid, userJid)
  const biriken = h?.faiz_saat ? faizIslet(h.bakiye, h.bekleyen, saat - h.faiz_saat, h.faiz_artik, faiz).faiz : 0
  const banka = h && (gercek || !bankaEngel(chatJid,userJid,now)) ? h.bakiye + gelirAktar(q,chatJid,userJid,'madenci',now,biriken,'faiz',false) : 0

  const coinAdet = q.coinOku.get(chatJid, userJid)?.bakiye ?? 0
  const coin = bozdurmaDegeri(coinAdet, coinKur)
  const kriptoBirim = q.kriptoOku.get(chatJid, userJid)?.birim ?? 0
  const kripto = kriptoUsd ? sulySatisDegeri(kriptoBirim, kriptoUsd, kriptoKur) : 0

  const nftAdet = kbHazirla().nftlerim.all(chatJid, userJid)
  const nft = kriptoUsd ? sulySatisDegeri(nftBirimi(nftAdet), kriptoUsd, kriptoKur) : 0

  let mulk = 0
  const mulkSatirlari = q.mulkleriOku.all(chatJid, userJid)
  const kat = mulkSatirlari.length ? coinFiyatKati(q, chatJid) : 1
  for (const satir of mulkSatirlari) {
    const m = MULKLER.find((x) => x.kod === satir.kod)
    if (m) mulk += satir.adet * bozdurmaDegeri(mulkAnlik(m, kat, chatJid), gunKur) + kiraIsle(q, chatJid, userJid, satir, m, now, kat, false).bekleyen
  }

  const borsa = q.portfoyDegerleri.all(chatJid, userJid).reduce((tf, p) => tf + Math.floor(p.adet * p.fiyat), 0)
  const yatirim = q.yatirimOku.get(chatJid, userJid)?.miktar ?? 0
  const alacak = q.tefeciAlacaklar.all(chatJid, userJid).reduce((tf, r) => tf + r.borc, 0)
  // Offshore gizlidir: kişinin kendisi dışında kimseye gösterilmez, net servete ve sıralamaya girmez.
  const offshore = kbHazirla().offshoreOku.get(chatJid, userJid)?.miktar ?? 0

  const k = q.krediOku.get(chatJid, userJid)
  const kredi = k
    ? borcIslet(k.borc, Math.max(0, Math.min(saat, Math.floor(k.vade / SAAT_MS)) - k.faiz_saat), krediFaizi(faiz, k.fark ?? KREDI_FAIZ_FARKI))
    : 0
  const tf = q.tefeciOku.get(chatJid, userJid)
  const tefeci = tf?.durum === 'acik' ? tf.borc : 0

  const varlik = Math.max(0, cuzdan) + banka + coin + kripto + nft + mulk + borsa + yatirim + alacak
  const borc = Math.max(0, -cuzdan) + kredi + tefeci
  return { cuzdan, banka, coinAdet, coin, kriptoBirim, kripto, nftAdet: nftAdet.length, nft, mulk, borsa, yatirim, alacak, offshore, kredi, tefeci, varlik, borc, net: varlik - borc }
}

function servetKurlari(q, chatJid, now) {
  return {
    coinKur: bozdurmaKuru(q, chatJid, now),
    gunKur: gununEkonomisi(q, chatJid, now).kur,
    faiz: bankaFaizi(q, chatJid),
    kriptoUsd: q.kriptoFiyatOku.get(SULY.sembol)?.usd ?? 0,
    kriptoKur: kriptoKuru(q, chatJid, now),
  }
}

/** @returns {ReturnType<typeof servetHesapla> | null} */
export function servetDurumu({ chatJid, userJid, now = Date.now() }) {
  siberZaman(chatJid, now)
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => servetHesapla(q, chatJid, hesapKimligi(userJid), now, servetKurlari(q, chatJid, now)))()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Servet okunamadı', 'Could not read wealth'))
    return null
  }
}

/** Net servete göre sıralama; bot sayılmaz. @returns {{ user_jid: string, net: number }[]} */
export function servetSiralama({ chatJid, limit = 10, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return []

    return getDb().transaction(() => {
      const kurlar = servetKurlari(q, chatJid, now)
      return q.servetUyeleri.all(chatJid)
        .filter((r) => !botKimlikleri.has(r.user_jid))
        .map((r) => ({ user_jid: r.user_jid, net: servetHesapla(q, chatJid, r.user_jid, now, kurlar).net }))
        .filter((r) => r.net !== 0)
        .sort((a, b) => b.net - a.net)
        .slice(0, limit)
    })()
  } catch (err) {
    logger.error({ err, chatJid }, t('Servet sıralaması okunamadı', 'Could not read wealth ranking'))
    return []
  }
}

/** .kumarkarnem: toplam karne ve oyun dökümü. @returns {{ toplam: object | null, oyunlar: object[] }} */
export function kumarKarnesi(chatJid, userJid) {
  try {
    const q = hazirla()
    if (!q) return { toplam: null, oyunlar: [] }
    return { toplam: q.kumarKarneOku.get(chatJid, userJid) ?? null, oyunlar: q.kumarOyunlariOku.all(chatJid, userJid) }
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Kumar karnesi okunamadı', 'Could not read gambling record'))
    return { toplam: null, oyunlar: [] }
  }
}

/** Kişinin bu kumar oyununu kaç kez oynadığı (kumar_oyun tablosundan). */
export function kumarOyunSayisi(chatJid, userJid, oyun) {
  try {
    const q = hazirla()
    if (!q) return 0
    return q.kumarOyunSayisiOku.get(chatJid, userJid, oyun)?.games ?? 0
  } catch (err) {
    logger.error({ err, chatJid, userJid, oyun }, t('Kumar oyun sayısı okunamadı', 'Could not read gambling game count'))
    return 0
  }
}

// --- .pet ---

let petSorgulari = null

function petHazirla() {
  if (petSorgulari) return petSorgulari
  const db = getDb()
  if (!db) return null
  petSorgulari = {
    oku: db.prepare('SELECT * FROM pet WHERE chat_jid = ? AND user_jid = ?'),
    sil: db.prepare('DELETE FROM pet WHERE chat_jid = ? AND user_jid = ?'),
    yaz: db.prepare(`
      INSERT INTO pet (chat_jid, user_jid, tur, ad, tokluk, mutluluk, guncelleme, pet_xp, son_oyun, son_hediye, dogum)
      VALUES (@chat_jid, @user_jid, @tur, @ad, @tokluk, @mutluluk, @guncelleme, @pet_xp, @son_oyun, @son_hediye, @dogum)
      ON CONFLICT (chat_jid, user_jid) DO UPDATE SET
        tur = excluded.tur, ad = excluded.ad, tokluk = excluded.tokluk, mutluluk = excluded.mutluluk,
        guncelleme = excluded.guncelleme, pet_xp = excluded.pet_xp, son_oyun = excluded.son_oyun,
        son_hediye = excluded.son_hediye
    `),
    hepsi: db.prepare('SELECT * FROM pet WHERE chat_jid = ?'),
  }
  return petSorgulari
}

/**
 * Hayvanı okuyup işlemi tek transaction'da yapar. Kaçmış hayvan burada silinir: bot kendiliğinden
 * yazmadığı için kaçış sahibinin ilk `.pet` okumasında ortaya çıkar.
 */
function petIslem(chatJid, userJid, now, fn) {
  try {
    const q = hazirla()
    const p = petHazirla()
    if (!q || !p) return null
    return getDb().transaction(() => {
      const pet = p.oku.get(chatJid, userJid)
      if (!pet) return fn(null, null, q, p)
      if (kactiMi(pet, now)) {
        p.sil.run(chatJid, userJid)
        return { kacti: true, pet }
      }
      return fn(pet, petDurumu(pet, now), q, p)
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('.pet yazılamadı', 'Could not write .pet'))
    return null
  }
}

/** Değerleri şimdiye işleyip yazar: tokluk ve mutluluk `guncelleme` anına göre saklanır. */
function petKaydet(p, pet, d, now, degisim = {}) {
  const yeni = { ...pet, tokluk: d.tokluk, mutluluk: d.mutluluk, guncelleme: now, ...degisim }
  p.yaz.run(yeni)
  return yeni
}

/** @returns {{ yok: true } | { kacti: true, pet } | { pet, durum } | null} */
export function petOku({ chatJid, userJid, now = Date.now() }) {
  return petIslem(chatJid, userJid, now, (pet, d) => (pet ? { pet, durum: d } : { yok: true }))
}

/** Satın alma ücreti yanar, market gibi. */
export function petSahiplen({ chatJid, userJid, tur, ad, now = Date.now() }) {
  return petIslem(chatJid, userJid, now, (pet, _d, q, p) => {
    if (pet) return { zatenVar: pet }
    const fiyat = kurOlcegi(PET_TURLERI[tur].fiyat, anlikKur(q, chatJid, now))
    const xp = q.oku.get(chatJid, userJid)?.xp ?? 0
    if (fiyat > xp) return { yetersiz: true, xp, fiyat }
    q.xpAktar.run({ chat: chatJid, user: userJid, xp: -fiyat })
    const yeni = {
      chat_jid: chatJid, user_jid: userJid, tur, ad, tokluk: 80, mutluluk: 80, guncelleme: now,
      pet_xp: 0, son_oyun: 0, son_hediye: 0, dogum: now,
    }
    p.yaz.run(yeni)
    return { pet: yeni, fiyat, xp: xp - fiyat }
  })
}

export function petBesle({ chatJid, userJid, now = Date.now() }) {
  return petIslem(chatJid, userJid, now, (pet, d, q, p) => {
    if (!pet) return { yok: true }
    if (d.tokluk > 100 - MAMA_TOKLUK) return { tok: true, pet, durum: d }
    const fiyat = kurOlcegi(MAMA_FIYATI, anlikKur(q, chatJid, now))
    const xp = q.oku.get(chatJid, userJid)?.xp ?? 0
    if (fiyat > xp) return { yetersiz: true, xp, fiyat }
    q.xpAktar.run({ chat: chatJid, user: userJid, xp: -fiyat })
    const yeni = petKaydet(p, pet, { ...d, tokluk: Math.min(100, d.tokluk + MAMA_TOKLUK) }, now,
      { pet_xp: pet.pet_xp + BESLE_PET_XP })
    return { pet: yeni, fiyat, xp: xp - fiyat, oncekiXp: pet.pet_xp }
  })
}

export function petOyna({ chatJid, userJid, now = Date.now() }) {
  return petIslem(chatJid, userJid, now, (pet, d, _q, p) => {
    if (!pet) return { yok: true }
    if (pet.son_oyun && now - pet.son_oyun < OYUN_BEKLEME_MS) return { bekle: pet.son_oyun + OYUN_BEKLEME_MS - now, pet }
    if (d.tokluk < 20) return { ac: true, pet }
    const yeni = petKaydet(p, pet, { ...d, mutluluk: Math.min(100, d.mutluluk + OYUN_MUTLULUK) }, now,
      { pet_xp: pet.pet_xp + OYNA_PET_XP, son_oyun: now })
    return { pet: yeni, oncekiXp: pet.pet_xp }
  })
}

/** Günde bir hediye. XP basar ama oyun ödülü gibi kurun kareköküyle büyür, mama doğrusal büyür. */
export function petHediye({ chatJid, userJid, now = Date.now() }) {
  return petIslem(chatJid, userJid, now, (pet, d, _q, p) => {
    if (!pet) return { yok: true }
    if (pet.son_hediye && now - pet.son_hediye < HEDIYE_BEKLEME_MS) return { bekle: pet.son_hediye + HEDIYE_BEKLEME_MS - now, pet }
    if (d.tokluk < HEDIYE_ESIGI || d.mutluluk < HEDIYE_ESIGI) return { isteksiz: true, pet, durum: d }
    const taban = hediyeTabani(pet, d)
    petKaydet(p, pet, d, now, { son_hediye: now })
    return { pet, xp: oyunOdulu({ chatJid, userJid, amount: taban, at: now }) }
  })
}

export function petAdDegistir({ chatJid, userJid, ad, now = Date.now() }) {
  return petIslem(chatJid, userJid, now, (pet, d, _q, p) => {
    if (!pet) return { yok: true }
    return { pet: petKaydet(p, pet, d, now, { ad }), eski: pet.ad }
  })
}

export function petBirak({ chatJid, userJid, now = Date.now() }) {
  return petIslem(chatJid, userJid, now, (pet, _d, _q, p) => {
    if (!pet) return { yok: true }
    p.sil.run(chatJid, userJid)
    return { pet }
  })
}

/** .pet top: pet XP sırası. Kaçmış hayvan listelenmez; satırı sahibi `.pet` yazınca silinir. */
export function petSiralamasi(chatJid, limit = 10, now = Date.now()) {
  try {
    const p = petHazirla()
    if (!p) return []
    return p.hepsi.all(chatJid)
      .filter((pet) => !kactiMi(pet, now))
      .sort((a, b) => b.pet_xp - a.pet_xp)
      .slice(0, limit)
  } catch (err) {
    logger.error({ err, chatJid }, t('Pet sıralaması okunamadı', 'Could not read pet ranking'))
    return []
  }
}

/** Komut listesinde yazan güncel fiyat. */
export function petFiyati(chatJid, fiyat, now = Date.now()) {
  const q = hazirla()
  return q ? kurOlcegi(fiyat, anlikKur(q, chatJid, now)) : fiyat
}

// --- .kripto (Suly) ---------------------------------------------------------------------------
// Kurallar lib/kripto.js'tedir. Fiyat dış servisten komut katmanında alınır, buraya `usd` gelir ve
// her işlemde kaydedilir: para arzı senkron hesaplandığı için Suly'yi son işlem fiyatıyla sayar.

/** Panelin Suly sayfası: dolaşımdaki Suly (bot hariç) ve son 30 günün açılış kurları, eskiden yeniye. */
export function sulyPiyasasi({ chatJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null
    return {
      dolasim: q.arzKripto.get(chatJid, botJid ?? '').t,
      kurlar: q.kurGecmisi.all(chatJid, istanbulDay(new Date(now - 30 * 24 * SAAT_MS))),
    }
  } catch (err) {
    logger.error({ err, chatJid }, t('Suly piyasası okunamadı', 'Could not read Suly market'))
    return null
  }
}

/** Panelin coin borsası: dolaşımdaki coin (bot hariç) ve son 30 günün açılış kuru ile piyasası. */
export function coinPiyasasi({ chatJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null
    return {
      dolasim: q.arzCoin.get(chatJid, botJid ?? '').t,
      gecmis: q.ekonomiSerisi.all(chatJid, istanbulDay(new Date(now - 30 * 24 * SAAT_MS))),
    }
  } catch (err) {
    logger.error({ err, chatJid }, t('Coin piyasası okunamadı', 'Could not read coin market'))
    return null
  }
}

/** @returns {{ birim: number, kur: number, fiyat: { usd: number, zaman: number } | null } | null} */
export function kriptoDurumu({ chatJid, userJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null
    return {
      birim: q.kriptoOku.get(chatJid, hesapKimligi(userJid))?.birim ?? 0,
      kur: kriptoKuru(q, chatJid, now),
      alisKur: alisKuru(q, chatJid, now),
      fiyat: q.kriptoFiyatOku.get(SULY.sembol) ?? null,
    }
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Kripto durumu okunamadı', 'Could not read crypto status'))
    return null
  }
}

/**
 * XP ile Suly alır, ödenen XP yanar (coin gibi); Suly arzda sayıldığı için piyasa değişmez.
 * Borçlu alamaz: Suly tahsilata girmediği için kredi parası ona çevrilip borçtan kaçılırdı.
 * Ücret yukarı yuvarlanır, küçük alımlar bedavaya gelmesin. `xpButce` verilirse `birim` o XP'nin aldığı en
 * çok Suly'dir (8 basamağa kadar küsuratlı), ücret bütçeyi geçmez.
 *
 * @returns {{ borclu: true } | { azXp: true, fiyat: number } | { yetersiz: true, xp: number, ucret: number }
 *   | { birim: number, alinan: number, xp: number, ucret: number, kur: number } | null}
 */
export function kriptoAl({ chatJid, userJid, birim, xpButce, usd, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      if (borcluMu(q, chatJid, userJid, now)) return { borclu: true }

      q.kriptoFiyatYaz.run(SULY.sembol, usd, now)
      const kur = alisKuru(q, chatJid, now)
      const fiyat = sulyFiyati(usd, kur)
      const ucretOf = (b) => Math.max(1, Math.ceil((b / BIRIM) * fiyat))
      if (xpButce !== undefined) {
        birim = Math.floor((xpButce / fiyat) * BIRIM)
        // Kayan nokta yuvarlaması ücreti bütçenin bir iki XP üstüne çıkarabilir.
        while (birim > 0 && ucretOf(birim) > xpButce) birim -= Math.max(1, Math.ceil(birim * 1e-12))
        if (birim < 1) return { azXp: true, fiyat }
      }
      const ucret = ucretOf(birim)
      const xp = q.oku.get(chatJid, userJid)?.xp ?? 0
      if (ucret > xp) return { yetersiz: true, xp, ucret }

      const yeni = (q.kriptoOku.get(chatJid, userJid)?.birim ?? 0) + birim
      q.xpAktar.run({ chat: chatJid, user: userJid, xp: -ucret })
      q.kriptoYaz.run(chatJid, userJid, yeni)
      return { birim: yeni, alinan: birim, xp: xp - ucret, ucret, kur }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Suly alınamadı', 'Could not buy Suly'))
    return null
  }
}

/** Ödeme ve kesintiyi yazar, bakiyeyi düşürür; çağıran transaction içindedir. */
function kriptoCikar(q, chatJid, userJid, eldeki, birim, usd, now) {
  const kur = kriptoKuru(q, chatJid, now)
  const odeme = sulySatisDegeri(birim, usd, kur)
  if (eldeki - birim > 0) q.kriptoYaz.run(chatJid, userJid, eldeki - birim)
  else q.kriptoSil.run(chatJid, userJid)
  return { odeme, kesinti: sulyDegeri(birim, usd, kur) - odeme, kalan: eldeki - birim }
}

/**
 * Suly satar: değerin %99'u cüzdana, %1 hazineye. `birim` null ise hepsi.
 *
 * @returns {{ yetersiz: true, birim: number } | { birim: number, kazanc: number, kesinti: number, xp: number } | null}
 */
export function kriptoSat({ chatJid, userJid, birim = null, usd, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null

    return getDb().transaction(() => {
      const eldeki = q.kriptoOku.get(chatJid, userJid)?.birim ?? 0
      const satilan = birim ?? eldeki
      if (!satilan || satilan > eldeki) return { yetersiz: true, birim: eldeki }

      q.kriptoFiyatYaz.run(SULY.sembol, usd, now)
      gununEkonomisi(q, chatJid, now)
      const { odeme, kesinti, kalan } = kriptoCikar(q, chatJid, userJid, eldeki, satilan, usd, now)
      q.xpAktar.run({ chat: chatJid, user: userJid, xp: odeme })
      kasayaYatir(q, chatJid, kesinti, now)
      return { birim: kalan, satilan, kazanc: odeme, kesinti, xp: q.oku.get(chatJid, userJid)?.xp ?? 0 }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Suly satılamadı', 'Could not sell Suly'))
    return null
  }
}

/**
 * Yalnızca sahibin `.haciz`'i: Suly kesintisiz değeriyle hazineye geçer. Eldekinden
 * fazlası istenirse hepsi alınır. `.hacizall`, soygun ve bakanlar Suly'ye dokunmaz.
 *
 * @returns {{ kapali: true } | { yok: true } | { alinan: number, kalan: number, kasaya: number } | null}
 */
export function kriptoHaciz({ chatJid, userJid, birim = null, usd, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null
    if (!botJid) return { kapali: true }

    return getDb().transaction(() => {
      const eldeki = q.kriptoOku.get(chatJid, userJid)?.birim ?? 0
      if (!eldeki) return { yok: true }

      const alinan = Math.min(birim ?? eldeki, eldeki)
      q.kriptoFiyatYaz.run(SULY.sembol, usd, now)
      gununEkonomisi(q, chatJid, now)
      const { odeme, kesinti, kalan } = kriptoCikar(q, chatJid, userJid, eldeki, alinan, usd, now)
      kasayaYatir(q, chatJid, odeme + kesinti, now)
      return { alinan, kalan, kasaya: odeme + kesinti }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Suly haczedilemedi', 'Could not seize Suly'))
    return null
  }
}

// --- Reborn (lib/reborn.js) ---

/** Reborn anındaki en zenginler; çağıran transaction içindedir. */
function rebornZenginleri(q, chatJid, now, gercek = false) {
  const kurlar = servetKurlari(q, chatJid, now)
  return q.servetUyeleri.all(chatJid)
    .filter((r) => !botKimlikleri.has(r.user_jid))
    .map((r) => ({ user_jid: r.user_jid, servet: servetHesapla(q, chatJid, r.user_jid, now, kurlar, gercek).net }))
    .filter((r) => r.servet > 0)
    .sort((a, b) => b.servet - a.servet)
    .slice(0, YILDIZ_ADEDI)
}

const siradakiReborn = (db, chatJid) => (db.prepare('SELECT MAX(no) AS n FROM reborn WHERE chat_jid = ?').get(chatJid).n ?? 0) + 1

/**
 * Hiçbir şey yazmaz: sahibe, oylamayı başlatmadan önce neyin silineceğini gösterir.
 * @returns {{ no: number, uye: number, arz: number, kur: number, kasa: number, zenginler: { user_jid: string, servet: number }[] } | null}
 */
export function rebornOnizle({ chatJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null
    const db = getDb()

    return db.transaction(() => ({
      no: siradakiReborn(db, chatJid),
      uye: q.servetUyeleri.all(chatJid).filter((r) => !botKimlikleri.has(r.user_jid)).length,
      arz: paraArzi(q, chatJid, now),
      kur: anlikKur(q, chatJid, now),
      kasa: (q.oku.get(chatJid, botJid)?.xp ?? 0) + (q.bankaOku.get(chatJid, botJid)?.bakiye ?? 0),
      zenginler: rebornZenginleri(q, chatJid, now),
    }))()
  } catch (err) {
    logger.error({ err, chatJid }, t('Reborn önizlemesi okunamadı', 'Could not read reborn preview'))
    return null
  }
}

/**
 * Grubun ekonomisini sıfırlar: cüzdanlar, `SILINEN_TABLOLAR`, çete kasaları ve hazine. Sayaçlar, kart, pet,
 * evlilik, makam, unvan, kumar karnesi ve şampiyonluk kalır. En zenginler ve son kur silinmeden önce
 * `reborn` tablolarına yazılır. Tek transaction'dır, yarıda kalırsa hiçbir şey değişmez.
 * Yedeği çağıran alır (games/reborn.js).
 *
 * @returns {{ no: number, arz: number, kur: number, zenginler: { user_jid: string, servet: number }[] } | null}
 */
export function rebornYap({ chatJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q || !botJid) return null
    const db = getDb()

    const sonuc = db.transaction(() => {
      ilerletSiber(chatJid, now)
      const zenginler = rebornZenginleri(q, chatJid, now, true)
      const arz = paraArzi(q, chatJid, now)
      const kur = anlikKur(q, chatJid, now)
      const no = siradakiReborn(db, chatJid)

      db.prepare('INSERT INTO reborn (chat_jid, no, zaman, arz, kur) VALUES (?, ?, ?, ?, ?)').run(chatJid, no, now, arz, kur)
      const zenginYaz = db.prepare('INSERT INTO reborn_zengin (chat_jid, no, sira, user_jid, servet) VALUES (?, ?, ?, ?, ?)')
      zenginler.forEach((z, i) => zenginYaz.run(chatJid, no, i + 1, z.user_jid, z.servet))

      // Tablo adları sabit listeden gelir, kullanıcı girdisi değildir.
      for (const tablo of SILINEN_TABLOLAR) db.prepare(`DELETE FROM ${tablo} WHERE chat_jid = ?`).run(chatJid)
      db.prepare('UPDATE stats SET xp = 0 WHERE chat_jid = ?').run(chatJid)
      db.prepare('UPDATE cete SET kasa = 0 WHERE chat_jid = ?').run(chatJid)

      // Ekonomi seviyesi yükselir (Faz 140): kur tabanı ve ödüller büyür, hazine tohumu yeni seviyenin 1 coinidir.
      const eskiSeviye = seviyeOku(chatJid)
      const seviye = Math.min(eskiSeviye + 1, SON_SEVIYE)
      db.prepare('INSERT OR REPLACE INTO ekonomi_seviye (chat_jid, seviye) VALUES (?, ?)').run(chatJid, seviye)

      kasayaYatir(q, chatJid, kurTabani(seviye), now)
      // Donmuş ekonomi reborn'la çözülür (Faz 105).
      paraCoz(chatJid)
      return { no, arz, kur, zenginler, seviye, yukseldi: seviye > eskiSeviye }
    })()

    // Günün ekonomi kaydı silindi: bellekteki "bugün yazıldı" notu kalırsa yeni kayıt ertesi güne kalırdı.
    ekonomiDenetimi.delete(chatJid)
    return sonuc
  } catch (err) {
    logger.error({ err, chatJid }, t('Reborn uygulanamadı', 'Could not apply reborn'))
    return null
  }
}

/** Grubun son reborn'u. @returns {{ no: number, zaman: number } | null} */
export function sonReborn(chatJid) {
  try {
    return getDb()?.prepare('SELECT no, zaman FROM reborn WHERE chat_jid = ? ORDER BY no DESC LIMIT 1').get(chatJid) ?? null
  } catch (err) {
    logger.error({ err, chatJid }, t('Reborn okunamadı', 'Could not read reborn'))
    return null
  }
}

/** Reborn'dan sonraki gizli şans penceresi açık mı (lib/reborn.js:REBORN_SANS_MS). */
export function rebornSansiVar(chatJid, now = Date.now()) {
  const son = sonReborn(chatJid)
  return Boolean(son) && now >= son.zaman && now - son.zaman < REBORN_SANS_MS
}

/** Kişinin kaç reborn'da en zenginler arasında olduğu (.profil). */
export function rebornYildizi(chatJid, userJid) {
  try {
    return getDb()?.prepare('SELECT COUNT(*) AS n FROM reborn_zengin WHERE chat_jid = ? AND user_jid = ?').get(chatJid, userJid).n ?? 0
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Reborn yıldızı okunamadı', 'Could not read reborn star'))
    return 0
  }
}

/**
 * Sosyal profilin vitrini (Faz 72): unvan, şampiyonluk, devir zengini, makamlar, meslek, çete, eş, pet.
 * Okumadır; kaçmış pet gösterilmez ama silinmez (silmek sahibinin `.pet`'inin işi).
 */
export function profilVitrini(chatJid, userJid, now = Date.now()) {
  try {
    const d = getDb()
    if (!d) return null
    const tablo = (ad) => Boolean(d.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(ad))
    const sosyal = sosyalDurum(chatJid, userJid, now)
    const makamlar = tablo('makam') ? d.prepare('SELECT makam FROM makam WHERE chat_jid = ? AND user_jid = ?').all(chatJid, userJid).map((m) => m.makam) : []
    if (sosyal.baskan && !makamlar.includes('baskan')) makamlar.unshift('baskan')
    const pet = tablo('pet') ? d.prepare('SELECT tur, ad, tokluk, guncelleme FROM pet WHERE chat_jid = ? AND user_jid = ?').get(chatJid, userJid) : null
    return {
      unvan: marketDurumu(chatJid, userJid, now).unvan || '',
      sampiyon: sampiyonlukSayisi(chatJid, userJid),
      yildiz: rebornYildizi(chatJid, userJid),
      makamlar,
      meslek: sosyal.meslek?.ad ?? '',
      cete: sosyal.cete ?? '',
      es: sosyal.es ?? '',
      hapis: Boolean(sosyal.hapis),
      nftler: nftListesi(chatJid, userJid).map((r) => r.no),
      pet: pet && PET_TURLERI[pet.tur] && !kactiMi(pet, now) ? { emoji: PET_TURLERI[pet.tur].emoji, tur: PET_TURLERI[pet.tur].ad, ad: pet.ad } : null,
    }
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Profil vitrini okunamadı', 'Could not read profile showcase'))
    return null
  }
}

// --- Kara borsa: .sulymarket, .hack, .çete baskın, .nft (lib/sulymarket.js, lib/nft.js) ---

let kbSorgulari = null

function kbHazirla() {
  if (kbSorgulari) return kbSorgulari
  const db = getDb()
  if (!db) return null
  kbSorgulari = {
    envanter: db.prepare('SELECT kod, adet FROM karaborsa WHERE chat_jid = ? AND user_jid = ? AND adet > 0'),
    adet: db.prepare('SELECT adet FROM karaborsa WHERE chat_jid = ? AND user_jid = ? AND kod = ?'),
    ekle: db.prepare(`
      INSERT INTO karaborsa (chat_jid, user_jid, kod, adet) VALUES (?, ?, ?, ?)
      ON CONFLICT (chat_jid, user_jid, kod) DO UPDATE SET adet = adet + excluded.adet
    `),
    azalt: db.prepare('UPDATE karaborsa SET adet = adet - 1 WHERE chat_jid = ? AND user_jid = ? AND kod = ? AND adet > 0'),
    hackOku: db.prepare('SELECT * FROM hack WHERE chat_jid = ? AND user_jid = ?'),
    hackYaz: db.prepare(`
      INSERT INTO hack (chat_jid, user_jid, day, adet, korunma_until, duvar_until) VALUES (@chat, @user, @gun, @adet, @korunma, @duvar)
      ON CONFLICT (chat_jid, user_jid) DO UPDATE SET
        day = excluded.day, adet = excluded.adet, korunma_until = excluded.korunma_until, duvar_until = excluded.duvar_until
    `),
    cephane: db.prepare('SELECT kod, adet FROM cete_silah WHERE chat_jid = ? AND anahtar = ? AND adet > 0'),
    cephaneEkle: db.prepare(`
      INSERT INTO cete_silah (chat_jid, anahtar, kod, adet) VALUES (?, ?, ?, ?)
      ON CONFLICT (chat_jid, anahtar, kod) DO UPDATE SET adet = adet + excluded.adet
    `),
    cephaneSil: db.prepare('DELETE FROM cete_silah WHERE chat_jid = ? AND anahtar = ?'),
    baskinOku: db.prepare('SELECT * FROM cete_baskin WHERE chat_jid = ? AND anahtar = ?'),
    saldiriYaz: db.prepare(`
      INSERT INTO cete_baskin (chat_jid, anahtar, son_saldiri) VALUES (?, ?, ?)
      ON CONFLICT (chat_jid, anahtar) DO UPDATE SET son_saldiri = excluded.son_saldiri
    `),
    korunmaYaz: db.prepare(`
      INSERT INTO cete_baskin (chat_jid, anahtar, korunma_until) VALUES (?, ?, ?)
      ON CONFLICT (chat_jid, anahtar) DO UPDATE SET korunma_until = excluded.korunma_until
    `),
    baskinSil: db.prepare('DELETE FROM cete_baskin WHERE chat_jid = ? AND anahtar = ?'),
    nftOku: db.prepare('SELECT * FROM nft WHERE chat_jid = ? AND no = ?'),
    nftler: db.prepare('SELECT * FROM nft WHERE chat_jid = ? ORDER BY no'),
    nftlerim: db.prepare('SELECT * FROM nft WHERE chat_jid = ? AND user_jid = ? ORDER BY no'),
    nftMarketten: db.prepare('INSERT INTO nft (chat_jid, no, user_jid, alis) VALUES (?, ?, ?, ?)'),
    nftYaz: db.prepare(`
      INSERT INTO nft (chat_jid, no, user_jid, fiyat) VALUES (?, ?, ?, ?)
      ON CONFLICT (chat_jid, no) DO UPDATE SET user_jid = excluded.user_jid, fiyat = excluded.fiyat
    `),
    nftSil: db.prepare('DELETE FROM nft WHERE chat_jid = ? AND no = ?'),
    offshoreOku: db.prepare('SELECT * FROM offshore WHERE chat_jid = ? AND user_jid = ?'),
    offshoreYaz: db.prepare('INSERT INTO offshore (chat_jid, user_jid, miktar, baskin, bitis) VALUES (?, ?, ?, ?, ?)'),
    offshoreSil: db.prepare('DELETE FROM offshore WHERE chat_jid = ? AND user_jid = ?'),
    kayitYaz: db.prepare('INSERT INTO hack_kayit (chat_jid, saldiran, kurban, tur, para, vpn, zaman) VALUES (?, ?, ?, ?, ?, ?, ?)'),
    kayitOku: db.prepare('SELECT * FROM hack_kayit WHERE chat_jid = ? AND id = ?'),
    kayitPara: db.prepare('UPDATE hack_kayit SET para = ? WHERE id = ?'),
    kayitCoz: db.prepare('UPDATE hack_kayit SET cozuldu = ? WHERE id = ?'),
    kayitAcik: db.prepare('SELECT * FROM hack_kayit WHERE chat_jid = ? AND zaman > ? AND cozuldu = 0 AND NOT EXISTS (SELECT 1 FROM siber_etki WHERE kayit=hack_kayit.id AND tarandi=0) ORDER BY id DESC LIMIT 15'),
    kayitSon: db.prepare('SELECT * FROM hack_kayit WHERE chat_jid = ? AND kurban = ? AND zaman > ? AND NOT EXISTS (SELECT 1 FROM siber_etki WHERE kayit=hack_kayit.id AND tarandi=0) ORDER BY id DESC LIMIT 1'),
    kayitTemizle: db.prepare('DELETE FROM hack_kayit WHERE chat_jid = ? AND zaman < ?'),
    fidyeOku: db.prepare('SELECT * FROM fidye WHERE chat_jid = ? AND user_jid = ?'),
    fidyeYaz: db.prepare('INSERT OR REPLACE INTO fidye (chat_jid, user_jid, saldiran, tutar, bitis, kayit) VALUES (?, ?, ?, ?, ?, ?)'),
    fidyeSil: db.prepare('DELETE FROM fidye WHERE chat_jid = ? AND user_jid = ?'),
    fidyeKayitSil: db.prepare('DELETE FROM fidye WHERE chat_jid = ? AND kayit = ?'),
    maskeOku: db.prepare('SELECT bitis FROM maske WHERE chat_jid = ? AND user_jid = ?'),
    maskeYaz: db.prepare('INSERT OR REPLACE INTO maske (chat_jid, user_jid, bitis) VALUES (?, ?, ?)'),
    vurgunOku: db.prepare('SELECT zaman FROM vurgun WHERE chat_jid = ?'),
    zarOku: db.prepare('SELECT bitis FROM kumar_zar WHERE chat_jid = ? AND user_jid = ?'),
    sureliOku: db.prepare('SELECT bitis, sahip FROM sureli WHERE chat_jid = ? AND user_jid = ? AND kod = ?'),
    sureliYaz: db.prepare('INSERT OR REPLACE INTO sureli (chat_jid, user_jid, kod, bitis, sahip) VALUES (?, ?, ?, ?, ?)'),
    sureliSil: db.prepare('DELETE FROM sureli WHERE chat_jid = ? AND user_jid = ? AND kod = ?'),
    sureliKendi: db.prepare("SELECT kod, bitis FROM sureli WHERE chat_jid = ? AND user_jid = ? AND bitis > ? AND sahip = ''"),
    zarYaz: db.prepare('INSERT OR REPLACE INTO kumar_zar (chat_jid, user_jid, bitis) VALUES (?, ?, ?)'),
    ambargoSil: db.prepare('DELETE FROM ambargo WHERE chat_jid = ? AND user_jid = ? AND bitis > ?'),
    dosyaSil: db.prepare('DELETE FROM hack_kayit WHERE chat_jid = ? AND saldiran = ? AND cozuldu = 0'),
    dosyaSay: db.prepare('SELECT COUNT(*) AS n FROM hack_kayit WHERE chat_jid = ? AND saldiran = ? AND cozuldu = 0 AND vpn = 0'),
    vurgunYaz: db.prepare('INSERT OR REPLACE INTO vurgun (chat_jid, zaman) VALUES (?, ?)'),
  }
  return kbSorgulari
}

/** Ortak kabuk: tek transaction, hata loglanır ve null döner. */
function kbIslem(ad, kimlik, fn) {
  try {
    const q = hazirla()
    const k = kbHazirla()
    if (!q || !k) return null
    return getDb().transaction(() => fn(q, k))()
  } catch (err) {
    logger.error({ err, ...kimlik }, t(`${ad} yazılamadı`, `Could not write ${ad}`))
    return null
  }
}

/** Suly bakiyesini değiştirir; çağıran transaction içindedir ve bakiyeyi denetlemiştir. */
function sulyDegis(q, chatJid, userJid, fark) {
  const yeni = (q.kriptoOku.get(chatJid, userJid)?.birim ?? 0) + fark
  if (yeni > 0) q.kriptoYaz.run(chatJid, userJid, yeni)
  else q.kriptoSil.run(chatJid, userJid)
  return yeni
}

/** Market'in geri alım tutarı (birim). */
function nftBirimi(satirlar) {
  return satirlar.reduce((t, r) => t + Math.floor(nftGeriAlim(r) * BIRIM), 0)
}

const hackSatiri = (k, chatJid, userJid) => {
  const s = k.hackOku.get(chatJid, userJid)
  return { chat: chatJid, user: userJid, gun: s?.day ?? '', adet: s?.adet ?? 0, korunma: s?.korunma_until ?? 0, duvar: s?.duvar_until ?? 0 }
}

/** Gruptaki en çok Suly tutanlara göre SulyMarket'in o andaki fiyat katı; hiçbir yerde saklanmaz. */
function karaborsaKati(q, chatJid) {
  const sulyler = q.kriptoGrup.all(chatJid)
    .filter((r) => !botKimlikleri.has(r.user_jid))
    .map((r) => r.birim / BIRIM)
  return Math.round(marketKati(sulyler) * ayarDeger('sulymarketFiyatKati', undefined, chatJid)) / 100
}

/** SulyMarket, NFT ve muhbirin o andaki fiyat katı. */
export function sulyMarketKati({ chatJid, now = Date.now() }) {
  return kbIslem('SulyMarket katı', { chatJid }, (q) => karaborsaKati(q, chatJid)) ?? 1
}

/** @returns {{ birim: number, kat: number, envanter: { kod: string, adet: number }[], duvar: number, hackHakki: number, cete: object | null, silahlar: object[] } | null} */
export function karaborsaDurumu({ chatJid, userJid, now = Date.now() }) {
  return kbIslem('Kara borsa durumu', { chatJid, userJid }, (q, k) => {
    const h = hackSatiri(k, chatJid, userJid)
    const cete = ceteBul(q, chatJid, userJid) ?? null
    return {
      birim: q.kriptoOku.get(chatJid, userJid)?.birim ?? 0,
      kat: karaborsaKati(q, chatJid),
      envanter: k.envanter.all(chatJid, userJid),
      duvar: h.duvar > now ? h.duvar : 0,
      zar: (k.zarOku.get(chatJid, userJid)?.bitis ?? 0) > now ? k.zarOku.get(chatJid, userJid).bitis : 0,
      etkiler: k.sureliKendi.all(chatJid, userJid, now).filter((e) => urunKoduyla(e.kod)?.tur === 'sure'),
      hackHakki: ayarDeger('hackGunluk', now, chatJid) - (h.gun === istanbulDay(new Date(now)) ? h.adet : 0),
      cete,
      silahlar: cete ? k.cephane.all(chatJid, cete.anahtar) : [],
    }
  })
}

/** Gizemli kutu; ödül aynı transaction'da yazılır. Silah çetesize, duvar ve NFT gibi yazılamayan ödül VPN'e döner. */
function kutuAc(q, k, chatJid, userJid, rnd, now) {
  const odul = kutuCek(rnd)
  if (odul.tur === 'bos') return { bos: true }
  if (odul.tur === 'polis') return { hapis: hapseAt(q, chatJid, userJid, KUTU_HAPIS_SAATI, now) }

  if (odul.tur === 'nft') {
    const sahipli = new Set(k.nftler.all(chatJid).map((r) => r.no))
    const bos = NFTLER.filter((n) => n.sinif === 'siradan' && !sahipli.has(n.no))
    if (bos.length) {
      const { no } = bos[rnd(bos.length)]
      k.nftYaz.run(chatJid, no, userJid, 0)
      return { nft: no }
    }
  }

  const urun = urunKoduyla(odul.kod)
  const cete = urun?.tur === 'silah' ? ceteBul(q, chatJid, userJid) : null
  if (cete) k.cephaneEkle.run(chatJid, cete.anahtar, urun.kod, odul.adet)
  else if (urun?.tur === 'duvar' && !(hackSatiri(k, chatJid, userJid).duvar > now)) {
    k.hackYaz.run({ ...hackSatiri(k, chatJid, userJid), duvar: now + DUVAR_MS })
  } else if (!urun || urun.tur === 'silah' || urun.tur === 'duvar') {
    k.ekle.run(chatJid, userJid, 'vpn', 1)
    return { kod: 'vpn', adet: 1 }
  } else k.ekle.run(chatJid, userJid, urun.kod, odul.adet)
  return { kod: urun.kod, adet: odul.adet, cete: cete?.ad }
}

/**
 * Ödenen Suly yanar. Silah çetenin cephaneliğine girer: üye ayrılınca silah çetede kalır.
 *
 * @returns {{ ceteYok: true } | { yetersiz: true, birim: number } | { birim: number, adet: number, cete?: string, duvar?: number, kutu?: object } | null}
 */
export function karaborsaAl({ chatJid, userJid, urun, adet = 1, rnd = randomInt, now = Date.now() }) {
  if (!Number.isSafeInteger(adet) || adet < 1) return null
  siberZaman(chatJid, now)
  return kbIslem('Kara borsa satışı', { chatJid, userJid }, (q, k) => {
    const cete = urun.tur === 'silah' ? ceteBul(q, chatJid, userJid) : null
    if (urun.tur === 'silah' && !cete) return { ceteYok: true }
    // Süreli ürün bitmeden yenisi alınmaz, tek tek alınır (bot sahibinin kararı).
    const h = hackSatiri(k, chatJid, userJid)
    if (urun.tur === 'duvar' && h.duvar > now) return { suruyor: h.duvar }
    const zar = k.zarOku.get(chatJid, userJid)?.bitis ?? 0
    if (urun.tur === 'zar' && zar > now) return { suruyor: zar }
    const sure = urun.tur === 'sure' ? k.sureliOku.get(chatJid, userJid, urun.kod)?.bitis ?? 0 : 0
    if (sure > now) return { suruyor: sure }
    if (['duvar', 'zar', 'sure'].includes(urun.tur)) adet = 1

    const eldeki = q.kriptoOku.get(chatJid, userJid)?.birim ?? 0
    const ucret = katliFiyat(urun.fiyat, karaborsaKati(q, chatJid)) * adet * BIRIM
    if (ucret > eldeki) return { yetersiz: true, birim: eldeki, ucret }

    const birim = sulyDegis(q, chatJid, userJid, -ucret)
    if (cete) {
      k.cephaneEkle.run(chatJid, cete.anahtar, urun.kod, adet)
      return { birim, ucret, adet, cete: cete.ad }
    }
    if (urun.tur === 'duvar') {
      k.hackYaz.run({ ...h, duvar: now + DUVAR_MS })
      return { birim, ucret, adet, duvar: now + DUVAR_MS }
    }
    if (urun.tur === 'zar') {
      k.zarYaz.run(chatJid, userJid, now + ZAR_MS)
      return { birim, ucret, adet, zar: now + ZAR_MS }
    }
    if (urun.tur === 'sure') {
      k.sureliYaz.run(chatJid, userJid, urun.kod, now + urun.sure, '')
      return { birim, ucret, adet, sure: now + urun.sure }
    }
    if (urun.tur === 'kutu') return { birim, ucret, adet, kutu: kutuAc(q, k, chatJid, userJid, rnd, now) }
    k.ekle.run(chatJid, userJid, urun.kod, adet)
    return { birim, ucret, adet }
  })
}

/** Hapisten kaçış. Hapiste değilse plan yanmaz. @returns {{ yok: true } | { hapisteDegil: true } | { kacti: true } | null} */
export function firarEt({ chatJid, userJid, now = Date.now() }) {
  return kbIslem('Firar', { chatJid, userJid }, (q, k) => {
    if (!((q.hapisOku.get(chatJid, userJid)?.bitis ?? 0) > now)) return { hapisteDegil: true }
    if (!k.azalt.run(chatJid, userJid, 'firar').changes) return { yok: true }
    q.hapisSil.run(chatJid, userJid)
    return { kacti: true }
  })
}

/** Hedefin soygun kalkanını kırar, unvanına dokunmaz. Kalkan yoksa çilingir yanmaz. */
export function kalkanKir({ chatJid, userJid, hedef, now = Date.now() }) {
  return kbIslem('Çilingir', { chatJid, userJid, hedef }, (q, k) => {
    const market = q.marketOku.get(chatJid, hedef)
    if (!((market?.kalkan_until ?? 0) > now)) return { kalkanYok: true }
    if (!k.azalt.run(chatJid, userJid, 'cilingir').changes) return { yok: true }
    q.marketYaz.run({ chat: chatJid, user: hedef, unvan: market.unvan ?? null, kalkan: 0 })
    return { kirildi: true }
  })
}

/** Hedefin güvenlik duvarını yakar. Duvarı yoksa EMP yanmaz; EMP'si olmayana hedefin duvarı söylenmez. */
export function duvarYak({ chatJid, userJid, hedef, now = Date.now() }) {
  return kbIslem('EMP', { chatJid, userJid, hedef }, (q, k) => {
    if (hedef === userJid) return { kendin: true }
    if (!k.envanter.all(chatJid, userJid).some((e) => e.kod === 'emp' && e.adet > 0)) return { yok: true }
    const v = hackSatiri(k, chatJid, hedef)
    if (!(v.duvar > now)) return { duvarYok: true }
    k.azalt.run(chatJid, userJid, 'emp')
    k.hackYaz.run({ ...v, duvar: 0 })
    return { yakildi: true }
  })
}

/** Kişinin çözülmemiş hack ve fidye dosyalarını siler; dosyası yoksa rüşvet yanmaz. */
export function rusvetVer({ chatJid, userJid }) {
  return kbIslem('Rüşvet', { chatJid, userJid }, (q, k) => {
    const acik = k.dosyaSay.get(chatJid, userJid).n
    if (!acik) return { dosyaYok: true }
    if (!k.azalt.run(chatJid, userJid, 'rusvet').changes) return { yok: true }
    k.dosyaSil.run(chatJid, userJid)
    return { silinen: acik }
  })
}

/** Dışişleri ambargosunu kaldırır; ambargo yoksa pasaport yanmaz. */
export function pasaportKullan({ chatJid, userJid, now = Date.now() }) {
  return kbIslem('Sahte pasaport', { chatJid, userJid }, (q, k) => {
    if (!ambargoBitisi(q, chatJid, userJid, now)) return { ambargoYok: true }
    if (!k.azalt.run(chatJid, userJid, 'pasaport').changes) return { yok: true }
    k.ambargoSil.run(chatJid, userJid, now)
    return { kalkti: true }
  })
}

function zarBitisiOku(chatJid, userJid) {
  return kbHazirla()?.zarOku.get(chatJid, userJid)?.bitis ?? 0
}

/** @returns {number} hileli zarın bitişi; bitmişse 0 */
export function zarBitisi(chatJid, userJid, now = Date.now()) {
  try {
    const bitis = zarBitisiOku(chatJid, userJid)
    return bitis > now ? bitis : 0
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Hileli zar okunamadı', 'Could not read loaded dice'))
    return 0
  }
}

/** Başarılı saldırıda kimlik hırsızlığı harcanır: duyuruda suç başka birine atılır, kayıt (izsür, muhbir) gerçeği tutar. */
function kimlikCal(k, chatJid, hacker) {
  return k.azalt.run(chatJid, hacker, 'kimlikhirsiz').changes ? { sucluGoster: true } : {}
}

/** Hedefe mantık bombası kurar; bir sonraki banka çekiminde patlar. */
export function mantikKur({ chatJid, userJid, hedef, now = Date.now() }) {
  return kbIslem('Mantık bombası', { chatJid, userJid, hedef }, (q, k) => {
    if (hedef === userJid) return { kendin: true }
    if ((k.sureliOku.get(chatJid, hedef, 'mantik')?.bitis ?? 0) > now) return { zatenVar: true }
    if (!k.azalt.run(chatJid, userJid, 'mantik').changes) return { yok: true }
    k.sureliYaz.run(chatJid, hedef, 'mantik', now + MANTIK_MS, userJid)
    return { kuruldu: now + MANTIK_MS }
  })
}

/** Casus yazılımı: hedefin varlıklarını ve korumalarını döner, yazılım harcanır. Hiçbir şey yazmaz. */
export function casusRaporu({ chatJid, userJid, hedef, now = Date.now() }) {
  return kbIslem('Casus', { chatJid, userJid, hedef }, (q, k) => {
    if (hedef === userJid) return { kendin: true }
    if (!k.azalt.run(chatJid, userJid, 'casus').changes) return { yok: true }
    const h = hackSatiri(k, chatJid, hedef)
    return {
      cuzdan: q.oku.get(chatJid, hedef)?.xp ?? 0,
      banka: bankaEngel(chatJid,hedef,now) ? 0 : faizIsle(q, chatJid, hedef, now).hesap.bakiye,
      coin: q.coinOku.get(chatJid, hedef)?.bakiye ?? 0,
      suly: q.kriptoOku.get(chatJid, hedef)?.birim ?? 0,
      mulk: q.mulkleriOku.all(chatJid, hedef).reduce((t, m) => t + m.adet, 0),
      nft: k.nftlerim.all(chatJid, hedef).length,
      duvar: h.duvar > now ? h.duvar : 0,
      korunma: h.korunma > now ? h.korunma : 0,
      soguk: sureliAktif(k, chatJid, hedef, 'sogukcuzdan', now) ? k.sureliOku.get(chatJid, hedef, 'sogukcuzdan').bitis : 0,
      fidye: (k.fidyeOku.get(chatJid, hedef)?.bitis ?? 0) > now,
    }
  })
}

/** Korsan yayın: kişi başı günde bir. Yazılım harcanır, bekleme yazılır; metni komut gönderir. */
export function korsanYayin({ chatJid, userJid, now = Date.now() }) {
  return kbIslem('Korsan yayın', { chatJid, userJid }, (q, k) => {
    const bekle = k.sureliOku.get(chatJid, userJid, 'korsan')?.bitis ?? 0
    if (bekle > now) return { bekle }
    if (!k.azalt.run(chatJid, userJid, 'korsan').changes) return { yok: true }
    k.sureliYaz.run(chatJid, userJid, 'korsan', now + KORSAN_MS, '')
    return { tamam: true }
  })
}

/**
 * Sahte ihbar: hedef kısa süre hapse (gözaltı) girer, kefaleti hapisteki gibidir. VPN varsa harcanır ve risk yoktur;
 * yoksa ihbarcı bir olasılıkla kendisi içeri girer, hedef dokunulmaz kalır.
 */
export function sahteIhbar({ chatJid, userJid, hedef, rnd = randomInt, now = Date.now() }) {
  return kbIslem('Sahte ihbar', { chatJid, userJid, hedef }, (q, k) => {
    if (hedef === userJid) return { kendin: true }
    if ((q.hapisOku.get(chatJid, hedef)?.bitis ?? 0) > now) return { zatenHapiste: true }
    if (!k.azalt.run(chatJid, userJid, 'ihbar').changes) return { yok: true }
    const vpn = k.azalt.run(chatJid, userJid, 'vpn').changes > 0
    if (!vpn && rnd(100) < IHBAR_YAKALANMA) return { yakalandin: hapseAt(q, chatJid, userJid, IHBAR_CEZA_SAATI, now) }
    return { gozalti: hapseAt(q, chatJid, hedef, IHBAR_SAATI, now), vpn }
  })
}

/** Kişinin elindeki hacker kodları, güçlüden zayıfa. */
export function hackerlarim(chatJid, userJid) {
  const eldeki = new Set((karaborsaDurumu({ chatJid, userJid })?.envanter ?? []).map((e) => e.kod))
  return HACKERLAR.filter((h) => eldeki.has(h.kod)).toReversed()
}

/** `.hack` ve fidye yazılımının ortak kapısı; engel varsa hiçbir şey harcanmaz. Çağıran transaction içindedir. */
function saldiriHazirla(q, k, chatJid, hacker, kurban, now, duvarAtla = false, saka = false) {
  if (botKimlikleri.has(kurban)) return { engel: 'bot' }
  if (hacker === kurban) return { engel: 'kendin' }

  const hapisBitis = q.hapisOku.get(chatJid, hacker)?.bitis ?? 0
  if (hapisBitis > now) return { engel: 'hapis', bitis: hapisBitis }

  const gun = istanbulDay(new Date(now))
  const h = hackSatiri(k, chatJid, hacker)
  const kullanilan = h.gun === gun ? h.adet : 0
  if (kullanilan >= ayarDeger('hackGunluk', now, chatJid)) return { engel: 'hak' }

  const v = hackSatiri(k, chatJid, kurban)
  if (v.duvar > now && !duvarAtla) return { engel: 'duvar', bitis: v.duvar }
  if (!saka && v.korunma > now) return { engel: 'korunma', bitis: v.korunma }
  return { h, v, gun, kullanilan }
}

/** Günlük hakkı ve varsa VPN'i harcar. @returns {boolean} VPN vardı */
function saldiriHarca(k, chatJid, hacker, { h, gun, kullanilan }) {
  k.hackYaz.run({ ...h, gun, adet: kullanilan + 1 })
  return k.azalt.run(chatJid, hacker, 'vpn').changes > 0
}

/** Cüzdan ve bankaya göre kefaletle hapse atar. Zaten hapisteyse ceza kısalmaz. */
function hapseAt(q, chatJid, jid, saat, now) {
  const servet = Math.max(0, q.oku.get(chatJid, jid)?.xp ?? 0) + faizIsle(q, chatJid, jid, now).hesap.bakiye
  const bitis = Math.max(q.hapisOku.get(chatJid, jid)?.bitis ?? 0, now + saat * SAAT_MS)
  const hapis = { bitis, kefalet: kefaletTutari(servet) }
  q.hapisYaz.run({ chat: chatJid, user: jid, ...hapis })
  return hapis
}

function saldiriYakalan(q, chatJid, hacker, vpn, now) {
  if (vpn) return { basarili: false, gizli: true }
  return { basarili: false, gizli: false, hapis: hapseAt(q, chatJid, hacker, HAPIS_SAATI, now) }
}

/** Muhbirin baktığı süreden eski kayıtlar burada silinir, tablo büyümez. @returns kayıt no */
function saldiriKaydet(k, { chatJid, hacker, kurban, tur = 'hack', para, vpn, now }) {
  k.kayitTemizle.run(chatJid, now - MUHBIR_SURE_MS)
  return Number(k.kayitYaz.run(chatJid, hacker, kurban, tur, para, vpn ? 1 : 0, now).lastInsertRowid)
}

/** Bankadan bankaya aktarır; yetmeyeni aktarmaz. Yeni para o saat faiz almaz. @returns aktarılan */
function bankadanBankaya(q, chatJid, kaynak, hedef, miktar, now) {
  const { hesap } = faizIsle(q, chatJid, kaynak, now)
  const tutar = Math.min(miktar, Math.max(0, hesap.bakiye))
  if (!tutar || kaynak === hedef) return 0
  bankaKaydet(q, chatJid, kaynak, { ...hesap, bakiye: hesap.bakiye - tutar, bekleyen: Math.max(0, hesap.bekleyen - tutar) })
  const alan = faizIsle(q, chatJid, hedef, now).hesap
  bankaKaydet(q, chatJid, hedef, { ...alan, bakiye: alan.bakiye + tutar, bekleyen: alan.bekleyen + tutar })
  return tutar
}

/**
 * Hack: çalınan para hackleyenin bankasına girer, coin ve mülk ona geçer; toplam değişmez. Engeller
 * (hapis, hak, duvar, korunma, boş hedef) hacker'ı yakmaz. VPN her saldırıda harcanır: başarıda izi siler
 * (`.izsür` bulamaz), başarısızlıkta hapisten korur. Başarıda kurban 12 saat korunur.
 *
 * @param {(yuzde: number) => boolean} sans
 * @returns {{ engel: string, bitis?: number } | { basarili: false, gizli: boolean, hapis?: object }
 *   | { basarili: true, para: number, coin: number, mulkler: { kod: string, adet: number }[], nft: number | null, banka: number } | null}
 */
export function hackYap({ chatJid, hacker, kurban, kod, sans, rnd = randomInt, now = Date.now() }) {
  siberZaman(chatJid, now)
  return kbIslem('Hack', { chatJid, hacker, kurban }, (q, k) => {
    const tanim = HACKERLAR.find((h) => h.kod === kod)
    if (!tanim || !k.adet.get(chatJid, hacker, kod)?.adet) return { engel: 'hacker-yok' }
    const delme = tanim.delme ?? 0
    const saldiri = saldiriHazirla(q, k, chatJid, hacker, kurban, now, delme > 0)
    if (saldiri.engel) return saldiri
    const { v } = saldiri
    const duvarli = v.duvar > now

    const { hesap } = faizIsle(q, chatJid, kurban, now)
    // Soğuk cüzdan coini ve NFT'yi korur; banka, cüzdan ve mülk yine alınır.
    const soguk = sureliAktif(k, chatJid, kurban, 'sogukcuzdan', now)
    const pay = hackPayi(tanim, {
      banka: bankaEngel(chatJid,kurban,now) ? 0 : hesap.bakiye,
      cuzdan: q.oku.get(chatJid, kurban)?.xp ?? 0,
      coin: soguk ? 0 : q.coinOku.get(chatJid, kurban)?.bakiye ?? 0,
      mulkler: q.mulkleriOku.all(chatJid, kurban)
        .flatMap((m) => {
          const mulk = MULKLER.find((x) => x.kod === m.kod)
          return mulk ? [{ ...m, fiyat: mulk.fiyat }] : []
        }),
    })
    const nftler = tanim.nft && !soguk ? k.nftlerim.all(chatJid, kurban) : []
    if (!pay.banka && !pay.cuzdan && !pay.coin && !pay.mulkler.length && !nftler.length) return { engel: 'bos' }

    k.azalt.run(chatJid, hacker, kod)
    if (duvarli) {
      // Delemeyen hacker ve günün hakkı yanar ama alarm çalmaz: hapis ve VPN yok. Bedava olsaydı elit %50'ye
      // değil, deneyerek %100'e delerdi.
      if (rnd(100) >= delme) {
        k.hackYaz.run({ ...saldiri.h, gun: saldiri.gun, adet: saldiri.kullanilan + 1 })
        return { duvarDayandi: true, bitis: v.duvar }
      }
      v.duvar = 0
      k.hackYaz.run(v)
    }
    const vpn = saldiriHarca(k, chatJid, hacker, saldiri)
    if (!sans(tanim.sans)) return { ...saldiriYakalan(q, chatJid, hacker, vpn, now), ...(duvarli ? { duvarDelindi: true } : {}) }

    if (pay.banka) {
      const bakiye = hesap.bakiye - pay.banka
      bankaKaydet(q, chatJid, kurban, { ...hesap, bakiye, bekleyen: Math.min(hesap.bekleyen ?? 0, bakiye) })
    }
    if (pay.cuzdan) q.xpAktar.run({ chat: chatJid, user: kurban, xp: -pay.cuzdan })
    const para = pay.banka + pay.cuzdan
    const benim = faizIsle(q, chatJid, hacker, now).hesap
    if (para) bankaKaydet(q, chatJid, hacker, { ...benim, bakiye: benim.bakiye + para, bekleyen: benim.bekleyen + para })

    if (pay.coin) {
      const kc = q.coinOku.get(chatJid, kurban)
      q.coinYaz.run({ chat: chatJid, user: kurban, bakiye: kc.bakiye - pay.coin, toplu: kc.toplu_hak })
      const hc = q.coinOku.get(chatJid, hacker)
      q.coinYaz.run({ chat: chatJid, user: hacker, bakiye: (hc?.bakiye ?? 0) + pay.coin, toplu: hc?.toplu_hak ?? 0 })
    }
    for (const m of pay.mulkler) {
      const mulk = MULKLER.find((x) => x.kod === m.kod)
      mulkTasi(q, chatJid, kurban, hacker, q.mulkOku.get(chatJid, kurban, m.kod), mulk, m.adet, now)
    }
    const nft = nftler.length ? nftler[rnd(nftler.length)].no : null
    if (nft) k.nftYaz.run(chatJid, nft, hacker, 0)

    k.hackYaz.run({ ...v, korunma: now + ayarMs('hackKorunmaSaat', now, chatJid) })
    saldiriKaydet(k, { chatJid, hacker, kurban, para, vpn, now })
    return {
      basarili: true, vpn, para, coin: pay.coin, mulkler: pay.mulkler, nft, banka: bankaEngel(chatJid,hacker,now) ? 0 : benim.bakiye + para,
      ...(duvarli ? { duvarDelindi: true } : {}), ...(soguk && tanim.coin ? { soguk: true } : {}), ...kimlikCal(k, chatJid, hacker),
    }
  })
}

/** Çete silahlandıkça üyelerin `.soygun` şansına eklenen yüzde puanı. */
export function ceteSoygunBonusu(chatJid, userJid) {
  return kbIslem('Soygun bonusu', { chatJid, userJid }, (q, k) => {
    const cete = ceteBul(q, chatJid, userJid)
    return cete ? soygunBonusu(silahGucu(k.cephane.all(chatJid, cete.anahtar))) : 0
  }) ?? 0
}

function silahEksilt(k, chatJid, anahtar, silahlar, yuzde, rnd) {
  const kayip = []
  for (const s of silahlar) {
    // Bomba savaşta kırılmaz, yalnızca patlatılınca harcanır.
    if (urunKoduyla(s.kod)?.patlama) continue
    const adet = silahKaybi(s.adet, yuzde, rnd)
    if (!adet) continue
    k.cephaneEkle.run(chatJid, anahtar, s.kod, -adet)
    kayip.push({ kod: s.kod, adet })
  }
  return kayip
}

/**
 * Çete baskını: yalnızca lider başlatır, kazanma şansı güç oranıdır. Kazanan kaybedenin kasasının
 * %20'sini kendi kasasına alır. Toplam para değişmez. Engeller hiçbir şey harcamaz.
 *
 * @returns {{ engel: string, bitis?: number } | { kazandi: boolean, sans: number, guc: number, rakipGuc: number, bomba: number,
 *   ganimet: number, kasa: number, kayip: object[], rakipKayip: object[], ad: string, rakip: string, rakipLider: string } | null}
 */
export function ceteBaskin({ chatJid, userJid, anahtar, bomba = 0, rnd = randomInt, now = Date.now() }) {
  return kbIslem('Çete baskını', { chatJid, userJid, anahtar }, (q, k) => {
    const cete = ceteBul(q, chatJid, userJid)
    if (!cete) return { engel: 'cete-yok' }
    if (cete.lider !== userJid) return { engel: 'lider-degil' }
    const rakip = q.ceteOku.get(chatJid, anahtar)
    if (!rakip) return { engel: 'rakip-yok' }
    if (rakip.anahtar === cete.anahtar) return { engel: 'kendi' }

    const hapis = q.hapisOku.get(chatJid, userJid)?.bitis ?? 0
    if (hapis > now) return { engel: 'hapis', bitis: hapis }
    const hazir = (k.baskinOku.get(chatJid, cete.anahtar)?.son_saldiri ?? 0) + ayarMs('baskinAralikSaat', now, chatJid)
    if (hazir > now) return { engel: 'bekle', bitis: hazir }
    const korunma = k.baskinOku.get(chatJid, rakip.anahtar)?.korunma_until ?? 0
    if (korunma > now) return { engel: 'korunma', bitis: korunma }

    const silahlar = k.cephane.all(chatJid, cete.anahtar)
    if (!silahGucu(silahlar)) return { engel: 'silahsiz' }
    const eldekiBomba = silahlar.find((s) => s.kod === 'bomba')?.adet ?? 0
    if (bomba > Math.min(BASKIN_AZAMI_BOMBA, eldekiBomba)) return { engel: 'bomba-yok', eldeki: eldekiBomba }
    const rakipSilah = k.cephane.all(chatJid, rakip.anahtar)

    const usSeviye = usSeviyesi(chatJid, cete.anahtar)
    const rakipUs = usSeviyesi(chatJid, rakip.anahtar)
    const guc = ceteGucu(q.ceteUyeleri.all(chatJid, cete.anahtar).length, silahlar) + usGucu(usSeviye) + bomba * urunKoduyla('bomba').patlama
    const rakipGuc = ceteGucu(q.ceteUyeleri.all(chatJid, rakip.anahtar).length, rakipSilah) + usGucu(rakipUs)
    const sans = baskinSansi(guc, rakipGuc)
    const kazandi = rnd(100) < sans

    if (bomba) k.cephaneEkle.run(chatJid, cete.anahtar, 'bomba', -bomba)
    k.saldiriYaz.run(chatJid, cete.anahtar, now)
    k.korunmaYaz.run(chatJid, rakip.anahtar, now + BASKIN_KORUNMA_MS)

    const ganimet = kazandi ? Math.floor((rakip.kasa * ganimetYuzdesi(GANIMET_YUZDESI, rakipUs)) / 100) : 0
    if (ganimet) {
      q.ceteKasa.run(-ganimet, chatJid, rakip.anahtar)
      q.ceteKasa.run(ganimet, chatJid, cete.anahtar)
    }
    const kayip = silahEksilt(k, chatJid, cete.anahtar, silahlar, kazandi ? KAZANAN_KAYIP_YUZDESI : KAYBEDEN_KAYIP_YUZDESI, rnd)
    const rakipKayip = silahEksilt(k, chatJid, rakip.anahtar, rakipSilah, kazandi ? KAYBEDEN_KAYIP_YUZDESI : KAZANAN_KAYIP_YUZDESI, rnd)

    return { kazandi, sans, guc, rakipGuc, rakipUs, bomba, ganimet, kasa: cete.kasa + ganimet, kayip, rakipKayip, ad: cete.ad, rakip: rakip.ad, rakipLider: rakip.lider }
  })
}

/** Gruptaki satılmış NFT'ler. @returns {{ no: number, user_jid: string, fiyat: number }[]} */
export function nftListesi(chatJid, userJid = null) {
  return kbIslem('NFT listesi', { chatJid }, (q, k) => (userJid ? k.nftlerim.all(chatJid, userJid) : k.nftler.all(chatJid))) ?? []
}

/** NFT ile Suly el değiştirdiği için taraflar `.devret` kapısından geçer: borçlu ya da ambargolu kişi varlık kaçıramasın. */
function nftTarafEngeli(q, chatJid, userJid, now) {
  if (borcluMu(q, chatJid, userJid, now)) return { borclu: true }
  const ambargo = ambargoBitisi(q, chatJid, userJid, now)
  return ambargo ? { ambargo } : null
}

/**
 * Sahipsizse marketten (ücret yanar), satılıktaysa sahibinden alır (%5 komisyon yanar).
 *
 * @returns {{ senin: true } | { satilikDegil: string } | { yetersiz: true, birim: number, fiyat: number } | { borclu: true }
 *   | { ambargo: number } | { saticiEngelli: true } | { birim: number, fiyat: number, satici: string | null } | null}
 */
export function nftAl({ chatJid, userJid, no, now = Date.now() }) {
  return kbIslem('NFT alımı', { chatJid, userJid, no }, (q, k) => {
    const satir = k.nftOku.get(chatJid, no)
    if (satir?.user_jid === userJid) return { senin: true }
    if (satir && !satir.fiyat) return { satilikDegil: satir.user_jid }

    const alis = satir ? 0 : katliFiyat(nftBul(no).fiyat, karaborsaKati(q, chatJid))
    const fiyat = satir ? satir.fiyat : alis * BIRIM
    const eldeki = q.kriptoOku.get(chatJid, userJid)?.birim ?? 0
    if (satir) {
      const engel = nftTarafEngeli(q, chatJid, userJid, now)
      if (engel) return engel
      if (nftTarafEngeli(q, chatJid, satir.user_jid, now)) return { saticiEngelli: true }
    }
    if (fiyat > eldeki) return { yetersiz: true, birim: eldeki, fiyat }

    const birim = sulyDegis(q, chatJid, userJid, -fiyat)
    if (satir) sulyDegis(q, chatJid, satir.user_jid, fiyat - nftKomisyonu(fiyat))
    if (satir) k.nftYaz.run(chatJid, no, userJid, 0)
    else k.nftMarketten.run(chatJid, no, userJid, alis)
    return { birim, fiyat, satici: satir?.user_jid ?? null }
  })
}

/** Satılığa çıkarır; fiyat 0 ilanı kaldırır. @returns {{ senDegil: true } | { borclu: true } | { ambargo: number } | { fiyat: number } | null} */
export function nftIlan({ chatJid, userJid, no, fiyat, now = Date.now() }) {
  return kbIslem('NFT ilanı', { chatJid, userJid, no }, (q, k) => {
    if (k.nftOku.get(chatJid, no)?.user_jid !== userJid) return { senDegil: true }
    const engel = fiyat ? nftTarafEngeli(q, chatJid, userJid, now) : null
    if (engel) return engel
    k.nftYaz.run(chatJid, no, userJid, fiyat)
    return { fiyat }
  })
}

/** @returns {{ senDegil: true } | { borclu: true } | { ambargo: number } | { verildi: true } | null} */
export function nftVer({ chatJid, userJid, hedef, no, now = Date.now() }) {
  return kbIslem('NFT devri', { chatJid, userJid, hedef, no }, (q, k) => {
    if (k.nftOku.get(chatJid, no)?.user_jid !== userJid) return { senDegil: true }
    const engel = nftTarafEngeli(q, chatJid, userJid, now)
    if (engel) return engel
    k.nftYaz.run(chatJid, no, hedef, 0)
    return { verildi: true }
  })
}

/**
 * Market NFT'yi ödenenin yarısına geri alır (`nftGeriAlim`), mahluk yeniden satışa çıkar. Borçlu da bozabilir:
 * NFT varken iflas edilemediği için başka çıkışı olmazdı.
 */
export function nftBoz({ chatJid, userJid, no }) {
  return kbIslem('NFT geri alımı', { chatJid, userJid, no }, (q, k) => {
    const satir = k.nftOku.get(chatJid, no)
    if (satir?.user_jid !== userJid) return { senDegil: true }
    const odeme = nftBirimi([satir])
    k.nftSil.run(chatJid, no)
    return { odeme, birim: sulyDegis(q, chatJid, userJid, odeme) }
  })
}

// --- Yeraltı: .vurgun, .offshore, .izsür, fidye yazılımı, .muhbir, sahte kimlik (lib/yeralti.js) ---

/**
 * Merkez Bankası soygunu. Gereçler (hacker, çilingir) ve grubun bekleme süresi her iki sonuçta da harcanır,
 * engeller hiçbir şey harcamaz. Ganimet hazineden çıkıp eşit paylaşılır; para basılmaz. Başarısızlıkta VPN'i
 * olan VPN'ini yakıp kaçar, diğerleri hapse girer.
 *
 * @param {{ jid: string, rol: string }[]} ekip
 * @returns {{ engel: string, jid?: string, bitis?: number } | { basarili: true, sans: number, toplam: number, pay: number }
 *   | { basarili: false, sans: number, kacanlar: string[], yakalananlar: { jid: string, kefalet: number }[] } | null}
 */
export function vurgunYap({ chatJid, ekip, rnd = randomInt, now = Date.now() }) {
  return kbIslem('Vurgun', { chatJid }, (q, k) => {
    const hazir = (k.vurgunOku.get(chatJid)?.zaman ?? 0) + ayarMs('vurgunAralikSaat', now, chatJid)
    if (hazir > now) return { engel: 'bekle', bitis: hazir }
    if (!botJid) return { engel: 'kasa-bos' }

    const roldeki = (rol) => ekip.find((u) => u.rol === rol)?.jid
    let hacker = null
    let silahBonusu = 0
    for (const { jid, rol } of ekip) {
      const hapis = q.hapisOku.get(chatJid, jid)?.bitis ?? 0
      if (hapis > now) return { engel: 'hapis', jid, bitis: hapis }
      if (rol === 'hacker') {
        hacker = HACKERLAR.toReversed().find((h) => k.adet.get(chatJid, jid, h.kod)?.adet > 0)?.kod ?? null
        if (!hacker) return { engel: 'hacker-yok', jid }
      }
      if (rol === 'kasaci' && !(k.adet.get(chatJid, jid, 'cilingir')?.adet > 0)) return { engel: 'cilingir-yok', jid }
      if (rol === 'silahci') {
        const cete = ceteBul(q, chatJid, jid)
        const guc = cete ? silahGucu(k.cephane.all(chatJid, cete.anahtar)) : 0
        if (!guc) return { engel: 'silah-yok', jid }
        silahBonusu = soygunBonusu(guc)
      }
    }

    const toplam = vurgunGanimeti(kasaToplami(q, chatJid, now), paraArzi(q, chatJid, now))
    const pay = Math.floor(toplam / ekip.length)
    if (pay < 1) return { engel: 'kasa-bos' }

    if (hacker) k.azalt.run(chatJid, roldeki('hacker'), hacker)
    if (roldeki('kasaci')) k.azalt.run(chatJid, roldeki('kasaci'), 'cilingir')
    k.vurgunYaz.run(chatJid, now)

    const sans = vurgunSansi({ roller: ekip.map((u) => u.rol), hacker, silahBonusu })
    if (rnd(100) < sans) {
      kasadanCek(q, chatJid, pay * ekip.length, now)
      for (const { jid } of ekip) q.xpAktar.run({ chat: chatJid, user: jid, xp: pay })
      return { basarili: true, sans, toplam: pay * ekip.length, pay }
    }

    const kacanlar = []
    const yakalananlar = []
    for (const { jid } of ekip) {
      if (k.azalt.run(chatJid, jid, 'vpn').changes) kacanlar.push(jid)
      else yakalananlar.push({ jid, kefalet: hapseAt(q, chatJid, jid, HAPIS_SAATI, now).kefalet })
    }
    return { basarili: false, sans, kacanlar, yakalananlar }
  })
}

/** Vurgunun ne zaman yapılabileceği; hazırsa 0. */
export function vurgunBekleme(chatJid, now = Date.now()) {
  return kbIslem('Vurgun bekleme', { chatJid }, (q, k) => {
    const hazir = (k.vurgunOku.get(chatJid)?.zaman ?? 0) + ayarMs('vurgunAralikSaat', now, chatJid)
    return hazir > now ? hazir : 0
  }) ?? 0
}

/** @returns {{ xp: number, hesap: { miktar: number, bitis: number } | null } | null} */
export function offshoreDurumu({ chatJid, userJid }) {
  return kbIslem('Offshore durumu', { chatJid, userJid }, (q, k) => {
    const s = k.offshoreOku.get(chatJid, userJid)
    // `baskin` dışarı verilmez: sonuç çekilene kadar bilinmesin.
    return { xp: q.oku.get(chatJid, userJid)?.xp ?? 0, hesap: s ? { miktar: s.miktar, bitis: s.bitis } : null }
  })
}

/**
 * Cüzdandan alır, komisyon yanar. Kilitliyken vergi, `.hacizall`, hack, soygun, darbe dokunmaz. Baskın zarı
 * yatırılırken atılır: çekerken atılsaydı bot yeniden başlatılıp denenirdi. Borçlu yatıramaz.
 */
export function offshoreYatir({ chatJid, userJid, miktar, gun, rnd = randomInt, now = Date.now() }) {
  return kbIslem('Offshore yatırma', { chatJid, userJid }, (q, k) => {
    if (k.offshoreOku.get(chatJid, userJid)) return { acik: true }
    if (borcluMu(q, chatJid, userJid, now)) return { borclu: true }
    const xp = q.oku.get(chatJid, userJid)?.xp ?? 0
    if (miktar > xp) return { yetersiz: true, xp }

    const komisyon = offshoreKomisyonu(miktar)
    const net = miktar - komisyon
    if (net < 1) return { az: true }
    const bitis = offshoreBitis(gun, now)
    q.xpAktar.run({ chat: chatJid, user: userJid, xp: -miktar })
    k.offshoreYaz.run(chatJid, userJid, net, rnd(100) < OFFSHORE_RISK * gun ? 1 : 0, bitis)
    return { net, komisyon, bitis, xp: xp - miktar }
  })
}

/** Süre dolunca cüzdana döner; baskın olduysa yarısı hazineye gider. */
export function offshoreCek({ chatJid, userJid, now = Date.now() }) {
  return kbIslem('Offshore çekme', { chatJid, userJid }, (q, k) => {
    const s = k.offshoreOku.get(chatJid, userJid)
    if (!s) return { yok: true }
    if (s.bitis > now) return { bekle: s.bitis }
    const elKonan = s.baskin ? Math.floor((s.miktar * OFFSHORE_BASKIN_YUZDESI) / 100) : 0
    k.offshoreSil.run(chatJid, userJid)
    q.xpAktar.run({ chat: chatJid, user: userJid, xp: s.miktar - elKonan })
    kasayaYatir(q, chatJid, elKonan, now)
    return { odeme: s.miktar - elKonan, elKonan, xp: q.oku.get(chatJid, userJid)?.xp ?? 0 }
  })
}

/**
 * Fidye yazılımı: kurbanın banka çekimi 6 saat kilitlenir. Kapıları, günlük hakkı ve VPN'i `.hack` ile ortaktır.
 * @returns {{ engel: string, bitis?: number } | { basarili: false, gizli: boolean, hapis?: object } | { basarili: true, tutar: number, bitis: number } | null}
 */
export function fidyeKilitle({ chatJid, hacker, kurban, sans, now = Date.now() }) {
  siberZaman(chatJid, now)
  return kbIslem('Fidye', { chatJid, hacker, kurban }, (q, k) => {
    if (etkiler(chatJid,kurban,now).some(e => bankaVirusu(e.kod))) return {engel:'kilit'}
    if (!(k.adet.get(chatJid, hacker, 'fidye')?.adet > 0)) return { engel: 'fidye-yok' }
    const saldiri = saldiriHazirla(q, k, chatJid, hacker, kurban, now)
    if (saldiri.engel) return saldiri
    if (k.fidyeOku.get(chatJid,kurban)?.bitis > now) return { engel: 'kilit' }
    const tutar = fidyeTutari(faizIsle(q, chatJid, kurban, now).hesap.bakiye)
    if (tutar < 1) return { engel: 'bos' }

    k.azalt.run(chatJid, hacker, 'fidye')
    const vpn = saldiriHarca(k, chatJid, hacker, saldiri)
    if (!sans(FIDYE_SANSI)) return saldiriYakalan(q, chatJid, hacker, vpn, now)

    k.hackYaz.run({ ...saldiri.v, korunma: now + ayarMs('hackKorunmaSaat', now, chatJid) })
    const kayit = saldiriKaydet(k, { chatJid, hacker, kurban, tur: 'fidye', para: 0, vpn, now })
    k.fidyeYaz.run(chatJid, kurban, hacker, tutar, now + FIDYE_MS, kayit)
    return { basarili: true, tutar, bitis: now + FIDYE_MS, ...kimlikCal(k, chatJid, hacker) }
  })
}

/** @returns {{ tutar: number, bitis: number } | null} süren kilit */
export function fidyeDurumu(chatJid, userJid, now = Date.now()) {
  return kbIslem('Fidye durumu', { chatJid, userJid }, (q, k) => {
    const s = k.fidyeOku.get(chatJid, userJid)
    return s?.bitis > now ? { tutar: s.tutar, bitis: s.bitis } : null
  })
}

/** Fidye kurbanın bankasından saldırganın bankasına geçer. Kilitli bankadan yalnızca bu ödeme çıkar. */
export function fidyeOde({ chatJid, userJid, now = Date.now() }) {
  return kbIslem('Fidye ödeme', { chatJid, userJid }, (q, k) => {
    const s = k.fidyeOku.get(chatJid, userJid)
    if (!(s?.bitis > now)) return { yok: true }
    const odenen = bankadanBankaya(q, chatJid, userJid, s.saldiran, s.tutar, now)
    k.kayitPara.run(odenen, s.kayit)
    k.fidyeSil.run(chatJid, userJid)
    return { odenen, bakiye: q.bankaOku.get(chatJid, userJid)?.bakiye ?? 0 }
  })
}

/** Son 24 saatin çözülmemiş saldırıları. Saldırgan dışarı verilmez. */
export function izListesi(chatJid, now = Date.now()) {
  return kbIslem('İz listesi', { chatJid }, (q, k) => k.kayitAcik.all(chatJid, now - IZ_SURESI_MS)
    .map(({ id, kurban, tur, para, zaman }) => ({ id, kurban, tur, para, zaman }))) ?? []
}

/**
 * İçişleri Bakanı saldırının izini sürer; `.bakan af` ile aynı günlük hakkı harcar. VPN'li saldırıda iz kaybolur ve
 * dosya kapanır. Bulunursa saldırgan hapse girer, çaldığının yarısı bankasından kurbana döner, fidye kilidi kalkar.
 * Bakanın kendi saldırısı da sıradan başarısızlık gibi görünür.
 *
 * @returns {{ degil: true } | { bugunVar: true } | { yok: true } | { kalan: number, izKayip: true } | { kalan: number, bulunamadi: true }
 *   | { kalan: number, saldiran: string, kurban: string, iade: number, kefalet: number } | null}
 */
export function izSur({ chatJid, userJid, id, rnd = randomInt, now = Date.now() }) {
  return kbIslem('İz sürme', { chatJid, userJid, id }, (q, k) => {
    secimKapat(q, chatJid, now)
    if (makamSahibi(q, chatJid, 'icisleri') !== userJid) return { degil: true }
    const gun = istanbulDay(new Date(now))
    const hak = q.bakanHakOku.get(chatJid, 'icisleri')
    const kullanilan = hak?.day === gun && hak.user_jid === userJid ? hak.adet : 0
    if (kullanilan >= ayarDeger('bakanGunluk', now, chatJid)) return { bugunVar: true }

    const kayit = k.kayitOku.get(chatJid, id)
    if (getDb().prepare("SELECT 1 FROM siber_etki WHERE kayit=? AND tarandi=0").get(id)) return { yok:true }
    if (!kayit || kayit.cozuldu || kayit.zaman <= now - IZ_SURESI_MS) return { yok: true }

    q.bakanHakYaz.run(chatJid, 'icisleri', userJid, gun, kullanilan + 1)
    const kalan = ayarDeger('bakanGunluk', now, chatJid) - kullanilan - 1
    if (kayit.vpn) {
      k.kayitCoz.run(2, id)
      return { kalan, izKayip: true }
    }
    if (rnd(100) >= IZ_SANSI || kayit.saldiran === userJid) return { kalan, bulunamadi: true }

    k.kayitCoz.run(1, id)
    const siber = Boolean(siberUrun(kayit.tur))
    k.fidyeKayitSil.run(chatJid, id)
    const { kefalet } = hapseAt(q, chatJid, kayit.saldiran, HAPIS_SAATI, now)
    const iade = bankadanBankaya(q, chatJid, kayit.saldiran, kayit.kurban, Math.floor(kayit.para / 2), now)
    return { ...(siber ? {siber:true} : {}), kalan, saldiran: kayit.saldiran, kurban: kayit.kurban, iade, kefalet }
  })
}

/** "Beni kim hackledi?" Muhbir bilmediği işten (kayıt yok, VPN) para almaz. */
export function muhbirKim({ chatJid, userJid, now = Date.now() }) {
  return kbIslem('Muhbir', { chatJid, userJid }, (q, k) => {
    const kayit = k.kayitSon.get(chatJid, userJid, now - MUHBIR_SURE_MS)
    if (!kayit) return { yok: true }
    if (kayit.vpn) return { vpn: true }
    const birim = q.kriptoOku.get(chatJid, userJid)?.birim ?? 0
    const ucret = katliFiyat(MUHBIR_KIM, karaborsaKati(q, chatJid)) * BIRIM
    if (birim < ucret) return { yetersiz: true, birim, ucret }
    return { saldiran: kayit.saldiran, tur: kayit.tur, zaman: kayit.zaman, birim: sulyDegis(q, chatJid, userJid, -ucret) }
  })
}

/** Hedefin gizli dosyası: offshore, yeraltı envanteri, duvar ve çete cephaneliği. Bot hedef olamaz. */
export function muhbirDosya({ chatJid, userJid, hedef, now = Date.now() }) {
  return kbIslem('Muhbir dosyası', { chatJid, userJid, hedef }, (q, k) => {
    if (botKimlikleri.has(hedef)) return { bot: true }
    const birim = q.kriptoOku.get(chatJid, userJid)?.birim ?? 0
    const ucret = katliFiyat(MUHBIR_DOSYA, karaborsaKati(q, chatJid)) * BIRIM
    if (birim < ucret) return { yetersiz: true, birim, ucret }
    const cete = ceteBul(q, chatJid, hedef)
    const h = hackSatiri(k, chatJid, hedef)
    const o = k.offshoreOku.get(chatJid, hedef)
    return {
      birim: sulyDegis(q, chatJid, userJid, -ucret),
      offshore: o ? { miktar: o.miktar, bitis: o.bitis } : null,
      envanter: k.envanter.all(chatJid, hedef),
      duvar: h.duvar > now ? h.duvar : 0,
      cete: cete?.ad ?? null,
      silahlar: cete ? k.cephane.all(chatJid, cete.anahtar) : [],
    }
  })
}

/** Sahte kimliği takar; takılıyken yenisi süreyi uzatır. @returns {{ yok: true } | { bitis: number } | null} */
export function maskeTak({ chatJid, userJid, now = Date.now() }) {
  return kbIslem('Sahte kimlik', { chatJid, userJid }, (q, k) => {
    if (!k.azalt.run(chatJid, userJid, 'kimlik').changes) return { yok: true }
    const bitis = Math.max(k.maskeOku.get(chatJid, userJid)?.bitis ?? 0, now) + MASKE_MS
    k.maskeYaz.run(chatJid, userJid, bitis)
    return { bitis }
  })
}

/** @returns {number} maskenin bitişi; takılı değilse 0 */
export function maskeBitisi(chatJid, userJid, now = Date.now()) {
  const bitis = kbIslem('Maske', { chatJid, userJid }, (q, k) => k.maskeOku.get(chatJid, userJid)?.bitis ?? 0) ?? 0
  return bitis > now ? bitis : 0
}


// --- Kasalar (Faz 89) --------------------------------------------------------------------
// Kasa ve anahtar envanteri, haftalık sınırlar ve gecelik anahtar. Kurallar lib/sandik.js'te saftır.

let sandikSorgulari = null
function sandikHazirla() {
  if (sandikSorgulari) return sandikSorgulari
  const db = getDb()
  if (!db) return null
  sandikSorgulari = {
    envanter: db.prepare('SELECT tur, tier, adet FROM sandik WHERE chat_jid = ? AND user_jid = ? AND adet > 0'),
    oku: db.prepare('SELECT adet FROM sandik WHERE chat_jid = ? AND user_jid = ? AND tur = ? AND tier = ?'),
    ekle: db.prepare(`
      INSERT INTO sandik (chat_jid, user_jid, tur, tier, adet) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT (chat_jid, user_jid, tur, tier) DO UPDATE SET adet = adet + excluded.adet
    `),
    sil: db.prepare('DELETE FROM sandik WHERE chat_jid = ? AND user_jid = ? AND tur = ? AND tier = ? AND adet <= 0'),
    haftaOku: db.prepare('SELECT * FROM sandik_hafta WHERE chat_jid = ? AND user_jid = ?'),
    haftaYaz: db.prepare(`
      INSERT INTO sandik_hafta (chat_jid, user_jid, hafta, kumar, soygun, alim) VALUES (@chat, @user, @hafta, @kumar, @soygun, @alim)
      ON CONFLICT (chat_jid, user_jid) DO UPDATE SET hafta = excluded.hafta, kumar = excluded.kumar, soygun = excluded.soygun, alim = excluded.alim
    `),
    gunOku: db.prepare('SELECT day FROM sandik_gun WHERE chat_jid = ? AND user_jid = ?'),
    gunYaz: db.prepare('INSERT OR REPLACE INTO sandik_gun (chat_jid, user_jid, day) VALUES (?, ?, ?)'),
    nftSahipli: db.prepare('SELECT no FROM nft WHERE chat_jid = ?'),
    nftVer: db.prepare('INSERT INTO nft (chat_jid, no, user_jid, alis) VALUES (?, ?, ?, 0)'),
  }
  return sandikSorgulari
}

function sandikEkle(s, chatJid, userJid, tur, tier, adet) {
  s.ekle.run(chatJid, userJid, tur, tier, adet)
  if (adet < 0) s.sil.run(chatJid, userJid, tur, tier)
}

/** Bu haftanın sayaçları; hafta değiştiyse sıfırdan. */
function sandikHaftasi(s, chatJid, userJid, now) {
  const hafta = haftaAnahtari(new Date(now))
  const r = s.haftaOku.get(chatJid, userJid)
  return r?.hafta === hafta ? r : { hafta, kumar: 0, soygun: 0, alim: 0 }
}
const haftaKaydet = (s, chatJid, userJid, h) => s.haftaYaz.run({ chat: chatJid, user: userJid, ...h })

/**
 * Bedava kasa: WhatsApp kumarında kazanılan elde ya da başarılı soygunda düşük olasılıkla düşer, haftalık sınırla
 * (kumar 3, soygun 2). Çağıran transaction içindedir. Panel kumarı bunu çağırmaz (bot sahibinin kararı).
 * @returns {{ tier: number, ad: string } | null}
 */
function kasaDusur(chatJid, userJid, kaynak, now, rnd = randomInt) {
  const s = sandikHazirla()
  if (!s || hesapKimligi(userJid) === botJid) return null
  const yuzde = ayarDeger(kaynak === 'kumar' ? 'kasaKumarDusme' : 'kasaSoygunDusme', now, chatJid)
  const sinir = ayarDeger(kaynak === 'kumar' ? 'kasaHaftalikKumar' : 'kasaHaftalikSoygun', now, chatJid)
  const h = sandikHaftasi(s, chatJid, userJid, now)
  if (h[kaynak] >= sinir || rnd(100) >= yuzde) return null
  const tier = rastgeleTier(rnd)
  sandikEkle(s, chatJid, userJid, 'kasa', tier, 1)
  haftaKaydet(s, chatJid, userJid, { ...h, [kaynak]: h[kaynak] + 1 })
  return { tier, ad: kasaBul(tier).ad }
}

const GUN_MS = 24 * SAAT_MS
const gunFarki = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / GUN_MS)

/**
 * Gecelik anahtar: her İstanbul gece yarısı herkese 1 rastgele anahtar. Bot kendiliğinden yazmadığı için anahtar kişi
 * kasalarına baktığında verilir; girmeyenin anahtarı en çok `ANAHTAR_BIRIKME` gün birikir. İlk bakışta 1 anahtar.
 * @returns {number[]} bu bakışta verilen anahtarların tier'leri
 */
function gecelikAnahtar(s, chatJid, userJid, now, rnd = randomInt) {
  if (hesapKimligi(userJid) === botJid || !ayarDeger('kasaGecelikAnahtar', now, chatJid)) return []
  const bugun = istanbulDay(new Date(now))
  const son = s.gunOku.get(chatJid, userJid)?.day
  if (son === bugun) return []
  const adet = son ? Math.min(Math.max(gunFarki(son, bugun), 1), ayarDeger('kasaAnahtarBirikme', now, chatJid)) : 1
  s.gunYaz.run(chatJid, userJid, bugun)
  const tierler = Array.from({ length: adet }, () => rastgeleTier(rnd))
  for (const t of tierler) sandikEkle(s, chatJid, userJid, 'anahtar', t, 1)
  return tierler
}

function envanterOku(s, chatJid, userJid) {
  const kasa = {}
  const anahtar = {}
  for (const r of s.envanter.all(chatJid, userJid)) (r.tur === 'kasa' ? kasa : anahtar)[r.tier] = r.adet
  return { kasa, anahtar }
}

/** `.kasa` ve paneldeki kasa sayfası; gecelik anahtar burada verilir. */
export function sandikDurumu({ chatJid, userJid, now = Date.now(), rnd = randomInt }) {
  try {
    const q = hazirla()
    const s = sandikHazirla()
    if (!q || !s) return null
    userJid = hesapKimligi(userJid)
    return getDb().transaction(() => {
      const yeni = gecelikAnahtar(s, chatJid, userJid, now, rnd)
      return {
        ...envanterOku(s, chatJid, userJid),
        yeniAnahtar: yeni,
        hafta: sandikHaftasi(s, chatJid, userJid, now),
        coin: q.coinOku.get(chatJid, userJid)?.bakiye ?? 0,
      }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Kasa durumu okunamadı', 'Could not read case status'))
    return null
  }
}

/**
 * Coinle kasa ya da anahtar alımı (`.coinmarket kasa|anahtar`). Kasa haftada `kasaHaftalikAlim` ayarı (varsayılan `HAFTALIK_ALIM`) kadar sınırlıdır,
 * anahtar sınırsızdır. Ödenen coin yanar.
 * @returns {{ yok: true } | { sinir: number } | { yetersiz: true, bakiye: number, ucret: number } | { adet, ucret, bakiye } | null}
 */
export function sandikAl({ chatJid, userJid, tur, tier, adet = 1, now = Date.now() }) {
  try {
    const q = hazirla()
    const s = sandikHazirla()
    if (!q || !s) return null
    userJid = hesapKimligi(userJid)
    const kasa = kasaBul(tier)
    if (!kasa || !['kasa', 'anahtar'].includes(tur) || !Number.isSafeInteger(adet) || adet < 1) return { yok: true }
    return getDb().transaction(() => {
      const h = sandikHaftasi(s, chatJid, userJid, now)
      const alimSiniri = ayarDeger('kasaHaftalikAlim', now, chatJid)
      if (tur === 'kasa' && h.alim + adet > alimSiniri) return { sinir: alimSiniri - h.alim }
      const coin = q.coinOku.get(chatJid, userJid)
      const bakiye = coin?.bakiye ?? 0
      const ucret = (tur === 'kasa' ? kasaFiyati(kasa.tier, chatJid) : anahtarFiyati(kasa.tier, chatJid)) * adet
      if (ucret > bakiye) return { yetersiz: true, bakiye, ucret }
      q.coinYaz.run({ chat: chatJid, user: userJid, bakiye: bakiye - ucret, toplu: coin.toplu_hak })
      sandikEkle(s, chatJid, userJid, tur, kasa.tier, adet)
      if (tur === 'kasa') haftaKaydet(s, chatJid, userJid, { ...h, alim: h.alim + adet })
      return { adet, ucret, bakiye: bakiye - ucret, kalanAlim: alimSiniri - h.alim - (tur === 'kasa' ? adet : 0) }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Kasa alınamadı', 'Could not buy case'))
    return null
  }
}

/**
 * Kasa açma: aynı tier'den bir kasa ve bir anahtar harcanır, ödül tek transaction'da yazılır. NFT ödülü o sınıftan
 * grupta sahibi olmayan birini verir; kalmadıysa yedek coin. Unvan var olan unvanı ezmez, yerine yedek coin.
 * @returns {{ kasaYok: true } | { anahtarYok: true } | { odul, sonuc: { coin?, kart?, unvan?, nft? }, coin: number } | null}
 */
// Bir kasa ve bir anahtar harcar, ödülü yazar. Çağıran transaction içindedir ve iki envanteri denetlemiştir.
function tekKasaAc(q, s, chatJid, userJid, kasa, rnd) {
  sandikEkle(s, chatJid, userJid, 'kasa', kasa.tier, -1)
  sandikEkle(s, chatJid, userJid, 'anahtar', kasa.tier, -1)

  const odul = odulCek(kasa, rnd)
  const sonuc = {}
  let coinEk = 0
  if (odul.tur === 'coin') coinEk = odul.adet
  else if (odul.tur === 'suly') {
    const birim = (q.kriptoOku.get(chatJid, userJid)?.birim ?? 0) + odul.adet * BIRIM
    q.kriptoYaz.run(chatJid, userJid, birim)
    sonuc.suly = odul.adet
  } else if (odul.tur === 'kart') {
    const kart = kartCek(KART_SETLERI[odul.set], rnd)
    q.kartEkle.run({ chat: chatJid, user: userJid, no: kart.no })
    sonuc.kart = kart
  } else if (odul.tur === 'unvan') {
    const market = q.marketOku.get(chatJid, userJid)
    if (market?.unvan) coinEk = odul.yedek
    else {
      q.marketYaz.run({ chat: chatJid, user: userJid, unvan: odul.unvan, kalkan: market?.kalkan_until ?? 0 })
      sonuc.unvan = odul.unvan
    }
  } else if (odul.tur === 'nft') {
    const sahipli = new Set(s.nftSahipli.all(chatJid).map((r) => r.no))
    const bos = NFTLER.filter((n) => !sahipli.has(n.no) && (odul.no ? n.no === odul.no : n.sinif === odul.sinif))
    if (bos.length) {
      const nft = bos[rnd(bos.length)]
      s.nftVer.run(chatJid, nft.no, userJid)
      sonuc.nft = nft
    } else coinEk = odul.yedek
  }
  if (coinEk) {
    const coin = q.coinOku.get(chatJid, userJid)
    q.coinYaz.run({ chat: chatJid, user: userJid, bakiye: (coin?.bakiye ?? 0) + coinEk, toplu: coin?.toplu_hak ?? 0 })
    sonuc.coin = coinEk
  }
  return { odul, sonuc, kasa }
}

export function sandikAc({ chatJid, userJid, tier, now = Date.now(), rnd = randomInt }) {
  try {
    const q = hazirla()
    const s = sandikHazirla()
    if (!q || !s) return null
    userJid = hesapKimligi(userJid)
    const kasa = kasaBul(tier)
    if (!kasa) return { kasaYok: true }
    return getDb().transaction(() => {
      gecelikAnahtar(s, chatJid, userJid, now, rnd)
      if (!(s.oku.get(chatJid, userJid, 'kasa', kasa.tier)?.adet > 0)) return { kasaYok: true }
      if (!(s.oku.get(chatJid, userJid, 'anahtar', kasa.tier)?.adet > 0)) return { anahtarYok: true }
      const acilan = tekKasaAc(q, s, chatJid, userJid, kasa, rnd)
      return { ...acilan, coin: q.coinOku.get(chatJid, userJid)?.bakiye ?? 0 }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Kasa açılamadı', 'Could not open case'))
    return null
  }
}

/** Tek komutla açılabilecek en çok kasa: sonuç mesajı okunur kalsın. */
export const TOPLU_ACMA_AZAMI = 100

/**
 * Toplu açma (bot sahibinin isteği, WhatsApp ve panel). tier null ise bütün tier'ler, küçükten büyüğe.
 * Her tier'de kasa ve anahtardan az olanı kadar açılır, toplam `adet`'i (en çok `TOPLU_ACMA_AZAMI`) geçmez.
 * Hepsi tek transaction'dadır: yarıda kalan açma olmaz.
 * @returns {{ acilan: object[], coin: number, kalan: { kasa: number, anahtar: number } } | { hicYok: true } | null}
 */
export function sandikTopluAc({ chatJid, userJid, tier = null, adet = TOPLU_ACMA_AZAMI, now = Date.now(), rnd = randomInt }) {
  try {
    const q = hazirla()
    const s = sandikHazirla()
    if (!q || !s) return null
    userJid = hesapKimligi(userJid)
    const kasalar = tier ? [kasaBul(tier)].filter(Boolean) : SANDIKLAR
    let kalanHak = Math.min(Math.max(0, Math.floor(adet)), TOPLU_ACMA_AZAMI)
    return getDb().transaction(() => {
      gecelikAnahtar(s, chatJid, userJid, now, rnd)
      const acilan = []
      for (const kasa of kasalar) {
        const n = Math.min(
          s.oku.get(chatJid, userJid, 'kasa', kasa.tier)?.adet ?? 0,
          s.oku.get(chatJid, userJid, 'anahtar', kasa.tier)?.adet ?? 0,
          kalanHak,
        )
        for (let i = 0; i < n; i++) acilan.push(tekKasaAc(q, s, chatJid, userJid, kasa, rnd))
        kalanHak -= Math.max(0, n)
      }
      if (!acilan.length) return { hicYok: true }
      // Açılmadan kalan eşleşmiş çift: kullanıcıya "daha var" demek için.
      const kalan = kasalar.reduce((a, k) => a + Math.min(s.oku.get(chatJid, userJid, 'kasa', k.tier)?.adet ?? 0, s.oku.get(chatJid, userJid, 'anahtar', k.tier)?.adet ?? 0), 0)
      return { acilan, coin: q.coinOku.get(chatJid, userJid)?.bakiye ?? 0, kalan }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Kasalar toplu açılamadı', 'Could not open cases in bulk'))
    return null
  }
}

/**
 * Kasa ya da anahtar devri. Borçlu ve ambargolu gönderemez (`.coindevret` gibi: kasa tahsilata girmez).
 * @returns {{ borclu: true } | { ambargo: number } | { yetersiz: true, adet: number } | { kaynakAdet, hedefAdet } | null}
 */
export function sandikDevret({ chatJid, kaynak, hedef, tur, tier, adet = 1, now = Date.now() }) {
  try {
    const q = hazirla()
    const s = sandikHazirla()
    if (!q || !s) return null
    kaynak = hesapKimligi(kaynak)
    hedef = hesapKimligi(hedef)
    return getDb().transaction(() => {
      if (borcluMu(q, chatJid, kaynak, now)) return { borclu: true }
      const ambargo = ambargoBitisi(q, chatJid, kaynak, now)
      if (ambargo) return { ambargo }
      const eldeki = s.oku.get(chatJid, kaynak, tur, tier)?.adet ?? 0
      if (!Number.isSafeInteger(adet) || adet < 1 || adet > eldeki) return { yetersiz: true, adet: eldeki }
      sandikEkle(s, chatJid, kaynak, tur, tier, -adet)
      sandikEkle(s, chatJid, hedef, tur, tier, adet)
      return { kaynakAdet: eldeki - adet, hedefAdet: s.oku.get(chatJid, hedef, tur, tier)?.adet ?? 0 }
    })()
  } catch (err) {
    logger.error({ err, chatJid, kaynak, hedef }, t('Kasa devredilemedi', 'Could not transfer case'))
    return null
  }
}

/**
 * Sahibin `.kasa dağıt`'ı: her üyeye T1-T4 arası rastgele 1 kasa. Haftalık düşme ve alım sınırlarına sayılmaz,
 * bot hesabı almaz. @returns {{ jid: string, tier: number }[] | null}
 */
export function sandikDagit({ chatJid, uyeler, rnd = randomInt }) {
  try {
    const s = sandikHazirla()
    if (!s) return null
    return getDb().transaction(() => [...new Set(uyeler.map(hesapKimligi))]
      .filter((jid) => jid !== botJid)
      .map((jid) => {
        const tier = rastgeleTier(rnd, DAGITIM_AZAMI_TIER)
        sandikEkle(s, chatJid, jid, 'kasa', tier, 1)
        return { jid, tier }
      }))()
  } catch (err) {
    logger.error({ err, chatJid }, t('Kasa dağıtılamadı', 'Could not give out cases'))
    return null
  }
}

/**
 * Yönetim panelinden kasa ya da anahtar verme (Faz 90). Eksi adet alır, envanter sıfırın altına inmez. Haftalık
 * sınırlara sayılmaz. @returns {{ once: number, adet: number } | { yok: true } | null}
 */
export function sandikVer({ chatJid, userJid, tur, tier, adet }) {
  try {
    const s = sandikHazirla()
    if (!s) return null
    if (!kasaBul(tier) || !['kasa', 'anahtar'].includes(tur) || !Number.isSafeInteger(adet) || !adet) return { yok: true }
    userJid = hesapKimligi(userJid)
    return getDb().transaction(() => {
      const once = s.oku.get(chatJid, userJid, tur, Number(tier))?.adet ?? 0
      const fark = Math.max(adet, -once)
      if (fark) sandikEkle(s, chatJid, userJid, tur, Number(tier), fark)
      return { once, adet: once + fark }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Kasa verilemedi', 'Could not give case'))
    return null
  }
}

/** Testler için: düşmeyi kendi transaction'ında dener. */
export function kasaDusurDene({ chatJid, userJid, kaynak, now = Date.now(), rnd = randomInt }) {
  return getDb().transaction(() => kasaDusur(chatJid, userJid, kaynak, now, rnd))()
}

// --- Faz 109: prestij (mülk bakımı, süs, çete üssü, müzayede) -----------------------------------------------------
// Ödenen coin yanar. Kurallar lib/prestij.js'tedir.

let prestijSorgulari = null
function prestijHazirla() {
  if (prestijSorgulari) return prestijSorgulari
  const db = getDb()
  if (!db) return null
  prestijSorgulari = {
    bakimOku: db.prepare('SELECT bitis FROM mulk_bakim WHERE chat_jid = ? AND user_jid = ?'),
    bakimYaz: db.prepare('INSERT OR REPLACE INTO mulk_bakim (chat_jid, user_jid, bitis) VALUES (?, ?, ?)'),
    susVar: db.prepare('SELECT 1 FROM sus WHERE chat_jid = ? AND user_jid = ? AND tur = ? AND kod = ?'),
    susEkle: db.prepare('INSERT OR IGNORE INTO sus (chat_jid, user_jid, tur, kod) VALUES (?, ?, ?, ?)'),
    suslerim: db.prepare('SELECT tur, kod FROM sus WHERE chat_jid = ? AND user_jid = ?'),
    seciliOku: db.prepare('SELECT renk, rozet FROM sus_secili WHERE chat_jid = ? AND user_jid = ?'),
    seciliYaz: db.prepare('INSERT OR REPLACE INTO sus_secili (chat_jid, user_jid, renk, rozet) VALUES (@chat, @user, @renk, @rozet)'),
    usOku: db.prepare('SELECT seviye FROM cete_us WHERE chat_jid = ? AND anahtar = ?'),
    usYaz: db.prepare('INSERT OR REPLACE INTO cete_us (chat_jid, anahtar, seviye) VALUES (?, ?, ?)'),
    lotOku: db.prepare('SELECT * FROM muzayede WHERE chat_jid = ? AND hafta = ?'),
    lotYaz: db.prepare(`
      INSERT INTO muzayede (chat_jid, hafta, lot, user_jid, teklif, teslim, zaman) VALUES (@chat, @hafta, @lot, @user, @teklif, 0, @zaman)
      ON CONFLICT(chat_jid, hafta) DO UPDATE SET user_jid = excluded.user_jid, teklif = excluded.teklif, zaman = excluded.zaman
    `),
    acikLotlar: db.prepare('SELECT * FROM muzayede WHERE chat_jid = ? AND hafta < ? AND teslim = 0'),
    teslimEt: db.prepare('UPDATE muzayede SET teslim = 1 WHERE chat_jid = ? AND hafta = ?'),
    sonKazanan: db.prepare('SELECT * FROM muzayede WHERE chat_jid = ? AND teslim = 1 ORDER BY hafta DESC LIMIT 1'),
  }
  return prestijSorgulari
}

/** Bakımın bittiği an (ms); hiç ödenmediyse 0. */
function bakimBitisi(chatJid, userJid) {
  return prestijHazirla()?.bakimOku.get(chatJid, userJid)?.bitis ?? 0
}

/**
 * Bakımlı mülklerin kirasını şimdiye kadar işler (bakım bittiyse geçen saatler yanar). Bakım uzatılmadan önce
 * çağrılır, yoksa yeni ödeme geçmiş saatlerin kirasını da geri getirirdi. Çağıran transaction içindedir.
 */
function bakimliKiraIsle(q, chatJid, userJid, now) {
  for (const satir of q.mulkleriOku.all(chatJid, userJid)) {
    const mulk = MULKLER.find((m) => m.kod === satir.kod)
    if (mulk && bakimli(mulk)) mulkKaydet(q, chatJid, userJid, mulk.kod, kiraIsle(q, chatJid, userJid, satir, mulk, now))
  }
}

/** Büyük mülk alınınca bakım boşsa ilk gün bedavadır. Çağıran transaction içindedir. */
function bakimIlkGun(q, chatJid, userJid, now) {
  if (userJid === botJid || bakimBitisi(chatJid, userJid) > now) return
  bakimliKiraIsle(q, chatJid, userJid, now)
  prestijHazirla().bakimYaz.run(chatJid, userJid, now + BAKIM_ILK_MS)
}

/** @returns {{ gunluk: number, bitis: number, mulkler: { mulk: object, adet: number }[] } | null} */
export function bakimDurumu({ chatJid, userJid, now = Date.now() }) {
  try {
    const q = hazirla()
    if (!q) return null
    const mulkler = q.mulkleriOku.all(chatJid, userJid).flatMap((satir) => {
      const mulk = MULKLER.find((m) => m.kod === satir.kod)
      return mulk && bakimli(mulk) ? [{ mulk, adet: satir.adet }] : []
    })
    const bitis = bakimBitisi(chatJid, userJid)
    const gunluk = userJid === botJid ? 0 : katliCoin(gunlukBakim(mulkler), coinFiyatKati(q, chatJid))
    return { gunluk, bitis: bitis > now ? bitis : 0, mulkler }
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Bakım okunamadı', 'Could not read upkeep'))
    return null
  }
}

/**
 * `gun` günlük bakımı peşin öder (en çok BAKIM_AZAMI_GUN ileriye). Ücret o anki büyük mülklere göredir.
 *
 * @returns {{ gerekYok: true } | { dolu: true, bitis: number } | { yetersiz: true, bakiye: number, ucret: number }
 *   | { gun: number, ucret: number, bitis: number, bakiye: number } | null}
 */
export function bakimOde({ chatJid, userJid, gun = 1, now = Date.now() }) {
  siberZaman(chatJid, now)
  try {
    const q = hazirla()
    const p = prestijHazirla()
    if (!q || !p) return null
    return getDb().transaction(() => {
      const durum = bakimDurumu({ chatJid, userJid, now })
      if (!durum?.gunluk) return { gerekYok: true }
      const taban = Math.max(bakimBitisi(chatJid, userJid), now)
      const yer = Math.floor((now + BAKIM_AZAMI_GUN * BAKIM_GUN_MS - taban) / BAKIM_GUN_MS)
      const gercek = Math.min(Math.max(1, Math.floor(gun) || 1), yer)
      if (gercek < 1) return { dolu: true, bitis: taban }
      const ucret = durum.gunluk * gercek
      const eldeki = q.coinOku.get(chatJid, userJid)?.bakiye ?? 0
      if (ucret > eldeki) return { yetersiz: true, bakiye: eldeki, ucret }

      bakimliKiraIsle(q, chatJid, userJid, now)
      const bakiye = coinFark(q, chatJid, userJid, -ucret)
      const bitis = taban + gercek * BAKIM_GUN_MS
      p.bakimYaz.run(chatJid, userJid, bitis)
      return { gun: gercek, ucret, bitis, bakiye }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Bakım ödenemedi', 'Could not pay upkeep'))
    return null
  }
}

/** Alınan süsler ve takılı olanlar. @returns {{ renkler: string[], rozetler: string[], renk: string, rozet: string }} */
export function susDurumu(chatJid, userJid) {
  try {
    const p = prestijHazirla()
    if (!p) return { renkler: [], rozetler: [], renk: '', rozet: '' }
    const sahip = p.suslerim.all(chatJid, userJid)
    const secili = p.seciliOku.get(chatJid, userJid) ?? { renk: '', rozet: '' }
    return {
      renkler: sahip.filter((x) => x.tur === 'renk').map((x) => x.kod),
      rozetler: sahip.filter((x) => x.tur === 'rozet').map((x) => x.kod),
      ...secili,
    }
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Süsler okunamadı', 'Could not read cosmetics'))
    return { renkler: [], rozetler: [], renk: '', rozet: '' }
  }
}

/** Takılı rozetin emojisi; yoksa ''. `.profil` ve sıralamalar için. */
export function rozetOku(chatJid, userJid) {
  return rozetEmojisi(susDurumu(chatJid, userJid).rozet)
}

/**
 * Süs alır ve hemen takar; ödenen coin yanar.
 *
 * @returns {{ yok: true } | { zatenVar: true } | { yetersiz: true, bakiye: number } | { bakiye: number, oge: object } | null}
 */
export function susAl({ chatJid, userJid, tur, ad }) {
  try {
    const q = hazirla()
    const p = prestijHazirla()
    if (!q || !p) return null
    const oge = susBul(tur, ad)
    if (!oge) return { yok: true }
    return getDb().transaction(() => {
      if (p.susVar.get(chatJid, userJid, tur, oge.kod)) return { zatenVar: true }
      const eldeki = q.coinOku.get(chatJid, userJid)?.bakiye ?? 0
      const fiyat = katliCoin(oge.fiyat, coinFiyatKati(q, chatJid))
      if (fiyat > eldeki) return { yetersiz: true, bakiye: eldeki, fiyat }
      const bakiye = coinFark(q, chatJid, userJid, -fiyat)
      p.susEkle.run(chatJid, userJid, tur, oge.kod)
      const secili = p.seciliOku.get(chatJid, userJid) ?? { renk: '', rozet: '' }
      p.seciliYaz.run({ chat: chatJid, user: userJid, ...secili, [tur]: oge.kod })
      return { bakiye, oge, fiyat }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Süs alınamadı', 'Could not buy cosmetic'))
    return null
  }
}

/** Sahip olunan süsü takar; `ad` boşsa o türü çıkarır. @returns {{ yok: true } | { sahipDegil: true } | { oge: object | null } | null} */
export function susTak({ chatJid, userJid, tur, ad = '' }) {
  try {
    const p = prestijHazirla()
    if (!p || !['renk', 'rozet'].includes(tur)) return null
    const oge = ad ? susBul(tur, ad) : null
    if (ad && !oge) return { yok: true }
    if (oge && !p.susVar.get(chatJid, userJid, tur, oge.kod)) return { sahipDegil: true }
    const secili = p.seciliOku.get(chatJid, userJid) ?? { renk: '', rozet: '' }
    p.seciliYaz.run({ chat: chatJid, user: userJid, ...secili, [tur]: oge?.kod ?? '' })
    return { oge }
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Süs takılamadı', 'Could not equip cosmetic'))
    return null
  }
}

/** Çete üssünün seviyesi; yoksa 0. */
export function usSeviyesi(chatJid, anahtar) {
  return prestijHazirla()?.usOku.get(chatJid, anahtar)?.seviye ?? 0
}

/**
 * Üyenin çetesinin üssünü bir seviye kurar ya da yükseltir; coin ödeyenden yanar.
 *
 * @returns {{ ceteYok: true } | { tavan: true } | { yetersiz: true, bakiye: number, fiyat: number }
 *   | { seviye: number, us: object, bakiye: number, ad: string } | null}
 */
export function usYukselt({ chatJid, userJid }) {
  try {
    const q = hazirla()
    const p = prestijHazirla()
    if (!q || !p) return null
    return getDb().transaction(() => {
      const cete = ceteBul(q, chatJid, userJid)
      if (!cete) return { ceteYok: true }
      const sonraki = usBilgisi(usSeviyesi(chatJid, cete.anahtar) + 1)
      if (!sonraki) return { tavan: true }
      const eldeki = q.coinOku.get(chatJid, userJid)?.bakiye ?? 0
      const fiyat = katliCoin(sonraki.fiyat, coinFiyatKati(q, chatJid))
      if (fiyat > eldeki) return { yetersiz: true, bakiye: eldeki, fiyat }
      const bakiye = coinFark(q, chatJid, userJid, -fiyat)
      p.usYaz.run(chatJid, cete.anahtar, sonraki.seviye)
      return { seviye: sonraki.seviye, us: sonraki, bakiye, ad: cete.ad, fiyat }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Çete üssü yükseltilemedi', 'Could not upgrade gang base'))
    return null
  }
}

/** Biten haftaların lotunu kazanana verir (unvan yazılır, kalkan korunur). Çağıran transaction içindedir. */
function muzayedeKapat(q, p, chatJid, now) {
  const kapanan = []
  for (const r of p.acikLotlar.all(chatJid, haftaAnahtari(new Date(now)))) {
    const lot = lotBul(r.lot)
    if (lot && r.user_jid) {
      const market = q.marketOku.get(chatJid, r.user_jid)
      q.marketYaz.run({ chat: chatJid, user: r.user_jid, unvan: lot.unvan, kalkan: market?.kalkan_until ?? 0 })
      kapanan.push({ ...r, unvan: lot.unvan })
    }
    p.teslimEt.run(chatJid, r.hafta)
  }
  return kapanan
}

/**
 * Bu haftanın müzayedesi; biten haftalar okunurken kapanır (bot kendiliğinden yazmaz, `.sezon` gibi).
 *
 * @returns {{ hafta: string, bitis: number, lot: object, enYuksek: { user: string, teklif: number } | null, asgari: number,
 *   kapanan: object[], son: object | null } | null}
 */
export function muzayedeDurumu({ chatJid, now = Date.now() }) {
  try {
    const q = hazirla()
    const p = prestijHazirla()
    if (!q || !p) return null
    return getDb().transaction(() => {
      const kapanan = muzayedeKapat(q, p, chatJid, now)
      const hafta = haftaAnahtari(new Date(now))
      const satir = p.lotOku.get(chatJid, hafta)
      const son = p.sonKazanan.get(chatJid)
      return {
        hafta,
        bitis: haftaBitisi(hafta),
        lot: haftaninLotu(chatJid, hafta),
        enYuksek: satir?.user_jid ? { user: satir.user_jid, teklif: satir.teklif } : null,
        asgari: asgariTeklif(satir?.teklif ?? 0, coinFiyatKati(q, chatJid)),
        kapanan,
        son: son?.user_jid ? { ...son, unvan: lotBul(son.lot)?.unvan ?? '' } : null,
      }
    })()
  } catch (err) {
    logger.error({ err, chatJid }, t('Müzayede okunamadı', 'Could not read auction'))
    return null
  }
}

/**
 * Teklif verir: coin hemen alınır, geçilen teklif sahibine iade edilir. Kendi teklifini artıran yalnızca farkı öder.
 *
 * @returns {{ dusuk: true, asgari: number } | { yetersiz: true, bakiye: number, gereken: number } | { bot: true }
 *   | { teklif: number, bakiye: number, gecilen: string | null, lot: object } | null}
 */
export function muzayedeTeklif({ chatJid, userJid, teklif, now = Date.now() }) {
  try {
    const q = hazirla()
    const p = prestijHazirla()
    if (!q || !p) return null
    if (userJid === botJid) return { bot: true }
    return getDb().transaction(() => {
      muzayedeKapat(q, p, chatJid, now)
      const hafta = haftaAnahtari(new Date(now))
      const lot = haftaninLotu(chatJid, hafta)
      const satir = p.lotOku.get(chatJid, hafta)
      const asgari = asgariTeklif(satir?.teklif ?? 0, coinFiyatKati(q, chatJid))
      if (!Number.isSafeInteger(teklif) || teklif < asgari) return { dusuk: true, asgari }

      const kendisi = satir?.user_jid === userJid
      const gereken = kendisi ? teklif - satir.teklif : teklif
      const eldeki = q.coinOku.get(chatJid, userJid)?.bakiye ?? 0
      if (gereken > eldeki) return { yetersiz: true, bakiye: eldeki, gereken }

      const bakiye = coinFark(q, chatJid, userJid, -gereken)
      const gecilen = satir?.user_jid && !kendisi ? satir.user_jid : null
      if (gecilen) coinFark(q, chatJid, gecilen, satir.teklif)
      p.lotYaz.run({ chat: chatJid, hafta, lot: lot.kod, user: userJid, teklif, zaman: now })
      return { teklif, bakiye, gecilen, lot }
    })()
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Müzayede teklifi yazılamadı', 'Could not write auction bid'))
    return null
  }
}



// --- Kaçak mal (.kaçak, Faz 128; kurallar lib/kacak.js) ---

let kacakSorgulari
let kacakDb

function kacakHazirla() {
  const db = getDb()
  if (kacakSorgulari && kacakDb === db) return kacakSorgulari
  kacakDb = db
  kacakSorgulari = {
    oku: db.prepare('SELECT * FROM kacak WHERE chat_jid = ? AND user_jid = ?'),
    yaz: db.prepare(`
      INSERT OR REPLACE INTO kacak (chat_jid, user_jid, mal, sehir, adet, bedel, kazanc, baskin, rusvet, baslangic, bitis)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `),
    bitir: db.prepare('UPDATE kacak SET durum = ?, odeme = ? WHERE chat_jid = ? AND user_jid = ?'),
  }
  return kacakSorgulari
}

const kacakYolda = (chatJid, userJid) => kacakHazirla().oku.get(chatJid, userJid)?.durum === 'yolda'

/** `baskin` dışarı verilmez: kamyon varana kadar sonuç bilinmesin. */
const seferGorunumu = ({ mal, sehir, adet, bedel, kazanc, odeme, rusvet, durum, baslangic, bitis }) =>
  ({ mal, sehir, adet, bedel, kazanc, odeme, rusvet: Boolean(rusvet), durum, baslangic, bitis })

/** Süresi dolan seferi kapatır ve Suly'yi yazar; çağıran transaction içindedir. @returns {boolean} yeni kapandı */
function kacakKapat(q, k, chatJid, userJid, now) {
  const s = kacakHazirla().oku.get(chatJid, userJid)
  if (s?.durum !== 'yolda' || s.bitis > now || paraDonukMu(chatJid)) return false
  const odeme = !s.baskin ? s.kazanc : s.rusvet ? Math.floor((s.bedel * RUSVET_IADE) / 100) : 0
  // Yakalanmayan kamyonda rüşvet çantası sahibine döner.
  if (!s.baskin && s.rusvet) k.ekle.run(chatJid, userJid, 'rusvet', 1)
  if (odeme) sulyDegis(q, chatJid, userJid, odeme)
  kacakHazirla().bitir.run(s.baskin ? 'yakalandi' : 'vardi', odeme, chatJid, userJid)
  return true
}

/** Süresi dolan sefer burada kapanır; bot kendiliğinden yazmaz. `yeni`: sefer bu okumada kapandı. */
export function kacakDurumu({ chatJid, userJid, now = Date.now() }) {
  return kbIslem('Kaçak durumu', { chatJid, userJid }, (q, k) => {
    const yeni = kacakKapat(q, k, chatJid, userJid, now)
    const s = kacakHazirla().oku.get(chatJid, userJid)
    const kat = karaborsaKati(q, chatJid)
    return {
      yeni,
      sefer: s ? seferGorunumu(s) : null,
      birim: q.kriptoOku.get(chatJid, userJid)?.birim ?? 0,
      azami: katliFiyat(KAMYON_AZAMI, kat),
      vpn: k.adet.get(chatJid, userJid, 'vpn')?.adet ?? 0,
      rusvet: k.adet.get(chatJid, userJid, 'rusvet')?.adet ?? 0,
      mallar: gununMallari(chatJid, istanbulDay(new Date(now))).map((m) => ({ ...m, birimFiyat: katliFiyat(m.fiyat, kat) })),
    }
  })
}

/**
 * Kamyonu yola çıkarır. Yakalanma zarı burada atılır: varışta atılsaydı bakıp bakmamak sonucu etkilerdi.
 *
 * @param {{ adet: number | 'hepsi' }} secenek
 * @returns {{ hata: string } | { mal: string, sehir: string, adet: number, bedel: number, kazanc: number, risk: number, bitis: number } | null}
 */
export function kacakYolla({ chatJid, userJid, mal, sehir, adet, vpn = false, rusvet = false, rnd = randomInt, now = Date.now() }) {
  return kbIslem('Kaçak sefer', { chatJid, userJid }, (q, k) => {
    kacakKapat(q, k, chatJid, userJid, now)
    if (kacakYolda(chatJid, userJid)) return { hata: t('🚚 Kamyonun zaten yolda. Önce o dönsün.', '🚚 Your truck is already on the road. Wait for it first.') }
    if ((q.hapisOku.get(chatJid, userJid)?.bitis ?? 0) > now) return { hata: t('🚔 Hapisteyken kamyon yollayamazsın.', '🚔 You can\'t send a truck from jail.') }

    const m = gununMallari(chatJid, istanbulDay(new Date(now))).find((x) => x.kod === mal)
    const s = sehirKoduyla(sehir)
    if (!m || !s) return { hata: t('🚚 Bu mal bugün satılmıyor.', '🚚 These goods are not sold today.') }

    const kat = karaborsaKati(q, chatJid)
    const birimFiyat = katliFiyat(m.fiyat, kat)
    const azami = Math.max(1, Math.floor(katliFiyat(KAMYON_AZAMI, kat) / birimFiyat))
    const eldeki = q.kriptoOku.get(chatJid, userJid)?.birim ?? 0
    const n = adet === 'hepsi' ? Math.max(1, Math.min(azami, Math.floor(eldeki / (birimFiyat * BIRIM)))) : adet
    if (n > azami) return { hata: t(`📦 Kamyona bu maldan en çok ${binlik(azami)} tane sığar.`, `📦 The truck holds at most ${binlik(azami)} of these.`) }
    const bedel = n * birimFiyat * BIRIM
    if (bedel > eldeki) return { hata: t(`🟠 ${sulyYaz(bedel)} Suly gerekiyor, sende ${sulyYaz(eldeki)} var.`, `🟠 You need ${sulyYaz(bedel)} Suly, you have ${sulyYaz(eldeki)}.`) }
    if (vpn && !k.adet.get(chatJid, userJid, 'vpn')?.adet) return { hata: t('🛰️ VPN\'in yok. `.sulymarket`', '🛰️ You have no VPN. `.sulymarket`') }
    if (rusvet && !k.adet.get(chatJid, userJid, 'rusvet')?.adet) return { hata: t('💼 Rüşvet çantan yok. `.sulymarket`', '💼 You have no bribe briefcase. `.sulymarket`') }

    if (vpn) k.azalt.run(chatJid, userJid, 'vpn')
    if (rusvet) k.azalt.run(chatJid, userJid, 'rusvet')
    const { kar, risk } = seferOrani(m, s, vpn)
    const kazanc = Math.floor((bedel * (100 + kar)) / 100)
    const bitis = now + seferMs(s)
    sulyDegis(q, chatJid, userJid, -bedel)
    kacakHazirla().yaz.run(chatJid, userJid, m.kod, s.kod, n, bedel, kazanc, rnd(100) < risk ? 1 : 0, rusvet ? 1 : 0, now, bitis)
    return { mal: m.kod, sehir: s.kod, adet: n, bedel, kazanc, risk, bitis }
  })
}

// Siber savaş. Saatleri olay anında ilerlet, ağ çağrısını yazma kilidinin dışında tut.
export function siberUyeler(chat, uyeler, now = Date.now()) {
  const db = getDb()
  db.transaction(() => {
    db.prepare('DELETE FROM siber_uye WHERE chat_jid=?').run(chat)
    const yaz = db.prepare('INSERT OR IGNORE INTO siber_uye VALUES (?,?,?)')
    for (const jid of uyeler) if (jid && !botHesabiMi(jid)) yaz.run(chat, jid, now)
  }).immediate()
}

export function siberUyeCikar(chat, uyeler) {
  const db = getDb()
  db.transaction(() => {
    const sil = db.prepare('DELETE FROM siber_uye WHERE chat_jid=? AND user_jid=?')
    for (const jid of uyeler) sil.run(chat, jid)
  }).immediate()
}
export function siberKimlik(chat, user) {
  return createHash('sha256')
    .update(chat + '/' + user)
    .digest('hex')
    .slice(0, 10)
}
export function siberHedefler(chat) {
  return getDb()
    .prepare(
      `SELECT user_jid FROM siber_uye JOIN stats USING(chat_jid,user_jid)
    WHERE chat_jid=? ORDER BY user_jid`,
    )
    .all(chat)
    .map((r) => r.user_jid)
    .filter((j) => !botHesabiMi(j))
}

function etkiler(chat, user, now) {
  return hazirla()?.siberAktif.all(chat, user, now) ?? []
}
function bankaEngel(chat, user, now) {
  const e = etkiler(chat, user, now).find((x) => ['hayalet', 'kriptofidye'].includes(x.kod))
  if (!e) return null
  return e.kod === 'hayalet' ? { hayalet: true } : { kripto: e.fidye, bitis: e.bitis }
}
function kapatEtki(e, sebep) {
  getDb().prepare("UPDATE siber_etki SET son=? WHERE id=? AND son=''").run(sebep, e.id)
}
function hareket(e, zaman, xp = 0, coin = 0, birim = 0, anahtar = e.id + '/' + zaman) {
  getDb().prepare('INSERT INTO siber_islem VALUES (?,?,?,?,?,?,?)').run(e.chat_jid, anahtar, e.id, zaman, xp, coin, birim)
}

function bankaPayi(q, e, now) {
  const { chat_jid: chat, hedef, saldiran } = e
  const kaynak = faizIsle(q, chat, hedef, now).hesap.bakiye
  const alan = faizIsle(q, chat, saldiran, now).hesap.bakiye
  const pay = Math.floor((kaynak * siberUrun(e.kod).oran) / 100)
  // Büyük REAL bakiyelerde iki tarafın temsil edebildiği ortak tutarı kullan.
  const adim = 2 ** Math.max(0, Math.floor(Math.log2(Math.max(kaynak, alan + pay))) - 52)
  const tutar = Math.floor(pay / adim) * adim
  if (tutar <= 0 || tutar > kaynak || alan + tutar - alan !== tutar || kaynak - (kaynak - tutar) !== tutar) return 0
  return bankadanBankaya(q, chat, hedef, saldiran, tutar, now)
}

function ilerletSiber(chat, now, rnd = randomInt) {
  const db = getDb()
  if (!hazirla().siberVade.get(chat, now)) return
  const sirada = db.prepare("SELECT * FROM siber_etki WHERE chat_jid=? AND son='' AND sonraki<=? ORDER BY sonraki,id LIMIT 1")
  if (donmaAni(chat) !== null) return
  const q = hazirla()
  const k = kbHazirla()
  for (let e; (e = sirada.get(chat, now));) {
    const an = e.sonraki
    if (!q.oku.get(chat, e.hedef) || !q.oku.get(chat, e.saldiran)) {
      kapatEtki(e, 'silindi')
      continue
    }
    if (e.kod === 'hayalet') {
      hareket(e, an, bankaPayi(q, e, an))
      if (e.kalan > 1 && an < e.bitis) {
        db.prepare('UPDATE siber_etki SET kalan=kalan-1,sonraki=? WHERE id=?').run(Math.min(e.bitis, an + SIBER.aralik), e.id)
        continue
      }
    }
    if (e.kod === 'solucan') solucanAtla(q, k, e, an, rnd)
    if (e.kod === 'madenci' || e.kod === 'tapuvirusu') gelirIsle(q, e, an)
    kapatEtki(e, 'sure')
  }
}

export function siberZaman(chat, now = Date.now(), rnd = randomInt) {
  const db = getDb()
  if (!hazirla()?.siberVade.get(chat, now)) return
  db.transaction(() => ilerletSiber(chat, now, rnd)).immediate()
}

export function siberTur(now = Date.now()) {
  const db = getDb()
  if (!db) return
  for (const { chat_jid } of db.prepare("SELECT DISTINCT chat_jid FROM siber_etki WHERE son='' AND sonraki<=?").all(now))
    siberZaman(chat_jid, now)
}

function siberIslem(chat, user, now, rnd, fn) {
  const db = getDb()
  return db
    .transaction(() => {
      if (donmaAni(chat) !== null) return { engel: 'donuk' }
      ilerletSiber(chat, now, rnd)
      const q = hazirla()
      if (!q.oku.get(chat, user)) return { engel: 'uye' }
      return fn(q, kbHazirla(), db)
    })
    .immediate()
}

function uygunHedef(q, k, chat, user, hedef, kod, now) {
  if (!hedef || hedef === user || botHesabiMi(hedef) || !q.oku.get(chat, hedef)) return 'uye'
  const varOlan = etkiler(chat, hedef, now).map((e) => e.kod)
  if (uyumsuz(kod, varOlan, k.fidyeOku.get(chat, hedef)?.bitis > now)) return 'cakisma'
  if (kod !== 'sakavirusu') {
    if (hackSatiri(k, chat, hedef).korunma > now) return 'korunma'
    if (
      getDb()
        .prepare("SELECT 1 FROM siber_etki WHERE chat_jid=? AND saldiran=? AND hedef=? AND kod!='sakavirusu' AND bas>?")
        .get(chat, user, hedef, now - ayarMs('siberBeklemeSaat', now, chat))
    )
      return 'bekle'
  }
  if (kod === 'tapuvirusu' && !q.mulkleriOku.all(chat, hedef).some((m) => m.adet > 0)) return 'mulk'
  return null
}

function engelle(k, chat, hedef, kod, now) {
  if (hackSatiri(k, chat, hedef).duvar > now) return 'duvar'
  if (sureliAktif(k, chat, hedef, 'antivirus', now)) return 'antivirus'
  if (sureliAktif(k, chat, hedef, 'asi_' + kod, now)) return 'asi'
  return null
}

function bulastir(q, k, { chat, user, hedef, kod, now, vpn, fidye = 0, zincir = randomUUID(), kalan = siberUrun(kod).hak }) {
  const db = getDb()
  const bitis = now + (kod === 'solucan' ? SIBER.aralik : siberUrun(kod).ms)
  const sonraki = kod === 'hayalet' ? now + SIBER.aralik : bitis
  const kayit = saldiriKaydet(k, { chatJid: chat, hacker: user, kurban: hedef, tur: kod, para: 0, vpn, now })
  const id = db
    .prepare(
      `INSERT INTO siber_etki(chat_jid,kod,saldiran,hedef,bas,bitis,sonraki,kalan,zincir,vpn,kayit,fidye)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    )
    .run(chat, kod, user, hedef, now, bitis, sonraki, kalan, zincir, +vpn, kayit, fidye).lastInsertRowid
  const e = db.prepare('SELECT * FROM siber_etki WHERE id=?').get(id)
  if (kod === 'solucan') {
    hareket(e, now, bankaPayi(q, e, now))
    if (kalan === 1) kapatEtki(e, 'son')
  }
  if (kod === 'madenci') faizIsle(q, chat, hedef, now)
  if (kod === 'tapuvirusu') kiraSiniri(q, chat, hedef, now)
  return { id, bitis, kod, fidye }
}

function fidyeHesabi(q, chat, hedef, usd, now) {
  if (!Number.isFinite(usd) || usd <= 0) return 0
  const fiyat = sulyFiyati(usd, alisKuru(q, chat, now))
  const banka = faizIsle(q, chat, hedef, now).hesap.bakiye
  const birim = Math.floor(((banka / fiyat) * BIRIM * siberUrun('kriptofidye').oran) / 100)
  return birim >= SIBER.minFidye * BIRIM ? Math.min(birim, SIBER.maxFidye * BIRIM) : 0
}

export function virusKullan({ chatJid: chat, userJid: user, hedef, kod, usd, now = Date.now(), rnd = randomInt }) {
  return siberIslem(chat, user, now, rnd, (q, k) => {
    const uyeler = siberHedefler(chat)
    if (!uyeler.includes(user) || !uyeler.includes(hedef) || user === hedef || siberUrun(kod)?.tur !== 'virus') return { engel: 'uye' }
    const hazir = saldiriHazirla(q, k, chat, user, hedef, now, true, kod === 'sakavirusu')
    if (hazir.engel) return hazir
    if (!(k.adet.get(chat, user, kod)?.adet > 0)) return { engel: 'yok' }
    const engel = uygunHedef(q, k, chat, user, hedef, kod, now) || engelle(k, chat, hedef, kod, now)
    if (engel) return { engel }
    const fidye = kod === 'kriptofidye' ? fidyeHesabi(q, chat, hedef, usd, now) : 0
    if (kod === 'kriptofidye' && !fidye) return { engel: 'bos' }
    k.azalt.run(chat, user, kod)
    const vpn = saldiriHarca(k, chat, user, hazir)
    if (tuzak(k, chat, hedef, kod, now)) return { tuzak: true }
    if (yansit(k, chat, hedef, now, rnd)) {
      const red = uygunHedef(q, k, chat, hedef, user, kod, now) || engelle(k, chat, user, kod, now)
      const geri = !red && kod === 'kriptofidye' ? fidyeHesabi(q, chat, user, usd, now) : 0
      if (red || (kod === 'kriptofidye' && !geri)) return { ayna: true }
      return { ...bulastir(q, k, { chat, user: hedef, hedef: user, kod, now, vpn: true, fidye: geri }), ayna: true }
    }
    return bulastir(q, k, { chat, user, hedef, kod, now, vpn, fidye })
  })
}

export function siberOdeme({ chatJid: chat, userJid: user, onay = '', now = Date.now() }) {
  return siberIslem(chat, user, now, randomInt, (q, k, db) => {
    const e = etkiler(chat, user, now).find((x) => x.kod === 'kriptofidye')
    if (!e || !q.oku.get(chat, e.saldiran)) return { engel: 'kilit' }
    if (!onay) {
      const token = randomUUID().slice(0, 8)
      db.prepare("INSERT OR REPLACE INTO siber_onay VALUES (?,?,'fidye',?,?)").run(chat, user, e.id + '/' + token, now + SIBER.onay)
      return { token, fidye: e.fidye }
    }
    if (
      !db
        .prepare("SELECT 1 FROM siber_onay WHERE chat_jid=? AND user_jid=? AND kod='fidye' AND veri=? AND bitis>?")
        .get(chat, user, e.id + '/' + onay, now)
    )
      return { engel: 'onay' }
    if ((q.kriptoOku.get(chat, user)?.birim ?? 0) < e.fidye) return { engel: 'suly' }
    if (!Number.isSafeInteger((q.kriptoOku.get(chat, e.saldiran)?.birim ?? 0) + e.fidye)) return { engel: 'limit' }
    sulyDegis(q, chat, user, -e.fidye)
    sulyDegis(q, chat, e.saldiran, e.fidye)
    hareket(e, now, 0, 0, e.fidye)
    kapatEtki(e, 'odendi')
    return { odendi: e.fidye }
  })
}

function tuzak(k, chat, user, kod, now) {
  if (!bankaVirusu(kod) || !sureliAktif(k, chat, user, 'honeypot', now)) return false
  k.sureliSil.run(chat, user, 'honeypot')
  k.sureliYaz.run(chat, user, 'tuzakrapor', now + SIBER.tarama, '')
  return true
}

function yansit(k, chat, user, now, rnd) {
  if (!sureliAktif(k, chat, user, 'ayna', now)) return false
  k.sureliSil.run(chat, user, 'ayna')
  return rnd(100) < siberUrun('ayna').oran
}

export function savunmaKullan({ chatJid: chat, userJid: user, kod, tur, now = Date.now(), rnd = randomInt }) {
  return siberIslem(chat, user, now, rnd, (q, k, db) => {
    const urun = siberUrun(kod)
    if (urun?.tur !== 'savunma' || !(k.adet.get(chat, user, kod)?.adet > 0)) return { engel: 'yok' }
    const etkin = etkiler(chat, user, now)
    const anahtar = kod === 'asi' ? 'asi_' + tur : kod
    if (sureliAktif(k, chat, user, anahtar, now)) return { engel: 'aktif' }
    if (kod === 'asi') {
      if (siberUrun(tur)?.tur !== 'virus') return { engel: 'tur' }
      if (k.sureliKendi.all(chat, user, now).filter((x) => x.kod.startsWith('asi_')).length >= SIBER.asi) return { engel: 'limit' }
    }
    if (kod === 'dedektif') {
      const kayitlar = db
        .prepare(
          `SELECT h.*,e.id etki FROM hack_kayit h LEFT JOIN siber_etki e ON e.kayit=h.id
        WHERE h.chat_jid=? AND h.kurban=? AND h.zaman>? ORDER BY h.zaman DESC`,
        )
        .all(chat, user, now - urun.ms)
      if (!kayitlar.length) return { engel: 'kayit' }
      k.azalt.run(chat, user, kod)
      return {
        rapor: kayitlar.map((r) => ({
          tur: r.tur,
          zaman: r.zaman,
          ad: !r.vpn && rnd(100) < urun.oran ? oyuncuAdi(chat, r.saldiran, now) + ' #' + siberKimlik(chat, r.saldiran) : '',
          ...(r.etki ? siberToplam(r.etki) : { xp: r.para, coin: 0, birim: 0 }),
        })),
      }
    }
    k.azalt.run(chat, user, kod)
    if (kod === 'antivirus' && etkin.length) {
      for (const e of etkin) {
        if (['madenci', 'tapuvirusu'].includes(e.kod)) gelirIsle(q, e, now)
        kapatEtki(e, 'temiz')
      }
      return { temiz: etkin.map((x) => x.kod) }
    }
    k.sureliYaz.run(chat, user, anahtar, now + urun.ms, '')
    return { kod, bitis: now + urun.ms }
  })
}

function solucanAtla(q, k, e, now, rnd) {
  const { chat_jid: chat, saldiran: user, kod, zincir } = e
  const ziyaret = getDb().prepare('SELECT hedef FROM siber_etki WHERE chat_jid=? AND zincir=?').all(chat, zincir)
  const uyeler = siberHedefler(chat)
  if (!uyeler.includes(user) || !uyeler.includes(e.hedef)) return
  const uygun = uyeler.filter((j) => !ziyaret.some((x) => x.hedef === j) && !uygunHedef(q, k, chat, user, j, kod, now))
  if (!uygun.length) return
  const hedef = uygun[rnd(uygun.length)]
  // Yalnızca ilk kullanım yansıtılır, sıçramalar ilk saldırgana dönemez.
  if (engelle(k, chat, hedef, kod, now) || tuzak(k, chat, hedef, kod, now)) return
  bulastir(q, k, { chat, user, hedef, kod, now, zincir, kalan: e.kalan - 1, vpn: e.vpn })
}

function kiraSiniri(q, chat, user, now) {
  for (const r of q.mulkleriOku.all(chat, user)) {
    const m = MULKLER.find((x) => x.kod === r.kod)
    if (m) mulkKaydet(q, chat, user, r.kod, kiraIsle(q, chat, user, r, m, now))
  }
}
function gelirIsle(q, e, an) {
  if (e.kod === 'madenci') faizIsle(q, e.chat_jid, e.hedef, an)
  else kiraSiniri(q, e.chat_jid, e.hedef, an)
}
function gelirAktar(q, chat, user, kod, an, tutar, anahtar, yaz = true) {
  if (tutar <= 0 || user === botJid) return tutar
  const e = etkiler(chat, user, an - 1).find((x) => x.kod === kod && x.bas < an)
  if (!e || !q.oku.get(chat, e.saldiran) || donmaAni(chat) !== null) return tutar
  if (yaz) {
    hareket(e, an, tutar, 0, 0, e.id + '/' + anahtar + '/' + an)
    q.xpAktar.run({ chat, user: e.saldiran, xp: tutar })
    if (kod === 'tapuvirusu') hazinedenOde(q, chat, e.saldiran, tutar, an)
  }
  return 0
}

function oyunIslendi(chat, sonucId, oyuncu = '') {
  return getDb()
    .prepare('SELECT 1 FROM siber_islem WHERE chat_jid=? AND anahtar=?')
    .get(chat, 'oyun/' + sonucId + '/' + oyuncu)
}
function truvaPayi(q, chat, user, net, now, coin = false, sonucId = randomUUID(), oyuncu = user) {
  if (net < 2 || donmaAni(chat) !== null) return 0
  const e = etkiler(chat, user, now).find((x) => x.kod === 'truva')
  if (!e || !q.oku.get(chat, e.saldiran)) return 0
  const pay = Math.floor((net * siberUrun('truva').oran) / 100)
  if (!pay) return 0
  if (coin && !Number.isSafeInteger((q.coinOku.get(chat, e.saldiran)?.bakiye ?? 0) + pay)) return 0
  hareket(e, now, coin ? 0 : pay, coin ? pay : 0, 0, 'oyun/' + sonucId + '/' + oyuncu)
  if (coin) coinFark(q, chat, e.saldiran, pay)
  else q.xpAktar.run({ chat, user: e.saldiran, xp: pay })
  getDb().prepare("UPDATE siber_etki SET kalan=kalan-1,son=CASE WHEN kalan=1 THEN 'hak' ELSE '' END WHERE id=?").run(e.id)
  return pay
}

export function sakaAdi(chat, user, now = Date.now()) {
  return etkiler(chat, user, now).some((e) => e.kod === 'sakavirusu') ? t('🤡 Virüslü', '🤡 Infected') : ''
}
export function oyuncuAdi(chat, user, now = Date.now()) {
  const ad = sakaAdi(chat, user, now) || getDb().prepare('SELECT ad FROM isimler WHERE user_jid=?').get(user)?.ad
  return ad && !/\d{7}/.test(ad.replace(/[^0-9]/g, '')) && !ad.includes('@') ? ad : t('Oyuncu', 'Player')
}

function siberToplam(id) {
  return getDb().prepare('SELECT TOTAL(xp) xp,TOTAL(coin) coin,TOTAL(birim) birim FROM siber_islem WHERE etki=?').get(id)
}

export function siberDurum({ chatJid: chat, userJid: user, tara = false, now = Date.now() }) {
  const db = getDb()
  return db
    .transaction(() => {
      ilerletSiber(chat, now)
      if (tara) db.prepare("UPDATE siber_etki SET tarandi=1 WHERE chat_jid=? AND hedef=? AND son='' AND bitis>?").run(chat, user, now)
      const koruma = kbHazirla()
        .sureliKendi.all(chat, user, now)
        .filter((x) => x.kod.startsWith('asi_') || siberUrun(x.kod) || x.kod === 'tuzakrapor')
      const gelen = etkiler(chat, user, now)
        .filter((x) => x.tarandi || x.kod === 'kriptofidye')
        .map(({ kod, bitis, kalan, fidye }) => ({ kod, bitis, kalan, fidye }))
      const giden = db
        .prepare("SELECT * FROM siber_etki WHERE chat_jid=? AND saldiran=? AND (son='' OR bas>?) ORDER BY bas DESC")
        .all(chat, user, now - SIBER.tarama)
        .map((e) => ({
          kod: e.kod,
          ad: oyuncuAdi(chat, e.hedef, now) + ' #' + siberKimlik(chat, e.hedef),
          bas: e.bas,
          bitis: e.bitis,
          kalan: e.kalan,
          son: e.son,
          ...siberToplam(e.id),
        }))
      const toplam = db
        .prepare(
          `SELECT TOTAL(i.xp) xp,TOTAL(i.coin) coin,TOTAL(i.birim) birim FROM siber_islem i
      JOIN siber_etki e ON i.etki=e.id WHERE e.chat_jid=? AND e.saldiran=?`,
        )
        .get(chat, user)
      return { koruma, gelen, giden, toplam }
    })
    .immediate()
}

// Form bir oyuncu ve gruba bağlıdır. Aynı sayfanın ikinci gönderimi geçersizdir.
export function siberForm(chat, user, now = Date.now()) {
  const token = randomUUID()
  const db = getDb()
  db.transaction(() => {
    db.prepare('DELETE FROM siber_onay WHERE chat_jid=? AND user_jid=? AND bitis<=?').run(chat, user, now)
    db.prepare('INSERT INTO siber_onay VALUES (?,?,?,?,?)').run(chat, user, 'form/' + token, token, now + SIBER.form)
  }).immediate()
  return token
}
export function siberFormIsle(chat, user, token, fn, now = Date.now()) {
  const db = getDb()
  return db
    .transaction(() => {
      if (
        !db
          .prepare('DELETE FROM siber_onay WHERE chat_jid=? AND user_jid=? AND kod=? AND veri=? AND bitis>?')
          .run(chat, user, 'form/' + token, token, now).changes
      )
        return false
      fn()
      return true
    })
    .immediate()
}
