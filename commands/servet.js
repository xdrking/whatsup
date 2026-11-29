import { requireGroup } from '../lib/group.js'
import { binlik } from '../lib/sayi.js'
import { botHesabiMi, servetDurumu, servetSiralama } from '../lib/stats.js'
import { displayName, resolveTargets } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { sulyYaz } from '../lib/kripto.js'
import { t } from '../lib/dil.js'

export default {
  name: 'servet',
  aliases: ['varlık', 'varlik', 'networth'],
  en: 'wealth',
  description: t('Cüzdan, banka, coin, mülk, hisse ve borçlarla net servet', 'Net worth with wallet, bank, coins, property, shares and debts'),
  usage: t('.servet  —  .servet @kişi  —  .servet top', '.wealth  —  .wealth @user  —  .wealth top'),
  details: t([
    'Her şey bugün nakde çevrilse ne edeceğiyle sayılır: coin ve mülk satış fiyatından (%90), hisse son fiyatından.',
    'Kredi, tefeci borcu ve eksi cüzdan düşülür. `.servet top` gerçek zengin sıralamasıdır, `.tüik` yalnızca cüzdan ve bankaya bakar.',
  ], [
    'Everything is counted at what it would fetch in cash today: coins and property at the sale price (90%), shares at the last price.',
    'Loans, loan-shark debt and a negative wallet are subtracted. `.wealth top` is the real rich list, `.economy` only looks at wallet and bank.',
  ]),
  category: 'ekonomi',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, args, parsed, isOwner }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      if (['top', 'sıralama', 'siralama', 'rank'].includes(trLower(args[0] || ''))) {
        const liste = servetSiralama({ chatJid: from })
        if (!liste.length) return await yaz(t('💎 Henüz servet sahibi yok.', '💎 Nobody has any wealth yet.'))
        return await yaz(
          [t('💎 *En zenginler (net servet)*', '💎 *Richest (net worth)*'), '', ...liste.map((r, i) => `${i + 1}. ${displayName(r.user_jid)} — ${binlik(r.net)} XP`)].join('\n'),
        )
      }

      const [jid] = resolveTargets(parsed, { args, limit: 1, includeSender: true })
      if (botHesabiMi(jid) && jid !== parsed.sender && !isOwner) return await yaz(t('🤖 Botun hesabı gizli.', '🤖 The bot\'s account is private.'))

      const s = servetDurumu({ chatJid: from, userJid: jid })
      if (!s) return await yaz(t('💎 Servet şu an hesaplanamıyor.', '💎 Wealth can\'t be calculated right now.'))

      const satir = (emoji, ad, n) => (n ? [`${emoji} ${ad}: ${binlik(n)} XP`] : [])
      const ad = jid === parsed.sender && parsed.pushName ? parsed.pushName : displayName(jid)

      await yaz([
        t(`💎 *${ad}* servet dökümü`, `💎 *${ad}*\'s wealth breakdown`),
        '',
        ...satir('👛', t('Cüzdan', 'Wallet'), Math.max(0, s.cuzdan)),
        ...satir('🏦', t('Banka', 'Bank'), s.banka),
        ...(s.coinAdet ? [t(`🪙 Coin: ${binlik(s.coinAdet)} adet ≈ ${binlik(s.coin)} XP`, `🪙 Coins: ${binlik(s.coinAdet)} ≈ ${binlik(s.coin)} XP`)] : []),
        ...(s.kriptoBirim ? [`🟠 Suly: ${sulyYaz(s.kriptoBirim)} ≈ ${binlik(s.kripto)} XP`] : []),
        ...satir('🖼️', t(`NFT (${s.nftAdet} adet, geri alım)`, `NFT (${s.nftAdet}, buyback)`), s.nft),
        ...satir('🏠', t('Mülk ve kira', 'Property and rent'), s.mulk),
        ...satir('📈', t('Hisse', 'Shares'), s.borsa),
        ...satir('💼', t('Yatırım', 'Investment'), s.yatirim),
        ...satir('🤝', t('Tefeci alacağı', 'Loan-shark credit'), s.alacak),
        ...(s.borc
          ? ['', ...satir('📉', t('Eksi cüzdan', 'Negative wallet'), Math.max(0, -s.cuzdan)), ...satir('💳', t('Kredi borcu', 'Loan debt'), s.kredi), ...satir('🦈', t('Tefeci borcu', 'Loan-shark debt'), s.tefeci)]
          : []),
        '',
        t(`🧾 *Net servet: ${binlik(s.net)} XP*`, `🧾 *Net worth: ${binlik(s.net)} XP*`),
      ].join('\n'), [jid])
    } catch (err) {
      logger.error({ err, from }, t('.servet başarısız', '.servet failed'))
      await yaz(t('❌ Bir şeyler ters gitti.', '❌ Something went wrong.')).catch((e) => logger.error({ err: e }, t('.servet hata mesajı gönderilemedi', '.servet could not send error message')))
    }
  },
}
