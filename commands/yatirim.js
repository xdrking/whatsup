import { requireGroup } from '../lib/group.js'
import { miktarCoz } from '../lib/kumar.js'
import { piyasaOlayi } from '../lib/olay.js'
import { binlik } from '../lib/sayi.js'
import { getStats, RISKLER, yatirimTopla, yatirimYap } from '../lib/stats.js'
import { trLower } from '../lib/turkishWords.js'
import { MIN_YATIRIM, riskCoz, YATIRIM_SAATI } from '../lib/yatirim.js'
import { sureYaz } from './cark.js'
import logger from '../lib/logger.js'
import { t, YEREL } from '../lib/dil.js'

const KAPALI = t('📊 Yatırım şu an kapalı, sonra dene.', '📊 Investing is closed right now, try later.')

function riskSatiri(risk) {
  return RISKLER[risk].sonuclar.map(([y, a]) => t(`%${a} ihtimalle ×${(y / 100).toLocaleString(YEREL)}`, `${a}% chance of ×${(y / 100).toLocaleString(YEREL)}`)).join(', ')
}

export default {
  name: 'yatırım',
  aliases: ['yatirim', 'invest'],
  en: 'invest',
  description: t(`XP'ni ${YATIRIM_SAATI} saatliğine yatır, risk seç, kazan ya da kaybet`, `Invest your XP for ${YATIRIM_SAATI} hours, pick a risk, win or lose`),
  usage: t('.yatırım <miktar> <düşük|orta|yüksek>  —  .yatırım', '.invest <amount> <low|medium|high>  —  .invest'),
  details: t([
    `Para ${YATIRIM_SAATI} saat kilitlenir, sonra \`.yatırım\` yazınca sonuç açıklanır ve para cüzdana gelir.`,
    `🟢 Düşük: ${riskSatiri('dusuk')}.`,
    `🟡 Orta: ${riskSatiri('orta')}.`,
    `🔴 Yüksek: ${riskSatiri('yuksek')}.`,
    'Sonuç yatırdığın an belirlenir; piyasa patlamasında kâr büyür, krizde küçülür (`.piyasa`).',
    `En az ${binlik(MIN_YATIRIM)} XP, aynı anda tek yatırım. Borçluyken yatırım yapılmaz.`,
  ], [
    `The money is locked for ${YATIRIM_SAATI} hours, then type \`.invest\` to see the result and get the money back to your wallet.`,
    `🟢 Low: ${riskSatiri('dusuk')}.`,
    `🟡 Medium: ${riskSatiri('orta')}.`,
    `🔴 High: ${riskSatiri('yuksek')}.`,
    'The result is set the moment you invest; a boom grows the profit, a crisis shrinks it (`.events`).',
    `At least ${binlik(MIN_YATIRIM)} XP, one investment at a time. No investing while in debt.`,
  ]),
  category: 'ekonomi',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const kisi = { chatJid: from, userJid: sender }
      const now = Date.now()

      if (!args.length) {
        const s = yatirimTopla({ ...kisi, now })
        if (!s) return await yaz(KAPALI)
        if (s.yok) return await yaz(t('📊 Açık yatırımın yok. Kullanım: `.yatırım <miktar> <düşük|orta|yüksek>`', '📊 You have no open investment. Usage: `.invest <amount> <low|medium|high>`'))
        if (s.bekle) {
          return await yaz(t(`📊 ${RISKLER[s.risk].ad} yatırımın: ${binlik(s.miktar)} XP\n⏳ Sonuca ${sureYaz(s.bekle - now)} var.`, `📊 Your ${RISKLER[s.risk].ad} investment: ${binlik(s.miktar)} XP\n⏳ Result in ${sureYaz(s.bekle - now)}.`))
        }
        const fark = s.odeme - s.miktar
        return await yaz([
          t(`📊 ${RISKLER[s.risk].ad} yatırımın sonuçlandı: ×${(s.carpan / 100).toLocaleString(YEREL)}`, `📊 Your ${RISKLER[s.risk].ad} investment paid out: ×${(s.carpan / 100).toLocaleString(YEREL)}`),
          t(`${fark >= 0 ? '📈 Kâr' : '📉 Zarar'}: ${binlik(Math.abs(fark))} XP`, `${fark >= 0 ? '📈 Profit' : '📉 Loss'}: ${binlik(Math.abs(fark))} XP`),
          `💰 Gelen: ${binlik(s.odeme)} XP  •  👛 ${t('Cüzdan', 'Wallet')}: ${binlik(s.xp)} XP`,
        ].join('\n'))
      }

      const risk = riskCoz(trLower(args[1] || ''))
      if (!risk) return await yaz(t('📊 Kullanım: `.yatırım <miktar> <düşük|orta|yüksek>`', '📊 Usage: `.invest <amount> <low|medium|high>`'))
      const cozum = miktarCoz(args[0], getStats(from, sender).xp)
      if (cozum.hata) return await yaz(`📊 ${cozum.hata}`)
      const { miktar } = cozum
      if (miktar < MIN_YATIRIM) return await yaz(t(`📊 En az ${binlik(MIN_YATIRIM)} XP yatırılır.`, `📊 The minimum is ${binlik(MIN_YATIRIM)} XP.`))

      const s = yatirimYap({ ...kisi, miktar, risk, now })
      if (!s) return await yaz(KAPALI)
      if (s.acik) return await yaz(t(`📊 Zaten açık yatırımın var, sonuca ${sureYaz(s.acik.bitis - now)} kaldı.`, `📊 You already have an open investment, ${sureYaz(s.acik.bitis - now)} until the result.`))
      if (s.borclu) return await yaz(t('📊 Borçluyken yatırım yapamazsın.', '📊 You can\'t invest while in debt.'))
      if (s.yetersiz) return await yaz(t(`📊 O kadar XP'n yok. XP'n: ${binlik(s.xp)}`, `📊 You don\'t have that much XP. Your XP: ${binlik(s.xp)}`))

      const olay = piyasaOlayi(from, now)
      return await yaz([
        t(`📊 ${binlik(miktar)} XP ${RISKLER[risk].ad} yatırıma girdi.`, `📊 ${binlik(miktar)} XP went into a ${RISKLER[risk].ad} investment.`),
        t(`⏳ Sonuç ${YATIRIM_SAATI} saat sonra, \`.yatırım\` yaz.`, `⏳ Result in ${YATIRIM_SAATI} hours, type \`.invest\`.`),
        ...(olay.yatirim ? [t(`🌐 ${olay.ad} etkisi yatırıma işlendi.`, `🌐 The ${olay.ad} effect was applied to the investment.`)] : []),
        `👛 ${t('Cüzdan', 'Wallet')}: ${binlik(s.xp)} XP`,
      ].join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('.yatırım başarısız', '.yatırım failed'))
      await yaz(t('📊 Bir şeyler ters gitti.', '📊 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.yatırım hata mesajı gönderilemedi', '.yatırım could not send error message')),
      )
    }
  },
}
