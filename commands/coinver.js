import { groupMetadata, uyeKimligiBul } from '../lib/group.js'
import { coinAyarla } from '../lib/stats.js'
import { lookupName } from '../lib/contacts.js'
import logger from '../lib/logger.js'
import { grupIdCoz, numaraCoz } from './xpver.js'
import { t } from '../lib/dil.js'

export default {
  name: 'coinver',
  aliases: ['coinekle'],
  en: 'givecoin',
  description: t('Bot sahibi: gruptaki kişiye özelden coin verir/alır', 'Bot owner: give or take coins from a group member in private'),
  usage: t('.coinver <grup id> <numara ya da @lid id> <adet>', '.givecoin <group id> <number or @lid id> <amount>'),
  category: 'ekonomi',
  // .xpver gibi: .help'te hiç görünmez, kullanımı yalnızca README'de.
  hidden: true,
  ownerOnly: true,
  cooldown: 0,

  async execute({ sock, msg, args, from, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    // Grupta yazılırsa hiçbir iz bırakmadan düşer: kimin coin bastığı görünmesin.
    if (parsed.isGroup) {
      logger.info({ from }, t('.coinver grupta yazıldı, yok sayıldı', '.coinver typed in a group, ignored'))
      return
    }

    try {
      const [grupArg, numaraArg, adetArg] = args
      const grup = grupIdCoz(String(grupArg || '').replace(/`/g, ''))
      const numara = numaraCoz(numaraArg)
      const adet = /^[+-]?\d+$/.test(adetArg || '') ? Number(adetArg) : NaN

      if (!grup || !numara || !Number.isSafeInteger(adet) || adet === 0) {
        await yaz(t('Kullanım: `.coinver <grup id> <numara ya da @lid id> <adet>`\nÖrnek: `.coinver 120363012345678901@g.us 905551234567 5`', 'Usage: `.givecoin <group id> <number or @lid id> <amount>`\nExample: `.givecoin 120363012345678901@g.us 905551234567 5`'))
        return
      }

      let metadata
      try {
        metadata = await groupMetadata(sock, grup)
      } catch (err) {
        logger.warn({ err, grup }, t('.coinver: grup bilgisi alınamadı', '.coinver: could not fetch group info'))
        await yaz(t('❌ Grup bulunamadı. Id doğru mu, bot o grupta mı?', '❌ Group not found. Is the id right, is the bot in that group?'))
        return
      }

      const kimlik = uyeKimligiBul(metadata, numara)
      if (!kimlik) {
        await yaz(t(`❌ ${numara} bu grupta bulunamadı.\n(WhatsApp bazı gruplarda üyelerin numarasını göstermeyebilir.)`, `❌ ${numara} was not found in this group.\n(WhatsApp may hide member numbers in some groups.)`))
        return
      }

      const sonuc = coinAyarla({ chatJid: grup, userJid: kimlik, adet })
      if (!sonuc) {
        await yaz(t('❌ Veritabanına yazılamadı.', '❌ Could not write to the database.'))
        return
      }

      const fark = sonuc.bakiye - sonuc.once
      await yaz([
        `✅ *${metadata.subject || grup}*`,
        t(`👤 ${lookupName(kimlik) || numara}: ${fark >= 0 ? '+' : ''}${fark} coin`, `👤 ${lookupName(kimlik) || numara}: ${fark >= 0 ? '+' : ''}${fark} coins`),
        t(`🪙 Coin: ${sonuc.once} → ${sonuc.bakiye}`, `🪙 Coins: ${sonuc.once} → ${sonuc.bakiye}`),
      ].join('\n'))
    } catch (err) {
      logger.error({ err }, t('.coinver başarısız', '.coinver failed'))
      await yaz(t('❌ Bir şeyler ters gitti.', '❌ Something went wrong.'))
    }
  },
}
