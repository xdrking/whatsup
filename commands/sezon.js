import { requireGroup } from '../lib/group.js'
import { SEZON_ODULLERI, haftaBitisi } from '../lib/sezon.js'
import { oyunOlcegi, REFERANS_KUR } from '../lib/coin.js'
import { sezonDurumu } from '../lib/stats.js'
import { displayName, mentionOf } from '../lib/target.js'
import logger from '../lib/logger.js'
import { t, YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)
const MADALYA = ['🥇', '🥈', '🥉']

export default {
  name: 'sezon',
  aliases: ['season', 'hafta'],
  en: 'season',
  description: t('Bu haftanın en çok XP kazananları', 'This week\'s top XP earners'),
  usage: t('.sezon', '.season'),
  details: t([
    'Her pazartesi sıfırlanır. Yalnızca mesaj, oyun, `.günlük` ve `.görev` XP\'si sayılır; kumar ve soygun sayılmaz.',
    `İlk üç ödül alır (oyun ödülleri gibi kurla büyür; kur 2,3 milyonken ${SEZON_ODULLERI.map((o) => sayi.format(oyunOlcegi(o, REFERANS_KUR))).join(' / ')} XP), birincinin şampiyonluğu \`.profil\`'de görünür.`,
    'Ödüller yeni haftada `.sezon` ilk yazıldığında dağıtılır.',
  ], [
    'Resets every Monday. Only message, game, `.daily` and `.quests` XP counts; gambling and robbery don\'t.',
    `The top three get rewards (they grow with the rate like game rewards; at a 2.3 million rate ${SEZON_ODULLERI.map((o) => sayi.format(oyunOlcegi(o, REFERANS_KUR))).join(' / ')} XP), the winner's championship shows on \`.profile\`.`,
    'Rewards are paid the first time `.season` is typed in the new week.',
  ]),
  category: 'istatistik',
  ownerOnly: false,

  async execute({ sock, msg, from, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const s = sezonDurumu({ chatJid: from })
      if (!s) return await yaz(t('🏆 Sezon şu an okunamıyor, sonra dene.', '🏆 The season can\'t be read right now, try later.'))

      const gun = Math.ceil((haftaBitisi(s.hafta) - Date.now()) / 86_400_000)
      const lines = []
      const etiketler = []

      for (const { kazananlar, cete } of s.kapanan) {
        lines.push(t('🎉 *Sezon bitti!*', '🎉 *The season is over!*'))
        kazananlar.forEach((k, i) => {
          lines.push(`${MADALYA[i]} ${mentionOf(k.user_jid)} +${sayi.format(k.odul)} XP`)
          etiketler.push(k.user_jid)
        })
        if (cete) lines.push(t(`🏴 Haftanın çetesi: *${cete.ad}*, kasaya +${sayi.format(cete.odul)} XP`, `🏴 Gang of the week: *${cete.ad}*, +${sayi.format(cete.odul)} XP to the vault`))
        lines.push('')
      }

      lines.push(t(`🏆 *Bu hafta*  •  ${gun} gün kaldı`, `🏆 *This week*  •  ${gun} days left`), '')
      if (s.siralama.length) {
        s.siralama.forEach((k, i) => {
          lines.push(`${MADALYA[i] ?? `${i + 1}.`} ${displayName(k.user_jid)} — ${sayi.format(k.puan)} XP`)
        })
      } else {
        lines.push(t('Henüz kimse XP kazanmadı.', 'Nobody has earned XP yet.'))
      }

      if (s.sonSampiyon) {
        lines.push('', t(`👑 Son şampiyon: ${displayName(s.sonSampiyon.user_jid)} (${s.sonSampiyon.kez} kez)`, `👑 Last champion: ${displayName(s.sonSampiyon.user_jid)} (${s.sonSampiyon.kez} times)`))
      }

      await yaz(lines.join('\n'), [...new Set(etiketler)])
    } catch (err) {
      logger.error({ err, from }, t('.sezon başarısız', '.sezon failed'))
      await yaz(t('🏆 Bir şeyler ters gitti.', '🏆 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.sezon hata mesajı gönderilemedi', '.sezon could not send error message')),
      )
    }
  },
}
