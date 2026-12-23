import { randomInt } from 'node:crypto'
import { binlik } from '../lib/sayi.js'
import logger from '../lib/logger.js'
import { kumarOde, xpCek } from '../lib/stats.js'
import { degerAdi, sahipKurtarir, sonucSatirlari } from '../lib/kumar.js'
import { trLower } from '../lib/turkishWords.js'
import { endGame, setLastMessage, startGame, touchGame } from './gameManager.js'
import { t } from '../lib/dil.js'

export const SUT = 10
export const YONLER = ['sol', 'orta', 'sağ']
const SURE_MS = 3 * 60_000
// Çarpan adil oranın %96'sıdır, .mayın ve .kule ile aynı. Kaleci üç köşeden birini kapatır, gol olasılığı 2/3.
const DONUS = 0.96

/** `gol` golden sonraki çarpan; hiç gol yoksa bahis aynen döner. */
export const penaltiCarpani = (gol) => (gol ? Math.floor(DONUS * 1.5 ** gol * 100) / 100 : 1)

export function yonCoz(arg) {
  const a = trLower(arg || '').trim()
  if (['sol', 'l', 'left', '1', '⬅️'].includes(a)) return 'sol'
  if (['orta', 'o', 'middle', 'mid', 'center', '2', '⬆️'].includes(a)) return 'orta'
  if (['sağ', 'sag', 'r', 'right', '3', '➡️'].includes(a)) return 'sağ'
  return null
}

/** Kaleci atışla birlikte karar verir. Sahip şansında kurtardığı topta bazen ters köşeye yatar. */
export function sutCek(yon, sansli = false, rnd = randomInt) {
  let kaleci = YONLER[rnd(3)]
  if (kaleci === yon && sansli && sahipKurtarir()) kaleci = YONLER.filter((y) => y !== yon)[rnd(2)]
  return { yon, kaleci, gol: kaleci !== yon }
}

/** Kale çizimi: 🧤 kaleci, ⚽ top. */
function kale({ yon, kaleci }) {
  const kutu = (y) => (y === yon && y === kaleci ? '🧤' : y === yon ? '⚽' : y === kaleci ? '🧍' : '⬜')
  return `🥅 ${YONLER.map(kutu).join(' ')} 🥅`
}
const skor = (state) => state.atislar.map((a) => (a.gol ? '⚽' : '❌')).join('') || '–'

function sonuclandir(state, odeme, sebep) {
  state.finished = true
  const s = kumarOde({ oyun: 'penaltı', sonucId: state.sonucId, chatJid: state.chatJid, userJid: state.starterJid, bahis: state.bahis, odeme })
  const son = state.atislar.at(-1)
  const lines = [t('⚽ *PENALTI*', '⚽ *PENALTIES*'), '', ...(son ? [kale(son)] : []), skor(state), '', sebep]
  if (s) lines.push(...sonucSatirlari({ ...s, once: s.xp - s.fark }))
  else lines.push(t('❌ Sonuç yazılamadı.', '❌ Could not record the result.'))
  return { text: lines.join('\n') }
}

function nakitCek(state, sebep) {
  const carpan = penaltiCarpani(state.atislar.length)
  return sonuclandir(state, Math.floor(state.bahis * carpan), `${sebep} (${carpan}x)`)
}

const secenekler = () => t('↩️ `sol`, `orta`, `sağ` ya da `çek`', '↩️ `left`, `middle`, `right` or `cash`')

