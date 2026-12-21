import { t } from './dil.js'

const saat = 3_600_000
// Denge denemesi için tabanlar. Piyasada mevcut grup fiyat katı uygulanır.
export const SIBER = {
  form: saat,
  bekleme: 6 * saat,
  ekonomik: 2,
  asi: 2,
  aralik: saat,
  onay: 120_000,
  minFidye: 1,
  maxFidye: 125,
  tarama: 24 * saat,
  kontrol: 60_000,
}
const virus = t('Virüsler', 'Viruses')
const savunma = t('Savunma', 'Defense')
export const SIBER_URUNLER = [
  [
    'hayalet',
    t('👻 Hayalet Virüs', '👻 Ghost Virus'),
    160,
    12,
    5,
    12,
    t('Saatlik banka payı, bakiye gizlenir', 'Hourly bank share, hides balance'),
  ],
  [
    'kriptofidye',
    t('🔒 Kripto-Fidye Virüsü', '🔒 Crypto Ransom'),
    35,
    48,
    10,
    1,
    t('Banka kilidi, sabit Suly fidyesi', 'Bank lock, fixed Suly ransom'),
  ],
  ['solucan', t('🐛 Solucan Virüsü', '🐛 Worm'), 50, 3, 3, 4, t('Banka payı, her saat yeni hedef', 'Bank share, new target each hour')],
  [
    'truva',
    t('🎰 Kumar Truva Atı', '🎰 Casino Trojan'),
    180,
    24,
    50,
    5,
    t('Pozitif net kumar kârından pay', 'Share of positive net gambling profit'),
  ],
  ['madenci', t('🪙 Kripto Madenci', '🪙 Crypto Miner'), 45, 12, 100, 0, t('Yeni pozitif faiz', 'New positive interest')],
  ['tapuvirusu', t('🏚️ Tapu Virüsü', '🏚️ Property Virus'), 220, 24, 100, 0, t('Yeni kira geliri', 'New rent income')],
  ['sakavirusu', t('🤡 Şaka Virüsü', '🤡 Clown Virus'), 8, 6, 0, 0, t('Geçici oyun adı', 'Temporary game name')],
  [
    'antivirus',
    t('🧴 Antivirüs', '🧴 Antivirus'),
    60,
    24,
    0,
    0,
    t('Tüm virüsleri temizle veya korun', 'Clean all viruses or prevent infection'),
    savunma,
  ],
  [
    'ayna',
    t('🪞 Ayna Kalkanı', '🪞 Mirror Shield'),
    25,
    24,
    40,
    1,
    t('İlk uygun virüsü yansıtma şansı', 'Chance to reflect first eligible virus'),
    savunma,
  ],
  ['honeypot', t('🍯 Tuzak Banka', '🍯 Honeypot'), 30, 24, 0, 1, t('İlk banka virüsüne tuzak', 'Trap the first bank virus'), savunma],
  [
    'dedektif',
    t('🕵️ Dedektif', '🕵️ Detective'),
    12,
    24,
    70,
    1,
    t('Geçmiş saldırıları araştır, VPN izi gizler', 'Investigate past attacks, VPN hides identity'),
    t('İstihbarat', 'Intelligence'),
  ],
  ['asi', t('💉 Aşı', '💉 Vaccine'), 35, 72, 0, 0, t('Seçilen virüse bağışıklık', 'Immunity to chosen virus'), savunma],
].map(([kod, ad, fiyat, sure, oran, hak, aciklama, kategori = virus]) => ({
  kod,
  ad,
  fiyat,
  ms: sure * saat,
  oran,
  hak,
  kategori,
  tur: kategori === virus ? 'virus' : 'savunma',
  not: [
    aciklama,
    sure + t(' saat', ' hours'),
    oran && '%' + oran,
    hak && '×' + hak,
    kategori === virus &&
      t('Savunmasız hedefte kesin · Duvar, antivirüs, aşı, ayna', 'Guaranteed if undefended · Firewall, antivirus, vaccine, mirror'),
    bankaVirusu(kod) && t('Tuzak Banka', 'Honeypot'),
    kod === 'asi' && t('En fazla ' + SIBER.asi + ' tür', 'Up to ' + SIBER.asi + ' types'),
    kod === 'kriptofidye' && SIBER.minFidye + '–' + SIBER.maxFidye + ' Suly',
    kod === 'tapuvirusu' && t('Mülk gerekir', 'Requires property'),
    kod === 'solucan' && t('Ayna yalnız ilk hedefte', 'Mirror on first target only'),
  ]
    .filter(Boolean)
    .join(' · '),
}))
export const siberUrun = (kod) => SIBER_URUNLER.find((x) => x.kod === kod)
export function bankaVirusu(kod) {
  return ['hayalet', 'kriptofidye', 'madenci', 'solucan'].includes(kod)
}
export function uyumsuz(kod, mevcut, fidye) {
  if (mevcut.includes(kod)) return true
  if (kod === 'sakavirusu') return false
  if (mevcut.filter((x) => x !== 'sakavirusu').length >= SIBER.ekonomik) return true
  return bankaVirusu(kod) && (fidye || mevcut.some(bankaVirusu))
}
