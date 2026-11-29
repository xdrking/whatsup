import logger from '../lib/logger.js'
import { parseTtsInput, textToVoice, MAX_CHARS } from '../lib/tts.js'
import { t } from '../lib/dil.js'

export default {
  name: 'tts',
  en: 'tts',
  aliases: ['ses', 'seslendir', 'speak'],
  description: t('Metni sese çevirip sesli mesaj olarak gönderir', 'Turns text into speech and sends it as a voice note'),
  usage: t('.tts merhaba dünya | tr  —  ya da bir mesajı yanıtlayarak .tts | en', '.tts hello world | en  —  or reply to a message with .tts | de'),
  details: t([
    '`.tts merhaba dünya` → Türkçe sesli mesaj.',
    'Dil için sona `| dil kodu` ekle: `.tts hello world | en`',
    'Bir mesajı yanıtlayıp `.tts` yazarsan o mesaj okunur; dil için `.tts | en`',
    'Bazı dil kodları: tr, en, de, fr, es, it, ru, ar, ja',
    'En fazla 500 karakter.',
  ], [
    '`.tts hello world` → English voice note.',
    'Add `| language code` at the end: `.tts merhaba dünya | tr`',
    'Reply to a message with `.tts` to read it aloud; for a language `.tts | de`',
    'Some language codes: en, tr, de, fr, es, it, ru, ar, ja',
    'At most 500 characters.',
  ]),
  category: 'medya',
  ownerOnly: false,
  // Her çağrı Google TTS isteği + ffmpeg dönüşümü.
  cooldown: 10,

  async execute({ sock, msg, from, text: raw, parsed }) {
    const { text: typed, lang } = parseTtsInput(raw)

    // Metin yazılmadıysa yanıtlanan mesajın metni okunur; dil kodu
    // ("| en") yine komutun kendisinden gelir.
    const text = typed || (parsed.quoted?.body || '').trim()

    if (!text) {
      await sock.sendMessage(
        from,
        {
          text: t('Kullanım: `.tts merhaba dünya | tr`\n' +
            'Bir mesajı yanıtlayıp `.tts` ya da `.tts | en` de yazabilirsin.\n' +
            'Dil kodu yazılmazsa Türkçe okunur. Örnekler: tr, en, de, fr, es, ar, ru, ja.', 'Usage: `.tts hello world | en`\n' +
            'You can also reply to a message with `.tts` or `.tts | de`.\n' +
            'Without a language code it is read in English. Examples: en, tr, de, fr, es, ar, ru, ja.'),
        },
        { quoted: msg },
      )
      return
    }

    if (text.length > MAX_CHARS) {
      await sock.sendMessage(
        from,
        { text: t(`Metin çok uzun (${text.length} karakter). En fazla ${MAX_CHARS} olabilir.`, `The text is too long (${text.length} characters). At most ${MAX_CHARS}.`) },
        { quoted: msg },
      )
      return
    }

    await sock.sendMessage(from, { react: { text: '⏳', key: msg.key } })

    try {
      const audio = await textToVoice(text, lang)

      await sock.sendMessage(
        from,
        { audio, mimetype: 'audio/ogg; codecs=opus', ptt: true },
        { quoted: msg },
      )
      await sock.sendMessage(from, { react: { text: '✅', key: msg.key } })
    } catch (err) {
      // Tepki temizlenmezse mesajda kalıcı olarak ⏳ görünür.
      await sock.sendMessage(from, { react: { text: '❌', key: msg.key } })
      logger.error({ err, lang, chars: text.length }, t('Seslendirme başarısız', 'Text to speech failed'))
      throw err
    }
  },
}
