import { binlik, rakam } from '../lib/sayi.js'
import logger from '../lib/logger.js'
import { mentionOf } from '../lib/target.js'
import { endGame, setLastMessage, startGame } from './gameManager.js'
import { t } from '../lib/dil.js'

// Tek mesajda çok fazla etiket WhatsApp tarafından kırpılabiliyor (bkz. .etiket).
const ETIKET_PER_MESAJ = 100

function sonucMetni(state, baslik) {
  const { starterJid: satici, miktar, enYuksek } = state

  if (!enYuksek) {
    return { text: [baslik, '', t(`Teklif gelmedi, ${binlik(miktar)} XP satılmadı.`, `No bids, ${binlik(miktar)} XP went unsold.`)].join('\n') }
  }

  return {
    text: [
      baslik,
      '',
      t(`🏆 ${mentionOf(enYuksek.jid)} kazandı. Teklif: *${binlik(enYuksek.teklif)}*`, `🏆 ${mentionOf(enYuksek.jid)} won. Bid: *${binlik(enYuksek.teklif)}*`),
      '',
      t(`➡️ ${mentionOf(satici)}, ${binlik(miktar)} XP'yi \`.devret @kişi ${rakam(miktar)}\` ile göndermelisin.`, `➡️ ${mentionOf(satici)}, send the ${binlik(miktar)} XP with \`.transfer @user ${rakam(miktar)}\`.`),
      t('Bot XP aktarmaz, devri satıcı kendisi yapar.', 'The bot doesn\'t move XP, the seller makes the transfer.'),
    ].join('\n'),
    mentions: [enYuksek.jid, satici],
  }
}

async function cevapAl({ sock, msg, parsed, state, body }) {
  const from = state.chatJid
  if (state.finished) return

  const yaz = (content) => sock.sendMessage(from, content, { quoted: msg })

  if (parsed.sender === state.starterJid) {
    await yaz({ text: t('🔨 Kendi açık artırmana teklif veremezsin.', '🔨 You can\'t bid on your own auction.') })
    return
  }

  const teklif = /^\d+$/.test(body.trim()) ? Number(body.trim()) : 0
  if (!Number.isSafeInteger(teklif) || teklif <= 0) {
    await yaz({ text: t('🔨 Teklifini sayıyla yaz.', '🔨 Write your bid as a number.') })
    return
  }

  if (state.enYuksek && teklif <= state.enYuksek.teklif) {
    await yaz({ text: t(`🔨 En yüksek teklif ${binlik(state.enYuksek.teklif)}, daha fazlasını yaz.`, `🔨 The highest bid is ${binlik(state.enYuksek.teklif)}, bid more.`) })
    return
  }

  state.enYuksek = { jid: parsed.sender, teklif }
  // setLastMessage çağrılmaz: herkes baştaki mesaja yanıt vermeye devam edebilsin,
  // yoksa aynı anda teklif yazanların mesajı eski id'ye gittiği için düşerdi.
  await yaz({
    text: t(`🔨 En yüksek teklif: *${binlik(teklif)}* — ${mentionOf(parsed.sender)}`, `🔨 Highest bid: *${binlik(teklif)}* — ${mentionOf(parsed.sender)}`),
    mentions: [parsed.sender],
  })
}

/** `.açıkartırma` gövdesi. Çağıran miktarı, süreyi ve boş oyun yuvasını denetlemiştir. */
export async function start({ sock, msg, from, sender, miktar, sureSn, uyeler }) {
  const state = startGame(from, {
    type: 'acikartirma',
    starterJid: sender,
    lastMessageId: null,
    timeoutMs: sureSn * 1000,
    miktar,
    enYuksek: null,
    finished: false,
    onAnswer: cevapAl,
    summarize: (s) => sonucMetni(s, t('🛑 *AÇIK ARTIRMA ERKEN BİTTİ*', '🛑 *AUCTION ENDED EARLY*')),
    onTimeout: async () => {
      state.finished = true
      await sock.sendMessage(from, sonucMetni(state, t('🔨 *AÇIK ARTIRMA BİTTİ*', '🔨 *AUCTION OVER*')))
    },
  })

  if (!state) {
    await sock.sendMessage(from, { text: t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.') }, { quoted: msg })
    return
  }

  const ilk = uyeler.slice(0, ETIKET_PER_MESAJ)
  const result = await sock.sendMessage(
    from,
    {
      text: [
        t('🔨 *AÇIK ARTIRMA*', '🔨 *AUCTION*'),
        '',
        t(`💰 Satılık: *${binlik(miktar)} XP*  •  Satıcı: ${mentionOf(sender)}`, `💰 For sale: *${binlik(miktar)} XP*  •  Seller: ${mentionOf(sender)}`),
        t(`⏱️ Süre: *${sureSn} sn*`, `⏱️ Duration: *${sureSn} s*`),
        '',
        t('↩️ Teklifini sayıyla bu mesaja yanıt olarak yaz. En yüksek sayı kazanır.', '↩️ Reply to this message with your bid as a number. The highest number wins.'),
        '',
        ...ilk.map(mentionOf),
      ].join('\n'),
      mentions: [...new Set([sender, ...ilk])],
    },
    { quoted: msg },
  )

  const id = result?.key?.id
  if (!id) {
    logger.error({ from }, t('Oyun mesajının id\'si alınamadı, açık artırma iptal edildi', 'Could not get game message id, auction cancelled'))
    endGame(from)
    return
  }
  setLastMessage(from, id)

  for (let i = ETIKET_PER_MESAJ; i < uyeler.length; i += ETIKET_PER_MESAJ) {
    const parca = uyeler.slice(i, i + ETIKET_PER_MESAJ)
    await sock.sendMessage(from, { text: parca.map(mentionOf).join('\n'), mentions: parca })
  }
}
