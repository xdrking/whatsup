// .borsa: uydurma hisseler. Saf; yazma lib/stats.js'tedir.
import { randomInt } from 'node:crypto'
import { fnv1a } from './hash.js'
import { t } from './dil.js'

export const SAAT_MS = 60 * 60 * 1000
// Her adım gerçek borsada bir işlem günü kadar serttir: eğlencesi bu, sakin fiyat sıkıcı.
export const ADIM_MS = 15 * 60 * 1000
export const BASLANGIC_FIYATI = 100
export const IFLAS_FIYATI = 5
export const KOMISYON_YUZDESI = 2
// Kimse bakmazsa fiyat durur; dönüşte en çok 48 saatlik adım işlenir.
export const AZAMI_ADIM = 48 * 4
export const SAATTEKI_ADIM = SAAT_MS / ADIM_MS
export const GECMIS_SAATI = 30 * 24

// Piyasanın havası 6 saatte bir değişir. Yönü değil yalnızca sertliği belirler.
const HAVA_ADIMI = 24
export const HAVALAR = [
  { ad: t('😴 Sakin', '😴 Calm'), carpan: 0.5 },
  { ad: '🌤️ Normal', carpan: 1 },
  { ad: t('🌪️ Fırtınalı', '🌪️ Stormy'), carpan: 2 },
]

// Adım başına oynaklığın kaçta kaçı: hisseye özel salınım ve ortak piyasa hareketi.
const SALINIM_ORANI = 0.35
const PIYASA_ORANI = 0.2
// Her adımda 1/30 şansla haber çıkar, fiyat oynaklığın 1,5 katı kadar sıçrar.
const HABER_SIKLIGI = 30
const HABER_ORANI = 1.5
export const HABER_OMRU = 24 * 4

const COZUNURLUK = 1000

// `oynaklik`: hissenin sertliği, yüzde olarak. Yükseltilirse batma sıklığı hızla artar
// (şu an roket yaklaşık 2 günde, kedi 4 günde, simit 11 günde bir batar).
export const HISSELER = [
  { kod: 'muz', ad: t('🍌 Muz Holding', '🍌 Banana Holding'), oynaklik: 8, iyi: t('Muz ihracatında rekor', 'Record banana exports'), kotu: t('Muz depolarında çürüme', 'Bananas rotting in the warehouses') },
  { kod: 'cay', ad: t('🫖 Çay Ocağı', '🫖 Tea House'), oynaklik: 12, iyi: t('Çay Ocağı şube açtı', 'Tea House opened a new branch'), kotu: t('Çay Ocağı\'nda şeker krizi', 'Sugar crisis at Tea House') },
  { kod: 'simit', ad: t('🥯 Simit A.Ş.', '🥯 Bagel Inc.'), oynaklik: 20, iyi: t('Simit A.Ş. susamı ucuza kapattı', 'Bagel Inc. got sesame on the cheap'), kotu: t('Simit A.Ş.\'de fırın arızası', 'Oven breakdown at Bagel Inc.') },
  { kod: 'kedi', ad: t('🐈 Kedi Kripto', '🐈 Cat Crypto'), oynaklik: 30, iyi: t('Kedi Kripto viral oldu', 'Cat Crypto went viral'), kotu: t('Kedi Kripto\'nun cüzdanı kedi tarafından silindi', 'Cat Crypto\'s wallet was deleted by a cat') },
  { kod: 'roket', ad: t('🚀 Roket Teknoloji', '🚀 Rocket Tech'), oynaklik: 45, iyi: t('Roket yörüngeye oturdu', 'The rocket reached orbit'), kotu: t('Roket rampada patladı', 'The rocket exploded on the pad') },
]

/** -1 ile 1 arasında simetrik sayı. */
function rastgele(rnd) {
  return (rnd(2 * COZUNURLUK + 1) - COZUNURLUK) / COZUNURLUK
}

/** Sohbetin o adımdaki havası. Hash'le çıkar, ayrıca saklanmaz. */
export function piyasaHavasi(chatJid, adim) {
  const n = fnv1a(`${chatJid}|${Math.floor(adim / HAVA_ADIMI)}`) % 10
  return HAVALAR[n < 3 ? 0 : n < 8 ? 1 : 2]
}

/** Bütün hisseleri aynı yöne iten ortak hareket; adım başına bir kez çekilir. */
export function piyasaAdimi(rnd = randomInt) {
  return rastgele(rnd)
}

/**
 * Bir adım. Gerçekçiliği hava, ortak piyasa hareketi ve haber sıçramaları verir;
 * üçü de yönsüzdür, yani fiyatın beklenen değeri aynı kalır ve komisyondan sonra
 * alım satım ortalamada kaybettirir. Fiyat bir ortalamaya dönseydi ya da trendi
 * sürseydi "düşükte al, yüksekte sat" XP basardı. Taban fiyat da aynı açığı
 * açardı, bu yüzden hisse tabanda durmaz, batar.
 *
 * @returns {{ fiyat: number, haber: string | null }}
 */
export function fiyatAdimi(fiyat, hisse, { carpan, piyasa }, rnd = randomInt) {
  const hareket = (SALINIM_ORANI * rastgele(rnd) + PIYASA_ORANI * piyasa) * carpan * hisse.oynaklik
  let yeni = fiyat * (1 + hareket / 100)
  let haber = null

  if (rnd(HABER_SIKLIGI) === 0) {
    const iyi = rnd(2) === 1
    yeni *= 1 + ((iyi ? 1 : -1) * HABER_ORANI * hisse.oynaklik) / 100
    haber = iyi ? hisse.iyi : hisse.kotu
  }

  return { fiyat: yeni, haber }
}

export function komisyon(miktar) {
  return Math.ceil((miktar * KOMISYON_YUZDESI) / 100)
}

// İngilizce adla da bulunur; kod veritabanına yazıldığı için Türkçe kalır.
const HISSE_EN = { banana: 'muz', tea: 'cay', bagel: 'simit', cat: 'kedi', rocket: 'roket' }
const EN_KOD = Object.fromEntries(Object.entries(HISSE_EN).map(([en, kod]) => [kod, en]))
/** Ekranda yazılan kod: İngilizce kurulumda İngilizce ad. */
export const hisseKodu = (kod) => t(kod, EN_KOD[kod] ?? kod)

export function hisseBul(arg) {
  const ham = String(arg || '').toLocaleLowerCase('tr').replace('ç', 'c')
  const kod = HISSE_EN[ham] ?? ham
  return HISSELER.find((h) => h.kod === kod) ?? null
}
