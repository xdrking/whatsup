import { requireGroup, senderIsAdmin } from '../lib/group.js'
import { setMuted } from '../lib/mute.js'
import { endGame, getGame } from '../games/gameManager.js'
import { t } from '../lib/dil.js'

export default {
  name: 'sus',
  en: 'mute',
  aliases: ['botsus'],
  description: t('Botu bu grupta susturur (admin) — açmak için .konuş', 'Mutes the bot in this group (admin) — .unmute to turn it back on'),
  usage: t('.sus', '.mute'),
  details: t([
    'Yalnızca grup adminleri ve bot sahibi kullanabilir.',
    'Susturulunca bot komutlara ve oyun cevaplarına yanıt vermez; istatistikler sayılmaya devam eder.',
    'Aktif oyun varsa kapatılır. Bot yeniden başlasa da susmaya devam eder.',
    'Açmak için `.konuş`.',
  ], [
    'Only group admins and the bot owner can use it.',
    'While muted the bot ignores commands and game answers; stats keep counting.',
    'An active game is closed. The bot stays muted even after a restart.',
    'Use `.unmute` to turn it back on.',
  ]),
  category: 'grup',
  ownerOnly: false,

  async execute({ sock, msg, from, sender, parsed, isOwner }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    if (!isOwner && !(await senderIsAdmin(sock, from, sender))) {
      await sock.sendMessage(from, { text: t('Botu yalnızca grup adminleri susturabilir.', 'Only group admins can mute the bot.') }, { quoted: msg })
      return
    }

    // Aktif oyun kapatılır: yoksa zaman aşımı mesajı susturulmuş grupta
    // kendiliğinden düşer.
    const oyunVardi = Boolean(getGame(from))
    if (oyunVardi) endGame(from)

    setMuted(from, true)

    await sock.sendMessage(
      from,
      {
        text: [
          t('🤐 Tamam, susuyorum.', '🤐 Okay, going quiet.'),
          ...(oyunVardi ? [t('Aktif oyun da kapatıldı.', 'The active game was closed too.')] : []),
          t('Tekrar konuşmam için bir admin `.konuş` yazsın.', 'An admin can type `.unmute` to bring me back.'),
        ].join('\n'),
      },
      { quoted: msg },
    )
  },
}
