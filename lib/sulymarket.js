// .sulymarket: Suly ile alışveriş yapılan oyun içi kara borsa. Kurallar burada saftır, yazma
// lib/stats.js'in sonundaki kara borsa bölümündedir. Yeni ürün = URUNLER'e bir satır.
// `kod` veritabanına yazılır, değiştirilmez. `fiyat` tabandır, satışta `marketKati()` ile çarpılır. Ödenen Suly yanar.
import { SIBER_URUNLER } from './siber.js'
import { trLower } from './turkishWords.js'
import { elKoymaPayi } from './devlet.js'
import { nftBul } from './nft.js'
import { binlik } from './sayi.js'
import { KUTU_HAPIS_SAATI } from './yeralti.js'
import { t } from './dil.js'

const GUN_MS = 24 * 60 * 60 * 1000

export const HACK_GUNLUK = 2
export const HACK_KORUNMA_MS = 12 * 60 * 60 * 1000
// Duvar 24 saattir ve süresi bitmeden yenisi alınmaz (bot sahibinin kararı): 3 gün ucuz kalıyordu.
export const DUVAR_MS = GUN_MS
// Hileli zar: alındığı an başlar, bitmeden yenisi alınmaz. Tek elde biten kumarda kaybeden çekiliş bu olasılıkla
// bir kez daha atılır, iyisi kalır (sahip şansıyla aynı yol). Beklenen dönüş %100'ü geçer, bilerek: pahalıdır.
export const ZAR_MS = 2 * 60 * 60 * 1000
export const ZAR_SANSI = 50
// Süreli ürünler (`tur: 'sure'`) alındığı an başlar, `sureli` tablosuna yazılır, bitmeden yenisi alınmaz.
export const SOGUK_CUZDAN_MS = 12 * 60 * 60 * 1000
export const MAKINE_MS = 30 * 60 * 1000
export const MAKINE_SANSI = 60
// Mantık bombası hedefin bir sonraki banka çekiminin bu yüzdesini kuranın bankasına aktarır, kurulduktan sonra bu kadar bekler.
export const MANTIK_YUZDE = 10
export const MANTIK_MS = 3 * 24 * 60 * 60 * 1000
// Korsan yayın kişi başı günde bir; metin uzunluğu sınırı.
export const KORSAN_MS = 24 * 60 * 60 * 1000
export const KORSAN_AZAMI = 300
// Sahte ihbar: hedef bu kadar gözaltında (hapiste) kalır; VPN'siz ihbarcı bu olasılıkla kendisi içeri girer.
export const IHBAR_SAATI = 0.5
export const IHBAR_YAKALANMA = 30
export const IHBAR_CEZA_SAATI = 1
export const AZAMI_ADET = 1000

// Market, en zengin ZENGIN_SAYISI üyenin ortalama Suly'si SULY_REFERANS iken taban fiyattan satar.
export const ZENGIN_SAYISI = 10
export const SULY_REFERANS = 400

/**
 * Anlık fiyat katı (Faz 110, bot sahibinin şikâyeti: 50.000 Suly ile duvar alınamıyordu). Önceden toplam servete
 * bakıyordu; coinle kumar coini bollaştırınca kat binlere çıktı, Suly biriktiren hiçbir şey alamadı. Artık yalnızca
 * en zengin ZENGIN_SAYISI üyenin (bot hariç) Suly'si sayılır, kat ortalamanın kareköküyle büyür: Suly biriktiren
 * her zaman daha çok alır. Taban fiyatın altına inmez, onda bire yuvarlanır.
 *
 * @param {number[]} sulyler üyelerin Suly bakiyesi (tam Suly, sırasız)
 */
export function marketKati(sulyler) {
  const ilk = [...sulyler].filter((s) => s > 0).sort((a, b) => b - a).slice(0, ZENGIN_SAYISI)
  const ortalama = ilk.reduce((t, s) => t + s, 0) / ZENGIN_SAYISI
  return Math.round(Math.max(1, Math.sqrt(ortalama / SULY_REFERANS)) * 10) / 10
}

/** Taban fiyatın o andaki karşılığı, tam Suly. */
export const katliFiyat = (fiyat, kat = 1) => Math.ceil(Math.round(fiyat * kat * 10) / 10)

