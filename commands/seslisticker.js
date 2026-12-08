import { downloadMediaMessage } from '@whiskeysockets/baileys'
import logger, { baileysLogger } from '../lib/logger.js'
import { sesliStickerParcalari } from '../lib/sticker.js'
import { AZAMI_SES_SANIYE, sesliStickerGonder } from '../lib/sesliSticker.js'
import { t } from '../lib/dil.js'

// `.sticker` ile aynı sınır: uzun videoyu indirmek boşuna trafik.
const AZAMI_VIDEO_SANIYE = 30

function videoBul(msg, parsed) {
  if (parsed.quoted?.type === 'videoMessage') return parsed.quoted
  if (parsed.type === 'videoMessage') return { type: parsed.type, key: msg.key, message: parsed.content }
  return null
}

export default {
  name: 'seslisticker',
  en: 'soundsticker',
  aliases: ['sesli', 'ssticker'],
  description: t('Yanıtlanan sesli videoyu sesli sticker yapar', 'Turns the replied video with sound into a sound sticker'),
  usage: t('.seslisticker (sesli bir videoyu yanıtlayarak)', '.soundsticker (replying to a video with sound)'),
  details: t([
    'Sesli bir videoyu yanıtlayıp `.seslisticker` yaz → dokununca sesi çalan sticker olur.',
    `Video en fazla ${AZAMI_VIDEO_SANIYE} sn olmalı; ilk ${AZAMI_SES_SANIYE} sn'si alınır, görüntü ve ses aynı uzunluktadır.`,
    'Sesli sticker\'ı eski WhatsApp sürümleri düz sticker olarak gösterebilir.',
  ], [
    'Reply to a video with sound with `.soundsticker` → a sticker that plays its sound when tapped.',
    `The video must be ${AZAMI_VIDEO_SANIYE} s or shorter; the first ${AZAMI_SES_SANIYE} s are used, picture and sound the same length.`,
    'Older WhatsApp versions may show a sound sticker as a plain sticker.',
  ]),
  category: 'medya',
  ownerOnly: false,
  cooldown: 10,

  async execute({ sock, msg, from, parsed }) {
    const video = videoBul(msg, parsed)
    if (!video) {
      await sock.sendMessage(from, {
        text: t('Sesli bir videoyu yanıtlayıp `.seslisticker` yaz.', 'Reply to a video with sound with `.soundsticker`.'),
      }, { quoted: msg })
      return
    }

    const saniye = video.message?.videoMessage?.seconds ?? 0
    if (saniye > AZAMI_VIDEO_SANIYE) {
      await sock.sendMessage(from, {
        text: t(`Video çok uzun (${saniye} sn). En fazla ${AZAMI_VIDEO_SANIYE} sn olmalı.`,
          `The video is too long (${saniye} s). It must be at most ${AZAMI_VIDEO_SANIYE} s.`),
      }, { quoted: msg })
      return
    }

    await sock.sendMessage(from, { react: { text: '⏳', key: msg.key } })
    try {
      const buffer = await downloadMediaMessage(
        video, 'buffer', {},
        { logger: baileysLogger, reuploadRequest: sock.updateMediaMessage },
      )
      const { webp, ses, saniye: sure } = await sesliStickerParcalari(buffer, {
        pack: process.env.BOT_NAME || 'wp-bot',
        author: parsed.pushName || 'wp-bot',
      }, AZAMI_SES_SANIYE)
      if (!ses) {
        await sock.sendMessage(from, { react: { text: '❌', key: msg.key } })
        await sock.sendMessage(from, {
          text: t('Bu videoda ses yok, düz sticker için `.sticker` yaz.', 'This video has no sound; use `.sticker` for a plain sticker.'),
        }, { quoted: msg })
        return
      }
      const sesSaniye = Math.max(1, Math.min(Math.round(sure), AZAMI_SES_SANIYE))
      await sesliStickerGonder(sock, from, { webp, ses, saniye: sesSaniye, alinti: msg })
      await sock.sendMessage(from, { react: { text: '✅', key: msg.key } })
    } catch (err) {
      await sock.sendMessage(from, { react: { text: '❌', key: msg.key } })
      logger.error({ err }, t('Sesli sticker üretilemedi', 'Could not create sound sticker'))
      await sock.sendMessage(from, {
        text: t('Sesli sticker yapılamadı.', 'Could not make the sound sticker.'),
      }, { quoted: msg })
    }
  },
}
