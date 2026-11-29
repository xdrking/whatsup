import { binlik, tutarGecerli } from '../lib/sayi.js'
import { groupMetadata, uyeKimligiBul } from '../lib/group.js'
import { xpAyarla } from '../lib/stats.js'
import { lookupName } from '../lib/contacts.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

/**
 * "0555 123 45 67", "+90 555…" → "905551234567". `.id @kişi` çıktısındaki
 * "...@lid" kimliği olduğu gibi döner (numarayı göstermeyen gruplar için).
 * Anlaşılmazsa null.
 */
export function numaraCoz(arg) {
  const ham = String(arg || '').trim().replace(/`/g, '')
  if (/^\d+@lid$/.test(ham)) return ham
  let n = ham.replace(/\D/g, '')
  if (/^0\d{10}$/.test(n)) n = `9${n}`
  return /^\d{10,15}$/.test(n) ? n : null
}

/** "120363…@g.us" ya da yalnızca rakamlar → grup JID'i; anlaşılmazsa null. */
export function grupIdCoz(arg) {
  const g = String(arg || '').trim()
  if (/^[\d-]+@g\.us$/.test(g)) return g
  if (/^[\d-]{10,}$/.test(g)) return `${g}@g.us`
  return null
}

export default {
  name: 'xpver',
  aliases: ['xpekle'],
  en: 'givexp',
  description: t('Bot sahibi: gruptaki kişiye özelden XP verir/alır', 'Bot owner: give or take XP from a group member in private'),
  usage: t('.xpver <grup id> <numara ya da @lid id> <miktar>', '.givexp <group id> <number or @lid id> <amount>'),
  category: 'istatistik',
  // .help'te hiç görünmez (sahibe de); kullanımı yalnızca README'de.
  hidden: true,
  ownerOnly: true,
  cooldown: 0,

  async execute({ sock, msg, args, from, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    // Grupta yazılırsa hiçbir iz bırakmadan düşer: kimin XP bastığı görünmesin.
    if (parsed.isGroup) {
      logger.info({ from }, t('.xpver grupta yazıldı, yok sayıldı', '.xpver typed in a group, ignored'))
      return
    }

    try {
      const [grupArg, numaraArg, miktarArg] = args
      const grup = grupIdCoz(String(grupArg || '').replace(/`/g, ''))
      const numara = numaraCoz(numaraArg)
      const miktar = /^[+-]?\d+$/.test(miktarArg || '') ? Number(miktarArg) : NaN

      if (!grup || !numara || !tutarGecerli(miktar) || miktar === 0) {
        await yaz(t('Kullanım: `.xpver <grup id> <numara ya da @lid id> <miktar>`\nÖrnek: `.xpver 120363012345678901@g.us 905551234567 100`', 'Usage: `.givexp <group id> <number or @lid id> <amount>`\nExample: `.givexp 120363012345678901@g.us 905551234567 100`'))
        return
      }

      let metadata
      try {
        metadata = await groupMetadata(sock, grup)
      } catch (err) {
        logger.warn({ err, grup }, t('.xpver: grup bilgisi alınamadı', '.xpver: could not fetch group info'))
        await yaz(t('❌ Grup bulunamadı. Id doğru mu, bot o grupta mı?', '❌ Group not found. Is the id right, is the bot in that group?'))
        return
      }

      const kimlik = uyeKimligiBul(metadata, numara)
      if (!kimlik) {
        await yaz(t(`❌ ${numara} bu grupta bulunamadı.\n(WhatsApp bazı gruplarda üyelerin numarasını göstermeyebilir.)`, `❌ ${numara} was not found in this group.\n(WhatsApp may hide member numbers in some groups.)`))
        return
      }

      const sonuc = xpAyarla({ chatJid: grup, userJid: kimlik, miktar })
      if (!sonuc) {
        await yaz(t('❌ Veritabanına yazılamadı.', '❌ Could not write to the database.'))
        return
      }

      const fark = sonuc.xp - sonuc.once
      await yaz([
        `✅ *${metadata.subject || grup}*`,
        `👤 ${lookupName(kimlik) || numara}: ${fark >= 0 ? '+' : ''}${binlik(fark)} XP`,
        `💰 XP: ${sonuc.once} → ${sonuc.xp}`,
      ].join('\n'))
    } catch (err) {
      logger.error({ err }, t('.xpver başarısız', '.xpver failed'))
      await yaz(t('❌ Bir şeyler ters gitti.', '❌ Something went wrong.'))
    }
  },
}
