import { katliCoin, oyunOlcegi, REFERANS_KUR } from '../lib/coin.js'
import { requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import { sureYaz } from './cark.js'
import { BASKIN_AZAMI_BOMBA, GANIMET_YUZDESI, KAYBEDEN_KAYIP_YUZDESI, urunKoduyla } from '../lib/sulymarket.js'
import { botGonderisi } from '../lib/sosyal.js'
import { AZAMI_UYE, CETE_SEZON_ODULU, ceteAdi, KASA_KESINTI_YUZDESI } from '../lib/cete.js'
import { binlik, tutarGecerli } from '../lib/sayi.js'
import { ceteAt, ceteAyril, ceteBaskin, ceteCek, ceteDurumu, ceteKatil, ceteKur, ceteYatir, coinFiyatKatiOku, usYukselt } from '../lib/stats.js'
import { US_SEVIYELERI, usBilgisi } from '../lib/prestij.js'
import { mentionOf, resolveTargets } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

const KAPALI = t('🏴 Sığınak şu an kapalı, sonra dene.', '🏴 The hideout is closed right now, try later.')
const CETESIZ = t('🏴 Bir çetede değilsin.', '🏴 You are not in a gang.')
const LIDER_DEGIL = t('🏴 Bunu yalnızca çete lideri yapabilir.', '🏴 Only the gang leader can do that.')
const MADALYA = ['🥇', '🥈', '🥉']

function kur({ yaz, chatJid, userJid, adMetni }) {
  const ad = ceteAdi(adMetni)
  if (!ad) return yaz(t('🏴 Çete adı 2-20 karakter olmalı, yalnızca harf ve rakam: `.çete kur Kara Kediler`', '🏴 A gang name must be 2-20 characters, letters and numbers only: `.gang create Black Cats`'))

  const s = ceteKur({ chatJid, userJid, ...ad })
  if (!s) return yaz(KAPALI)
  if (s.uye) return yaz(t('🏴 Zaten bir çetedesin, önce `.çete ayrıl`.', '🏴 You are already in a gang, first `.gang leave`.'))
  if (s.adVar) return yaz(t('🏴 Bu adda bir çete var.', '🏴 A gang with this name exists.'))
  if (s.yetersiz) return yaz(t(`🏴 Kuruluş ${binlik(s.ucret)} XP, cüzdanında ${binlik(s.xp)} XP var.`, `🏴 Creating costs ${binlik(s.ucret)} XP, your wallet has ${binlik(s.xp)} XP.`))
  return yaz(t(`🏴 *${ad.ad}* kuruldu, lider sensin!\n💸 ${binlik(s.ucret)} XP  •  💰 ${binlik(s.xp)} XP`, `🏴 *${ad.ad}* was founded, you are the leader!\n💸 ${binlik(s.ucret)} XP  •  💰 ${binlik(s.xp)} XP`))
}

function katil({ yaz, chatJid, userJid, adMetni }) {
  const ad = ceteAdi(adMetni)
  if (!ad) return yaz(t('Kullanım: `.çete katıl <ad>`', 'Usage: `.gang join <name>`'))

  const s = ceteKatil({ chatJid, userJid, anahtar: ad.anahtar })
  if (!s) return yaz(KAPALI)
  if (s.uye) return yaz(t('🏴 Zaten bir çetedesin, önce `.çete ayrıl`.', '🏴 You are already in a gang, first `.gang leave`.'))
  if (s.yok) return yaz(t('🏴 Böyle bir çete yok.', '🏴 No such gang.'))
  if (s.dolu) return yaz(t(`🏴 Çete dolu, en çok ${AZAMI_UYE} üye.`, `🏴 The gang is full, at most ${AZAMI_UYE} members.`))
  return yaz(t(`🏴 *${s.ad}* çetesine katıldın.`, `🏴 You joined *${s.ad}*.`))
}

function ayril({ yaz, chatJid, userJid }) {
  const s = ceteAyril({ chatJid, userJid })
  if (!s) return yaz(KAPALI)
  if (s.yok) return yaz(CETESIZ)
  if (s.kapandi) return yaz(t(`🏴 Çete kapandı. Kasadan sana kalan: ${binlik(s.iade)} XP`, `🏴 The gang closed. Left to you from the vault: ${binlik(s.iade)} XP`))
  if (s.yeniLider) return yaz(t(`🏴 Ayrıldın, yeni lider ${mentionOf(s.yeniLider)}.`, `🏴 You left, the new leader is ${mentionOf(s.yeniLider)}.`), [s.yeniLider])
  return yaz(t('🏴 Çeteden ayrıldın.', '🏴 You left the gang.'))
}

function yatir({ yaz, chatJid, userJid, miktar }) {
  const s = ceteYatir({ chatJid, userJid, miktar })
  if (!s) return yaz(KAPALI)
  if (s.yok) return yaz(CETESIZ)
  if (s.borclu) return yaz(t('🏴 Borçluyken kasaya para koyamazsın.', '🏴 You can\'t put money in the vault while in debt.'))
  if (s.yetersiz) return yaz(t(`🏴 O kadar XP'n yok: ${binlik(s.xp)}`, `🏴 You don\'t have that much XP: ${binlik(s.xp)}`))
  return yaz(t(`🏴 Kasaya girdi. Kesinti: ${binlik(s.kesinti)} XP\n💼 Kasa: ${binlik(s.kasa)} XP  •  💰 ${binlik(s.xp)} XP`, `🏴 Deposited. Fee: ${binlik(s.kesinti)} XP\n💼 Vault: ${binlik(s.kasa)} XP  •  💰 ${binlik(s.xp)} XP`))
}

function cek({ yaz, chatJid, userJid, miktar }) {
  const s = ceteCek({ chatJid, userJid, miktar })
  if (!s) return yaz(KAPALI)
  if (s.yok) return yaz(CETESIZ)
  if (s.liderDegil) return yaz(LIDER_DEGIL)
  if (s.yetersiz) return yaz(t(`🏴 Kasada o kadar yok: ${binlik(s.kasa)} XP`, `🏴 The vault doesn\'t have that much: ${binlik(s.kasa)} XP`))
  return yaz(t(`🏴 Kasadan çekildi.\n💼 Kasa: ${binlik(s.kasa)} XP  •  💰 ${binlik(s.xp)} XP`, `🏴 Withdrawn from the vault.\n💼 Vault: ${binlik(s.kasa)} XP  •  💰 ${binlik(s.xp)} XP`))
}

function at({ yaz, chatJid, userJid, parsed, metadata }) {
  const [hedef] = resolveTargets(parsed)
  const uye = hedef && uyeKimligiBul(metadata, hedef)
  if (!uye) return yaz(t('Kullanım: `.çete at @kişi`', 'Usage: `.gang kick @user`'))

  const s = ceteAt({ chatJid, lider: userJid, hedef: uye })
  if (!s) return yaz(KAPALI)
  if (s.yok) return yaz(CETESIZ)
  if (s.liderDegil) return yaz(LIDER_DEGIL)
  if (s.uyeDegil) return yaz(t('🏴 Bu kişiyi atamazsın.', '🏴 You can\'t kick this person.'))
  return yaz(t(`🏴 ${mentionOf(uye)} çeteden atıldı.`, `🏴 ${mentionOf(uye)} was kicked from the gang.`), [uye])
}

const silahYaz = (liste) => liste.map((s) => `${urunKoduyla(s.kod)?.ad ?? s.kod} x${binlik(s.adet)}`).join('  •  ')

function baskinEngeli({ engel, bitis, eldeki }) {
  const kalan = bitis ? sureYaz(bitis - Date.now()) : ''
  return {
    'cete-yok': CETESIZ,
    'lider-degil': LIDER_DEGIL,
    'rakip-yok': t('🏴 Böyle bir çete yok.', '🏴 No such gang.'),
    kendi: t('🏴 Kendi çeteni basamazsın.', '🏴 You can\'t raid your own gang.'),
    hapis: t(`🚔 Hapisteyken baskın yapılmaz, ${kalan} kaldı.`, `🚔 No raids from jail, ${kalan} left.`),
    bekle: t(`🏴 Çete yorgun, ${kalan} sonra yeniden basabilirsin.`, `🏴 The gang is tired, you can raid again in ${kalan}.`),
    korunma: t(`🚓 Orası polis kaynıyor, ${kalan} basılamaz.`, `🚓 That place is crawling with police, it can\'t be raided for ${kalan}.`),
    silahsiz: t('🏴 Silahsız baskın olmaz. Silah: `.sulymarket`', '🏴 No raid without weapons. Weapons: `.sulymarket`'),
    'bomba-yok': t(`💣 O kadar bomba yok. Cephanelikte ${eldeki}, tek baskında en çok ${BASKIN_AZAMI_BOMBA}.`, `💣 Not that many bombs. ${eldeki} in the armory, at most ${BASKIN_AZAMI_BOMBA} per raid.`),
  }[engel] ?? KAPALI
}

function baskin({ yaz, chatJid, userJid, adMetni }) {
  const ad = ceteAdi(adMetni)
  if (!ad) return yaz(t('Kullanım: `.çete bas <çete adı> [bomba]`', 'Usage: `.gang raid <gang name> [bombs]`'))

  let s = ceteBaskin({ chatJid, userJid, anahtar: ad.anahtar })
  // Sondaki sayı bombadır (`.çete bas Kara Kediler 2`); önce tam ad denenir, çete adı sayıyla bitebilir.
  const m = s?.engel === 'rakip-yok' && /^(.+)\s+(\d{1,2})$/.exec(adMetni.trim())
  const kisaAd = m && ceteAdi(m[1])
  if (kisaAd) s = ceteBaskin({ chatJid, userJid, anahtar: kisaAd.anahtar, bomba: Number(m[2]) })
  if (!s) return yaz(KAPALI)
  if (s.engel) return yaz(baskinEngeli(s))

  botGonderisi(chatJid, s.kazandi
    ? t(`🏴 ${s.ad} çetesi ${s.rakip} çetesini bastı, kasadan ${binlik(s.ganimet)} XP götürdü.`, `🏴 ${s.ad} raided ${s.rakip} and took ${binlik(s.ganimet)} XP from the vault.`)
    : t(`🏴 ${s.rakip} çetesi ${s.ad} baskınını püskürttü.`, `🏴 ${s.rakip} repelled the ${s.ad} raid.`))
  return yaz([
    t(`🏴 *BASKIN*  ${s.ad} ⚔️ ${s.rakip}`, `🏴 *RAID*  ${s.ad} ⚔️ ${s.rakip}`),
    t(`💪 ${binlik(s.guc)} — ${binlik(s.rakipGuc)}  •  kazanma şansı %${s.sans}`, `💪 ${binlik(s.guc)} — ${binlik(s.rakipGuc)}  •  ${s.sans}% chance to win`),
    ...(s.bomba ? [t(`💣 ${s.bomba} bomba patladı`, `💣 ${s.bomba} bombs went off`)] : []),
    '',
    s.kazandi ? t(`🔥 *${s.ad} kazandı!* Kasadan ${binlik(s.ganimet)} XP alındı.`, `🔥 *${s.ad} won!* ${binlik(s.ganimet)} XP taken from the vault.`) : t(`🛡️ *${s.rakip} püskürttü!*`, `🛡️ *${s.rakip} held them off!*`),
    ...(s.kayip.length ? [t(`🪦 ${s.ad} kaybı: ${silahYaz(s.kayip)}`, `🪦 ${s.ad} lost: ${silahYaz(s.kayip)}`)] : []),
    ...(s.rakipKayip.length ? [t(`🪦 ${s.rakip} kaybı: ${silahYaz(s.rakipKayip)}`, `🪦 ${s.rakip} lost: ${silahYaz(s.rakipKayip)}`)] : []),
    t(`💼 Kasan: ${binlik(s.kasa)} XP  •  Rakip lider: ${mentionOf(s.rakipLider)}`, `💼 Your vault: ${binlik(s.kasa)} XP  •  Rival leader: ${mentionOf(s.rakipLider)}`),
  ].join('\n'), [s.rakipLider])
}

const usSatiri = (u, kat = 1) => t(`${u.ad} — ${binlik(katliCoin(u.fiyat, kat))} coin, +${u.guc} güç, baskında kasadan -%${u.koruma}`, `${u.ad} — ${binlik(katliCoin(u.fiyat, kat))} coins, +${u.guc} power, -${u.koruma}% vault loss in raids`)

/** Üs (Faz 109): her üye coinle kurar ya da yükseltir; güç baskında saldırıya da savunmaya da eklenir. */
function us({ yaz, chatJid, userJid, alt }) {
  if (['yükselt', 'yukselt', 'kur', 'upgrade', 'build'].includes(alt)) {
    const s = usYukselt({ chatJid, userJid })
    if (!s) return yaz(KAPALI)
    if (s.ceteYok) return yaz(CETESIZ)
    if (s.tavan) return yaz(t('🏰 Üs en üst seviyede.', '🏰 The base is at the top level.'))
    if (s.yetersiz) return yaz(t(`🏰 ${binlik(s.fiyat)} coin gerekiyor. Senin coinin: ${binlik(s.bakiye)}`, `🏰 You need ${binlik(s.fiyat)} coins. You have: ${binlik(s.bakiye)}`))
    botGonderisi(chatJid, t(`🏰 ${s.ad} çetesinin üssü ${s.us.ad} oldu.`, `🏰 ${s.ad}'s base became ${s.us.ad}.`))
    return yaz(t(`🏰 *${s.ad}* üssü: ${s.us.ad} (seviye ${s.seviye})\n💪 +${s.us.guc} güç  •  🛡️ baskında kasadan -%${s.us.koruma}\n🪙 Kalan coin: ${binlik(s.bakiye)}`, `🏰 *${s.ad}* base: ${s.us.ad} (level ${s.seviye})\n💪 +${s.us.guc} power  •  🛡️ -${s.us.koruma}% vault loss in raids\n🪙 Coins left: ${binlik(s.bakiye)}`))
  }
  const d = ceteDurumu({ chatJid, userJid })
  if (!d) return yaz(KAPALI)
  if (!d.cete) return yaz(CETESIZ)
  const simdiki = usBilgisi(d.us)
  return yaz([
    t(`🏰 *${d.cete.ad} üssü*: ${simdiki ? `${simdiki.ad} (seviye ${d.us})` : 'yok'}`, `🏰 *${d.cete.ad} base*: ${simdiki ? `${simdiki.ad} (level ${d.us})` : 'none'}`),
    '',
    ...US_SEVIYELERI.map((u) => `${u.seviye <= d.us ? '✅' : '▫️'} ${usSatiri(u, coinFiyatKatiOku(chatJid))}`),
    '',
    t('Her üye coinle yükseltebilir: `.çete üs yükselt`', 'Any member can upgrade with coins: `.gang base upgrade`'),
  ].join('\n'))
}

function durum({ yaz, chatJid, userJid }) {
  const s = ceteDurumu({ chatJid, userJid })
  if (!s) return yaz(KAPALI)

  const lines = []
  if (s.cete) {
    lines.push(
      `🏴 *${s.cete.ad}*`,
      t(`👑 Lider: ${mentionOf(s.cete.lider)}`, `👑 Leader: ${mentionOf(s.cete.lider)}`),
      t(`💼 Kasa: ${binlik(s.cete.kasa)} XP`, `💼 Vault: ${binlik(s.cete.kasa)} XP`),
      `👥 ${s.uyeler.map(mentionOf).join(' ')}`,
      s.silahlar.length ? `🔫 ${silahYaz(s.silahlar)}` : t('🔫 Cephanelik boş (`.sulymarket`)', '🔫 The armory is empty (`.sulymarket`)'),
      ...(s.bonus ? [t(`🥷 Üyelere soygunda +%${s.bonus} şans`, `🥷 Members get +${s.bonus}% robbery chance`)] : []),
      s.us ? `🏰 ${usBilgisi(s.us).ad}` : t('🏰 Üs yok (`.çete üs`)', '🏰 No base (`.gang base`)'),
      '',
    )
  }

  lines.push(t('🏆 *Haftalık çete sıralaması*', '🏆 *Weekly gang ranking*'), '')
  if (s.siralama.length) {
    lines.push(...s.siralama.map((c, i) => t(`${MADALYA[i] ?? `${i + 1}.`} ${c.ad} — ${binlik(c.puan)} puan, ${c.uye} üye, 💪 ${binlik(c.guc)}`, `${MADALYA[i] ?? `${i + 1}.`} ${c.ad} — ${binlik(c.puan)} points, ${c.uye} members, 💪 ${binlik(c.guc)}`)))
  } else {
    lines.push(t('Henüz çete yok.', 'No gangs yet.'))
  }
  if (!s.cete) lines.push('', t(`Kurmak ${binlik(s.ucret)} XP: \`.çete kur <ad>\`  •  \`.çete katıl <ad>\``, `Creating costs ${binlik(s.ucret)} XP: \`.gang create <name>\`  •  \`.gang join <name>\``))

  return yaz(lines.join('\n'), s.cete ? [...new Set([s.cete.lider, ...s.uyeler])] : [])
}

export default {
  name: 'çete',
  aliases: ['cete', 'gang'],
  en: 'gang',
  description: t('Çete kur, ortak kasa tut, haftalık sıralamada yarış', 'Form a gang, keep a shared vault, race in the weekly ranking'),
  usage: t('.çete  —  .çete üs [yükselt]  —  .çete kur <ad>  —  .çete katıl <ad>  —  .çete ayrıl  —  .çete yatır <miktar>  —  .çete çek <miktar>  —  .çete at @kişi  —  .çete bas <ad> [bomba]', '.gang  —  .gang base [upgrade]  —  .gang create <name>  —  .gang join <name>  —  .gang leave  —  .gang deposit <amount>  —  .gang withdraw <amount>  —  .gang kick @user  —  .gang raid <name> [bombs]'),
  details: t([
    `Kurmak coin kurunun %1'idir, ödenen XP yanar. En çok ${AZAMI_UYE} üye, katılım serbesttir, lider istemediğini atar.`,
    `Kasaya yatırılan XP'den %${KASA_KESINTI_YUZDESI} kesilir. Kasadan yalnızca lider çeker, faiz işlemez.`,
    `Sıralama üyelerin \`.sezon\` puanlarının toplamıdır. Haftanın birincisi kasaya kurla büyüyen bir ödül alır (kur 2,3 milyonken ${binlik(oyunOlcegi(CETE_SEZON_ODULU, REFERANS_KUR))} XP).`,
    `Silah \`.sulymarket\`'ten alınır, çetede kalır. Güç = üye başı 5 + silahlar. Silahlı çetenin üyeleri soygunda daha şanslıdır.`,
    `\`.çete bas Kara Kediler 2\` (lider): 2 bombayla baskın. Kazanan rakip kasanın %${GANIMET_YUZDESI}'sini alır, kaybeden silahlarının yaklaşık %${KAYBEDEN_KAYIP_YUZDESI}'ini yitirir. 6 saatte bir, basılan çete 12 saat korunur.`,
    'Lider ayrılırsa en eski üye lider olur, son üye ayrılırsa kasa ona kalır.',
    `*Üs:* \`.çete üs\` seviyeleri gösterir, \`.çete üs yükselt\` coinle bir seviye çıkarır (her üye ödeyebilir, coin yanar). ${US_SEVIYELERI.map((u) => `${u.seviye}. ${binlik(u.fiyat)} coin`).join(', ')}. Güç baskında saldırıya ve savunmaya eklenir, savunan üs kasasından alınan payı düşürür.`,
  ], [
    `Creating one costs 1% of the coin rate, the XP paid is burned. At most ${AZAMI_UYE} members, anyone can join, the leader kicks whoever they don't want.`,
    `${KASA_KESINTI_YUZDESI}% is taken from XP deposited to the vault. Only the leader withdraws, no interest.`,
    `The ranking is the sum of members' \`.season\` points. The week's winner gets a reward into the vault that grows with the rate (${binlik(oyunOlcegi(CETE_SEZON_ODULU, REFERANS_KUR))} XP at a 2.3 million rate).`,
    `Weapons are bought in \`.sulymarket\` and stay with the gang. Power = 5 per member + weapons. Members of an armed gang are luckier at robbery.`,
    `\`.gang raid Black Cats 2\` (leader): a raid with 2 bombs. The winner takes ${GANIMET_YUZDESI}% of the rival vault, the loser loses about ${KAYBEDEN_KAYIP_YUZDESI}% of their weapons. Once every 6 hours, a raided gang is protected for 12 hours.`,
    'If the leader leaves, the oldest member becomes leader; if the last member leaves, the vault goes to them.',
    `*Base:* \`.gang base\` shows the levels, \`.gang base upgrade\` raises it one level with coins (any member can pay, the coins burn). ${US_SEVIYELERI.map((u) => `${u.seviye}. ${binlik(u.fiyat)} coins`).join(', ')}. Power is added in raids for both attack and defense, a defending base lowers the share taken from its vault.`,
  ]),
  category: 'toplum',
  ownerOnly: false,

  async execute({ sock, msg, args, text, from, sender, parsed }) {
    const yaz = (metin, mentions = []) => sock.sendMessage(from, { text: metin, mentions }, { quoted: msg })

    try {
      const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
      if (!metadata) return

      const islem = { create: 'kur', join: 'katıl', leave: 'ayrıl', raid: 'bas', kick: 'at', deposit: 'yatır', withdraw: 'çek' }[trLower(args[0] || '')] ?? trLower(args[0] || '')
      const ortak = { yaz, chatJid: from, userJid: sender }
      const adMetni = text.slice((args[0] || '').length)
      const miktar = Number(args[1])

      if (islem === 'kur') return await kur({ ...ortak, adMetni })
      if (['katıl', 'katil'].includes(islem)) return await katil({ ...ortak, adMetni })
      if (['ayrıl', 'ayril'].includes(islem)) return await ayril(ortak)
      if (['bas', 'baskın', 'baskin', 'savaş', 'savas'].includes(islem)) return await baskin({ ...ortak, adMetni })
      if (islem === 'at') return await at({ ...ortak, parsed, metadata })
      if (['üs', 'us', 'base', 'üss'].includes(islem)) return await us({ ...ortak, alt: trLower(args[1] || '') })

      if (['yatır', 'yatir', 'çek', 'cek'].includes(islem)) {
        if (!tutarGecerli(miktar) || miktar < 1) return await yaz(t(`Kullanım: \`.çete ${islem} <miktar>\``, `Usage: \`.gang ${['yatır', 'yatir'].includes(islem) ? 'deposit' : 'withdraw'} <amount>\``))
        return await (['yatır', 'yatir'].includes(islem) ? yatir : cek)({ ...ortak, miktar })
      }

      await durum(ortak)
    } catch (err) {
      logger.error({ err, from }, t('.çete başarısız', '.çete failed'))
      await yaz(t('🏴 Bir şeyler ters gitti.', '🏴 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.çete hata mesajı gönderilemedi', '.çete could not send error message')),
      )
    }
  },
}
