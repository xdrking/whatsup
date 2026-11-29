import { uyumluluk } from './ship.js'
import { requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import { EVLI_MAAS_YUZDESI } from '../lib/meslek.js'
import { NAFAKA_YUZDESI } from '../lib/evlilik.js'
import { botHesabiMi, esBul } from '../lib/stats.js'
import { mentionOf, resolveTargets } from '../lib/target.js'
import { getGame } from '../games/gameManager.js'
import { start } from '../games/evlilik.js'
import logger from '../lib/logger.js'
import { t, YEREL } from '../lib/dil.js'

const tarihBicimi = new Intl.DateTimeFormat(YEREL, { timeZone: 'Europe/Istanbul', dateStyle: 'long' })

export default {
  name: 'evlen',
  aliases: ['evlilik', 'nikah'],
  en: 'marry',
  description: t('Birine evlenme teklif eder', 'Propose marriage to someone'),
  usage: t('.evlen @kişi  —  .evlen (durumunu gösterir)', '.marry @user  —  .marry (shows your status)'),
  details: t([
    'Karşı taraf 2 dk içinde botun mesajına `evet` ya da `hayır` yazar.',
    `Evliler \`.çalış\`'ta %${EVLI_MAAS_YUZDESI} fazla maaş alır, eşinin kefaletini yarı fiyata öder.`,
    `Boşanan \`.boşan\` ile servetinin %${NAFAKA_YUZDESI}'sini eşine nafaka öder.`,
  ], [
    'The other person replies `yes` or `no` to the bot\'s message within 2 min.',
    `Married people get ${EVLI_MAAS_YUZDESI}% more salary from \`.work\` and pay half price for their spouse's bail.`,
    `Whoever divorces with \`.divorce\` pays ${NAFAKA_YUZDESI}% of their wealth to their spouse as alimony.`,
  ]),
  category: 'toplum',
  cooldown: 30,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
      if (!metadata) return

      const benim = esBul(from, sender)
      const [hedef] = resolveTargets(parsed)

      if (!hedef) {
        if (!benim) return await yaz(t('💍 Bekârsın. Kullanım: `.evlen @kişi`', '💍 You are single. Usage: `.marry @user`'))
        return await yaz(t(`💍 ${mentionOf(benim.es_jid)} ile evlisin, ${tarihBicimi.format(benim.tarih)} tarihinden beri.`, `💍 You are married to ${mentionOf(benim.es_jid)} since ${tarihBicimi.format(benim.tarih)}.`), [benim.es_jid])
      }

      const es = uyeKimligiBul(metadata, hedef)
      if (!es) return await yaz(t('❌ Bu kişi grupta bulunamadı.', '❌ That person is not in the group.'))
      if (es === sender) return await yaz(t('Kendinle evlenemezsin 🙃', 'You can\'t marry yourself 🙃'))
      if (botHesabiMi(es)) return await yaz(t('🤖 Bot bekâr kalmaya yemin etti.', '🤖 The bot swore to stay single.'))
      if (benim) return await yaz(t('💍 Zaten evlisin, önce `.boşan`.', '💍 You are already married, `.divorce` first.'))
      if (esBul(from, es)) return await yaz(t(`💍 ${mentionOf(es)} evli.`, `💍 ${mentionOf(es)} is married.`), [es])
      if (getGame(from)) return await yaz(t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.'))

      await start({ sock, msg, from, sender, es, uyum: uyumluluk(sender, es) })
    } catch (err) {
      logger.error({ err, from }, t('.evlen başarısız', '.evlen failed'))
      await yaz(t('💍 Bir şeyler ters gitti.', '💍 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.evlen hata mesajı gönderilemedi', '.evlen could not send error message')),
      )
    }
  },
}
