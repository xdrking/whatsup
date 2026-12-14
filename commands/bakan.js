import { requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import { AMBARGO_MS, MAKAMLAR, TUTUKLAMA_SAATI, yetkiyleMakam } from '../lib/devlet.js'
import { binlik } from '../lib/sayi.js'
import { bakanYetkisi, botHesabiMi, secimDurumu } from '../lib/stats.js'
import { displayName, mentionOf, resolveTargets } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'
import { ayarDeger } from '../lib/ayarlar.js'

const BAKANLIKLAR = MAKAMLAR.filter((m) => m.yetki)

export default {
  name: 'bakan',
  aliases: ['bakanlık', 'bakanlik'],
  en: 'minister',
  description: t('Bakanlar ve bakanlık yetkileri', 'Ministers and ministry powers'),
  usage: t('.bakan  —  .bakan af|tutukla|kalkan|ambargo @kişi', '.minister  —  .minister pardon|arrest|shield|embargo @user'),
  get details() {
    return t([
    ...BAKANLIKLAR.map((m) => `${m.ad}: \`.bakan ${m.yetki} @kişi\`, ${m.aciklama}.`),
    `Bakanlar \`.seçim\` ile seçilir ya da başkan \`.kayyum\` ile atar. Yetki günde ${ayarDeger('bakanGunluk')} kez kullanılır.`,
  ], [
    ...BAKANLIKLAR.map((m) => `${m.ad}: \`.minister ${m.komut} @user\`, ${m.aciklama}.`),
    `Ministers are elected with \`.election\` or appointed by the president with \`.trustee\`. A power can be used ${ayarDeger('bakanGunluk')} times a day.`,
  ])
  },
  category: 'toplum',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, args, from, sender, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
      if (!metadata) return

      const makam = yetkiyleMakam(trLower(args[0] || ''))
      if (!makam) {
        const s = secimDurumu({ chatJid: from, userJid: sender })
        if (!s) return await yaz(t('🏛️ Bakanlıklar şu an kapalı.', '🏛️ The ministries are closed right now.'))
        const lines = [t('🏛️ *Bakanlar*', '🏛️ *Ministers*'), '']
        for (const m of BAKANLIKLAR) {
          const { sahip, askida } = s.makamlar.find((x) => x.kod === m.kod) ?? {}
          lines.push(t(`${m.ad}: ${sahip ? displayName(sahip) : 'boş'}${askida ? ' (kayyum)' : ''}`, `${m.ad}: ${sahip ? displayName(sahip) : 'vacant'}${askida ? ' (trustee)' : ''}`), t(`   \`.bakan ${m.yetki} @kişi\` — ${m.aciklama}`, `   \`.minister ${m.komut} @user\` — ${m.aciklama}`))
        }
        lines.push('', t('Bakan olmak için: `.seçim aday <makam>`', 'To become a minister: `.election run <office>`'))
        return await yaz(lines.join('\n'))
      }

      const [ham] = resolveTargets(parsed)
      if (!ham) return await yaz(t(`Kullanım: \`.bakan ${makam.yetki} @kişi\``, `Usage: \`.minister ${makam.komut} @user\``))
      const hedef = uyeKimligiBul(metadata, ham)
      if (!hedef) return await yaz(t('❌ Bu kişi grupta bulunamadı.', '❌ That person is not in the group.'))
      if (botHesabiMi(hedef)) return await yaz(t('🤖 Bota yetki işlemez.', '🤖 Powers don\'t work on the bot.'))

      const s = bakanYetkisi({ chatJid: from, userJid: sender, makam: makam.kod, hedef })
      if (!s) return await yaz(t('🏛️ Bakanlık şu an kapalı, sonra dene.', '🏛️ The ministry is closed right now, try later.'))
      if (s.degil) return await yaz(t(`🏛️ Bu yetki yalnızca ${makam.ad}'nın.`, `🏛️ This power belongs only to the ${makam.ad}.`))
      if (s.bugunVar) return await yaz(t(`🏛️ Bugünkü ${ayarDeger('bakanGunluk')} hakkını kullandın, yarın tekrar.`, `🏛️ You used your ${ayarDeger('bakanGunluk')} rights for today, try again tomorrow.`))
      if (s.hapisteDegil) return await yaz(t(`🚔 ${mentionOf(hedef)} hapiste değil.`, `🚔 ${mentionOf(hedef)} is not in jail.`), [hedef])
      if (s.zatenAmbargo) return await yaz(t(`🌍 ${mentionOf(hedef)} zaten ambargoda.`, `🌍 ${mentionOf(hedef)} is already under embargo.`), [hedef])
      if (s.zatenHapiste) return await yaz(t(`⚖️ ${mentionOf(hedef)} zaten hapiste.`, `⚖️ ${mentionOf(hedef)} is already in jail.`), [hedef])

      const hak = t(`\n(Bugün kalan hakkın: ${s.kalan})`, `\n(Rights left today: ${s.kalan})`)
      if (s.af) return await yaz(t(`🚔 ${makam.ad} ${mentionOf(sender)}, ${mentionOf(hedef)} için af çıkardı. Özgürsün!${hak}`, `🚔 ${makam.ad} ${mentionOf(sender)} pardoned ${mentionOf(hedef)}. You are free!${hak}`), [sender, hedef])
      if (s.ambargo) {
        return await yaz(t(`🌍 ${makam.ad} ${mentionOf(sender)}, ${mentionOf(hedef)} kişisine ${AMBARGO_MS / 3_600_000} saat ambargo koydu: para ve mülk gönderemez.${hak}`, `🌍 ${makam.ad} ${mentionOf(sender)} put ${mentionOf(hedef)} under a ${AMBARGO_MS / 3_600_000}-hour embargo: no sending money or property.${hak}`), [sender, hedef])
      }
      if (s.tutuklama) {
        return await yaz(
          t(`⚖️ ${makam.ad} ${mentionOf(sender)}, ${mentionOf(hedef)} hakkında tutuklama kararı verdi: ${TUTUKLAMA_SAATI} saat hapis.\n`, `⚖️ ${makam.ad} ${mentionOf(sender)} ordered the arrest of ${mentionOf(hedef)}: ${TUTUKLAMA_SAATI} hour in jail.\n`) +
            t(`Kefalet: ${binlik(s.tutuklama.kefalet)} XP (\`.kefalet @kişi\`)${hak}`, `Bail: ${binlik(s.tutuklama.kefalet)} XP (\`.bail @user\`)${hak}`),
          [sender, hedef],
        )
      }
      await yaz(t(`🛡️ ${makam.ad} ${mentionOf(sender)}, ${mentionOf(hedef)} kişisini 24 saat soygunlara karşı korumaya aldı.${hak}`, `🛡️ ${makam.ad} ${mentionOf(sender)} put ${mentionOf(hedef)} under robbery protection for 24 hours.${hak}`), [sender, hedef])
    } catch (err) {
      logger.error({ err, from }, t('.bakan başarısız', '.bakan failed'))
      await yaz(t('🏛️ Bir şeyler ters gitti.', '🏛️ Something went wrong.')).catch((e) => logger.error({ err: e }, t('.bakan hata mesajı gönderilemedi', '.bakan could not send error message')))
    }
  },
}
