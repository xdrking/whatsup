import { sansliMi } from '../lib/sahipSans.js'
import { requireGroup } from '../lib/group.js'
import { argumanlariAyir, BARBUT, barbutAt, kumarOyna, MIN_BAHIS, MIN_KUMAR_BAKIYESI, varlikAyir } from '../lib/kumar.js'
import { t } from '../lib/dil.js'

const YUZ = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅']
const zarYaz = ([a, b]) => `${YUZ[a]} ${YUZ[b]}  ${a}-${b}`
const liste = (kazanan) => BARBUT.filter((x) => (x.carpan > 0) === kazanan).map((x) => x.zar.join('-') + (kazanan ? t(` (${String(x.carpan).replace('.', ',')}x)`, ` (${x.carpan}x)`) : '')).join(', ')

export default {
  name: 'barbut',
  en: 'barbut',
  aliases: [],
  description: t('İki zar: 3-3, 5-5, 6-6, 6-5 kazandırır, 1-1, 2-2, 4-4, 1-2 yakar', 'Two dice: 3-3, 5-5, 6-6, 6-5 win, 1-1, 2-2, 4-4, 1-2 lose'),
  usage: t('.barbut <miktar|hepsi|yarısı>', '.barbut <amount|all|half>'),
  details: t([
    '🎲 *Nasıl oynanır*',
    '1. `.barbut <miktar>` yaz, zarlar atılır.',
    `2. Kazandıran zar: ${liste(true)}`,
    `3. Yakan zar: ${liste(false)}`,
    '4. Başka zar gelirse boştur, karar veren zar gelene kadar yeniden atılır.',
    `En az ${MIN_BAHIS} XP basılır, cüzdanda en az ${MIN_KUMAR_BAKIYESI} XP olmalı.`,
    '🪙 Coin ya da mülkle de oynanır: `.barbut 5 coin`, `.barbut ev`. Mülk kaybedilirse bota geçer, kazanılırsa mülk kalır, kazanç coin olarak gelir.',
  ], [
    '🎲 *How to play*',
    '1. Type `.barbut <amount>` and the dice are thrown.',
    `2. Winning rolls: ${liste(true)}`,
    `3. Losing rolls: ${liste(false)}`,
    '4. Anything else is a blank and is thrown again until a deciding roll comes.',
    `Minimum bet ${MIN_BAHIS} XP, and you need at least ${MIN_KUMAR_BAKIYESI} XP in your wallet.`,
    '🪙 You can also bet coins or property: `.barbut 5 coins`, `.barbut house`. A lost property goes to the house; if you win you keep it and the winnings come as coins.',
  ]),
  category: 'kumar',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return
    const { varlik } = varlikAyir(args)
    await kumarOyna({
      oyun: 'barbut',
      sock, msg, from, sender,
      sahip: sansliMi(sender, parsed.senderPn),
      miktarArg: varlik ? null : argumanlariAyir(args).miktar,
      varlik,
      cevir: () => barbutAt(),
      anlat: (s) => [
        '🎲 *BARBUT*', '',
        ...s.atislar.map((a, i) => (i < s.atislar.length - 1 ? `${zarYaz(a)}  ${t('boş', 'blank')}` : `👉 *${zarYaz(a)}*`)),
      ],
    })
  },
}
