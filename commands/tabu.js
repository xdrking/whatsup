import { requireGroup } from '../lib/group.js'
import { getGame } from '../games/gameManager.js'
import { start } from '../games/tabu.js'
import { t } from '../lib/dil.js'

export default {
  name: 'tabu',
  aliases: [],
  en: 'taboo',
  description: t('Yasaklı sözcükleri kullanmadan kelime anlat', 'Describe a word without using the taboo words'),
  usage: t('.tabu', '.taboo'),
  details: t([
    '1. `.tabu` yazan anlatıcı olur. Bot kelimeyi ve 5 yasaklı sözcüğü ona özelden yollar.',
    '2. Anlatan ipuçlarını, diğerleri tahminlerini gruptaki tabu mesajına *yanıt olarak* yazar.',
    '3. Anlatan yasaklı sözcüğü ya da kelimenin kendisini (ekli hali dahil) yazarsa oyun biter.',
    '4. Anlatan aynı mesaja `pas` yazarak kartı 2 kez değiştirebilir.',
    '5. İlk bilen ve anlatan XP alır. Süre 3 dakika.',
  ], [
    '1. Whoever types `.taboo` is the describer. The bot sends them the word and 5 taboo words in private.',
    '2. The describer gives clues and the others guess, all as *replies* to the taboo message in the group.',
    '3. If the describer writes a taboo word or the word itself (including with endings), the game ends.',
    '4. The describer can reply `pass` to the same message to change the card twice.',
    '5. The first to guess and the describer get XP. Time limit 3 minutes.',
  ]),
  category: 'oyun',
  cooldown: 300,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    if (getGame(from)) {
      await sock.sendMessage(from, { text: t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.') }, { quoted: msg })
      return
    }

    await start({ sock, msg, from, sender, senderPn: parsed.senderPn })
  },
}
