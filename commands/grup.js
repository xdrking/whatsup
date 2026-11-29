import { isAdmin, requireGroupMetadata } from '../lib/group.js'
import { t, YEREL } from '../lib/dil.js'

const tarih = new Intl.DateTimeFormat(YEREL, {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Europe/Istanbul',
})

// Baileys `creation`'ı saniye cinsinden, bazen string olarak verir.
function olusturulma(creation) {
  const seconds = Number(creation)
  if (!seconds) return t('bilinmiyor', 'unknown')
  return tarih.format(new Date(seconds * 1000))
}

export default {
  name: 'grup',
  aliases: ['grupbilgi', 'groupinfo'],
  en: 'group',
  description: t('Grup adı, ID\'si, üye sayısı ve oluşturulma bilgisini gösterir', 'Shows the group name, ID, member count and creation date'),
  usage: t('.grup', '.group'),
  category: 'grup',
  ownerOnly: false,

  async execute({ sock, msg, from, parsed }) {
    const meta = await requireGroupMetadata({ sock, msg, from, parsed })
    if (!meta) return

    const uyeler = meta.participants || []
    const adminSayisi = uyeler.filter(isAdmin).length

    const lines = [
      `📛 *${meta.subject || t('adsız grup', 'unnamed group')}*`,
      `🆔 \`${meta.id}\``,
      `👥 ${t('Üye', 'Members')}: ${uyeler.length}  •  Admin: ${adminSayisi}`,
      `📅 ${t('Kuruldu', 'Created')}: ${olusturulma(meta.creation)}`,
    ]

    // Bu alanları WhatsApp her zaman vermez; yoksa satır hiç yazılmaz.
    if (meta.owner) lines.push(`👑 ${t('Kurucu', 'Owner')}: @${meta.owner.split('@')[0]}`)
    if (meta.desc) lines.push('', `📝 ${meta.desc.slice(0, 300)}`)

    await sock.sendMessage(
      from,
      { text: lines.join('\n'), mentions: meta.owner ? [meta.owner] : [] },
      { quoted: msg },
    )
  },
}
