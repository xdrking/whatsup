import logger from '../lib/logger.js'
import { requireGroup } from '../lib/group.js'
import { MAX_OYUNCU, MIN_OYUNCU } from '../lib/vampir.js'
import { getGame } from '../games/gameManager.js'
import { geceEylemi, geceEylemiMi, rolHatirlat, start } from '../games/vampir.js'
import { t } from '../lib/dil.js'

export default {
  name: 'vampir',
  aliases: ['vampirköylü', 'vk'],
  en: 'vampire',
  description: t('Vampir köylü: gizli roller, gece cinayeti, gündüz oylaması', 'Vampire village: secret roles, night kills, day voting'),
  usage: t('.vampir', '.vampire'),
  details: t([
    `1. \`.vampir\` köyü kurar. Bot mesajına \`katıl\` yazan oyuna girer (${MIN_OYUNCU}-${MAX_OYUNCU} kişi), kuran \`başla\` yazar.`,
    '2. Roller özelden gelir: 🧛 vampir, 🩺 doktor, 🔮 kahin, 👨‍🌾 köylü. Gelmediyse bota özelden `.vampir` yaz, rolün ve gecenin listesi yeniden gelir.',
    '3. Gece (2 dk) bota özelden: vampir `.vampir öldür <no>`, doktor `.vampir koru <no>`, kahin `.vampir bak <no>`.',
    '4. Gündüz (3 dk) herkes gruptaki oylama mesajına numara ya da `pas` yazar. Tek başına en çok oyu alan asılır.',
    '5. Bütün vampirler ölürse köy, vampirler köylülere yetişirse vampirler kazanır. Kazanan takım XP alır.',
  ], [
    `1. \`.vampire\` sets up the village. Reply \`join\` to the bot's message to play (${MIN_OYUNCU}-${MAX_OYUNCU} people), the creator types \`start\`.`,
    '2. Roles come in private: 🧛 vampire, 🩺 doctor, 🔮 seer, 👨‍🌾 villager. If yours did not arrive, DM the bot `.vampire` and your role and the night list come again.',
    '3. At night (2 min), DM the bot: vampire `.vampire kill <no>`, doctor `.vampire protect <no>`, seer `.vampire see <no>`.',
    '4. During the day (3 min) everyone replies to the group voting message with a number or `pass`. Whoever alone gets the most votes is hanged.',
    '5. The village wins if all vampires die, the vampires win when they match the villagers. The winning team gets XP.',
  ]),
  category: 'oyun',
  ownerOnly: false,

  async execute({ sock, msg, args, from, sender, parsed }) {
    try {
      if (args[0] && geceEylemiMi(args[0])) {
        if (parsed.isGroup) {
          await sock.sendMessage(from, { text: t('🤫 Gece eylemini bana *özelden* yaz!', '🤫 Send me your night action *in private*!') }, { quoted: msg })
          return
        }
        await geceEylemi({ sock, msg, parsed, args })
        return
      }

      if (!parsed.isGroup) {
        await rolHatirlat({ sock, msg, parsed })
        return
      }
      if (!(await requireGroup({ sock, msg, from, parsed }))) return
      if (getGame(from)) {
        await sock.sendMessage(from, { text: t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.') }, { quoted: msg })
        return
      }
      await start({ sock, msg, from, sender, senderPn: parsed.senderPn })
    } catch (err) {
      logger.error({ err, from }, t('.vampir başarısız', '.vampir failed'))
      await sock.sendMessage(from, { text: t('🧛 Bir şeyler ters gitti.', '🧛 Something went wrong.') }, { quoted: msg }).catch((e) =>
        logger.error({ err: e }, t('.vampir hata mesajı gönderilemedi', '.vampir could not send error message')),
      )
    }
  },
}
