// .görev tanımları ve günün görevlerinin seçimi. Saf; yazma lib/stats.js'tedir.
import { fnv1a } from './hash.js'
import { t } from './dil.js'

export const GUNLUK_GOREV = 3

// `anahtar`, lib/stats.js'te ilerletilen sayacın adıdır.
// `odul` tabandır, oyun ödülleri gibi kurun kareköküyle XP'ye çevrilir (`oyunOlcegi`); sezon puanı taban kalır.
export const GOREVLER = [
  { anahtar: 'mesaj', hedef: 20, odul: 80, etiket: t('20 mesaj yaz', 'Write 20 messages') },
  { anahtar: 'oyun', hedef: 3, odul: 150, etiket: t('Oyunlardan 3 kez XP kazan', 'Win XP from games 3 times') },
  { anahtar: 'kumar', hedef: 5, odul: 120, etiket: t('5 kez kumar oyna', 'Gamble 5 times') },
  { anahtar: 'cark', hedef: 1, odul: 60, etiket: t('Çarkı çevir', 'Spin the wheel') },
  { anahtar: 'soygun', hedef: 1, odul: 100, etiket: t('1 soygun dene', 'Try 1 robbery') },
]

/** Görevler güne göre döner; aynı gün gruptaki herkese aynı görevler çıkar. */
export function gununGorevleri(gun) {
  const bas = fnv1a(gun) % GOREVLER.length
  return Array.from({ length: GUNLUK_GOREV }, (_, i) => GOREVLER[(bas + i) % GOREVLER.length])
}
