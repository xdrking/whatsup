import { binlik } from '../lib/sayi.js'
import { randomInt } from 'node:crypto'
import logger from '../lib/logger.js'
import { oyunOdulu, oyunTutari } from '../lib/stats.js'
import { mentionOf } from '../lib/target.js'
import { endGame, setLastMessage, startGame, touchGame } from './gameManager.js'
import { t } from '../lib/dil.js'

const XP_TAHMIN = 50
const SURE_MS = 10 * 60_000
const UST_SINIR = 100

async function cevapAl({ sock, msg, parsed, state, body }) {
  const from = state.chatJid
  if (state.finished) return

  const yaz = (content) => sock.sendMessage(from, content, { quoted: msg })
  const ham = body.trim()

  if (!/^\d+$/.test(ham) || Number(ham) < 1 || Number(ham) > UST_SINIR) {
    const result = await yaz({ text: t(`🔢 1 ile ${UST_SINIR} arasında bir sayı yaz.`, `🔢 Type a number between 1 and ${UST_SINIR}.`) })
    setLastMessage(from, result?.key?.id)
    return
  }

  const tahmin = Number(ham)
  state.deneme += 1

  if (tahmin === state.sayi) {
    state.finished = true
    endGame(from)
    const kazanc = oyunOdulu({ chatJid: from, userJid: parsed.sender, amount: XP_TAHMIN })

    await yaz({
      text: [
        t('🎉 *DOĞRU!*', '🎉 *CORRECT!*'),
        '',
        t(`🏆 ${mentionOf(parsed.sender)} bildi: *${state.sayi}*`, `🏆 ${mentionOf(parsed.sender)} got it: *${state.sayi}*`),
        t(`🎯 ${state.deneme} tahminde bulundu.`, `🎯 Found in ${state.deneme} guesses.`),
        `⭐ +${binlik(kazanc)} XP`,
      ].join('\n'),
      mentions: [parsed.sender],
    })
    return
  }

  touchGame(from)
  const result = await yaz({ text: tahmin < state.sayi ? t(`⬆️ ${tahmin}'den yukarı`, `⬆️ Higher than ${tahmin}`) : t(`⬇️ ${tahmin}'den aşağı`, `⬇️ Lower than ${tahmin}`) })
  setLastMessage(from, result?.key?.id)
}

/** `.tahmin` gövdesi. Çağıran boş oyun yuvasını denetlemiştir. */
export async function start({ sock, msg, from, sender }) {
  const state = startGame(from, {
    type: 'tahmin',
    starterJid: sender,
    lastMessageId: null,
    timeoutMs: SURE_MS,
    sayi: randomInt(1, UST_SINIR + 1),
    deneme: 0,
    finished: false,
    onAnswer: cevapAl,
    summarize: (s) => ({ text: t(`🛑 Oyun elle bitirildi. Sayı *${s.sayi}* idi.`, `🛑 The game was ended manually. The number was *${s.sayi}*.`) }),
    onTimeout: async () => {
      await sock.sendMessage(from, { text: t(`⏱️ 10 dakikadır tahmin gelmedi. Sayı *${state.sayi}* idi.`, `⏱️ No guesses for 10 minutes. The number was *${state.sayi}*.`) })
    },
  })

  if (!state) return

  const result = await sock.sendMessage(
    from,
    {
      text: [
        t('🔢 *SAYI TAHMİNİ*', '🔢 *GUESS THE NUMBER*'),
        '',
        t(`1 ile ${UST_SINIR} arasında bir sayı tuttum.`, `I picked a number between 1 and ${UST_SINIR}.`),
        t(`↩️ Botun son mesajına sayı yaz. İlk bilen +${binlik(oyunTutari(from, XP_TAHMIN))} XP alır.`, `↩️ Reply to the bot\'s latest message with a number. The first to get it gets +${binlik(oyunTutari(from, XP_TAHMIN))} XP.`),
      ].join('\n'),
    },
    { quoted: msg },
  )

  const id = result?.key?.id
  if (!id) {
    logger.error({ from }, t('Oyun mesajının id\'si alınamadı, tahmin iptal edildi', 'Could not get game message id, guess game cancelled'))
    endGame(from)
    return
  }
  setLastMessage(from, id)
}
