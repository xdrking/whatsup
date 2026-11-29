import { activeSince, formatAgo } from '../lib/activity.js'
import { requireGroup } from '../lib/group.js'
import { mentionOf } from '../lib/target.js'
import { t } from '../lib/dil.js'

const PENCERE_DK = 60
const MAX_KISI = 15

export default {
  name: 'kimvar',
  en: 'active',
  aliases: ['aktif', 'aktifler'],
  description: t('Son bir saatte mesaj yazan kişileri gösterir', 'Shows who wrote a message in the last hour'),
  usage: t('.kimvar', '.active'),
  category: 'grup',
  ownerOnly: false,

  async execute({ sock, msg, from, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    const aktifler = activeSince(from, PENCERE_DK * 60_000).slice(0, MAX_KISI)

    if (!aktifler.length) {
      await sock.sendMessage(
        from,
        {
          text: t(`Son ${PENCERE_DK} dakikada yazan olmadı. ` +
            '(Bot yeni başlatıldıysa liste boştur, zamanla dolar.)', `Nobody wrote in the last ${PENCERE_DK} minutes. ` +
            '(If the bot just started the list is empty and fills up over time.)'),
        },
        { quoted: msg },
      )
      return
    }

    const lines = aktifler.map((entry) => `• ${mentionOf(entry.jid)} — ${formatAgo(entry.at)}`)

    // WhatsApp bir grubun anlık online listesini güvenilir biçimde vermiyor;
    // burada online taklidi yapılmaz, yazılan şey son mesaj zamanıdır.
    await sock.sendMessage(
      from,
      {
        text: [
          t(`🟢 *Son ${PENCERE_DK} dakikada yazanlar* (${aktifler.length})`, `🟢 *Wrote in the last ${PENCERE_DK} minutes* (${aktifler.length})`),
          '',
          ...lines,
          '',
          t('_Bu bir "online" listesi değil; son mesaj zamanına bakıyorum._', '_This is not an "online" list; it is based on the last message time._'),
        ].join('\n'),
        mentions: aktifler.map((entry) => entry.jid),
      },
      { quoted: msg },
    )
  },
}
