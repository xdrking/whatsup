import { downloadMediaMessage } from '@whiskeysockets/baileys'
import sharp from 'sharp'
import logger, { baileysLogger } from '../lib/logger.js'
import { EN, t } from '../lib/dil.js'

// Büyük fotoğraf işlenmeden önce küçültülür: WhatsApp zaten sıkıştırıyor,
// 4000 px'lik görseli bulanıklaştırmak boşuna bellek ve süre harcar.
const MAX_KENAR = 1280
const PIKSEL_BLOK = 24

export const EFEKTLER = {
  sb: { en: 'bw', aciklama: t('siyah-beyaz', 'black and white'), uygula: (img) => img.grayscale() },
  sepya: {
    en: 'sepia',
    aciklama: t('eski fotoğraf', 'old photo'),
    uygula: (img) =>
      img.recomb([
        [0.393, 0.769, 0.189],
        [0.349, 0.686, 0.168],
        [0.272, 0.534, 0.131],
      ]),
  },
  bulanık: { en: 'blur', aciklama: t('bulanıklaştırır', 'blurs'), uygula: (img) => img.blur(12) },
  keskin: { en: 'sharpen', aciklama: t('keskinleştirir', 'sharpens'), uygula: (img) => img.sharpen({ sigma: 2 }) },
  ayna: { en: 'mirror', aciklama: t('sağ-sol çevirir', 'flips left-right'), uygula: (img) => img.flop() },
  ters: { en: 'flip', aciklama: t('baş aşağı çevirir', 'flips upside down'), uygula: (img) => img.flip() },
  negatif: { en: 'negative', aciklama: t('renkleri tersine çevirir', 'inverts the colors'), uygula: (img) => img.negate({ alpha: false }) },
  piksel: {
    en: 'pixel',
    aciklama: t('pikselleştirir', 'pixelates'),
    // Küçültüp aynı boya "nearest" ile büyütmek kare blokları üretir.
    uygula: async (img) => {
      const { info } = await img.clone().toBuffer({ resolveWithObject: true })
      const kucuk = await img
        .resize(Math.max(1, Math.round(info.width / PIKSEL_BLOK)), null, { kernel: 'nearest' })
        .toBuffer()
      return sharp(kucuk).resize(info.width, info.height, { kernel: 'nearest' })
    },
  },
}

// Türkçe klavyesi olmayan da yazabilsin.
// İngilizce adlar iki dilde de çalışır (Faz 97).
const ESANLAM = {
  bulanik: 'bulanık', siyahbeyaz: 'sb', gri: 'sb', grey: 'sb', gray: 'sb',
  ...Object.fromEntries(Object.entries(EFEKTLER).map(([ad, e]) => [e.en, ad])),
}
const efektAdi = (ad) => (EN ? EFEKTLER[ad].en : ad)

function kullanim() {
  return [
    t('🖼️ Bir fotoğrafı yanıtlayarak `.foto <efekt>` yaz.', '🖼️ Reply to a photo with `.photo <effect>`.'),
    '',
    ...Object.entries(EFEKTLER).map(([ad, e]) => `• *${efektAdi(ad)}* — ${e.aciklama}`),
  ].join('\n')
}

export default {
  name: 'foto',
  en: 'photo',
  aliases: ['fotoefekt', 'filtre', 'resim', 'filter'],
  description: t('Yanıtlanan fotoğrafa efekt uygular (sb, bulanık, ayna, negatif, piksel…)', 'Applies an effect to the replied photo (bw, blur, mirror, negative, pixel…)'),
  usage: t('.foto sb (bir fotoğrafı yanıtlayarak)', '.photo bw (replying to a photo)'),
  // Efekt listesi EFEKTLER'den üretilir: yeni efekt eklenince yardım da güncellenir.
  details: [
    t('Bir fotoğrafı yanıtlayıp `.foto <efekt>` yaz → efektli hali gelir.', 'Reply to a photo with `.photo <effect>` → you get the edited version.'),
    t('Efektler:', 'Effects:'),
    ...Object.entries(EFEKTLER).map(([ad, e]) => `• *${efektAdi(ad)}* — ${e.aciklama}`),
  ],
  category: 'medya',
  ownerOnly: false,
  // Görsel indirme + işleme: arka arkaya tetiklenmesin.
  cooldown: 10,

  async execute({ sock, msg, from, args, parsed }) {
    const istenen = (args[0] || '').toLocaleLowerCase('tr')
    const ad = ESANLAM[istenen] || istenen
    const efekt = EFEKTLER[ad]

    if (parsed.quoted?.type !== 'imageMessage' || !efekt) {
      await sock.sendMessage(from, { text: kullanim() }, { quoted: msg })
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

      // rotate(): telefon fotoğrafının EXIF yönü uygulanmazsa sonuç yan döner.
      const kaynak = sharp(buffer)
        .rotate()
        .resize(MAX_KENAR, MAX_KENAR, { fit: 'inside', withoutEnlargement: true })
      const islenmis = await efekt.uygula(kaynak)
      const image = await islenmis.jpeg({ quality: 85 }).toBuffer()

      await sock.sendMessage(from, { image }, { quoted: msg })
      await sock.sendMessage(from, { react: { text: '✅', key: msg.key } })
    } catch (err) {
      // Tepki temizlenmezse mesajda kalıcı olarak ⏳ görünür.
      await sock.sendMessage(from, { react: { text: '❌', key: msg.key } })
      logger.error({ err, efekt: ad }, t('Fotoğraf efekti uygulanamadı', 'Could not apply photo effect'))
      throw err
    }
  },
}
