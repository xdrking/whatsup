// Sisli Liman (Faz 107): panelde oynanan gizli rol oyunu. Kurallar saftır, rastgelelik dışarıdan verilir;
// durum ve zamanlayıcılar panel/liman.js'tedir. Tema ve roller özgündür (bot sahibinin isteği: vampir
// köylü WhatsApp'ta sorun çıkarıyordu, panelde telefon, tablet ve bilgisayardan oynansın).
import { randomInt } from 'node:crypto'
import { t } from './dil.js'

export const MIN_OYUNCU = 4
export const MAX_OYUNCU = 15

// Takım: 'liman' (halk), 'kacakci', 'meczup' (tek başına).
export const ROLLER = {
  kacakci: { emoji: '🗡️', ad: t('Kaçakçı', 'Smuggler'), takim: 'kacakci', gece: 'oldur',
    aciklama: t('Gece başka kaçakçılarla anlaşıp birini sise gömersiniz. Limanı ele geçirin.', 'At night you and the other smugglers pick someone to vanish into the fog. Take over the harbor.') },
  bekci: { emoji: '🔦', ad: t('Fener Bekçisi', 'Lighthouse Keeper'), takim: 'liman', gece: 'bak',
    aciklama: t('Gece fenerini birine çevirirsin, kaçakçı olup olmadığını öğrenirsin.', 'At night you shine your light on someone and learn whether they are a smuggler.') },
  hekim: { emoji: '⚕️', ad: t('Gemi Hekimi', 'Ship Doctor'), takim: 'liman', gece: 'koru',
    aciklama: t('Gece birini korursun, o gece saldırıya uğrarsa kurtulur. Kendini yalnızca bir kez koruyabilirsin.', 'At night you guard someone; if they are attacked they survive. You can guard yourself only once.') },
  meczup: { emoji: '🎭', ad: t('Meczup', 'Drifter'), takim: 'meczup', gece: null,
    aciklama: t('Kimsenin tarafında değilsin. Gündüz oylamasında asılırsan sen kazanırsın.', 'You are on nobody\'s side. If the town hangs you in a day vote, you win.') },
  halk: { emoji: '⚓', ad: t('Liman Halkı', 'Dockworker'), takim: 'liman', gece: null,
    aciklama: t('Gücün sesin ve oyun. Gündüz konuşup kaçakçıları bulun ve asın.', 'Your power is your voice and your vote. Talk by day, find the smugglers and hang them.') },
}

export const rolAdi = (rol) => `${ROLLER[rol].emoji} ${ROLLER[rol].ad}`
export const takimi = (rol) => ROLLER[rol].takim

/** Oyuncu sayısına göre roller: kaçakçı 4-6'da 1, 7-10'da 2, 11+'da 3; meczup 7+. */
export function rolListesi(n) {
  const kacakci = n >= 11 ? 3 : n >= 7 ? 2 : 1
  const roller = [...Array(kacakci).fill('kacakci'), 'bekci', 'hekim']
  if (n >= 7) roller.push('meczup')
  while (roller.length < n) roller.push('halk')
  return roller
}

/** Rolleri karıştırır (Fisher-Yates). */
export function rolDagit(n, rnd = randomInt) {
  const roller = rolListesi(n)
  for (let i = roller.length - 1; i > 0; i -= 1) {
    const j = rnd(i + 1)
    ;[roller[i], roller[j]] = [roller[j], roller[i]]
  }
  return roller
}

/** Oy sayımı: { hedef: adet }. 'pas' de sayılır. */
export function oySay(oylar) {
  const sayim = {}
  for (const hedef of oylar.values()) sayim[hedef] = (sayim[hedef] ?? 0) + 1
  return sayim
}

/**
 * Gündüz kararı: tek başına en çok oyu alan asılır. Beraberlikte ya da pas en çoksa kimse asılmaz:
 * rastgele asmak masumu zarla öldürmek olurdu.
 * @returns {string | null}
 */
export function gunduzKarari(oylar) {
  const sayim = Object.entries(oySay(oylar)).sort((a, b) => b[1] - a[1])
  if (!sayim.length) return null
  if (sayim.length > 1 && sayim[0][1] === sayim[1][1]) return null
  return sayim[0][0] === 'pas' ? null : sayim[0][0]
}

/**
 * Gece sonucu. Kaçakçıların oyu bölünürse en çok oy alanlardan biri çekilir; hiç oy yoksa kimse ölmez.
 * @returns {{ hedef: string | null, kurtuldu: boolean }}
 */
export function geceSonucu({ kacakciOylari, korunan }, rnd = randomInt) {
  const sayim = Object.entries(oySay(kacakciOylari))
  if (!sayim.length) return { hedef: null, kurtuldu: false }
  const enCok = Math.max(...sayim.map(([, n]) => n))
  const adaylar = sayim.filter(([, n]) => n === enCok).map(([j]) => j)
  const hedef = adaylar[rnd(adaylar.length)]
  return hedef === korunan ? { hedef, kurtuldu: true } : { hedef, kurtuldu: false }
}

/**
 * Kazanan takım: kaçakçı kalmazsa liman; kaçakçılar öteki canlılara yetişirse kaçakçılar. Meczup sayıya girer:
 * kaçakçılarla birlikte oy vermez ama hayatta olduğu sürece kaçakçıların önünde bir kişidir.
 * @returns {'liman' | 'kacakci' | null}
 */
export function kazanan(oyuncular) {
  const canli = oyuncular.filter((o) => o.canli)
  const kacakci = canli.filter((o) => o.rol === 'kacakci').length
  if (!kacakci) return 'liman'
  if (kacakci >= canli.length - kacakci) return 'kacakci'
  return null
}

/** Ödül tabanı (oyunOdulu'na verilir, kurla büyür). */
export const ODUL = { liman: 120, kacakci: 200, meczup: 250 }
