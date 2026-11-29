import { requireGroup } from '../lib/group.js'
import { getGame } from '../games/gameManager.js'
import { start } from '../games/tahmin.js'
import { t } from '../lib/dil.js'

export default {
  name: 'tahmin',
  aliases: ['sayıtahmin', 'sayitahmin', 'numberguess'],
  en: 'guess',
  description: t('Botun tuttuğu 1-100 arası sayıyı bul', 'Find the number the bot picked between 1 and 100'),
  usage: t('.tahmin', '.guess'),
  details: t([
    'Tahminini botun son mesajına yanıt olarak yaz, bot yukarı ya da aşağı der.',
    'İlk bilen kurla artan XP alır. 10 dk tahmin gelmezse oyun kapanır.',
  ], [
    'Reply to the bot\'s latest message with your guess, the bot says higher or lower.',
    'The first to get it gets XP that grows with the coin rate. The game closes after 10 min without guesses.',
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
