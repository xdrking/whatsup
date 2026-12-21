// Suly Mahlukatı: her grupta her birinden tek tane olan NFT koleksiyonu. `no` veritabanına yazılır:
// sıra değiştirilmez, yeni mahluk sona eklenir. Görsel `no`'dan türetilir (lib/nftResim.js), saklanmaz.
import { t } from './dil.js'
export const NFT_KOMISYON = 5
export const NFT_GERI_ALIM = 50

// Sıra galeride ve `.nft` listesinde görünen sıradır: en değerli önce.
// Faz 119: kasaların T6-T10'u için Destansı, Süper Efsanevi ve İlahi geldi. Mistik yine tektir (Suly) ve en değerlisidir.
export const NADIRLIK = {
  mistik: { ad: t('👑 Mistik', '👑 Mythic'), fiyat: 100000 },
  ilahi: { ad: t('🌟 İlahi', '🌟 Divine'), fiyat: 40000 },
  superefsane: { ad: t('💠 Süper Efsanevi', '💠 Super Legendary'), fiyat: 15000 },
  destansi: { ad: t('🔥 Destansı', '🔥 Epic'), fiyat: 4000 },
  sirket: { ad: t('🏢 Mavi Çip', '🏢 Blue Chip'), fiyat: 1200 },
  efsane: { ad: t('🟡 Efsane', '🟡 Legendary'), fiyat: 300 },
  nadir: { ad: t('🟣 Nadir', '🟣 Rare'), fiyat: 75 },
  siradan: { ad: t('⚪ Sıradan', '⚪ Common'), fiyat: 20 },
}

const EFSANE = ['Genesis Suly', 'Altın Kasa Bekçisi', 'Satoşi Dayı']
const NADIR = ['Lazer Göz', 'Dubai Müteahhidi', 'Holding Veliahdı', 'Gece Kuşu 03.00', 'Balina Hasan', 'Kör Nişancı', 'Siber Derviş']
const SIRADAN = [
  'Tost Bağımlısı', 'Vergi Kaçağı', 'Dolmuş Kaptanı', 'Kredi Mağduru', 'Çay Ocağı', 'Sessiz Üye', 'Son Görülme Kapalı',
  'Halısaha Yedeği', 'Apartman Yöneticisi', 'Kombi Ustası', 'Hayalet Emlakçı', 'Bozuk Para', 'Pide Kurdu', 'Excel Büyücüsü',
  'Kopya Kağıdı', 'Öğle Uykusu', 'Tek Tik', 'Mavi Tik', 'Şarjı Bitik', 'Ping 999',
]

// İkinci seri (bot sahibinin isteği): şirket NFT'leri ve tek mistik, Suly. Şirketlerin logosu çizilmez, kartta yalnızca
// borsa kodu yazar. `kod` şirketin borsa kodudur.
const YENI_SERI = [
  { ad: 'Suly', sinif: 'mistik', ozel: 'suly' },
  { ad: 'Nvidia Çip Ejderi', sinif: 'sirket', kod: 'NVDA' },
  { ad: 'Apple Elma Lordu', sinif: 'sirket', kod: 'AAPL' },
  { ad: 'Microsoft Pencere Golemi', sinif: 'sirket', kod: 'MSFT' },
  { ad: 'Google Arama Kâhini', sinif: 'sirket', kod: 'GOOGL' },
  { ad: 'Amazon Kargo Devi', sinif: 'sirket', kod: 'AMZN' },
  { ad: 'Meta Göz Bekçisi', sinif: 'sirket', kod: 'META' },
  { ad: 'Tesla Şimşek Atı', sinif: 'sirket', kod: 'TSLA' },
  { ad: 'Netflix Dizi Vampiri', sinif: 'sirket', kod: 'NFLX' },
  { ad: 'Samsung Katlanır Ninja', sinif: 'sirket', kod: 'SMSN' },
  { ad: 'Darbe Generali', sinif: 'efsane' },
  { ad: 'Reborn Ankası', sinif: 'efsane' },
  { ad: 'Kripto Dayı', sinif: 'nadir' },
  { ad: 'Borsa Kurdu', sinif: 'nadir' },
  { ad: 'Offshore Prensi', sinif: 'nadir' },
  { ad: 'Gece Yarısı Hacker', sinif: 'nadir' },
  { ad: 'Simit Avcısı', sinif: 'siradan' },
  { ad: 'Fatura Kaçağı', sinif: 'siradan' },
  { ad: 'Wi-Fi Hırsızı', sinif: 'siradan' },
  { ad: 'Kayıp Şarj Aleti', sinif: 'siradan' },
  { ad: 'Sabah Alarmı', sinif: 'siradan' },
  { ad: 'Market Poşeti', sinif: 'siradan' },
  { ad: 'Omar', sinif: 'efsane', ozel: 'omar' },
]

