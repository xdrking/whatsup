import { isAdmin, requireGroupMetadata } from '../lib/group.js'
import { displayName } from '../lib/target.js'
import { t } from '../lib/dil.js'

// Kalabalık grupta tek mesaj hem okunmaz hem WhatsApp'ın metin sınırına dayanır.
const SATIR_PER_MESAJ = 60

export default {
  name: 'üyeler',
  en: 'members',
  aliases: ['uyeler', 'liste'],
  description: t('Grup üyelerini listeler (etiketlemeden)', 'Lists the group members (without tagging)'),
  usage: t('.üyeler', '.members'),
  category: 'grup',
  ownerOnly: false,

  async execute({ sock, msg, from, parsed }) {
    const meta = await requireGroupMetadata({ sock, msg, from, parsed })
    if (!meta) return

    const uyeler = meta.participants || []

    if (!uyeler.length) {
      await sock.sendMessage(from, { text: t('Üye listesi alınamadı.', 'Could not get the member list.') }, { quoted: msg })
      return
    }

    // Bilerek etiketsiz: liste bilgi amaçlı, herkese bildirim göndermek
    // `.etiket` komutunun işi.
    const lines = uyeler.map((uye, index) => {
      const isaret = isAdmin(uye) ? '🛡️ ' : ''
      return `${index + 1}. ${isaret}${displayName(uye.id)}`
    })

    for (let i = 0; i < lines.length; i += SATIR_PER_MESAJ) {
      const parca = lines.slice(i, i + SATIR_PER_MESAJ)
      const baslik = i === 0
        ? `*${t('Üyeler', 'Members')}* (${uyeler.length})\n`
        : `*${t('Üyeler', 'Members')}* (${i + 1}-${i + parca.length})\n`

      await sock.sendMessage(from, { text: baslik + parca.join('\n') }, { quoted: msg })
    }
  },
}