// Hacker tek kullanımlıktır. `delme` güvenlik duvarını delme şansıdır (yüzde): delinen duvar kırılır,
// delemeyen hacker ve günün hakkı yanar, hapis yoktur. Yüzdeler kurbanın bankası, cüzdanı ve coininden alınan paydır,
// `mulkPayi` mülk adedinin payı (en az bir mülk: `mulkEnAz`). Çalınan para hackleyenin bankasına girer.
export const HACKERLAR = [
  { kod: 'caylak', adlar: ['çaylak', 'caylak', 'rookie'], banka: 10, cuzdan: 0, coin: 0, mulkPayi: 0, mulkEnAz: 0, nft: false, sans: 45 },
  { kod: 'usta', adlar: ['usta', 'pro'], banka: 20, cuzdan: 10, coin: 0, mulkPayi: 0, mulkEnAz: 1, nft: false, sans: 55 },
  { kod: 'karasapka', adlar: ['karaşapka', 'karasapka', 'kara', 'blackhat', 'black'], banka: 30, cuzdan: 20, coin: 20, mulkPayi: 1 / 3, mulkEnAz: 1, nft: true, sans: 65, delme: 0 },
  { kod: 'elit', adlar: ['elit', 'elite'], banka: 40, cuzdan: 30, coin: 30, mulkPayi: 1 / 2, mulkEnAz: 1, nft: true, sans: 72, delme: 50 },
  { kod: 'zeroday', adlar: ['zeroday', 'zero', 'sıfırgün', 'sifirgun'], banka: 50, cuzdan: 40, coin: 40, mulkPayi: 2 / 3, mulkEnAz: 1, nft: true, sans: 80, delme: 100 },
]
// HACKERLAR zayıftan güçlüye sıralıdır: elde hacker yazılmazsa en güçlüsü kullanılır.

const MULK_PAYI_METNI = new Map(t([[1 / 3, 'mülklerin üçte biri'], [1 / 2, 'mülklerin yarısı'], [2 / 3, 'mülklerin üçte ikisi']], [[1 / 3, 'a third of property'], [1 / 2, 'half of property'], [2 / 3, 'two thirds of property']]))

