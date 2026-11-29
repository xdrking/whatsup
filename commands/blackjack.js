import { sansliMi } from '../lib/sahipSans.js'
import { requireGroup } from '../lib/group.js'
import { kumarEngeli, MIN_BAHIS, miktarCoz } from '../lib/kumar.js'
import { getStats, kumarYasagi } from '../lib/stats.js'
import { getGame } from '../games/gameManager.js'
import { start } from '../games/blackjack.js'
import { t } from '../lib/dil.js'

export default {
  name: 'blackjack',
  en: 'blackjack',
  aliases: ['bj', '21'],
  description: t('Krupiyeye karşı 21 — XP\'ne blackjack oyna', 'Play 21 against the dealer with your XP'),
  usage: t('.blackjack <miktar|hepsi|yarısı>', '.blackjack <amount|all|half>'),
  details: t([
    'Botun mesajına `kart` yazarsan kart çekersin, `dur` yazarsan krupiye oynar.',
    '21\'e en yakın kazanır, 21\'i geçen yanar. Krupiye 17\'de durur.',
    'Kazanç 2x, ilk iki kartla 21 (blackjack) 2.5x, beraberlikte bahis geri döner.',
    `Süre 3 dk; dolarsa el \`dur\` sayılır. En az ${MIN_BAHIS} XP. Grupta aynı anda tek oyun.`,
  ], [
    'Reply `hit` to the bot\'s message to draw a card, `stand` to let the dealer play.',
    'Closest to 21 wins, over 21 busts. The dealer stands on 17.',
    'A win pays 2x, 21 with the first two cards (blackjack) 2.5x, a push returns the bet.',
    `Time limit 3 min; if it runs out the hand counts as \`stand\`. Minimum ${MIN_BAHIS} XP. One game per group at a time.`,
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
    if (engel) return yaz(`🃏 ${engel}`)

    const cozum = miktarCoz(args[0], xp)
    if (cozum.hata) return yaz(`🃏 ${cozum.hata}`)

    await start({ sock, msg, from, sender, sansli: sansliMi(sender, parsed.senderPn), miktar: cozum.miktar })
  },
}
