import { binlik } from '../lib/sayi.js'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import logger from '../lib/logger.js'
import { oyunOdulu } from '../lib/stats.js'
import { mentionOf } from '../lib/target.js'
import { endGame, setLastMessage, startGame } from './gameManager.js'
import { katla } from './kimim.js'
import { EN, t, veriYolu } from '../lib/dil.js'

const GAMES_DIR = path.dirname(fileURLToPath(import.meta.url))
const VERI_DOSYASI = veriYolu(GAMES_DIR, 'emoji.json')

const XP_EMOJI = 50
const SURE_MS = 10 * 60_000

// Kaç yanlış tahminde bir yeni ipucu açılır: önce harf kalıbı, sonra baş harfler.
const IPUCU_ARALIGI = 3
const SON_IPUCU = 2

const MAX_GECMIS = 20
const gecmis = new Map()

let bulmacalar = null

/**
 * `games/emoji.json` bir kez okunur: `[{ emoji, type, answer, aliases?[] }]`.
 * Bozuk kayıtlar atılır; hiç kayıt kalmazsa hata atılır.
 */
async function bulmacalariYukle() {
  if (bulmacalar) return bulmacalar

  const parsed = JSON.parse(await readFile(VERI_DOSYASI, 'utf8'))
  if (!Array.isArray(parsed)) throw new Error('games/emoji.json bir JSON dizisi değil')

  const items = parsed
    .filter(
      (item) =>
        item &&
        typeof item.emoji === 'string' && item.emoji.trim() &&
        typeof item.type === 'string' && item.type.trim() &&
        typeof item.answer === 'string' && item.answer.trim(),
    )
    .map((item) => ({
      emoji: item.emoji.trim(),
      type: item.type.trim(),
      answer: item.answer.trim(),
      aliases: Array.isArray(item.aliases)
        ? item.aliases.filter((alias) => typeof alias === 'string' && alias.trim())
        : [],
    }))

  if (!items.length) throw new Error('games/emoji.json kullanılabilir kayıt içermiyor')
  if (items.length !== parsed.length) {
    logger.warn({ atlanan: parsed.length - items.length }, t('Emoji havuzunda geçersiz kayıtlar atlandı', 'Skipped invalid entries in emoji pool'))
  }

  bulmacalar = items
  return bulmacalar
}

/**
 * Tahmin doğru mu? Cevabın ya da alternatiflerinden birinin **tamamı** yazılmalı;
 * "Kurtlar Vadisi" için "vadisi" kabul edilmez. Türkçe karakter ve noktalama önemsiz.
 */
export function emojiTahminDogruMu(guess, answer, aliases = []) {
  const tahmin = katla(guess)
  if (!tahmin) return false
  return [answer, ...aliases].some((cevap) => katla(cevap) === tahmin)
}

/**
 * Cevabın harf kalıbı: harfler `_`, boşluk ve noktalama olduğu gibi kalır.
 * `basHarf` true ise her kelimenin ilk harfi açılır.
 */
export function kalip(answer, basHarf = false) {
  return answer
    .split(' ')
    .map((kelime) =>
      [...kelime]
        .map((ch, i) => (/\p{L}|\p{N}/u.test(ch) ? (basHarf && i === 0 ? (EN ? ch.toUpperCase() : ch.toLocaleUpperCase('tr')) : '_') : ch))
        .join(' '),
    )
    .join('   ')
}

function bulmacaSec(chatJid) {
  const recent = gecmis.get(chatJid) || []
  const taze = bulmacalar.filter((item) => !recent.includes(item.answer))
  const havuz = taze.length ? taze : bulmacalar
  const secim = havuz[Math.floor(Math.random() * havuz.length)]

  recent.push(secim.answer)
  while (recent.length > Math.min(MAX_GECMIS, Math.floor(bulmacalar.length / 2))) recent.shift()
  gecmis.set(chatJid, recent)

  return secim
}

function ipucuMetni(state) {
  const { bulmaca, ipucu } = state
  if (ipucu === 1) return t(`💡 *İPUCU:* \`${kalip(bulmaca.answer)}\``, `💡 *HINT:* \`${kalip(bulmaca.answer)}\``)
  return t(`💡 *İPUCU:* \`${kalip(bulmaca.answer, true)}\``, `💡 *HINT:* \`${kalip(bulmaca.answer, true)}\``)
}

