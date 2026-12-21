import { binlik } from '../lib/sayi.js'
import logger from '../lib/logger.js'
import { oyunOdulu } from '../lib/stats.js'
import { oyunEtiketi } from '../lib/target.js'
import { endGame, setLastMessage, startGame } from './gameManager.js'
import { t } from '../lib/dil.js'

const XP_DUELLO = 50

// Hız oyunu: iki kişi bekletilmez.
const DUELLO_TIMEOUT_MS = 120_000

function rastgele(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1))
}

/** Akılda çözülebilir ama düşündüren bir işlem; sonuç her zaman tam sayı. */
export function soruUret() {
  const tur = rastgele(0, 2)

  if (tur === 0) {
    const a = rastgele(12, 99)
    const b = rastgele(12, 99)
    return { metin: `${a} + ${b}`, cevap: a + b }
  }

  if (tur === 1) {
    const a = rastgele(40, 150)
    const b = rastgele(11, a - 1)
    return { metin: `${a} − ${b}`, cevap: a - b }
  }

  const a = rastgele(3, 12)
  const b = rastgele(6, 19)
  return { metin: `${a} × ${b}`, cevap: a * b }
}

async function cevapla(sock, msg, from, content) {
  return sock.sendMessage(from, content, { quoted: msg })
}

async function cevapAl({ sock, msg, parsed, state, body }) {
  const from = state.chatJid
  if (state.finished) return

  // Seyirciler oyun mesajına yanıt verse de düelloya karışamaz.
  if (!state.oyuncular.includes(parsed.sender)) {
    logger.debug({ from, sender: parsed.sender }, t('Düelloda oyuncu olmayan yanıtı yok sayıldı', 'Ignored duel reply from non-player'))
    return
  }

  const ham = body.trim().replace(/\s+/g, '')
  if (!/^-?\d+$/.test(ham)) {
    const result = await cevapla(sock, msg, from, {
      text: t(`🔢 ${oyunEtiketi(parsed.sender)} yalnızca sayı yaz.`, `🔢 ${oyunEtiketi(parsed.sender)} type a number only.`),
      mentions: [parsed.sender],
    })
    setLastMessage(from, result?.key?.id)
    return
  }

  if (state.yananlar.has(parsed.sender)) {
    const result = await cevapla(sock, msg, from, {
      text: t(`🚫 ${oyunEtiketi(parsed.sender)} hakkını kullandın.`, `🚫 ${oyunEtiketi(parsed.sender)} you already used your try.`),
      mentions: [parsed.sender],
    })
    setLastMessage(from, result?.key?.id)
    return
  }

  if (Number(ham) === state.soru.cevap) {
    state.finished = true
    endGame(from)

    const rakip = state.oyuncular.find((j) => j !== parsed.sender)
    const kazanc = oyunOdulu({ chatJid: from, userJid: parsed.sender, amount: XP_DUELLO })

    await cevapla(sock, msg, from, {
      text: [
        t('⚔️ *DÜELLO BİTTİ*', '⚔️ *DUEL OVER*'),
        '',
        t(`🏆 ${oyunEtiketi(parsed.sender)} kazandı!`, `🏆 ${oyunEtiketi(parsed.sender)} wins!`),
        t(`😵 ${oyunEtiketi(rakip)} kaybetti.`, `😵 ${oyunEtiketi(rakip)} loses.`),
        `✅ ${state.soru.metin} = ${state.soru.cevap}`,
        `⭐ +${binlik(kazanc)} XP`,
      ].join('\n'),
      mentions: state.oyuncular,
    })
    return
  }

  state.yananlar.add(parsed.sender)

  // İkisi de yandıysa oyun berabere biter; beklemenin anlamı yok.
  if (state.yananlar.size === state.oyuncular.length) {
    state.finished = true
    endGame(from)

    await cevapla(sock, msg, from, {
      text: [
        t('⚔️ *BERABERE*', '⚔️ *DRAW*'),
        '',
        t('İkiniz de yanlış cevap verdiniz.', 'You both answered wrong.'),
        `✅ ${state.soru.metin} = ${state.soru.cevap}`,
      ].join('\n'),
    })
    return
  }

  const result = await cevapla(sock, msg, from, {
    text: t(`❌ ${oyunEtiketi(parsed.sender)} yanlış! Sıra rakibinde.`, `❌ ${oyunEtiketi(parsed.sender)} wrong! Your opponent\'s turn.`),
    mentions: [parsed.sender],
  })
  setLastMessage(from, result?.key?.id)
}

function bitisMetni(state, sebep) {
  return {
    text: [t('⚔️ *DÜELLO BİTTİ*', '⚔️ *DUEL OVER*'), '', sebep, `✅ ${state.soru.metin} = ${state.soru.cevap}`].join('\n'),
  }
}

/** `.düello` komutunun gövdesi. Oyun başlatılamadıysa false döner. */
export async function start({ sock, msg, from, sender, rakip }) {
  const oyuncular = [sender, rakip]

  const state = startGame(from, {
    type: 'duello',
    starterJid: sender,
    lastMessageId: null,
    timeoutMs: DUELLO_TIMEOUT_MS,
    oyuncular,
    soru: soruUret(),
    yananlar: new Set(),
    finished: false,
    onAnswer: cevapAl,
    summarize: (s) => bitisMetni(s, t('🛑 Düello elle bitirildi.', '🛑 The duel was ended manually.')),
    onTimeout: async () => {
      await sock.sendMessage(from, bitisMetni(state, t('⏱️ 2 dakikada kimse bilemedi.', '⏱️ Nobody got it in 2 minutes.')))
    },
  })

  if (!state) return false

  const result = await cevapla(sock, msg, from, {
    text: [
      t('⚔️ *DÜELLO*', '⚔️ *DUEL*'),
      '',
      `${oyunEtiketi(sender)}  🆚  ${oyunEtiketi(rakip)}`,
      '',
      `🧮 *${state.soru.metin} = ?*`,
      '',
      t('↩️ Bu mesaja sayıyla yanıt verin. İlk doğru cevap kazanır, herkesin tek hakkı var.', '↩️ Reply to this message with the number. The first correct answer wins, everyone gets one try.'),
    ].join('\n'),
    mentions: oyuncular,
  })

  const id = result?.key?.id
  if (!id) {
    endGame(from)
    logger.error({ from }, t('Oyun mesajının id\'si alınamadı, düello iptal edildi', 'Could not get game message id, duel cancelled'))
    await cevapla(sock, msg, from, { text: t('Düello başlatılamadı, tekrar dener misin?', 'The duel could not start, can you try again?') })
    return false
  }

  setLastMessage(from, id)
  return true
}
