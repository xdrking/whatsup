import { jidNormalizedUser } from '@whiskeysockets/baileys'
import { requireGroup } from '../lib/group.js'
import { resolveTargets } from '../lib/target.js'
import { getGame } from '../games/gameManager.js'
import { start } from '../games/duello.js'
import { t } from '../lib/dil.js'

export default {
  name: 'düello',
  aliases: ['duello', 'kapışma', 'kapisma'],
  en: 'duel',
  description: t('Biriyle hızlı matematik düellosu — ilk doğru cevap kazanır', 'A quick math duel with someone — the first correct answer wins'),
  usage: t('.düello @kişi  —  ya da bir mesajı yanıtlayarak .düello', '.duel @someone  —  or reply to a message with .duel'),
  details: t([
    'İkinize aynı işlem sorulur (toplama, çıkarma ya da çarpma).',
    'Cevabı botun düello mesajını yanıtlayarak sayıyla yazın.',
    'İlk doğru cevap kurla artan XP kazanır. Herkesin tek hakkı var; ikiniz de yanlış derseniz berabere.',
    '2 dakikada cevap gelmezse düello kapanır. Seyircilerin cevabı sayılmaz.',
  ], [
    'You both get the same problem (addition, subtraction or multiplication).',
    'Reply to the bot\'s duel message with the number.',
    'The first correct answer wins XP that grows with the coin rate. Everyone gets one try; if you both miss it\'s a draw.',
    'The duel closes if nobody answers in 2 minutes. Spectators\' answers don\'t count.',
  ]),
  category: 'oyun',
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    const [rakip] = resolveTargets(parsed, { args, limit: 1 })
    const bot = jidNormalizedUser(sock.user?.id || '')

    let hata = null
    if (!rakip) hata = t('Kime meydan okuyorsun? `.düello @kişi` yaz ya da birinin mesajını yanıtla.', 'Who are you challenging? Type `.duel @someone` or reply to someone\'s message.')
    else if (rakip === sender) hata = t('Kendinle düello olmaz 🙃', 'You can\'t duel yourself 🙃')
    else if (rakip === bot) hata = t('Benimle mi? Hesap makinesiyle yarışılmaz 🤖', 'Me? You can\'t race a calculator 🤖')
    else if (getGame(from)) hata = t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.')

    if (hata) {
      await sock.sendMessage(from, { text: hata }, { quoted: msg })
      return
    }

    await start({ sock, msg, from, sender, rakip })
  },
}
