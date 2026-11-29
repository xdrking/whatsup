import { sureYaz } from './cark.js'
import { requireGroup } from '../lib/group.js'
import { CALISMA_DAKIKASI, MESLEK_DEGISIM_SAATI, MESLEKLER, meslekBul } from '../lib/meslek.js'
import { meslekDurumu, meslekSec } from '../lib/stats.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

const yuzde = (binde) => String(binde / 100).replace('.', ',')
const KARIYER = MESLEKLER.find((m) => m.kariyerSaati)

/** Kariyerli meslek seçilmeden önce gösterilir: insanlar ne olduğunu bilmeden seçip yakıyordu. */
const kariyerUyarisi = (m) => [
  t(`⚠️ *${m.ad} tek seferlik bir kariyerdir, iyi düşün:*`, `⚠️ *${m.ad} is a one-time career, think carefully:*`),
  t(`• Maaş her \`.çalış\`ta kurun %${yuzde(m.min)} ile %${yuzde(m.max)} arası rastgele bir pay olarak gelir. Kötü günde hiç para çıkmaz, iyi günde pilotun birkaç katını alırsın.`, `• Each \`.work\` pays a random ${yuzde(m.min)}% to ${yuzde(m.max)}% of the rate. On a bad day you get nothing, on a good day several times a pilot\'s pay.`),
  t(`• Kariyer seçtiğin andan ${m.kariyerSaati} saat sonra biter. Bitince ${m.ad.split(' ').pop()} *bir daha asla* seçilemez.`, `• The career ends ${m.kariyerSaati} hours after you pick it. After that, ${m.ad.split(' ').pop()} can *never* be picked again.`),
  t(`• ${m.kariyerSaati} saat boyunca başka mesleğe geçemezsin. \`.istifa\` edersen kariyer o an biter, yine geri dönülmez.`, `• You can\'t switch jobs for ${m.kariyerSaati} hours. If you \`.resign\` the career ends right away, and there is no coming back.`),
  t('• Kariyer bitince hemen yeni meslek seçebilirsin.', '• When the career ends you can pick a new job right away.'),
]

export default {
  name: 'meslek',
  aliases: ['iş', 'is', 'job'],
  en: 'job',
  description: t('Meslek seçer, maaş için `.çalış`', 'Pick a job, `.work` for a salary'),
  usage: t('.meslek  —  .meslek seç <meslek>', '.job  —  .job pick <job>'),
  details: t([
    `Maaş coin kuruna bağlıdır, ${CALISMA_DAKIKASI} dakikada bir \`.çalış\` yazılır.`,
    `Meslek ${MESLEK_DEGISIM_SAATI} saatte bir değiştirilebilir. Maaşlar gerçek hayata göredir, riskli mesleklerde daha çok oynar.`,
    `\`.istifa\` meslekten çıkarır. Yeni meslek yine ${MESLEK_DEGISIM_SAATI} saat dolunca seçilir.`,
    ...kariyerUyarisi(KARIYER),
    `Seçmek için onay gerekir: \`.meslek seç ${KARIYER.adlar[0]} onay\``,
  ], [
    `Salaries follow the coin rate, type \`.work\` every ${CALISMA_DAKIKASI} minutes.`,
    `You can change jobs every ${MESLEK_DEGISIM_SAATI} hours. Salaries follow real life, risky jobs swing more.`,
    `\`.resign\` quits your job. A new job can again be picked after ${MESLEK_DEGISIM_SAATI} hours.`,
    ...kariyerUyarisi(KARIYER),
    `It needs confirmation: \`.job pick ${KARIYER.adlar[0]} confirm\``,
  ]),
  category: 'ekonomi',
  ownerOnly: false,

  async execute({ sock, msg, args, from, sender, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const ilk = trLower(args[0] || '')
      const kalan = ['seç', 'sec', 'pick', 'choose'].includes(ilk) ? args.slice(1) : args
      const ad = kalan[0]
      const onay = ['onay', 'onaylıyorum', 'evet', 'confirm', 'yes'].includes(trLower(kalan[1] || ''))

      if (ad) {
        const meslek = meslekBul(ad)
        if (!meslek) return await yaz(t(`💼 Hangi meslek? ${MESLEKLER.map((m) => `\`${m.adlar[0]}\``).join(', ')}`, `💼 Which job? ${MESLEKLER.map((m) => `\`${m.adlar[0]}\``).join(', ')}`))

        if (meslek.kariyerSaati && !onay) {
          return await yaz([
            ...kariyerUyarisi(meslek),
            '',
            t(`Yine de istiyorsan: \`.meslek seç ${meslek.adlar[0]} onay\``, `If you still want it: \`.job pick ${meslek.adlar[0]} confirm\``),
          ].join('\n'))
        }

        const s = meslekSec({ chatJid: from, userJid: sender, meslek })
        if (!s) return await yaz(t('💼 İŞKUR şu an kapalı, sonra dene.', '💼 The job center is closed right now, try later.'))
        if (s.ayni) return await yaz(t(`💼 Zaten ${meslek.ad} olarak çalışıyorsun.`, `💼 You already work as ${meslek.ad}.`))
        if (s.hakBitti) return await yaz(t(`💼 ${meslek.ad} kariyerin bitti, bir daha seçemezsin.`, `💼 Your ${meslek.ad} career is over, you can\'t pick it again.`))
        if (s.bekle) return await yaz(t(`💼 Meslek değiştirmek için ${sureYaz(s.bitis - Date.now())} beklemelisin.`, `💼 You must wait ${sureYaz(s.bitis - Date.now())} to change jobs.`))
        return await yaz([
          t(`💼 Hayırlı olsun: *${meslek.ad}*`, `💼 Congratulations: *${meslek.ad}*`),
          ...(meslek.kariyerSaati ? [t(`⚠️ Kariyerin ${meslek.kariyerSaati} saat sürer, sonra bir daha seçemezsin.`, `⚠️ Your career lasts ${meslek.kariyerSaati} hours, then you can\'t pick it again.`)] : []),
          t('Maaş için `.çalış`', 'For a salary: `.work`'),
        ].join('\n'))
      }

      const durum = meslekDurumu(from, sender)
      await yaz([
        t('💼 *Meslekler*', '💼 *Jobs*'),
        '',
        ...MESLEKLER.map((m) => `${m.ad} — ${t(`kurun %${yuzde(m.min)}-%${yuzde(m.max)}'i`, `${yuzde(m.min)}-${yuzde(m.max)}% of the rate`)}${m.kariyerSaati ? t(` ⚠️ ${m.kariyerSaati} saatlik tek seferlik kariyer, önce \`.help meslek\``, ` ⚠️ one-time ${m.kariyerSaati}-hour career, read \`.help job\` first`) : ''}`),
        '',
        durum ? `${t('Mesleğin', 'Your job')}: ${durum.meslek.ad}${durum.kariyerBitis ? t(`, kariyerin ${sureYaz(durum.kariyerBitis - Date.now())} sonra bitiyor`, `, your career ends in ${sureYaz(durum.kariyerBitis - Date.now())}`) : ''}` : t('Seçmek için: `.meslek seç kurye`', 'To pick one: `.job pick courier`'),
      ].join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('.meslek başarısız', '.meslek failed'))
      await yaz(t('💼 Bir şeyler ters gitti.', '💼 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.meslek hata mesajı gönderilemedi', '.meslek could not send error message')),
      )
    }
  },
}
