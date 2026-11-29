import { binlik } from '../lib/sayi.js'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import logger from '../lib/logger.js'
import { oyunOdulu } from '../lib/stats.js'
import { mentionOf } from '../lib/target.js'
import { trLower, trUpper } from '../lib/turkishWords.js'
import { endGame, setLastMessage, startGame, touchGame } from './gameManager.js'
import { t, veriYolu } from '../lib/dil.js'

const GAMES_DIR = path.dirname(fileURLToPath(import.meta.url))
// Ayrı havuz yok: .kelime'nin başlangıç kelimeleri kullanılır.
const VERI_DOSYASI = veriYolu(GAMES_DIR, 'kelimeler.json')

const XP_ADAMASMACA = 50
const MAX_YANLIS = 6
// Her tahminde sayaç sıfırlanır (touchGame): süre son tahminden itibaren işler.
const SURE_MS = 10 * 60_000

const HARF = /^[abcçdefgğhıijklmnoöpqrsştuüvwxyz]$/
const KELIME = /^[abcçdefgğhıijklmnoöpqrsştuüvwxyz]{4,10}$/

const ADAM = [
  ['  +---+', '  |   |', '      |', '      |', '      |', '=======' ],
  ['  +---+', '  |   |', '  O   |', '      |', '      |', '=======' ],
  ['  +---+', '  |   |', '  O   |', '  |   |', '      |', '=======' ],
  ['  +---+', '  |   |', '  O   |', ' /|   |', '      |', '=======' ],
  ['  +---+', '  |   |', '  O   |', ' /|\\  |', '      |', '=======' ],
  ['  +---+', '  |   |', '  O   |', ' /|\\  |', ' /    |', '=======' ],
  ['  +---+', '  |   |', '  O   |', ' /|\\  |', ' / \\  |', '=======' ],
].map((satirlar) => satirlar.join('\n'))

let kelimeler = null

async function kelimeleriYukle() {
  if (kelimeler) return kelimeler

  const parsed = JSON.parse(await readFile(VERI_DOSYASI, 'utf8'))
  if (!Array.isArray(parsed)) throw new Error('games/kelimeler.json bir JSON dizisi değil')

  const items = parsed.map((w) => trLower(w)).filter((w) => KELIME.test(w))
  if (!items.length) throw new Error('games/kelimeler.json adam asmacaya uygun kelime içermiyor')

  kelimeler = items
  return kelimeler
}

/** Kelimenin açılmış hali: "k _ l _ m" (büyük harfle). */
export function maske(kelime, tahminler) {
  return [...kelime].map((ch) => (tahminler.has(ch) ? trUpper(ch) : '_')).join(' ')
}

/**
 * Tahmini değerlendirir; durumu (tahminler, yanlış sayısı) değiştirir.
 *
 * @returns {'gecersiz'|'tekrar'|'dogru'|'yanlis'|'kazandi'|'kaybetti'}
 */
export function tahminEt(state, body) {
  const girdi = trLower(body)

  if (HARF.test(girdi)) {
    if (state.tahminler.has(girdi)) return 'tekrar'
    state.tahminler.add(girdi)

    if (!state.kelime.includes(girdi)) {
      state.yanlis += 1
      return state.yanlis >= MAX_YANLIS ? 'kaybetti' : 'yanlis'
    }
    return [...state.kelime].every((ch) => state.tahminler.has(ch)) ? 'kazandi' : 'dogru'
  }

  // Tek kelime, yalnız harf: kelimenin tamamı tahmin ediliyor.
  if (/^\p{L}{2,}$/u.test(girdi)) {
    if (girdi === state.kelime) {
      for (const ch of girdi) state.tahminler.add(ch)
      return 'kazandi'
    }
    state.yanlis += 1
    return state.yanlis >= MAX_YANLIS ? 'kaybetti' : 'yanlis'
  }

  return 'gecersiz'
}

function tahta(state) {
  const yanlislar = [...state.tahminler].filter((ch) => !state.kelime.includes(ch)).map(trUpper)
  return [
    '```',
    ADAM[Math.min(state.yanlis, MAX_YANLIS)],
    '```',
    `🔤 \`${maske(state.kelime, state.tahminler)}\``,
    t(`❌ Yanlış: ${yanlislar.length ? yanlislar.join(', ') : '-'} (${state.yanlis}/${MAX_YANLIS})`, `❌ Wrong: ${yanlislar.length ? yanlislar.join(', ') : '-'} (${state.yanlis}/${MAX_YANLIS})`),
  ]
}

function bitisMetni(state, sebep, baslik = t('💀 *ADAM ASILDI*', '💀 *HANGED*')) {
  return { text: [baslik, '', sebep, t(`🔤 Kelime: *${trUpper(state.kelime)}*`, `🔤 Word: *${trUpper(state.kelime)}*`)].join('\n') }
}

async function cevapla(sock, msg, from, content) {
  return sock.sendMessage(from, content, { quoted: msg })
}

