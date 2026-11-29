import { downloadMediaMessage, jidNormalizedUser } from '@whiskeysockets/baileys'
import { getDb } from '../lib/db.js'
import { requireGroup } from '../lib/group.js'
import logger, { baileysLogger } from '../lib/logger.js'
import { engelBitisi, gonderiYaz, medyaKaydet, medyaSil } from '../lib/sosyal.js'
import { t } from '../lib/dil.js'

// Yalnızca açıkça paylaşılan mesaj saklanır: bot WhatsApp içeriğini kendiliğinden tutmaz (Faz 69).
const MEDYA_TURLERI = new Set(['imageMessage', 'stickerMessage'])

export default {
  name: 'paylaş',
  aliases: ['paylas'],
  en: 'share',
  description: t('Yanıtlanan fotoğrafı, sticker\'ı ya da metni paneldeki grup akışına gönderir', 'Send the replied photo, sticker or text to the group feed on the panel'),
  usage: t('.paylaş [not] (bir mesajı yanıtlayarak) ya da .paylaş <metin>', '.share [note] (replying to a message) or .share <text>'),
  details: t([
    'Bir fotoğrafa, sticker\'a ya da mesaja yanıt verip `.paylaş` yaz → panelde akışa senin adınla düşer.',
    '`.paylaş efsane kare #halısaha` → yazdığın not gönderinin metni olur.',
    'Yanıtsız `.paylaş merhaba` → yalnızca metin paylaşır.',
    'Başkasının mesajıysa gönderide kimin mesajı olduğu yazar. Video paylaşılmaz.',
  ], [
    'Reply to a photo, sticker or message and type `.share` → it lands in the panel feed under your name.',
    '`.share epic shot #football` → the note becomes the post text.',
    'Without a reply, `.share hello` shares just text.',
    'If it is someone else\'s message, the post says whose it was. Videos are not shared.',
  ]),
  category: 'grup',
  cooldown: 20,

  async execute({ sock, msg, text, from, sender, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return
    const yanit = (metin) => sock.sendMessage(from, { text: metin }, { quoted: msg })
    if (engelBitisi(from, sender)) {
      await yanit(t('🚫 Yönetim seni sosyal bölümde yazmaktan engelledi.', '🚫 The admins have blocked you from posting in the social section.'))
      return
    }
    const q = parsed.quoted
    const not = text.trim()
    const medyaVar = q && MEDYA_TURLERI.has(q.type) && !q.message.stickerMessage?.isAnimated
    const metin = [not, q?.body ?? ''].filter(Boolean).join('\n\n')
    if (!medyaVar && !metin) {
      await yanit(t('Bir fotoğrafa ya da mesaja yanıt verip `.paylaş` yaz, ya da `.paylaş <metin>`.', 'Reply to a photo or message and type `.share`, or `.share <text>`.'))
      return
    }

    let medya = ''
    try {
      if (medyaVar) {
        const tampon = await downloadMediaMessage(q, 'buffer', {}, { logger: baileysLogger, reuploadRequest: sock.updateMediaMessage })
        medya = await medyaKaydet(tampon)
      }
      const kaynak = q?.key?.participant ? jidNormalizedUser(q.key.participant) : sender
      const s = gonderiYaz({ chatJid: from, userJid: sender, metin, medya, kaynak })
      if (s.hata) {
        if (medya) medyaSil(medya)
        await yanit(`❌ ${s.hata}`)
        return
      }
      const adres = getDb()?.prepare("SELECT deger FROM ayar WHERE anahtar = 'panel_adres'").get()?.deger
      await yanit(adres
        ? t(`✅ Akışa düştü: ${adres}/s/gonderi?grup=${encodeURIComponent(from)}&id=${s.id}`, `✅ Posted to the feed: ${adres}/s/gonderi?grup=${encodeURIComponent(from)}&id=${s.id}`)
        : t('✅ Akışa düştü.', '✅ Posted to the feed.'))
    } catch (err) {
      if (medya) medyaSil(medya)
      logger.error({ err }, t('Mesaj akışa paylaşılamadı', 'Could not share message to feed'))
      await yanit(t('❌ Paylaşılamadı, biraz sonra yeniden dene.', '❌ Could not share, try again in a bit.'))
    }
  },
}
