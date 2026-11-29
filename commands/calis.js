import { randomInt } from 'node:crypto'
import { sureYaz } from './cark.js'
import { requireGroup } from '../lib/group.js'
import { CALISMA_DAKIKASI } from '../lib/meslek.js'
import { binlik } from '../lib/sayi.js'
import { calis } from '../lib/stats.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

export default {
  name: 'çalış',
  aliases: ['calis', 'work', 'mesai'],
  en: 'work',
  description: t('Mesleğinde çalışıp maaş alır', 'Work your job and get paid'),
  usage: t('.çalış', '.work'),
  details: t([`${CALISMA_DAKIKASI} dakikada bir çalışılır. Önce \`.meslek seç <meslek>\`. Hapisteyken çalışılmaz.`], [
    `You can work once every ${CALISMA_DAKIKASI} minutes. First \`.job pick <job>\`. No work while in jail.`,
  ]),
  category: 'ekonomi',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const s = calis({ chatJid: from, userJid: sender, rnd: randomInt })
      if (!s) return await yaz(t('💼 Bugün dükkân kapalı, sonra dene.', '💼 The workplace is closed today, try later.'))
      if (s.kariyerBitti) return await yaz(t(`💼 ${s.kariyerBitti.ad} kariyerin bitti, bir daha seçemezsin. Yeni meslek: \`.meslek\``, `💼 Your ${s.kariyerBitti.ad} career is over, you can\'t pick it again. New job: \`.job\``))
      if (s.meslekYok) return await yaz(t('💼 Önce meslek seç: `.meslek`', '💼 Pick a job first: `.job`'))
      if (s.hapis) return await yaz(t(`🚔 Hapistesin, ${sureYaz(s.hapis - Date.now())} kaldı.`, `🚔 You are in jail, ${sureYaz(s.hapis - Date.now())} left.`))
      if (s.bekle) return await yaz(t(`💼 Mesain bitmedi, ${sureYaz(s.bekle - Date.now())} sonra gel.`, `💼 Your shift isn\'t over, come back in ${sureYaz(s.bekle - Date.now())}.`))

      await yaz([
        t(`${s.meslek.ad}: ${s.meslek.is}.`, `${s.meslek.ad}: you ${s.meslek.is}.`),
        s.maas ? t(`💵 Maaş: *+${binlik(s.maas)} XP*`, `💵 Salary: *+${binlik(s.maas)} XP*`) : t('💸 Bu sefer para çıkmadı.', '💸 No money this time.'),
        ...(s.esBonusu ? [t(`💍 Evlilik bonusu: +${binlik(s.esBonusu)} XP`, `💍 Marriage bonus: +${binlik(s.esBonusu)} XP`)] : []),
        t(`💰 XP'n: ${binlik(s.xp)}`, `💰 Your XP: ${binlik(s.xp)}`),
      ].join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('.çalış başarısız', '.çalış failed'))
      await yaz(t('💼 Bir şeyler ters gitti.', '💼 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.çalış hata mesajı gönderilemedi', '.çalış could not send error message')),
      )
    }
  },
}