async function cevapAl({ sock, msg, parsed, state, body }) {
  const from = state.chatJid
  if (state.finished || parsed.sender !== state.starterJid) return
  const yaz = (content) => sock.sendMessage(from, content, { quoted: msg })
  const bitir = async (sonuc) => {
    endGame(from)
    await yaz(sonuc)
  }

  const secim = trLower(body.trim())
  if (['çek', 'cek', 'dur', 'al', 'cash', 'cashout', 'stop', 'take'].includes(secim)) return bitir(nakitCek(state, t('💰 Parayı çektin', '💰 You cashed out')))
  const yon = yonCoz(secim)
  if (!yon) {
    const result = await yaz({ text: secenekler() })
    setLastMessage(from, result?.key?.id)
    return
  }

  const sut = sutCek(yon, state.sansli)
  state.atislar.push(sut)
  if (!sut.gol) return bitir(sonuclandir(state, 0, t(`🧤 Kaleci ${yon} köşeyi okudu, kurtardı!`, `🧤 The keeper read your ${degerAdi(yon)} shot and saved it!`)))
  if (state.atislar.length === SUT) return bitir(nakitCek(state, t(`🏆 ${SUT}'da ${SUT} attın`, `🏆 You scored ${SUT} out of ${SUT}`)))

  touchGame(from)
  const carpan = penaltiCarpani(state.atislar.length)
  const result = await yaz({
    text: [
      kale(sut), skor(state), '',
      `⚽ *${t('GOL!', 'GOAL!')}* ${t('Şu an', 'Now')}: ${carpan}x = ${binlik(Math.floor(state.bahis * carpan))} XP`,
      `➡️ ${t('Sonraki gol', 'Next goal')}: ${penaltiCarpani(state.atislar.length + 1)}x`,
      secenekler(),
    ].join('\n'),
  })
  setLastMessage(from, result?.key?.id)
}

/** `.penaltı` gövdesi. Çağıran miktarı ve boş oyun yuvasını denetlemiştir. */
export async function start({ sock, msg, from, sender, miktar, sansli = false }) {
  const yaz = (content) => sock.sendMessage(from, content, { quoted: msg })
  const iade = () => kumarOde({ oyun: 'penaltı', chatJid: from, userJid: sender, bahis: miktar, odeme: miktar })

  const cekim = xpCek({ chatJid: from, userJid: sender, miktar })
  if (!cekim) return yaz({ text: t('⚽ Saha şu an kapalı, sonra dene.', '⚽ The pitch is closed right now, try later.') })
  if (cekim.yetersiz) return yaz({ text: t(`⚽ O kadar XP'n yok. Senin XP'n: ${binlik(cekim.xp)}`, `⚽ You don't have that much XP. You have: ${binlik(cekim.xp)}`) })

  const state = startGame(from, {
    type: 'penaltı',
    starterJid: sender,
    lastMessageId: null,
    timeoutMs: SURE_MS,
    bahis: miktar,
    atislar: [],
    sansli,
    finished: false,
    onAnswer: cevapAl,
    summarize: (s) => nakitCek(s, t('🛑 Oyun elle bitirildi, kazanç çekildi', '🛑 The game was ended manually, winnings cashed out')),
    onTimeout: async () => {
      if (!state.finished) await sock.sendMessage(from, nakitCek(state, t('⏱️ Süre doldu, kazanç çekildi', '⏱️ Time is up, winnings cashed out')))
    },
  })
  if (!state) {
    iade()
    return yaz({ text: t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.') })
  }

  const result = await yaz({
    text: [
      t('⚽ *PENALTI*', '⚽ *PENALTIES*'),
      t(`💸 Bahis: ${binlik(miktar)} XP  •  Kaleci üç köşeden birini kapatır`, `💸 Bet: ${binlik(miktar)} XP  •  The keeper covers one of three spots`),
      '', '🥅 ⬜ 🧍 ⬜ 🥅', '',
      t(`İlk gol ${penaltiCarpani(1)}x, ${SUT} gol ${penaltiCarpani(SUT)}x. ⏱️ 3 dk`, `First goal ${penaltiCarpani(1)}x, ${SUT} goals ${penaltiCarpani(SUT)}x. ⏱️ 3 min`),
      secenekler(),
    ].join('\n'),
  })
  const id = result?.key?.id
  if (!id) {
    logger.error({ from }, t('Oyun mesajının id\'si alınamadı, penaltı iade edildi', 'Could not get game message id, penalties refunded'))
    endGame(from)
    iade()
    return yaz({ text: t('Oyun başlatılamadı, bahsin iade edildi.', 'The game could not start, your bet was refunded.') })
  }
  setLastMessage(from, id)
}
