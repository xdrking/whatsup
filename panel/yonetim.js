// Yönetim paneli (Faz 90): `/yonetim` yolları. Giriş bot sahibinin `.yonetim kod` ile verdiği tek kullanımlık
// kodladır, oturum ayrı çerezdedir ve oyuncu ya da eski panel oturumuyla karışmaz. Her işlem rolün izniyle denetlenir
// ve kayıt defterine yazılır. Kural kopyalanmaz: işlemler komutların çağırdığı lib/ fonksiyonlarını çağırır.
import { createReadStream, readFileSync } from 'node:fs'
import path from 'node:path'
import { ASGARI_FAIZ, AZAMI_FAIZ, faizOranCoz, oranYaz } from '../lib/banka.js'
import { AYARLAR, ayarDeger, ayarListesi, ayarYaz, grupAyari } from '../lib/ayarlar.js'
import logger from '../lib/logger.js'
import { kasaBul } from '../lib/sandik.js'
import { binlik, miktarlariCoz, tutarGecerli } from '../lib/sayi.js'
import { uyeler as grupUyeleri } from '../lib/sosyal.js'
import {
  ambargoKaldir, coinAyarla, darbeBitir, ekonomiDurumu, faizDurumu, faizKarari, hapistenCikar, hapistekiler, kayyumAta,
  kayyumKaldir, rebornOnizle, sandikVer, secimDurumu, secimIptal, servetDurumu, tesvikDagit, unvanAyarla, uyeDurumu, xpAyarla,
} from '../lib/stats.js'
import { makamKoduyla } from '../lib/devlet.js'
import { getDb } from '../lib/db.js'
import { HEPSI, KILITLENMEZ, kilitler, kilitYaz } from '../lib/komutKilit.js'
import { panelUyeCikar } from '../lib/panelHesap.js'
import { sahipUyeMi } from '../lib/sahipKoruma.js'
import { sahipKimlikleri, sansAc, sansKapat, sansKisileri } from '../lib/sahipSans.js'
import { acikHikayeler, ENGEL_AZAMI_SAAT, engelKaldir, engelliler, engelYaz, gonderiSil, hikayeKaldir, katla, sonGonderiler, sonYorumlar, yorumSil } from '../lib/sosyal.js'
import { loadCommands } from '../commands/index.js'
import { panelOyunlari } from './oyunSayfalari.js'
import {
  DUYURU_AZAMI, ZAMANLAMA_AZAMI_MS, duyuruBekleme, kayitAra, kayitIslemleri, uyariVar, uyariYaz, uyarilar, yeniUyari,
  yonetimPushAlicilari, yonetimPushKaydet, yonetimPushSil, yonetimPushVar, isEkle, isIptal, isler, izinVar, kayitlar, kayitYaz, kodlaGir, NABIZ_ESIGI_MS, nabizOku,
  oturumYoneticisi, ROLLER, UYARI_TURLERI, yoneticiBul, yoneticiGuncelle, yoneticiListesi,
} from '../lib/yonetim.js'
import { oturumlar } from './guvenlik.js'
import { hazineyiTani } from './kumar.js'
import { elleYedekAl, yedekListesi, yedekYolu } from './yedek.js'
import { endpointGecerli, vapid } from './push.js'
import { betikDili, EN, t, YEREL } from '../lib/dil.js'
import {
  devletSayfasi, duyuruSayfasi, grafikSayfasi, sistemSayfasi, sosyalSayfasi, topluSayfasi, uyarilarSayfasi, ekonomiSayfasi, kurallarSayfasi, gostergeSayfasi, gruplarSayfasi, kasaSayfasi, kayitSayfasi,
  kumarhaneSayfasi, uyelerSayfasi, uyeSayfasi, YONETIM_SAYFALARI, yasakSayfasi, yoneticilerSayfasi, yonetimGiris,
} from './yonetimSayfalari.js'

