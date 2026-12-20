import { COIN_URUNLERI, HACIZ_BANKA_YUZDESI, HACIZ_BEKLEME_MS, HACIZ_COIN_YUZDESI, HACIZ_CUZDAN_YUZDESI } from '../lib/coin.js'
import { digerUyeler, requireGroupMetadata } from '../lib/group.js'
import { binlik } from '../lib/sayi.js'
import { botHesabiMi, topluHaciz } from '../lib/stats.js'
import { mentionOf } from '../lib/target.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

const urun = COIN_URUNLERI.find((u) => u.topluHaciz)
const delici = COIN_URUNLERI.find((u) => u.sigortaDelici)
const DELICI_ADLARI = ['delici', 'delik', 'breaker', 'pierce']

function kalanYaz(ms) {
  const dk = Math.ceil(ms / 60_000)
  const saat = Math.floor(dk / 60)
  return saat ? t(`${saat} sa ${dk % 60} dk`, `${saat}h ${dk % 60}m`) : t(`${dk} dk`, `${dk}m`)
}

export default {
  name: 'hacizall',
  aliases: [],
  en: 'seizeall',
  description: t(`Coin karşılığı (taban ${urun.fiyat}) herkesin parasına haciz koyar`, `Seize everyone\'s money for coins (base ${urun.fiyat})`),
  usage: t('.hacizall [delici]', '.seizeall [breaker]'),
  details: t([
    `Herkesin bankasının %${HACIZ_BANKA_YUZDESI}'i ve cüzdanının %${HACIZ_CUZDAN_YUZDESI}'si senin cüzdanına, coininin %${HACIZ_COIN_YUZDESI}'i senin coinine geçer, taban ${urun.fiyat} coin düşer (coin fiyat katıyla çarpılır, \`.coinmarket\` yazar).`,
    'Soygun kalkanı korumaz, haciz sigortası korur. Botun kasasına dokunmaz. Alınacak para yoksa coin düşmez.',
    `Herkes ${HACIZ_BEKLEME_MS / 3_600_000} saatte bir kullanır; coinin olsa da hakkın dolmadan kullanamazsın.`,
    `\`.hacizall delici\` sigortalıları da haczeder: delinen her sigortalı başına taban ${delici.fiyat} coin daha düşer (katlı). Baştan bütün sigortalılara yetecek coin gerekir, yalnızca gerçekten haczedilenler için alınır.`,
  ], [
    `${HACIZ_BANKA_YUZDESI}% of everyone's bank and ${HACIZ_CUZDAN_YUZDESI}% of their wallet go to your wallet, ${HACIZ_COIN_YUZDESI}% of their coins go to your coins, base ${urun.fiyat} coins are spent (times the coin price multiplier, see \`.coinmarket\`).`,
    'A robbery shield doesn\'t protect, seizure insurance does. The bot\'s treasury is untouched. If there is nothing to seize, no coins are spent.',
    `Everyone can use it once every ${HACIZ_BEKLEME_MS / 3_600_000} hours; having the coins doesn't let you skip the wait.`,
    `\`.seizeall breaker\` seizes insured members too: base ${delici.fiyat} more coins (multiplied) per insured member seized. You need enough for every insured member up front; only those actually seized are charged.`,
  ]),
  category: 'ekonomi',
  cooldown: 30,
  ownerOnly: false,

  async execute({ sock, msg, args, from, sender, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
      if (!metadata) return

      const kurbanlar = digerUyeler(metadata, sender).filter((jid) => !botHesabiMi(jid))
      const deliciIste = args.some((a) => DELICI_ADLARI.includes(a.toLocaleLowerCase('tr')))
      const s = topluHaciz({ chatJid: from, userJid: sender, kurbanlar, urun, delici: deliciIste ? delici : null })
      if (!s) return await yaz(t('⚖️ İcra dairesi kapalı, sonra dene.', '⚖️ The enforcement office is closed, try later.'))
      if (s.bekle) return await yaz(t(`⏳ Toplu haciz hakkın ${kalanYaz(s.bekle - Date.now())} sonra dolacak (12 saatte bir).`, `⏳ Your mass seizure recharges in ${kalanYaz(s.bekle - Date.now())} (once every 12 hours).`))
      if (s.yetersiz) {
        const not = s.sigortaliSayi ? t(` (${s.sigortaliSayi} sigortalı × ${binlik(s.deliciBirim)} coin delici dahil)`, ` (incl. breaker ${s.sigortaliSayi} insured × ${binlik(s.deliciBirim)} coins)`) : ''
        return await yaz(t(`⚖️ ${binlik(s.fiyat)} coin gerekiyor${not}. Senin coinin: ${binlik(s.bakiye)}`, `⚖️ You need ${binlik(s.fiyat)} coins${not}. You have: ${binlik(s.bakiye)}`))
      }
      if (s.hedefYok) return await yaz(t('⚖️ Haczedilecek para yok. Coinin harcanmadı.', '⚖️ There is no money to seize. Your coins were not spent.'))

      await yaz(
        [
          t(`⚖️ *TOPLU HACİZ*  •  ${mentionOf(sender)}`, `⚖️ *MASS SEIZURE*  •  ${mentionOf(sender)}`),
          '',
          ...s.kurbanlar.map((k) => `${k.delindi ? '🗡️' : '💸'} ${mentionOf(k.jid)} — ${binlik(k.miktar)} XP${k.coin ? ` + ${binlik(k.coin)} coin` : ''}${k.delindi ? t(' (sigortası delindi)', ' (insurance broken)') : ''}`),
          ...s.sigortalilar.map((jid) => t(`☂️ ${mentionOf(jid)} sigortalı`, `☂️ ${mentionOf(jid)} is insured`)),
          '',
          t(`💰 Toplam *${binlik(s.toplam)} XP*  •  XP'n: ${binlik(s.xp)}`, `💰 Total *${binlik(s.toplam)} XP*  •  Your XP: ${binlik(s.xp)}`),
          ...(s.coinToplam ? [t(`🪙 Haczedilen coin: *${binlik(s.coinToplam)}*`, `🪙 Coins seized: *${binlik(s.coinToplam)}*`)] : []),
          ...(s.deliciBos ? [t('🗡️ Kimse sigortalı değildi, delici ücreti alınmadı.', '🗡️ Nobody was insured, the breaker wasn\'t charged.')] : []),
          t(`🪙 Ödenen: ${binlik(s.fiyat)} coin  •  Coinin: ${binlik(s.bakiye)}`, `🪙 Paid: ${binlik(s.fiyat)} coins  •  Your coins: ${binlik(s.bakiye)}`),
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
