import { sansliMi } from '../lib/sahipSans.js'
import { requireGroup } from '../lib/group.js'
import { argumanlariAyir, degerAdi, kumarOyna, MIN_BAHIS, MIN_KUMAR_BAKIYESI, PLINKO_RISK, PLINKO_SIRA, plinkoAt, plinkoRiskCoz, varlikAyir } from '../lib/kumar.js'
import { t } from '../lib/dil.js'

const tablo = (risk, kutu = -1) =>
  PLINKO_RISK[risk].map((c, i) => (i === kutu ? `[${c}]` : String(c))).join(' ')

export default {
  name: 'plinko',
  aliases: ['pachinko'],
  en: 'plinko',
  description: t('Topu bırak, çivilerden sekip düştüğü kutunun çarpanını al', 'Drop the ball, it bounces off the pegs and pays the box it lands in'),
  usage: t('.plinko <miktar|hepsi|yarısı> [düşük|orta|yüksek]', '.plinko <amount|all|half> [low|medium|high]'),
  details: t([
    '🎯 *Nasıl oynanır*',
    '1. `.plinko <miktar> <risk>` yaz, top hemen düşer. Tek mesajlık oyun, cevap beklemez.',
    `2. Top ${PLINKO_SIRA} sıra çividen geçer, her çivide rastgele sola (↙) ya da sağa (↘) seker.`,
    '3. Düştüğü kutunun çarpanı kadar alırsın: 1000 XP bastın, 5x kutusuna düştü → 5.000 XP.',
    '1x altındaki kutularda bahsin bir kısmı geri gelir: 0.5x yarısı demek.',
    '📊 *Kutular* (soldan sağa; ortadakiler sık, kenarlar nadir)',
    ...Object.keys(PLINKO_RISK).map((r) => `${r}: ${tablo(r)}`),
    'Risk büyüdükçe kenarlar büyür, orta küçülür.',
    '📝 *Örnek*: `.plinko 1000` (orta risk), `.plinko hepsi yüksek`',
    `En az ${MIN_BAHIS} XP basılır, cüzdanda en az ${MIN_KUMAR_BAKIYESI} XP olmalı.`,
    '🪙 Coin ya da mülkle de oynanır: `.plinko 5 coin`, `.plinko dükkan yüksek`. Mülk kaybedilirse bota geçer, kazanılırsa mülk kalır, kazanç coin olarak gelir.',
  ], [
    '🎯 *How to play*',
    '1. Type `.plinko <amount> <risk>`, the ball drops right away. One-message game, no waiting.',
    `2. The ball passes ${PLINKO_SIRA} rows of pegs and bounces left (↙) or right (↘) at random.`,
    '3. You get the multiplier of the box it lands in: bet 1000 XP, land on 5x → 5,000 XP.',
    'Boxes under 1x return part of the bet: 0.5x means half.',
    '📊 *Boxes* (left to right; the middle ones are common, the edges rare)',
    ...Object.keys(PLINKO_RISK).map((r) => `${degerAdi(r)}: ${tablo(r)}`),
    'Higher risk makes the edges bigger and the middle smaller.',
    '📝 *Example*: `.plinko 1000` (medium risk), `.plinko all high`',
    `Minimum bet ${MIN_BAHIS} XP, and you need at least ${MIN_KUMAR_BAKIYESI} XP in your wallet.`,
    '🪙 You can also bet coins or property: `.plinko 5 coins`, `.plinko shop high`. A lost property goes to the house; if you win you keep it and the winnings come as coins.',
  ]),
  category: 'kumar',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    const { varlik, kalan } = varlikAyir(args)
    const { miktar, secim } = varlik ? { miktar: null, secim: kalan[0] ?? null } : argumanlariAyir(args)
    const risk = plinkoRiskCoz(secim)
    if (!risk) {
      await sock.sendMessage(from, { text: t('🔴 Risk `düşük`, `orta` ya da `yüksek` olmalı.', '🔴 Risk must be `low`, `medium` or `high`.') }, { quoted: msg })
      return
    }

    await kumarOyna({
      oyun: 'plinko',
      sock, msg, from, sender,
      sahip: sansliMi(sender, parsed.senderPn),
      miktarArg: miktar,
      varlik,
      cevir: () => plinkoAt(risk),
      anlat: (s) => [
        `🔴 *PLINKO* (${degerAdi(risk)} risk)`,
        '',
        s.yol.map((x) => (x ? '↘' : '↙')).join(' '),
        tablo(risk, s.kutu),
        '',
        t(`Top *${s.carpan}x* kutusuna düştü.`, `The ball landed in the *${s.carpan}x* box.`),
      ],
    })
  },
}