// tur: silah (çetenin cephaneliğine girer), hacker ve arac (kişinin envanterine girer), duvar ve zar (alındığı
// an başlar, bitmeden yenisi alınmaz), kutu (alındığı an açılır, tek tek alınır). Yeni ürün sona eklenir: liste numarası kaymasın.
export const URUNLER = [
  { kod: 'musta', tur: 'silah', ad: t('👊 Muşta', '👊 Brass knuckles'), fiyat: 5, guc: 2 },
  { kod: 'tabanca', tur: 'silah', ad: t('🔫 Tabanca', '🔫 Pistol'), fiyat: 15, guc: 8 },
  { kod: 'pompali', tur: 'silah', ad: t('💥 Pompalı', '💥 Shotgun'), fiyat: 40, guc: 24 },
  { kod: 'zirhli', tur: 'silah', ad: t('🚙 Zırhlı araç', '🚙 Armored car'), fiyat: 120, guc: 80 },
  { kod: 'roket', tur: 'silah', ad: t('🚀 Roketatar', '🚀 Rocket launcher'), fiyat: 300, guc: 220 },
  { kod: 'bomba', tur: 'silah', ad: t('💣 Bomba', '💣 Bomb'), fiyat: 60, guc: 0, patlama: 60, not: t('baskında patlar, +60 güç', 'goes off in a raid, +60 power') },
  { kod: 'caylak', tur: 'hacker', ad: t('👶 Çaylak hacker', '👶 Rookie hacker'), fiyat: 50 },
  { kod: 'usta', tur: 'hacker', ad: t('🧑‍💻 Usta hacker', '🧑‍💻 Pro hacker'), fiyat: 160 },
  { kod: 'karasapka', tur: 'hacker', ad: t('🎩 Kara şapka', '🎩 Black hat'), fiyat: 450 },
  { kod: 'vpn', tur: 'arac', ad: '🛰️ VPN', fiyat: 15, not: t('sonraki saldırında izini siler, hapisten korur', 'wipes your trail on your next attack, keeps you out of jail') },
  { kod: 'duvar', tur: 'duvar', ad: t('🧱 Güvenlik duvarı', '🧱 Firewall'), fiyat: 40, not: t('24 saat hacklenemezsin; zero-day deler, elit %50 deler', 'you can\'t be hacked for 24 hours; zero-day breaks it, elite 50% of the time') },
  { kod: 'cilingir', tur: 'arac', ad: t('🗝️ Çilingir', '🗝️ Lockpick'), fiyat: 25, not: t('birinin soygun kalkanını kırar', 'breaks someone\'s robbery shield') },
  { kod: 'firar', tur: 'arac', ad: t('🪪 Firar planı', '🪪 Escape plan'), fiyat: 20, not: t('hapisten kaçırır', 'gets you out of jail') },
  { kod: 'fidye', tur: 'arac', ad: t('🔒 Fidye yazılımı', '🔒 Ransomware'), fiyat: 80, not: t('bankayı 6 saat kilitler, fidyeyi sen alırsın', 'locks a bank for 6 hours, you get the ransom') },
  { kod: 'kimlik', tur: 'arac', ad: t('🎭 Sahte kimlik', '🎭 Fake ID'), fiyat: 15, not: t('1 saat soygunda adın görünmez', 'your name stays hidden in robberies for 1 hour') },
  { kod: 'kutu', tur: 'kutu', ad: t('📦 Gizemli kutu', '📦 Mystery box'), fiyat: 25, not: t('silah, hacker, NFT... ya da polis', 'a weapon, a hacker, an NFT... or the police') },
  { kod: 'elit', tur: 'hacker', ad: t('🕵️ Elit hacker', '🕵️ Elite hacker'), fiyat: 900 },
  { kod: 'zeroday', tur: 'hacker', ad: '☠️ Zero-day', fiyat: 1800 },
  { kod: 'emp', tur: 'arac', ad: t('⚡ EMP bombası', '⚡ EMP bomb'), fiyat: 120, not: t('birinin güvenlik duvarını yakar', 'fries someone\'s firewall') },
  { kod: 'rusvet', tur: 'arac', ad: t('💼 Rüşvet çantası', '💼 Bribe briefcase'), fiyat: 150, not: t('açık hack dosyalarını sildirir, .izsür seni bulamaz', 'gets your open hack cases deleted, .trace can\'t find you') },
  { kod: 'pasaport', tur: 'arac', ad: t('🛂 Sahte pasaport', '🛂 Fake passport'), fiyat: 100, not: t('ambargoyu kaldırır', 'lifts an embargo') },
  { kod: 'zar', tur: 'zar', ad: t('🎲 Hileli zar', '🎲 Loaded dice'), fiyat: 2500, not: t(`${ZAR_MS / 3_600_000} saat kumarda kaybeden el %${ZAR_SANSI} yeniden atılır`, `for ${ZAR_MS / 3_600_000} hours a losing gamble is re-rolled ${ZAR_SANSI}% of the time`) },
  { kod: 'mantik', tur: 'arac', ad: t('💣 Mantık bombası', '💣 Logic bomb'), fiyat: 180, not: t(`hedefin sonraki banka çekiminin %${MANTIK_YUZDE}'u senin bankana`, `${MANTIK_YUZDE}% of the target\'s next bank withdrawal goes to your bank`) },
  { kod: 'kimlikhirsiz', tur: 'arac', ad: t('🎭 Kimlik hırsızlığı', '🎭 Identity theft'), fiyat: 250, not: t('sonraki başarılı hack ya da fidyede suç başka birine atılır', 'your next successful hack or ransom is blamed on someone else') },
  { kod: 'casus', tur: 'arac', ad: t('🕵️ Casus yazılımı', '🕵️ Spyware'), fiyat: 60, not: t('hedefin parasını, coinini, duvarını özelden raporlar', 'reports the target\'s money, coins and firewall to you privately') },
  { kod: 'sogukcuzdan', tur: 'sure', ad: t('🔐 Soğuk cüzdan', '🔐 Cold wallet'), fiyat: 200, sure: SOGUK_CUZDAN_MS, not: t(`${SOGUK_CUZDAN_MS / 3_600_000} saat hack coinini ve NFT'ni alamaz`, `for ${SOGUK_CUZDAN_MS / 3_600_000} hours hacks can\'t take your coins and NFTs`) },
  { kod: 'makine', tur: 'sure', ad: t('🎰 Ayarlı makine', '🎰 Rigged machine'), fiyat: 1200, sure: MAKINE_MS, not: t(`${MAKINE_MS / 60_000} dk slotta kaybeden çevirme %${MAKINE_SANSI} yeniden döner`, `for ${MAKINE_MS / 60_000} min a losing slot spin is re-spun ${MAKINE_SANSI}% of the time`) },
  { kod: 'nazar', tur: 'arac', ad: t('🧿 Nazar boncuğu', '🧿 Evil eye charm'), fiyat: 400, not: t('sonraki kaybettiğin bahsin yarısı geri gelir', 'half of your next lost bet comes back') },
  { kod: 'korsan', tur: 'arac', ad: t('📢 Korsan yayın', '📢 Pirate broadcast'), fiyat: 50, not: t('gruba adsız duyuru, günde bir', 'an anonymous announcement to the group, once a day') },
  { kod: 'ihbar', tur: 'arac', ad: t('🚔 Sahte ihbar', '🚔 False tip-off'), fiyat: 150, not: t(`hedef ${IHBAR_SAATI * 60} dk gözaltı; VPN'sizsen %${IHBAR_YAKALANMA} sen yakalanırsın`, `target held for ${IHBAR_SAATI * 60} min; without a VPN there is a ${IHBAR_YAKALANMA}% chance you get caught`) },
  ...SIBER_URUNLER,
]