// Üçüncü seri (Faz 89, bot sahibinin isteği): taktik nişancı oyunlarından esinlenen silah ve teçhizat. Hiçbir oyunun
// skin adı, logosu ya da görseli kopyalanmaz; `silah` çizimin türü, `renk` desenidir (lib/nftResim.js:silahCizimi).
// Kasalardan çıkar (lib/sandik.js), markette de satılır.
const TAKTIK_SERI = [
  { ad: 'Altın Kelebek Bıçak', sinif: 'efsane', silah: 'bicak', renk: ['#ffd54a', '#b8860b'] },
  { ad: 'Kızıl Ejder Nişancı', sinif: 'efsane', silah: 'tufek', renk: ['#ff3b3b', '#7a0d0d'] },
  { ad: 'Buz Kristali Bıçak', sinif: 'nadir', silah: 'bicak', renk: ['#a6ecff', '#2f7fb5'] },
  { ad: 'Neon Taarruz Tüfeği', sinif: 'nadir', silah: 'tufek', renk: ['#39ff88', '#a646ff'] },
  { ad: 'Taktik Eldiven', sinif: 'nadir', silah: 'eldiven', renk: ['#ff9f43', '#3d2b1f'] },
  { ad: 'Kamuflaj Tabanca', sinif: 'siradan', silah: 'tabanca', renk: ['#6b8e4e', '#3b4a2a'] },
  { ad: 'Duman Bombası', sinif: 'siradan', silah: 'bomba', renk: ['#c9d1d9', '#5b6470'] },
  { ad: 'Bomba Kurucu', sinif: 'siradan', silah: 'bomba', renk: ['#ff6b3d', '#4a1e10'] },
  { ad: 'Gece Görüşlü Dürbün', sinif: 'siradan', silah: 'tufek', renk: ['#2ef27a', '#0c2a18'] },
  { ad: 'Çöl Kurdu Tabanca', sinif: 'nadir', silah: 'tabanca', renk: ['#e8c47a', '#7a5a22'] },
]

// Dördüncü seri (Faz 119, bot sahibinin isteği): yeni kasaların şerefine. Yeni nadirlikler kasaların T6-T10'undan çıkar,
// alt sınıflar T1-T5'e de eklenir. Görseller öteki mahluklar gibi `no`'dan türer.
const KASA_SERI = [
  ...['Zaman Bekçisi', 'Kozmik Kasa Tanrısı', 'Altın Ejder İmparatoru', 'Sonsuzluk Anahtarı', 'Güneş Hükümdarı'].map((ad) => ({ ad, sinif: 'ilahi' })),
  ...['Kara Delik Balinası', 'Elmas Golem', 'Anka Kral', 'Galaksi Kartalı', 'Yıldız Tozu Ejderi', 'Kuantum Kedi', 'Plazma Kurt'].map((ad) => ({ ad, sinif: 'superefsane' })),
  ...['Lav Titanı', 'Buz Ejderi', 'Fırtına Şamanı', 'Gölge Samuray', 'Neon Kitsune', 'Kristal Yılan', 'Altın Grifon', 'Mor Kraken', 'Volkan Golemi'].map((ad) => ({ ad, sinif: 'destansi' })),
  ...['Kasa Kralı', 'Sandık Korsanı', 'Anahtar Ustası', 'Altın Kaz', 'Jackpot Baronu'].map((ad) => ({ ad, sinif: 'efsane' })),
  ...['Kilit Kırıcı', 'Kayıp Anahtar', 'Mor Hazine', 'Paslı Sandık', 'Zar Ustası', 'Şanslı Kedi', 'Kumarbaz Tilki', 'Gece Bekçisi'].map((ad) => ({ ad, sinif: 'nadir' })),
  ...['Karton Kutu', 'Kırık Kilit', 'Çaylak Anahtar', 'Bozuk Zar', 'Plastik Kasa', 'Kasa Fişi', 'Kağıt Taç', 'Boş Sandık'].map((ad) => ({ ad, sinif: 'siradan' })),
]

