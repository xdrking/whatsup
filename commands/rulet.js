import { sansliMi } from '../lib/sahipSans.js'
import { requireGroup } from '../lib/group.js'
import { argumanlariAyir, degerAdi, kumarOyna, MIN_BAHIS, ruletCevir, ruletSecimCoz, varlikAyir } from '../lib/kumar.js'
import { t } from '../lib/dil.js'

const RENK_EMOJI = { kırmızı: '🔴', siyah: '⚫', yeşil: '🟢' }

function secimMetni(secim) {
  if (secim.tur === 'sayi') return t(`${secim.deger} numara`, `number ${secim.deger}`)
  return degerAdi(secim.deger)
}

export default {
  name: 'rulet',
  en: 'roulette',
  aliases: ['rulo'],
  description: t('XP\'ne rulet oyna — renk, tek/çift ya da sayı', 'Play roulette with your XP — color, odd/even or a number'),
  usage: t('.rulet <miktar|hepsi|yarısı> <kırmızı|siyah|tek|çift|yeşil|0-36>', '.roulette <amount|all|half> <red|black|odd|even|green|0-36>'),
  details: t([
    'Örnek: `.rulet 100 kırmızı`, `.rulet 50 çift`, `.rulet 20 17`',
    'Renk ve tek/çift bahsi 2x öder, tek sayı bahsi 36x. `yeşil` sıfıra oynamaktır (36x).',
    '0 (yeşil) gelirse renk ve tek/çift bahisleri kaybeder.',
    `İkisi de sayıysa önce miktar yazılır. En az ${MIN_BAHIS} XP.`,
    '🪙 Coin ya da mülkle de oynanır: `.rulet 5 coin kırmızı`, `.rulet ev siyah`. Mülk kaybedilirse bota geçer, kazanılırsa mülk kalır, kazanç coin olarak gelir.',
  ], [
    'Examples: `.roulette 100 red`, `.roulette 50 even`, `.roulette 20 17`',
    'Color and odd/even pay 2x, a single number 36x. `green` bets on zero (36x).',
    'If 0 (green) comes up, color and odd/even bets lose.',
    `If both are numbers, the amount comes first. Minimum ${MIN_BAHIS} XP.`,
    '🪙 You can also bet coins or property: `.roulette 5 coins red`, `.roulette house black`. A lost property goes to the house; if you win you keep it and the winnings come as coins.',
  ]),
  category: 'kumar',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    const { varlik, kalan } = varlikAyir(args)
    const { miktar, secim: secimArg } = varlik ? { miktar: null, secim: kalan[0] ?? null } : argumanlariAyir(args)
    const secim = ruletSecimCoz(secimArg)
    if (!secim) {
      await sock.sendMessage(
        from,
        { text: t('🎡 Neye basıyorsun? `kırmızı`, `siyah`, `tek`, `çift`, `yeşil` ya da 0-36 arası bir sayı.\nÖrnek: `.rulet 100 kırmızı`', '🎡 What are you betting on? `red`, `black`, `odd`, `even`, `green` or a number from 0-36.\nExample: `.roulette 100 red`') },
        { quoted: msg },
      )
      return
    }

    await kumarOyna({
      oyun: 'rulet',
      sock, msg, from, sender,
      sahip: sansliMi(sender, parsed.senderPn),
      miktarArg: miktar,
      varlik,
      cevir: () => ruletCevir(secim),
      anlat: (s) => [
        `🎡 ${t('Senin bahsin', 'Your bet')}: *${secimMetni(secim)}*`,
        `${t('Top durdu…', 'The ball stops…')} ${RENK_EMOJI[s.renk]} *${s.sayi}* (${degerAdi(s.renk)})`,
      ],
    })
  },
}
