import { binlik, tutarGecerli } from '../lib/sayi.js'
import { jidNormalizedUser } from '@whiskeysockets/baileys'
import { requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import { kumarEngeli, MIN_BAHIS, MIN_KUMAR_BAKIYESI } from '../lib/kumar.js'
import { getStats, kumarYasagi } from '../lib/stats.js'
import { resolveTargets } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import { getGame } from '../games/gameManager.js'
import { start } from '../games/vs.js'
import { t } from '../lib/dil.js'

const TUMU = new Set(['hepsi', 'all', 'hep', 'allin'])
const YARISI = new Set(['yarısı', 'yarisi', 'yarı', 'yari'])

export default {
  name: 'vs',
  aliases: ['meydan', 'kapış'],
  description: 'Biriyle XP bahsine gir — kazanan rakibinin XP\'sini alır',
  usage: '.vs @kişi <miktar|hepsi|yarısı>  —  bir mesajı yanıtlayarak .vs <miktar>',
  details: [
    'Örnek: `.vs @ali 100`. Rakip 60 sn içinde botun mesajına `kabul` ya da `red` yazar.',
    '`hepsi` ve `yarısı` senin cüzdanına göre hesaplanır, rakibin de o kadar XP\'si olmalı.',
    'Kabul ederse yazı-tura atılır: kazanan +100, kaybeden −100 XP.',
    `Kabul edilmeden XP'ye dokunulmaz. En az ${MIN_BAHIS} XP, iki tarafın da XP'si yetmeli.`,
  ],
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
    if (!hedef || !tutarGecerli(miktar)) hata = 'Kullanım: `.vs @kişi <miktar>`'
    else if (!rakip) hata = t('❌ Bu kişi grupta bulunamadı.', '❌ That person is not in the group.')
    else if (rakip === sender) hata = 'Kendinle bahse giremezsin 🙃'
    else if (rakip === jidNormalizedUser(sock.user?.id || '')) hata = 'Kasa bu masaya oturmaz 🤖'
    else if (kumarEngeli(xp, kumarYasagi(from, sender))) hata = kumarEngeli(xp, kumarYasagi(from, sender))
    else if (kumarEngeli(getStats(from, rakip).xp, kumarYasagi(from, rakip))) hata = `❌ Rakibin kumar oynayamıyor: cüzdanında ${MIN_KUMAR_BAKIYESI} XP yok ya da kumar yasağı var.`
    else if (miktar < MIN_BAHIS) hata = `En az ${MIN_BAHIS} XP basabilirsin.`
    else if (miktar > xp) hata = `O kadar XP'n yok. Senin XP'n: ${binlik(xp)}`
    else if (getStats(from, rakip).xp < miktar) hata = '❌ Rakibin o kadar XP\'si yok.'
    else if (getGame(from)) hata = t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.')

    if (hata) return yaz(hata)

    await start({ sock, msg, from, sender, rakip, miktar })
  },
}
