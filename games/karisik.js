import { fileURLToPath } from 'node:url'
import { binlik } from '../lib/sayi.js'
import { randomInt } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import logger from '../lib/logger.js'
import { oyunOdulu, oyunTutari } from '../lib/stats.js'
import { mentionOf } from '../lib/target.js'
import { trUpper } from '../lib/turkishWords.js'
import { endGame, setLastMessage, startGame } from './gameManager.js'
import { katla } from './kimim.js'
import { t, veriYolu } from '../lib/dil.js'

const XP_KARISIK = 50
const SURE_MS = 5 * 60_000
const IPUCU_ARALIGI = 3
const MIN_HARF = 4

const VERI = veriYolu(fileURLToPath(new URL('.', import.meta.url)), 'kelimeler.json')

/** Harfleri karıştırır; kelimenin kendisi çıkmaz (tüm harfleri aynı kelime hariç). */
export function harfleriKaristir(kelime, rnd = randomInt) {
  const harfler = [...kelime]
  for (let deneme = 0; deneme < 20; deneme += 1) {
    for (let i = harfler.length - 1; i > 0; i -= 1) {
      const j = rnd(i + 1)
      ;[harfler[i], harfler[j]] = [harfler[j], harfler[i]]
    }
    if (harfler.join('') !== kelime) break
  }
  return harfler.join('')
}

async function cevapAl({ sock, msg, parsed, state, body }) {
  const from = state.chatJid
  if (state.finished) return

  const yaz = (content) => sock.sendMessage(from, content, { quoted: msg })

  if (katla(body) === katla(state.kelime)) {
    state.finished = true
    endGame(from)
    const kazanc = oyunOdulu({ chatJid: from, userJid: parsed.sender, amount: XP_KARISIK })

    await yaz({
      text: [
        t('🎉 *DOĞRU!*', '🎉 *CORRECT!*'),
        '',
        t(`🏆 ${mentionOf(parsed.sender)} bildi: *${trUpper(state.kelime)}*`, `🏆 ${mentionOf(parsed.sender)} got it: *${trUpper(state.kelime)}*`),
        `⭐ +${binlik(kazanc)} XP`,
      ].join('\n'),
      mentions: [parsed.sender],
    })
    return
  }

  state.yanlis += 1
  const lines = [t(`❌ ${mentionOf(parsed.sender)} yanlış.`, `❌ ${mentionOf(parsed.sender)} wrong.`)]
  const acik = Math.min(Math.floor(state.yanlis / IPUCU_ARALIGI), state.kelime.length - 1)
  if (state.yanlis % IPUCU_ARALIGI === 0) {
    lines.push(t(`💡 Başlangıç: *${trUpper(state.kelime.slice(0, acik))}…*`, `💡 Starts with: *${trUpper(state.kelime.slice(0, acik))}…*`))
  }

  const result = await yaz({ text: lines.join('\n'), mentions: [parsed.sender] })
  setLastMessage(from, result?.key?.id)
}

/** `.karışık` gövdesi. Çağıran boş oyun yuvasını denetlemiştir. */
export async function start({ sock, msg, from, sender }) {
  const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

  let havuz
  try {
    havuz = JSON.parse(await readFile(VERI, 'utf8')).filter((k) => [...k].length >= MIN_HARF)
  } catch (err) {
    logger.error({ err }, t('games/kelimeler.json okunamadı', 'Could not read games/kelimeler.json'))
    return yaz(t('🔀 Oyun şu an kullanılamıyor.', '🔀 The game is not available right now.'))
  }

  const kelime = havuz[randomInt(havuz.length)]

  const state = startGame(from, {
    type: 'karisik',
    starterJid: sender,
    lastMessageId: null,
    timeoutMs: SURE_MS,
    kelime,
    yanlis: 0,
    finished: false,
    onAnswer: cevapAl,
    summarize: (s) => ({ text: t(`🛑 Oyun elle bitirildi. Kelime: *${trUpper(s.kelime)}*`, `🛑 The game was ended manually. The word was *${trUpper(s.kelime)}*`) }),
    onTimeout: async () => {
      await sock.sendMessage(from, { text: t(`⏱️ 5 dakika doldu. Kelime: *${trUpper(state.kelime)}*`, `⏱️ 5 minutes are up. The word was *${trUpper(state.kelime)}*`) })
    },
  })

  // Dosya okuma bir await noktası: bu arada başka oyun başlamış olabilir.
  if (!state) return yaz(t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.'))

  const result = await yaz([
    t('🔀 *KARIŞIK KELİME*', '🔀 *SCRAMBLED WORD*'),
    '',
    `*${trUpper(harfleriKaristir(kelime)).split('').join(' ')}*`,
    '',
    t(`↩️ Doğru kelimeyi botun son mesajına yaz. İlk bilen +${binlik(oyunTutari(from, XP_KARISIK))} XP alır. ⏱️ 5 dk`, `↩️ Reply to the bot\'s latest message with the right word. The first to get it gets +${binlik(oyunTutari(from, XP_KARISIK))} XP. ⏱️ 5 min`),
  ].join('\n'))

  const id = result?.key?.id
  if (!id) {
    logger.error({ from }, t('Oyun mesajının id\'si alınamadı, karışık iptal edildi', 'Could not get game message id, scramble cancelled'))
    endGame(from)
    return
  }
  setLastMessage(from, id)
}
