import logger from '../lib/logger.js'
import { requireGroup } from '../lib/group.js'
import { IFLAS_KREDI_YASAK_SAATI, IFLAS_YASAK_SAATI } from '../lib/kredi.js'
import { iflasEt } from '../lib/stats.js'
import { t, YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)

export default {
  name: 'iflas',
  aliases: ['konkordato', 'bankruptcy'],
  en: 'bankrupt',
  description: t('Eksi bakiyeni siler, karşılığında kumar yasağı alırsın', 'Wipes your negative balance, you get a gambling ban in return'),
  usage: t('.iflas', '.bankrupt'),
  details: t([
    `Cüzdanın eksideyse sıfırlanır, ${IFLAS_YASAK_SAATI} saat kumar oynayamazsın, ${IFLAS_KREDI_YASAK_SAATI} saat kredi çekemezsin.`,
    'Açık kredi silinmez, önce vade dolmalı. Elinde hisse varsa önce satmalısın.',
  ], [
    `If your wallet is negative it is reset to zero; you can't gamble for ${IFLAS_YASAK_SAATI} hours or take a loan for ${IFLAS_KREDI_YASAK_SAATI} hours.`,
    'An open loan is not erased, its term must end first. If you own shares, sell them first.',
  ]),
  category: 'ekonomi',
  cooldown: 10,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const s = iflasEt({ chatJid: from, userJid: sender })
      if (!s) return await yaz(t('⚖️ Mahkeme şu an kapalı, sonra dene.', '⚖️ The court is closed right now, try later.'))
      if (s.kredili) return await yaz(t(`⚖️ Açık kredi iflasla silinmez: ${sayi.format(s.borc)} XP. Öde ya da vadeyi bekle.`, `⚖️ Bankruptcy doesn\'t erase an open loan: ${sayi.format(s.borc)} XP. Pay it or wait for the term.`))
      if (s.borcYok) return await yaz(t('⚖️ Cüzdanın ekside değil, iflas edemezsin.', '⚖️ Your wallet isn\'t negative, you can\'t go bankrupt.'))
      if (s.portfoy) return await yaz(t('⚖️ Önce hisselerini sat: `.borsa sat <hisse> hepsi`', '⚖️ Sell your shares first: `.stocks sell <stock> all`'))
      if (s.coin) return await yaz(t('⚖️ Önce coinlerini boz: `.coinmarket sat <adet>`', '⚖️ Cash in your coins first: `.coinmarket sell <amount>`'))
      if (s.kripto) return await yaz(t('⚖️ Önce Suly\'lerini sat: `.kripto sat suly hepsi`', '⚖️ Sell your Suly first: `.crypto sell suly all`'))
      if (s.mulk) return await yaz(t('⚖️ Önce mülklerini sat: `.mülk sat <mülk>`', '⚖️ Sell your property first: `.property sell <property>`'))
      if (s.kacak) return await yaz(t('⚖️ Kamyonun yolda, dönmesini bekle: `.kaçak`', '⚖️ Your truck is on the road, wait for it: `.smuggle`'))
      if (s.offshore) return await yaz(t('⚖️ Önce offshore hesabını boşalt: `.offshore çek`', '⚖️ Empty your offshore account first: `.offshore withdraw`'))
      if (s.nft) return await yaz(t('⚖️ Önce NFT\'lerini boz: `.nft boz <no>`', '⚖️ Cash in your NFTs first: `.nft burn <no>`'))
      if (s.cete) return await yaz(t('⚖️ Önce çete kasasını boşalt: `.çete çek <miktar>`', '⚖️ Empty the gang vault first: `.gang withdraw <amount>`'))
      if (s.yatirim) return await yaz(t('⚖️ Önce yatırımının sonuçlanmasını bekle: `.yatırım`', '⚖️ Wait for your investment to finish first: `.invest`'))

      await yaz([
        t(`⚖️ *İflas* — ${sayi.format(s.silinen)} XP borç silindi.`, `⚖️ *Bankruptcy* — ${sayi.format(s.silinen)} XP of debt wiped.`),
        t('👛 Cüzdan: 0 XP', '👛 Wallet: 0 XP'),
        t(`🚫 ${IFLAS_YASAK_SAATI} saat kumar, ${IFLAS_KREDI_YASAK_SAATI} saat kredi yasağı başladı.`, `🚫 A ${IFLAS_YASAK_SAATI}-hour gambling ban and ${IFLAS_KREDI_YASAK_SAATI}-hour loan ban have started.`),
      ].join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('.iflas başarısız', '.iflas failed'))
      await yaz(t('⚖️ Bir şeyler ters gitti.', '⚖️ Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.iflas hata mesajı gönderilemedi', '.iflas could not send error message')),
      )
    }
  },
}
