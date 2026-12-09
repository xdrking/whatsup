import { sansliMi } from '../lib/sahipSans.js'
import { requireGroup } from '../lib/group.js'
import { IKILI_CARPAN, kumarOyna, MIN_BAHIS, SEMBOLLER, slotCevir, varlikAyir } from '../lib/kumar.js'
import { t } from '../lib/dil.js'

export default {
  name: 'slot',
  en: 'slot',
  aliases: ['slots', 'kumar', 'makine'],
  description: t('XP\'ne slot makinesi çevir', 'Spin the slot machine with your XP'),
  usage: t('.slot <miktar|hepsi|yarısı>', '.slot <amount|all|half>'),
  details: t([
    'Üç makara döner. Üçü aynı gelirse büyük ödül, ikisi aynıysa bahsin ' +
      `${IKILI_CARPAN} katı geri döner.`,
    'Üçlü ödüller: ' + SEMBOLLER.map((x) => `${x.s} ${x.uclu}x`).join('  '),
    `\`hepsi\` bütün XP'ni, \`yarısı\` yarısını basar. En az ${MIN_BAHIS} XP.`,
    '🪙 Coin ya da mülkle de oynanır: `.slot 5 coin`, `.slot ev`. Mülk kaybedilirse bota geçer, kazanılırsa mülk kalır, kazanç coin olarak gelir.',
  ], [
    `Three reels spin. Three of a kind pays big, two of a kind returns ${IKILI_CARPAN}x your bet.`,
    'Three of a kind: ' + SEMBOLLER.map((x) => `${x.s} ${x.uclu}x`).join('  '),
    `\`all\` bets all your XP, \`half\` bets half. Minimum ${MIN_BAHIS} XP.`,
    '🪙 You can also bet coins or property: `.slot 5 coins`, `.slot house`. A lost property goes to the house; if you win you keep it and the winnings come as coins.',
  ]),
  category: 'kumar',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    await kumarOyna({
      oyun: 'slot',
      sock, msg, from, sender,
      sahip: sansliMi(sender, parsed.senderPn),
      miktarArg: args[0],
      varlik: varlikAyir(args).varlik,
      cevir: () => slotCevir(),
      anlat: (s) => {
        const satir = [`🎰 [ ${s.makaralar.join(' | ')} ]`]
        if (s.carpan >= 25) satir.push('💥 *JACKPOT!*')
        else if (s.carpan > IKILI_CARPAN) satir.push(t(`🔥 Üçlü! *${s.carpan}x*`, `🔥 Three of a kind! *${s.carpan}x*`))
        else if (s.carpan) satir.push(t(`İkili: *${s.carpan}x*`, `Pair: *${s.carpan}x*`))
        return satir
      },
    })
  },
}
