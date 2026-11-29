import { binlik } from '../lib/sayi.js'
import { requireGroupMetadata } from '../lib/group.js'
import { getStats } from '../lib/stats.js'
import { getGame } from '../games/gameManager.js'
import { start } from '../games/acikartirma.js'
import { t } from '../lib/dil.js'

const MIN_SN = 10
const MAX_SN = 600

export default {
  name: 'açıkartırma',
  aliases: ['açıkarttırma', 'acikartirma', 'acikarttirma', 'mezat'],
  en: 'auction',
  description: t('Kendi XP\'ni açık artırmaya çıkar, en yüksek teklifi bot bildirir', 'Put your own XP up for auction, the bot announces the highest bid'),
  usage: t('.açıkartırma <xp> <saniye>', '.auction <xp> <seconds>'),
  details: t([
    'Örnek: `.açıkartırma 500 60` — 500 XP için 60 saniyelik açık artırma başlar, herkes etiketlenir.',
    'Teklifler botun ilk mesajına sayıyla yanıt olarak yazılır, en yüksek sayı kazanır.',
    'Bot XP aktarmaz ve teklifi tahsil etmez: süre bitince kazananı yazar, satıcı `.devret` ile gönderir.',
    `Yalnızca sahip olduğun XP'yi satabilirsin. Süre ${MIN_SN}-${MAX_SN} sn.`,
  ], [
    'Example: `.auction 500 60` starts a 60-second auction for 500 XP, everyone is tagged.',
    'Bids are written as a number in reply to the bot\'s first message, the highest number wins.',
    'The bot doesn\'t move XP or collect the bid: when time is up it names the winner, the seller sends with `.transfer`.',
    `You can only sell XP you own. Duration ${MIN_SN}-${MAX_SN} s.`,
  ]),
  category: 'ekonomi',
  // Her çağrı tüm gruba bildirim düşürür.
  cooldown: 60,
  ownerOnly: false,

  async execute({ sock, msg, args, from, sender, parsed, isOwner }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
    if (!metadata) return

    const [miktarArg, sureArg] = args
    const miktar = /^\d+$/.test(miktarArg || '') ? Number(miktarArg) : 0
    const sureSn = /^\d+$/.test(sureArg || '') ? Number(sureArg) : 0

    if (!Number.isSafeInteger(miktar) || miktar <= 0 || !sureSn) {
      return yaz(t('Kullanım: `.açıkartırma <xp> <saniye>`\nÖrnek: `.açıkartırma 500 60`', 'Usage: `.auction <xp> <seconds>`\nExample: `.auction 500 60`'))
    }
    if (sureSn < MIN_SN || sureSn > MAX_SN) return yaz(t(`⏱️ Süre ${MIN_SN}-${MAX_SN} saniye olmalı.`, `⏱️ Duration must be ${MIN_SN}-${MAX_SN} seconds.`))

    // Sahip XP'yi sonradan `.xpver` ile verebilir; başkaları yalnızca kendi XP'sini satar.
    const xp = getStats(from, sender).xp
    if (!isOwner && miktar > xp) return yaz(t(`❌ O kadar XP'n yok. Senin XP'n: ${binlik(xp)}`, `❌ You don\'t have that much XP. You have: ${binlik(xp)}`))

    if (getGame(from)) return yaz(t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.'))

    await start({
      sock, msg, from, sender, miktar, sureSn,
      uyeler: (metadata.participants || []).map((u) => u.id),
    })
  },
}
