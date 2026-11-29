import { DAVA_SURE_DK, davaKarari, MIN_OY } from '../lib/dava.js'
import logger from '../lib/logger.js'
import { binlik } from '../lib/sayi.js'
import { davaOde } from '../lib/stats.js'
import { mentionOf } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import { endGame, setLastMessage, startGame } from './gameManager.js'
import { t } from '../lib/dil.js'

const HAKLI = new Set(['haklı', 'hakli', 'evet', 'guilty', 'yes'])
const HAKSIZ = new Set(['haksız', 'haksiz', 'hayır', 'hayir', 'innocent', 'no'])

function sayim(state) {
  const oylar = [...state.oylar.values()]
  return { hakli: oylar.filter(Boolean).length, haksiz: oylar.filter((o) => !o).length }
}

function kararMetni(state) {
  const { starterJid: davaci, sanik, miktar } = state
  const { hakli, haksiz } = sayim(state)
  const taraflar = [davaci, sanik]
  const baslik = t(`⚖️ *KARAR*  •  ${hakli} haklı, ${haksiz} haksız`, `⚖️ *VERDICT*  •  ${hakli} guilty, ${haksiz} innocent`)

  const karar = davaKarari(hakli, haksiz)
  if (!karar) {
    const neden = hakli + haksiz < MIN_OY ? t(`en az ${MIN_OY} oy gerekiyordu`, `at least ${MIN_OY} votes were needed`) : t('oylar eşit', 'the votes were tied')
    return { text: t(`${baslik}\n\nDava düştü, ${neden}. Harç iade edilmez.`, `${baslik}\n\nThe case was dropped, ${neden}. The fee is not refunded.`), mentions: taraflar }
  }

  const [kazanan, kaybeden] = karar === 'davaci' ? taraflar : [sanik, davaci]
  const s = davaOde({ chatJid: state.chatJid, kazanan, kaybeden, miktar })
  if (!s) return { text: t(`${baslik}\n\nKarar yazılamadı, XP'ye dokunulmadı.`, `${baslik}\n\nThe verdict could not be recorded, no XP was touched.`), mentions: taraflar }
  if (s.borclu) return { text: t(`${baslik}\n\n${mentionOf(kaybeden)} borçlu çıktı, ödeme yapılmadı.`, `${baslik}\n\n${mentionOf(kaybeden)} turned out to be in debt, nothing was paid.`), mentions: taraflar }

  return {
    text: [
      baslik,
      '',
      t(`🏆 ${mentionOf(kazanan)} kazandı: *+${binlik(s.odenen)} XP* (${binlik(s.kazananXp)})`, `🏆 ${mentionOf(kazanan)} won: *+${binlik(s.odenen)} XP* (${binlik(s.kazananXp)})`),
      t(`💀 ${mentionOf(kaybeden)} ödedi: *-${binlik(s.odenen)} XP* (${binlik(s.kaybedenXp)})`, `💀 ${mentionOf(kaybeden)} paid: *-${binlik(s.odenen)} XP* (${binlik(s.kaybedenXp)})`),
    ].join('\n'),
    mentions: taraflar,
  }
}

async function cevapAl({ sock, msg, parsed, state, body }) {
  if (state.finished) return

  const yaz = (text) => sock.sendMessage(state.chatJid, { text }, { quoted: msg })
  const oy = trLower(body.trim())

  if (parsed.sender === state.starterJid || parsed.sender === state.sanik) {
    await yaz(t('⚖️ Taraflar oy veremez.', '⚖️ The parties can\'t vote.'))
    return
  }
  if (!HAKLI.has(oy) && !HAKSIZ.has(oy)) {
    await yaz(t('⚖️ `haklı` ya da `haksız` yaz.', '⚖️ Type `guilty` or `innocent`.'))
    return
  }
  if (state.oylar.has(parsed.sender)) {
    await yaz(t('⚖️ Oyunu kullandın.', '⚖️ You already voted.'))
    return
  }

  state.oylar.set(parsed.sender, HAKLI.has(oy))
  // setLastMessage çağrılmaz: herkes baştaki mesaja yanıt versin, `.açıkartırma` gibi.
  const { hakli, haksiz } = sayim(state)
  await yaz(t(`⚖️ Oy sayıldı: ${hakli} haklı, ${haksiz} haksız`, `⚖️ Vote counted: ${hakli} guilty, ${haksiz} innocent`))
}

/** `.dava` gövdesi. Çağıran tarafları denetlemiş, harcı almıştır. */
export async function start({ sock, msg, from, sender, sanik, miktar, harc, sebep }) {
  const state = startGame(from, {
    type: 'dava',
    starterJid: sender,
    sanik,
    miktar,
    oylar: new Map(),
    lastMessageId: null,
    timeoutMs: DAVA_SURE_DK * 60_000,
    finished: false,
    onAnswer: cevapAl,
    summarize: () => ({ text: t('🛑 Dava düşürüldü, XP\'ye dokunulmadı. Harç iade edilmez.', '🛑 The case was dropped, no XP was touched. The fee is not refunded.') }),
    onTimeout: async () => {
      state.finished = true
      await sock.sendMessage(from, kararMetni(state))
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
        t('⚖️ *DAVA AÇILDI*', '⚖️ *CASE OPENED*'),
        '',
        t(`👤 Davacı: ${mentionOf(sender)}`, `👤 Plaintiff: ${mentionOf(sender)}`),
        t(`🧍 Sanık: ${mentionOf(sanik)}`, `🧍 Defendant: ${mentionOf(sanik)}`),
        t(`💰 Tutar: *${binlik(miktar)} XP*  •  Harç: ${binlik(harc)} XP`, `💰 Amount: *${binlik(miktar)} XP*  •  Fee: ${binlik(harc)} XP`),
        ...(sebep ? [t(`📜 Sebep: ${sebep}`, `📜 Reason: ${sebep}`)] : []),
        '',
        t(`↩️ Bu mesaja \`haklı\` ya da \`haksız\` yaz. ⏱️ ${DAVA_SURE_DK} dk`, `↩️ Reply \`guilty\` or \`innocent\` to this message. ⏱️ ${DAVA_SURE_DK} min`),
      ].join('\n'),
      mentions: [sender, sanik],
    },
    { quoted: msg },
  )

  const id = result?.key?.id
  if (!id) {
    logger.error({ from }, t('Oyun mesajının id\'si alınamadı, .dava iptal edildi', 'Could not get game message id, .sue cancelled'))
    endGame(from)
    return
  }
  setLastMessage(from, id)
}
