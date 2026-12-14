import { requireGroupMetadata, sahipUyeKimligi, uyeKimligiBul } from '../lib/group.js'
import { HAZINE_YUZDESI } from '../lib/devlet.js'
import { binlik, tutarGecerli } from '../lib/sayi.js'
import { botHesabiMi, hazineAktar, hazineDurumu } from '../lib/stats.js'
import { displayName, mentionOf, resolveTargets } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'
import { ayarDeger } from '../lib/ayarlar.js'

const KAPALI = t('🏦 Hazine şu an kapalı, sonra dene.', '🏦 The treasury is closed right now, try later.')

export default {
  name: 'hazine',
  aliases: [],
  en: 'treasury',
  description: t('Hazine: başkan üyelere XP aktarır, kumar ve kira buradan ödenir', 'Treasury: the president sends XP to members, gambling and rent are paid from here'),
  usage: t('.hazine  —  .hazine ver @kişi <miktar>', '.treasury  —  .treasury give @user <amount>'),
  get details() {
    return t([
    `Başkan günde en çok ${ayarDeger('hazineKisi')} kişiye aktarır, bir kişiye günde o anki piyasanın %${HAZINE_YUZDESI}'sinden fazlasını veremez.`,
    'Başkan kendine aktaramaz. Hazine botun kasasıdır, `.tüik`\'te görünür.',
    'Kumar kazançları ve kiralar hazineden ödenir, yetmezse yeni para basılır. Kumar kayıpları ve vergiler hazineye girer.',
  ], [
    `The president can send to at most ${ayarDeger('hazineKisi')} people a day, no more than ${HAZINE_YUZDESI}% of the current money supply to one person per day.`,
    'The president can\'t send to themselves. The treasury is the bot\'s vault, it shows in `.economy`.',
    'Gambling wins and rent are paid from the treasury; if it runs short new money is printed. Gambling losses and taxes go into it.',
  ])
  },
  category: 'ekonomi',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, args, from, sender, parsed, isOwner }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
      if (!metadata) return

      if (trLower(args[0] || '') !== 'ver') {
        const d = hazineDurumu({ chatJid: from })
        if (!d) return await yaz(KAPALI)
        const baskan = d.baskan ?? sahipUyeKimligi(metadata)
        return await yaz([
          t('🏦 *Hazine*', '🏦 *Treasury*'),
          '',
          t(`🏛️ Başkan: ${baskan ? displayName(baskan) : 'yok'}${d.darbe ? ' 🪖' : ''}`, `🏛️ President: ${baskan ? displayName(baskan) : 'none'}${d.darbe ? ' 🪖' : ''}`),
          t(`💰 Kasa: ${binlik(d.kasa)} XP`, `💰 Vault: ${binlik(d.kasa)} XP`),
          t(`📤 Kişi başı sınır: ${binlik(d.limit)} XP (piyasanın %${HAZINE_YUZDESI}'si, anlık)`, `📤 Limit per person: ${binlik(d.limit)} XP (${HAZINE_YUZDESI}% of the money supply, live)`),
          t(`📊 Bugün aktarılan: ${binlik(d.kullanilan)} XP (${d.kisiler.length}/${ayarDeger('hazineKisi')} kişi)`, `📊 Sent today: ${binlik(d.kullanilan)} XP (${d.kisiler.length}/${ayarDeger('hazineKisi')} people)`),
          ...(d.kisiler.length ? [`👥 ${d.kisiler.map(displayName).join(', ')}`] : []),
        ].join('\n'))
      }

      const [ham] = resolveTargets(parsed)
      const miktar = Number(args.at(-1))
      if (!ham || !tutarGecerli(miktar) || miktar < 1) return await yaz(t('Kullanım: `.hazine ver @kişi <miktar>`', 'Usage: `.treasury give @user <amount>`'))
      const hedef = uyeKimligiBul(metadata, ham)
      if (!hedef) return await yaz(t('❌ Bu kişi grupta bulunamadı.', '❌ That person is not in the group.'))
      if (botHesabiMi(hedef)) return await yaz(t('🤖 Hazine zaten botta.', '🤖 The treasury is already with the bot.'))

      const s = hazineAktar({ chatJid: from, userJid: sender, hedef, miktar, sahip: isOwner })
      if (!s) return await yaz(KAPALI)
      if (s.degil) return await yaz(t('🏦 Hazineden yalnızca başkan aktarabilir.', '🏦 Only the president can send from the treasury.'))
      if (s.kendine) return await yaz(t('🏦 Başkan kendine aktaramaz.', '🏦 The president can\'t send to themselves.'))
      if (s.kisiSiniri) return await yaz(t(`🏦 Bugün ${ayarDeger('hazineKisi')} kişiye aktardın, yarın tekrar.`, `🏦 You sent to ${ayarDeger('hazineKisi')} people today, try again tomorrow.`))
      if (s.kasaYetersiz) return await yaz(t(`🏦 Hazinede o kadar yok: ${binlik(s.kasa)} XP`, `🏦 The treasury doesn\'t have that much: ${binlik(s.kasa)} XP`))
      if (s.limit !== undefined) return await yaz(t(`🏦 Bir kişiye günlük sınır ${binlik(s.limit)} XP, bu kişiye kalan ${binlik(s.kalan)} XP.`, `🏦 The daily limit per person is ${binlik(s.limit)} XP, ${binlik(s.kalan)} XP left for this person.`))

      await yaz(
        t(`🏦 Hazineden ${mentionOf(hedef)} kişisine *${binlik(s.miktar)} XP* aktarıldı.\n📤 Bu kişiye bugün kalan: ${binlik(s.kalan)} XP  •  ${s.kisi}/${ayarDeger('hazineKisi')} kişi`, `🏦 *${binlik(s.miktar)} XP* sent from the treasury to ${mentionOf(hedef)}.\n📤 Left for this person today: ${binlik(s.kalan)} XP  •  ${s.kisi}/${ayarDeger('hazineKisi')} people`),
        [hedef],
      )
    } catch (err) {
      logger.error({ err, from }, t('.hazine başarısız', '.hazine failed'))
      await yaz(t('🏦 Bir şeyler ters gitti.', '🏦 Something went wrong.')).catch((e) => logger.error({ err: e }, t('.hazine hata mesajı gönderilemedi', '.hazine could not send error message')))
    }
  },
}
