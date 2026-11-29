import { downloadMediaMessage } from '@whiskeysockets/baileys'
import logger, { baileysLogger } from '../lib/logger.js'
import { stickerToImage, stickerToVideo } from '../lib/sticker.js'
import { t } from '../lib/dil.js'

export default {
  name: 'al',
  en: 'toimg',
  aliases: ['gorsel', 'görsel', 'unsticker'],
  description: t('Yanıtlanan sticker\'ı görsele (animasyonluysa videoya) çevirir', 'Turns the replied sticker into an image (or a video if animated)'),
  usage: t('.al (bir sticker\'ı yanıtlayarak)', '.toimg (replying to a sticker)'),
  details: t([
    'Bir sticker\'ı yanıtlayıp `.al` yaz → görsel olarak geri gelir.',
    'Animasyonlu sticker, GIF gibi döngüsel oynayan video olarak gelir.',
  ], [
    'Reply to a sticker with `.toimg` → it comes back as an image.',
    'An animated sticker comes back as a looping, GIF-like video.',
  ]),
  category: 'medya',
  ownerOnly: false,
  // Medya dönüşümü (sharp/ffmpeg) ağır: arka arkaya tetiklenmesin.
  cooldown: 10,

  async execute({ sock, msg, from, parsed }) {
    const quoted = parsed.quoted

    if (quoted?.type !== 'stickerMessage') {
      await sock.sendMessage(
        from,
        { text: t('Bir sticker\'a yanıt vererek `.al` yaz.', 'Reply to a sticker with `.toimg`.') },
        { quoted: msg },
      )
      return
    }

    await sock.sendMessage(from, { react: { text: '⏳', key: msg.key } })

    try {
      const buffer = await downloadMediaMessage(
        quoted,
        'buffer',
        {},
        { logger: baileysLogger, reuploadRequest: sock.updateMediaMessage },
      )

      const isAnimated = Boolean(quoted.message.stickerMessage?.isAnimated)

      if (isAnimated) {
        const video = await stickerToVideo(buffer)
        // gifPlayback: WhatsApp'ta sessiz, döngüsel GIF gibi oynar.
        await sock.sendMessage(from, { video, gifPlayback: true }, { quoted: msg })
      } else {
        const image = await stickerToImage(buffer)
        await sock.sendMessage(from, { image }, { quoted: msg })
      }

      await sock.sendMessage(from, { react: { text: '✅', key: msg.key } })
    } catch (err) {
      // Tepki temizlenmezse mesajda kalıcı olarak ⏳ görünür.
      await sock.sendMessage(from, { react: { text: '❌', key: msg.key } })
      logger.error({ err }, t('Sticker geri çevrilemedi', 'Could not convert sticker back'))
      throw err
    }
  },
}
