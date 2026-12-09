import { sansliMi } from '../lib/sahipSans.js'
import { requireGroup } from '../lib/group.js'
import { argumanlariAyir, degerAdi, kumarOyna, MIN_BAHIS, yaziTura, yuzCoz, varlikAyir } from '../lib/kumar.js'
import { t } from '../lib/dil.js'

export default {
  name: 'bahis',
  en: 'bet',
  aliases: ['yazıturabahis', 'coinbet'],
  description: t('XP\'ne yazı-tura bahsi — bilirsen ikiye katlanır', 'Bet your XP on a coin flip — double it if you guess right'),
  usage: t('.bahis <miktar|hepsi|yarısı> [yazı|tura]', '.bet <amount|all|half> [heads|tails]'),
  details: t([
    `Örnek: \`.bahis 100 tura\` — tura gelirse +100 XP, yazı gelirse −100 XP.`,
    'Yüz yazılmazsa senin yerine rastgele seçilir.',
    `\`hepsi\` bütün XP'ni, \`yarısı\` yarısını basar. En az ${MIN_BAHIS} XP.`,
    'Kaybedilen XP seviyeni de düşürebilir. Kasa her grupta ayrıdır.',
    '🪙 Coin ya da mülkle de oynanır: `.bahis 5 coin tura`, `.bahis ev yazı`. Mülk kaybedilirse bota geçer, kazanılırsa mülk kalır, kazanç coin olarak gelir.',
  ], [
    'Example: `.bet 100 tails` — tails wins +100 XP, heads loses 100 XP.',
    'If you don\'t pick a side, one is picked for you.',
    `\`all\` bets all your XP, \`half\` bets half. Minimum ${MIN_BAHIS} XP.`,
    'Lost XP can lower your level. The house is separate in every group.',
    '🪙 You can also bet coins or property: `.bet 5 coins tails`, `.bet house heads`. A lost property goes to the house; if you win you keep it and the winnings come as coins.',
  ]),
  category: 'kumar',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    const { varlik, kalan } = varlikAyir(args)
    const { miktar, secim } = varlik ? { miktar: null, secim: kalan[0] ?? null } : argumanlariAyir(args)
    if (secim && !yuzCoz(secim)) {
      await sock.sendMessage(from, { text: t('🪙 `yazı` ya da `tura` yaz. Örnek: `.bahis 100 tura`', '🪙 Type `heads` or `tails`. Example: `.bet 100 tails`') }, { quoted: msg })
      return
    }
    const yuz = yuzCoz(secim) || (Math.random() < 0.5 ? 'Yazı' : 'Tura')

    await kumarOyna({
      oyun: 'bahis',
      sock, msg, from, sender,
      sahip: sansliMi(sender, parsed.senderPn),
      miktarArg: miktar,
      varlik,
      cevir: () => yaziTura(yuz),
      anlat: (s) => [t(`🪙 Senin seçimin: *${yuz}*`, `🪙 Your pick: *${degerAdi(yuz)}*`), t(`Para döndü… *${s.sonuc}*!`, `The coin flips… *${degerAdi(s.sonuc)}*!`)],
    })
  },
}
