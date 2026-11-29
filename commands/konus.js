import { requireGroup, senderIsAdmin } from '../lib/group.js'
import { isMuted, setMuted } from '../lib/mute.js'
import { t } from '../lib/dil.js'

export default {
  name: 'konuş',
  en: 'unmute',
  aliases: ['konus'],
  description: t('Susturulan botu bu grupta tekrar açar (admin)', 'Turns the muted bot back on in this group (admin)'),
  usage: t('.konuş', '.unmute'),
  details: t([
    'Yalnızca grup adminleri ve bot sahibi kullanabilir.',
    'Susturulmuş grupta çalışan tek komut budur.',
  ], [
    'Only group admins and the bot owner can use it.',
    'This is the only command that works in a muted group.',
  ]),
  category: 'grup',
  ownerOnly: false,
  // Susturulmuş grupta çalışan tek komut.
  worksWhenMuted: true,

  async execute({ sock, msg, from, sender, parsed, isOwner }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    if (!isMuted(from)) {
      await sock.sendMessage(from, { text: t('Zaten konuşuyorum 🙂', 'I\'m already talking 🙂') }, { quoted: msg })
      return
    }

    if (!isOwner && !(await senderIsAdmin(sock, from, sender))) {
      await sock.sendMessage(from, { text: t('Botu yalnızca grup adminleri açabilir.', 'Only group admins can turn the bot back on.') }, { quoted: msg })
      return
    }

    setMuted(from, false)

    await sock.sendMessage(from, { text: t('🗣️ Geri döndüm!', '🗣️ I\'m back!') }, { quoted: msg })
  },
}