export const urunKoduyla = (kod) => URUNLER.find((u) => u.kod === kod) ?? null

/** Kutudan çıkanın metni; panel de kullanır. */
export function kutuMetni(k) {
  if (k.bos) return t('📦 Kutudan eski bir ayakkabı çıktı.', '📦 An old shoe came out of the box.')
  if (k.hapis) return t(`🚨 Kutu polis tuzağıymış! ${KUTU_HAPIS_SAATI} saat hapis, kefalet ${binlik(k.hapis.kefalet)} XP.`, `🚨 The box was a police trap! ${KUTU_HAPIS_SAATI} hours in jail, bail ${binlik(k.hapis.kefalet)} XP.`)
  if (k.nft) return t(`🖼️ Kutudan NFT çıktı: ${nftBul(k.nft).ad} #${k.nft}`, `🖼️ An NFT came out of the box: ${nftBul(k.nft).ad} #${k.nft}`)
  return t(`📦 Kutudan ${urunKoduyla(k.kod).ad}${k.adet > 1 ? ` x${k.adet}` : ''} çıktı${k.cete ? `, ${k.cete} cephaneliğine girdi` : ''}.`, `📦 Out came ${urunKoduyla(k.kod).ad}${k.adet > 1 ? ` x${k.adet}` : ''}${k.cete ? `, it went into the ${k.cete} armory` : ''}.`)
}

/** Vitrinde ürünün yanında yazan kısa açıklama; `.sulymarket` ve panel ortak kullanır. */
export function urunNotu(u) {
  const h = u.tur === 'hacker' && HACKERLAR.find((x) => x.kod === u.kod)
  if (!h) return u.not ?? t(`güç ${u.guc}`, `power ${u.guc}`)
  const pay = [
    t(`banka %${h.banka}`, `bank ${h.banka}%`),
    ...(h.cuzdan ? [t(`cüzdan %${h.cuzdan}`, `wallet ${h.cuzdan}%`)] : []),
    ...(h.coin ? [t(`coin %${h.coin}`, `coins ${h.coin}%`)] : []),
    ...(h.mulkPayi ? [MULK_PAYI_METNI.get(h.mulkPayi) ?? t(`mülklerin %${Math.round(h.mulkPayi * 100)}'i`, `${Math.round(h.mulkPayi * 100)}% of property`)] : h.mulkEnAz ? [t('1 mülk', '1 property')] : []),
    ...(h.nft ? ['1 NFT'] : []),
  ]
  const duvar = h.delme >= 100 ? t(', duvarı deler', ', breaks firewalls') : h.delme ? t(`, duvarı %${h.delme} deler`, `, breaks firewalls ${h.delme}% of the time`) : ''
  return t(`${pay.join(' + ')}, başarı %${h.sans}${duvar}`, `${pay.join(' + ')}, ${h.sans}% success${duvar}`)
}