// Beşinci seri (bot sahibinin isteği): Siber Savaş güncellemesine selam, nadirlikler karışık, mistik yok.
// `siber` çizimin adıdır (lib/nftSiber.js); her birinin elle çizilmiş kendi görseli vardır.
const SIBER_SERI = [
  { ad: 'Truva Atı', sinif: 'destansi', siber: 'at' },
  { ad: 'Güvenlik Duvarı Golemi', sinif: 'efsane', siber: 'duvar' },
  { ad: 'Piksel Solucan', sinif: 'siradan', siber: 'solucan' },
  { ad: 'Ayna Kalkan', sinif: 'ilahi', siber: 'ayna' },
  { ad: 'Kilitli Kasa Canavarı', sinif: 'nadir', siber: 'kasa' },
  { ad: 'CrowdStrike Şahini', sinif: 'sirket', siber: 'sahin', kod: 'CRWD' },
  { ad: 'Hayalet Protokol', sinif: 'superefsane', siber: 'hayalet' },
  { ad: 'Şakacı Soytarı', sinif: 'siradan', siber: 'soytari' },
  { ad: 'Kripto Madenci', sinif: 'nadir', siber: 'madenci' },
  { ad: 'Siber Dedektif', sinif: 'efsane', siber: 'dedektif' },
  { ad: 'Dijital Aşı', sinif: 'siradan', siber: 'asi' },
  { ad: 'Antivirüs Muhafızı', sinif: 'destansi', siber: 'muhafiz' },
  { ad: 'Tapu Korsanı', sinif: 'nadir', siber: 'tapu' },
  { ad: 'Tuzak Banka', sinif: 'efsane', siber: 'banka' },
  { ad: 'Sıfır Gün Ejderi', sinif: 'superefsane', siber: 'ejder' },
  { ad: 'Palo Alto Duvar Ustası', sinif: 'sirket', siber: 'usta', kod: 'PANW' },
  { ad: 'Karantina Kavanozu', sinif: 'siradan', siber: 'kavanoz' },
  { ad: 'VPN Tüneli', sinif: 'nadir', siber: 'tunel' },
  { ad: 'Ana Sunucu Tanrısı', sinif: 'ilahi', siber: 'sunucu' },
  { ad: 'Robot Ağı Kraliçesi', sinif: 'destansi', siber: 'kralice' },
]

