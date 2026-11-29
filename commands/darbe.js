import { groupMetadata, sahipUyeKimligi } from '../lib/group.js'
import { binlik } from '../lib/sayi.js'
import { darbeBaslat, darbeBitir } from '../lib/stats.js'
import { trLower } from '../lib/turkishWords.js'
import { darbeDuyur, darbeSuruyor } from '../games/darbe.js'
import { grupIdCoz } from './xpver.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

export default {
  name: 'darbe',
  aliases: [],
  en: 'coup',
  description: t('Bot sahibi: gruba özelden darbe yapar', 'Bot owner: stage a coup on a group from private chat'),
  usage: t('.darbe <grup id>  —  .darbe bitir <grup id>', '.coup <group id>  —  .coup end <group id>'),
  category: 'toplum',
  // .help'te hiç görünmez, satılmaz; yalnızca sahip özelden kullanır (bot sahibinin kararı).
  hidden: true,
  ownerOnly: true,
  cooldown: 0,
  // Yalnızca sahip özelden `.help darbe` yazınca görünür (commands/help.js).
  details: t([
    '🪖 *Darbe nasıl yapılır?*\n',
    '1️⃣ Grubun id\'sini öğren: grupta `.id` yaz, "...@g.us" ile biten satır.',
    '2️⃣ Bota *özelden* yaz: `.darbe <grup id>`',
    '   Örnek: `.darbe 120363012345678901@g.us`',
    '   Grupta yazarsan hiçbir şey olmaz, iz de kalmaz.\n',
    '⚡ *Hemen olanlar*',
    '• Başkanlık sana geçer, başkan seçimi askıya alınır. Bakanlıklar sürer.',
    '• Grupta herkes etiketlenir, her üyeye özelden duyuru gider (aralarında 3 sn).',
    '• Üyeler gruptaki darbe mesajına *destek* ya da *karşı* yanıtı verir, son yanıt geçerli.\n',
    '⏱️ *10 dakika sonra*',
    '• Destek verenlere hazineden 1 coin değerinde XP (hazine yetmezse azı).',
    '• Destek vermeyen herkesin (karşı ve sessiz) banka ve cüzdanının %60\'ı hazineye geçer,',
    '  coininin %60\'ı ve mülklerinin yarısı yanar. Sigorta ve kalkan korumaz.\n',
    '🕊️ *Bitirmek*: `.darbe bitir <grup id>`',
    '   Seçim yeniden açılır, yenisi seçilene kadar başkan sensin.\n',
    '⚠️ Bot o 10 dakikada yeniden başlarsa yönetim sende kalır ama ceza ve ödül işlenmez.',
    '⚠️ Herkese özelden mesaj gittiği için numaranın ban riski vardır.',
  ], [
    '🪖 *How to stage a coup*\n',
    '1️⃣ Get the group id: type `.id` in the group, the line ending in "...@g.us".',
    '2️⃣ DM the bot: `.coup <group id>`',
    '   Example: `.coup 120363012345678901@g.us`',
    '   Typed in the group it does nothing and leaves no trace.\n',
    '⚡ *Right away*',
    '• The presidency goes to you, the presidential election is suspended. Ministries continue.',
    '• Everyone in the group is tagged and every member gets a private notice (3 s apart).',
    '• Members reply *support* or *against* to the coup message in the group, the last reply counts.\n',
    '⏱️ *After 10 minutes*',
    '• Supporters get XP worth 1 coin from the treasury (less if the treasury is short).',
    '• Everyone who did not support (against or silent) loses 60% of bank and wallet to the treasury,',
    '  60% of coins and Suly and two thirds of property go to the bot. Insurance and shields don\'t protect.\n',
    '🕊️ *To end it*: `.coup end <group id>`',
    '   Elections reopen, you stay president until someone new is elected.\n',
    '⚠️ If the bot restarts during those 10 minutes you keep control but no penalties or rewards are applied.',
    '⚠️ Messaging everyone privately carries a ban risk for your number.',
  ]),

  async execute({ sock, msg, args, from, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    // Grupta yazılırsa iz bırakmadan düşer, .xpver gibi.
    if (parsed.isGroup) {
      logger.info({ from }, t('.darbe grupta yazıldı, yok sayıldı', '.darbe typed in a group, ignored'))
      return
    }

    try {
      const bitirilecek = ['bitir', 'end'].includes(trLower(args[0] || ''))
      const grup = grupIdCoz(String((bitirilecek ? args[1] : args[0]) || '').replace(/`/g, ''))
      if (!grup) return await yaz(t('Kullanım: `.darbe <grup id>` ya da `.darbe bitir <grup id>`', 'Usage: `.coup <group id>` or `.coup end <group id>`'))

      if (bitirilecek) {
        const s = darbeBitir({ chatJid: grup })
        if (s === null) return await yaz(t('❌ Veritabanına ulaşılamadı.', '❌ Could not reach the database.'))
        return await yaz(s ? t('🕊️ Darbe bitti: başkanlık ve kayyumlar yerinde kalır, bütün seçimler yeniden açıldı.', '🕊️ The coup is over: the presidency and trustees stay, all elections are open again.') : t('Bu grupta darbe yok.', 'There is no coup in this group.'))
      }

      if (darbeSuruyor(grup)) return await yaz(t('🪖 Bu grupta darbe zaten sürüyor.', '🪖 A coup is already underway in this group.'))

      let metadata
      try {
        metadata = await groupMetadata(sock, grup)
      } catch (err) {
        logger.error({ err, grup }, t('.darbe grup bilgisi alınamadı', '.coup could not fetch group info'))
        return await yaz(t('❌ Grup bulunamadı ya da bot grupta değil.', '❌ Group not found or the bot is not in it.'))
      }

      const sahip = sahipUyeKimligi(metadata)
      if (!sahip) return await yaz(t('❌ Sen bu grupta görünmüyorsun.', '❌ You don\'t appear in this group.'))

      const s = darbeBaslat({ chatJid: grup, userJid: sahip })
      if (!s) return await yaz(t('❌ Darbe başlatılamadı (bot hesabı ya da veritabanı hazır değil).', '❌ The coup could not start (bot account or database not ready).'))

      const duyuruldu = await darbeDuyur({ sock, chatJid: grup, metadata, sahip, odul: s.odul })
      if (!duyuruldu) return await yaz(t('⚠️ Yönetim sana geçti ama grup duyurusu gönderilemedi, ceza ve ödül işlenmeyecek.', '⚠️ You took control but the group announcement failed, no penalties or rewards will be applied.'))

      await yaz([
        t(`🪖 *${metadata.subject || 'Grup'}* düştü. Başkan sensin, seçim askıda.`, `🪖 *${metadata.subject || 'The group'}* has fallen. You are president, the election is suspended.`),
        t(`Destekçi başı ödül: ${binlik(s.odul)} XP  •  Hazine: ${binlik(s.kasa)} XP`, `Reward per supporter: ${binlik(s.odul)} XP  •  Treasury: ${binlik(s.kasa)} XP`),
        t('Sonuç 10 dakika sonra grupta. Bitirmek için: `.darbe bitir <grup id>`', 'The result comes in the group in 10 minutes. To end it: `.coup end <group id>`'),
      ].join('\n'))
    } catch (err) {
      logger.error({ err }, t('.darbe başarısız', '.darbe failed'))
      await yaz(t('❌ Bir şeyler ters gitti.', '❌ Something went wrong.')).catch((e) => logger.error({ err: e }, t('.darbe hata mesajı gönderilemedi', '.darbe could not send error message')))
    }
  },
}
