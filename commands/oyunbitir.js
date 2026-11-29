import logger from '../lib/logger.js'
import { requireGroup, senderIsAdmin } from '../lib/group.js'
import { endGame, getGame } from '../games/gameManager.js'
import { t } from '../lib/dil.js'

export default {
  name: 'oyunbitir',
  aliases: ['oyundur', 'oyuniptal', 'stopgame'],
  en: 'endgame',
  description: t('Gruptaki aktif oyunu durdurur', 'Stops the active game in the group'),
  usage: t('.oyunbitir', '.endgame'),
  details: t([
    'Aktif oyunu kapatır ve cevabı/özeti gösterir.',
    'Yalnızca oyunu başlatan kişi, grup adminleri ve bot sahibi kullanabilir.',
  ], [
    'Closes the active game and shows the answer/summary.',
    'Only the starter, group admins and the bot owner can use it.',
  ]),
  category: 'oyun',
  ownerOnly: false,

  async execute({ sock, msg, from, sender, parsed, isOwner }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    const state = getGame(from)
    if (!state) {
      await sock.sendMessage(from, { text: t('Bu grupta aktif oyun yok.', 'There is no active game in this group.') }, { quoted: msg })
      return
    }

    // Başkasının oyununu rastgele biri kapatamasın. Başlatan kişi ve bot sahibi
    // için grup bilgisi hiç sorulmaz; yalnızca diğerleri için admin mi diye bakılır.
    if (state.starterJid !== sender && !isOwner && !(await senderIsAdmin(sock, from, sender))) {
      await sock.sendMessage(
        from,
        { text: t('Bu oyunu yalnızca başlatan kişi ya da bir grup admini durdurabilir.', 'Only the person who started it or a group admin can stop this game.') },
        { quoted: msg },
      )
      return
    }

    // Admin kontrolü bir await noktası: bu arada oyun bitmiş ya da yenisi
    // başlamış olabilir. Başkasının yeni oyunu kapatılmasın.
    if (getGame(from) !== state) {
      logger.info({ from }, t('Oyun admin kontrolü sırasında değişti, .oyunbitir atlandı', 'Game changed during admin check, .endgame skipped'))
      return
    }

    const ozet = state.summarize?.(state) || { text: t('Oyun durduruldu.', 'The game was stopped.') }
    endGame(from)

    await sock.sendMessage(from, ozet, { quoted: msg })
  },
}
