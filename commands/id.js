import { resolveTargets } from '../lib/target.js'
import { t } from '../lib/dil.js'

export default {
  name: 'id',
  aliases: ['jid', 'kimlik'],
  en: 'id',
  description: t('WhatsApp JID bilgini (ve sohbetin JID\'ini) gösterir', 'Shows your WhatsApp JID (and the chat\'s JID)'),
  usage: t('.id  —  ya da .id @kişi / bir mesajı yanıtlayarak .id', '.id  —  or .id @someone / reply to a message with .id'),
  category: 'grup',
  ownerOnly: false,

  async execute({ sock, msg, from, args, parsed }) {
    const [target] = resolveTargets(parsed, { args, limit: 1 })

    const lines = [
      `👤 ${t('Sen', 'You')}: \`${parsed.sender}\``,
      `💬 ${t('Sohbet', 'Chat')}: \`${parsed.from}\``,
      `📦 ${t('Tür', 'Type')}: ${parsed.isGroup ? t('grup', 'group') : t('özel sohbet', 'private chat')}`,
    ]

    if (target && target !== parsed.sender) {
      lines.push(`🎯 ${t('Hedef', 'Target')}: \`${target}\``)
    }

    await sock.sendMessage(from, { text: lines.join('\n') }, { quoted: msg })
  },
}
