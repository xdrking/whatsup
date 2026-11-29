import { sureYaz } from './cark.js'
import { miktarCoz } from '../lib/kumar.js'
import { ozelUyelikler } from '../lib/ozel.js'
import { binlik } from '../lib/sayi.js'
import { offshoreCek, offshoreDurumu, offshoreYatir } from '../lib/stats.js'
import { trLower } from '../lib/turkishWords.js'
import { OFFSHORE_AZAMI_GUN, OFFSHORE_BASKIN_YUZDESI, OFFSHORE_KOMISYON, OFFSHORE_RISK } from '../lib/yeralti.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

const KAPALI = t('🏝️ Adaya bağlanılamadı, sonra dene.', '🏝️ Couldn\'t reach the island, try later.')

function durumMetni(d) {
  return [
    t('🏝️ *Offshore hesap*', '🏝️ *Offshore account*'),
    '',
    d.hesap
      ? `🔐 ${binlik(d.hesap.miktar)} XP  •  ${d.hesap.bitis > Date.now() ? t(`${sureYaz(d.hesap.bitis - Date.now())} kilitli`, `locked for ${sureYaz(d.hesap.bitis - Date.now())}`) : t('açıldı: `.offshore çek`', 'unlocked: `.offshore withdraw`')}`
      : t('Hesabın boş.', 'Your account is empty.'),
    `👛 ${t('Cüzdan', 'Wallet')}: ${binlik(d.xp)} XP`,
    '',
    t(`Yatırmak: \`.offshore yatır <miktar> [gün]\` (1-${OFFSHORE_AZAMI_GUN})`, `To deposit: \`.offshore deposit <amount> [days]\` (1-${OFFSHORE_AZAMI_GUN})`),
    t(`Komisyon %${OFFSHORE_KOMISYON}, gün başına %${OFFSHORE_RISK} baskın riski.`, `Fee ${OFFSHORE_KOMISYON}%, ${OFFSHORE_RISK}% raid risk per day.`),
  ].join('\n')
}

