import { sansliMi } from '../lib/sahipSans.js'
import { requireGroup } from '../lib/group.js'
import { argumanlariAyir, KAZI_ODULLERI, kaziCevir, kumarOyna, MIN_BAHIS, varlikAyir } from '../lib/kumar.js'
import { t } from '../lib/dil.js'

export default {
  name: 'kazı',
  en: 'scratch',
  aliases: ['kazi', 'kazıkazan', 'kazikazan', 'scratchcard'],
  description: t('Kazı kazan kartı — 3 aynı sembol kazandırır', 'Scratch card — 3 matching symbols win'),
  usage: t('.kazı <miktar|hepsi|yarısı>', '.scratch <amount|all|half>'),
  details: t([
    '9 kutulu kart açılır, 3 aynı sembol çıkarsa ödül senindir.',
    'Ödüller: ' + KAZI_ODULLERI.map((o) => `${o.s} ${o.carpan}x`).join('  '),
    `\`hepsi\` bütün XP'ni, \`yarısı\` yarısını basar. En az ${MIN_BAHIS} XP.`,
    '🪙 Coin ya da mülkle de oynanır: `.kazı 5 coin`, `.kazı villa`. Mülk kaybedilirse bota geçer, kazanılırsa mülk kalır, kazanç coin olarak gelir.',
  ], [
    'A 9-box card is revealed; 3 matching symbols win.',
    'Prizes: ' + KAZI_ODULLERI.map((o) => `${o.s} ${o.carpan}x`).join('  '),
    `\`all\` bets all your XP, \`half\` bets half. Minimum ${MIN_BAHIS} XP.`,
    '🪙 You can also bet coins or property: `.scratch 5 coins`, `.scratch villa`. A lost property goes to the house; if you win you keep it and the winnings come as coins.',
  ]),
  category: 'kumar',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    await kumarOyna({
      oyun: 'kazı',
      sock, msg, from, sender,
      sahip: sansliMi(sender, parsed.senderPn),
      miktarArg: argumanlariAyir(args).miktar,
      varlik: varlikAyir(args).varlik,
      cevir: () => kaziCevir(),
      anlat: (s) => {
        const k = s.kutular
        const satir = [t('🎟️ *KAZI KAZAN*', '🎟️ *SCRATCH CARD*'), '', k.slice(0, 3).join(' '), k.slice(3, 6).join(' '), k.slice(6).join(' ')]
        if (s.sembol) satir.push('', t(`Üç ${s.sembol}: *${s.carpan}x*`, `Three ${s.sembol}: *${s.carpan}x*`))
        return satir
      },
    })
  },
}
