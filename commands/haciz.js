import logger from '../lib/logger.js'
import { requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import { miktarCoz } from '../lib/kumar.js'
import { mulkBul } from '../lib/mulk.js'
import { btcFiyati, SULY, sulyCoz, sulyYaz } from '../lib/kripto.js'
import { bankaDurumu, botHesabiMi, hacizEt, kriptoHaciz, mulkHaciz } from '../lib/stats.js'
import { mentionOf, resolveTargets } from '../lib/target.js'
import { HEPSI, t, YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)
const KAPALI = t('⚖️ Haciz şu an yapılamıyor.', '⚖️ Seizure is not possible right now.')

export default {
  name: 'haciz',
  aliases: [],
  en: 'seize',
  description: t('Kişinin parasını botun bankasına aktarır, yetmezse eksiye düşürür', 'Moves someone\'s money to the bot\'s bank, pushes them negative if short'),
  usage: t('.haciz @kişi <miktar|hepsi|yarısı|mülk>  —  .haciz @kişi suly <miktar|hepsi>', '.seize @user <amount|all|half|property>  —  .seize @user suly <amount|all>'),
  category: 'ekonomi',
  ownerOnly: true,

  async execute({ sock, msg, args, text, from, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
      if (!metadata) return

      // `args` verilmez: miktar 8+ haneliyse elle yazılmış numara sanılırdı.
      const [hedefHam] = resolveTargets(parsed)
      const miktarArg = args.find((a) => !a.startsWith('@'))
      if (!hedefHam || !miktarArg) return await yaz(t('Kullanım: `.haciz @kişi <miktar|hepsi|yarısı|mülk>`', 'Usage: `.seize @user <amount|all|half|property>`'))

      const hedef = uyeKimligiBul(metadata, hedefHam)
      if (!hedef) return await yaz(t('❌ Bu kişi grupta bulunamadı.', '❌ That person is not in the group.'))
      if (botHesabiMi(hedef)) return await yaz(t('🤖 Botun hesabına haciz konmaz.', '🤖 The bot\'s account can\'t be seized.'))

      // Suly'yi yalnızca bu komut alır (bot sahibinin kararı). Miktar ham metinden okunur: "0.001" 1 olmasın.
      if (SULY.adlar.includes(miktarArg.toLocaleLowerCase('tr'))) {
        const kelimeler = String(text || '').split(/\s+/).map((k) => k.toLocaleLowerCase('tr'))
        const ham = kelimeler[kelimeler.findIndex((k) => SULY.adlar.includes(k)) + 1] || 'hepsi'
        const hepsi = HEPSI.has(ham)
        const birim = hepsi ? null : sulyCoz(ham)
        if (!hepsi && !birim) return await yaz(t('Kullanım: `.haciz @kişi suly <miktar|hepsi>`', 'Usage: `.seize @user suly <amount|all>`'))

        const fiyat = await btcFiyati()
        if (!fiyat) return await yaz(t('⚖️ Bitcoin fiyatı şu an alınamıyor, Suly haczedilemez.', '⚖️ The Bitcoin price can\'t be fetched right now, Suly can\'t be seized.'))

        const k = kriptoHaciz({ chatJid: from, userJid: hedef, birim, usd: fiyat.usd })
        if (!k || k.kapali) return await yaz(KAPALI)
        if (k.yok) return await yaz(t(`⚖️ ${mentionOf(hedef)} kişisinde Suly yok.`, `⚖️ ${mentionOf(hedef)} has no Suly.`), [hedef])
        return await yaz(
          t(`⚖️ *Haciz* — ${mentionOf(hedef)}: ${sulyYaz(k.alinan)} Suly alındı, ${sulyYaz(k.kalan)} kaldı.\n🏦 Kasaya giren: ${sayi.format(k.kasaya)} XP`, `⚖️ *Seizure* — ${mentionOf(hedef)}: ${sulyYaz(k.alinan)} Suly taken, ${sulyYaz(k.kalan)} left.\n🏦 Into the vault: ${sayi.format(k.kasaya)} XP`),
          [hedef],
        )
      }

      const mulk = mulkBul(miktarArg)
      if (mulk) {
        const m = mulkHaciz({ chatJid: from, userJid: hedef, mulk })
        if (!m || m.kapali) return await yaz(KAPALI)
        if (m.yok) return await yaz(t(`⚖️ ${mentionOf(hedef)} kişisinde ${mulk.ad} yok.`, `⚖️ ${mentionOf(hedef)} has no ${mulk.ad}.`), [hedef])
        return await yaz(
          t(`⚖️ *Haciz* — ${mentionOf(hedef)}: ${mulk.ad} alındı, ${m.kalan} tane kaldı.\n🏦 Kasaya giren: ${sayi.format(m.kasaya)} XP`, `⚖️ *Seizure* — ${mentionOf(hedef)}: ${mulk.ad} taken, ${m.kalan} left.\n🏦 Into the vault: ${sayi.format(m.kasaya)} XP`),
          [hedef],
        )
      }

      const durum = bankaDurumu({ chatJid: from, userJid: hedef })
      if (!durum) return await yaz(KAPALI)

      // Sayı yazılırsa bakiyeyle sınırlanmaz, eksiğini `hacizEt` eksi yazar.
      // `hepsi` ve `yarısı` banka hesabına göredir.
      const c = miktarCoz(miktarArg, /^\d+$/.test(miktarArg) ? Number(miktarArg) : durum.bakiye)
      if (c.hata) return await yaz(`⚖️ ${c.hata.replace('Senin XP\'n', 'Hesabı').replace('You have', 'They have')}`)

      const s = hacizEt({ chatJid: from, userJid: hedef, miktar: c.miktar })
      if (!s || s.kapali) return await yaz(KAPALI)

      await yaz(
        [
          t(`⚖️ *Haciz* — ${mentionOf(hedef)}: ${sayi.format(c.miktar)} XP`, `⚖️ *Seizure* — ${mentionOf(hedef)}: ${sayi.format(c.miktar)} XP`),
          t(`🏦 Kasaya giren: ${sayi.format(s.kasaya)} XP`, `🏦 Into the vault: ${sayi.format(s.kasaya)} XP`),
          ...(s.eksi ? [t(`📉 Eksi yazılan: ${sayi.format(s.eksi)} XP`, `📉 Written as negative: ${sayi.format(s.eksi)} XP`)] : []),
          t(`💰 Kalan hesap: ${sayi.format(s.bakiye)} XP  •  Cüzdan: ${sayi.format(s.xp)} XP`, `💰 Account left: ${sayi.format(s.bakiye)} XP  •  Wallet: ${sayi.format(s.xp)} XP`),
        ].join('\n'),
        [hedef],
      )
    } catch (err) {
      logger.error({ err, from }, t('.haciz başarısız', '.haciz failed'))
      await yaz(t('⚖️ Bir şeyler ters gitti.', '⚖️ Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.haciz hata mesajı gönderilemedi', '.haciz could not send error message')),
      )
    }
  },
}
