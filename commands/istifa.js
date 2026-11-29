import { sureYaz } from './cark.js'
import { requireGroup } from '../lib/group.js'
import { meslekIstifa } from '../lib/stats.js'
import { MESLEK_DEGISIM_SAATI } from '../lib/meslek.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

export default {
  name: 'istifa',
  aliases: ['istifaet', 'işibırak', 'isibirak'],
  en: 'resign',
  description: t('Mesleğinden istifa eder', 'Resign from your job'),
  usage: t('.istifa', '.resign'),
  details: t([
    'Mesleğin silinir, `.çalış` maaş vermez.',
    `Yeni meslek, son meslek seçiminden ${MESLEK_DEGISIM_SAATI} saat geçince seçilir: istifa beklemeyi kısaltmaz.`,
    'Futbolcu istifa ederse kariyeri o an biter, bir daha futbolcu olamaz ama hemen yeni meslek seçebilir.',
  ], [
    'Your job is removed, `.work` pays no salary.',
    `A new job can be chosen ${MESLEK_DEGISIM_SAATI} hours after your last pick: resigning doesn't shorten the wait.`,
    'A footballer who resigns ends their career right away and can never be a footballer again, but can pick a new job immediately.',
  ]),
  category: 'ekonomi',
  ownerOnly: false,

  async execute({ sock, msg, from, sender, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const s = meslekIstifa({ chatJid: from, userJid: sender })
      if (!s) return await yaz(t('💼 İŞKUR şu an kapalı, sonra dene.', '💼 The job center is closed right now, try later.'))
      if (s.yok) return await yaz(t('💼 Zaten bir mesleğin yok. Seçmek için `.meslek`', '💼 You don\'t have a job. To pick one: `.job`'))

      const kalan = s.sonraki - Date.now()
      await yaz([
        t(`📄 *${s.meslek.ad}* mesleğinden istifa ettin.`, `📄 You resigned from *${s.meslek.ad}*.`),
        ...(s.meslek.kariyerSaati ? [t('Kariyerin bitti, bu mesleğe bir daha dönemezsin.', 'Your career is over, you can never return to this job.')] : []),
        kalan > 0 ? t(`Yeni meslek için ${sureYaz(kalan)} beklemelisin.`, `You must wait ${sureYaz(kalan)} for a new job.`) : t('Yeni meslek seçebilirsin: `.meslek`', 'You can pick a new job: `.job`'),
      ].join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('.istifa başarısız', '.istifa failed'))
      await yaz(t('💼 Bir şeyler ters gitti.', '💼 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.istifa hata mesajı gönderilemedi', '.istifa could not send error message')),
      )
    }
  },
}