// İngilizce kurulumda gösterilen adlar; `no` sırası değişmez.
const EN_ADLAR = {
  'Altın Kasa Bekçisi': 'Golden Vault Keeper',
  'Satoşi Dayı': 'Uncle Satoshi',
  'Lazer Göz': 'Laser Eyes',
  'Dubai Müteahhidi': 'Dubai Contractor',
  'Holding Veliahdı': 'Conglomerate Heir',
  'Gece Kuşu 03.00': 'Night Owl 3 AM',
  'Balina Hasan': 'Whale Hasan',
  'Kör Nişancı': 'Blind Sniper',
  'Siber Derviş': 'Cyber Dervish',
  'Tost Bağımlısı': 'Toastie Addict',
  'Vergi Kaçağı': 'Tax Dodger',
  'Dolmuş Kaptanı': 'Minibus Captain',
  'Kredi Mağduru': 'Loan Victim',
  'Çay Ocağı': 'Tea Stall',
  'Sessiz Üye': 'Silent Member',
  'Son Görülme Kapalı': 'Last Seen Hidden',
  'Halısaha Yedeği': 'Five-a-side Sub',
  'Apartman Yöneticisi': 'Building Manager',
  'Kombi Ustası': 'Boiler Fixer',
  'Hayalet Emlakçı': 'Ghost Realtor',
  'Bozuk Para': 'Loose Change',
  'Pide Kurdu': 'Pide Fiend',
  'Excel Büyücüsü': 'Excel Wizard',
  'Kopya Kağıdı': 'Cheat Sheet',
  'Öğle Uykusu': 'Afternoon Nap',
  'Tek Tik': 'Single Tick',
  'Mavi Tik': 'Blue Tick',
  'Şarjı Bitik': 'Battery Dead',
  'Nvidia Çip Ejderi': 'Nvidia Chip Dragon',
  'Apple Elma Lordu': 'Apple Fruit Lord',
  'Microsoft Pencere Golemi': 'Microsoft Window Golem',
  'Google Arama Kâhini': 'Google Search Oracle',
  'Amazon Kargo Devi': 'Amazon Cargo Giant',
  'Meta Göz Bekçisi': 'Meta Eye Warden',
  'Tesla Şimşek Atı': 'Tesla Lightning Horse',
  'Netflix Dizi Vampiri': 'Netflix Binge Vampire',
  'Samsung Katlanır Ninja': 'Samsung Folding Ninja',
  'Darbe Generali': 'Coup General',
  'Reborn Ankası': 'Reborn Phoenix',
  'Kripto Dayı': 'Crypto Uncle',
  'Borsa Kurdu': 'Market Wolf',
  'Offshore Prensi': 'Offshore Prince',
  'Gece Yarısı Hacker': 'Midnight Hacker',
  'Simit Avcısı': 'Bagel Hunter',
  'Fatura Kaçağı': 'Bill Dodger',
  'Wi-Fi Hırsızı': 'Wi-Fi Thief',
  'Kayıp Şarj Aleti': 'Lost Charger',
  'Sabah Alarmı': 'Morning Alarm',
  'Market Poşeti': 'Grocery Bag',
  'Altın Kelebek Bıçak': 'Golden Butterfly Knife',
  'Kızıl Ejder Nişancı': 'Crimson Dragon Sniper',
  'Buz Kristali Bıçak': 'Ice Crystal Knife',
  'Neon Taarruz Tüfeği': 'Neon Assault Rifle',
  'Taktik Eldiven': 'Tactical Gloves',
  'Kamuflaj Tabanca': 'Camo Pistol',
  'Duman Bombası': 'Smoke Grenade',
  'Bomba Kurucu': 'Bomb Planter',
  'Gece Görüşlü Dürbün': 'Night Vision Scope',
  'Çöl Kurdu Tabanca': 'Desert Wolf Pistol',
  'Zaman Bekçisi': 'Time Keeper',
  'Kozmik Kasa Tanrısı': 'Cosmic Case God',
  'Altın Ejder İmparatoru': 'Golden Dragon Emperor',
  'Sonsuzluk Anahtarı': 'Key of Infinity',
  'Güneş Hükümdarı': 'Sun Sovereign',
  'Kara Delik Balinası': 'Black Hole Whale',
  'Elmas Golem': 'Diamond Golem',
  'Anka Kral': 'Phoenix King',
  'Galaksi Kartalı': 'Galaxy Eagle',
  'Yıldız Tozu Ejderi': 'Stardust Dragon',
  'Kuantum Kedi': 'Quantum Cat',
  'Plazma Kurt': 'Plasma Wolf',
  'Lav Titanı': 'Lava Titan',
  'Buz Ejderi': 'Ice Dragon',
  'Fırtına Şamanı': 'Storm Shaman',
  'Gölge Samuray': 'Shadow Samurai',
  'Neon Kitsune': 'Neon Kitsune',
  'Kristal Yılan': 'Crystal Serpent',
  'Altın Grifon': 'Golden Griffin',
  'Mor Kraken': 'Purple Kraken',
  'Volkan Golemi': 'Volcano Golem',
  'Kasa Kralı': 'Case King',
  'Sandık Korsanı': 'Chest Pirate',
  'Anahtar Ustası': 'Key Master',
  'Altın Kaz': 'Golden Goose',
  'Jackpot Baronu': 'Jackpot Baron',
  'Kilit Kırıcı': 'Lock Breaker',
  'Kayıp Anahtar': 'Lost Key',
  'Mor Hazine': 'Purple Treasure',
  'Paslı Sandık': 'Rusty Chest',
  'Zar Ustası': 'Dice Master',
  'Şanslı Kedi': 'Lucky Cat',
  'Kumarbaz Tilki': 'Gambler Fox',
  'Gece Bekçisi': 'Night Watchman',
  'Karton Kutu': 'Cardboard Box',
  'Kırık Kilit': 'Broken Lock',
  'Çaylak Anahtar': 'Rookie Key',
  'Bozuk Zar': 'Broken Die',
  'Plastik Kasa': 'Plastic Case',
  'Kasa Fişi': 'Case Receipt',
  'Kağıt Taç': 'Paper Crown',
  'Boş Sandık': 'Empty Chest',
  'Truva Atı': 'Trojan Horse',
  'Güvenlik Duvarı Golemi': 'Firewall Golem',
  'Piksel Solucan': 'Pixel Worm',
  'Ayna Kalkan': 'Mirror Shield',
  'Kilitli Kasa Canavarı': 'Locked Safe Monster',
  'CrowdStrike Şahini': 'CrowdStrike Falcon',
  'Hayalet Protokol': 'Ghost Protocol',
  'Şakacı Soytarı': 'Prankster Jester',
  'Kripto Madenci': 'Crypto Miner',
  'Siber Dedektif': 'Cyber Detective',
  'Dijital Aşı': 'Digital Vaccine',
  'Antivirüs Muhafızı': 'Antivirus Guardian',
  'Tapu Korsanı': 'Deed Pirate',
  'Tuzak Banka': 'Trap Bank',
  'Sıfır Gün Ejderi': 'Zero-Day Dragon',
  'Palo Alto Duvar Ustası': 'Palo Alto Wall Builder',
  'Karantina Kavanozu': 'Quarantine Jar',
  'VPN Tüneli': 'VPN Tunnel',
  'Ana Sunucu Tanrısı': 'Mainframe God',
  'Robot Ağı Kraliçesi': 'Robot Network Queen',
}

