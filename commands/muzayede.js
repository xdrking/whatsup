import { requireGroup } from '../lib/group.js'
import { LOTLAR, MUZAYEDE_ACILIS, MUZAYEDE_ARTIS } from '../lib/prestij.js'
import { binlik } from '../lib/sayi.js'
import { coinDurumu, muzayedeDurumu, muzayedeTeklif } from '../lib/stats.js'
import { displayName, mentionOf } from '../lib/target.js'
import { sureYaz } from './cark.js'
import { botGonderisi } from '../lib/sosyal.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

const KAPALI = t('🔨 Müzayede salonu şu an kapalı, sonra dene.', '🔨 The auction hall is closed right now, try later.')

export default {
  name: 'müzayede',
  aliases: ['muzayede'],
  en: 'gavel',
  description: t('Haftanın tek unvanı için coinle teklif ver', 'Bid coins for the week\'s one-of-a-kind title'),
  usage: t('.müzayede  —  .müzayede teklif <coin>', '.gavel  —  .gavel bid <coins>'),
  details: t([
    `Her hafta (pazartesi başlar) tek bir unvan açık artırmaya çıkar; bu unvanlar yalnızca müzayededen gelir: ${LOTLAR.map((l) => l.unvan).join(', ')}.`,
    `Açılış taban ${MUZAYEDE_ACILIS} coin (coin fiyat katıyla çarpılır), her teklif öncekinden en az %${MUZAYEDE_ARTIS} yüksek olmalı. Coin teklifte alınır, geçilen teklif sahibine geri döner.`,
    'Hafta bitince en yüksek teklif sahibi unvanı alır (var olan unvanın yerine geçer), ödenen coin yanar. Unvan haftanın ilk `.müzayede` okumasında verilir.',
  ], [
    `Every week (starting Monday) a single title goes up for auction; these titles only come from here: ${LOTLAR.map((l) => l.unvan).join(', ')}.`,
    `Opening bid base ${MUZAYEDE_ACILIS} coins (times the coin price multiplier), each bid at least ${MUZAYEDE_ARTIS}% above the last. Coins are taken on bidding, an outbid bidder gets theirs back.`,
    'When the week ends the top bidder gets the title (replacing their current one), the coins are burned. The title is handed over on the first `.gavel` read of the new week.',
  ]),
  category: 'ekonomi',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, args, from, sender, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })
    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return
      const islem = trLower(args[0] || '')

      if (['teklif', 'bid', 'ver'].includes(islem)) {
        const teklif = Number(args[1])
        if (!Number.isSafeInteger(teklif) || teklif < 1) return await yaz(t('Kullanım: `.müzayede teklif 250`', 'Usage: `.gavel bid 250`'))
        const s = muzayedeTeklif({ chatJid: from, userJid: sender, teklif })
        if (!s) return await yaz(KAPALI)
        if (s.bot) return await yaz(t('🤖 Bot teklif veremez.', '🤖 The bot can\'t bid.'))
        if (s.dusuk) return await yaz(t(`🔨 En az ${binlik(s.asgari)} coin teklif etmelisin.`, `🔨 You must bid at least ${binlik(s.asgari)} coins.`))
        if (s.yetersiz) return await yaz(t(`🔨 ${binlik(s.gereken)} coin gerekiyor. Senin coinin: ${binlik(s.bakiye)}`, `🔨 You need ${binlik(s.gereken)} coins. You have: ${binlik(s.bakiye)}`))
        botGonderisi(from, t(`🔨 Müzayede: ${s.lot.unvan} için yeni teklif ${binlik(s.teklif)} coin.`, `🔨 Auction: new bid of ${binlik(s.teklif)} coins for ${s.lot.unvan}.`))
        return await yaz([
          t(`🔨 *${s.lot.unvan}* için en yüksek teklif artık senin: ${binlik(s.teklif)} coin`, `🔨 You now hold the top bid for *${s.lot.unvan}*: ${binlik(s.teklif)} coins`),
          ...(s.gecilen ? [t(`↩️ ${mentionOf(s.gecilen)} geçildi, coini iade edildi.`, `↩️ ${mentionOf(s.gecilen)} was outbid, their coins were refunded.`)] : []),
          t(`🪙 Kalan coin: ${binlik(s.bakiye)}`, `🪙 Coins left: ${binlik(s.bakiye)}`),
        ].join('\n'), s.gecilen ? [s.gecilen] : [])
      }

      const d = muzayedeDurumu({ chatJid: from })
      if (!d) return await yaz(KAPALI)
      return await yaz([
        t('🔨 *Haftanın müzayedesi*', '🔨 *Auction of the week*'),
        t(`🏷️ Lot: *${d.lot.unvan}* (yalnızca müzayededen çıkar)`, `🏷️ Lot: *${d.lot.unvan}* (only from the auction)`),
        d.enYuksek
          ? t(`💰 En yüksek: ${binlik(d.enYuksek.teklif)} coin — ${displayName(d.enYuksek.user)}`, `💰 Top bid: ${binlik(d.enYuksek.teklif)} coins — ${displayName(d.enYuksek.user)}`)
          : t('💰 Henüz teklif yok.', '💰 No bids yet.'),
        t(`⬆️ Sıradaki en düşük teklif: ${binlik(d.asgari)} coin  •  ⏳ ${sureYaz(d.bitis - Date.now())}`, `⬆️ Next minimum bid: ${binlik(d.asgari)} coins  •  ⏳ ${sureYaz(d.bitis - Date.now())}`),
        ...d.kapanan.map((k) => t(`🏆 Geçen hafta ${displayName(k.user_jid)} ${k.unvan} unvanını ${binlik(k.teklif)} coine aldı!`, `🏆 Last week ${displayName(k.user_jid)} won ${k.unvan} for ${binlik(k.teklif)} coins!`)),
        ...(!d.kapanan.length && d.son ? [t(`🏆 Son kazanan: ${displayName(d.son.user_jid)} — ${d.son.unvan} (${binlik(d.son.teklif)} coin)`, `🏆 Last winner: ${displayName(d.son.user_jid)} — ${d.son.unvan} (${binlik(d.son.teklif)} coins)`)] : []),
        '',
        t(`🪙 Coinin: ${binlik(coinDurumu(from, sender).bakiye)}  •  \`.müzayede teklif ${d.asgari}\``, `🪙 Your coins: ${binlik(coinDurumu(from, sender).bakiye)}  •  \`.gavel bid ${d.asgari}\``),
      ].join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('.müzayede başarısız', '.müzayede failed'))
      await yaz(t('🔨 Bir şeyler ters gitti.', '🔨 Something went wrong.')).catch((e) => logger.error({ err: e }, t('.müzayede hata mesajı gönderilemedi', '.müzayede could not send error message')))
    }
  },
}
