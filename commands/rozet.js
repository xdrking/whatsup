import { ROZETLER } from '../lib/rozet.js'
import { getBusiestHour, getDailyStreak, getStats, seviye } from '../lib/stats.js'
import { displayName, mentionOf, resolveTargets } from '../lib/target.js'
import { t, YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)

export default {
  name: 'rozet',
  en: 'badges',
  aliases: ['rozetler', 'başarım', 'basarim', 'achievements'],
  description: t('Kazanılan rozetleri ve sıradakileri gösterir', 'Shows the badges you earned and the next ones'),
  usage: t('.rozet  —  .rozet @kişi', '.badges  —  .badges @someone'),
  details: t([
    'Rozetler mesaj, sticker, ses sayılarından, seviyeden, `.günlük` serisinden ve en aktif saatten hesaplanır.',
    'Kazanılmamış rozetlerin yanında ne kadar kaldığı yazar.',
    'Başkasının rozetleri için etiketle ya da mesajını yanıtla.',
  ], [
    'Badges come from message, sticker and voice counts, level, `.daily` streak and most active hour.',
    'Locked badges show how much is left.',
    'Tag someone or reply to their message to see their badges.',
  ]),
  category: 'istatistik',
  ownerOnly: false,

  async execute({ sock, msg, from, args, parsed }) {
    const [jid] = resolveTargets(parsed, { args, limit: 1, includeSender: true })

    const s = getStats(from, jid)
    const veri = {
      ...s,
      level: seviye(s.xp),
      seri: getDailyStreak(from, jid),
      saat: getBusiestHour(from, jid)?.hour ?? null,
    }

    const kazanilan = ROZETLER.filter((r) => r.deger(veri) >= r.hedef)
    const kalan = ROZETLER.filter((r) => r.deger(veri) < r.hedef)

    const ad = jid === parsed.sender && parsed.pushName ? parsed.pushName : displayName(jid)
    const ilerleme = (r) =>
      r.hedef > 1 ? ` (${sayi.format(r.deger(veri))}/${sayi.format(r.hedef)})` : ''

    const lines = [
      `🏆 *${ad}*  ${mentionOf(jid)} — ${kazanilan.length}/${ROZETLER.length} ${t('rozet', 'badges')}`,
      '',
      ...(kazanilan.length ? kazanilan.map((r) => `${r.ad} — ${r.aciklama}`) : [t('Henüz rozet yok, yazmaya devam!', 'No badges yet, keep chatting!')]),
    ]

    if (kalan.length) {
      lines.push('', t('🔒 *Sıradakiler*', '🔒 *Up next*'), ...kalan.map((r) => `${r.ad} — ${r.aciklama}${ilerleme(r)}`))
    }

    await sock.sendMessage(from, { text: lines.join('\n'), mentions: [jid] }, { quoted: msg })
  },
}
