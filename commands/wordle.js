import logger from '../lib/logger.js'
import { requireGroup } from '../lib/group.js'
import { HARF, wordleOyna } from '../games/wordle.js'
import { ayarDeger } from '../lib/ayarlar.js'
import { t } from '../lib/dil.js'

export default {
  name: 'wordle',
  aliases: ['gününkelimesi', 'gununkelimesi', 'kelimebul'],
  en: 'wordle',
  description: t('Günün 5 harfli kelimesini grupça bul, ilk bilen kazanır', 'Find the 5-letter word of the day together, the first to solve it wins'),
  usage: t('.wordle <kelime>', '.wordle <word>'),
  get details() {
    return t([
    '🟩 *Nasıl oynanır*',
    `1. Her gün herkes için aynı ${HARF} harfli Türkçe kelime var. Grupta tek ortak tahta vardır.`,
    '2. `.wordle kelime` ile tahmin yaz, bot tahtaya renkli satırı ekler:',
    '   🟩 harf doğru yerde  •  🟨 kelimede var, yeri yanlış  •  ⬛ kelimede yok',
    '3. Herkes aynı tahtaya yazar, birbirinin satırından ipucu alır. Kelimeyi ilk bilen ödülü alır ve kelime o gün kapanır.',
    `Kişi başı günde ${ayarDeger('wordleHak')} hak. Sözlükte olmayan kelime hak yakmaz.`,
    'Grup ne kadar az tahminde bulursa ödül o kadar büyük.',
    '`.wordle` tek başına tahtayı ve kalan hakkını gösterir.',
  ], [
    '🟩 *How to play*',
    `1. Every day there is the same ${HARF}-letter word for everyone. The group shares one board.`,
    '2. Guess with `.wordle word`, the bot adds a colored row to the board:',
    '   🟩 right letter, right spot  •  🟨 in the word, wrong spot  •  ⬛ not in the word',
    '3. Everyone writes on the same board and uses each other\'s rows as hints. The first to solve it gets the prize and the word closes for the day.',
    `${ayarDeger('wordleHak')} guesses per person per day. Words not in the dictionary don't use a guess.`,
    'The fewer guesses the group needs, the bigger the prize.',
    '`.wordle` alone shows the board and your guesses left.',
  ])
  },
  category: 'oyun',
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    try {
      const cevap = await wordleOyna({ from, sender, tahmin: args.length > 1 ? args.join(' ') : args[0] })
      await sock.sendMessage(from, cevap, { quoted: msg })
    } catch (err) {
      logger.error({ err, from }, t('.wordle başarısız', '.wordle failed'))
      await sock.sendMessage(from, { text: t('🟩 Wordle şu an açılamadı.', '🟩 Wordle could not be opened right now.') }, { quoted: msg })
    }
  },
}
