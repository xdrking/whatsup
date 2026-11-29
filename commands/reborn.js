import { groupMetadata, sahipUyeKimligi } from '../lib/group.js'
import { REBORN_SANS_MS, REBORN_SURE_MS } from '../lib/reborn.js'
import { binlik } from '../lib/sayi.js'
import { rebornOnizle } from '../lib/stats.js'
import { displayName } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import { darbeSuruyor } from '../games/darbe.js'
import { rebornDuyur, rebornIptal, rebornSuruyor } from '../games/reborn.js'
import { grupIdCoz } from './xpver.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

const DAKIKA = Math.round(REBORN_SURE_MS / 60_000)

export default {
  name: 'reborn',
  aliases: [],
  en: 'reborn',
  description: t('Bot sahibi: grubun ekonomisini sıfırlama oylaması başlatır', 'Bot owner: starts a vote to reset the group\'s economy'),
  usage: t('.reborn <grup id>  —  .reborn onay <grup id>  —  .reborn iptal <grup id>', '.reborn <group id>  —  .reborn confirm <group id>  —  .reborn cancel <group id>'),
  category: 'ekonomi',
  // .help'te görünmez; yalnızca sahip özelden kullanır, grupta iz bırakmadan düşer (.darbe gibi).
  hidden: true,
  ownerOnly: true,
  cooldown: 0,
  // Yalnızca sahip özelden `.help reborn` yazınca görünür (commands/help.js).
  details: t([
    '♻️ *Reborn nasıl yapılır?*\n',
    '1️⃣ Bota *özelden* `.reborn <grup id>` yaz: neyin silineceğini gösterir, hiçbir şey değişmez.',
    '2️⃣ `.reborn onay <grup id>` yaz: grupta herkes etiketlenir, reborn anlatılır, oylama başlar. Üyelere özelden de bildirim gider.',
    `3️⃣ Üyeler oylama mesajına *evet* ya da *hayır* yanıtı verir. ${DAKIKA} dakika sonra evet fazlaysa reborn gelir.`,
    '   Eşitlikte ya da kimse oy vermezse gelmez. Sen de oy verebilirsin.\n',
    '🧹 *Sıfırlanan*: cüzdan, banka, kredi, tefeci, coin, mülk, Suly, hisse, yatırım, çete kasası, piyango, ödül, meslek, hapis, hazine.',
    '🛡️ *Kalan*: sayaçlar, rozet, kart, pet, evlilik, makam, unvan, kumar karnesi, şampiyonluk, çeteler.',
    '⭐ En zengin 3 kişi profilinde kalıcı yıldız alır.\n',
    `🤫 *Gizli*: reborn'dan sonraki ${Math.round(REBORN_SANS_MS / 3_600_000)} saat \`.crash\`'te (panelde de) herkesin kaybeden çekilişi %25 olasılıkla bir kez daha atılır. Gruba yalnızca "bazı kumar oyunlarında şans arttı" denir.\n`,
    '🛑 `.reborn iptal <grup id>` süren oylamayı kapatır.',
    '💾 Uygulamadan önce `data/yedek/reborn-oncesi-*.db` yedeği alınır; alınamazsa reborn yapılmaz.',
    '⚠️ Bot oylama sürerken yeniden başlarsa oylama düşer, yeniden başlatman gerekir.',
  ], [
    '♻️ *How to do a reborn*\n',
    '1️⃣ DM the bot `.reborn <group id>`: it shows what will be wiped, nothing changes.',
    '2️⃣ Type `.reborn confirm <group id>`: everyone in the group is tagged, the reborn is explained and the vote starts. Members also get a private notice.',
    `3️⃣ Members reply *yes* or *no* to the vote message. After ${DAKIKA} minutes, if yes wins the reborn happens.`,
    '   A tie or no votes means no reborn. You can vote too.\n',
    '🧹 *Reset*: wallet, bank, loans, loan sharks, coins, property, Suly, shares, investments, gang vaults, lottery, bounties, jobs, jail, treasury.',
    '🛡️ *Kept*: counters, badges, cards, pets, marriages, offices, titles, gambling reports, championships, gangs.',
    '⭐ The 3 richest people get a permanent star on their profile.\n',
    `🤫 *Secret*: for ${Math.round(REBORN_SANS_MS / 3_600_000)} hours after the reborn, everyone's losing \`.crash\` draw (on the panel too) is re-rolled once with a 25% chance. The group is only told "luck went up in some gambling games".\n`,
    '🛑 `.reborn cancel <group id>` closes a running vote.',
    '💾 A `data/yedek/reborn-oncesi-*.db` backup is taken first; if it fails, no reborn happens.',
    '⚠️ If the bot restarts during the vote, the vote is lost and you need to start it again.',
  ]),

  async execute({ sock, msg, args, from, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    if (parsed.isGroup) {
      logger.info({ from }, t('.reborn grupta yazıldı, yok sayıldı', '.reborn typed in a group, ignored'))
      return
    }

    try {
      const ilk = trLower(args[0] || '')
      const eylem = { onay: 'onay', confirm: 'onay', iptal: 'iptal', cancel: 'iptal' }[ilk] ?? null
      const grup = grupIdCoz(String((eylem ? args[1] : args[0]) || '').replace(/`/g, ''))
      if (!grup) return await yaz(t('Kullanım: `.reborn <grup id>`, sonra `.reborn onay <grup id>`. Durdurmak için `.reborn iptal <grup id>`.', 'Usage: `.reborn <group id>`, then `.reborn confirm <group id>`. To stop: `.reborn cancel <group id>`.'))

      if (eylem === 'iptal') {
        return await yaz(rebornIptal(grup) ? t('🛑 Oylama iptal edildi, hiçbir şey değişmedi.', '🛑 The vote was cancelled, nothing changed.') : t('Bu grupta süren reborn oylaması yok.', 'There is no reborn vote running in this group.'))
      }

      if (rebornSuruyor(grup)) return await yaz(t('♻️ Bu grupta oylama zaten sürüyor.', '♻️ A vote is already running in this group.'))

      let metadata
      try {
        metadata = await groupMetadata(sock, grup)
      } catch (err) {
        logger.error({ err, grup }, t('.reborn grup bilgisi alınamadı', '.reborn could not fetch group info'))
        return await yaz(t('❌ Grup bulunamadı ya da bot grupta değil.', '❌ Group not found or the bot is not in it.'))
      }
      const ad = metadata.subject || 'Grup'

      if (!eylem) {
        const o = rebornOnizle({ chatJid: grup })
        if (!o) return await yaz(t('❌ Veritabanına ulaşılamadı.', '❌ Could not reach the database.'))
        return await yaz([
          t(`♻️ *${ad}* — ${o.no}. reborn için önizleme (hiçbir şey değişmedi)`, `♻️ *${ad}* — preview for reborn #${o.no} (nothing changed)`),
          '',
          t(`👥 Hesabı olan üye: ${o.uye}`, `👥 Members with an account: ${o.uye}`),
          t(`💰 Piyasadaki para: ${binlik(o.arz)} XP`, `💰 Money supply: ${binlik(o.arz)} XP`),
          t(`🪙 Kur: ${binlik(o.kur)} XP`, `🪙 Rate: ${binlik(o.kur)} XP`),
          t(`🏛️ Hazine: ${binlik(o.kasa)} XP`, `🏛️ Treasury: ${binlik(o.kasa)} XP`),
          ...(o.zenginler.length ? ['', t('⭐ Yıldız alacaklar:', '⭐ Getting a star:'), ...o.zenginler.map((z, i) => `${i + 1}. ${displayName(z.user_jid)} — ${binlik(z.servet)} XP`)] : []),
          '',
          t(`Oylamayı başlatmak için: \`.reborn onay ${grup}\``, `To start the vote: \`.reborn confirm ${grup}\``),
        ].join('\n'))
      }

      if (darbeSuruyor(grup)) return await yaz(t('🪖 Bu grupta darbe sürüyor, bitmesini bekle.', '🪖 A coup is underway in this group, wait for it to end.'))

      const sahip = sahipUyeKimligi(metadata)
      if (!sahip) return await yaz(t('❌ Sen bu grupta görünmüyorsun.', '❌ You don\'t appear in this group.'))

      const duyuruldu = await rebornDuyur({ sock, chatJid: grup, metadata, sahip })
      if (!duyuruldu) return await yaz(t('⚠️ Grup duyurusu gönderilemedi, oylama başlamadı.', '⚠️ The group announcement failed, the vote did not start.'))

      await yaz(t(`♻️ *${ad}* grubunda oylama başladı. Sonuç ${DAKIKA} dakika sonra grupta. Durdurmak için: \`.reborn iptal ${grup}\``, `♻️ The vote started in *${ad}*. The result comes in the group in ${DAKIKA} minutes. To stop: \`.reborn cancel ${grup}\``))
    } catch (err) {
      logger.error({ err }, t('.reborn başarısız', '.reborn failed'))
      await yaz(t('❌ Bir şeyler ters gitti.', '❌ Something went wrong.')).catch((e) => logger.error({ err: e }, t('.reborn hata mesajı gönderilemedi', '.reborn could not send error message')))
    }
  },
}
