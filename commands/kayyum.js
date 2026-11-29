import { makamBul, MAKAMLAR } from '../lib/devlet.js'
import { requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import { baskanMi, botHesabiMi, kayyumAta, kayyumKaldir } from '../lib/stats.js'
import { mentionOf, resolveTargets } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

const BAKANLIKLAR = MAKAMLAR.filter((m) => m.yetki)
const LISTE = BAKANLIKLAR.map((m) => `\`${m.adlar[0]}\``).join(', ')
const KULLANIM = t(`Kullanım: \`.kayyum <bakanlık> @kişi\`  •  \`.kayyum kaldır <bakanlık>\`\nBakanlıklar: ${LISTE}`, `Usage: \`.trustee <ministry> @user\`  •  \`.trustee remove <ministry>\`\nMinistries: ${LISTE}`)
const KAPALI = t('🏛️ Bakanlıklar şu an kapalı, sonra dene.', '🏛️ The ministries are closed right now, try later.')

export default {
  name: 'kayyum',
  aliases: [],
  en: 'trustee',
  description: t('Başkan bir bakanlığa kayyum atar', 'The president puts a ministry under a trustee'),
  usage: t('.kayyum <bakanlık> @kişi  —  .kayyum kaldır <bakanlık>', '.trustee <ministry> @user  —  .trustee remove <ministry>'),
  details: t([
    'Yalnızca başkan kullanır (bot sahibi de başkan sayılır).',
    '`.kayyum dışişleri @mert` — Dışişleri Bakanı görevden alınır, Mert bakan olur.',
    'Kayyumlu bakanlığın seçimi askıya alınır, açık seçimi iptal olur (adaylık ve oy ücretleri yanar).',
    '`.kayyum kaldır dışişleri` seçimi yeniden açar, kayyum yenisi seçilene kadar kalır. `.darbe bitir` de bütün kayyumları kaldırır.',
  ], [
    'Only the president can use it (the bot owner counts as president).',
    '`.trustee foreign @mert` — the Foreign Minister is removed, Mert becomes minister.',
    'The ministry\'s election is suspended and any open election is cancelled (candidacy and vote fees are lost).',
    '`.trustee remove foreign` reopens the election, the trustee stays until a new one is elected. `.coup end` also removes all trustees.',
  ]),
  category: 'toplum',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, args, from, sender, parsed, isOwner }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
      if (!metadata) return

      // Hazine gibi: sahip başkan sayılır, seçilmiş başkan da kullanır.
      if (!isOwner && !baskanMi(from, sender)) return await yaz(t('🏛️ Kayyumu yalnızca başkan atar.', '🏛️ Only the president appoints trustees.'))

      const kaldir = ['kaldır', 'kaldir', 'bitir', 'remove', 'end'].includes(trLower(args[0] || ''))
      const makam = (kaldir ? args.slice(1) : args).map(makamBul).find((m) => m?.yetki)
      if (!makam) return await yaz(KULLANIM)

      if (kaldir) {
        const s = kayyumKaldir({ chatJid: from, makam: makam.kod })
        if (!s) return await yaz(KAPALI)
        if (s.kayyumYok) return await yaz(t(`🏛️ ${makam.ad} kayyumla yönetilmiyor.`, `🏛️ The ${makam.ad} is not under a trustee.`))
        return await yaz(
          t(`🗳️ ${makam.ad} kayyumu kaldırıldı, seçim yeniden açık. ${mentionOf(s.sahip)} yenisi seçilene kadar görevde.`, `🗳️ The ${makam.ad} trustee was removed, the election is open again. ${mentionOf(s.sahip)} stays in office until someone new is elected.`),
          [s.sahip],
        )
      }

      const [ham] = resolveTargets(parsed)
      if (!ham) return await yaz(KULLANIM)
      const hedef = uyeKimligiBul(metadata, ham)
      if (!hedef) return await yaz(t('❌ Bu kişi grupta bulunamadı.', '❌ That person is not in the group.'))
      if (botHesabiMi(hedef)) return await yaz(t('🤖 Bot bakan olamaz.', '🤖 The bot can\'t be a minister.'))

      const s = kayyumAta({ chatJid: from, makam: makam.kod, hedef })
      if (!s || s.degil) return await yaz(KAPALI)
      if (s.zaten) return await yaz(t(`🏛️ ${mentionOf(hedef)} zaten ${makam.ad} kayyumu.`, `🏛️ ${mentionOf(hedef)} is already the ${makam.ad} trustee.`), [hedef])

      const mentions = [hedef, ...(s.onceki ? [s.onceki] : [])]
      await yaz(
        [
          t(`🏛️ *Kayyum atandı:* ${makam.ad}`, `🏛️ *Trustee appointed:* ${makam.ad}`),
          ...(s.onceki ? [t(`${mentionOf(s.onceki)} görevden alındı.`, `${mentionOf(s.onceki)} was removed from office.`)] : []),
          t(`Yeni bakan: ${mentionOf(hedef)}`, `New minister: ${mentionOf(hedef)}`),
          ...(s.iptal ? [t('Açık seçim iptal edildi.', 'The open election was cancelled.')] : []),
          t('Seçim askıda. Başkan `.kayyum kaldır` ile açabilir.', 'The election is suspended. The president can reopen it with `.trustee remove`.'),
        ].join('\n'),
        mentions,
      )
    } catch (err) {
      logger.error({ err, from }, t('.kayyum başarısız', '.kayyum failed'))
      await yaz(t('🏛️ Bir şeyler ters gitti.', '🏛️ Something went wrong.')).catch((e) => logger.error({ err: e }, t('.kayyum hata mesajı gönderilemedi', '.kayyum could not send error message')))
    }
  },
}
