import { sansliMi } from '../lib/sahipSans.js'
import { requireGroup } from '../lib/group.js'
import { kumarEngeli, MIN_BAHIS, miktarCoz } from '../lib/kumar.js'
import { getStats, kumarYasagi } from '../lib/stats.js'
import { getGame } from '../games/gameManager.js'
import { KUTU, MAYIN, mayinCarpani, start } from '../games/mayin.js'
import { t } from '../lib/dil.js'

export default {
  name: 'mayın',
  en: 'mines',
  aliases: ['mayin', 'mayıntarlası', 'minesweeper'],
  description: t('Kutu aç, çarpan büyüsün; mayına basarsan bahis yanar', 'Open boxes to grow the multiplier; hit a mine and the bet is gone'),
  usage: t('.mayın <miktar|hepsi|yarısı>', '.mines <amount|all|half>'),
  details: t([
    `${KUTU} kutuda ${MAYIN} mayın var. Botun mesajına kutu numarası yazarak kutu açarsın.`,
    `Her güvenli kutu çarpanı artırır: ${mayinCarpani(1)}x, ${mayinCarpani(2)}x, ${mayinCarpani(3)}x…`,
    '`çek` yazınca kazancı alırsın. Mayına basarsan bahsin tamamı gider.',
    `Süre 3 dk; dolarsa kazanç otomatik çekilir. En az ${MIN_BAHIS} XP. Grupta aynı anda tek oyun.`,
  ], [
    `There are ${MAYIN} mines in ${KUTU} boxes. Reply to the bot's message with a box number to open it.`,
    `Every safe box raises the multiplier: ${mayinCarpani(1)}x, ${mayinCarpani(2)}x, ${mayinCarpani(3)}x…`,
    'Type `cash` to take your winnings. Hit a mine and the whole bet is gone.',
    `Time limit 3 min; if it runs out the winnings are cashed out automatically. Minimum ${MIN_BAHIS} XP. One game per group at a time.`,
  ]),
  category: 'kumar',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })
    if (getGame(from)) return yaz(t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.'))

    const { xp } = getStats(from, sender)
    const engel = kumarEngeli(xp, kumarYasagi(from, sender))
    if (engel) return yaz(`💣 ${engel}`)

    const cozum = miktarCoz(args[0], xp)
    if (cozum.hata) return yaz(`💣 ${cozum.hata}`)

    await start({ sock, msg, from, sender, sansli: sansliMi(sender, parsed.senderPn), miktar: cozum.miktar })
  },
}
