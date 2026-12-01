import { jidNormalizedUser } from '@whiskeysockets/baileys'
import { isGroupAdmin, requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import { AZAMI_DAKIKA, toksikKaldir, toksikKaydi, toksikListesi, toksikYap, VARSAYILAN_DAKIKA } from '../lib/toksik.js'
import { mentionOf, resolveTargets } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { t, YEREL } from '../lib/dil.js'

const KULLANIM = t(
  'Kullanım: `.toksik @kişi [dakika]` (ya da bir mesajına yanıtla)  •  `.toksik kaldır @kişi`  •  `.toksik liste`',
  'Usage: `.toxic @user [minutes]` (or reply to their message)  •  `.toxic remove @user`  •  `.toxic list`',
)

const saatYaz = (ms) => new Intl.DateTimeFormat(YEREL, { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' }).format(ms)

export default {
  name: 'toksik',
  aliases: ['toxic'],
  en: 'toxic',
  description: t('İşaretlenen kişinin her mesajına bot toksik emojiyle tepki bırakır', 'The bot reacts with a toxic emoji to every message of the marked person'),
  usage: t('.toksik @kişi [dakika]  —  .toksik kaldır @kişi  —  .toksik liste', '.toxic @user [minutes]  —  .toxic remove @user  —  .toxic list'),
  details: t([
    '`.toksik @ali` ya da Ali\'nin bir mesajına yanıt olarak `.toksik` — 1 saat boyunca Ali\'nin her mesajına bot 🤢🤮☢️ gibi bir emojiyle tepki bırakır, ayrıca mesaj yazmaz.',
    `\`.toksik @ali 30\` — 30 dakika. En çok ${AZAMI_DAKIKA} dakika (24 saat).`,
    '`.toksik kaldır @ali` — işareti koyan, grup adminleri ve bot sahibi kaldırabilir. `.toksik liste` işaretlileri yazar.',
    'Art arda yazılan mesajlarda tepki 3 saniyede bir bırakılır.',
  ], [
    '`.toxic @ali` or `.toxic` as a reply to one of Ali\'s messages — for 1 hour the bot reacts to each of Ali\'s messages with an emoji like 🤢🤮☢️, without writing a message.',
    `\`.toxic @ali 30\` — 30 minutes. At most ${AZAMI_DAKIKA} minutes (24 hours).`,
    '`.toxic remove @ali` — whoever set it, group admins and the bot owner can remove it. `.toxic list` shows who is marked.',
    'When messages come back to back, the bot reacts at most once every 3 seconds.',
  ]),
  category: 'eğlence',
  cooldown: 30,
  ownerOnly: false,

  async execute({ sock, msg, args, from, sender, parsed, isOwner }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
      if (!metadata) return

      const islem = trLower(args[0] || '')
      if (['liste', 'list'].includes(islem)) {
        const liste = toksikListesi(from)
        if (!liste.length) return await yaz(t('☣️ Şu an toksik işaretli kimse yok.', '☣️ Nobody is marked toxic right now.'))
        return await yaz(
          [t('☣️ *Toksikler*', '☣️ *Toxic list*'), ...liste.map((k) => t(`${mentionOf(k.jid)} — ${saatYaz(k.bitis)}'e kadar`, `${mentionOf(k.jid)} — until ${saatYaz(k.bitis)}`))].join('\n'),
          liste.map((k) => k.jid),
        )
      }

      const [hedefHam] = resolveTargets(parsed)
      if (!hedefHam) return await yaz(KULLANIM)
      const hedef = uyeKimligiBul(metadata, hedefHam)
      if (!hedef) return await yaz(t('❌ Bu kişi grupta bulunamadı.', '❌ That person is not in the group.'))

      if (['kaldır', 'kaldir', 'sil', 'remove', 'off'].includes(islem)) {
        const kayit = toksikKaydi(from, [hedef])
        if (!kayit) return await yaz(t(`🧼 ${mentionOf(hedef)} zaten toksik işaretli değil.`, `🧼 ${mentionOf(hedef)} isn't marked toxic.`), [hedef])
        // İşaretlenen kendini temizleyemesin: koyan, admin ya da sahip kaldırır.
        if (!isOwner && kayit.koyan !== sender && !isGroupAdmin(metadata, sender)) {
          return await yaz(t('❌ İşareti yalnızca koyan kişi, grup adminleri ya da bot sahibi kaldırabilir.', '❌ Only whoever set it, group admins or the bot owner can remove it.'))
        }
        toksikKaldir(from, kayit.jid)
        return await yaz(t(`🧼 ${mentionOf(hedef)} artık toksik değil.`, `🧼 ${mentionOf(hedef)} is no longer toxic.`), [hedef])
      }

      const botKimlikleri = [sock.user?.id, sock.user?.lid].filter(Boolean).map((j) => jidNormalizedUser(j))
      if (botKimlikleri.includes(hedef)) return await yaz(t('🤖 Kendime tepki bırakamam.', '🤖 I can\'t react to myself.'))

      const dakikaHam = args.find((a) => /^\d{1,5}$/.test(a))
      const dakika = dakikaHam ? Number(dakikaHam) : VARSAYILAN_DAKIKA
      if (dakika < 1 || dakika > AZAMI_DAKIKA) return await yaz(t(`❌ Süre 1 ile ${AZAMI_DAKIKA} dakika arasında olmalı.`, `❌ Duration must be between 1 and ${AZAMI_DAKIKA} minutes.`))

      const bitis = toksikYap(from, hedef, dakika, sender)
      return await yaz(
        t(`☣️ ${mentionOf(hedef)} toksik ilan edildi. ${saatYaz(bitis)}'e kadar her mesajına tepkim var.`, `☣️ ${mentionOf(hedef)} has been declared toxic. I'll react to every message until ${saatYaz(bitis)}.`),
        [hedef],
      )
    } catch (err) {
      logger.error({ err, from }, t('.toksik başarısız', '.toksik failed'))
      await yaz(t('❌ Bir şeyler ters gitti.', '❌ Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.toksik hata mesajı gönderilemedi', '.toksik could not send error message')),
      )
    }
  },
}
