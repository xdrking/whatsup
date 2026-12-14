// Başkan, bakanlıklar, hazine ve darbe kuralları. Saf; yazma lib/stats.js'tedir.
import { trLower } from './turkishWords.js'
import { ASGARI_FAIZ, AZAMI_FAIZ } from './banka.js'
import { KREDI_FAIZ_FARKI } from './kredi.js'
import { KEFALET_YUZDESI } from './hapis.js'
import { SECIM_SURE_MS } from './secim.js'
import { t, YEREL } from './dil.js'

// `kod` veritabanına yazılır, değiştirilmez. Her makamın kendi haftalık seçimi vardır.
// Bakanlık yetkisi günde BAKAN_GUNLUK kez kullanılır (bot sahibinin kararı); para basmayan yetkiler seçildi (enflasyon).
export const MAKAMLAR = [
  { kod: 'baskan', ad: t('🏛️ Başkan', '🏛️ President'), adlar: t(['başkan', 'baskan', 'başkanlık', 'baskanlik', 'president'], ['president', 'başkan', 'baskan', 'başkanlık', 'baskanlik']) },
  {
    kod: 'icisleri', ad: t('🚔 İçişleri Bakanı', '🚔 Interior Minister'), adlar: t(['içişleri', 'icisleri', 'interior'], ['interior', 'içişleri', 'icisleri']),
    yetki: 'af', komut: t('af', 'pardon'), aciklama: t('günde 5 kişiyi kefaletsiz hapisten çıkarır', 'frees 5 people a day from jail without bail'),
  },
  {
    kod: 'adalet', ad: t('⚖️ Adalet Bakanı', '⚖️ Justice Minister'), adlar: t(['adalet', 'justice'], ['justice', 'adalet']),
    yetki: 'tutukla', komut: t('tutukla', 'arrest'), aciklama: t('günde 5 kişiyi 1 saat hapse atar', 'jails 5 people a day for 1 hour'),
  },
  {
    kod: 'savunma', ad: t('🛡️ Savunma Bakanı', '🛡️ Defense Minister'), adlar: t(['savunma', 'defense', 'defence'], ['defense', 'defence', 'savunma']),
    yetki: 'kalkan', komut: t('kalkan', 'shield'), aciklama: t('günde 5 kişiye 24 saat soygun kalkanı verir', 'gives 5 people a day a 24-hour robbery shield'),
  },
  {
    kod: 'disisleri', ad: t('🌍 Dışişleri Bakanı', '🌍 Foreign Minister'), adlar: t(['dışişleri', 'disisleri', 'foreign'], ['foreign', 'dışişleri', 'disisleri']),
    yetki: 'ambargo', komut: t('ambargo', 'embargo'), aciklama: t('günde 5 kişiye 24 saat ambargo koyar, para ve mülk gönderemez', 'puts 5 people a day under a 24-hour embargo, they can\'t send money or property'),
  },
]

export const BAKAN_GUNLUK = 5
export const AMBARGO_MS = 24 * 60 * 60 * 1000

