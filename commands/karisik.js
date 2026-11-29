import { requireGroup } from '../lib/group.js'
import { getGame } from '../games/gameManager.js'
import { start } from '../games/karisik.js'
import { t } from '../lib/dil.js'

export default {
  name: 'karışık',
  aliases: ['karisik', 'anagram', 'unscramble'],
  en: 'scramble',
  description: t('Harfleri karışmış kelimeyi bul', 'Find the word with scrambled letters'),
  usage: t('.karışık', '.scramble'),
  details: t([
    'Doğru kelimeyi botun son mesajına yanıt olarak yaz.',
    'Her 3 yanlışta baştan bir harf açılır. İlk bilen kurla artan XP alır. Süre 5 dk.',
  ], [
    'Reply to the bot\'s latest message with the correct word.',
    'Every 3 wrong guesses reveal one more letter from the start. The first to guess gets XP that grows with the coin rate. Time limit 5 min.',
  ]),
  category: 'oyun',
  ownerOnly: false,

  async execute({ sock, msg, from, sender, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    if (getGame(from)) {
      await sock.sendMessage(from, { text: t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.') }, { quoted: msg })
      return
    }

    await start({ sock, msg, from, sender })
  },
}
