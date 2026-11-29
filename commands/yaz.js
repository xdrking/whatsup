import logger from '../lib/logger.js'
import { imageToSticker } from '../lib/sticker.js'
import { renderTextSticker } from '../lib/quote.js'
import { t } from '../lib/dil.js'

const MAX_UZUNLUK = 200

export default {
  name: 'yaz',
  en: 'ttp',
  aliases: ['yazı', 'yazi', 'metinsticker', 'textsticker'],
  description: t('Yazdığın metni kenarlıklı yazı sticker\'ı yapar', 'Turns your text into an outlined text sticker'),
  usage: t('.yaz merhaba dünya', '.ttp hello world'),
  details: t([
    '`.yaz günaydın` → beyaz, siyah kenarlıklı yazı sticker\'ı.',
    'Bir mesajı yanıtlayıp `.yaz` dersen o mesajın metni kullanılır.',
    `En fazla ${MAX_UZUNLUK} karakter; uzun metinde yazı küçülür.`,
    'Yazanın adı ve fotoğrafıyla sohbet balonu istersen: mesajı yanıtlayıp `.sticker`.',
  ], [
    '`.ttp good morning` → white text sticker with a black outline.',
    'Reply to a message with `.ttp` to use that message\'s text.',
    `At most ${MAX_UZUNLUK} characters; long text gets smaller.`,
    'For a chat bubble with the author\'s name and photo: reply to the message with `.sticker`.',
  ]),
  category: 'medya',
  ownerOnly: false,
  // Pango çizimi + WebP dönüşümü: arka arkaya tetiklenmesin.
  cooldown: 10,

  async execute({ sock, msg, from, text, parsed }) {
    const metin = text.trim() || parsed.quoted?.body?.trim() || ''

    if (!metin || metin.length > MAX_UZUNLUK) {
      await sock.sendMessage(
        from,
        { text: t(`✍️ Kullanım: \`.yaz metin\` ya da bir mesajı yanıtlayıp \`.yaz\` (en fazla ${MAX_UZUNLUK} karakter)`, `✍️ Usage: \`.ttp text\` or reply to a message with \`.ttp\` (at most ${MAX_UZUNLUK} characters)`) },
        { quoted: msg },
      )
      return
    }

    try {
      const png = await renderTextSticker(metin)
      const sticker = await imageToSticker(png, {
        pack: process.env.BOT_NAME || 'wp-bot',
        author: parsed.pushName || 'wp-bot',
      })
      await sock.sendMessage(from, { sticker }, { quoted: msg })
    } catch (err) {
      logger.error({ err }, t('Yazı sticker\'ı üretilemedi', 'Could not create text sticker'))
      throw err
    }
  },
}
