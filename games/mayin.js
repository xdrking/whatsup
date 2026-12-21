import { binlik } from '../lib/sayi.js'
import { randomInt } from 'node:crypto'
import logger from '../lib/logger.js'
import { kumarOde, xpCek } from '../lib/stats.js'
import { sahipKurtarir, sonucSatirlari, tuzakTasi } from '../lib/kumar.js'
import { trLower } from '../lib/turkishWords.js'
import { endGame, setLastMessage, startGame, touchGame } from './gameManager.js'
import { t } from '../lib/dil.js'

export const KUTU = 12
export const MAYIN = 3
const SURE_MS = 3 * 60_000
// Çarpan adil oranın %96'sıdır: slot gibi kasa uzun vadede az farkla kazanır.
const DONUS = 0.96

/** `acilan` güvenli kutudan sonraki çarpan; hiç kutu açılmadıysa bahis aynen döner. */
export function mayinCarpani(acilan) {
  if (!acilan) return 1
  let sans = 1
  for (let i = 0; i < acilan; i += 1) sans *= (KUTU - MAYIN - i) / (KUTU - i)
  return Math.floor((DONUS / sans) * 100) / 100
}

export function mayinKur(rnd = randomInt) {
  const mayinlar = new Set()
  while (mayinlar.size < MAYIN) mayinlar.add(rnd(KUTU) + 1)
  return mayinlar
}

function tahta(state, acik) {
  const satirlar = []
  for (let bas = 1; bas <= KUTU; bas += 4) {
    const satir = []
    for (let n = bas; n < bas + 4; n += 1) {
      if (state.acilanlar.has(n)) satir.push('✅')
      else if (acik && state.mayinlar.has(n)) satir.push('💣')
      else satir.push(String(n).padStart(2, '0'))
    }
    satirlar.push(satir.join(' '))
  }
  return satirlar.join('\n')
}

function sonuclandir(state, odeme, sebep) {
  state.finished = true

  const s = kumarOde({ oyun: 'mayın', sonucId: state.sonucId, chatJid: state.chatJid, userJid: state.starterJid, bahis: state.bahis, odeme })
  const lines = [t('💣 *MAYIN TARLASI*', '💣 *MINEFIELD*'), '', tahta(state, true), '', sebep]
  if (s) lines.push(...sonucSatirlari({ once: s.xp - s.fark, xp: s.xp, fark: s.fark, kesilen: s.kesilen, kasa: s.kasa }))
  else lines.push(t('❌ Sonuç yazılamadı.', '❌ Could not record the result.'))
  return { text: lines.join('\n') }
}

function nakitCek(state, sebep) {
  const carpan = mayinCarpani(state.acilanlar.size)
  return sonuclandir(state, Math.floor(state.bahis * carpan), `${sebep} (${carpan}x)`)
}

async function cevapAl({ sock, msg, parsed, state, body }) {
  const from = state.chatJid
  if (state.finished || parsed.sender !== state.starterJid) return

  const yaz = (content) => sock.sendMessage(from, content, { quoted: msg })
  const secim = trLower(body.trim())

  if (['çek', 'cek', 'dur', 'al', 'cash', 'cashout', 'stop', 'take'].includes(secim)) {
    const sonuc = nakitCek(state, t('💰 Parayı çektin', '💰 You cashed out'))
    endGame(from)
    await yaz(sonuc)
    return
  }

  const kutu = /^\d{1,2}$/.test(secim) ? Number(secim) : 0
  if (kutu < 1 || kutu > KUTU || state.acilanlar.has(kutu)) {
    const result = await yaz({ text: t(`💣 Açılmamış bir kutu numarası (1-${KUTU}) ya da \`çek\` yaz.`, `💣 Type an unopened box number (1-${KUTU}) or \`cash\`.`) })
    setLastMessage(from, result?.key?.id)
    return
  }

  // Sahibin gizli şansı (`.şans`): basılan mayın bazen başka kutuya kayar.
  if (state.mayinlar.has(kutu) && state.sansli && sahipKurtarir()) tuzakTasi(state.mayinlar, kutu, KUTU, [...state.acilanlar])
  if (state.mayinlar.has(kutu)) {
    const sonuc = sonuclandir(state, 0, t(`💥 ${kutu} numara mayındı!`, `💥 Box ${kutu} was a mine!`))
    endGame(from)
    await yaz(sonuc)
    return
  }

  state.acilanlar.add(kutu)

  if (state.acilanlar.size === KUTU - MAYIN) {
    const sonuc = nakitCek(state, t('🏆 Bütün güvenli kutuları açtın', '🏆 You opened every safe box'))
    endGame(from)
    await yaz(sonuc)
    return
  }

  touchGame(from)
  const carpan = mayinCarpani(state.acilanlar.size)
  const result = await yaz({
    text: [
      tahta(state, false),
      '',
      `✅ ${t('Şu an', 'Now')}: ${carpan}x = ${binlik(Math.floor(state.bahis * carpan))} XP`,
      `➡️ ${t('Sonraki kutu', 'Next box')}: ${mayinCarpani(state.acilanlar.size + 1)}x`,
      t('↩️ Kutu numarası ya da `çek`', '↩️ A box number or `cash`'),
    ].join('\n'),
  })
  setLastMessage(from, result?.key?.id)
}

