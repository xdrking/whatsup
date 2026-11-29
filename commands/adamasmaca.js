import { requireGroup } from '../lib/group.js'
import { getGame } from '../games/gameManager.js'
import { start } from '../games/adamasmaca.js'
import { t } from '../lib/dil.js'

export default {
  name: 'adamasmaca',
  aliases: ['adam', 'asmaca'],
  en: 'hangman',
  description: t('Grupça harf tahminli adam asmaca', 'Group hangman with letter guesses'),
  usage: t('.adamasmaca', '.hangman'),
  details: t([
    'Bot gizli bir kelime seçer; botun *son* oyun mesajını yanıtlayarak bir harf (ör. `a`) ya da kelimenin tamamını yaz.',
    'Yanlış harf ve yanlış kelime tahmini aynı cezayı alır; 6 yanlışta adam asılır.',
    'Kelimeyi tamamlayan kurla artan XP alır. 10 dk tahmin gelmezse oyun kapanır.',
  ], [
    'The bot picks a secret word; reply to the bot\'s *latest* game message with a letter (e.g. `a`) or the whole word.',
    'A wrong letter and a wrong word guess cost the same; 6 mistakes and the man is hanged.',
    'Whoever completes the word gets XP that grows with the coin rate. The game closes after 10 min without guesses.',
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
