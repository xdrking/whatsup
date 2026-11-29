import { TESVIK_AKTIF_GUN } from '../lib/banka.js'
import { digerUyeler, requireGroupMetadata } from '../lib/group.js'
import { binlik, tutarGecerli } from '../lib/sayi.js'
import { tesvikDagit } from '../lib/stats.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

const KAPALI = t('🎁 Teşvik şu an dağıtılamıyor.', '🎁 The stimulus can\'t be paid right now.')

export default {
  name: 'teşvik',
  aliases: ['tesvik'],
  en: 'stimulus',
  description: t('Bot sahibi: kasadan aktif üyelere eşit XP dağıtır', 'Bot owner: split XP from the treasury equally among active members'),
  usage: t('.teşvik <miktar>', '.stimulus <amount>'),
  details: t([`Son ${TESVIK_AKTIF_GUN} günde yazan üyelere eşit bölünür, bot hariç. Eksi cüzdana giden pay önce eksiyi kapatır.`], [
    `Split equally among members who wrote in the last ${TESVIK_AKTIF_GUN} days, except the bot. A share going to a negative wallet pays off the negative first.`,
  ]),
  category: 'ekonomi',
  ownerOnly: true,

  async execute({ sock, msg, args, from, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
      if (!metadata) return

      const miktar = Number(args[0])
      if (!tutarGecerli(miktar) || miktar < 1) return await yaz(t('Kullanım: `.teşvik <miktar>`', 'Usage: `.stimulus <amount>`'))

      const s = tesvikDagit({ chatJid: from, uyeler: digerUyeler(metadata, ''), miktar })
      if (!s || s.kapali) return await yaz(KAPALI)
      if (s.yetersiz) return await yaz(t(`🎁 Kasada o kadar yok: ${binlik(s.kasa)} XP`, `🎁 The treasury doesn\'t have that much: ${binlik(s.kasa)} XP`))
      if (s.kimseYok) return await yaz(t('🎁 Dağıtılacak aktif üye yok ya da tutar kişi başına 1 XP etmiyor.', '🎁 No active members, or the amount is under 1 XP per person.'))

      await yaz([
        t('🎁 *DEVLET TEŞVİĞİ*', '🎁 *GOVERNMENT STIMULUS*'),
        '',
        t(`👥 ${binlik(s.kisi)} aktif üyeye kişi başı *${binlik(s.pay)} XP*`, `👥 *${binlik(s.pay)} XP* each to ${binlik(s.kisi)} active members`),
        t(`💰 Toplam: ${binlik(s.toplam)} XP`, `💰 Total: ${binlik(s.toplam)} XP`),
      ].join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('.teşvik başarısız', '.teşvik failed'))
      await yaz(t('🎁 Bir şeyler ters gitti.', '🎁 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.teşvik hata mesajı gönderilemedi', '.teşvik could not send error message')),
      )
    }
  },
}
