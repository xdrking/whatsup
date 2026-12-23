// Tombala ve Bom'da masaya oturmanın ortak kapısı: WhatsApp ve panel aynı denetimlerden ve aynı metinlerden geçer.
import { kumarEngeli, miktarCoz } from './kumar.js'
import { cuzdan } from './ortakTur.js'
import { binlik } from './sayi.js'
import { kumarYasagi } from './stats.js'
import { t } from './dil.js'

/**
 * @param {{ katil: Function, fiyatArg: string, adet?: number, kaynak: 'wa' | 'panel' }} p `fiyatArg` boşsa açık masaya katılır
 * @returns {{ hata: string } | { acti: boolean, fiyat: number, baslangic: number, kisi: number, bilet: object }}
 */
export function masayaOtur({ katil, chatJid, userJid, fiyatArg = '', adet = 1, kaynak, now = Date.now() }) {
  const xp = cuzdan(chatJid, userJid)
  // Panelde kumar yasağı yoktur (Faz 60), 500 XP şartı vardır.
  const engel = kumarEngeli(xp, kaynak === 'wa' ? kumarYasagi(chatJid, userJid) : 0)
  if (engel) return { hata: engel }
  const cozum = fiyatArg ? miktarCoz(fiyatArg, xp) : { miktar: 0 }
  if (cozum.hata) return cozum
  const s = katil({ chatJid, userJid, fiyat: cozum.miktar, adet, kaynak, now })
  if (!s) return { hata: t('Masa şu an kapalı, sonra dene.', 'The table is closed right now, try later.') }
  if (s.yok) return { hata: t('Açık masa yok. Miktar yazıp sen aç.', 'There is no open table. Open one by typing an amount.') }
  if (s.basladi) return { hata: t('Oyun başladı, bitince yeni masaya otur.', 'The game has started, join the next table.') }
  if (s.farkli) return { hata: t(`Açık masa var, ücreti ${binlik(s.fiyat)} XP. Katılmak için \`katıl\` yaz.`, `A table is already open at ${binlik(s.fiyat)} XP. Type \`join\` to join it.`) }
  if (s.dolu) return { hata: t('Masa dolu.', 'The table is full.') }
  if (s.sinir) return { hata: s.sinir === 1 ? t('Zaten masadasın.', 'You are already at the table.') : t(`Kişi başı en çok ${s.sinir} kart alınır.`, `The limit is ${s.sinir} cards per person.`) }
  if (s.yetersiz) return { hata: t(`O kadar XP'n yok: ${binlik(s.fiyat * adet)} XP gerekiyor, cüzdanında ${binlik(s.xp)} XP var.`, `You don't have that much XP: you need ${binlik(s.fiyat * adet)} XP and have ${binlik(s.xp)} XP.`) }
  return s
}

export const KATIL = new Set(['katıl', 'katil', 'gir', 'otur', 'join', 'in'])
export const BASLAT = new Set(['başlat', 'baslat', 'başla', 'basla', 'start'])
export const saniye = (ms) => Math.max(1, Math.ceil(ms / 1000))

/** "Başlat" isteğinin yanıtı. */
export const baslatMetni = (s) => ({
  oldu: t('Son çağrı: 5 saniye sonra başlıyor!', 'Last call: starting in 5 seconds!'),
  az: t('Başlamak için en az 2 kişi gerekiyor.', 'At least 2 players are needed to start.'),
  yok: t('Bekleyen bir masan yok. Yalnızca masayı açan erken başlatır.', 'You have no waiting table. Only whoever opened it can start early.'),
})[s]
