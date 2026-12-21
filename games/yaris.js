import { binlik } from '../lib/sayi.js'
import { randomInt } from 'node:crypto'
import logger from '../lib/logger.js'
import { kumarOde, xpCek } from '../lib/stats.js'
import { oyunEtiketi } from '../lib/target.js'
import { getGame, startGame } from './gameManager.js'
import { t } from '../lib/dil.js'

export const BAHIS_SURESI_MS = 60_000
// Oran adil oranın %96'sıdır: kim hangi ata basarsa bassın beklenen dönüş aynı.
const DONUS = 0.96
const PIST = 12

/** `sans` yüzde olarak kazanma olasılığıdır, toplamı 100. Sıra numarası bahiste kullanılır. */
export const ATLAR = [
  { ad: 'Gülbatur', sans: 35 },
  { ad: t('Karayel', 'Northwind'), sans: 25 },
  { ad: t('Şimşek', 'Lightning'), sans: 20 },
  { ad: 'Tosun', sans: 12 },
  { ad: t('Kara Kartal', 'Black Eagle'), sans: 8 },
]

export const atOrani = (at) => Math.floor((DONUS * 100 * 100) / at.sans) / 100

/** @returns {number} kazanan atın dizindeki yeri. */
export function kazananSec(rnd = randomInt) {
  let r = rnd(100)
  for (let i = 0; i < ATLAR.length; i += 1) {
    if (r < ATLAR[i].sans) return i
    r -= ATLAR[i].sans
  }
  return 0
}

/** Bitiş çizgisi: kazanan sonda, diğerleri ondan geride rastgele yerlerde. */
function pist(kazanan, rnd = randomInt) {
  return ATLAR.map((at, i) => {
    const yer = i === kazanan ? PIST : 2 + rnd(PIST - 3)
    return `${i + 1}. ${'·'.repeat(yer)}🏇${'·'.repeat(PIST - yer)}🏁 ${at.ad}`
  }).join('\n')
}

export function atListesi() {
  return ATLAR.map((at, i) => `${i + 1}. ${at.ad}  •  ${atOrani(at)}x`).join('\n')
}

function bahisOzeti(state) {
  if (!state.bahisler.size) return t('Henüz bahis yok.', 'No bets yet.')
  return [...state.bahisler].map(([jid, b]) => `${oyunEtiketi(jid)}: ${binlik(b.miktar)} XP → ${ATLAR[b.at].ad}`).join('\n')
}

/** Yarışı koşturur ve ödemeleri yapar. Zaman aşımı da .oyunbitir de buraya düşer: iade yoktur. */
function kostur(state) {
  state.finished = true
  const kazanan = kazananSec()
  const oran = atOrani(ATLAR[kazanan])

  const satirlar = []
  for (const [jid, b] of state.bahisler) {
    const odeme = b.at === kazanan ? Math.floor(b.miktar * oran) : 0
    const s = kumarOde({ oyun: 'yarış', sonucId: state.sonucId, chatJid: state.chatJid, userJid: jid, bahis: b.miktar, odeme })
    if (!s) satirlar.push(t(`${oyunEtiketi(jid)}: ❌ sonuç yazılamadı`, `${oyunEtiketi(jid)}: ❌ could not record the result`))
    else if (s.fark > 0) satirlar.push(`✅ ${oyunEtiketi(jid)}: *+${binlik(s.fark)} XP*${s.kesilen ? t(` (günlük tavan, ${binlik(s.kesilen)} XP kasada kaldı)`, ` (daily cap, ${binlik(s.kesilen)} XP stayed with the house)`) : ''}${s.kasa ? t(` 🎁 ${s.kasa.ad} düştü!`, ` 🎁 ${s.kasa.ad} dropped!`) : ''}`)
    else satirlar.push(`❌ ${oyunEtiketi(jid)}: ${binlik(s.fark)} XP`)
  }

  return {
    text: [
      t('🏇 *AT YARIŞI*', '🏇 *HORSE RACE*'),
      '',
      pist(kazanan),
      '',
      t(`🏆 Kazanan: *${kazanan + 1}. ${ATLAR[kazanan].ad}* (${oran}x)`, `🏆 Winner: *${kazanan + 1}. ${ATLAR[kazanan].ad}* (${oran}x)`),
      '',
      ...satirlar,
    ].join('\n'),
    mentions: [...state.bahisler.keys()],
  }
}

