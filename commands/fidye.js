import { sureYaz } from './cark.js'
import { requireGroup } from '../lib/group.js'
import { binlik } from '../lib/sayi.js'
import { fidyeDurumu, fidyeOde } from '../lib/stats.js'
import { trLower } from '../lib/turkishWords.js'
import { FIDYE_MS } from '../lib/yeralti.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

const KAPALI = t('🔒 Bağlantı yok, sonra dene.', '🔒 No connection, try later.')

export default {
  name: 'fidye',
  aliases: ['ransom'],
  en: 'ransom',
  description: t('Bankanı kilitleyen fidye yazılımını gösterir, fidyeyi öder', 'Shows the ransomware locking your bank, pays the ransom'),
  usage: t('.fidye  —  .fidye öde', '.ransom  —  .ransom pay'),
  details: t([
    `Fidye yazılımı \`.sulymarket\`'te satılır, bota özelden \`.hack fidye <kimlik>\` ile kullanılır. Kurban ${FIDYE_MS / 3_600_000} saat bankasından çekemez.`,
    '`.fidye öde` fidyeyi bankandan saldırgana aktarır ve kilidi açar. Ödemezsen süre dolunca kendiliğinden açılır.',
    'İçişleri Bakanı saldırganı bulursa (`.izsür`) kilit kalkar.',
  ], [
    `Ransomware is sold in \`.sulymarket\` and used by DMing the bot \`.hack ransom <id>\`. The victim can't withdraw from the bank for ${FIDYE_MS / 3_600_000} hours.`,
    '`.ransom pay` sends the ransom from your bank to the attacker and unlocks it. If you don\'t pay, it unlocks by itself when time is up.',
    'If the Interior Minister finds the attacker (`.trace`), the lock is lifted.',
  ]),
  category: 'toplum',
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      if (['öde', 'ode', 'pay'].includes(trLower(args[0] || ''))) {
        const s = fidyeOde({ chatJid: from, userJid: sender })
        if (!s) return await yaz(KAPALI)
        if (s.yok) return await yaz(t('🔓 Bankan kilitli değil.', '🔓 Your bank is not locked.'))
        return await yaz(t(`🔓 ${binlik(s.odenen)} XP fidye ödendi, bankan açıldı.\n🏦 Hesap: ${binlik(s.bakiye)} XP`, `🔓 ${binlik(s.odenen)} XP ransom paid, your bank is unlocked.\n🏦 Account: ${binlik(s.bakiye)} XP`))
      }

      const d = fidyeDurumu(from, sender)
      await yaz(d
        ? t(`🔒 Bankan kilitli: ${sureYaz(d.bitis - Date.now())} kaldı.\nHemen açmak için \`.fidye öde\` (${binlik(d.tutar)} XP)`, `🔒 Your bank is locked: ${sureYaz(d.bitis - Date.now())} left.\nTo unlock now: \`.ransom pay\` (${binlik(d.tutar)} XP)`)
        : t('🔓 Bankan kilitli değil.', '🔓 Your bank is not locked.'))
    } catch (err) {
      logger.error({ err, from }, t('.fidye başarısız', '.fidye failed'))
      await yaz(t('🔒 Bir şeyler ters gitti.', '🔒 Something went wrong.')).catch((e) => logger.error({ err: e }, t('.fidye hata mesajı gönderilemedi', '.fidye could not send error message')))
    }
  },
}
