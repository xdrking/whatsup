import { requireGroup } from '../lib/group.js'
import { getGame } from '../games/gameManager.js'
import { start } from '../games/sayioyunu.js'
import { t } from '../lib/dil.js'

export default {
  name: 'sayıoyunu',
  aliases: ['sayioyunu', 'işlem', 'islem', 'countdown'],
  en: 'numbers',
  description: t('Verilen sayılarla hedefe ulaş', 'Reach the target with the given numbers'),
  usage: t('.sayıoyunu', '.numbers'),
  details: t([
    'Bot 5 sayı ve bir hedef verir; işlemi botun son mesajına yanıt olarak yaz.',
    'Örnek: `(25 + 5) * 3`. Her sayı bir kez kullanılır, hepsi şart değil. + - * / ve parantez geçerli.',
    'İlk bulan kurla artan XP alır. Süre 5 dk.',
  ], [
    'The bot gives 5 numbers and a target; reply to the bot\'s latest message with your calculation.',
    'Example: `(25 + 5) * 3`. Each number can be used once, you don\'t have to use all. + - * / and parentheses work.',
    'The first to find it gets XP that grows with the coin rate. Time limit 5 min.',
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