/**
 * Bahsi yarışa ekler; yarış yoksa açar. Çağıran miktarı, atı ve kumar engelini denetlemiştir.
 * Başka bir oyun açıksa ya da kişi bu yarışa zaten bastıysa XP'ye dokunulmaz.
 */
export async function bahisYap({ sock, msg, from, sender, miktar, at }) {
  const yaz = (content) => sock.sendMessage(from, content, { quoted: msg })

  const mevcut = getGame(from)
  if (mevcut && mevcut.type !== 'yaris') return yaz({ text: t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.') })
  // Koşu bitti ama sonuç mesajı gönderilirken yuva hâlâ dolu: bu bahis hiç ödenmezdi.
  if (mevcut?.finished) return yaz({ text: t('🏇 Atlar koşuyor, sonuç gelince yeni yarış açabilirsin.', '🏇 The horses are running, you can open a new race when the result is in.') })
  if (mevcut?.bahisler.has(sender)) return yaz({ text: t('🏇 Bu yarışa zaten bastın.', '🏇 You already bet on this race.') })

  const cekim = xpCek({ chatJid: from, userJid: sender, miktar })
  if (!cekim) return yaz({ text: t('🏇 Hipodrom şu an kapalı, sonra dene.', '🏇 The racetrack is closed right now, try later.') })
  if (cekim.yetersiz) return yaz({ text: t(`🏇 O kadar XP'n yok. Senin XP'n: ${binlik(cekim.xp)}`, `🏇 You don\'t have that much XP. You have: ${binlik(cekim.xp)}`) })

  // getGame'den buraya kadar await yok: yarış bu arada bitip başlayamaz.
  let state = mevcut
  const yeni = !state
  if (yeni) {
    state = startGame(from, {
      type: 'yaris',
      starterJid: sender,
      // Yarış yanıtla oynanmaz, bahis komutla verilir: hiçbir yanıt bu oyuna yönlenmez.
      lastMessageId: null,
      timeoutMs: BAHIS_SURESI_MS,
      bahisler: new Map(),
      finished: false,
      onAnswer: async () => {},
      summarize: (s) => kostur(s),
      onTimeout: async () => {
        if (!state.finished) await sock.sendMessage(from, kostur(state))
      },
    })
    if (!state) {
      kumarOde({ oyun: 'yarış', chatJid: from, userJid: sender, bahis: miktar, odeme: miktar })
      return yaz({ text: t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.') })
    }
  }

  state.bahisler.set(sender, { miktar, at })
  logger.info({ from, at, miktar }, t('Yarış bahsi alındı', 'Race bet taken'))

  const kalan = Math.max(0, Math.ceil((state.expiresAt - Date.now()) / 1000))
  await yaz({
    text: [
      yeni ? t('🏇 *AT YARIŞI AÇILDI*', '🏇 *HORSE RACE OPEN*') : t('🏇 *Bahis alındı*', '🏇 *Bet placed*'),
      '',
      `${oyunEtiketi(sender)}: ${binlik(miktar)} XP → *${ATLAR[at].ad}* (${atOrani(ATLAR[at])}x)`,
      '',
      yeni ? atListesi() : bahisOzeti(state),
      '',
      t(`⏱️ ${kalan} sn sonra koşu başlıyor. Katılmak için \`.yarış <miktar> <at no>\``, `⏱️ The race starts in ${kalan} s. To join: \`.race <amount> <horse no>\``),
    ].join('\n'),
    mentions: yeni ? [sender] : [...state.bahisler.keys()],
  })
}

/** Açık yarışın bahisleri; yarış yoksa at listesi. */
export function yarisDurumu(from) {
  const state = getGame(from)
  if (state?.type !== 'yaris') return { text: t(`🏇 *ATLAR*\n\n${atListesi()}\n\nYarış açmak için \`.yarış <miktar> <at no>\``, `🏇 *HORSES*\n\n${atListesi()}\n\nTo open a race: \`.race <amount> <horse no>\``) }
  const kalan = Math.max(0, Math.ceil((state.expiresAt - Date.now()) / 1000))
  return {
    text: [t('🏇 *AÇIK YARIŞ*', '🏇 *OPEN RACE*'), '', atListesi(), '', bahisOzeti(state), '', t(`⏱️ ${kalan} sn kaldı`, `⏱️ ${kalan} s left`)].join('\n'),
    mentions: [...state.bahisler.keys()],
  }
}