export const NFTLER = [
  ...EFSANE.map((ad) => ({ ad, sinif: 'efsane' })),
  ...NADIR.map((ad) => ({ ad, sinif: 'nadir' })),
  ...SIRADAN.map((ad) => ({ ad, sinif: 'siradan' })),
  ...YENI_SERI,
  ...TAKTIK_SERI,
  ...KASA_SERI,
  ...SIBER_SERI,
].map((n, i) => ({ no: i + 1, fiyat: NADIRLIK[n.sinif].fiyat, ...n, ad: t(n.ad, EN_ADLAR[n.ad] ?? n.ad) }))

export const nftBul = (no) => NFTLER[Number(no) - 1] ?? null

/**
 * Markete geri satış (Suly): markete ödenenin yarısı. Anlık fiyata bağlanmaz, yoksa ucuzken alıp pahalıyken
 * bozan Suly basardı. `alis` 0 ise (fiyatlar sabitken ya da kutudan gelen) taban fiyat sayılır.
 */
export const nftGeriAlim = (satir) => ((satir.alis || nftBul(satir.no)?.fiyat || 0) * NFT_GERI_ALIM) / 100

/** Komisyon yukarı yuvarlanır. */
export const nftKomisyonu = (birim) => Math.ceil((birim * NFT_KOMISYON) / 100)