/** `.devret`, `.coindevret`, `.mülk devret` ambargoda bunu yazar. */
export function ambargoMesaji(bitis) {
  const saat = new Intl.DateTimeFormat(YEREL, { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' }).format(bitis)
  return t(`🌍 Ambargodasın, ${saat}'e kadar para ve mülk gönderemezsin.`, `🌍 You are under embargo, you can\'t send money or property until ${saat}.`)
}

export const TUTUKLAMA_SAATI = 1
export const KALKAN_MS = 24 * 60 * 60 * 1000

export function makamBul(metin) {
  const a = trLower(metin || '')
  return MAKAMLAR.find((m) => m.adlar.includes(a) || m.kod === a) ?? null
}

export const makamKoduyla = (kod) => MAKAMLAR.find((m) => m.kod === kod) ?? null
// İngilizce alt komut da kabul edilir (`pardon`, `arrest`…).
const YETKI_EN = { pardon: 'af', arrest: 'tutukla', jail: 'tutukla', shield: 'kalkan', protect: 'kalkan', embargo: 'ambargo' }
export const yetkiyleMakam = (yetki) => MAKAMLAR.find((m) => m.yetki === (YETKI_EN[yetki] ?? yetki)) ?? null

// Başkanın hazineden aktarımı: günde en çok 10 kişi, kişi başı anlık piyasanın %20'si (bot sahibinin
// kararı). Hazinenin yüzdesi olsaydı hazine piyasadan kat kat büyük olduğu için kur bir günde katlanırdı.
export const HAZINE_KISI = 10
export const HAZINE_YUZDESI = 20

export const hazineLimiti = (arz) => Math.floor((Math.max(0, arz) * HAZINE_YUZDESI) / 100)

// Darbe: destek vermeyenden el konulanlar ve destekçinin ödülü.
export const DARBE_SURE_MS = 10 * 60 * 1000
// Destekçi başına 1 coinin XP karşılığı (günün kuru), hazineden.
export const darbeOdulu = (kur) => kur

// Destek vermeyenin varlığından bot hesabına geçen pay (bot sahibinin kararı).
export const DARBE_YUZDE = { banka: 60, cuzdan: 60, coin: 60, suly: 60 }
// Darbeden sonra her hisse bu aralıkta (yüzde) değer kaybeder.
export const DARBE_BORSA_DUSUS = [45, 55]

const yuzdesi = (x, yuzde) => Math.floor((Math.max(0, x) * yuzde) / 100)

/**
 * Mülklerin toplam adedinin 3'te 2'si (aşağı yuvarlanır) alınır, en pahalıdan başlanır.
 * `mulkler`: `{ kod, adet, fiyat }`.
 */
export const darbeCezasi = (varlik) => elKoymaPayi(varlik, DARBE_YUZDE, 2 / 3)

// Susturulduğu halde yazmaya devam edenden el konulan pay (bot sahibinin kararı): her şeyin yarısı.
export const SPAM_YUZDE = { banka: 50, cuzdan: 50, coin: 50, suly: 50 }
export const spamCezasi = (varlik) => elKoymaPayi(varlik, SPAM_YUZDE, 1 / 2)

/** Varlıklardan alınacak pay; mülk adedi `mulkPayi` ile aşağı yuvarlanır, en pahalıdan başlanır. */
export function elKoymaPayi({ banka, cuzdan, coin, suly = 0, mulkler }, yuzde, mulkPayi) {
  let kalan = Math.floor(mulkler.reduce((t, m) => t + Math.max(0, m.adet), 0) * mulkPayi + 1e-9)
  const alinan = []
  for (const m of [...mulkler].sort((a, b) => b.fiyat - a.fiyat)) {
    const adet = Math.min(kalan, Math.max(0, m.adet))
    if (adet > 0) alinan.push({ kod: m.kod, adet })
    kalan -= adet
  }
  return {
    banka: yuzdesi(banka, yuzde.banka),
    cuzdan: yuzdesi(cuzdan, yuzde.cuzdan),
    coin: yuzdesi(coin, yuzde.coin),
    suly: yuzdesi(suly, yuzde.suly),
    mulkler: alinan,
  }
}

const DESTEK = ['destek', 'evet', 'kabul', 'katılıyorum', 'katiliyorum', '👍', 'support', 'yes']
const KARSI = ['karşı', 'karsi', 'hayır', 'hayir', 'red', 'ret', '👎', 'against', 'oppose', 'no']

/** Darbe yanıtı: 'destek', 'karsi' ya da anlaşılmazsa null. */
export function darbeOyu(metin) {
  const a = trLower(String(metin || '').trim()).replace(/[.!]+$/, '')
  if (DESTEK.includes(a)) return 'destek'
  if (KARSI.includes(a)) return 'karsi'
  return null
}

// `.help başkan`, `.help savunma`…: makam sahibi görevini okusun diye. Günlük sınırlar yönetim ayarından gelir (Faz 114).
const GOREVLER = {
  baskan: (s) => [
    'Grubun yöneticisi. Bakanlar seçimle gelir, başkan istediği bakanlığa kayyum atayabilir.',
    '',
    `• \`.faizkararı <oran>\` — bankanın saatlik faizini belirler, günde bir kez. Oran ${ASGARI_FAIZ} ile ${AZAMI_FAIZ} arası, en çok 2 ondalık (\`0,25\`). Kredi faizi bunun ${KREDI_FAIZ_FARKI} puan üstüdür.`,
    '   Yüksek faiz bankadakilere para basar, kur ve enflasyon artar. Eksi faiz bankadaki parayı eritir, enflasyonu frenler.',
    `• \`.hazine ver @kişi <miktar>\` — hazineden (botun kasası) üyeye XP aktarır. Günde en çok ${s.hazine} kişi, kişi başı o anki piyasanın %${HAZINE_YUZDESI}'si. Kendine aktaramaz.`,
    '   Hazine kumar kazançlarını ve kiraları da öder, kumar kayıpları ve vergiler hazineye girer.',
    '• `.hazine` — kasa, bugünkü aktarımlar ve kalan sınır.',
    '• `.kayyum <bakanlık> @kişi` — bakanı görevden alır, yerine o kişiyi atar. O bakanlığın seçimi askıya alınır, açık seçim iptal olur (ücretler yanar).',
    '   `.kayyum kaldır <bakanlık>` seçimi yeniden açar, kayyum yenisi seçilene kadar kalır.',
  ],
  icisleri: (s) => [
    'Hapishanenin anahtarı sende.',
    '',
    `• \`.bakan af @kişi\` — hapisteki birini kefalet ödemeden hemen çıkarır. Günde ${s.bakan} kez.`,
    '   Hapiste olmayan birini seçersen hakkın yanmaz.',
    '• `.kumaraf @kişi` — günlük kumar tavanını doldurup gece yarısına kadar yasak yiyenin yasağını kaldırır. Aynı günlük hakkı harcar.',
    '• `.izsür` — son 24 saatin siber saldırıları; `.izsür <no>` failin izini sürer. Aynı günlük hakkı harcar, VPN kullananın izi bulunmaz.',
  ],
  adalet: (s) => [
    'Tutuklama kararı sende.',
    '',
    `• \`.bakan tutukla @kişi\` — ${TUTUKLAMA_SAATI} saat hapis. Günde ${s.bakan} kez.`,
    `   Hapisteki kumar oynayamaz, soygun yapamaz, çalışamaz. Kefaleti cüzdan ve bankasının %${KEFALET_YUZDESI}'sidir (\`.kefalet @kişi\`), İçişleri Bakanı affedebilir.`,
    '   Zaten hapisteki birini seçersen hakkın yanmaz.',
  ],
  savunma: (s) => [
    'Soygunlara karşı koruma sende.',
    '',
    `• \`.bakan kalkan @kişi\` — ${KALKAN_MS / 3_600_000} saat soygun kalkanı. \`.soygun\` ve \`.soygun herkes\` o kişiye işlemez. Günde ${s.bakan} kez, kendine de verebilirsin.`,
    '   `.hacizall`\'a karşı korumaz, ona sigorta korur.',
  ],
  disisleri: (s) => [
    'Ambargo kararı sende.',
    '',
    `• \`.bakan ambargo @kişi\` — ${AMBARGO_MS / 3_600_000} saat ambargo: \`.devret\`, \`.coindevret\` ve \`.mülk devret\` yapamaz. Günde ${s.bakan} kez.`,
    '   Zaten ambargolu birini seçersen hakkın yanmaz.',
  ],
}

const GOREVLER_EN = {
  baskan: (s) => [
    'The leader of the group. Ministers are elected, the president can put any ministry under a trustee.',
    '',
    `• \`.setrate <rate>\` — sets the bank's hourly interest, once a day. The rate is between ${ASGARI_FAIZ} and ${AZAMI_FAIZ}, at most 2 decimals (\`0.25\`). Loan interest is ${KREDI_FAIZ_FARKI} points above it.`,
    '   High interest prints money for savers, the rate and inflation rise. Negative interest melts money in the bank and slows inflation.',
    `• \`.treasury give @user <amount>\` — sends XP from the treasury (the bot's vault) to a member. At most ${s.hazine} people a day, ${HAZINE_YUZDESI}% of the current money supply each. Not to yourself.`,
    '   The treasury also pays gambling wins and rent; gambling losses and taxes go into it.',
    '• `.treasury` — the vault, today\'s transfers and the remaining limit.',
    '• `.trustee <ministry> @user` — removes the minister and appoints that person. The ministry\'s election is suspended, an open election is cancelled (fees are lost).',
    '   `.trustee remove <ministry>` reopens the election, the trustee stays until a new one is elected.',
  ],
  icisleri: (s) => [
    'You hold the keys to the jail.',
    '',
    `• \`.minister pardon @user\` — frees someone from jail right away without bail. ${s.bakan} times a day.`,
    '   Picking someone who isn\'t in jail doesn\'t use a right.',
    '• `.gamblepardon @user` — lifts the ban of someone who hit the daily gambling cap. Uses the same daily rights.',
    '• `.trace` — cyber attacks of the last 24 hours; `.trace <no>` traces the culprit. Uses the same daily rights, VPN users can\'t be traced.',
  ],
  adalet: (s) => [
    'You decide arrests.',
    '',
    `• \`.minister arrest @user\` — ${TUTUKLAMA_SAATI} hour in jail. ${s.bakan} times a day.`,
    `   Prisoners can't gamble, rob or work. Bail is ${KEFALET_YUZDESI}% of their wallet and bank (\`.bail @user\`), the Interior Minister can pardon.`,
    '   Picking someone already in jail doesn\'t use a right.',
  ],
  savunma: (s) => [
    'You protect against robberies.',
    '',
    `• \`.minister shield @user\` — a ${KALKAN_MS / 3_600_000}-hour robbery shield. \`.rob\` and \`.rob everyone\` don't work on them. ${s.bakan} times a day, you can shield yourself too.`,
    '   It doesn\'t protect against `.seizeall`, insurance does.',
  ],
  disisleri: (s) => [
    'You decide embargoes.',
    '',
    `• \`.minister embargo @user\` — a ${AMBARGO_MS / 3_600_000}-hour embargo: no \`.transfer\`, \`.cointransfer\` or \`.property give\`. ${s.bakan} times a day.`,
    '   Picking someone already under embargo doesn\'t use a right.',
  ],
}

const HUKUMET_ADLARI = ['makam', 'makamlar', 'hükümet', 'hukumet', 'bakanlar', 'bakanlık', 'bakanlik', 'devlet', 'offices', 'government', 'ministers', 'cabinet']

/** `.help` makam yazımı: makamın görev metni, `makamlar` için hepsi, değilse null. */
export function makamRehberi(metin, { bakan = BAKAN_GUNLUK, hazine = HAZINE_KISI } = {}) {
  const a = trLower(metin || '')
  const ortak = [
    '',
    t(`Makam yenisi seçilene kadar sende kalır. Seçim: \`.seçim aday <makam>\`, sandık ${SECIM_SURE_MS / 60_000} dk açık kalır.`, `You keep the office until someone new is elected. Election: \`.election run <office>\`, the ballot stays open ${SECIM_SURE_MS / 60_000} min.`),
    t('Hükümet ve açık seçimler: `.seçim`', 'Government and open elections: `.election`'),
  ]
  if (HUKUMET_ADLARI.includes(a)) {
    return [
      t('🏛️ *Makamlar*', '🏛️ *Offices*'),
      '',
      t(`${MAKAMLAR[0].ad}: \`.faizkararı\` ve \`.hazine ver\``, `${MAKAMLAR[0].ad}: \`.setrate\` and \`.treasury give\``),
      ...MAKAMLAR.filter((m) => m.yetki).map((m) => t(`${m.ad}: \`.bakan ${m.yetki} @kişi\`, ${m.aciklama}`, `${m.ad}: \`.minister ${m.komut} @user\`, ${m.aciklama}`)),
      '',
      t('Ayrıntı: `.help başkan`, `.help içişleri`, `.help adalet`, `.help savunma`, `.help dışişleri`', 'Details: `.help president`, `.help interior`, `.help justice`, `.help defense`, `.help foreign`'),
      ...ortak,
    ].join('\n')
  }
  const m = makamBul(a)
  if (!m) return null
  return [`*${m.ad}*`, '', ...t(GOREVLER, GOREVLER_EN)[m.kod]({ bakan, hazine }), ...ortak].join('\n')
}