function bitisMetni(state, sebep, baslik = t('😔 Bilen çıkmadı...', '😔 Nobody got it...')) {
  return {
    text: [baslik, '', sebep, `${state.bulmaca.emoji} → *${state.bulmaca.answer}*`].join('\n'),
  }
}

async function cevapla(sock, msg, from, content) {
  return sock.sendMessage(from, content, { quoted: msg })
}

async function cevapAl({ sock, msg, parsed, state, body }) {
  const from = state.chatJid
  if (state.finished) return

  if (emojiTahminDogruMu(body, state.bulmaca.answer, state.bulmaca.aliases)) {
    // Bayrak await'ten önce: aynı anda gelen ikinci doğru cevap boşa düşsün.
    state.finished = true
    endGame(from)
    const kazanc = oyunOdulu({ chatJid: from, userJid: parsed.sender, amount: XP_EMOJI })

    await cevapla(sock, msg, from, {
      text: [
        t('🎉 *DOĞRU!*', '🎉 *CORRECT!*'),
        '',
        t(`🏆 ${mentionOf(parsed.sender)} bildi!`, `🏆 ${mentionOf(parsed.sender)} got it!`),
        `${state.bulmaca.emoji} → *${state.bulmaca.answer}*`,
        `⭐ +${binlik(kazanc)} XP`,
      ].join('\n'),
      mentions: [parsed.sender],
    })
    return
  }

  state.wrongCount += 1
  const lines = [t(`❌ ${mentionOf(parsed.sender)} yanlış.`, `❌ ${mentionOf(parsed.sender)} wrong.`)]

  if (state.wrongCount % IPUCU_ARALIGI === 0 && state.ipucu < SON_IPUCU) {
    state.ipucu += 1
    lines.push('', `${state.bulmaca.emoji}`, ipucuMetni(state))
  }

  const result = await cevapla(sock, msg, from, { text: lines.join('\n'), mentions: [parsed.sender] })
  setLastMessage(from, result?.key?.id)
}

/** `.emoji` komutunun gövdesi. Oyun başlatılamadıysa false döner. */
export async function start({ sock, msg, from, sender }) {
  try {
    await bulmacalariYukle()
  } catch (err) {
    logger.error({ err }, t('Emoji veri dosyası okunamadı', 'Could not read emoji data file'))
    await cevapla(sock, msg, from, { text: t('🧩 Emoji oyunu şu an kullanılamıyor.', '🧩 The emoji game is not available right now.') })
    return false
  }

  const bulmaca = bulmacaSec(from)

  const state = startGame(from, {
    type: 'emoji',
    starterJid: sender,
    lastMessageId: null,
    bulmaca,
    ipucu: 0,
    wrongCount: 0,
    finished: false,
    timeoutMs: SURE_MS,
    onAnswer: cevapAl,
    summarize: (s) => bitisMetni(s, t('🛑 Oyun elle bitirildi.', '🛑 The game was ended manually.'), t('🏁 *OYUN BİTTİ*', '🏁 *GAME OVER*')),
    onTimeout: async () => {
      await sock.sendMessage(from, bitisMetni(state, t('⏱️ 10 dakika doldu.', '⏱️ 10 minutes are up.')))
    },
  })

  if (!state) return false

  const result = await cevapla(sock, msg, from, {
    text: [
      t('🧩 *EMOJİ BULMACA*', '🧩 *EMOJI PUZZLE*'),
      '',
      `${bulmaca.emoji}`,
      '',
      t(`🏷️ Tür: *${bulmaca.type}*`, `🏷️ Type: *${bulmaca.type}*`),
      '',
      t('↩️ Tahminini bu mesaja yanıt olarak yaz.', '↩️ Reply to this message with your guess.'),
      t('💡 Her 3 yanlışta ipucu açılır. ⏱️ Süre 10 dk.', '💡 A hint opens every 3 wrong guesses. ⏱️ Time limit 10 min.'),
    ].join('\n'),
  })

  const id = result?.key?.id
  if (!id) {
    endGame(from)
    logger.error({ from }, t("Oyun mesajının id'si alınamadı, emoji oyunu iptal edildi", 'Could not get game message id, emoji game cancelled'))
    await cevapla(sock, msg, from, { text: t('Oyun başlatılamadı, tekrar dener misin?', 'The game could not start, can you try again?') })
    return false
  }

  setLastMessage(from, id)
  return true
}
