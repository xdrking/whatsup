import { jidNormalizedUser } from '@whiskeysockets/baileys'
import { requireGroup } from '../lib/group.js'
import { resolveTargets } from '../lib/target.js'
import { getGame } from '../games/gameManager.js'
import { start } from '../games/duello.js'
import { t } from '../lib/dil.js'

export default {
  name: 'düello',
  aliases: ['duello', 'kapışma', 'kapisma'],
  description: 'Biriyle hızlı matematik düellosu — ilk doğru cevap kazanır',
  usage: '.düello @kişi  —  ya da bir mesajı yanıtlayarak .düello',
  details: [
    'İkinize aynı işlem sorulur (toplama, çıkarma ya da çarpma).',
    'Cevabı botun düello mesajını yanıtlayarak sayıyla yazın.',
    'İlk doğru cevap kurla artan XP kazanır. Herkesin tek hakkı var; ikiniz de yanlış derseniz berabere.',
    '2 dakikada cevap gelmezse düello kapanır. Seyircilerin cevabı sayılmaz.',
  ],
  category: 'oyun',
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    const [rakip] = resolveTargets(parsed, { args, limit: 1 })
    const bot = jidNormalizedUser(sock.user?.id || '')

    let hata = null
    if (!rakip) hata = 'Kime meydan okuyorsun? `.düello @kişi` yaz ya da birinin mesajını yanıtla.'
    else if (rakip === sender) hata = 'Kendinle düello olmaz 🙃'
    else if (rakip === bot) hata = 'Benimle mi? Hesap makinesiyle yarışılmaz 🤖'
    else if (getGame(from)) hata = t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.')

    if (hata) {
      await sock.sendMessage(from, { text: hata }, { quoted: msg })
      return
    }

    await start({ sock, msg, from, sender, rakip })
  },
}
