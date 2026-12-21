import { siberUrun } from '../lib/siber.js'
import { sureYaz } from './cark.js'
import { requireGroup } from '../lib/group.js'
import { BAKAN_GUNLUK } from '../lib/devlet.js'
import { HAPIS_SAATI } from '../lib/hapis.js'
import { binlik } from '../lib/sayi.js'
import { oyuncuAdi, izListesi, izSur } from '../lib/stats.js'
import { displayName, mentionOf } from '../lib/target.js'
import { IZ_SANSI, IZ_SURESI_MS } from '../lib/yeralti.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'
import { ayarDeger } from '../lib/ayarlar.js'

function listeMetni(liste) {
  if (!liste.length) return t('🕵️ Son 24 saatte çözülmemiş siber saldırı yok.', '🕵️ No unsolved cyber attacks in the last 24 hours.')
  return [
    t('🕵️ *Siber suç dosyaları*', '🕵️ *Cyber crime cases*'),
    '',
    ...liste.map((r) => `*${r.id}.* ${displayName(r.kurban)} — ${siberUrun(r.tur)?.tur === 'virus' ? siberUrun(r.tur).ad : r.tur === 'fidye' ? t('fidye yazılımı', 'ransomware') : t(`${binlik(r.para)} XP çalındı`, `${binlik(r.para)} XP stolen`)}, ${t(`${sureYaz(Date.now() - r.zaman)} önce`, `${sureYaz(Date.now() - r.zaman)} ago`)}`),
    '',
    t('İz sürmek (İçişleri Bakanı): `.izsür <dosya no>`', 'To trace (Interior Minister): `.trace <case no>`'),
  ].join('\n')
}

export default {
  name: 'izsür',
  aliases: ['izsur', 'siberpolis'],
  en: 'trace',
  description: t('Siber polis: İçişleri Bakanı hackerın izini sürer', 'Cyber police: the Interior Minister traces a hacker'),
  usage: t('.izsür  —  .izsür <dosya no>', '.trace  —  .trace <case no>'),
  get details() {
    return t([
    `Son ${IZ_SURESI_MS / 3_600_000} saatin çözülmemiş saldırılarını listeler. \`.izsür <dosya no>\` yalnızca İçişleri Bakanı içindir.`,
    `VPN'siz saldırganı %${IZ_SANSI} olasılıkla bulur: ${HAPIS_SAATI} saat hapis, çalınanın yarısı saldırganın bankasından kurbana döner.`,
    `\`.bakan af\` ile aynı günlük hakkı harcar (günde ${ayarDeger('bakanGunluk')}). VPN kullanıldıysa iz kaybolur, dosya kapanır.`,
  ], [
    `Lists unsolved attacks from the last ${IZ_SURESI_MS / 3_600_000} hours. \`.trace <case no>\` is only for the Interior Minister.`,
    `Finds an attacker without a VPN with a ${IZ_SANSI}% chance: ${HAPIS_SAATI} hours in jail, half of what was stolen returns from the attacker's bank to the victim.`,
    `Uses the same daily rights as \`.minister pardon\` (${ayarDeger('bakanGunluk')} a day). If a VPN was used the trail is lost and the case closes.`,
  ])
  },
  category: 'toplum',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return
      if (!args.length) return await yaz(listeMetni(izListesi(from)))

      const id = Number(args[0])
      if (!Number.isSafeInteger(id) || id < 1) return await yaz(t('Kullanım: `.izsür <dosya no>`', 'Usage: `.trace <case no>`'))

      const s = izSur({ chatJid: from, userJid: sender, id })
      if (!s) return await yaz(t('🕵️ Siber suçlar kapalı, sonra dene.', '🕵️ Cyber crimes is closed, try later.'))
      if (s.degil) return await yaz(t('🚔 İzi yalnızca İçişleri Bakanı sürer.', '🚔 Only the Interior Minister can trace.'))
      if (s.bugunVar) return await yaz(t(`🚔 Bugünkü ${ayarDeger('bakanGunluk')} hakkını kullandın, yarın tekrar.`, `🚔 You used your ${ayarDeger('bakanGunluk')} rights for today, try again tomorrow.`))
      if (s.yok) return await yaz(t('🕵️ Böyle açık bir dosya yok. `.izsür`', '🕵️ No such open case. `.trace`'))

      const hak = t(`\n(Bugün kalan hakkın: ${s.kalan})`, `\n(Rights left today: ${s.kalan})`)
      if (s.siber) return await sock.sendMessage(parsed.senderPn || sender, { text: t('🚔 Fail bulundu', '🚔 Culprit identified') + ' · ' + oyuncuAdi(from,s.saldiran) + hak })
      if (s.izKayip) return await yaz(t(`🛰️ İz VPN'de kayboldu, dosya kapandı.${hak}`, `🛰️ The trail was lost in a VPN, the case is closed.${hak}`))
      if (s.bulunamadi) return await yaz(t(`🕵️ Bu sefer ipucu çıkmadı, dosya açık.${hak}`, `🕵️ No leads this time, the case stays open.${hak}`))
      await yaz(
        t(`🚨 *FAİL BULUNDU*\n${mentionOf(s.kurban)} saldırısının arkasında ${mentionOf(s.saldiran)} varmış!\n`, `🚨 *CULPRIT FOUND*\n${mentionOf(s.saldiran)} was behind the attack on ${mentionOf(s.kurban)}!\n`) +
          t(`🚔 ${HAPIS_SAATI} saat hapis. Kefalet: ${binlik(s.kefalet)} XP${s.iade ? `\n💰 ${binlik(s.iade)} XP kurbana geri döndü.` : ''}${hak}`, `🚔 ${HAPIS_SAATI} hours in jail. Bail: ${binlik(s.kefalet)} XP${s.iade ? `\n💰 ${binlik(s.iade)} XP returned to the victim.` : ''}${hak}`),
        [s.kurban, s.saldiran],
      )
    } catch (err) {
      logger.error({ err, from }, t('.izsür başarısız', '.izsür failed'))
      await yaz(t('🕵️ Bir şeyler ters gitti.', '🕵️ Something went wrong.')).catch((e) => logger.error({ err: e }, t('.izsür hata mesajı gönderilemedi', '.izsür could not send error message')))
    }
  },
}
