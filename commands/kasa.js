import { ambargoMesaji } from '../lib/devlet.js'
import { requireGroup, requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import { kasaBul, KASALAR, kasaYagmuruMetni, odulMetni, RENKLER, tierCoz, topluAcmaMetni } from '../lib/sandik.js'
import { anahtarFiyati, ayarDeger, kasaFiyati } from '../lib/ayarlar.js'
import { binlik } from '../lib/sayi.js'
import { botHesabiMi, sandikAc, sandikAl, sandikDagit, sandikDevret, sandikDurumu, sandikTopluAc, TOPLU_ACMA_AZAMI } from '../lib/stats.js'
import { displayName, mentionOf, resolveTargets } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

const KAPALI = t('🎁 Kasa deposu şu an kapalı, sonra dene.', '🎁 The case depot is closed right now, try later.')
const KULLANIM = t('Kullanım: `.kasa`  •  `.kasa aç <1-10> [adet|hepsi]`  •  `.kasa aç hepsi`  •  `.kasa al <1-10> [adet]`  •  `.kasa anahtar <1-10> [adet]`  •  `.kasa devret @kişi kasa|anahtar <1-10> [adet]`', 'Usage: `.case`  •  `.case open <1-10> [amount|all]`  •  `.case open all`  •  `.case buy <1-10> [amount]`  •  `.case key <1-10> [amount]`  •  `.case give @user case|key <1-10> [amount]`')

const turCoz = (k) => (['kasa', 'kasalar', 'sandık', 'sandik', 'case', 'cases'].includes(k) ? 'kasa' : ['anahtar', 'key', 'anahtarlar'].includes(k) ? 'anahtar' : null)
// Adet kısa sayıdır: etiket yerine elle yazılmış numara adet sanılmasın.
const adetCoz = (a) => (/^\d{1,3}$/.test(a ?? '') ? Number(a) : null)
const hepsiMi = (a) => ['hepsi', 'tümü', 'tumu', 'hep', 'all'].includes(trLower(a ?? ''))

/** `.kasa al` ve `.coinmarket kasa|anahtar` aynı yoldan geçer. */
export async function sandikSatinAl({ from, sender, tur, args, yaz }) {
  const tier = tierCoz(args[0])
  const adet = args[1] === undefined ? 1 : adetCoz(args[1])
  if (!tier || !adet) return yaz(t(`🎁 Hangi tier? \`.coinmarket ${tur} 3\` ya da \`.coinmarket ${tur} 3 2\` (1-10)`, `🎁 Which tier? \`.coinmarket ${tur === 'kasa' ? 'case' : 'key'} 3\` or \`.coinmarket ${tur === 'kasa' ? 'case' : 'key'} 3 2\` (1-10)`))
  const kasa = kasaBul(tier)
  const s = sandikAl({ chatJid: from, userJid: sender, tur, tier, adet })
  if (!s) return yaz(KAPALI)
  if (s.sinir !== undefined) return yaz(t(`🎁 Bu hafta coinle en çok ${ayarDeger('kasaHaftalikAlim')} kasa alınır. Kalan hakkın: ${Math.max(0, s.sinir)}`, `🎁 At most ${ayarDeger('kasaHaftalikAlim')} cases a week can be bought with coins. You have ${Math.max(0, s.sinir)} left.`))
  if (s.yetersiz) return yaz(t(`🪙 ${binlik(s.ucret)} coin gerekiyor, sende ${binlik(s.bakiye)} var.`, `🪙 You need ${binlik(s.ucret)} coins, you have ${binlik(s.bakiye)}.`))
  return yaz([
    t(`🎁 ${adet} × *${kasa.ad}${tur === 'anahtar' ? ' anahtarı' : ''}* alındı, ${binlik(s.ucret)} coin ödendi.`, `🎁 Bought ${adet} × *${kasa.ad}${tur === 'anahtar' ? ' key' : ''}* for ${binlik(s.ucret)} coins.`),
    t(`🪙 Kalan coin: ${binlik(s.bakiye)}${tur === 'kasa' ? `  •  Bu hafta kalan kasa hakkı: ${s.kalanAlim}` : ''}`, `🪙 Coins left: ${binlik(s.bakiye)}${tur === 'kasa' ? `  •  Cases left this week: ${s.kalanAlim}` : ''}`),
  ].join('\n'))
}

function durumMetni(d) {
  const satir = (k) => {
    const kasa = d.kasa[k.tier] ?? 0
    const anahtar = d.anahtar[k.tier] ?? 0
    return t(`T${k.tier} ${k.ad} — kasa *${kasa}*, anahtar *${anahtar}*${kasa && anahtar ? '  ✅ açılabilir' : ''}`, `T${k.tier} ${k.ad} — case *${kasa}*, key *${anahtar}*${kasa && anahtar ? '  ✅ can open' : ''}`)
  }
  return [
    t('🎁 *Kasaların*', '🎁 *Your cases*'),
    ...(d.yeniAnahtar.length ? [t(`🔑 Gece anahtarın geldi: ${d.yeniAnahtar.map((n) => `T${n}`).join(', ')}`, `🔑 Your nightly key arrived: ${d.yeniAnahtar.map((n) => `T${n}`).join(', ')}`), ''] : ['']),
    ...KASALAR.map(satir),
    '',
    t(`📅 Bu hafta düşen: kumardan ${d.hafta.kumar}/${ayarDeger('kasaHaftalikKumar')}, soygundan ${d.hafta.soygun}/${ayarDeger('kasaHaftalikSoygun')}  •  coinle alınan: ${d.hafta.alim}/${ayarDeger('kasaHaftalikAlim')}`, `📅 Dropped this week: ${d.hafta.kumar}/${ayarDeger('kasaHaftalikKumar')} from gambling, ${d.hafta.soygun}/${ayarDeger('kasaHaftalikSoygun')} from robbery  •  bought with coins: ${d.hafta.alim}/${ayarDeger('kasaHaftalikAlim')}`),
    `🪙 Coin: ${binlik(d.coin)}`,
    '',
    t('`.kasa aç 3` aynı tier\'den bir kasa ve bir anahtar harcar. Kasa ve anahtar `.coinmarket`\'te satılır.', '`.case open 3` uses one case and one key of the same tier. Cases and keys are sold in `.coinmarket`.'),
  ].join('\n')
}

export default {
  name: 'kasa',
  aliases: ['kasalar', 'sandık', 'sandik'],
  en: 'case',
  description: t('CS tarzı kasalar: anahtarla aç, coin, kart, unvan ve NFT çıkar', 'CS-style cases: open with a key, get coins, cards, titles and NFTs'),
  usage: KULLANIM,
  // Sayılar yönetim panelinden değişebildiği için her okumada yeniden yazılır (Faz 90).
  get details() {
    return t([
    `${KASALAR.length} tier: ${KASALAR.map((k) => `T${k.tier} ${k.ad} (${binlik(kasaFiyati(k.tier))} coin, anahtarı ${binlik(anahtarFiyati(k.tier))})`).join(', ')}.`,
    ayarDeger('kasaGecelikAnahtar') ? `Her gece herkese 1 rastgele anahtar verilir (\`.kasa\` yazınca gelir, en çok ${ayarDeger('kasaAnahtarBirikme')} gün birikir).` : 'Gecelik bedava anahtar şu an kapalı.',
    `Kasa WhatsApp kumarında kazanınca %${ayarDeger('kasaKumarDusme')}, başarılı soygunda %${ayarDeger('kasaSoygunDusme')} olasılıkla düşer: haftada kumardan ${ayarDeger('kasaHaftalikKumar')}, soygundan ${ayarDeger('kasaHaftalikSoygun')}. Panel kumarında düşmez.`,
    `Coinle haftada en çok ${ayarDeger('kasaHaftalikAlim')} kasa alınır: \`.kasa al 3\` ya da \`.coinmarket kasa 3\`. Anahtar sınırsız: \`.kasa anahtar 3\`.`,
    `Ödülün rengi nadirliğidir: ${Object.values(RENKLER).map((r) => `${r.emoji} ${r.ad}`).join(', ')}. T6 ve üstü bedava gelmez, yalnızca coinle alınır. Suly NFT'si yalnızca T9 ve T10'dan, çok düşük olasılıkla çıkar.`,
    `Toplu açma: \`.kasa aç 3 10\` T3'ten 10 tane, \`.kasa aç 3 hepsi\` T3'ün hepsini, \`.kasa aç hepsi\` bütün tier'leri açar (tek seferde en çok ${TOPLU_ACMA_AZAMI}). Sonuç tek mesajda toplanır.`,
    '`.kasa devret @ali anahtar 2` iki T2 anahtarını Ali\'ye verir. Borçluyken ve ambargodayken devredilemez.',
    'Panelde kasa açılışı animasyonludur: Kumarhane › Kasalar.',
    ], [
      `${KASALAR.length} tiers: ${KASALAR.map((k) => `T${k.tier} ${k.ad} (${binlik(kasaFiyati(k.tier))} coins, key ${binlik(anahtarFiyati(k.tier))})`).join(', ')}.`,
      ayarDeger('kasaGecelikAnahtar') ? `Every night everyone gets 1 random key (it arrives when you type \`.case\`, up to ${ayarDeger('kasaAnahtarBirikme')} days pile up).` : 'The free nightly key is turned off right now.',
      `A case drops with ${ayarDeger('kasaKumarDusme')}% chance when you win at WhatsApp gambling and ${ayarDeger('kasaSoygunDusme')}% on a successful robbery: up to ${ayarDeger('kasaHaftalikKumar')} a week from gambling and ${ayarDeger('kasaHaftalikSoygun')} from robbery. Panel gambling doesn't drop cases.`,
      `At most ${ayarDeger('kasaHaftalikAlim')} cases a week can be bought with coins: \`.case buy 3\` or \`.coinmarket case 3\`. Keys are unlimited: \`.case key 3\`.`,
      `The reward's color is its rarity: ${Object.values(RENKLER).map((r) => `${r.emoji} ${r.ad}`).join(', ')}. T6 and above never come free, only for coins. The Suly NFT drops only from T9 and T10, very rarely.`,
      `Bulk opening: \`.case open 3 10\` opens 10 T3 cases, \`.case open 3 all\` all of T3, \`.case open all\` every tier (at most ${TOPLU_ACMA_AZAMI} at once). The result comes in one message.`,
      '`.case give @ali key 2` gives two T2 keys to Ali. Not while in debt or under embargo.',
      'On the panel, case opening is animated: Casino › Cases.',
    ])
  },
  category: 'ekonomi',
  cooldown: 3,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed, isOwner }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return
      const islem = trLower(args[0] || '')

      if (['aç', 'ac', 'open'].includes(islem)) {
        // Toplu açma (bot sahibinin isteği, yalnızca WhatsApp): `.kasa aç 3 10`, `.kasa aç 3 hepsi`, `.kasa aç hepsi`.
        const herTier = hepsiMi(args[1])
        if (herTier || args[2] !== undefined) {
          const tierTek = herTier ? null : tierCoz(args[1])
          const adet = herTier || hepsiMi(args[2]) ? TOPLU_ACMA_AZAMI : adetCoz(args[2])
          if ((!herTier && !tierTek) || !adet) return await yaz(t(`🎁 Kullanım: \`.kasa aç 3 10\`, \`.kasa aç 3 hepsi\` ya da \`.kasa aç hepsi\` (tek seferde en çok ${TOPLU_ACMA_AZAMI})`, `🎁 Usage: \`.case open 3 10\`, \`.case open 3 all\` or \`.case open all\` (at most ${TOPLU_ACMA_AZAMI} at once)`))
          const s = sandikTopluAc({ chatJid: from, userJid: sender, tier: tierTek, adet })
          if (!s) return await yaz(KAPALI)
          if (s.hicYok) return await yaz(tierTek
            ? t(`🎁 Açılacak T${tierTek} yok: aynı tier'den hem kasa hem anahtar gerekir. \`.kasa\` ile bak.`, `🎁 Nothing to open in T${tierTek}: you need both a case and a key of that tier. Check with \`.case\`.`)
            : t('🎁 Açılacak kasa yok: aynı tier\'den hem kasa hem anahtar gerekir. `.kasa` ile bak.', '🎁 Nothing to open: you need both a case and a key of the same tier. Check with `.case`.'))
          return await yaz(topluAcmaMetni(s))
        }
        const tier = tierCoz(args[1])
        if (!tier) return await yaz(t('🎁 Hangi kasa? `.kasa aç 3` (1-10)', '🎁 Which case? `.case open 3` (1-10)'))
        const s = sandikAc({ chatJid: from, userJid: sender, tier })
        if (!s) return await yaz(KAPALI)
        const kasa = kasaBul(tier)
        if (s.kasaYok) return await yaz(t(`🎁 Sende ${kasa.ad} yok. \`.coinmarket kasa ${tier}\` ile alabilirsin.`, `🎁 You don\'t have a ${kasa.ad}. Buy one with \`.coinmarket case ${tier}\`.`))
        if (s.anahtarYok) return await yaz(t(`🔑 ${kasa.ad} için T${tier} anahtarın yok. \`.coinmarket anahtar ${tier}\` ile alabilirsin.`, `🔑 You have no T${tier} key for ${kasa.ad}. Buy one with \`.coinmarket key ${tier}\`.`))
        return await yaz([
          t(`🎁 *${kasa.ad}* açıldı...`, `🎁 *${kasa.ad}* opened...`),
          '',
          odulMetni(s.odul, s.sonuc),
          ...(s.sonuc.coin ? [t(`🪙 Coin: ${binlik(s.coin)}`, `🪙 Coins: ${binlik(s.coin)}`)] : []),
        ].join('\n'))
      }

      // Yalnızca bot sahibi (bot sahibinin isteği). Başkası yazarsa iz bırakmadan düşer, `.help`'te görünmez.
      if (['dağıt', 'dagit', 'giveaway'].includes(islem)) {
        if (!isOwner) return
        const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
        if (!metadata) return
        const dagitilan = sandikDagit({ chatJid: from, uyeler: metadata.participants.map((u) => u.id) })
        if (!dagitilan) return await yaz(KAPALI)
        // Herkes etiketlenmez: liste büyük grupta herkese bildirim düşürürdü. Ad düz yazılır.
        return await yaz(kasaYagmuruMetni(dagitilan, displayName))
      }

      if (['al', 'satınal', 'satinal', 'buy'].includes(islem)) return await sandikSatinAl({ from, sender, tur: 'kasa', args: args.slice(1), yaz })
      if (['anahtar', 'key'].includes(islem)) return await sandikSatinAl({ from, sender, tur: 'anahtar', args: args.slice(1), yaz })

      if (['devret', 'ver', 'give'].includes(islem)) {
        const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
        if (!metadata) return
        const kelimeler = args.slice(1).map(trLower).filter((a) => !a.startsWith('@'))
        const tur = kelimeler.map(turCoz).find(Boolean)
        const sayilar = kelimeler.map(adetCoz).filter((n) => n !== null)
        const tier = sayilar[0]
        const adet = sayilar[1] ?? 1
        const [hedefHam] = resolveTargets(parsed)
        if (!hedefHam || !tur || !kasaBul(tier)) return await yaz(t('Kullanım: `.kasa devret @kişi kasa|anahtar <1-10> [adet]`', 'Usage: `.case give @user case|key <1-10> [amount]`'))
        const hedef = uyeKimligiBul(metadata, hedefHam)
        if (!hedef) return await yaz(t('❌ Bu kişi grupta bulunamadı.', '❌ That person is not in the group.'))
        if (hedef === sender) return await yaz('❌ Kendine veremezsin.')
        if (botHesabiMi(hedef)) return await yaz(t('🤖 Bota verilmez.', '🤖 Can\'t give to the bot.'))
        const s = sandikDevret({ chatJid: from, kaynak: sender, hedef, tur, tier, adet })
        if (!s) return await yaz(KAPALI)
        if (s.ambargo) return await yaz(ambargoMesaji(s.ambargo))
        if (s.borclu) return await yaz(t('💳 Kredi borcun ya da eksi cüzdanın varken devredemezsin.', '💳 You can\'t give with a loan or a negative wallet.'))
        if (s.yetersiz) return await yaz(t(`🎁 O kadar T${tier} ${tur} yok. Sende: ${s.adet}`, `🎁 You don\'t have that many T${tier} ${tur === 'kasa' ? 'cases' : 'keys'}. You have: ${s.adet}`))
        return await yaz(
          t(`🎁 ${mentionOf(sender)} → ${mentionOf(hedef)}: *${adet} × T${tier} ${tur === 'kasa' ? kasaBul(tier).ad : 'anahtar'}*`, `🎁 ${mentionOf(sender)} → ${mentionOf(hedef)}: *${adet} × T${tier} ${tur === 'kasa' ? kasaBul(tier).ad : 'key'}*`),
          [sender, hedef],
        )
      }

      if (islem) return await yaz(KULLANIM)
      const d = sandikDurumu({ chatJid: from, userJid: sender })
      if (!d) return await yaz(KAPALI)
      await yaz(durumMetni(d))
    } catch (err) {
      logger.error({ err, from }, t('.kasa başarısız', '.kasa failed'))
      await yaz(t('🎁 Bir şeyler ters gitti.', '🎁 Something went wrong.')).catch((e) => logger.error({ err: e }, t('.kasa hata mesajı gönderilemedi', '.kasa could not send error message')))
    }
  },
}