async function cevapAl({ sock, msg, parsed, state, body }) {
  const from = state.chatJid
  if (state.finished) return

  // Değerlendirme senkron: iki tahmin aynı anda gelse de sırayla işlenir.
  const sonuc = tahminEt(state, body)

  if (sonuc === 'gecersiz') {
    const result = await cevapla(sock, msg, from, {
      text: t(`🤔 ${mentionOf(parsed.sender)} tek bir harf ya da kelimenin tamamını yaz.`, `🤔 ${mentionOf(parsed.sender)} type a single letter or the whole word.`),
      mentions: [parsed.sender],
    })
    setLastMessage(from, result?.key?.id)
    return
  }

  if (sonuc === 'kazandi' || sonuc === 'kaybetti') {
    state.finished = true
    endGame(from)

    if (sonuc === 'kazandi') {
      const kazanc = oyunOdulu({ chatJid: from, userJid: parsed.sender, amount: XP_ADAMASMACA })
      await cevapla(sock, msg, from, {
        text: [
          t('🎉 *KURTARILDI!*', '🎉 *SAVED!*'),
          '',
          t(`🏆 ${mentionOf(parsed.sender)} kelimeyi buldu: *${trUpper(state.kelime)}*`, `🏆 ${mentionOf(parsed.sender)} found the word: *${trUpper(state.kelime)}*`),
          `⭐ +${binlik(kazanc)} XP`,
        ].join('\n'),
        mentions: [parsed.sender],
      })
    } else {
      await cevapla(sock, msg, from, {
        text: [...tahta(state), '', bitisMetni(state, t(`☠️ Son tahmin ${mentionOf(parsed.sender)}'den geldi.`, `☠️ The last guess came from ${mentionOf(parsed.sender)}.`)).text].join('\n'),
        mentions: [parsed.sender],
      })
    }
    return
  }

  touchGame(from)

  const ust = {
    tekrar: t(`🔁 ${mentionOf(parsed.sender)} o harf zaten denendi.`, `🔁 ${mentionOf(parsed.sender)} that letter was already tried.`),
    dogru: t(`✅ ${mentionOf(parsed.sender)} doğru harf!`, `✅ ${mentionOf(parsed.sender)} correct letter!`),
    yanlis: t(`❌ ${mentionOf(parsed.sender)} yanlış.`, `❌ ${mentionOf(parsed.sender)} wrong.`),
  }[sonuc]

  const result = await cevapla(sock, msg, from, {
    text: [ust, ...tahta(state)].join('\n'),
    mentions: [parsed.sender],
  })
  setLastMessage(from, result?.key?.id)
}

/** `.adamasmaca` komutunun gövdesi. Oyun başlatılamadıysa false döner. */
export async function start({ sock, msg, from, sender }) {
  try {
    await kelimeleriYukle()
  } catch (err) {
    logger.error({ err }, t('Adam asmaca kelime dosyası okunamadı', 'Could not read hangman word file'))
    await cevapla(sock, msg, from, { text: t('🪢 Adam asmaca şu an kullanılamıyor.', '🪢 Hangman is not available right now.') })
    return false
  }

  const state = startGame(from, {
    type: 'adamasmaca',
    starterJid: sender,
    lastMessageId: null,
    kelime: kelimeler[Math.floor(Math.random() * kelimeler.length)],
    tahminler: new Set(),
    yanlis: 0,
    finished: false,
    timeoutMs: SURE_MS,
    onAnswer: cevapAl,
    summarize: (s) => bitisMetni(s, t('🛑 Oyun elle bitirildi.', '🛑 The game was ended manually.'), t('🏁 *OYUN BİTTİ*', '🏁 *GAME OVER*')),
    onTimeout: async () => {
      await sock.sendMessage(from, bitisMetni(state, t('⏱️ 10 dakika tahmin gelmedi.', '⏱️ No guesses for 10 minutes.'), t('⌛ *SÜRE DOLDU*', '⌛ *TIME IS UP*')))
    },
  })

  if (!state) return false

  const result = await cevapla(sock, msg, from, {
    text: [
      t('🪢 *ADAM ASMACA*', '🪢 *HANGMAN*'),
      ...tahta(state),
      '',
      t(`↩️ Bu mesaja yanıt olarak bir harf ya da kelimenin tamamını yaz. ${state.kelime.length} harfli.`, `↩️ Reply to this message with a letter or the whole word. ${state.kelime.length} letters.`),
      t(`💀 ${MAX_YANLIS} yanlışta adam asılır.`, `💀 ${MAX_YANLIS} mistakes and the man is hanged.`),
    ].join('\n'),
  })

  const id = result?.key?.id
  if (!id) {
    endGame(from)
    logger.error({ from }, t("Oyun mesajının id'si alınamadı, adam asmaca iptal edildi", 'Could not get game message id, hangman cancelled'))
    await cevapla(sock, msg, from, { text: t('Oyun başlatılamadı, tekrar dener misin?', 'The game could not start, can you try again?') })
    return false
  }

  setLastMessage(from, id)
  return true
}
