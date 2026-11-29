import { formatAgo } from '../lib/activity.js'
import { botHesabiMi, getBusiestHour, getStats, seviye } from '../lib/stats.js'
import { mentionOf, resolveTargets } from '../lib/target.js'
import { t, YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)

function ikiHane(value) {
  return String(value).padStart(2, '0')
}

function saatAraligi(hour) {
  return `${ikiHane(hour)}:00–${ikiHane((hour + 1) % 24)}:00`
}

export default {
  name: 'stats',
  en: 'stats',
  aliases: ['istatistik', 'ist'],
  description: t('Kullanıcının mesaj/sticker/ses istatistiklerini gösterir', 'Shows a user\'s message/sticker/voice stats'),
  usage: t('.stats  —  .stats @kişi  —  bir mesajı yanıtlayarak .stats', '.stats  —  .stats @someone  —  reply to a message with .stats'),
  details: t([
    'Kendin için `.stats`; başkası için etiketle ya da mesajını yanıtla.',
    'Mesaj, sticker, ses sayıları ve en aktif olduğun saat. Sayaçlar her grupta ayrıdır.',
  ], [
    '`.stats` for yourself; tag someone or reply to their message for others.',
    'Message, sticker and voice counts and your most active hour. Counters are separate per group.',
  ]),
  category: 'istatistik',
  ownerOnly: false,

  async execute({ sock, msg, from, args, parsed, isOwner }) {
    const [jid] = resolveTargets(parsed, { args, limit: 1, includeSender: true })

    if (botHesabiMi(jid) && jid !== parsed.sender && !isOwner) {
      await sock.sendMessage(from, { text: t('🤖 Botun hesabı gizli.', '🤖 The bot\'s account is private.') }, { quoted: msg })
      return
    }

    const veri = getStats(from, jid)
    const enAktif = getBusiestHour(from, jid)

    const toplam = veri.messages + veri.stickers + veri.voices
    if (!toplam) {
      await sock.sendMessage(
        from,
        {
          text: t(`${mentionOf(jid)} için henüz kayıt yok. İstatistikler bot bu sohbette ` +
            'çalışmaya başladıktan sonraki mesajlardan toplanır.', `No records for ${mentionOf(jid)} yet. Stats are collected from messages ` +
            'sent after the bot started running in this chat.'),
          mentions: [jid],
        },
        { quoted: msg },
      )
      return
    }

    const lines = [
      `👤 ${mentionOf(jid)}`,
      `💬 ${sayi.format(veri.messages)} ${t('mesaj', 'messages')}`,
      `😂 ${sayi.format(veri.stickers)} ${t('sticker', 'stickers')}`,
      `🎤 ${sayi.format(veri.voices)} ${t('ses', 'voice notes')}`,
      `🕐 ${t('En aktif saat', 'Most active hour')}: ${enAktif ? saatAraligi(enAktif.hour) : t('bilinmiyor', 'unknown')}`,
      `🏆 XP: ${sayi.format(veri.xp)}  (${t('Seviye', 'Level')} ${seviye(veri.xp)})`,
    ]

    if (veri.last_seen) lines.push(`🕒 ${t('Son mesaj', 'Last message')}: ${formatAgo(veri.last_seen)}`)

    await sock.sendMessage(
      from,
      { text: lines.join('\n'), mentions: [jid] },
      { quoted: msg },
    )
  },
}
