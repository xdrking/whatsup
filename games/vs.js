import { binlik } from '../lib/sayi.js'
import { randomInt } from 'node:crypto'
import logger from '../lib/logger.js'
import { kumarEngeli, MIN_KUMAR_BAKIYESI } from '../lib/kumar.js'
import { getStats, kumarYasagi, vsOyna } from '../lib/stats.js'
import { oyunEtiketi } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import { endGame, setLastMessage, startGame } from './gameManager.js'
import { t } from '../lib/dil.js'

const SURE_MS = 60_000

async function cevapAl({ sock, msg, parsed, state, body }) {
  const from = state.chatJid
  // Yalnızca meydan okunan kişi karar verir.
  if (state.finished || parsed.sender !== state.rakip) return

  const yaz = (content) => sock.sendMessage(from, content, { quoted: msg })
  const secim = trLower(body.trim())
  const oyuncular = [state.starterJid, state.rakip]

  if (['red', 'hayır', 'hayir', 'yok', 'decline', 'no'].includes(secim)) {
    state.finished = true
    endGame(from)
    await yaz({ text: t(`🙅 ${oyunEtiketi(state.rakip)} reddetti.`, `🙅 ${oyunEtiketi(state.rakip)} declined.`), mentions: [state.rakip] })
    return
  }

  if (!['kabul', 'evet', 'tamam', 'accept', 'yes'].includes(secim)) {
    const result = await yaz({ text: t('⚔️ `kabul` ya da `red` yaz.', '⚔️ Type `accept` or `decline`.') })
    setLastMessage(from, result?.key?.id)
    return
  }

  state.finished = true
  endGame(from)

  const fakir = oyuncular.find((jid) => kumarEngeli(getStats(from, jid).xp, kumarYasagi(from, jid)))
  if (fakir) {
    await yaz({
      text: t(`❌ ${oyunEtiketi(fakir)} kumar oynayamıyor: cüzdanında ${MIN_KUMAR_BAKIYESI} XP yok ya da kumar yasağı var. Bahis iptal.`, `❌ ${oyunEtiketi(fakir)} can\'t gamble: no ${MIN_KUMAR_BAKIYESI} XP in the wallet or a gambling ban. Bet cancelled.`),
      mentions: [fakir],
    })
    return
  }

  const s = vsOyna({
    sonucId: state.sonucId,
    chatJid: from,
    a: state.starterJid,
    b: state.rakip,
    miktar: state.miktar,
    sec: () => oyuncular[randomInt(2)],
  })

  if (!s) {
    await yaz({ text: t('❌ Bahis yazılamadı.', '❌ Could not record the bet.') })
    return
  }

  if (s.yetersiz) {
    await yaz({
      text: t(`❌ ${oyunEtiketi(s.yetersiz)} kişisinin XP'si yetmiyor (${binlik(s.xp)}). Bahis iptal.`, `❌ ${oyunEtiketi(s.yetersiz)} doesn\'t have enough XP (${binlik(s.xp)}). Bet cancelled.`),
      mentions: [s.yetersiz],
    })
    return
  }

  await yaz({
    text: [
      t('⚔️ *VS BİTTİ*', '⚔️ *VS OVER*'),
      '',
      t(`🏆 ${oyunEtiketi(s.kazanan)} kazandı: *+${binlik(s.net ?? state.miktar)} XP* (${binlik(s.kazananXp)})`, `🏆 ${oyunEtiketi(s.kazanan)} won: *+${binlik(s.net ?? state.miktar)} XP* (${binlik(s.kazananXp)})`),
      t(`💀 ${oyunEtiketi(s.kaybeden)} kaybetti: *-${binlik(state.miktar)} XP* (${binlik(s.kaybedenXp)})`, `💀 ${oyunEtiketi(s.kaybeden)} lost: *-${binlik(state.miktar)} XP* (${binlik(s.kaybedenXp)})`),
    ].join('\n'),
    mentions: oyuncular,
  })
}

/** `.vs` gövdesi. Çağıran rakibi, miktarı ve boş oyun yuvasını denetlemiştir. */
export async function start({ sock, msg, from, sender, rakip, miktar }) {
  const state = startGame(from, {
    type: 'vs',
    starterJid: sender,
    rakip,
    miktar,
    lastMessageId: null,
    timeoutMs: SURE_MS,
    finished: false,
    onAnswer: cevapAl,
    summarize: () => ({ text: t('🛑 Meydan okuma iptal edildi.', '🛑 The challenge was cancelled.') }),
    onTimeout: async () => {
      await sock.sendMessage(from, { text: t('⏱️ Meydan okuma cevapsız kaldı, XP\'ye dokunulmadı.', '⏱️ The challenge went unanswered, no XP was touched.') })
    },
  })

  if (!state) {
    await sock.sendMessage(from, { text: t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.') }, { quoted: msg })
    return
  }

  const result = await sock.sendMessage(
    from,
    {
      text: [
        t('⚔️ *MEYDAN OKUMA*', '⚔️ *CHALLENGE*'),
        '',
        `${oyunEtiketi(sender)}  🆚  ${oyunEtiketi(rakip)}`,
        t(`💰 Ortaya: *${binlik(miktar)} XP*, kazanan rakibinkini alır.`, `💰 At stake: *${binlik(miktar)} XP*, the winner takes the other\'s.`),
        '',
        t(`↩️ ${oyunEtiketi(rakip)} bu mesaja \`kabul\` ya da \`red\` yaz. ⏱️ 60 sn`, `↩️ ${oyunEtiketi(rakip)}, reply \`accept\` or \`decline\` to this message. ⏱️ 60 s`),
      ].join('\n'),
      mentions: [sender, rakip],
    },
    { quoted: msg },
  )

  const id = result?.key?.id
  if (!id) {
    logger.error({ from }, t('Oyun mesajının id\'si alınamadı, .vs iptal edildi', 'Could not get game message id, .vs cancelled'))
    endGame(from)
    return
  }
  setLastMessage(from, id)
}
