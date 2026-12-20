import { requireGroup, requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import { BOZDURMA_YUZDESI, katliCoin } from '../lib/coin.js'
import { ambargoMesaji } from '../lib/devlet.js'
import { EFSANE_KIRA_KATI, KIRA_AZAMI_SAAT, MULKLER, mulkCoz, YUKSELTME_ADEDI, yukseltmeSansi } from '../lib/mulk.js'
import { binlik } from '../lib/sayi.js'
import { BAKIM_AZAMI_GUN, BAKIM_ESIK, BAKIM_YUZDE, bakimUcreti } from '../lib/prestij.js'
import { bakimDurumu, bakimOde, botHesabiMi, coinFiyatKatiOku, kiraTopla, mulkAl, mulkDevret, mulkDurumu, mulkSat, mulkYukselt } from '../lib/stats.js'
import { mentionOf, resolveTargets } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { t, YEREL } from '../lib/dil.js'
import { mulkAnlik, mulkTaban } from '../lib/ayarlar.js'

const KAPALI = t('🏠 Tapu şu an kapalı, sonra dene.', '🏠 The land registry is closed right now, try later.')
const DEVRET_KULLANIM = t('Kullanım: `.mülk devret @kişi <mülk> [adet]`\nÖrnek: `.mülk devret @ali ev 2`', 'Usage: `.property give @user <property> [amount]`\nExample: `.property give @ali house 2`')

async function devret({ sock, msg, from, sender, args, parsed, yaz }) {
  const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
  if (!metadata) return

  const mulk = mulkCoz(args.slice(1))
  // Adet kısa sayıdır: etiket yerine elle yazılmış numara adet sanılmasın.
  const adetHam = args.slice(1).find((a) => /^\d{1,4}$/.test(a))
  const adet = adetHam ? Number(adetHam) : 1
  const [hedefHam] = resolveTargets(parsed)
  if (!hedefHam || !mulk || adet <= 0) return await yaz(DEVRET_KULLANIM)

  const hedef = uyeKimligiBul(metadata, hedefHam)
  if (!hedef) return await yaz(t('❌ Bu kişi grupta bulunamadı.', '❌ That person is not in the group.'))
  if (hedef === sender) return await yaz(t('❌ Kendine mülk veremezsin.', '❌ You can\'t give property to yourself.'))
  if (botHesabiMi(hedef)) return await yaz(t('🤖 Bota mülk verilmez.', '🤖 Property can\'t be given to the bot.'))

  const s = mulkDevret({ chatJid: from, kaynak: sender, hedef, mulk, adet })
  if (!s) return await yaz(KAPALI)
  if (s.ambargo) return await yaz(ambargoMesaji(s.ambargo))
  if (s.borclu) return await yaz(t('💳 Kredi borcun ya da eksi cüzdanın varken mülk devredilemez.', '💳 You can\'t give property with a loan or a negative wallet.'))
  if (s.yetersiz) return await yaz(t(`🏠 O kadar ${mulk.ad} yok. Sende: ${s.adet}`, `🏠 You don\'t have that many ${mulk.ad}. You have: ${s.adet}`))

  await sock.sendMessage(from, {
    text: [
      `🏠 ${mentionOf(sender)} → ${mentionOf(hedef)}: *${adet} ${mulk.ad}*`,
      ...(s.kira ? [t(`💵 Birikmiş kira sana ödendi: +${binlik(s.kira)} XP`, `💵 Accrued rent paid to you: +${binlik(s.kira)} XP`)] : []),
      `${mentionOf(sender)}: ${s.kaynakAdet} tane`,
      `${mentionOf(hedef)}: ${s.hedefAdet} tane`,
    ].join('\n'),
    mentions: [sender, hedef],
  }, { quoted: msg })
}

const kiraYaz = (m) => (m.kiraYuzde ? t(`saatlik kira %${String(m.kiraYuzde).replace('.', ',')}`, `hourly rent ${m.kiraYuzde}%`) : t('kira yok', 'no rent'))
const YUKSELT_KULLANIM = t(`Kullanım: \`.mülk yükselt <mülk> [1-${YUKSELTME_ADEDI}]\`\nÖrnek: \`.mülk yükselt dükkan 4\` (kesin)  •  \`.mülk yükselt dükkan 2\` (%${yukseltmeSansi(2)})`, `Usage: \`.property upgrade <property> [1-${YUKSELTME_ADEDI}]\`\nExample: \`.property upgrade shop 4\` (certain)  •  \`.property upgrade shop 2\` (${yukseltmeSansi(2)}%)`)

async function yukselt({ from, sender, args, yaz }) {
  const mulk = mulkCoz(args.slice(1))
  const adetHam = args.slice(1).find((a) => /^\d{1,2}$/.test(a))
  const adet = adetHam ? Number(adetHam) : YUKSELTME_ADEDI
  if (!mulk || adet < 1 || adet > YUKSELTME_ADEDI) return await yaz(YUKSELT_KULLANIM)

  const s = mulkYukselt({ chatJid: from, userJid: sender, mulk, adet })
  if (!s) return await yaz(KAPALI)
  if (s.efsaneYok) return await yaz(t('✨ Efsanevi mülk daha fazla yükseltilmez.', '✨ Legendary property can\'t be upgraded further.'))
  if (s.yetersiz) return await yaz(t(`🏠 ${adet} tane ${mulk.ad} gerekiyor. Sende: ${s.adet}`, `🏠 You need ${adet} ${mulk.ad}. You have: ${s.adet}`))
  return await yaz([
    t(`🎰 ${adet} ${mulk.ad} masaya kondu, şans %${s.sans}...`, `🎰 ${adet} ${mulk.ad} on the table, ${s.sans}% chance...`),
    s.basarili
      ? t(`✨ *TUTTU!* ${s.efsane.ad} senin! (${s.efsaneAdet} tane, ${kiraYaz(s.efsane)})`, `✨ *SUCCESS!* ${s.efsane.ad} is yours! (${s.efsaneAdet}, ${kiraYaz(s.efsane)})`)
      : t(`💥 Tutmadı, ${adet} ${mulk.ad} yandı.`, `💥 It failed, ${adet} ${mulk.ad} burned.`),
    ...(s.kira ? [t(`💵 Birikmiş kira ödendi: +${binlik(s.kira)} XP`, `💵 Accrued rent paid: +${binlik(s.kira)} XP`)] : []),
    t(`🏠 Kalan ${mulk.ad}: ${s.kalan}`, `🏠 ${mulk.ad} left: ${s.kalan}`),
  ].join('\n'))
}

const tarihSaat = new Intl.DateTimeFormat(YEREL, { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Bakım satırı; büyük mülk yoksa boş. */
function bakimSatiri(d) {
  if (!d?.gunluk) return []
  return [d.bitis
    ? t(`🧰 Bakım: günde ${binlik(d.gunluk)} coin, ödendi → ${tarihSaat.format(d.bitis)}`, `🧰 Upkeep: ${binlik(d.gunluk)} coins/day, paid until ${tarihSaat.format(d.bitis)}`)
    : t(`🧰 Bakım: günde ${binlik(d.gunluk)} coin, *ÖDENMEDİ*: büyük mülklerin kira getirmiyor. \`.mülk bakım\``, `🧰 Upkeep: ${binlik(d.gunluk)} coins/day, *UNPAID*: your big properties earn no rent. \`.property upkeep\``)]
}

async function bakim({ from, sender, args, yaz }) {
  const gun = Number(args.slice(1).find((a) => /^\d{1,2}$/.test(a)) ?? 1)
  const s = bakimOde({ chatJid: from, userJid: sender, gun })
  if (!s) return await yaz(KAPALI)
  if (s.gerekYok) return await yaz(t(`🧰 Bakım yalnızca ${BAKIM_ESIK} coin ve üstü mülklerde var, sende yok.`, `🧰 Upkeep only applies to properties worth ${BAKIM_ESIK}+ coins, you have none.`))
  if (s.dolu) return await yaz(t(`🧰 En çok ${BAKIM_AZAMI_GUN} gün peşin ödenir. Bakımın ${tarihSaat.format(s.bitis)}'e kadar ödendi.`, `🧰 You can prepay at most ${BAKIM_AZAMI_GUN} days. Upkeep is paid until ${tarihSaat.format(s.bitis)}.`))
  if (s.yetersiz) return await yaz(t(`🧰 ${binlik(s.ucret)} coin gerekiyor. Senin coinin: ${binlik(s.bakiye)}`, `🧰 You need ${binlik(s.ucret)} coins. You have: ${binlik(s.bakiye)}`))
  return await yaz(t(`🧰 ${s.gun} günlük bakım ödendi: -${binlik(s.ucret)} coin\n📅 ${tarihSaat.format(s.bitis)}'e kadar kira işler.\n🪙 Kalan coin: ${binlik(s.bakiye)}`, `🧰 Paid ${s.gun} day(s) of upkeep: -${binlik(s.ucret)} coins\n📅 Rent runs until ${tarihSaat.format(s.bitis)}.\n🪙 Coins left: ${binlik(s.bakiye)}`))
}

export default {
  name: 'mülk',
  aliases: ['mulk', 'emlak'],
  en: 'property',
  description: t('Coinle mülk al, kira topla', 'Buy property with coins, collect rent'),
  usage: t('.mülk  —  .mülk al <mülk>  —  .mülk sat <mülk>  —  .mülk topla  —  .mülk bakım [gün]  —  .mülk devret @kişi <mülk> [adet]  —  .mülk yükselt <mülk> [adet]', '.property  —  .property buy <property>  —  .property sell <property>  —  .property collect  —  .property upkeep [days]  —  .property give @user <property> [amount]  —  .property upgrade <property> [amount]'),
  details: t([
    'Mülk coinle alınır. Kira saat başı birikir ve coin kuruna bağlıdır, enflasyonda büyür.',
    `Kira ${KIRA_AZAMI_SAAT} saatte durur, \`.mülk topla\` yazmak gerekir.`,
    '`.mülk devret @ali ev 2` — iki evini Ali\'ye verir. Birikmiş kira sende kalır. Borçluyken devredilemez, bota verilmez.',
    `Satış coin kurunun %${BOZDURMA_YUZDESI}'inden XP olarak ödenir. Owner \`.haciz @kişi ev\` ile mülke el koyabilir.`,
    `*Efsanevi mülk* satın alınmaz. \`.mülk yükselt dükkan\` ${YUKSELTME_ADEDI} dükkanı koyar, kesin bir Efsanevi Dükkan gelir: ${YUKSELTME_ADEDI} dükkan değerinde, kira yüzdesi ${EFSANE_KIRA_KATI} katı.`,
    `Daha az da konabilir: tanesi %${yukseltmeSansi(1)} şans. \`.mülk yükselt dükkan 2\` %${yukseltmeSansi(2)} tutar, tutmazsa iki dükkan yanar.`,
    'Efsanevi mülk adıyla satılır ve devredilir: `.mülk sat efsane dükkan`.',
    `*Bakım:* ${BAKIM_ESIK} coin ve üstü mülkler günde fiyatının %${BAKIM_YUZDE}'si coin ister. \`.mülk bakım 3\` 3 günü peşin öder (en çok ${BAKIM_AZAMI_GUN}). Ödenmezse o mülklerin kirası durur, geçen saatler yanar. Alınca ilk gün bedava.`,
  ], [
    'Property is bought with coins. Rent builds up every hour and follows the coin rate, so it grows with inflation.',
    `Rent stops after ${KIRA_AZAMI_SAAT} hours, you need to type \`.property collect\`.`,
    '`.property give @ali house 2` gives Ali two houses. Accrued rent stays with you. Not while in debt, not to the bot.',
    `Selling pays ${BOZDURMA_YUZDESI}% of the coin rate in XP. The owner can seize property with \`.seize @user house\`.`,
    `*Legendary property* can't be bought. \`.property upgrade shop\` puts in ${YUKSELTME_ADEDI} shops and you surely get a Legendary Shop: worth ${YUKSELTME_ADEDI} shops, with ${EFSANE_KIRA_KATI}x the rent percentage.`,
    `You can put in fewer too: ${yukseltmeSansi(1)}% chance each. \`.property upgrade shop 2\` succeeds ${yukseltmeSansi(2)}% of the time, if it fails both shops burn.`,
    'Legendary property is sold and given by name: `.property sell legendary shop`.',
    `*Upkeep:* properties worth ${BAKIM_ESIK}+ coins cost ${BAKIM_YUZDE}% of their price in coins per day. \`.property upkeep 3\` prepays 3 days (max ${BAKIM_AZAMI_GUN}). Unpaid, their rent stops and the missed hours are lost. The first day after buying is free.`,
  ]),
  category: 'ekonomi',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const islem = { collect: 'topla', give: 'devret', upgrade: 'yükselt', buy: 'al', sell: 'sat' }[trLower(args[0] || '')] ?? trLower(args[0] || '')

      if (islem === 'topla') {
        const s = kiraTopla({ chatJid: from, userJid: sender })
        if (!s) return await yaz(KAPALI)
        if (!s.kira) return await yaz(t('🏠 Toplanacak kira yok.', '🏠 No rent to collect.'))
        return await yaz(t(`🏠 Kira toplandı: *+${binlik(s.kira)} XP*\n💰 XP'n: ${binlik(s.xp)}`, `🏠 Rent collected: *+${binlik(s.kira)} XP*\n💰 Your XP: ${binlik(s.xp)}`))
      }

      if (islem === 'devret' || islem === 'ver') return await devret({ sock, msg, from, sender, args, parsed, yaz })
      if (['yükselt', 'yukselt', 'up', 'tradeup'].includes(islem)) return await yukselt({ from, sender, args, yaz })
      if (['bakım', 'bakim', 'upkeep'].includes(islem)) return await bakim({ from, sender, args, yaz })

      if (islem === 'al' || islem === 'sat') {
        const mulk = mulkCoz(args.slice(1))
        if (!mulk) return await yaz(t(`🏠 Hangi mülk? ${MULKLER.filter((m) => !m.efsane).map((m) => `\`${m.adlar[0]}\``).join(', ')}`, `🏠 Which property? ${MULKLER.filter((m) => !m.efsane).map((m) => `\`${m.adlar[0]}\``).join(', ')}`))

        if (islem === 'al') {
          const s = mulkAl({ chatJid: from, userJid: sender, mulk })
          if (!s) return await yaz(KAPALI)
          if (s.satilmaz) return await yaz(t(`✨ ${mulk.ad} satın alınmaz, yükseltmeyle çıkar: \`.mülk yükselt ${mulk.taban}\``, `✨ ${mulk.ad} can\'t be bought, it comes from upgrading: \`.property upgrade ${mulk.adlar[0].replace(/^legendary/, '')}\``))
          if (s.yetersiz) return await yaz(t(`🏠 ${binlik(s.fiyat)} coin gerekiyor. Senin coinin: ${binlik(s.bakiye)}`, `🏠 You need ${binlik(s.fiyat)} coins. You have: ${binlik(s.bakiye)}`))
          return await yaz(t(`🏠 *${mulk.ad}* senin! (${s.adet} tane)\n🪙 Kalan coin: ${binlik(s.bakiye)}`, `🏠 *${mulk.ad}* is yours! (${s.adet} owned)\n🪙 Coins left: ${binlik(s.bakiye)}`))
        }

        const s = mulkSat({ chatJid: from, userJid: sender, mulk })
        if (!s) return await yaz(KAPALI)
        if (s.yok) return await yaz(t(`🏠 Sende ${mulk.ad} yok.`, `🏠 You don\'t have a ${mulk.ad}.`))
        return await yaz([
          t(`🏠 *${mulk.ad}* satıldı: +${binlik(s.kazanc)} XP`, `🏠 Sold *${mulk.ad}*: +${binlik(s.kazanc)} XP`),
          ...(s.kira ? [t(`💵 Birikmiş kira: +${binlik(s.kira)} XP`, `💵 Accrued rent: +${binlik(s.kira)} XP`)] : []),
          t(`💰 XP'n: ${binlik(s.xp)}`, `💰 Your XP: ${binlik(s.xp)}`),
        ].join('\n'))
      }

      const mulkler = mulkDurumu({ chatJid: from, userJid: sender })
      const kat = coinFiyatKatiOku(from)
      const kf = (n) => binlik(katliCoin(n, kat))
      await yaz([
        t('🏠 *Emlak*', '🏠 *Real Estate*'),
        ...(kat > 1 ? [t(`📈 Coin fiyat katı: x${String(kat).replace('.', ',')} (taban fiyatlar en zenginlerin coin servetiyle büyür)`, `📈 Coin price multiplier: x${kat} (base prices grow with the richest members' coin wealth)`), t('Kira ve satış da bu anlık fiyattan hesaplanır.', 'Rent and sale use this live price too.')] : []),
        '',
        ...MULKLER.filter((m) => !m.efsane).map((m) => t(`${m.ad} — ${kf(mulkTaban(m.fiyat))} coin, ${kiraYaz(m)}${bakimUcreti(m) ? `, bakım ${kf(bakimUcreti(m))}/gün` : ''}`, `${m.ad} — ${kf(mulkTaban(m.fiyat))} coins, ${kiraYaz(m)}${bakimUcreti(m) ? `, upkeep ${kf(bakimUcreti(m))}/day` : ''}`)),
        '',
        t(`*Efsanevi* (satılmaz, \`.mülk yükselt\` ile ${YUKSELTME_ADEDI} taneden çıkar)`, `*Legendary* (not for sale, comes from ${YUKSELTME_ADEDI} with \`.property upgrade\`)`),
        ...MULKLER.filter((m) => m.efsane).map((m) => t(`${m.ad} — ${binlik(mulkAnlik(m, kat, from))} coin değerinde, ${kiraYaz(m)}`, `${m.ad} — worth ${binlik(mulkAnlik(m, kat, from))} coins, ${kiraYaz(m)}`)),
        '',
        ...(mulkler.length
          ? [t('*Mülklerin*', '*Your property*'), ...mulkler.map((m) => `${m.mulk.ad} x${m.adet}${m.kira ? t(` — ${binlik(m.kira)} XP kira`, ` — ${binlik(m.kira)} XP rent`) : ''}`), ...bakimSatiri(bakimDurumu({ chatJid: from, userJid: sender })), '']
          : []),
        t('Kullanım: `.mülk al ev`  •  `.mülk sat ev`  •  `.mülk topla`  •  `.mülk devret @kişi ev`  •  `.mülk yükselt ev 4`', 'Usage: `.property buy house`  •  `.property sell house`  •  `.property collect`  •  `.property give @user house`  •  `.property upgrade house 4`'),
      ].join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('.mülk başarısız', '.mülk failed'))
      await yaz(t('🏠 Bir şeyler ters gitti.', '🏠 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.mülk hata mesajı gönderilemedi', '.mülk could not send error message')),
      )
    }
  },
}
