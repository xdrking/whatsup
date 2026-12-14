import { BAKAN_GUNLUK } from '../lib/devlet.js'
import { requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import { kumarAffet } from '../lib/stats.js'
import { mentionOf, resolveTargets } from '../lib/target.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'
import { ayarDeger } from '../lib/ayarlar.js'

export default {
  name: 'kumaraf',
  aliases: ['kumarafı', 'kumarafi'],
  en: 'gamblepardon',
  description: t('Günlük kumar tavanını dolduran kişinin kumar yasağını kaldırır', 'Lifts the gambling ban of someone who hit the daily gambling cap'),
  usage: t('.kumaraf @kişi | .kumaraf (kendine)', '.gamblepardon @user | .gamblepardon (yourself)'),
  get details() {
    return t([
    'Yalnızca bot sahibi ve İçişleri Bakanı kullanır.',
    'Günde piyasanın yarısını kumardan kazanan gece yarısına kadar kumar oynayamaz. `.kumaraf @kişi` bu yasağı kaldırır, kişinin bugünkü tavanı baştan dolar.',
    'Kimse etiketlenmezse yazan kendini affeder: WhatsApp kişinin kendini etiketlemesine izin vermiyor.',
    `İçişleri Bakanı için \`.bakan af\` ile aynı günlük hakkı harcar (günde ${ayarDeger('bakanGunluk')}). İflas ve hapis yasağını kaldırmaz.`,
  ], [
    'Only the bot owner and the Interior Minister can use it.',
    'Anyone who wins half the money supply from gambling in a day can\'t gamble until midnight. `.gamblepardon @user` lifts this ban, their cap for today starts over.',
    'With no tag, the writer pardons themselves: WhatsApp doesn\'t let you tag yourself.',
    `For the Interior Minister it uses the same daily rights as \`.minister pardon\` (${ayarDeger('bakanGunluk')} a day). It doesn't lift bankruptcy or jail bans.`,
  ])
  },
  category: 'toplum',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, parsed, isOwner }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
      if (!metadata) return

      const [ham = sender] = resolveTargets(parsed)
      const hedef = uyeKimligiBul(metadata, ham)
      if (!hedef) return await yaz(t('❌ Bu kişi grupta bulunamadı.', '❌ That person is not in the group.'))

      const s = kumarAffet({ chatJid: from, userJid: sender, hedef, sahip: isOwner })
      if (!s) return await yaz(t('🏛️ Şu an yapılamıyor, sonra dene.', '🏛️ Can\'t do that right now, try later.'))
      if (s.degil) return await yaz(t('🚔 Kumar affını yalnızca İçişleri Bakanı ve bot sahibi çıkarır.', '🚔 Only the Interior Minister and the bot owner can pardon gambling.'))
      if (s.bugunVar) return await yaz(t(`🚔 Bugünkü ${ayarDeger('bakanGunluk')} hakkını kullandın, yarın tekrar.`, `🚔 You used your ${ayarDeger('bakanGunluk')} rights for today, try again tomorrow.`))
      if (s.yasakYok) return await yaz(t(`🎰 ${mentionOf(hedef)} kumar tavanına takılmamış.`, `🎰 ${mentionOf(hedef)} hasn\'t hit the gambling cap.`), [hedef])

      const hak = s.kalan === null ? '' : t(`\n(Bugün kalan hakkın: ${s.kalan})`, `\n(Rights left today: ${s.kalan})`)
      await yaz(t(`🎰 ${mentionOf(sender)}, ${mentionOf(hedef)} için kumar affı çıkardı. Masalar yeniden açık!${hak}`, `🎰 ${mentionOf(sender)} pardoned ${mentionOf(hedef)}\'s gambling. The tables are open again!${hak}`), [sender, hedef])
    } catch (err) {
      logger.error({ err, from }, t('.kumaraf başarısız', '.kumaraf failed'))
      await yaz(t('🏛️ Bir şeyler ters gitti.', '🏛️ Something went wrong.')).catch((e) => logger.error({ err: e }, t('.kumaraf hata mesajı gönderilemedi', '.kumaraf could not send error message')))
    }
  },
}
