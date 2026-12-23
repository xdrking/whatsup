import { requireGroup } from '../lib/group.js'
import { argumanlariAyir, CRASH_EN_AZ, CRASH_EN_COK, crashHedefCoz, kumarEngeli, MIN_BAHIS, MIN_KUMAR_BAKIYESI, miktarCoz } from '../lib/kumar.js'
import logger from '../lib/logger.js'
import { ELLE, LOBI_MS, roketBin, roketCek, roketDurumu, roketKaldir, roketXp } from '../lib/roket.js'
import { carpanYaz } from '../lib/roketBot.js'
import { binlik } from '../lib/sayi.js'
import { kumarYasagi } from '../lib/stats.js'
import { displayName } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import { t } from '../lib/dil.js'

const CEK = new Set(['çek', 'cek', 'cash', 'cashout', 'out'])
const KALDIR = new Set(['kaldır', 'kaldir', 'başlat', 'baslat', 'launch', 'start'])

const saniye = (ms) => Math.max(1, Math.ceil(ms / 1000))
const hedefYaz = (h) => (h === ELLE ? t('elle çekecek', 'manual') : t(`hedef ${carpanYaz(h)}`, `target ${carpanYaz(h)}`))

function durumMetni(tur, now) {
  const son = tur.gecmis.length ? t(`📊 Son patlamalar: ${tur.gecmis.slice(0, 8).map(carpanYaz).join('  ')}`, `📊 Recent crashes: ${tur.gecmis.slice(0, 8).map(carpanYaz).join('  ')}`) : ''
  if (tur.faz === 'lobi' || tur.faz === 'ucus') {
    return [
      tur.faz === 'lobi' ? t(`🚀 *ROKET* kalkışa ${saniye(tur.kalkis - now)} sn`, `🚀 *ROCKET* launches in ${saniye(tur.kalkis - now)} s`) : t('🚀 *ROKET uçuyor!* `.roket çek`', '🚀 *ROCKET is flying!* `.rocket cash`'),
      ...tur.biletler.map((b) => `• ${displayName(b.user_jid)}: ${binlik(b.miktar)} XP, ${b.durum === 'cekti' ? t(`${carpanYaz(b.cekis)}'te çekti`, `cashed out at ${carpanYaz(b.cekis)}`) : hedefYaz(b.hedef)}`),
      ...(tur.faz === 'lobi' ? ['', t('Bin: `.roket 5m` ya da `.roket 5m 2.5`', 'Board: `.rocket 5m` or `.rocket 5m 2.5`')] : []),
    ].join('\n')
  }
  return [t('🚀 *ROKET* yerde bekliyor.', '🚀 *ROCKET* is on the pad.'), t('Tur aç: `.roket 5m` ya da `.roket 5m 2.5`', 'Open a round: `.rocket 5m` or `.rocket 5m 2.5`'), ...(son ? ['', son] : [])].join('\n')
}

export default {
  name: 'roket',
  en: 'rocket',
  aliases: [],
  description: t('Bütün grubun bindiği canlı roket: patlamadan çek', 'A live rocket the whole group rides: cash out before it explodes'),
  usage: t('.roket <miktar|hepsi|yarısı> [hedef]  —  .roket çek', '.rocket <amount|all|half> [target]  —  .rocket cash'),
  details: t([
    '🚀 *Nasıl oynanır*',
    `1. \`.roket 5m\` turu açar, kalkışa ${LOBI_MS / 1000} saniye olur. Herkes aynı rokete aynı komutla biner, panelden de binilir.`,
    '2. Roket kalkınca çarpan yükselir: 2x yaklaşık 9, 10x 29, 100x 58 saniyede.',
    '3. `.roket çek` yazdığın andaki çarpanı alırsın. Çekmeden patlarsa bahsin yanar.',
    '🎯 Kendiliğinden çeksin diye hedef yaz: `.roket 5m 2.5`',
    '⏩ Turu açan beklemeden kaldırabilir: `.roket kaldır`',
    'Panelde roketi canlı izler, düğmeyle çekersin (Kumarhane › Roket).',
    `Tur başına bir bilet. En az ${MIN_BAHIS} XP, cüzdanda en az ${MIN_KUMAR_BAKIYESI} XP olmalı. Yalnızca XP ile oynanır.`,
    'Tek başına, beklemeden oynamak için `.crash`.',
  ], [
    '🚀 *How to play*',
    `1. \`.rocket 5m\` opens a round, launch is in ${LOBI_MS / 1000} seconds. Everyone boards the same rocket with the same command, or from the panel.`,
    '2. After liftoff the multiplier climbs: 2x in about 9, 10x in 29, 100x in 58 seconds.',
    '3. `.rocket cash` pays the multiplier at that moment. If it explodes first, your bet is lost.',
    '🎯 Add a target for automatic cash out: `.rocket 5m 2.5`',
    '⏩ Whoever opened the round can launch early: `.rocket launch`',
    'On the panel you watch it live and cash out with a button (Casino › Rocket).',
    `One ticket per round. Minimum ${MIN_BAHIS} XP, and you need at least ${MIN_KUMAR_BAKIYESI} XP in your wallet. XP only.`,
    'To play alone without waiting, use `.crash`.',
  ]),
  category: 'kumar',
  // Çekiş yarışır gibi yazılır: bahisten hemen sonra gelen `.roket çek` beklemeye takılmasın.
  cooldown: 1,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    const now = Date.now()
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })
    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return
      const ilk = trLower(args[0] || '')

      if (CEK.has(ilk)) {
        const s = roketCek({ chatJid: from, userJid: sender, now })
        if (!s) return await yaz(t('🚀 Bir şeyler ters gitti, yeniden yaz.', '🚀 Something went wrong, type it again.'))
        if (s.yok) return await yaz(t('🚀 Bu rokette biletin yok. Binmek için `.roket 5m`.', '🚀 You have no ticket on this rocket. Board with `.rocket 5m`.'))
        if (s.yerde) return await yaz(t(`🚀 Roket daha kalkmadı, ${saniye(s.yerde)} sn var.`, `🚀 The rocket hasn't launched yet, ${saniye(s.yerde)} s left.`))
        if (s.erken) return await yaz(t('🚀 Daha yeni kalktı, bir saniye bekle.', '🚀 It just lifted off, wait a second.'))
        if (s.once) {
          return await yaz(s.once.durum === 'cekti'
            ? t(`🪂 Zaten ${carpanYaz(s.once.cekis)}'te çekildin: ${binlik(s.once.fark)} XP.`, `🪂 You already cashed out at ${carpanYaz(s.once.cekis)}: ${binlik(s.once.fark)} XP.`)
            : t(`💥 Geç kaldın, roket ${carpanYaz(s.nokta)}'te patladı.`, `💥 Too late, the rocket exploded at ${carpanYaz(s.nokta)}.`))
        }
        return await yaz(t(`🪂 *${carpanYaz(s.cekis)}'te çektin!* +${binlik(s.fark)} XP`, `🪂 *Cashed out at ${carpanYaz(s.cekis)}!* +${binlik(s.fark)} XP`) + (s.ek ? `\n${s.ek}` : '') + `\n💰 XP: ${binlik(s.xp)}`)
      }

      if (KALDIR.has(ilk)) {
        return await yaz(roketKaldir({ chatJid: from, userJid: sender, now })
          ? t('🚀 Son çağrı: 5 saniye sonra kalkıyor!', '🚀 Last call: launching in 5 seconds!')
          : t('🚀 Bekleyen bir roketin yok. Yalnızca turu açan erken kaldırır.', '🚀 You have no waiting rocket. Only whoever opened the round can launch early.'))
      }

      if (!args.length) return await yaz(durumMetni(roketDurumu(from, now), now))

      const xp = roketXp(from, sender)
      const engel = kumarEngeli(xp, kumarYasagi(from, sender))
      if (engel) return await yaz(`🚀 ${engel}`)
      const { miktar, secim } = argumanlariAyir(args)
      const cozum = miktarCoz(miktar, xp)
      if (cozum.hata) return await yaz(`🚀 ${cozum.hata}`)
      const hedef = secim ? crashHedefCoz(secim) : ELLE
      if (!hedef) return await yaz(t(`🚀 Hedef ${CRASH_EN_AZ}-${CRASH_EN_COK} arası olmalı. Örnek: \`.roket 5m 2.5\``, `🚀 The target must be between ${CRASH_EN_AZ} and ${CRASH_EN_COK}. Example: \`.rocket 5m 2.5\``))

      const s = roketBin({ chatJid: from, userJid: sender, miktar: cozum.miktar, hedef, kaynak: 'wa', now })
      if (!s) return await yaz(t('🎰 Kumarhane şu an kapalı, sonra dene.', '🎰 The casino is closed right now, try later.'))
      if (s.ucusta) return await yaz(t('🚀 Roket havada, bu tura binilmez. Patlayınca yeni tur aç.', '🚀 The rocket is in the air, you can\'t board now. Open a new round when it explodes.'))
      if (s.zaten) return await yaz(t(`🚀 Zaten içeridesin: ${binlik(s.zaten.miktar)} XP. Kalkışa ${saniye(s.kalkis - now)} sn.`, `🚀 You're already on board: ${binlik(s.zaten.miktar)} XP. Launch in ${saniye(s.kalkis - now)} s.`))
      if (s.yetersiz) return await yaz(t(`🎰 O kadar XP'n yok. Senin XP'n: ${binlik(s.xp)}`, `🎰 You don't have that much XP. You have: ${binlik(s.xp)}`))

      return await yaz([
        s.acti ? t('🚀 *ROKET TURU AÇILDI*', '🚀 *ROCKET ROUND OPENED*') : t(`🚀 *Bindin!* İçeride ${s.kisi} kişi var.`, `🚀 *You're on board!* ${s.kisi} passengers.`),
        '',
        `🎫 ${binlik(cozum.miktar)} XP, ${hedef === ELLE ? t('elle: uçarken `.roket çek` yaz', 'manual: type `.rocket cash` in flight') : hedefYaz(hedef)}`,
        t(`⏳ Kalkışa ${saniye(s.kalkis - now)} sn`, `⏳ Launch in ${saniye(s.kalkis - now)} s`),
        ...(s.acti ? ['', t('Herkes binebilir: `.roket 5m` ya da `.roket 5m 2.5`, panelden de.', 'Anyone can board: `.rocket 5m` or `.rocket 5m 2.5`, or from the panel.')] : []),
      ].join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('Roket komutu başarısız', 'Rocket command failed'))
      await yaz(t('🚀 Bir şeyler ters gitti.', '🚀 Something went wrong.')).catch((e) => logger.error({ err: e }, t('Roket hata mesajı gönderilemedi', 'Could not send rocket error message')))
    }
  },
}
