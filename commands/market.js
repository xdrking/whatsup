import { sureYaz } from './cark.js'
import { kurOlcegi } from '../lib/coin.js'
import { requireGroup } from '../lib/group.js'
import { KASALAR, kasaCek } from '../lib/kasa.js'
import { URUNLER } from '../lib/market.js'
import { haftaAnahtari } from '../lib/sezon.js'
import { ekonomiDurumu, getStats, kasaAc, marketAl, marketDurumu, marketFiyati, vitrinKalan } from '../lib/stats.js'
import { piyasaOlayi } from '../lib/olay.js'
import { trLower } from '../lib/turkishWords.js'
import { vitrinUrunu } from '../lib/vitrin.js'
import logger from '../lib/logger.js'
import { t, YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)

export default {
  name: 'market',
  aliases: ['mağaza', 'magaza', 'shop'],
  en: 'shop',
  description: t('XP ile kalkan, bonus, unvan ve random key satın al', 'Buy shields, bonuses, titles and random keys with XP'),
  usage: t('.market  —  .market al <numara>', '.shop  —  .shop buy <number>'),
  details: t([
    '`.market` ürünleri ve XP\'ni gösterir, `.market al 1` satın alır.',
    'Unvan `.profil`\'de görünür; yeni unvan eskisinin yerine geçer.',
    'Kalkan süresi üst üste eklenir. Bonus varken yenisi alınırsa güçlü olan kalır, süre 1 saate döner.',
    'Random key içinden rastgele XP, bonus, kalkan, çark ya da soygun hakkı, `.kart`, özel unvan çıkar; boş da çıkabilir.',
    'Key\'den unvan çıktığında zaten unvanın varsa unvanın korunur, yerine XP verilir.',
    'Vitrin ürünü her hafta değişir, stoğu sınırlıdır, kişi başı haftada bir alınır.',
    'Fiyatlar ve key\'lerin XP ödülleri coin kuruyla birlikte değişir.',
    'Satın alınan XP geri gelmez. Market her grupta ayrıdır.',
  ], [
    '`.shop` shows the items and your XP, `.shop buy 1` buys one.',
    'A title shows on `.profile`; a new title replaces the old one.',
    'Shield time stacks. If you buy a bonus while one is active, the stronger stays and the time resets to 1 hour.',
    'A random key gives random XP, a bonus, a shield, a wheel spin or robbery attempt, a `.cards` card or a special title; it can also be empty.',
    'If a key gives a title and you already have one, your title is kept and you get XP instead.',
    'The showcase item changes every week, stock is limited, one per person per week.',
    'Prices and key XP rewards change with the coin rate.',
    'XP spent doesn\'t come back. The shop is separate in each group.',
  ]),
  category: 'ekonomi',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const hafta = haftaAnahtari()
      const vitrin = vitrinUrunu(hafta)
      const liste = [...URUNLER, vitrin]

      if (['al', 'satınal', 'satinal', 'buy'].includes(trLower(args[0] || ''))) {
        const urun = liste[Number(args[1]) - 1]
        if (!urun) return await yaz(t(`🛒 Ürün numarası yaz: \`.market al 1\` (1-${liste.length})`, `🛒 Write an item number: \`.shop buy 1\` (1-${liste.length})`))

        if (urun === vitrin) {
          const v = kasaAc({ chatJid: from, userJid: sender, kasa: urun, cek: () => urun.odul, vitrinHafta: hafta })
          if (!v) return await yaz(t('🛒 Market şu an kapalı, sonra dene.', '🛒 The market is closed right now, try later.'))
          if (v.zatenAldin) return await yaz(t('🛒 Vitrinden bu hafta zaten aldın.', '🛒 You already bought from the showcase this week.'))
          if (v.tukendi) return await yaz(t('🛒 Vitrin tükendi, pazartesi yenilenir.', '🛒 The showcase is sold out, it restocks on Monday.'))
          if (v.yetersiz) return await yaz(t(`🛒 ${sayi.format(v.fiyat)} XP gerekiyor. Senin XP'n: ${sayi.format(v.xp)}`, `🛒 You need ${sayi.format(v.fiyat)} XP. You have: ${sayi.format(v.xp)}`))
          return await yaz(t(`✨ *${urun.ad}* senin!\n💰 Kalan XP: ${sayi.format(v.xp)}`, `✨ *${urun.ad}* is yours!\n💰 XP left: ${sayi.format(v.xp)}`))
        }

        if (urun.tur === 'kasa') {
          const k = kasaAc({ chatJid: from, userJid: sender, kasa: urun, cek: () => kasaCek(urun) })
          if (!k) return await yaz(t('🛒 Market şu an kapalı, sonra dene.', '🛒 The market is closed right now, try later.'))
          if (k.yetersiz) return await yaz(t(`🛒 ${sayi.format(k.fiyat)} XP gerekiyor. Senin XP'n: ${sayi.format(k.xp)}`, `🛒 You need ${sayi.format(k.fiyat)} XP. You have: ${sayi.format(k.xp)}`))

          const satirlar = [t(`🗝️ *${urun.ad}* açıldı!`, `🗝️ *${urun.ad}* opened!`), `🎁 ${k.odul.etiket}`]
          if (k.yedekXp) satirlar.push(t(`🏷️ Unvanın olduğu için yerine +${sayi.format(k.yedekXp)} XP`, `🏷️ You already have a title, so +${sayi.format(k.yedekXp)} XP instead`))
          satirlar.push(t(`💰 XP'n: ${sayi.format(k.xp)}`, `💰 Your XP: ${sayi.format(k.xp)}`))
          return await yaz(satirlar.join('\n'))
        }

        const s = marketAl({ chatJid: from, userJid: sender, urun })
        if (!s) return await yaz(t('🛒 Market şu an kapalı, sonra dene.', '🛒 The market is closed right now, try later.'))
        if (s.zatenVar) return await yaz(t('🛒 Bu unvan zaten sende.', '🛒 You already have this title.'))
        if (s.yetersiz) return await yaz(t(`🛒 ${sayi.format(s.fiyat)} XP gerekiyor. Senin XP'n: ${sayi.format(s.xp)}`, `🛒 You need ${sayi.format(s.fiyat)} XP. You have: ${sayi.format(s.xp)}`))

        return await yaz(t(`🛒 *${urun.ad}* satın alındı.\n💰 Kalan XP: ${sayi.format(s.xp)}`, `🛒 Bought *${urun.ad}*.\n💰 XP left: ${sayi.format(s.xp)}`))
      }

      const ekonomi = ekonomiDurumu({ chatJid: from })
      if (!ekonomi) return await yaz(t('🛒 Market şu an kapalı, sonra dene.', '🛒 The market is closed right now, try later.'))

      const { unvan, kalkan } = marketDurumu(from, sender)
      const olay = piyasaOlayi(from, Date.now())
      const lines = [
        t('🛒 *Market*', '🛒 *Shop*'),
        ...(olay.market ? [`${olay.ad}: ${olay.aciklama}`] : []),
        '',
        ...URUNLER.flatMap((u, i) => [
          ...(u === KASALAR[0] ? ['', t('🗝️ *Random Key* (içinden rastgele ödül çıkar)', '🗝️ *Random Key* (contains a random reward)')] : []),
          `${i + 1}. ${u.ad} — ${sayi.format(u.tur === 'kasa' ? kurOlcegi(u.fiyat, ekonomi.kur) : marketFiyati(from, u.fiyat))} XP`,
        ]),
        '',
        t('✨ *Haftanın vitrini*', '✨ *Weekly showcase*'),
        t(`${liste.length}. ${vitrin.ad} — ${sayi.format(kurOlcegi(vitrin.fiyat, ekonomi.kur))} XP (${vitrinKalan(from, hafta, vitrin.stok)}/${vitrin.stok} kaldı)`, `${liste.length}. ${vitrin.ad} — ${sayi.format(kurOlcegi(vitrin.fiyat, ekonomi.kur))} XP (${vitrinKalan(from, hafta, vitrin.stok)}/${vitrin.stok} left)`),
        '',
        t(`💰 XP'n: ${sayi.format(getStats(from, sender).xp)}`, `💰 Your XP: ${sayi.format(getStats(from, sender).xp)}`),
      ]
      if (unvan) lines.push(t(`🏷️ Unvanın: ${unvan}`, `🏷️ Your title: ${unvan}`))
      if (kalkan) lines.push(t(`🛡️ Kalkan: ${sureYaz(kalkan - Date.now())} kaldı`, `🛡️ Shield: ${sureYaz(kalkan - Date.now())} left`))
      lines.push('', t('Satın almak için `.market al <numara>`', 'To buy: `.shop buy <number>`'))

      await yaz(lines.join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('.market başarısız', '.market failed'))
      await yaz(t('🛒 Bir şeyler ters gitti.', '🛒 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.market hata mesajı gönderilemedi', '.market could not send error message')),
      )
    }
  },
}
