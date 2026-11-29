import { requireGroup } from '../lib/group.js'
import { getGame } from '../games/gameManager.js'
import { start } from '../games/kimim.js'
import { t } from '../lib/dil.js'

export default {
  name: 'kimim',
  aliases: ['kimimben', 'guesswho'],
  en: 'whoami',
  description: t('Karakter tahmin oyunu başlatır', 'Starts a guess-the-character game'),
  usage: t('.kimim', '.whoami'),
  details: t([
    'Bot bir ünlü seçer ve ipucu verir; tahminini botun *son* oyun mesajını yanıtlayarak yaz.',
    'Her 3 yanlış tahminde yeni ipucu açılır.',
    'Tam ad, soyad ya da ad + soyad kabul edilir; Türkçe karakter kullanmak şart değil.',
    'Doğru bilen kurla artan XP alır. 1 saat içinde bilen çıkmazsa cevap söylenir.',
  ], [
    'The bot picks a famous person or character and gives a hint; reply to the bot\'s *latest* game message with your guess.',
    'A new hint opens every 3 wrong guesses.',
    'Full name, last name or first + last name are accepted; accents are optional.',
    'Whoever guesses right gets XP that grows with the coin rate. If nobody gets it in 1 hour the answer is revealed.',
  ]),
  category: 'oyun',
  ownerOnly: false,

  async execute({ sock, msg, from, sender, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    if (getGame(from)) {
      await sock.sendMessage(
        from,
        { text: t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.') },
        { quoted: msg },
      )
      return
    }

    await start({ sock, msg, from, sender })
  },
}
