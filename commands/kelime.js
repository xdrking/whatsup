import { requireGroup } from '../lib/group.js'
import { getGame } from '../games/gameManager.js'
import { start } from '../games/kelime.js'
import { t } from '../lib/dil.js'

export default {
  name: 'kelime',
  aliases: ['kelimeoyunu', 'zincir', 'wordchain'],
  en: 'word',
  description: t('Türkçe kelime zinciri oyunu başlatır', 'Starts a word chain game'),
  usage: t('.kelime', '.word'),
  details: t([
    'Bot bir başlangıç kelimesi verir; botun *son* oyun mesajını yanıtlayarak devam edilir.',
    'Kelimen öncekinin son harfiyle başlamalı (ğ ile biterse bir önceki harfle).',
    'Tek kelime olmalı, daha önce kullanılmamış olmalı ve TDK sözlüğünde bulunmalı.',
    'Aynı kişi art arda en çok 10 kelime söyler, başkası geçerli bir kelime yazınca hakkı yenilenir.',
    'Her geçerli kelime kurla artan XP verir. Son geçerli kelimeden 1 saat sonra oyun kapanır.',
  ], [
    'The bot gives a starting word; continue by replying to the bot\'s *latest* game message.',
    'Your word must start with the last letter of the previous one.',
    'It must be a single word, not used before, and found in the dictionary.',
    'Every valid word gives XP that grows with the coin rate. The game closes 1 hour after the last valid word.',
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
