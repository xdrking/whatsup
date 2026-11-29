import { requireGroup } from '../lib/group.js'
import { kumarSiralama } from '../lib/stats.js'
import { displayName } from '../lib/target.js'
import { t, YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)

export default {
  name: 'kumartop',
  aliases: ['kumarsıralama', 'kumarsiralama'],
  en: 'gambletop',
  description: t('Kumarda en çok kazananlar ve kaybedenler', 'Biggest winners and losers at gambling'),
  usage: t('.kumartop', '.gambletop'),
  category: 'kumar',
  ownerOnly: false,

  async execute({ sock, msg, from, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    const { kazananlar, kaybedenler } = kumarSiralama(from)
    if (!kazananlar.length && !kaybedenler.length) {
      await sock.sendMessage(from, { text: t('🎰 Henüz kimse kumar oynamadı.', '🎰 Nobody has gambled yet.') }, { quoted: msg })
      return
    }

    const satir = (r, i) =>
      t(`${i + 1}. ${displayName(r.user_jid)} — ${r.net > 0 ? '+' : ''}${sayi.format(r.net)} XP (${r.games} oyun)`, `${i + 1}. ${displayName(r.user_jid)} — ${r.net > 0 ? '+' : ''}${sayi.format(r.net)} XP (${r.games} games)`)

    const lines = [t('🎰 *Kumar Karnesi*', '🎰 *Gambling Report*')]
    if (kazananlar.length) lines.push('', t('🏆 *Kazananlar*', '🏆 *Winners*'), ...kazananlar.map(satir))
    if (kaybedenler.length) lines.push('', t('💀 *Kaybedenler*', '💀 *Losers*'), ...kaybedenler.map(satir))

    await sock.sendMessage(
      from,
      { text: lines.join('\n') },
      { quoted: msg },
    )
  },
}
