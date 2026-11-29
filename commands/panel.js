import { jidNormalizedUser } from '@whiskeysockets/baileys'
import logger from '../lib/logger.js'
import { uyelikleriBul } from '../lib/ozel.js'
import { panelKaydet, panelSil, SIFRE_EN_AZ } from '../lib/panelHesap.js'
import { sifreHashle } from '../panel/guvenlik.js'
import { trLower } from '../lib/turkishWords.js'
import { t } from '../lib/dil.js'

const KULLANIM = [
  t('🌐 *Web paneli*', '🌐 *Web panel*'),
  '',
  t('Bu komut yalnızca bota *özelden* yazılır.', 'This command is only written to the bot *in private*.'),
  t(`\`.panel kayıt <şifre>\`: hesap açar ya da şifreni değiştirir (en az ${SIFRE_EN_AZ} karakter).`, `\`.panel register <password>\`: opens an account or changes your password (at least ${SIFRE_EN_AZ} characters).`),
  t('`.panel sil`: hesabını kapatır.', '`.panel delete`: closes your account.'),
  '',
  t('Girişte numaranı (905…) ya da LID\'ini yaz. Yalnızca botun olduğu gruplardaki üyeler girebilir.', 'Log in with your number (905…) or your LID. Only members of groups the bot is in can log in.'),
].join('\n')

export default {
  name: 'panel',
  aliases: [],
  en: 'panel',
  description: t('Web panelinde kumar oynamak için hesap açar (özelden)', 'Opens an account to play on the web panel (in private)'),
  usage: t('.panel kayıt <şifre> (bota özelden)', '.panel register <password> (DM the bot)'),
  details: t([
    'Bota *özelden* `.panel kayıt <şifre>` yaz, hesabın açılır. Aynı komut şifreni değiştirir.',
    'Panelde numaranla (905…) ya da LID\'inle girersin. Gruptan çıkarsan hesabın kapanır.',
    'Panelde oynanan kumar WhatsApp\'takiyle aynı XP\'yi kullanır.',
    '`.panel sil` hesabını kapatır.',
  ], [
    'DM the bot `.panel register <password>` and your account opens. The same command changes your password.',
    'On the panel you log in with your number (905…) or your LID. If you leave the group your account closes.',
    'Gambling on the panel uses the same XP as WhatsApp.',
    '`.panel delete` closes your account.',
  ]),
  category: 'kumar',
  cooldown: 30,
  ownerOnly: false,

  async execute({ sock, msg, from, args, text, parsed }) {
    const yaz = (metin) => sock.sendMessage(from, { text: metin }, { quoted: msg })
    const alt = trLower(args[0] || '')

    try {
      if (parsed.isGroup) {
        // Şifre grupta göründü: mesajı silmeyi dene, şifreyi kaydetme.
        if (args.length > 1) {
          await sock.sendMessage(from, { delete: msg.key }).catch((err) =>
            logger.warn({ err, from }, t('.panel: grupta yazılan şifre silinemedi', '.panel: could not delete password typed in the group')),
          )
          return await yaz(t('🔐 Şifreni grupta yazdın, kaydetmedim. Bota *özelden* başka bir şifreyle yaz.', '🔐 You wrote your password in the group, I didn\'t save it. DM the bot with a different password.'))
        }
        return await yaz(t('🔐 `.panel` yalnızca bota özelden yazılır.', '🔐 `.panel` is only written to the bot in private.'))
      }

      if (!['kayıt', 'kayit', 'şifre', 'sifre', 'sil', 'register', 'password', 'delete'].includes(alt)) return await yaz(KULLANIM)

      const kimlikler = new Set([parsed.sender, parsed.senderPn].filter(Boolean).map((j) => jidNormalizedUser(j)))
      const { uyelikler, numara, lid } = await uyelikleriBul(sock, kimlikler)

      if (alt === 'sil' || alt === 'delete') {
        const silinen = panelSil({ numara, lid })
        if (silinen < 0) return await yaz(t('❌ Şu an yapılamıyor, sonra dene.', '❌ Can\'t do that right now, try later.'))
        return await yaz(silinen ? t('🗑️ Panel hesabın kapandı.', '🗑️ Your panel account is closed.') : t('Panel hesabın yok.', 'You don\'t have a panel account.'))
      }

      if (!uyelikler.length) return await yaz(t('🚫 Botun olduğu hiçbir grupta değilsin, panel hesabı açılamaz.', '🚫 You are not in any group the bot is in, no panel account can be opened.'))

      // Ham metinden okunur: args'taki tutar çevirisi şifreyi bozabilir ("50m" → 50000000).
      const sifre = text.trim().split(/\s+/).slice(1).join(' ')
      if (sifre.length < SIFRE_EN_AZ) return await yaz(t(`🔐 Şifre en az ${SIFRE_EN_AZ} karakter olmalı.\nÖrnek: \`.panel kayıt gizli-sifrem-42\``, `🔐 The password must be at least ${SIFRE_EN_AZ} characters.\nExample: \`.panel register my-secret-pass-42\``))
      if (sifre.length > 128) return await yaz(t('🔐 Şifre en çok 128 karakter olabilir.', '🔐 The password can be at most 128 characters.'))

      const ok = panelKaydet({ uyelikler, numara, lid, sifre: await sifreHashle(sifre) })
      if (!ok) return await yaz(t('❌ Hesap yazılamadı, sonra dene.', '❌ The account could not be saved, try later.'))

      const girisler = [numara && t(`numara: *${numara}*`, `number: *${numara}*`), lid && `LID: *${lid}*`].filter(Boolean).join(t(' ya da ', ' or '))
      await yaz([
        t('✅ Panel hesabın hazır.', '✅ Your panel account is ready.'),
        t(`Giriş: ${girisler}`, `Login: ${girisler}`),
        t(`Grup sayısı: ${uyelikler.length}`, `Groups: ${uyelikler.length}`),
        '',
        t('🔐 Şifren bu sohbette duruyor, mesajını silmen iyi olur.', '🔐 Your password is still in this chat, you should delete your message.'),
        t('Açık oturumların kapandı, yeni şifreyle gir.', 'Your open sessions were closed, log in with the new password.'),
      ].join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('.panel başarısız', '.panel failed'))
      await yaz(t('❌ Bir şeyler ters gitti.', '❌ Something went wrong.')).catch((e) => logger.error({ err: e }, t('.panel hata mesajı gönderilemedi', '.panel could not send error message')))
    }
  },
}
