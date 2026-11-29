import { binlik, tutarGecerli } from '../lib/sayi.js'
import { jidNormalizedUser } from '@whiskeysockets/baileys'
import { requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import { kumarEngeli, MIN_BAHIS, MIN_KUMAR_BAKIYESI } from '../lib/kumar.js'
import { getStats, kumarYasagi } from '../lib/stats.js'
import { resolveTargets } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import { getGame } from '../games/gameManager.js'
import { start } from '../games/vs.js'
import { HEPSI, t, YARISI } from '../lib/dil.js'

const TUMU = HEPSI

export default {
  name: 'vs',
  aliases: ['meydan', 'kapış'],
  en: 'vs',
  description: t('Biriyle XP bahsine gir — kazanan rakibinin XP\'sini alır', 'Challenge someone to an XP bet — the winner takes the other\'s XP'),
  usage: t('.vs @kişi <miktar|hepsi|yarısı>  —  bir mesajı yanıtlayarak .vs <miktar>', '.vs @user <amount|all|half>  —  replying to a message .vs <amount>'),
  details: t([
    'Örnek: `.vs @ali 100`. Rakip 60 sn içinde botun mesajına `kabul` ya da `red` yazar.',
    '`hepsi` ve `yarısı` senin cüzdanına göre hesaplanır, rakibin de o kadar XP\'si olmalı.',
    'Kabul ederse yazı-tura atılır: kazanan +100, kaybeden −100 XP.',
    `Kabul edilmeden XP'ye dokunulmaz. En az ${MIN_BAHIS} XP, iki tarafın da XP'si yetmeli.`,
  ], [
    'Example: `.vs @ali 100`. The opponent replies `accept` or `decline` to the bot\'s message within 60 s.',
    '`all` and `half` are counted from your wallet, the opponent needs as much XP too.',
    'If accepted, a coin is flipped: the winner +100, the loser −100 XP.',
    `XP is untouched until accepted. At least ${MIN_BAHIS} XP, both sides need enough XP.`,
  ]),
  category: 'kumar',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
    if (!metadata) return

    // `args` verilmez: miktar 8+ haneliyse elle yazılmış numara sanılırdı.
    const [hedef] = resolveTargets(parsed)
    const rakip = hedef && uyeKimligiBul(metadata, hedef)
    const xp = getStats(from, sender).xp

    const miktarArg = args.map((a) => trLower(a)).find((a) => /^\d+$/.test(a) || TUMU.has(a) || YARISI.has(a))
    const miktar = TUMU.has(miktarArg) ? xp : YARISI.has(miktarArg) ? Math.floor(xp / 2) : Number(miktarArg)

    let hata = null
    if (!hedef || !tutarGecerli(miktar)) hata = t('Kullanım: `.vs @kişi <miktar>`', 'Usage: `.vs @user <amount>`')
    else if (!rakip) hata = t('❌ Bu kişi grupta bulunamadı.', '❌ That person is not in the group.')
    else if (rakip === sender) hata = t('Kendinle bahse giremezsin 🙃', 'You can\'t bet against yourself 🙃')
    else if (rakip === jidNormalizedUser(sock.user?.id || '')) hata = t('Kasa bu masaya oturmaz 🤖', 'The house doesn\'t sit at this table 🤖')
    else if (kumarEngeli(xp, kumarYasagi(from, sender))) hata = kumarEngeli(xp, kumarYasagi(from, sender))
    else if (kumarEngeli(getStats(from, rakip).xp, kumarYasagi(from, rakip))) hata = t(`❌ Rakibin kumar oynayamıyor: cüzdanında ${MIN_KUMAR_BAKIYESI} XP yok ya da kumar yasağı var.`, `❌ Your opponent can\'t gamble: they don\'t have ${MIN_KUMAR_BAKIYESI} XP or they are banned from gambling.`)
    else if (miktar < MIN_BAHIS) hata = t(`En az ${MIN_BAHIS} XP basabilirsin.`, `The minimum bet is ${MIN_BAHIS} XP.`)
    else if (miktar > xp) hata = t(`O kadar XP'n yok. Senin XP'n: ${binlik(xp)}`, `You don\'t have that much XP. You have: ${binlik(xp)}`)
    else if (getStats(from, rakip).xp < miktar) hata = t('❌ Rakibin o kadar XP\'si yok.', '❌ Your opponent doesn\'t have that much XP.')
    else if (getGame(from)) hata = t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.')

    if (hata) return yaz(hata)

    await start({ sock, msg, from, sender, rakip, miktar })
  },
}