/**
 * Hileli zarın çekilişi: kaybeden çekiliş `olasilik` yüzdesiyle bir kez daha atılır, iyisi kalır. lib/kumar.js'teki
 * sansliCevir'in aynısıdır; kumar.js stats.js'i çağırdığı için buradan import edilmez.
 */
export function zarliCevir(cevir, olasilik, rnd) {
  return (miktar) => {
    const ilk = cevir(miktar)
    if (ilk.carpan >= 1 || rnd(100) >= olasilik) return ilk
    const ikinci = cevir(miktar)
    return ikinci.carpan > ilk.carpan ? ikinci : ilk
  }
}

export function hackerBul(ad) {
  const a = trLower(ad || '')
  return HACKERLAR.find((h) => h.adlar.includes(a)) ?? null
}

/** Hacker'ın alacağı pay. Mülk en pahalıdan başlar. */
export function hackPayi(hacker, { banka, cuzdan, coin, mulkler }) {
  const yuzde = { banka: hacker.banka, cuzdan: hacker.cuzdan, coin: hacker.coin, suly: 0 }
  const toplam = mulkler.reduce((t, m) => t + Math.max(0, m.adet), 0)
  const adet = Math.min(toplam, Math.max(hacker.mulkEnAz, Math.floor(toplam * hacker.mulkPayi + 1e-9)))
  const pay = elKoymaPayi({ banka, cuzdan: Math.max(0, cuzdan), coin, mulkler }, yuzde, toplam ? adet / toplam : 0)
  return { banka: pay.banka, cuzdan: pay.cuzdan, coin: pay.coin, mulkler: pay.mulkler }
}

// --- Çete cephaneliği ---

export const UYE_GUCU = 5
export const BASKIN_ARALIGI_MS = 6 * 60 * 60 * 1000
export const BASKIN_KORUNMA_MS = 12 * 60 * 60 * 1000
export const BASKIN_AZAMI_BOMBA = 3
export const GANIMET_YUZDESI = 20
export const KAYBEDEN_KAYIP_YUZDESI = 25
export const KAZANAN_KAYIP_YUZDESI = 5
const SOYGUN_BONUS_TAVANI = 10
const SOYGUN_BONUS_BOLEN = 40

/** @param {{ kod: string, adet: number }[]} silahlar */
export function silahGucu(silahlar) {
  return silahlar.reduce((t, s) => t + s.adet * (urunKoduyla(s.kod)?.guc ?? 0), 0)
}

export const ceteGucu = (uye, silahlar) => uye * UYE_GUCU + silahGucu(silahlar)

/** Çete silahlandıkça üyelerin `.soygun` şansına eklenen yüzde puanı. */
export function soygunBonusu(guc) {
  return Math.min(SOYGUN_BONUS_TAVANI, Math.floor(guc / SOYGUN_BONUS_BOLEN))
}

/** Güç oranı; %10-90: zayıf çetenin hep umudu, güçlünün hep riski olsun. */
export function baskinSansi(saldiran, savunan) {
  return Math.min(90, Math.max(10, Math.round((100 * saldiran) / Math.max(1, saldiran + savunan))))
}

/** Kaybedilen silah adedi; küsurat zarla yuvarlanır, yoksa tek silahlı çete hiç kaybetmezdi. */
export function silahKaybi(adet, yuzde, rnd) {
  const toplam = adet * yuzde
  return Math.floor(toplam / 100) + (rnd(100) < toplam % 100 ? 1 : 0)
}

/** EMP sonucunun metni; özel mesaj ve paneldeki Siber Savaş ortak kullanır. */
export function empMetni(s, ad) {
  if (s.kendin) return t('⚡ Kendi duvarını mı yakacaksın?', '⚡ Frying your own firewall?')
  if (s.yok) return t('⚡ EMP bomban yok, SulyMarket\'ten alınır.', '⚡ You have no EMP bomb, buy one on SulyMarket.')
  if (s.duvarYok) return t(`⚡ ${ad}: güvenlik duvarı yok, EMP harcanmadı.`, `⚡ ${ad}: no firewall, the EMP wasn't used.`)
  return t(`⚡ ${ad}: güvenlik duvarı yandı!`, `⚡ ${ad}: firewall fried!`)
}
