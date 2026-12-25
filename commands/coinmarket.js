import { sureYaz } from './cark.js'
import { BOZDURMA_YUZDESI, bozdurmaDegeri, COIN_TABAN, COIN_URUNLERI, katliCoin, kurTabani, SON_SEVIYE } from '../lib/coin.js'
import { requireGroup } from '../lib/group.js'
import { binlik, xpButcesi } from '../lib/sayi.js'
import { coinAl, coinDurumu, coinFiyatKatiOku, coinMarketAl, coinSat, ekonomiDurumu, getStats, sigortaBitisi } from '../lib/stats.js'
import { trLower } from '../lib/turkishWords.js'
import { KASALAR } from '../lib/sandik.js'
import { anahtarFiyati, ayarDeger, coinMarketTaban, kasaFiyati } from '../lib/ayarlar.js'
import { sandikSatinAl } from './kasa.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

export default {
  name: 'coinmarket',
  aliases: ['cm', 'coinmarketi'],
  en: 'coinmarket',
  description: t('XP ile coin al, coinle özel ürünler satın al', 'Buy coins with XP, buy special items with coins'),
  usage: t('.coinmarket  —  .coinmarket coin <adet|XP xp|hepsi>  —  .coinmarket sat <adet>  —  .coinmarket al <numara>  —  .coinmarket kasa|anahtar <1-10> [adet]', '.coinmarket  —  .coinmarket coin <amount|XP xp|all>  —  .coinmarket sell <amount>  —  .coinmarket buy <number>  —  .coinmarket case|key <1-10> [amount]'),
  get details() {
    return t([
    `Kur piyasadaki paraya göre anlık değişir, en az ${binlik(kurTabani(0))} XP (her reborn'da yükselir, ${SON_SEVIYE}. reborn'dan sonra ${binlik(COIN_TABAN)}). \`.coinmarket coin 2\` cüzdandaki XP ile 2 coin alır.`,
    '`.coinmarket coin 1 milyar xp` 1 milyar XP\'nin aldığı kadar coin alır, `.coinmarket coin hepsi` bütün cüzdanla. Coin küsuratlı olmaz: artan XP cüzdanda kalır.',
    `\`.coinmarket sat 2\` coini kurun %${BOZDURMA_YUZDESI}'ine bozdurur. Kur gün içinde çıktıysa bozdurma günün ilk kuruyla yapılır. Ödenen XP yanar. Açık kredin varken coin alamazsın.`,
    '`.coinmarket al 1` ürünü coinle alır. Unvan `.market` unvanının yerine geçer.',
    'Toplu soygun hakkı `.soygun herkes` ile kullanılır. Coin her grupta ayrıdır.',
    'Toplu haciz `.hacizall` ile kullanılır, coin o an düşer.',
    `\`.coinmarket kasa 3\` T3 kasa, \`.coinmarket anahtar 3 2\` iki T3 anahtar alır. Kasa haftada en çok ${ayarDeger('kasaHaftalikAlim')}, anahtar sınırsız. Açmak için \`.kasa aç 3\`.`,
    ], [
      `The rate changes live with the money supply, at least ${binlik(kurTabani(0))} XP (it rises with every reborn, ${binlik(COIN_TABAN)} after reborn ${SON_SEVIYE}). \`.coinmarket coin 2\` buys 2 coins with wallet XP.`,
      '`.coinmarket coin 1 billion xp` buys as many coins as 1 billion XP gets, `.coinmarket coin all` uses your whole wallet. No fractional coins: leftover XP stays in your wallet.',
      `\`.coinmarket sell 2\` cashes coins in at ${BOZDURMA_YUZDESI}% of the rate. If the rate rose during the day, cash-in uses the day's first rate. XP paid is burned. You can't buy coins with an open loan.`,
      '`.coinmarket buy 1` buys an item with coins. A title replaces your `.shop` title.',
      'The mass robbery right is used with `.rob everyone`. Coins are separate in each group.',
      'Mass seizure is used with `.seizeall`, the coins are spent at that moment.',
      `\`.coinmarket case 3\` buys a T3 case, \`.coinmarket key 3 2\` two T3 keys. At most ${ayarDeger('kasaHaftalikAlim')} cases a week, keys unlimited. Open with \`.case open 3\`.`,
    ])
  },
  category: 'ekonomi',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const islem = { sell: 'sat', case: 'kasa', key: 'anahtar' }[trLower(args[0] || '')] ?? trLower(args[0] || '')

      if (islem === 'coin') {
        const KULLANIM = t('🪙 Kaç coin? `.coinmarket coin 2` ya da XP ile: `.coinmarket coin 1 milyar xp`', '🪙 How many coins? `.coinmarket coin 2` or with XP: `.coinmarket coin 1 billion xp`')
        const butce = xpButcesi(args.slice(1), getStats(from, sender).xp)
        if (butce?.hata) return await yaz(KULLANIM)
        const adet = Number(args[1])
        if (!butce && (!Number.isSafeInteger(adet) || adet < 1)) return await yaz(KULLANIM)

        const s = coinAl({ chatJid: from, userJid: sender, ...(butce ? { xpButce: butce.butce } : { adet }) })
        if (!s) return await yaz(t('🪙 Coin market şu an kapalı, sonra dene.', '🪙 The coin market is closed right now, try later.'))
        if (s.kredili) return await yaz(t('🪙 Açık kredin varken coin alamazsın. Önce `.kredi öde`.', '🪙 You can\'t buy coins with an open loan. First `.loan pay`.'))
        if (s.azXp) return await yaz(t(`🪙 O para 1 coine yetmiyor. 1 coin = ${binlik(s.kur)} XP`, `🪙 That money isn\'t enough for 1 coin. 1 coin = ${binlik(s.kur)} XP`))
        if (s.yetersiz) return await yaz(t(`🪙 ${binlik(s.ucret)} XP gerekiyor. Senin XP'n: ${binlik(s.xp)}`, `🪙 You need ${binlik(s.ucret)} XP. You have: ${binlik(s.xp)}`))
        return await yaz(t(`🪙 *${binlik(s.adet)} coin* aldın, ${binlik(s.ucret)} XP ödedin.\n💰 Coin: ${binlik(s.bakiye)}  •  XP'n: ${binlik(s.xp)}`, `🪙 You bought *${binlik(s.adet)} coins* for ${binlik(s.ucret)} XP.\n💰 Coins: ${binlik(s.bakiye)}  •  Your XP: ${binlik(s.xp)}`))
      }

      if (['sat', 'boz', 'bozdur'].includes(islem)) {
        const adet = Number(args[1])
        if (!Number.isSafeInteger(adet) || adet < 1) return await yaz(t('🪙 Kaç coin? `.coinmarket sat 2`', '🪙 How many coins? `.coinmarket sell 2`'))

        const s = coinSat({ chatJid: from, userJid: sender, adet })
        if (!s) return await yaz(t('🪙 Coin market şu an kapalı, sonra dene.', '🪙 The coin market is closed right now, try later.'))
        if (s.yetersiz) return await yaz(t(`🪙 O kadar coinin yok: ${binlik(s.bakiye)}`, `🪙 You don\'t have that many coins: ${binlik(s.bakiye)}`))
        return await yaz(t(`🪙 *${binlik(adet)} coin* bozdurdun: +${binlik(s.kazanc)} XP\n💰 Coin: ${binlik(s.bakiye)}  •  XP'n: ${binlik(s.xp)}`, `🪙 You cashed in *${binlik(adet)} coins*: +${binlik(s.kazanc)} XP\n💰 Coins: ${binlik(s.bakiye)}  •  Your XP: ${binlik(s.xp)}`))
      }

      if (islem === 'kasa' || islem === 'anahtar') {
        return await sandikSatinAl({ from, sender, tur: islem, args: args.slice(1), yaz })
      }

      if (['al', 'satınal', 'satinal', 'buy'].includes(islem)) {
        const urun = COIN_URUNLERI[Number(args[1]) - 1]
        if (!urun) return await yaz(t(`🪙 Ürün numarası yaz: \`.coinmarket al 1\` (1-${COIN_URUNLERI.length})`, `🪙 Write an item number: \`.coinmarket buy 1\` (1-${COIN_URUNLERI.length})`))

        if (urun.sigortaDelici) return await yaz(t(`🗡️ Bu ürün satın alınmaz, \`.hacizall delici\` yazınca hacizle birlikte, delinen her sigortalı başına düşer.`, `🗡️ This item isn\'t bought, typing \`.seizeall breaker\` charges it with the seizure, per insured member seized.`))
        if (urun.topluHaciz) return await yaz(t(`⚖️ Bu ürün satın alınmaz, \`.hacizall\` yazınca ${katliCoin(coinMarketTaban(urun.fiyat), coinFiyatKatiOku(from))} coin düşer ve hemen işler.`, `⚖️ This item isn\'t bought, typing \`.seizeall\` spends ${katliCoin(coinMarketTaban(urun.fiyat), coinFiyatKatiOku(from))} coins and works right away.`))

        const s = coinMarketAl({ chatJid: from, userJid: sender, urun })
        if (!s) return await yaz(t('🪙 Coin market şu an kapalı, sonra dene.', '🪙 The coin market is closed right now, try later.'))
        if (s.zatenVar) return await yaz(t('🪙 Bu unvan zaten sende.', '🪙 You already have this title.'))
        if (s.gereksiz) return await yaz(urun.hapisAf ? t('🪙 Hapiste değilsin, coin harcanmadı.', "🪙 You're not in jail, no coins spent.") : t('🪙 Kumar tavanına takılmadın, coin harcanmadı.', "🪙 You haven't hit the gambling cap, no coins spent."))
        if (s.yetersiz) return await yaz(t(`🪙 ${binlik(s.fiyat)} coin gerekiyor. Senin coinin: ${binlik(s.bakiye)}`, `🪙 You need ${binlik(s.fiyat)} coins. You have: ${binlik(s.bakiye)}`))
        return await yaz(t(`🪙 *${urun.ad}* satın alındı.\n💰 Kalan coin: ${binlik(s.bakiye)}`, `🪙 Bought *${urun.ad}*.\n💰 Coins left: ${binlik(s.bakiye)}`))
      }

      const { bakiye, topluHak } = coinDurumu(from, sender)
      const ekonomi = ekonomiDurumu({ chatJid: from })
      if (!ekonomi) return await yaz(t('🪙 Coin market şu an kapalı, sonra dene.', '🪙 The coin market is closed right now, try later.'))
      const sigorta = sigortaBitisi(from, sender)
      const kat = coinFiyatKatiOku(from)
      await yaz([
        '🪙 *Coin Market*',
        t(`Alış: 1 coin = ${binlik(ekonomi.alisKur)} XP  •  Bozdurma: ${binlik(bozdurmaDegeri(1, ekonomi.bozdurmaKur))} XP`, `Buy: 1 coin = ${binlik(ekonomi.alisKur)} XP  •  Cash-in: ${binlik(bozdurmaDegeri(1, ekonomi.bozdurmaKur))} XP`),
        '',
        ...(kat > 1 ? [t(`📈 Coin fiyat katı: x${String(kat).replace('.', ',')} (taban fiyatlar en zenginlerin coin servetiyle büyür)`, `📈 Coin price multiplier: x${kat} (base prices grow with the richest members' coin wealth)`)] : []),
        ...COIN_URUNLERI.map((u, i) => t(`${i + 1}. ${u.ad} — ${binlik(katliCoin(coinMarketTaban(u.fiyat), kat))} coin`, `${i + 1}. ${u.ad} — ${binlik(katliCoin(coinMarketTaban(u.fiyat), kat))} coins`)),
        '',
        t('🎁 *Kasalar* (kasa / anahtar)', '🎁 *Cases* (case / key)'),
        ...KASALAR.map((k) => t(`T${k.tier} ${k.ad} — ${binlik(kasaFiyati(k.tier))} / ${binlik(anahtarFiyati(k.tier))} coin`, `T${k.tier} ${k.ad} — ${binlik(kasaFiyati(k.tier))} / ${binlik(anahtarFiyati(k.tier))} coins`)),
        '',
        t(`💰 Coin: ${binlik(bakiye)}  •  XP'n: ${binlik(getStats(from, sender).xp)}`, `💰 Coins: ${binlik(bakiye)}  •  Your XP: ${binlik(getStats(from, sender).xp)}`),
        ...(topluHak ? [t(`💣 Toplu soygun hakkın: ${topluHak}`, `💣 Mass robbery rights: ${topluHak}`)] : []),
        ...(sigorta ? [t(`☂️ Haciz sigortası: ${sureYaz(sigorta - Date.now())} kaldı`, `☂️ Seizure insurance: ${sureYaz(sigorta - Date.now())} left`)] : []),
        '',
        t('Coin almak için `.coinmarket coin <adet>` ya da `.coinmarket coin 1 milyar xp`', 'To buy coins: `.coinmarket coin <amount>` or `.coinmarket coin 1 billion xp`'),
        t('Bozdurmak için `.coinmarket sat <adet>`', 'To cash in: `.coinmarket sell <amount>`'),
        t('Ürün almak için `.coinmarket al <numara>`', 'To buy an item: `.coinmarket buy <number>`'),
        t('Kasa için `.coinmarket kasa 3`, anahtar için `.coinmarket anahtar 3`, açmak için `.kasa aç 3`', 'Case: `.coinmarket case 3`, key: `.coinmarket key 3`, open: `.case open 3`'),
        t('Mülkler için `.mülk`', 'Property: `.property`'),
      ].join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('.coinmarket başarısız', '.coinmarket failed'))
      await yaz(t('🪙 Bir şeyler ters gitti.', '🪙 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.coinmarket hata mesajı gönderilemedi', '.coinmarket could not send error message')),
      )
    }
  },
}