const CEREZ = '__Host-yonetim'
// Yönetim oturumu kısadır: açık kalan bir tarayıcı ekonomiye günlerce dokunabilmesin.
const OTURUM_MS = 12 * 60 * 60_000
const STIL = readFileSync(new URL('./yonetim.css', import.meta.url))
// Tek betik: uyarı aboneliği (Faz 93). Satır içi betik yine yasaktır.
const BETIK = betikDili(readFileSync(new URL('./yonetim-istemci.js', import.meta.url)))
const tarihYaz = (x) => new Date(x).toLocaleString(YEREL, { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/**
 * Formdaki `datetime-local` değeri İstanbul saatidir (+03:00, Türkiye yaz saati uygulamıyor). Boşsa null (hemen).
 * @returns {number | { hata: string } | null}
 */
function zamanCoz(deger, simdi) {
  const d = String(deger ?? '').trim()
  if (!d) return null
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(d)) return { hata: t('Tarih ve saat anlaşılmadı.', 'The date and time could not be read.') }
  const ms = Date.parse(`${d}:00+03:00`)
  if (!Number.isFinite(ms) || ms <= simdi + 60_000) return { hata: t('Zaman ileri bir an olmalı (en az 1 dakika sonra).', 'The time must be in the future (at least 1 minute ahead).') }
  if (ms > simdi + ZAMANLAMA_AZAMI_MS) return { hata: t('En çok 30 gün sonrasına kurulur.', 'It can be scheduled at most 30 days ahead.') }
  return ms
}

async function elleYedek(ortam, simdi) {
  if (!ortam.db || !ortam.yedekKlasoru) return null
  try {
    return await elleYedekAl(ortam.db, ortam.yedekKlasoru, new Date(simdi))
  } catch (err) {
    logger.error({ err }, t('Elle yedek alınamadı', 'Could not take manual backup'))
    return null
  }
}

// İki işlem arası: form iki kez gönderilmesin.
const ISLEM_ARALIK_MS = 700

const cerez = (deger, saniye) => `${CEREZ}=${deger}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${saniye}`
function cerezOku(req) {
  for (const parca of String(req.headers.cookie ?? '').split(';')) {
    const [ad, deger] = parca.trim().split('=')
    if (ad === CEREZ) return deger
  }
  return ''
}

const SAYFA_CIZIMI = {
  gosterge: gostergeSayfasi, duyuru: duyuruSayfasi, uyarilar: uyarilarSayfasi, grafik: grafikSayfasi, toplu: topluSayfasi, ekonomi: ekonomiSayfasi, kurallar: kurallarSayfasi, kasa: kasaSayfasi, uyeler: uyelerSayfasi,
  uye: uyeSayfasi, devlet: devletSayfasi, sosyal: sosyalSayfasi, sistem: sistemSayfasi, kumarhane: kumarhaneSayfasi, gruplar: gruplarSayfasi,
  yoneticiler: yoneticilerSayfasi, kayit: kayitSayfasi,
}

/** Formdaki tutar: "50 milyon", "-5m", "1.000.000". */
function tutarCoz(metin) {
  const ham = String(metin ?? '').trim()
  const eksi = ham.startsWith('-')
  const [n] = miktarlariCoz(ham.replace(/^[-+]\s*/, '').split(/\s+/).filter(Boolean))
  const sayi = /^\d+$/.test(n ?? '') ? Number(n) : NaN
  return tutarGecerli(sayi) && sayi > 0 ? (eksi ? -sayi : sayi) : null
}

/**
 * İşlemler: `izin` rolün yapabileceğidir, `yap` sonucu `{ tamam }` ya da `{ hata }` döner ve kayıt defterine
 * yazılacak `kayit` metnini taşır. Gruplu işlemler yalnızca panelin bildiği gruplara yapılır (`grupVar`).
 */
const SAHIP_KORUMALI = t('Bu kişi bot sahibi: ona yalnızca XP, coin ya da kasa verebilirsin, geri alamazsın.', 'This is the bot owner: you can only give them XP, coins or cases, never take any away.')
const sahipYazdi = (sorgu) => ({ f, chat }) => {
  const satir = getDb()?.prepare(sorgu).get(Number(f.get('id')), chat)
  return Boolean(satir?.user_jid && sahipUyeMi(chat, satir.user_jid))
}

const ISLEMLER = {
  duyuru: {
    izin: 'duyuru', grup: true,
    yap({ y, f, chat, simdi }) {
      const metin = String(f.get('metin') ?? '').replace(/\r\n/g, '\n').trim()
      if (!metin) return { hata: t('Metin boş.', 'The text is empty.') }
      if (metin.length > DUYURU_AZAMI) return { hata: t(`Metin en çok ${DUYURU_AZAMI} karakter.`, `The text can be at most ${DUYURU_AZAMI} characters.`) }
      const etiket = f.get('etiket') === '1'
      const zamanlama = zamanCoz(f.get('zaman'), simdi)
      if (zamanlama?.hata) return zamanlama
      const s = isEkle({ chatJid: chat, tur: 'duyuru', veri: { metin, etiket }, yoneticiId: y.id, now: simdi, calisma: zamanlama ?? simdi })
      if (!s) return { hata: t('Sıraya konamadı.', 'Could not be queued.') }
      if (s.bekle) return { hata: t(`Bu gruba 10 dakika içinde başka duyuru var. ${tarihYaz(s.bekle)} sonrası tekrar dene.`, `This group has another announcement within 10 minutes. Try again after ${tarihYaz(s.bekle)}.`) }
      if (s.cakisma) return { hata: t(`O saate 10 dakikadan yakın başka bir duyuru kurulu (${tarihYaz(s.cakisma)}). Başka saat seç.`, `Another announcement is scheduled within 10 minutes of that time (${tarihYaz(s.cakisma)}). Pick another time.`) }
      const ne = zamanlama ? t(`${tarihYaz(zamanlama)} için zamanlandı`, `scheduled for ${tarihYaz(zamanlama)}`) : t('sıraya kondu, bot birkaç saniyede gönderir', 'queued, the bot sends it within seconds')
      return { tamam: t(`Duyuru ${ne}.`, `Announcement ${ne}.`), kayit: `${zamanlama ? `${tarihYaz(zamanlama)} · ` : ''}${etiket ? t('etiketli', 'tagged') : t('etiketsiz', 'untagged')} · ${metin.slice(0, 120)}` }
    },
  },
  'is-iptal': {
    izin: 'duyuru',
    yap({ f }) {
      const id = Number(f.get('id'))
      return isIptal(id) ? { tamam: t('İş iptal edildi.', 'Job cancelled.'), kayit: `#${id}` } : { hata: t('İş çoktan işlendi ya da yok.', 'The job was already processed or does not exist.') }
    },
  },
  faiz: {
    izin: 'ekonomi', grup: true,
    yap({ f, chat }) {
      const oran = faizOranCoz(f.get('oran'))
      if (oran === null) return { hata: t(`Oran ${ASGARI_FAIZ} ile ${AZAMI_FAIZ} arasında, en çok 2 ondalık olmalı.`, `The rate must be between ${ASGARI_FAIZ} and ${AZAMI_FAIZ}, with at most 2 decimals.`) }
      const s = faizKarari({ chatJid: chat, oran })
      if (!s) return { hata: t('Faiz kararı yazılamadı.', 'The rate decision could not be saved.') }
      return { tamam: t(`Banka faizi %${oranYaz(s.once)} → %${oranYaz(s.banka)}, kredi %${oranYaz(s.kredi)}.`, `Bank interest ${oranYaz(s.once)}% → ${oranYaz(s.banka)}%, loans ${oranYaz(s.kredi)}%.`), kayit: `%${oranYaz(s.once)} → %${oranYaz(s.banka)}` }
    },
  },
  tesvik: {
    izin: 'ekonomi', grup: true, onay: true,
    yap({ f, chat }) {
      const miktar = tutarCoz(f.get('miktar'))
      if (!miktar || miktar < 0) return { hata: t('Geçerli bir XP tutarı yaz.', 'Enter a valid XP amount.') }
      const s = tesvikDagit({ chatJid: chat, uyeler: grupUyeleri(chat).map((u) => u.jid), miktar })
      if (!s || s.kapali) return { hata: t('Hazine kapalı: bot henüz tanınmadı.', 'The treasury is closed: the bot has not been identified yet.') }
      if (s.yetersiz) return { hata: t(`Hazinede ${binlik(s.kasa)} XP var.`, `The treasury has ${binlik(s.kasa)} XP.`) }
      if (s.kimseYok) return { hata: t('Son 7 günde yazan üye yok ya da pay 1 XP\'yi bulmuyor.', 'No member wrote in the last 7 days, or the share is below 1 XP.') }
      return { tamam: t(`${s.kisi} kişiye ${binlik(s.pay)} XP verildi. Hazinede ${binlik(s.kasa)} XP kaldı.`, `${binlik(s.pay)} XP given to ${s.kisi} people. ${binlik(s.kasa)} XP left in the treasury.`), kayit: t(`${binlik(s.toplam)} XP, ${s.kisi} kişi`, `${binlik(s.toplam)} XP, ${s.kisi} people`) }
    },
  },
  xp: {
    izin: 'ekonomi', grup: true, onay: true, kisi: true,
    sahibeVerilir: (f) => tutarCoz(f.get('miktar')) > 0,
    yap({ f, chat, kisi }) {
      const miktar = tutarCoz(f.get('miktar'))
      if (!miktar) return { hata: t('Geçerli bir tutar yaz (eksi alır).', 'Enter a valid amount (negative takes away).') }
      const s = xpAyarla({ chatJid: chat, userJid: kisi.jid, miktar })
      if (!s) return { hata: t('XP yazılamadı.', 'XP could not be saved.') }
      return { tamam: `${kisi.ad}: ${binlik(s.once)} → ${binlik(s.xp)} XP.`, kayit: `${kisi.ad} · ${miktar > 0 ? '+' : ''}${binlik(miktar)} XP (${binlik(s.once)} → ${binlik(s.xp)})` }
    },
  },
  coin: {
    izin: 'ekonomi', grup: true, onay: true, kisi: true,
    sahibeVerilir: (f) => /^\+?\d{1,9}$/.test(String(f.get('miktar') ?? '').trim()) && Number(f.get('miktar')) > 0,
    yap({ f, chat, kisi }) {
      const adet = /^[+-]?\d{1,9}$/.test(String(f.get('miktar') ?? '').trim()) ? Number(f.get('miktar')) : 0
      if (!adet) return { hata: t('Geçerli bir coin adedi yaz (eksi alır).', 'Enter a valid number of coins (negative takes away).') }
      const s = coinAyarla({ chatJid: chat, userJid: kisi.jid, adet })
      if (!s) return { hata: t('Coin yazılamadı.', 'Coins could not be saved.') }
      return { tamam: `${kisi.ad}: ${binlik(s.once)} → ${binlik(s.bakiye)} coin.`, kayit: `${kisi.ad} · ${adet > 0 ? '+' : ''}${adet} coin (${s.once} → ${s.bakiye})` }
    },
  },
  ayar: {
    izin: 'ekonomi',
    yap({ f }) {
      const anahtar = String(f.get('anahtar') ?? '')
      const tanim = Object.hasOwn(AYARLAR, anahtar) ? AYARLAR[anahtar] : null
      // Kasa ayarları kasa iznine, öbürleri ekonomi iznine bağlıdır; ikisi de şimdilik aynı rollerde.
      // `kapsam` doluysa yalnızca o grubun değeri yazılır (Faz 115), boş değer o grubu genel değere döndürür.
      const kapsam = String(f.get('kapsam') ?? '')
      if (kapsam && !gruplar().some((g) => g.chat_jid === kapsam)) return { hata: t('Grup bulunamadı.', 'Group not found.') }
      const s = ayarYaz(anahtar, f.get('deger'), kapsam)
      if (s.hata) return s
      const yeni = s.deger ?? t(`genel (${ayarDeger(anahtar, undefined, '')})`, `global (${ayarDeger(anahtar, undefined, '')})`)
      return { tamam: `${tanim.ad}: ${s.once} → ${yeni}`, kayit: `${tanim.ad}: ${s.once} → ${yeni}` }
    },
  },
  'kasa-ver': {
    izin: 'kasa', grup: true, kisi: true,
    sahibeVerilir: (f) => /^\d{1,3}$/.test(String(f.get('miktar') ?? '').trim()) && Number(f.get('miktar')) > 0,
    yap({ f, chat, kisi }) {
      const tur = f.get('tur') === 'anahtar' ? 'anahtar' : 'kasa'
      const kasa = kasaBul(f.get('tier'))
      const adet = /^-?\d{1,3}$/.test(String(f.get('miktar') ?? '').trim()) ? Number(f.get('miktar')) : 0
      if (!kasa || !adet) return { hata: t('Tier ve adet geçerli olmalı.', 'Tier and quantity must be valid.') }
      const s = sandikVer({ chatJid: chat, userJid: kisi.jid, tur, tier: kasa.tier, adet })
      if (!s || s.yok) return { hata: t('Yazılamadı.', 'Could not be saved.') }
      const ad = `T${kasa.tier} ${tur === 'kasa' ? t('kasa', 'case') : t('anahtar', 'key')}`
      return { tamam: `${kisi.ad}: ${ad} ${s.once} → ${s.adet}.`, kayit: `${kisi.ad} · ${adet > 0 ? '+' : ''}${adet} ${ad}` }
    },
  },
  'kasa-dagit': {
    izin: 'kasa', grup: true, onay: true,
    yap({ y, chat }) {
      const s = isEkle({ chatJid: chat, tur: 'kasa_dagit', veri: {}, yoneticiId: y.id })
      return s ? { tamam: t('Kasa yağmuru sıraya kondu, bot birkaç saniyede dağıtır.', 'Case rain queued, the bot hands them out within seconds.'), kayit: t('herkese 1 kasa', '1 case for everyone') } : { hata: t('Sıraya konamadı.', 'Could not be queued.') }
    },
  },
  // Faz 91: üyeler. Susturma bot belleğinde de durduğu için iş kuyruğundan gider (lib/yonetimIs.js).
  sustur: {
    izin: 'moderasyon', grup: true, kisi: true,
    yap({ y, f, chat, kisi }) {
      const dakika = String(f.get('dakika') ?? '').trim()
      const dk = dakika ? Number(dakika) : 0
      if (!Number.isInteger(dk) || dk < 0 || dk > 7 * 24 * 60) return { hata: t('Süre 0 ile 10080 dakika arasında olmalı (0 = kaldırılana kadar).', 'Duration must be between 0 and 10080 minutes (0 = until lifted).') }
      const s = isEkle({ chatJid: chat, tur: 'sustur', veri: { kisi: kisi.jid, dakika: dk }, yoneticiId: y.id })
      return s ? { tamam: t(`${kisi.ad} susturuluyor, bot birkaç saniyede işler.`, `${kisi.ad} is being silenced, the bot applies it within seconds.`), kayit: `${kisi.ad} · ${dk ? `${dk} ${t('dk', 'min')}` : t('süresiz', 'indefinite')}` } : { hata: t('Sıraya konamadı.', 'Could not be queued.') }
    },
  },
  'sustur-kaldir': {
    izin: 'moderasyon', grup: true, kisi: true,
    yap({ y, chat, kisi }) {
      const s = isEkle({ chatJid: chat, tur: 'sustur_kaldir', veri: { kisi: kisi.jid }, yoneticiId: y.id })
      return s ? { tamam: t(`${kisi.ad}'nin susturması kalkıyor.`, `${kisi.ad} is being unsilenced.`), kayit: kisi.ad } : { hata: t('Sıraya konamadı.', 'Could not be queued.') }
    },
  },
  'hapis-cikar': {
    izin: 'uyeDuzelt', grup: true, kisi: true,
    yap({ chat, kisi }) {
      const s = hapistenCikar({ chatJid: chat, userJid: kisi.jid })
      return s ? { tamam: t(`${kisi.ad} hapisten çıktı.`, `${kisi.ad} was released from jail.`), kayit: kisi.ad } : { hata: s === false ? t('Hapiste değil.', 'Not in jail.') : t('Yazılamadı.', 'Could not be saved.') }
    },
  },
  'ambargo-kaldir': {
    izin: 'uyeDuzelt', grup: true, kisi: true,
    yap({ chat, kisi }) {
      const s = ambargoKaldir({ chatJid: chat, userJid: kisi.jid })
      return s ? { tamam: t(`${kisi.ad}'nin ambargosu kalktı.`, `${kisi.ad}'s embargo was lifted.`), kayit: kisi.ad } : { hata: s === false ? t('Ambargosu yok.', 'No embargo.') : t('Yazılamadı.', 'Could not be saved.') }
    },
  },
  unvan: {
    izin: 'uyeDuzelt', grup: true, kisi: true,
    yap({ f, chat, kisi }) {
      const unvan = String(f.get('unvan') ?? '').trim().slice(0, 40)
      const s = unvanAyarla({ chatJid: chat, userJid: kisi.jid, unvan })
      if (!s) return { hata: t('Yazılamadı.', 'Could not be saved.') }
      return { tamam: unvan ? t(`${kisi.ad} artık "${unvan}".`, `${kisi.ad} is now "${unvan}".`) : t(`${kisi.ad}'nin unvanı kaldırıldı.`, `${kisi.ad}'s title was removed.`), kayit: `${kisi.ad}: ${s.once ?? '—'} → ${unvan || '—'}` }
    },
  },
  'panel-kapat': {
    izin: 'uyeDuzelt', grup: true, kisi: true,
    yap({ chat, kisi }) {
      panelUyeCikar(chat, [kisi.jid])
      return { tamam: t(`${kisi.ad}'nin bu gruptaki panel hesabı kapandı. Yeniden açmak için bota .panel kayıt yazar.`, `${kisi.ad}'s panel account in this group was closed. To reopen it they message the bot .panel register.`), kayit: kisi.ad }
    },
  },
  // Devlet.
  kayyum: {
    izin: 'devlet', grup: true, kisi: true,
    yap({ f, chat, kisi }) {
      const makam = makamKoduyla(f.get('makam'))
      if (!makam?.yetki) return { hata: t('Bakanlık seç; başkanlığa kayyum atanmaz.', 'Pick a ministry; no trustee can be appointed to the presidency.') }
      const s = kayyumAta({ chatJid: chat, makam: makam.kod, hedef: kisi.jid })
      if (!s || s.degil) return { hata: t('Atanamadı.', 'Could not be appointed.') }
      if (s.zaten) return { hata: 'Zaten kayyum.' }
      return { tamam: t(`${makam.ad}: ${kisi.ad} kayyum olarak atandı${s.iptal ? ', açık seçim iptal edildi' : ''}.`, `${makam.ad}: ${kisi.ad} appointed as trustee${s.iptal ? ', the open election was cancelled' : ''}.`), kayit: `${makam.ad} → ${kisi.ad}` }
    },
  },
  'kayyum-kaldir': {
    izin: 'devlet', grup: true,
    yap({ f, chat }) {
      const makam = makamKoduyla(f.get('makam'))
      const s = makam && kayyumKaldir({ chatJid: chat, makam: makam.kod })
      if (!s || s.kayyumYok) return { hata: t('Bu makamda kayyum yok.', 'There is no trustee in this office.') }
      return { tamam: t(`${makam.ad}: kayyum kalktı, seçim açıldı.`, `${makam.ad}: trustee removed, elections open.`), kayit: makam.ad }
    },
  },
  'secim-iptal': {
    izin: 'devlet', grup: true,
    yap({ f, chat }) {
      const makam = makamKoduyla(f.get('makam'))
      const s = makam && secimIptal({ chatJid: chat, makam: makam.kod })
      if (!s) return { hata: t('Bu makamda açık seçim yok.', 'There is no open election for this office.') }
      return { tamam: t(`${makam.ad} seçimi iptal edildi, ücretler yandı.`, `${makam.ad} election cancelled, fees were lost.`), kayit: makam.ad }
    },
  },
  'darbe-bitir': {
    izin: 'darbe', grup: true,
    yap({ chat }) {
      const s = darbeBitir({ chatJid: chat })
      return s ? { tamam: t('Darbe bitti, bütün seçimler yeniden açıldı.', 'The coup is over, all elections reopened.'), kayit: '' } : { hata: s === false ? t('Bu grupta darbe yok.', 'There is no coup in this group.') : t('Yazılamadı.', 'Could not be saved.') }
    },
  },
  darbe: {
    izin: 'darbe', grup: true,
    yap({ y, f, chat }) {
      if (String(f.get('onay') ?? '').trim().toLocaleUpperCase('tr') !== t('ONAYLIYORUM', 'CONFIRM')) return { hata: t('Onay için ONAYLIYORUM yaz.', 'Type CONFIRM to confirm.') }
      const s = isEkle({ chatJid: chat, tur: 'darbe', veri: {}, yoneticiId: y.id })
      return s ? { tamam: t('Darbe sıraya kondu, bot birkaç saniyede başlatır.', 'Coup queued, the bot starts it within seconds.'), kayit: '' } : { hata: t('Sıraya konamadı.', 'Could not be queued.') }
    },
  },
  // Gruplar ve kumarhane.
  sus: {
    izin: 'gruplar', grup: true,
    yap({ y, chat }) {
      return isEkle({ chatJid: chat, tur: 'sus', veri: {}, yoneticiId: y.id }) ? { tamam: t('Susturma sıraya kondu, bot birkaç saniyede susar.', 'Silence queued, the bot goes quiet within seconds.'), kayit: '' } : { hata: t('Sıraya konamadı.', 'Could not be queued.') }
    },
  },
  konus: {
    izin: 'gruplar', grup: true,
    yap({ y, chat }) {
      return isEkle({ chatJid: chat, tur: 'konus', veri: {}, yoneticiId: y.id }) ? { tamam: t('Sıraya kondu, bot birkaç saniyede yeniden konuşur.', 'Queued, the bot talks again within seconds.'), kayit: '' } : { hata: t('Sıraya konamadı.', 'Could not be queued.') }
    },
  },
  kilit: {
    // Bütün grupların kilidi kumarhane iznindedir, tek grubunki gruplar izninde; ikisi de şimdilik aynı rollerde.
    izin: 'gruplar',
    yap({ f, gruplarVar }) {
      const kapsam = String(f.get('kapsam') ?? '')
      if (kapsam !== HEPSI && !gruplarVar(kapsam)) return { hata: t('Grup bulunamadı.', 'Group not found.') }
      const komut = String(f.get('komut') ?? '').trim().replace(/^\./, '')
      if (!/^(panel:)?[\p{L}\d]{1,30}$/u.test(komut) || KILITLENMEZ.has(komut)) return { hata: 'Bu komut kilitlenemez.' }
      const kapali = f.get('durum') === 'kapat'
      if (!kilitYaz(kapsam, komut, kapali)) return { hata: kapali ? t('Zaten bakımdaydı.', 'It was already under maintenance.') : t('Zaten açıktı.', 'It was already open.') }
      const ad = komut.startsWith('panel:') ? `panel ${komut.slice(6)}` : `.${komut}`
      return { tamam: t(`${ad} ${kapali ? 'bakıma alındı' : 'açıldı'}${kapsam === HEPSI ? ' (bütün gruplar)' : ''}. Bota en geç 10 sn'de geçer.`, `${ad} ${kapali ? 'put under maintenance' : 'reopened'}${kapsam === HEPSI ? ' (all groups)' : ''}. The bot picks it up within 10 s.`), kayit: `${ad} ${kapali ? t('kapalı', 'off') : t('açık', 'on')} · ${kapsam === HEPSI ? t('hepsi', 'all') : kapsam}` }
    },
  },
  sans: {
    izin: 'sans',
    yap({ f }) {
      if (f.get('durum') === 'ac') {
        if (!sahipKimlikleri().length) return { hata: "${t('.env\'de OWNER_NUMBER ya da OWNER_LID yok, şans kime açılacağını bilmiyor.', 'There is no OWNER_NUMBER or OWNER_LID in .env, so luck does not know whom to turn on for.')}" }
        const { kapatilan } = sansAc([])
        return { tamam: t(`Şansın açık${kapatilan.length ? `, ${kapatilan.length} kişinin şansı kapatıldı` : ''}.`, `Your luck is on${kapatilan.length ? `, luck turned off for ${kapatilan.length} people` : ''}.`), kayit: t('açık', 'on') }
      }
      sansKapat()
      return { tamam: t('Şansın kapalı, normal oynuyorsun.', 'Your luck is off, you play normally.'), kayit: t('kapalı', 'off') }
    },
  },
  // Faz 93: toplu işlem. Alıcılar: herkes, son 7 günde yazanlar ya da seçilenler (bot hiçbirinde yok).
  toplu: {
    izin: 'ekonomi', grup: true, onay: true,
    yap({ y, f, chat, simdi }) {
      const tur = String(f.get('tur') ?? '')
      if (!['xp', 'coin', 'kasa', 'anahtar'].includes(tur)) return { hata: t('Tür seç.', 'Pick a type.') }
      const hedef = String(f.get('hedef') ?? '')
      const ham = String(f.get('miktar') ?? '').trim()
      const miktar = tur === 'xp' ? tutarCoz(ham) : /^[+-]?\d{1,9}$/.test(ham) ? Number(ham) : 0
      // Yönetici ve moderatör sahibe yalnızca verebilir (Faz 118): eksi toplu işlem sahibi atlar.
      const tumu = grupUyeleri(chat).filter((u) => y.rol === 'sahip' || miktar > 0 || !sahipUyeMi(chat, u.jid))
      const secilen = new Set(f.getAll('kisiler'))
      const alicilar = hedef === 'hepsi' ? tumu
        : hedef === 'aktif' ? tumu.filter((u) => u.last_seen >= simdi - 7 * 86_400_000)
          : tumu.filter((u) => secilen.has(u.jid))
      if (!alicilar.length) return { hata: t('Alıcı yok.', 'No recipients.') }
      if (!miktar) return { hata: t('Geçerli bir miktar yaz (eksi alır).', 'Enter a valid amount (negative takes away).') }
      const kasa = tur === 'kasa' || tur === 'anahtar' ? kasaBul(f.get('tier')) : null
      if ((tur === 'kasa' || tur === 'anahtar') && (!kasa || Math.abs(miktar) > 999)) return { hata: t('Tier seç, adet en çok 999.', 'Pick a tier, at most 999.') }
      let olan = 0
      for (const u of alicilar) {
        // last_seen değişmesin: toplu XP herkesi "son 7 günde yazan" gösterirdi.
        const s = tur === 'xp' ? xpAyarla({ chatJid: chat, userJid: u.jid, miktar, at: u.last_seen })
          : tur === 'coin' ? coinAyarla({ chatJid: chat, userJid: u.jid, adet: miktar })
            : sandikVer({ chatJid: chat, userJid: u.jid, tur, tier: kasa.tier, adet: miktar })
        if (s && !s.yok) olan += 1
      }
      const ne = tur === 'xp' ? `${binlik(miktar)} XP` : tur === 'coin' ? `${miktar} coin` : `${miktar} × T${kasa.tier} ${tur}`
      return { tamam: t(`${olan} kişiye ${ne} uygulandı.`, `${ne} applied to ${olan} people.`), kayit: t(`${ne} · ${olan} kişi (${hedef === 'hepsi' ? 'herkes' : hedef === 'aktif' ? 'son 7 gün' : 'seçilenler'})`, `${ne} · ${olan} people (${hedef === 'hepsi' ? 'everyone' : hedef === 'aktif' ? 'last 7 days' : 'selected'})`) }
    },
  },
  // Faz 92: sosyal moderasyon.
  'gonderi-sil': {
    izin: 'moderasyon', grup: true,
    sahibinIcerigi: sahipYazdi('SELECT user_jid FROM sosyal_gonderi WHERE id = ? AND chat_jid = ?'),
    yap({ f, chat }) {
      const id = Number(f.get('id'))
      return gonderiSil(chat, '', id, { zorla: true }) ? { tamam: t('Gönderi silindi.', 'Post deleted.'), kayit: `#${id}` } : { hata: t('Gönderi bulunamadı.', 'Post not found.') }
    },
  },
  'yorum-sil': {
    izin: 'moderasyon', grup: true,
    sahibinIcerigi: sahipYazdi('SELECT y.user_jid FROM sosyal_yorum y JOIN sosyal_gonderi g ON g.id = y.gonderi_id WHERE y.id = ? AND g.chat_jid = ?'),
    yap({ f, chat }) {
      const id = Number(f.get('id'))
      return yorumSil(chat, '', id, { zorla: true }) ? { tamam: t('Yorum silindi.', 'Comment deleted.'), kayit: `#${id}` } : { hata: t('Yorum bulunamadı.', 'Comment not found.') }
    },
  },
  'hikaye-sil': {
    izin: 'moderasyon', grup: true,
    sahibinIcerigi: sahipYazdi('SELECT user_jid FROM sosyal_hikaye WHERE id = ? AND chat_jid = ?'),
    yap({ f, chat }) {
      const id = Number(f.get('id'))
      return hikayeKaldir(chat, id) ? { tamam: t('Hikâye silindi.', 'Story deleted.'), kayit: `#${id}` } : { hata: t('Hikâye bulunamadı.', 'Story not found.') }
    },
  },
  engel: {
    izin: 'moderasyon', grup: true, kisi: true,
    yap({ f, chat, kisi, simdi }) {
      const saat = Number(f.get('saat'))
      if (!Number.isInteger(saat) || saat < 1 || saat > ENGEL_AZAMI_SAAT) return { hata: t(`Süre 1 ile ${ENGEL_AZAMI_SAAT} saat arasında olmalı.`, `Duration must be between 1 and ${ENGEL_AZAMI_SAAT} hours.`) }
      const bitis = engelYaz(chat, kisi.jid, saat, simdi)
      return { tamam: t(`${kisi.ad} ${tarihYaz(bitis)} tarihine kadar sosyal bölümde yazamaz.`, `${kisi.ad} cannot post in the social section until ${tarihYaz(bitis)}.`), kayit: t(`${kisi.ad} · ${saat} saat`, `${kisi.ad} · ${saat} hours`) }
    },
  },
  'engel-kaldir': {
    izin: 'moderasyon', grup: true, kisi: true,
    yap({ chat, kisi }) {
      return engelKaldir(chat, kisi.jid) ? { tamam: t(`${kisi.ad}'nin engeli kalktı.`, `${kisi.ad}'s block was lifted.`), kayit: kisi.ad } : { hata: t('Engeli yok.', 'Not blocked.') }
    },
  },
  // Sistem: yalnızca sahip.
  'yedek-al': {
    izin: 'sistem',
    async yap({ ortam, simdi }) {
      const ad = await elleYedek(ortam, simdi)
      return ad ? { tamam: t(`Yedek alındı: ${ad}`, `Backup taken: ${ad}`), kayit: ad } : { hata: t('Yedek alınamadı.', 'The backup failed.') }
    },
  },
  reborn: {
    izin: 'sistem', grup: true,
    yap({ y, f, chat }) {
      if (String(f.get('onay') ?? '').trim().toLocaleUpperCase('tr') !== t('ONAYLIYORUM', 'CONFIRM')) return { hata: t('Onay için ONAYLIYORUM yaz.', 'Type CONFIRM to confirm.') }
      return isEkle({ chatJid: chat, tur: 'reborn', veri: {}, yoneticiId: y.id }) ? { tamam: t('Reborn oylaması sıraya kondu, bot birkaç saniyede başlatır.', 'Reborn vote queued, the bot starts it within seconds.'), kayit: '' } : { hata: t('Sıraya konamadı.', 'Could not be queued.') }
    },
  },
  'reborn-iptal': {
    izin: 'sistem', grup: true,
    yap({ y, chat }) {
      return isEkle({ chatJid: chat, tur: 'reborn_iptal', veri: {}, yoneticiId: y.id }) ? { tamam: t('Oylamanın iptali sıraya kondu.', 'Vote cancellation queued.'), kayit: '' } : { hata: t('Sıraya konamadı.', 'Could not be queued.') }
    },
  },
  'yonetici-rol': {
    izin: 'yoneticiler',
    yap({ f }) {
      const hedef = yoneticiBul(Number(f.get('id')))
      const rol = f.get('rol')
      if (!hedef || hedef.rol === 'sahip' || !['yonetici', 'moderator'].includes(rol)) return { hata: t('Bu kişinin rolü değiştirilemez.', "This person's role cannot be changed.") }
      if (hedef.rol === rol) return { hata: 'Rol zaten bu.' }
      yoneticiGuncelle({ id: hedef.id, rol })
      return { tamam: t(`${hedef.ad} artık ${ROLLER[rol].ad}. Oturumu düştü, yeniden girmesi için yeni kod ver.`, `${hedef.ad} is now ${ROLLER[rol].ad}. Their session ended, give them a new code to log in again.`), kayit: `${hedef.ad}: ${ROLLER[hedef.rol].ad} → ${ROLLER[rol].ad}` }
    },
  },
  'yonetici-kapat': {
    izin: 'yoneticiler',
    yap({ f }) {
      const hedef = yoneticiBul(Number(f.get('id')))
      if (!hedef || hedef.rol === 'sahip') return { hata: t('Sahibin erişimi kapatılamaz.', "The owner's access cannot be closed.") }
      yoneticiGuncelle({ id: hedef.id, aktif: false })
      return { tamam: t(`${hedef.ad}'nin erişimi kapandı.`, `${hedef.ad}'s access was closed.`), kayit: hedef.ad }
    },
  },
}

// Bot susturmayı belleğinde de tuttuğu için panel kendi önbelleğine değil, doğrudan tabloya bakar.
const tum = (sql, ...p) => {
  try {
    return getDb()?.prepare(sql).all(...p) ?? []
  } catch (err) {
    logger.error({ err }, t('Yönetim sorgusu başarısız', 'Admin query failed'))
    return []
  }
}
const susturulanlar = (chat) => tum('SELECT user_jid, bitis FROM susturulan_uye WHERE chat_jid = ? AND (bitis = 0 OR bitis > ?)', chat, Date.now())
const suskunGruplar = () => new Set(tum('SELECT chat_jid FROM muted_chats').map((r) => r.chat_jid))
const envanter = (chat, jid) => tum('SELECT tur, tier, adet FROM sandik WHERE chat_jid = ? AND user_jid = ? AND adet > 0 ORDER BY tur, tier', chat, jid)

// Komut listesi bir kez yüklenir: panel `commands/` klasörünü botla aynı yoldan tarar, yalnızca ad ve kategori kullanır.
let komutlarSozu = null
const KATEGORI_EN = { medya: 'media', eğlence: 'fun', grup: 'group', istatistik: 'stats', araç: 'tools', oyun: 'games', kumar: 'gambling', ekonomi: 'economy', toplum: 'society' }

function komutListesi() {
  komutlarSozu ??= loadCommands().then((m) => [...new Set(m.values())]
    .filter((k) => !k.hidden && !KILITLENMEZ.has(k.name))
    // Ad kilit anahtarıdır (Türkçe kalır), ekranda İngilizce kurulumda komutun İngilizce adı yazar.
    .map((k) => ({ ad: k.name, yazi: EN && k.en ? k.en : k.name, kategori: k.category, kategoriAdi: t(k.category, KATEGORI_EN[k.category]), aciklama: k.description }))
    .sort((a, b) => a.ad.localeCompare(b.ad, 'tr')))
  return komutlarSozu
}

export function yonetimMotoru({ depo = null, saat = Date.now, veri, yedekKlasoru = '', push = null } = {}) {
  const ortam = { db: veri?.db, yedekKlasoru }
  const oturum = oturumlar({ depo, sure: OTURUM_MS, saat })
  const bildirimler = new Map()
  const sonIslem = new Map()

  const gruplar = () => veri.gruplar()
  const nabiz = () => {
    const son = nabizOku()
    return { son, cevrimici: Boolean(son) && saat() - son < NABIZ_ESIGI_MS }
  }

  // Uyarılar (Faz 93). Panel dakikada bir bakar; bot kendisi koptuğunda uyaramaz, bu yüzden denetim paneldedir.
  // Botun önceki durumu bellektedir: panel açılırken bot zaten kapalıysa bir kez uyarılır.
  let botAcikti = null
  const sonGosterilen = new Map()
  function uyar(tur, chatJid, metin) {
    uyariYaz({ tur, chatJid, metin, now: saat() })
    logger.warn({ tur, chatJid }, t(`Yönetim uyarısı: ${metin}`, `Admin alert: ${metin}`))
    if (push?.cihaza) for (const endpoint of yonetimPushAlicilari()) push.cihaza(endpoint)
  }
  function uyariTuru() {
    const simdi = saat()
    const n = nabiz()
    if (ayarDeger('uyariBot', simdi) && n.son) {
      if (botAcikti !== false && !n.cevrimici && !uyariVar('bot', '', n.son)) uyar('bot', '', t(`Bot bağlantısı koptu (son nabız ${tarihYaz(n.son)}).`, `The bot lost its connection (last heartbeat ${tarihYaz(n.son)}).`))
      if (botAcikti === false && n.cevrimici) uyar('bot', '', t('Bot yeniden bağlandı.', 'The bot reconnected.'))
    }
    botAcikti = n.cevrimici
    const esik = ayarDeger('uyariEnflasyon', simdi)
    const gunBasi = Date.parse(`${new Date(simdi + 3 * 3_600_000).toISOString().slice(0, 10)}T00:00:00+03:00`)
    for (const g of esik ? gruplar() : []) {
      const e = ekonomiDurumu({ chatJid: g.chat_jid, now: simdi })
      const artis = e?.gunKur ? Math.round(((e.kur - e.gunKur) / e.gunKur) * 100) : 0
      if (artis >= esik && !uyariVar('enflasyon', g.chat_jid, gunBasi)) {
        uyar('enflasyon', g.chat_jid, t(`${g.ad || 'Grup'}: coin kuru bugün %${artis} arttı (${tarihYaz(simdi)}).`, `${g.ad || 'Group'}: the coin rate rose ${artis}% today (${tarihYaz(simdi)}).`))
      }
    }
    if (n.cevrimici) {
      const takilan = isler({ adet: 50 }).filter((i) => i.durum === 'bekliyor' && i.calisma < simdi - 5 * 60_000)
      if (takilan.length && !uyariVar('is', '', simdi - 60 * 60_000)) uyar('is', '', t(`${takilan.length} yönetim işi 5 dakikadır bekliyor.`, `${takilan.length} admin jobs have been waiting for 5 minutes.`))
    }
  }

  /** Servis işçisinin push özeti: bu yöneticinin görmediği son uyarı; yoksa null. */
  function pushOzeti(y) {
    const u = yeniUyari(sonGosterilen.get(y.id) ?? 0)
    if (!u || u.zaman < saat() - 30 * 60_000) return null
    sonGosterilen.set(y.id, u.id)
    return { baslik: t(`${UYARI_TURLERI[u.tur]?.emoji ?? '⚠️'} Yönetim uyarısı`, `${UYARI_TURLERI[u.tur]?.emoji ?? '⚠️'} Admin alert`), metin: u.metin, adres: '/yonetim/uyarilar', etiket: `yonetim-${u.tur}` }
  }

  function grupBilgisi(g) {
    return { ...g, ekonomi: ekonomiDurumu({ chatJid: g.chat_jid }), faiz: faizDurumu(g.chat_jid), duyuruBekleme: duyuruBekleme(g.chat_jid, saat()) }
  }

  async function sayfaVerisi(y, ad, url) {
    const liste = gruplar()
    const istenen = url.searchParams.get('grup')
    const chat = liste.some((g) => g.chat_jid === istenen) ? istenen : liste[0]?.chat_jid ?? ''
    const b = bildirimler.get(y.id) ?? null
    bildirimler.delete(y.id)
    const v = { yonetici: y, nabiz: nabiz(), gruplar: liste, chat, bildirim: b }
    if (ad === 'gosterge') {
      return { ...v, gruplar: liste.map(grupBilgisi), isler: isler({ adet: 50 }), kayitlar: izinVar(y.rol, 'kayit') ? kayitlar(8) : [], yoneticiSayisi: yoneticiListesi().filter((x) => x.aktif).length }
    }
    if (ad === 'duyuru') return { ...v, isler: isler({ adet: 40 }), duyuruBekleme: chat ? duyuruBekleme(chat, saat()) : 0 }
    if (ad === 'ekonomi' || ad === 'kasa') {
      const g = liste.find((x) => x.chat_jid === chat)
      return {
        ...v, grup: g ? grupBilgisi(g) : null, uyeler: chat ? grupUyeleri(chat) : [],
        ayarlar: {
          ekonomi: [...ayarListesi('ekonomi'), ...ayarListesi('fiyat').filter((a) => a.anahtar === 'marketFiyatKati' || a.anahtar === 'krediFaizEk')],
          kasa: [...ayarListesi('kasa'), ...ayarListesi('fiyat').filter((a) => /^(kasa|anahtar)Fiyat/.test(a.anahtar))],
        },
      }
    }
    if (ad === 'kurallar') {
      // Faz 115: grup seçilmezse genel değerler; seçilirse o grubun kendi değerleri (yoksa genel geçerlidir).
      const kapsam = liste.some((g) => g.chat_jid === istenen) ? istenen : ''
      const ozelSay = (a) => liste.filter((g) => grupAyari(a.anahtar, g.chat_jid) !== null).length
      const al = (grup, suz = () => true) => ayarListesi(grup, kapsam).filter(suz).map((a) => (kapsam ? a : { ...a, ozelSayisi: ozelSay(a) }))
      return {
        ...v, kapsam,
        ayarlar: { fiyat: al('fiyat', (a) => !/^(kasa|anahtar)Fiyat/.test(a.anahtar)), hak: al('hak'), sure: al('sure') },
      }
    }
    if (ad === 'yoneticiler') return { ...v, yoneticiler: yoneticiListesi() }
    if (ad === 'kayit') {
      const gun = (ad) => {
        const d = String(url.searchParams.get(ad) ?? '')
        return /^\d{4}-\d{2}-\d{2}$/.test(d) ? { yazi: d, ms: Date.parse(`${d}T00:00:00+03:00`) } : { yazi: '', ms: 0 }
      }
      const bas = gun('bas')
      const bit = gun('bit')
      const suz = { ara: String(url.searchParams.get('ara') ?? '').slice(0, 60), islem: String(url.searchParams.get('islem') ?? '').slice(0, 30), bas: bas.yazi, bit: bit.yazi }
      return { ...v, suz, islemler: kayitIslemleri(), kayitlar: kayitAra({ ...suz, bas: bas.ms, bit: bit.ms ? bit.ms + 86_400_000 : 0 }) }
    }
    if (ad === 'uyarilar') {
      return { ...v, uyarilar: uyarilar(100), ayarlar: ayarListesi('uyari'), cihaz: yonetimPushVar(y.id) }
    }
    if (ad === 'grafik') {
      const g = liste.find((x) => x.chat_jid === chat)
      return { ...v, grup: g ? grupBilgisi(g) : null, gunler: chat ? tum('SELECT day, arz, kur, kasa FROM ekonomi WHERE chat_jid = ? ORDER BY day DESC LIMIT 60', chat).reverse() : [], maaslar: chat ? tum('SELECT day, toplam FROM maas_gun WHERE chat_jid = ? ORDER BY day DESC LIMIT 60', chat).reverse() : [] }
    }
    if (ad === 'toplu') return { ...v, uyeler: chat ? grupUyeleri(chat) : [] }
    if (ad === 'uyeler') {
      const ara = String(url.searchParams.get('ara') ?? '').trim().slice(0, 40)
      const hepsi = chat ? grupUyeleri(chat) : []
      return {
        ...v, ara, toplam: hepsi.length,
        uyeler: ara ? hepsi.filter((u) => katla(u.ad || u.jid).includes(katla(ara)) || u.jid.includes(ara)) : hepsi,
        susturulan: new Map(susturulanlar(chat).map((r) => [r.user_jid, r.bitis])),
        hapiste: new Set(chat ? hapistekiler(chat, saat()).map((r) => r.user_jid) : []),
      }
    }
    if (ad === 'uye') {
      const kisi = chat && grupUyeleri(chat).find((u) => u.jid === url.searchParams.get('id'))
      if (!kisi) return { ...v, kisi: null }
      return {
        ...v, kisi,
        servet: servetDurumu({ chatJid: chat, userJid: kisi.jid, now: saat() }),
        durum: uyeDurumu({ chatJid: chat, userJid: kisi.jid, now: saat() }),
        susturma: susturulanlar(chat).find((r) => r.user_jid === kisi.jid) ?? null,
        envanter: envanter(chat, kisi.jid),
        sahip: sahipUyeMi(chat, kisi.jid),
      }
    }
    if (ad === 'devlet') {
      return { ...v, secim: chat ? secimDurumu({ chatJid: chat, userJid: '', now: saat() }) : null, uyeler: chat ? grupUyeleri(chat) : [] }
    }
    if (ad === 'sosyal') {
      const adlar = new Map((chat ? grupUyeleri(chat) : []).map((u) => [u.jid, u.ad || u.jid.split('@')[0]]))
      return {
        ...v, adlar, uyeler: chat ? grupUyeleri(chat) : [],
        gonderiler: chat ? sonGonderiler(chat) : [], yorumlar: chat ? sonYorumlar(chat) : [],
        hikayeler: chat ? acikHikayeler(chat) : [], engelliler: chat ? engelliler(chat, saat()) : [],
      }
    }
    if (ad === 'sistem') {
      const db = ortam.db
      return {
        ...v, adlar: new Map((chat ? grupUyeleri(chat) : []).map((u) => [u.jid, u.ad || u.jid.split('@')[0]])),
        yedekler: ortam.yedekKlasoru ? yedekListesi(ortam.yedekKlasoru) : [],
        dbBoyut: db ? db.pragma('page_count', { simple: true }) * db.pragma('page_size', { simple: true }) : 0,
        reborn: chat ? rebornOnizle({ chatJid: chat, now: saat() }) : null,
        rebornIsleri: isler({ adet: 10 }).filter((i) => i.tur.startsWith('reborn')),
      }
    }
    if (ad === 'kumarhane') {
      return { ...v, kilitler: kilitler(), komutlar: (await komutListesi()).filter((k) => k.kategori === 'kumar'), panelOyunlari: panelOyunlari(), sansAcik: sansKisileri().length > 0 }
    }
    if (ad === 'gruplar') {
      return { ...v, kilitler: kilitler(), komutlar: await komutListesi(), panelOyunlari: panelOyunlari(), suskun: suskunGruplar(), icerik: ayarListesi('icerik') }
    }
    return v
  }

  /** Bir işlem; sonucu bir kez gösterilecek bildirime yazar. */
  async function islem(y, f) {
    const ad = String(f.get('islem') ?? '')
    const tn = Object.hasOwn(ISLEMLER, ad) ? ISLEMLER[ad] : null
    const sonuc = await (async () => {
      if (!tn) return { hata: t('Bilinmeyen işlem.', 'Unknown action.') }
      if (!izinVar(y.rol, tn.izin)) return { hata: t('Bu işlem için rolün yetmiyor.', 'Your role is not allowed to do this.') }
      const simdi = saat()
      if (simdi - (sonIslem.get(y.id) ?? 0) < ISLEM_ARALIK_MS) return { hata: t('Çok hızlı, bir saniye bekle.', 'Too fast, wait a second.') }
      sonIslem.set(y.id, simdi)
      if (tn.onay && f.get('onay') !== '1') return { hata: t('Onay kutusunu işaretle.', 'Tick the confirmation box.') }
      const chat = String(f.get('grup') ?? '')
      if (tn.grup && !gruplar().some((g) => g.chat_jid === chat)) return { hata: t('Grup bulunamadı.', 'Group not found.') }
      let kisi = null
      if (tn.kisi) {
        kisi = grupUyeleri(chat).find((u) => u.jid === f.get('kisi'))
        if (!kisi) return { hata: t('Üye bulunamadı.', 'Member not found.') }
        kisi = { jid: kisi.jid, ad: kisi.ad || kisi.jid.split('@')[0] }
        // Bot sahibinin kararı: yönetici ve moderatör sahibe hiçbir işlem yapamaz (lib/sahipKoruma.js),
        // yalnızca XP, coin ve kasa verebilir (Faz 118); eksi tutar alır, o yine kapalıdır.
        if (y.rol !== 'sahip' && sahipUyeMi(chat, kisi.jid) && !tn.sahibeVerilir?.(f)) return { hata: SAHIP_KORUMALI }
      }
      if (y.rol !== 'sahip' && tn.sahibinIcerigi?.({ f, chat })) return { hata: SAHIP_KORUMALI }
      // Tesvik ve kasa dağıtımı hazineyi bilmeli: bot kimliği her işlemde tanınır.
      hazineyiTani()
      return tn.yap({ y, f, chat, kisi, simdi, ortam, gruplarVar: (c) => gruplar().some((g) => g.chat_jid === c) })
    })()
    bildirimler.set(y.id, sonuc.hata ? { hata: sonuc.hata } : { tamam: sonuc.tamam })
    if (!sonuc.hata) {
      const grup = gruplar().find((g) => g.chat_jid === f.get('grup'))
      kayitYaz(y, ad, `${grup ? `[${grup.ad || grup.chat_jid}] ` : ''}${sonuc.kayit ?? ''}`, saat())
      logger.info({ yonetici: y.id, islem: ad }, t('Yönetim işlemi', 'Admin action'))
    }
    return sonuc
  }

  return { oturum, sayfaVerisi, islem, nabiz, ortam, uyariTuru, pushOzeti }
}

/**
 * `/yonetim` ve altındaki yolları işler; işlemediyse false döner. `ortak` sunucunun yardımcılarıdır
 * (gonder, yonlendir, govdeOku, sinir, istemciIp, bekleMetni).
 */
export async function yonetimIsle({ req, res, url, yontem, motor, ortak }) {
  const yol = url.pathname
  if (yol !== '/yonetim' && !yol.startsWith('/yonetim/') && yol !== '/yonetim.css' && yol !== '/yonetim.js') return false
  const { gonder, yonlendir, govdeOku } = ortak

  if (yol === '/yonetim.css') {
    gonder(res, 200, STIL, { 'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': 'public, max-age=3600' })
    return true
  }
  if (yol === '/yonetim.js') {
    gonder(res, 200, BETIK, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=3600' })
    return true
  }

  const jeton = cerezOku(req)
  const y = oturumYoneticisi(motor.oturum.veri(jeton))

  // Servis işçisi her push'ta önce buraya sorar (Faz 93): yönetim oturumu ya da görülmemiş uyarı yoksa 204.
  if (yol === '/yonetim/push-ozet') {
    const ozet = y && izinVar(y.rol, 'gosterge') ? motor.pushOzeti(y) : null
    if (ozet) gonder(res, 200, JSON.stringify(ozet), { 'Content-Type': 'application/json; charset=utf-8' })
    else gonder(res, 204, '')
    return true
  }

  if (yol === '/yonetim/giris') {
    if (yontem === 'GET') {
      if (y) yonlendir(res, '/yonetim')
      else gonder(res, 200, yonetimGiris())
      return true
    }
    if (yontem !== 'POST') return false
    const form = await govdeOku(req)
    if (!form) {
      gonder(res, 413, yonetimGiris(t('İstek çok büyük.', 'Request too large.')))
      return true
    }
    const ip = ortak.istemciIp(req)
    const { izin, bekleMs } = ortak.sinir.dene(ip)
    if (!izin) {
      logger.warn({ ip }, t('Yönetim girişi sınıra takıldı', 'Admin login hit the rate limit'))
      gonder(res, 429, yonetimGiris(ortak.bekleMetni(bekleMs)), { 'Retry-After': String(Math.ceil(bekleMs / 1000)) })
      return true
    }
    const giren = kodlaGir(form.get('kod'))
    if (!giren) {
      logger.warn({ ip }, t('Yönetimde yanlış ya da süresi dolmuş kod', 'Wrong or expired admin code'))
      gonder(res, 401, yonetimGiris(t('Kod yanlış, kullanılmış ya da süresi dolmuş. Yeni kod iste.', 'The code is wrong, used or expired. Ask for a new one.')))
      return true
    }
    ortak.sinir.basarili(ip)
    logger.info({ ip, yonetici: giren.id, rol: giren.rol }, t('Yönetim paneline giriş', 'Admin panel login'))
    kayitYaz(giren, t('giriş', 'login'), ip)
    const yeni = motor.oturum.ac({ tur: 'yonetim', id: giren.id, surum: giren.surum })
    yonlendir(res, '/yonetim', { 'Set-Cookie': cerez(yeni, OTURUM_MS / 1000) })
    return true
  }

  if (!y) {
    if (jeton) motor.oturum.kapat(jeton)
    yonlendir(res, '/yonetim/giris', jeton ? { 'Set-Cookie': cerez('', 0) } : {})
    return true
  }

  if (yontem === 'POST' && yol === '/yonetim/cikis') {
    motor.oturum.kapat(jeton)
    yonlendir(res, '/yonetim/giris', { 'Set-Cookie': cerez('', 0) })
    return true
  }

  if (yol === '/yonetim/push-anahtar') {
    gonder(res, 200, vapid().acik, { 'Content-Type': 'text/plain; charset=utf-8' })
    return true
  }
  if (yontem === 'POST' && (yol === '/yonetim/push-kayit' || yol === '/yonetim/push-sil' || yol === '/yonetim/push-durum')) {
    const form = await govdeOku(req, 2048)
    const endpoint = form?.get('endpoint') ?? ''
    if (yol === '/yonetim/push-durum') {
      gonder(res, 200, yonetimPushAlicilari().includes(endpoint) ? '1' : '0', { 'Content-Type': 'text/plain; charset=utf-8' })
      return true
    }
    if (!endpointGecerli(endpoint)) {
      gonder(res, 400, t('Geçersiz abonelik.', 'Invalid subscription.'), { 'Content-Type': 'text/plain; charset=utf-8' })
      return true
    }
    if (yol === '/yonetim/push-kayit') {
      yonetimPushKaydet(endpoint, y.id)
      kayitYaz(y, 'uyari-cihaz', 'eklendi')
    } else yonetimPushSil(endpoint)
    gonder(res, 204, '')
    return true
  }

  if (yontem === 'POST' && yol === '/yonetim/islem') {
    const form = await govdeOku(req, 8 * 1024)
    if (!form) {
      gonder(res, 413, t('İstek çok büyük.', 'Request too large.'))
      return true
    }
    await motor.islem(y, form)
    const donus = Object.values(YONETIM_SAYFALARI).find((s) => s.ad === form.get('donus'))?.yol ?? '/yonetim'
    const grup = form.get('grup')
    const kisi = form.get('donus') === 'uye' ? form.get('kisi') : null
    yonlendir(res, grup ? `${donus}?grup=${encodeURIComponent(grup)}${kisi ? `&id=${encodeURIComponent(kisi)}` : ''}` : donus)
    return true
  }

  // Yedek indirme (Faz 92): yalnızca sahip, yalnızca yedek klasöründeki bilinen adlar.
  if (yontem === 'GET' && yol === '/yonetim/yedek') {
    const dosya = izinVar(y.rol, 'sistem') && motor.ortam.yedekKlasoru ? yedekYolu(motor.ortam.yedekKlasoru, url.searchParams.get('ad')) : null
    if (!dosya) {
      gonder(res, 404, t('Yedek bulunamadı.', 'Backup not found.'), { 'Content-Type': 'text/plain; charset=utf-8' })
      return true
    }
    kayitYaz(y, 'yedek-indir', path.basename(dosya))
    res.writeHead(200, { ...ortak.guvenlik, 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename="${path.basename(dosya)}"`, 'Cache-Control': 'no-store' })
    createReadStream(dosya).on('error', (err) => {
      logger.error({ err }, t('Yedek gönderilemedi', 'Could not send backup'))
      res.destroy()
    }).pipe(res)
    return true
  }

  const sayfa = yontem === 'GET' ? YONETIM_SAYFALARI[yol] : null
  if (!sayfa) {
    yonlendir(res, '/yonetim')
    return true
  }
  const v = await motor.sayfaVerisi(y, sayfa.ad, url)
  gonder(res, izinVar(y.rol, sayfa.izin) ? 200 : 403, izinVar(y.rol, sayfa.izin) ? SAYFA_CIZIMI[sayfa.ad](v) : yasakSayfasi(v))
  return true
}
