// .meslek ve .çalış kuralları. Saf; yazma lib/stats.js'tedir.
import { trLower } from './turkishWords.js'
import { EN, t } from './dil.js'

export const CALISMA_DAKIKASI = 30
export const MESLEK_DEGISIM_SAATI = 24
export const EVLI_MAAS_YUZDESI = 20
/** İstifa edenin satırına yazılır; hiçbir mesleğin kodu değildir, değişim beklemesi satırda kalsın diye vardır. */
export const ISSIZ = 'issiz'

// `kod` veritabanına yazılır, değiştirilmez. `min` ve `max` maaşın coin kurundaki
// on binde payıdır: kur büyüdükçe maaş da büyür. Sıra ve ortalamalar gerçek hayattaki
// kazanca göredir (bot sahibinin kararı), riskli mesleklerde maaş daha çok oynar.
// `kariyerSaati` olan meslek o kadar saat sonra biter, aynı kişi bir daha seçemez.
const MESLEK_LISTESI = [
  { kod: 'garson', adlar: ['garson', 'waiter'], ad: t('🍽️ Garson', '🍽️ Waiter'), min: 450, max: 550, is: t('masalara koştun', 'waited tables') },
  { kod: 'kurye', adlar: ['kurye', 'courier'], ad: t('🛵 Kurye', '🛵 Courier'), min: 400, max: 700, is: t('paket dağıttın', 'delivered packages') },
  { kod: 'ciftci', adlar: ['çiftçi', 'ciftci', 'farmer'], ad: t('🌾 Çiftçi', '🌾 Farmer'), min: 300, max: 900, is: t('tarlada çalıştın', 'worked the fields') },
  { kod: 'berber', adlar: ['berber', 'barber'], ad: t('💈 Berber', '💈 Barber'), min: 500, max: 900, is: t('saç kestin', 'cut hair') },
  { kod: 'sofor', adlar: ['şoför', 'sofor', 'driver'], ad: t('🚌 Şoför', '🚌 Driver'), min: 650, max: 850, is: t('direksiyon salladın', 'drove all day') },
  { kod: 'asci', adlar: ['aşçı', 'asci', 'cook'], ad: t('👨‍🍳 Aşçı', '👨‍🍳 Cook'), min: 600, max: 1000, is: t('ocak başında terledin', 'sweated at the stove') },
  { kod: 'ogretmen', adlar: ['öğretmen', 'ogretmen', 'teacher'], ad: t('📚 Öğretmen', '📚 Teacher'), min: 900, max: 1100, is: t('ders anlattın', 'taught a class') },
  { kod: 'hemsire', adlar: ['hemşire', 'hemsire', 'nurse'], ad: t('🩺 Hemşire', '🩺 Nurse'), min: 1000, max: 1300, is: t('nöbet tuttun', 'pulled a shift') },
  { kod: 'polis', adlar: ['polis', 'police'], ad: t('👮 Polis', '👮 Police officer'), min: 1000, max: 1300, is: t('devriye attın', 'went on patrol') },
  { kod: 'sanatci', adlar: ['sanatçı', 'sanatci', 'artist'], ad: t('🎸 Sanatçı', '🎸 Artist'), min: 0, max: 3000, is: t('sahneye çıktın', 'went on stage') },
  { kod: 'muhendis', adlar: ['mühendis', 'muhendis', 'engineer'], ad: t('🏗️ Mühendis', '🏗️ Engineer'), min: 1500, max: 2100, is: t('proje çizdin', 'drew up a project') },
  { kod: 'yazilimci', adlar: ['yazılımcı', 'yazilimci', 'developer'], ad: t('💻 Yazılımcı', '💻 Developer'), min: 1500, max: 3000, is: t('bug kovaladın', 'chased bugs') },
  { kod: 'avukat', adlar: ['avukat', 'lawyer'], ad: t('⚖️ Avukat', '⚖️ Lawyer'), min: 1000, max: 4000, is: t('dava kazandın', 'won a case') },
  { kod: 'doktor', adlar: ['doktor', 'doctor'], ad: t('🥼 Doktor', '🥼 Doctor'), min: 2500, max: 3500, is: t('hasta baktın', 'saw patients') },
  { kod: 'pilot', adlar: ['pilot'], ad: t('✈️ Pilot', '✈️ Pilot'), min: 3500, max: 4500, is: t('uçak indirdin', 'landed a plane') },
  { kod: 'futbolcu', adlar: ['futbolcu', 'footballer'], ad: t('⚽ Futbolcu', '⚽ Footballer'), min: 0, max: 20000, is: t('maça çıktın', 'played a match'), kariyerSaati: 24 },
]

// İngilizce kurulumda İngilizce adı (listenin sonundaki) öne alınır: mesajlar adlar[0]'ı yazar.
export const MESLEKLER = EN ? MESLEK_LISTESI.map((m) => ({ ...m, adlar: [m.adlar.at(-1), ...m.adlar.slice(0, -1)] })) : MESLEK_LISTESI

export function meslekBul(metin) {
  const aranan = trLower(metin || '')
  return MESLEKLER.find((m) => m.adlar.includes(aranan)) ?? null
}

export function meslekKoduyla(kod) {
  return MESLEKLER.find((m) => m.kod === kod) ?? null
}

/** `rnd(min, max)` üst sınır hariç tam sayı verir; testte dışarıdan gelir. */
export function maasHesapla(kur, meslek, rnd) {
  return Math.floor((kur * rnd(meslek.min, meslek.max + 1)) / 10_000)
}