export default {
  name: 'offshore',
  aliases: ['karapara', 'akla', 'ofşor'],
  en: 'offshore',
  description: t('Parayı vergiden, hackten ve hacizden saklar (riskli)', 'Hides money from tax, hacks and seizure (risky)'),
  usage: t('.offshore  —  .offshore yatır <miktar|hepsi> [gün]  —  .offshore çek', '.offshore  —  .offshore deposit <amount|all> [days]  —  .offshore withdraw'),
  details: t([
    `Cüzdandan 1-${OFFSHORE_AZAMI_GUN} gün kilitlersin, %${OFFSHORE_KOMISYON} komisyon yanar, faiz almaz. Süre dolmadan çekilmez.`,
    'Kilitliyken servet vergisi, `.hacizall`, hack, soygun ve darbe dokunamaz; `.servet`\'te görünmez.',
    `Her gün için %${OFFSHORE_RISK} baskın riski var. Baskın olduysa çekerken paranın %${OFFSHORE_BASKIN_YUZDESI}'si hazineye gider.`,
    'Borçlu yatıramaz, offshore hesabı doluyken `.iflas` edilemez. Bota özelden de yazabilirsin (tek ortak grubun varsa).',
  ], [
    `You lock money from your wallet for 1-${OFFSHORE_AZAMI_GUN} days, a ${OFFSHORE_KOMISYON}% fee is burned, no interest. It can't be withdrawn early.`,
    'While locked, wealth tax, `.seizeall`, hacks, robbery and coups can\'t touch it; it doesn\'t show in `.wealth`.',
    `Each day has a ${OFFSHORE_RISK}% raid risk. If raided, ${OFFSHORE_BASKIN_YUZDESI}% goes to the treasury when you withdraw.`,
    'People in debt can\'t deposit, and you can\'t go `.bankrupt` with money offshore. You can also DM the bot (if you share one group with it).',
  ]),
  category: 'ekonomi',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      let kim = { chatJid: from, userJid: sender }
      if (!parsed.isGroup) {
        const uyelikler = await ozelUyelikler(sock, parsed)
        if (uyelikler.length !== 1) return await yaz(t('🏝️ Özelden yalnızca botla tek ortak grubun varsa çalışır. Grupta yaz.', '🏝️ In private it only works if you share exactly one group with the bot. Write in the group.'))
        kim = uyelikler[0]
      }

      const islem = trLower(args[0] || '')
      const d = offshoreDurumu(kim)
      if (!d) return await yaz(KAPALI)

      if (['yatır', 'yatir', 'sakla', 'deposit', 'dep', 'hide'].includes(islem)) {
        const gun = args[2] === undefined ? 1 : Number(args[2])
        if (!Number.isInteger(gun) || gun < 1 || gun > OFFSHORE_AZAMI_GUN) return await yaz(t(`🏝️ Gün 1 ile ${OFFSHORE_AZAMI_GUN} arası olmalı.`, `🏝️ Days must be between 1 and ${OFFSHORE_AZAMI_GUN}.`))
        const c = miktarCoz(args[1], d.xp)
        if (c.hata) return await yaz(c.hata)
        const s = offshoreYatir({ ...kim, miktar: c.miktar, gun })
        if (!s) return await yaz(KAPALI)
        if (s.acik) return await yaz(t('🏝️ Zaten kilitli hesabın var, tek hesap açılır.', '🏝️ You already have a locked account, only one is allowed.'))
        if (s.borclu) return await yaz(t('🏝️ Borçluyken offshore hesap açılmaz. Önce `.kredi öde`.', '🏝️ No offshore account while in debt. First `.loan pay`.'))
        if (s.yetersiz) return await yaz(t(`🏝️ O kadar XP'n yok: ${binlik(s.xp)}`, `🏝️ You don\'t have that much XP: ${binlik(s.xp)}`))
        if (s.az) return await yaz(t('🏝️ Bu miktar komisyona bile yetmiyor.', '🏝️ That amount doesn\'t even cover the fee.'))
        return await yaz(t(`🏝️ *${binlik(s.net)} XP* ${gun} gün kilitlendi. Komisyon: ${binlik(s.komisyon)} XP\n👛 ${t('Cüzdan', 'Wallet')}: ${binlik(s.xp)} XP`, `🏝️ *${binlik(s.net)} XP* locked for ${gun} days. Fee: ${binlik(s.komisyon)} XP\n👛 Wallet: ${binlik(s.xp)} XP`))
      }

      if (['çek', 'cek', 'withdraw'].includes(islem)) {
        const s = offshoreCek(kim)
        if (!s) return await yaz(KAPALI)
        if (s.yok) return await yaz(t('🏝️ Offshore hesabın boş.', '🏝️ Your offshore account is empty.'))
        if (s.bekle) return await yaz(t(`🔐 Kilit açılmadı, ${sureYaz(s.bekle - Date.now())} kaldı.`, `🔐 Still locked, ${sureYaz(s.bekle - Date.now())} left.`))
        return await yaz([
          ...(s.elKonan ? [t(`🚨 Maliye adayı basmış! ${binlik(s.elKonan)} XP hazineye gitti.`, `🚨 The tax office raided the island! ${binlik(s.elKonan)} XP went to the treasury.`)] : [t('✅ Para temiz çıktı.', '✅ The money came out clean.')]),
          `💰 +${binlik(s.odeme)} XP  •  👛 ${t('Cüzdan', 'Wallet')}: ${binlik(s.xp)} XP`,
        ].join('\n'))
      }

      // Kilitli tutar gizlidir: grupta yazılmaz.
      if (parsed.isGroup && d.hesap) {
        const acildi = d.hesap.bitis <= Date.now()
        return await yaz(`🏝️ ${t('Offshore hesabın', 'Your offshore account is')} ${acildi ? t('açıldı: `.offshore çek`', 'unlocked: `.offshore withdraw`') : t(`${sureYaz(d.hesap.bitis - Date.now())} kilitli`, `locked for ${sureYaz(d.hesap.bitis - Date.now())}`)}. ${t('Tutar için özelden yaz.', 'DM me for the amount.')}`)
      }
      await yaz(durumMetni(d))
    } catch (err) {
      logger.error({ err, from }, t('.offshore başarısız', '.offshore failed'))
      await yaz(t('🏝️ Bir şeyler ters gitti.', '🏝️ Something went wrong.')).catch((e) => logger.error({ err: e }, t('.offshore hata mesajı gönderilemedi', '.offshore could not send error message')))
    }
  },
}
