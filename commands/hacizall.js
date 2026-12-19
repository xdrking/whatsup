import { COIN_URUNLERI, HACIZ_BANKA_YUZDESI, HACIZ_COIN_YUZDESI, HACIZ_CUZDAN_YUZDESI } from '../lib/coin.js'
import { digerUyeler, requireGroupMetadata } from '../lib/group.js'
import { binlik } from '../lib/sayi.js'
import { botHesabiMi, topluHaciz } from '../lib/stats.js'
import { mentionOf } from '../lib/target.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

const urun = COIN_URUNLERI.find((u) => u.topluHaciz)

export default {
  name: 'hacizall',
  aliases: [],
  en: 'seizeall',
  description: t(`Coin karşılığı (taban ${urun.fiyat}) herkesin parasına haciz koyar`, `Seize everyone\'s money for coins (base ${urun.fiyat})`),
  usage: t('.hacizall', '.seizeall'),
  details: t([
    `Herkesin bankasının %${HACIZ_BANKA_YUZDESI}'i ve cüzdanının %${HACIZ_CUZDAN_YUZDESI}'si senin cüzdanına, coininin %${HACIZ_COIN_YUZDESI}'i senin coinine geçer, taban ${urun.fiyat} coin düşer (coin fiyat katıyla çarpılır, \`.coinmarket\` yazar).`,
    'Soygun kalkanı korumaz, haciz sigortası korur. Botun kasasına dokunmaz. Alınacak para yoksa coin düşmez.',
  ], [
    `${HACIZ_BANKA_YUZDESI}% of everyone's bank and ${HACIZ_CUZDAN_YUZDESI}% of their wallet go to your wallet, ${HACIZ_COIN_YUZDESI}% of their coins go to your coins, base ${urun.fiyat} coins are spent (times the coin price multiplier, see \`.coinmarket\`).`,
    'A robbery shield doesn\'t protect, seizure insurance does. The bot\'s treasury is untouched. If there is nothing to seize, no coins are spent.',
  ]),
  category: 'ekonomi',
  cooldown: 30,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
      if (!metadata) return

      const kurbanlar = digerUyeler(metadata, sender).filter((jid) => !botHesabiMi(jid))
      const s = topluHaciz({ chatJid: from, userJid: sender, kurbanlar, urun })
      if (!s) return await yaz(t('⚖️ İcra dairesi kapalı, sonra dene.', '⚖️ The enforcement office is closed, try later.'))
      if (s.yetersiz) return await yaz(t(`⚖️ ${binlik(s.fiyat)} coin gerekiyor. Senin coinin: ${binlik(s.bakiye)}`, `⚖️ You need ${binlik(s.fiyat)} coins. You have: ${binlik(s.bakiye)}`))
      if (s.hedefYok) return await yaz(t('⚖️ Haczedilecek para yok. Coinin harcanmadı.', '⚖️ There is no money to seize. Your coins were not spent.'))

      await yaz(
        [
          t(`⚖️ *TOPLU HACİZ*  •  ${mentionOf(sender)}`, `⚖️ *MASS SEIZURE*  •  ${mentionOf(sender)}`),
          '',
          ...s.kurbanlar.map((k) => `💸 ${mentionOf(k.jid)} — ${binlik(k.miktar)} XP${k.coin ? ` + ${binlik(k.coin)} coin` : ''}`),
          ...s.sigortalilar.map((jid) => t(`☂️ ${mentionOf(jid)} sigortalı`, `☂️ ${mentionOf(jid)} is insured`)),
          '',
          t(`💰 Toplam *${binlik(s.toplam)} XP*  •  XP'n: ${binlik(s.xp)}`, `💰 Total *${binlik(s.toplam)} XP*  •  Your XP: ${binlik(s.xp)}`),
          ...(s.coinToplam ? [t(`🪙 Haczedilen coin: *${binlik(s.coinToplam)}*`, `🪙 Coins seized: *${binlik(s.coinToplam)}*`)] : []),
          t(`🪙 Coinin: ${binlik(s.bakiye)}`, `🪙 Your coins: ${binlik(s.bakiye)}`),
        ].join('\n'),
        [sender, ...s.kurbanlar.map((k) => k.jid), ...s.sigortalilar],
      )
    } catch (err) {
      logger.error({ err, from }, t('.hacizall başarısız', '.hacizall failed'))
      await yaz(t('⚖️ Bir şeyler ters gitti.', '⚖️ Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.hacizall hata mesajı gönderilemedi', '.hacizall could not send error message')),
      )
    }
  },
}
