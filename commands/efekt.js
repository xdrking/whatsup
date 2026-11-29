import { downloadMediaMessage } from '@whiskeysockets/baileys'
import logger, { baileysLogger } from '../lib/logger.js'
import { toVoiceNote } from '../lib/audio.js'
import { EN, t } from '../lib/dil.js'

// Perde (pitch) değişimi asetrate ile yapılır: örnek hızı değiştirilip geri
// 48 kHz'e örneklenir, ses hem incelir/kalınlaşır hem hızlanır/yavaşlar.
const EFEKTLER = {
  ters: { en: 'reverse', filtre: 'areverse', aciklama: t('tersten çalar', 'plays backwards') },
  hızlı: { en: 'fast', filtre: 'atempo=1.6', aciklama: t('hızlandırır', 'speeds up') },
  yavaş: { en: 'slow', filtre: 'atempo=0.7', aciklama: t('yavaşlatır', 'slows down') },
  incelt: { en: 'chipmunk', filtre: 'aresample=48000,asetrate=48000*1.45,aresample=48000', aciklama: t('sincap sesi', 'chipmunk voice') },
  kalın: { en: 'deep', filtre: 'aresample=48000,asetrate=48000*0.72,aresample=48000', aciklama: t('dev sesi', 'giant voice') },
  yankı: { en: 'echo', filtre: 'aecho=0.8:0.88:120:0.5', aciklama: t('mağara yankısı', 'cave echo') },
  robot: {
    en: 'robot',
    filtre: "afftfilt=real='hypot(re,im)*sin(0)':imag='hypot(re,im)*cos(0)':win_size=512:overlap=0.75",
    aciklama: t('robot sesi', 'robot voice'),
  },
  telefon: { en: 'phone', filtre: 'highpass=f=300,lowpass=f=3400,volume=1.5', aciklama: t('eski telefon hattı', 'old phone line') },
  bas: { en: 'bass', filtre: 'bass=g=18,volume=0.8', aciklama: t('bas patlatır', 'bass boost') },
}

// Türkçe klavyesi olmayan da yazabilsin; İngilizce adlar iki dilde de çalışır (Faz 97).
const ESANLAM = {
  hizli: 'hızlı', yavas: 'yavaş', kalin: 'kalın', yanki: 'yankı',
  ...Object.fromEntries(Object.entries(EFEKTLER).map(([ad, e]) => [e.en, ad])),
}
const efektAdi = (ad) => (EN ? EFEKTLER[ad].en : ad)

// Uzun ses kaydı grubu boğmasın ve ffmpeg belleği şişmesin.
const MAX_SANIYE = 60

function kullanim(prefix) {
  return [
    t(`🎛️ Bir sesli mesajı yanıtlayarak \`${prefix}efekt <ad>\` yaz.`, `🎛️ Reply to a voice note with \`${prefix}fx <name>\`.`),
    '',
    ...Object.entries(EFEKTLER).map(([ad, e]) => `• *${efektAdi(ad)}* — ${e.aciklama}`),
  ].join('\n')
}

export default {
  name: 'efekt',
  en: 'fx',
  aliases: ['sesefekt', 'effect'],
  description: t('Yanıtlanan sese efekt uygular (ters, hızlı, incelt, robot…)', 'Applies an effect to the replied audio (reverse, fast, chipmunk, robot…)'),
  usage: t('.efekt ters (bir sesli mesajı yanıtlayarak)', '.fx reverse (replying to a voice note)'),
  // Efekt listesi EFEKTLER'den üretilir: yeni efekt eklenince yardım da güncellenir.
  details: [
    t('Bir sesli mesajı yanıtlayıp `.efekt <ad>` yaz → efektli hali sesli mesaj olarak gelir.', 'Reply to a voice note with `.fx <name>` → it comes back with the effect.'),
    t('Efektler:', 'Effects:'),
    ...Object.entries(EFEKTLER).map(([ad, e]) => `• *${efektAdi(ad)}* — ${e.aciklama}`),
    t('Sesin ilk 60 saniyesi işlenir.', 'The first 60 seconds of the audio are processed.'),
  ],
  category: 'medya',
  ownerOnly: false,
  // Ses indirme + ffmpeg: arka arkaya tetiklenmesin.
  cooldown: 10,

  async execute({ sock, msg, from, args, parsed }) {
    const prefix = process.env.PREFIX || '.'
    const istenen = (args[0] || '').toLocaleLowerCase('tr')
    const ad = ESANLAM[istenen] || istenen
    const efekt = EFEKTLER[ad]

    if (parsed.quoted?.type !== 'audioMessage' || !efekt) {
      await sock.sendMessage(from, { text: kullanim(prefix) }, { quoted: msg })
      return
    }

    await sock.sendMessage(from, { react: { text: '⏳', key: msg.key } })

    try {
      const buffer = await downloadMediaMessage(
        parsed.quoted,
        'buffer',
        {},
        { logger: baileysLogger, reuploadRequest: sock.updateMediaMessage },
      )

      const audio = await toVoiceNote(buffer, { filter: efekt.filtre, maxSeconds: MAX_SANIYE })

      await sock.sendMessage(
        from,
        { audio, mimetype: 'audio/ogg; codecs=opus', ptt: true },
        { quoted: msg },
      )
      await sock.sendMessage(from, { react: { text: '✅', key: msg.key } })
    } catch (err) {
      // Tepki temizlenmezse mesajda kalıcı olarak ⏳ görünür.
      await sock.sendMessage(from, { react: { text: '❌', key: msg.key } })
      logger.error({ err, efekt: ad }, t('Ses efekti uygulanamadı', 'Could not apply sound effect'))
      throw err
    }
  },
}
