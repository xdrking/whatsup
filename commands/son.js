import { formatAgo, lastSender } from '../lib/activity.js'
import { requireGroup } from '../lib/group.js'
import { mentionOf } from '../lib/target.js'
import { t } from '../lib/dil.js'

export default {
  name: 'son',
  aliases: ['sonmesaj', 'sonyazan'],
  en: 'last',
  description: t('Grupta en son mesaj yazan kişiyi gösterir', 'Shows who wrote the last message in the group'),
  usage: t('.son', '.last'),
  category: 'grup',
  ownerOnly: false,

  async execute({ sock, msg, from, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    const entry = lastSender(from)

    if (!entry) {
      await sock.sendMessage(
        from,
        { text: t('Henüz kayıt yok. (Bot yeni başlatıldıysa ilk mesajlarla dolmaya başlar.)', 'Nothing recorded yet. (If the bot just started, it fills up with the first messages.)') },
        { quoted: msg },
      )
      return
    }

    await sock.sendMessage(
      from,
      {
        text: t(`🗣️ En son yazan: ${mentionOf(entry.jid)} — ${formatAgo(entry.at)}`, `🗣️ Last message by: ${mentionOf(entry.jid)} — ${formatAgo(entry.at)}`),
        mentions: [entry.jid],
      },
      { quoted: msg },
    )
  },
}
