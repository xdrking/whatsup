import { requireGroup } from '../lib/group.js'
import { rehberMetni, yapilanAdimlar } from '../lib/rehber.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

export default {
  name: 'başla',
  en: 'start',
  aliases: ['basla', 'rehber', 'guide'],
  description: t('Yeni üye rehberi: 5 adımda başla, neyi yaptığını gör', 'New member guide: 5 steps to get started, with your progress'),
  usage: t('.başla', '.start'),
  category: 'araç',
  ownerOnly: false,

  async execute({ sock, msg, from, sender, parsed }) {
    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return
      // Veritabanı okunamazsa rehber yine gelir, yalnızca işaretler boş kalır.
      await sock.sendMessage(from, { text: rehberMetni(yapilanAdimlar(from, sender) ?? undefined) }, { quoted: msg })
    } catch (err) {
      logger.error({ err, from }, t('.başla başarısız', '.start failed'))
      await sock.sendMessage(from, { text: t('👋 Rehber şu an açılamadı.', '👋 The guide could not be opened right now.') }, { quoted: msg })
        .catch((e) => logger.error({ err: e }, t('.başla hata mesajı gönderilemedi', '.start could not send the error message')))
    }
  },
}
