import { isAdmin, requireGroupMetadata } from '../lib/group.js'
import { t } from '../lib/dil.js'

export default {
  name: 'say',
  aliases: ['sayi', 'sayı', 'uyesayisi', 'üyesayısı'],
  en: 'count',
  description: t('Grubun üye sayısını gösterir', 'Shows the number of members in the group'),
  usage: t('.say', '.count'),
  category: 'grup',
  ownerOnly: false,

  async execute({ sock, msg, from, parsed }) {
    const meta = await requireGroupMetadata({ sock, msg, from, parsed })
    if (!meta) return

    const uyeler = meta.participants || []
    const adminSayisi = uyeler.filter(isAdmin).length

    await sock.sendMessage(
      from,
      { text: t(`👥 ${uyeler.length} üye (${adminSayisi} admin)`, `👥 ${uyeler.length} members (${adminSayisi} admins)`) },
      { quoted: msg },
    )
  },
}
