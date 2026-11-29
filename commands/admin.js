import { isAdmin, requireGroupMetadata } from '../lib/group.js'
import { mentionOf } from '../lib/target.js'
import { t } from '../lib/dil.js'

export default {
  name: 'admin',
  aliases: ['adminler', 'yoneticiler', 'yöneticiler'],
  en: 'admins',
  description: t('Gruptaki adminleri etiketleyerek listeler', 'Lists and tags the group admins'),
  usage: t('.admin', '.admins'),
  category: 'grup',
  ownerOnly: false,

  async execute({ sock, msg, from, parsed }) {
    const meta = await requireGroupMetadata({ sock, msg, from, parsed })
    if (!meta) return

    const adminler = (meta.participants || []).filter(isAdmin)

    if (!adminler.length) {
      await sock.sendMessage(from, { text: t('Bu grupta admin görünmüyor.', 'No admins visible in this group.') }, { quoted: msg })
      return
    }

    const jids = adminler.map((uye) => uye.id)
    const lines = adminler.map((uye) => {
      const isaret = uye.admin === 'superadmin' ? '👑' : '🛡️'
      return `${isaret} ${mentionOf(uye.id)}`
    })

    await sock.sendMessage(
      from,
      { text: [`*${t('Adminler', 'Admins')}* (${adminler.length})`, '', ...lines].join('\n'), mentions: jids },
      { quoted: msg },
    )
  },
}
