import { requireGroup } from '../lib/group.js'
import { getGame } from '../games/gameManager.js'
import { start } from '../games/emoji.js'
import { t } from '../lib/dil.js'

export default {
  name: 'emoji',
  aliases: ['emojibulmaca'],
  en: 'emoji',
  description: t('Emojilerden film, dizi ya da şarkı tahmini', 'Guess the movie, series or song from emojis'),
  usage: t('.emoji', '.emoji'),
  details: t([
    'Bot birkaç emoji ve türünü (film/dizi/şarkı) yazar; tahminini botun *son* oyun mesajını yanıtlayarak yaz.',
    'Her 3 yanlışta ipucu açılır: önce harf kalıbı, sonra baş harfler.',
    'Adın tamamı yazılmalı; Türkçe karakter şart değil, bilinen İngilizce adlar da kabul edilir.',
    'İlk bilen kurla artan XP alır. Süre 10 dk.',
  ], [
    'The bot writes some emojis and the type (movie/series/song); reply to the bot\'s *latest* game message with your guess.',
    'A hint opens every 3 wrong guesses: first the letter pattern, then the initials.',
    'Write the full title; accents are optional and known alternative titles count too.',
    'The first to guess gets XP that grows with the coin rate. Time limit 10 min.',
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
