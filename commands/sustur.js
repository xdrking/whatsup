import { jidNormalizedUser } from '@whiskeysockets/baileys'
import { isGroupAdmin, requireGroupMetadata, sahipUyeKimligi, uyeKimligiBul } from '../lib/group.js'
import { susturulanUyeler, uyeSerbest, uyeSustur } from '../lib/uyeSustur.js'
import { mentionOf, resolveTargets } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { t, YEREL } from '../lib/dil.js'

const KULLANIM = t('Kullanım: `.sustur @kişi [dakika]`  •  `.sustur kaldır @kişi`  •  `.sustur liste`', 'Usage: `.silence @user [minutes]`  •  `.silence remove @user`  •  `.silence list`')

function saatYaz(ms) {
  return new Intl.DateTimeFormat(YEREL, { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' }).format(ms)
}

export default {
  name: 'sustur',
  aliases: ['susturkaldır', 'susturkaldir'],
  en: 'silence',
  description: t('Üyeyi susturur, bot mesajlarını siler (admin)', 'Silences a member, the bot deletes their messages (admin)'),
  usage: t('.sustur @kişi [dakika]  —  .sustur kaldır @kişi  —  .sustur liste', '.silence @user [minutes]  —  .silence remove @user  —  .silence list'),
  details: t([
    'Yalnızca grup adminleri kullanabilir. Botun grupta admin olması gerekir.',
    '`.sustur @ali` — Ali\'nin her mesajını bot siler, kaldırılana kadar. `.sustur @ali 30` — 30 dakika.',
    'Susturulan kişinin komutları da çalışmaz, mesajları istatistiğe sayılmaz.',
    '`.sustur kaldır @ali` ya da `.susturkaldır @ali` açar. `.sustur liste` susturulanları yazar.',
    'Bot sahibi, bot ve adminler susturulamaz. Botu susturmak için `.sus`.',
  ], [
    'Only group admins can use it. The bot must be an admin in the group.',
    '`.silence @ali` — the bot deletes every message from Ali until removed. `.silence @ali 30` — 30 minutes.',
    'The silenced person\'s commands don\'t work either and their messages don\'t count in stats.',
    '`.silence remove @ali` lifts it. `.silence list` shows who is silenced.',
    'The bot owner, the bot and admins can\'t be silenced. To silence the bot use `.mute`.',
  ]),
  category: 'grup',
  cooldown: 3,
  ownerOnly: false,

  async execute({ sock, msg, args, from, sender, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
      if (!metadata) return

      if (!isGroupAdmin(metadata, sender)) return await yaz(t('🔇 Üyeleri yalnızca grup adminleri susturabilir.', '🔇 Only group admins can silence members.'))

      const komut = trLower(parsed.body.trim().split(/\s+/)[0] || '')
      const islem = trLower(args[0] || '')

      if (islem === 'liste' || islem === 'list') {
        const liste = susturulanUyeler(from)
        if (!liste.length) return await yaz(t('🔇 Susturulan kimse yok.', '🔇 Nobody is silenced.'))
        return await yaz(
          [t('🔇 *Susturulanlar*', '🔇 *Silenced*'), ...liste.map((u) => `${mentionOf(u.jid)} — ${u.bitis ? t(`${saatYaz(u.bitis)}'e kadar`, `until ${saatYaz(u.bitis)}`) : t('kaldırılana kadar', 'until removed')}`)].join('\n'),
          liste.map((u) => u.jid),
        )
      }

      const [hedefHam] = resolveTargets(parsed)
      if (!hedefHam) return await yaz(KULLANIM)
      const hedef = uyeKimligiBul(metadata, hedefHam)
      if (!hedef) return await yaz(t('❌ Bu kişi grupta bulunamadı.', '❌ That person is not in the group.'))

      if (komut.includes('kaldır') || komut.includes('kaldir') || ['kaldır', 'kaldir', 'aç', 'ac', 'remove', 'unsilence'].includes(islem)) {
        if (!uyeSerbest(from, hedef)) return await yaz(t(`🔈 ${mentionOf(hedef)} zaten susturulmamış.`, `🔈 ${mentionOf(hedef)} isn\'t silenced.`), [hedef])
        return await yaz(t(`🔈 ${mentionOf(hedef)} artık konuşabilir.`, `🔈 ${mentionOf(hedef)} can talk again.`), [hedef])
      }

      const botKimlikleri = [sock.user?.id, sock.user?.lid].filter(Boolean).map((j) => jidNormalizedUser(j))
      if (botKimlikleri.includes(hedef)) return await yaz(t('🤖 Beni susturmak için `.sus` yazın.', '🤖 To silence me, type `.mute`.'))
      if (hedef === sahipUyeKimligi(metadata)) return await yaz(t('👑 Bot sahibi susturulamaz.', '👑 The bot owner can\'t be silenced.'))
      if (hedef === sender) return await yaz(t('❌ Kendini susturamazsın.', '❌ You can\'t silence yourself.'))
      if (isGroupAdmin(metadata, hedef)) return await yaz('❌ Adminler susturulamaz.')
      // Admin değilse WhatsApp silmeyi reddeder; susturma işe yaramaz görünmesin.
      if (!botKimlikleri.some((j) => isGroupAdmin(metadata, j))) return await yaz(t('❌ Mesaj silebilmem için önce beni grupta admin yapın.', '❌ Make me a group admin first so I can delete messages.'))

      const dakikaHam = args.find((a) => /^\d{1,5}$/.test(a))
      const dakika = dakikaHam ? Number(dakikaHam) : 0
      const bitis = uyeSustur(from, hedef, dakika)

      await yaz(
        t(`🔇 ${mentionOf(hedef)} susturuldu, mesajlarını sileceğim${bitis ? ` (${saatYaz(bitis)}'e kadar)` : ''}.\nAçmak için: \`.sustur kaldır @kişi\``, `🔇 ${mentionOf(hedef)} is silenced, I will delete their messages${bitis ? ` (until ${saatYaz(bitis)})` : ''}.\nTo lift it: \`.silence remove @user\``),
        [hedef],
      )
    } catch (err) {
      logger.error({ err, from }, t('.sustur başarısız', '.sustur failed'))
      await yaz(t('❌ Bir şeyler ters gitti.', '❌ Something went wrong.')).catch((e) => logger.error({ err: e }, t('.sustur hata mesajı gönderilemedi', '.sustur could not send error message')))
    }
  },
}