/** `.mayın` gövdesi. Çağıran miktarı ve boş oyun yuvasını denetlemiştir. */
export async function start({ sock, msg, from, sender, miktar, sansli = false }) {
  const yaz = (content) => sock.sendMessage(from, content, { quoted: msg })

  const cekim = xpCek({ chatJid: from, userJid: sender, miktar })
  if (!cekim) return yaz({ text: t('💣 Tarla şu an kapalı, sonra dene.', '💣 The minefield is closed right now, try later.') })
  if (cekim.yetersiz) return yaz({ text: t(`💣 O kadar XP'n yok. Senin XP'n: ${binlik(cekim.xp)}`, `💣 You don't have that much XP. You have: ${binlik(cekim.xp)}`) })

  const state = startGame(from, {
    type: 'mayin',
    starterJid: sender,
    lastMessageId: null,
    timeoutMs: SURE_MS,
    bahis: miktar,
    mayinlar: mayinKur(),
    acilanlar: new Set(),
    sansli,
    finished: false,
    onAnswer: cevapAl,
    summarize: (s) => nakitCek(s, t('🛑 Oyun elle bitirildi, kazanç çekildi', '🛑 The game was ended manually, winnings cashed out')),
    onTimeout: async () => {
      if (!state.finished) await sock.sendMessage(from, nakitCek(state, t('⏱️ Süre doldu, kazanç çekildi', '⏱️ Time is up, winnings cashed out')))
    },
  })

  if (!state) {
    kumarOde({ oyun: 'mayın', chatJid: from, userJid: sender, bahis: miktar, odeme: miktar })
    return yaz({ text: t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.') })
  }

  const result = await yaz({
    text: [
      t('💣 *MAYIN TARLASI*', '💣 *MINEFIELD*'),
      t(`💸 Bahis: ${binlik(miktar)} XP  •  ${KUTU} kutuda ${MAYIN} mayın`, `💸 Bet: ${binlik(miktar)} XP  •  ${MAYIN} mines in ${KUTU} boxes`),
      '',
      tahta(state, false),
      '',
      `➡️ ${t('İlk kutu', 'First box')}: ${mayinCarpani(1)}x`,
      t('↩️ Bu mesaja kutu numarası yaz, istediğin an `çek`. ⏱️ 3 dk', '↩️ Reply with a box number, `cash` any time. ⏱️ 3 min'),
    ].join('\n'),
  })

  const id = result?.key?.id
  if (!id) {
    logger.error({ from }, t('Oyun mesajının id\'si alınamadı, mayın iade edildi', 'Could not get game message id, mines refunded'))
    endGame(from)
    kumarOde({ oyun: 'mayın', chatJid: from, userJid: sender, bahis: miktar, odeme: miktar })
    return yaz({ text: t('Oyun başlatılamadı, bahsin iade edildi.', 'The game could not start, your bet was refunded.') })
  }
  setLastMessage(from, id)
}
