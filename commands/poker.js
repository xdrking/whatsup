import { getGame } from '../games/gameManager.js'
import { kartHatirlat, start } from '../games/poker.js'
import { requireGroup } from '../lib/group.js'
import logger from '../lib/logger.js'
import { KOR_ARTIS_EL, KOR_ORANI, MAX_OYUNCU, MIN_GIRIS, MIN_OYUNCU } from '../lib/poker.js'
import { binlik } from '../lib/sayi.js'
import { t } from '../lib/dil.js'

export default {
  name: 'poker',
  aliases: ['holdem', 'texas'],
  en: 'poker',
  description: t('Texas Hold\'em poker masası, oyuncular arası XP', 'Texas Hold\'em poker table, XP between players'),
  usage: t('.poker <giriş>', '.poker <buy-in>'),
  details: t([
    `1. \`.poker 10000\` masayı kurar, giriş cüzdanından çekilir. Bot mesajına \`katıl\` yazan aynı girişle oturur (${MIN_OYUNCU}-${MAX_OYUNCU} kişi), kuran \`başla\` yazar.`,
    '2. Kartların her elde özelden gelir. Gelmediyse bota özelden `.poker` yaz.',
    '3. Sıra sendeyken son masa mesajına yanıt ver: `pas`, `gör`, `artır 500`, `hepsi`, `çekil`. Süre 90 sn, dolarsa pas ya da çekil sayılır.',
    `4. Körler girişin ${KOR_ORANI}'de biri kadardır, her ${KOR_ARTIS_EL} elde ikiye katlanır. Çipi biten masadan kalkar.`,
    '5. İstediğin an masa mesajına `kalk` yaz, el bitince önündeki çip cüzdanına döner. Tek kişi kalınca masa kapanır.',
    `Para oyuncular arasındadır, kasa ve hazine yoktur. En az ${binlik(MIN_GIRIS)} XP giriş, kumar kuralları (500 XP, yasaklar) geçerlidir.`,
  ], [
    `1. \`.poker 10000\` sets up the table, the buy-in is taken from your wallet. Reply \`join\` to the bot's message to sit with the same buy-in (${MIN_OYUNCU}-${MAX_OYUNCU} people), the creator types \`start\`.`,
    '2. Your cards come in private every hand. If they did not arrive, DM the bot `.poker`.',
    '3. On your turn reply to the latest table message: `check`, `call`, `raise 500`, `allin`, `fold`. You have 90 s, then it counts as check or fold.',
    `4. Blinds are 1/${KOR_ORANI} of the buy-in and double every ${KOR_ARTIS_EL} hands. Players out of chips leave the table.`,
    '5. Reply `leave` to the table message any time, your chips return to your wallet when the hand ends. The table closes when one player is left.',
    `The money is between players, there is no house or treasury. Buy-in at least ${binlik(MIN_GIRIS)} XP, gambling rules (500 XP, bans) apply.`,
  ]),
  category: 'kumar',
  cooldown: 10,
  ownerOnly: false,

  async execute({ sock, msg, args, from, sender, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (!parsed.isGroup) return await kartHatirlat({ sock, msg, parsed })
      if (!(await requireGroup({ sock, msg, from, parsed }))) return
      if (getGame(from)) return await yaz(t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.'))

      const giris = Number.parseInt(args[0], 10)
      if (!Number.isInteger(giris) || String(giris) !== args[0]) {
        return await yaz(t(`🃏 Kullanım: \`.poker <giriş>\` (en az ${binlik(MIN_GIRIS)} XP). Ayrıntı: \`.help poker\``, `🃏 Usage: \`.poker <buy-in>\` (at least ${binlik(MIN_GIRIS)} XP). Details: \`.help poker\``))
      }
      if (giris < MIN_GIRIS) return await yaz(t(`🃏 Giriş en az ${binlik(MIN_GIRIS)} XP olmalı.`, `🃏 The buy-in must be at least ${binlik(MIN_GIRIS)} XP.`))

      await start({ sock, msg, from, sender, senderPn: parsed.senderPn, giris })
    } catch (err) {
      logger.error({ err, from }, t('.poker başarısız', '.poker failed'))
      await yaz(t('🃏 Bir şeyler ters gitti.', '🃏 Something went wrong.')).catch((e) => logger.error({ err: e }, t('.poker hata mesajı gönderilemedi', '.poker could not send error message')))
    }
  },
}
