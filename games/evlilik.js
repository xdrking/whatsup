import logger from '../lib/logger.js'
import { evlen } from '../lib/stats.js'
import { mentionOf } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import { endGame, setLastMessage, startGame } from './gameManager.js'
import { t } from '../lib/dil.js'

const SURE_MS = 120_000

async function cevapAl({ sock, msg, parsed, state, body }) {
  const from = state.chatJid
  // Yalnızca teklif edilen kişi karar verir.
  if (state.finished || parsed.sender !== state.es) return

  const yaz = (content) => sock.sendMessage(from, content, { quoted: msg })
  const secim = trLower(body.trim())
  const cift = [state.starterJid, state.es]

  if (['hayır', 'hayir', 'red', 'yok', 'no', 'nope'].includes(secim)) {
    state.finished = true
    endGame(from)
    await yaz({ text: t(`💔 ${mentionOf(state.es)} reddetti.`, `💔 ${mentionOf(state.es)} said no.`), mentions: cift })
    return
  }

  if (!['evet', 'kabul', 'tamam', 'yes', 'accept', 'ok'].includes(secim)) {
    const result = await yaz({ text: t('💍 `evet` ya da `hayır` yaz.', '💍 Type `yes` or `no`.') })
    setLastMessage(from, result?.key?.id)
    return
  }

  state.finished = true
  endGame(from)

  const s = evlen({ chatJid: from, a: state.starterJid, b: state.es })
  if (!s) {
    await yaz({ text: t('💍 Nikâh memuru gelmedi, sonra dene.', '💍 The registrar didn\'t show up, try later.') })
    return
  }
  if (s.evli) {
    await yaz({ text: t(`💍 ${mentionOf(s.evli)} bu arada evlenmiş.`, `💍 ${mentionOf(s.evli)} got married in the meantime.`), mentions: [s.evli] })
    return
  }

  await yaz({
    text: t(`💒 *ERDİ MURADINA*\n\n${mentionOf(state.starterJid)} 💍 ${mentionOf(state.es)}\nÖmür boyu mutluluklar!`, `💒 *JUST MARRIED*\n\n${mentionOf(state.starterJid)} 💍 ${mentionOf(state.es)}\nA lifetime of happiness!`),
    mentions: cift,
  })
}

/** `.evlen` gövdesi. Çağıran hedefi ve boş oyun yuvasını denetlemiştir. */
export async function start({ sock, msg, from, sender, es, uyum }) {
  const state = startGame(from, {
    type: 'evlilik',
    starterJid: sender,
    es,
    lastMessageId: null,
    timeoutMs: SURE_MS,
    finished: false,
    onAnswer: cevapAl,
    summarize: () => ({ text: t('🛑 Teklif geri çekildi.', '🛑 The proposal was withdrawn.') }),
    onTimeout: async () => {
      await sock.sendMessage(from, { text: t('⏱️ Teklif cevapsız kaldı 💔', '⏱️ The proposal went unanswered 💔') })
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
        t('💍 *EVLENME TEKLİFİ*', '💍 *MARRIAGE PROPOSAL*'),
        '',
        `${mentionOf(sender)} ❤️ ${mentionOf(es)}`,
        t(`💘 Uyum: %${uyum}`, `💘 Compatibility: ${uyum}%`),
        '',
        t(`↩️ ${mentionOf(es)} bu mesaja \`evet\` ya da \`hayır\` yaz. ⏱️ 2 dk`, `↩️ ${mentionOf(es)}, reply \`yes\` or \`no\` to this message. ⏱️ 2 min`),
      ].join('\n'),
      mentions: [sender, es],
    },
    { quoted: msg },
  )

  const id = result?.key?.id
  if (!id) {
    logger.error({ from }, t('Oyun mesajının id\'si alınamadı, .evlen iptal edildi', 'Could not get game message id, .marry cancelled'))
    endGame(from)
    return
  }
  setLastMessage(from, id)
}
