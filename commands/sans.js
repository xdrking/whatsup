import { sansAc, sansKapat, sansliMi } from '../lib/sahipSans.js'
import { SAHIP_CRASH_ARALIK, SAHIP_CRASH_TABAN, SAHIP_SANSI, SAHIP_SEKER_SANSI } from '../lib/kumar.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

export default {
  name: 'şans',
  aliases: ['sans'],
  en: 'luck',
  description: t('Bot sahibi: gizli kumar şansını açar/kapatır', 'Bot owner: turns hidden gambling luck on or off'),
  usage: t('.şans [aç|kapat]', '.luck [on|off]'),
  category: 'kumar',
  // .help'te hiç görünmez; şansın varlığı gruba sezdirilmez.
  hidden: true,
  ownerOnly: true,
  cooldown: 0,

  async execute({ sock, msg, args, from, sender, parsed }) {
    // Grupta yazılırsa iz bırakmadan düşer (.xpver gibi).
    if (parsed.isGroup) {
      logger.info({ from }, t('.şans grupta yazıldı, yok sayıldı', '.şans typed in a group, ignored'))
      return
    }

    try {
      const a = String(args[0] || '').toLocaleLowerCase('tr')
      let kapatilan = []
      // Açan kişinin numarası ve LID'i saklanır; listede kalan eski sahibin şansı kapanır.
      if (['aç', 'ac', 'açık', 'acik', 'on'].includes(a)) ({ kapatilan } = sansAc([sender, parsed.senderPn]))
      else if (['kapat', 'kapa', 'kapalı', 'kapali', 'off'].includes(a)) sansKapat()
      else if (a) {
        await sock.sendMessage(from, { text: t('🍀 `.şans aç` ya da `.şans kapat` yaz.', '🍀 Type `.luck on` or `.luck off`.') }, { quoted: msg })
        return
      }

      const lines = sansliMi(sender, parsed.senderPn)
        ? [
            t('🍀 Şans *açık* (yalnızca senin için; WhatsApp ve panel).', '🍀 Luck is *on* (only for you; WhatsApp and panel).'),
            t(`• Tek elde biten oyunlar (bahis, slot, rulet, kazı, plinko, crash): kaybeden el %${SAHIP_SANSI * 100} ihtimalle yeniden atılır, her ${SAHIP_CRASH_ARALIK}. crash en az ${SAHIP_CRASH_TABAN}x.`, `• Single-hand games (coinflip, slot, roulette, scratch, plinko, crash): a losing hand is re-rolled with a ${SAHIP_SANSI * 100}% chance, every ${SAHIP_CRASH_ARALIK}th crash is at least ${SAHIP_CRASH_TABAN}x.`),
            t(`• Şeker Fırtınası: kaybeden çevirme iki kez, her biri %${SAHIP_SEKER_SANSI * 100} ihtimalle yeniden döner.`, `• Sugar Storm: a losing spin is re-spun twice, each with a ${SAHIP_SEKER_SANSI * 100}% chance.`),
            t(`• Blackjack, mayın, kule, hi-lo, penaltı: kaybettiren kart, kutu ya da kurtarış %${SAHIP_SANSI * 100} ihtimalle kurtarılır.`, `• Blackjack, mines, tower, hi-lo, penalties: the losing card, box or save is saved with a ${SAHIP_SANSI * 100}% chance.`),
            ...(kapatilan.length ? [t(`🔒 Eski sahiplikten kalan ${kapatilan.length} kişinin şansı kapatıldı.`, `🔒 Luck was turned off for ${kapatilan.length} people left over from earlier ownership.`)] : []),
            t('Kapatmak için `.şans kapat`.', 'To turn it off: `.luck off`.'),
          ]
        : [t('🍀 Şans *kapalı*, normal oyuncu gibi oynuyorsun.', '🍀 Luck is *off*, you play like a normal player.'), t('Açmak için `.şans aç`.', 'To turn it on: `.luck on`.')]
      await sock.sendMessage(from, { text: lines.join('\n') }, { quoted: msg })
    } catch (err) {
      logger.error({ err, from }, t('.şans başarısız', '.şans failed'))
      await sock.sendMessage(from, { text: t('🍀 Bir şeyler ters gitti.', '🍀 Something went wrong.') }, { quoted: msg }).catch((e) =>
        logger.error({ err: e }, t('.şans hata mesajı gönderilemedi', '.şans could not send error message')),
      )
    }
  },
}
