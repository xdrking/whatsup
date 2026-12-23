import { ambargoMesaji } from '../lib/devlet.js'
import { requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import { BIRIM, sulyCoz, sulyYaz } from '../lib/kripto.js'
import { NADIRLIK, NFT_GERI_ALIM, NFT_KOMISYON, nftBul, NFTLER } from '../lib/nft.js'
import { nftGalerisi, nftHareketi, nftKarti } from '../lib/nftResim.js'
import { binlik } from '../lib/sayi.js'
import { botGonderisi } from '../lib/sosyal.js'
import { botHesabiMi, nftAl, nftBoz, nftIlan, nftListesi, nftVer, sulyMarketKati } from '../lib/stats.js'
import { katliFiyat } from '../lib/sulymarket.js'
import { displayName, resolveTargets } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

const KAPALI = t('🖼️ Galeri şu an kapalı, sonra dene.', '🖼️ The gallery is closed right now, try later.')
const SENIN_DEGIL = t('🖼️ Bu NFT senin değil.', '🖼️ This NFT is not yours.')
const BORCLU = t('💳 Kredi borcun ya da eksi cüzdanın varken NFT alıp veremezsin.', '💳 You can\'t trade NFTs with a loan or a negative wallet.')

/** `.nft sat 7 0.5` → "0.5". Ham metinden okunur: handler "0.001"i binlik sanıp 1 yapardı. */
export const fiyatMetni = (text) => String(text || '').trim().split(/\s+/)[2] ?? ''

function sinifSatiri(sinif, satilan, kat) {
  const hepsi = NFTLER.filter((n) => n.sinif === sinif)
  const bos = hepsi.filter((n) => !satilan.has(n.no)).length
  return t(`${NADIRLIK[sinif].ad} — ${binlik(katliFiyat(NADIRLIK[sinif].fiyat, kat))} Suly  (${bos}/${hepsi.length} sahipsiz)`, `${NADIRLIK[sinif].ad} — ${binlik(katliFiyat(NADIRLIK[sinif].fiyat, kat))} Suly  (${bos}/${hepsi.length} unowned)`)
}

async function galeri({ sock, msg, from, sender }) {
  const liste = nftListesi(from)
  const kat = sulyMarketKati({ chatJid: from })
  const satilan = new Set(liste.map((r) => r.no))
  const benim = liste.filter((r) => r.user_jid === sender)
  const ilanlar = liste.filter((r) => r.fiyat)

  const caption = [
    t('🖼️ *Suly Mahlukatı*  —  her birinden dünyada tek tane', '🖼️ *Suly Creatures*  —  only one of each in the world'),
    '',
    ...Object.keys(NADIRLIK).map((s) => sinifSatiri(s, satilan, kat)),
    ...(ilanlar.length
      ? ['', t('*Satılık*', '*For sale*'), ...ilanlar.map((r) => `#${r.no} ${nftBul(r.no)?.ad} — ${sulyYaz(r.fiyat)} Suly (${displayName(r.user_jid)})`)]
      : []),
    ...(benim.length ? ['', t(`*Seninkiler*: ${benim.map((r) => `#${r.no} ${nftBul(r.no)?.ad}`).join(', ')}`, `*Yours*: ${benim.map((r) => `#${r.no} ${nftBul(r.no)?.ad}`).join(', ')}`)] : []),
    '',
    t('`.nft 7` göster  •  `.nft al 7`  •  `.nft sat 7 12,5`  •  `.nft iptal 7`  •  `.nft ver @kişi 7`  •  `.nft boz 7`', '`.nft 7` show  •  `.nft buy 7`  •  `.nft sell 7 12.5`  •  `.nft cancel 7`  •  `.nft give @user 7`  •  `.nft burn 7`'),
  ].join('\n')
  await sock.sendMessage(from, { image: await nftGalerisi(satilan), caption }, { quoted: msg })
}

async function goster({ sock, msg, from, nft }) {
  const satir = nftListesi(from).find((r) => r.no === nft.no)
  const durum = !satir
    ? t(`Sahipsiz, ${binlik(katliFiyat(nft.fiyat, sulyMarketKati({ chatJid: from })))} Suly: \`.nft al ${nft.no}\``, `Unowned, ${binlik(katliFiyat(nft.fiyat, sulyMarketKati({ chatJid: from })))} Suly: \`.nft buy ${nft.no}\``)
    : t(`Sahibi: ${displayName(satir.user_jid)}${satir.fiyat ? `\nSatılık: ${sulyYaz(satir.fiyat)} Suly, \`.nft al ${nft.no}\`` : ''}`, `Owner: ${displayName(satir.user_jid)}${satir.fiyat ? `\nFor sale: ${sulyYaz(satir.fiyat)} Suly, \`.nft buy ${nft.no}\`` : ''}`)
  await sock.sendMessage(from, {
    ...(nft.hareketli ? { video: await nftHareketi(nft, 'mp4'), gifPlayback: true } : { image: await nftKarti(nft) }),
    caption: `🖼️ *${nft.ad}* #${nft.no}  ${NADIRLIK[nft.sinif].ad}\n${nft.not ? `_${nft.not}_\n` : ''}${durum}`,
  }, { quoted: msg })
}

async function al({ sock, msg, from, sender, nft, yaz }) {
  const s = nftAl({ chatJid: from, userJid: sender, no: nft.no })
  if (!s) return yaz(KAPALI)
  if (s.senin) return yaz(t('🖼️ Bu zaten senin.', '🖼️ This is already yours.'))
  if (s.satilikDegil) return yaz(t(`🖼️ ${displayName(s.satilikDegil)} bunu satmıyor.`, `🖼️ ${displayName(s.satilikDegil)} isn\'t selling it.`))
  if (s.borclu) return yaz(BORCLU)
  if (s.ambargo) return yaz(ambargoMesaji(s.ambargo))
  if (s.saticiEngelli) return yaz(t('🖼️ Satıcı borçlu ya da ambargoda, satış yapılamıyor.', '🖼️ The seller is in debt or under embargo, the sale can\'t go through.'))
  if (s.yetersiz) return yaz(t(`🖼️ ${sulyYaz(s.fiyat)} Suly gerekiyor, sende ${sulyYaz(s.birim)} var.`, `🖼️ You need ${sulyYaz(s.fiyat)} Suly, you have ${sulyYaz(s.birim)}.`))

  if (nft.sinif !== 'siradan') botGonderisi(from, t(`🖼️ ${displayName(sender)}, ${nft.ad} (#${nft.no}) NFT'sini ${sulyYaz(s.fiyat)} Suly'ye aldı.`, `🖼️ ${displayName(sender)} bought the ${nft.ad} (#${nft.no}) NFT for ${sulyYaz(s.fiyat)} Suly.`))
  await sock.sendMessage(from, {
    image: await nftKarti(nft),
    caption: t(`🖼️ *${nft.ad}* #${nft.no} artık senin!\n💸 ${sulyYaz(s.fiyat)} Suly${s.satici ? ` (${displayName(s.satici)} sattı)` : ''}  •  🟠 Kalan: ${sulyYaz(s.birim)}`, `🖼️ *${nft.ad}* #${nft.no} is yours now!\n💸 ${sulyYaz(s.fiyat)} Suly${s.satici ? ` (sold by ${displayName(s.satici)})` : ''}  •  🟠 Left: ${sulyYaz(s.birim)}`),
  }, { quoted: msg })
}

export default {
  name: 'nft',
  aliases: ['mahluk'],
  en: 'nft',
  description: t('Suly ile tekil piksel NFT al, sat, koleksiyon yap', 'Buy, sell and collect unique pixel NFTs with Suly'),
  usage: t('.nft  —  .nft <no>  —  .nft al <no>  —  .nft sat <no> <suly>  —  .nft iptal <no>  —  .nft ver @kişi <no>  —  .nft boz <no>', '.nft  —  .nft <no>  —  .nft buy <no>  —  .nft sell <no> <suly>  —  .nft cancel <no>  —  .nft give @user <no>  —  .nft burn <no>'),
  details: t([
    `${NFTLER.length} mahluk var, grupta her birinin tek sahibi olur. Sahipsiz olan liste fiyatından alınır, ödenen Suly yanar.`,
    `\`.nft sat 7 12,5\` ilana koyar; alan olursa Suly sana geçer, %${NFT_KOMISYON} komisyon yanar. Fiyatı sen belirlersin.`,
    `\`.nft boz 7\` market liste fiyatının %${NFT_GERI_ALIM}'sine geri alır, mahluk yeniden satışa çıkar.`,
    'Kara şapka, elit ve zero-day hacker NFT de çalabilir. Borçlu ya da ambargolu kişi üyelerle NFT alıp veremez.',
  ], [
    `There are ${NFTLER.length} creatures, each has a single owner in the group. Unowned ones are bought at list price, the Suly paid is burned.`,
    `\`.nft sell 7 12.5\` lists it; if someone buys, the Suly goes to you and a ${NFT_KOMISYON}% fee is burned. You set the price.`,
    `\`.nft burn 7\` sells it back for ${NFT_GERI_ALIM}% of the market list price, the creature goes back on sale.`,
    'Black hat, elite and zero-day hackers can steal NFTs too. Someone in debt or under embargo can\'t trade NFTs with members.',
  ]),
  category: 'ekonomi',
  cooldown: 8,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, text, parsed }) {
    const yaz = (metin) => sock.sendMessage(from, { text: metin }, { quoted: msg })

    try {
      const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
      if (!metadata) return

      const islem = { buy: 'al', sell: 'sat', cancel: 'iptal', give: 'ver', burn: 'boz' }[trLower(args[0] || '')] ?? trLower(args[0] || '')
      if (!islem) return await galeri({ sock, msg, from, sender })

      const dogrudan = /^#?\d+$/.test(islem) ? nftBul(islem.replace('#', '')) : null
      if (dogrudan) return await goster({ sock, msg, from, nft: dogrudan })

      // Numara kısa sayıdır: etiket yerine elle yazılmış telefon numara sanılmasın.
      const noHam = args.slice(1).find((a) => /^#?\d{1,3}$/.test(a))
      const nft = noHam ? nftBul(noHam.replace('#', '')) : null
      if (!nft) return await yaz(t(`🖼️ Numara yaz (1-${NFTLER.length}): \`.nft al 7\``, `🖼️ Write a number (1-${NFTLER.length}): \`.nft buy 7\``))
      const ortak = { chatJid: from, userJid: sender, no: nft.no }

      if (islem === 'al') return await al({ sock, msg, from, sender, nft, yaz })

      if (islem === 'sat' || islem === 'iptal') {
        const fiyat = islem === 'iptal' ? 0 : sulyCoz(fiyatMetni(text))
        if (fiyat === null) return await yaz(t('🖼️ Fiyat yaz: `.nft sat 7 12,5`', '🖼️ Write a price: `.nft sell 7 12.5`'))
        const s = nftIlan({ ...ortak, fiyat })
        if (!s) return await yaz(KAPALI)
        if (s.senDegil) return await yaz(SENIN_DEGIL)
        if (s.borclu) return await yaz(BORCLU)
        if (s.ambargo) return await yaz(ambargoMesaji(s.ambargo))
        return await yaz(fiyat ? t(`🏷️ *${nft.ad}* ${sulyYaz(fiyat)} Suly'ye satılık. Alan: \`.nft al ${nft.no}\``, `🏷️ *${nft.ad}* is for sale for ${sulyYaz(fiyat)} Suly. To buy: \`.nft buy ${nft.no}\``) : t('🏷️ İlan kaldırıldı.', '🏷️ Listing removed.'))
      }

      if (islem === 'ver') {
        const [hedefHam] = resolveTargets(parsed)
        const hedef = hedefHam && uyeKimligiBul(metadata, hedefHam)
        if (!hedef || hedef === sender) return await yaz(t('Kullanım: `.nft ver @kişi 7`', 'Usage: `.nft give @user 7`'))
        if (botHesabiMi(hedef)) return await yaz(t('🤖 Bota NFT verilmez.', '🤖 NFTs can\'t be given to the bot.'))
        const s = nftVer({ ...ortak, hedef })
        if (!s) return await yaz(KAPALI)
        if (s.senDegil) return await yaz(SENIN_DEGIL)
        if (s.borclu) return await yaz(BORCLU)
        if (s.ambargo) return await yaz(ambargoMesaji(s.ambargo))
        return await yaz(t(`🎁 *${nft.ad}* #${nft.no} ${displayName(hedef)} kişisine geçti.`, `🎁 *${nft.ad}* #${nft.no} went to ${displayName(hedef)}.`))
      }

      if (islem === 'boz') {
        const s = nftBoz(ortak)
        if (!s) return await yaz(KAPALI)
        if (s.senDegil) return await yaz(SENIN_DEGIL)
        return await yaz(t(`♻️ *${nft.ad}* markete döndü: +${sulyYaz(s.odeme)} Suly\n🟠 Suly: ${sulyYaz(s.birim)}`, `♻️ *${nft.ad}* went back to the market: +${sulyYaz(s.odeme)} Suly\n🟠 Suly: ${sulyYaz(s.birim)}`))
      }

      await yaz(t(`🖼️ Fiyatlar: ${Object.values(NADIRLIK).map((n) => `${n.ad} ${sulyYaz(n.fiyat * BIRIM)}`).join(', ')}\nKullanım: \`.nft\``, `🖼️ Prices: ${Object.values(NADIRLIK).map((n) => `${n.ad} ${sulyYaz(n.fiyat * BIRIM)}`).join(', ')}\nUsage: \`.nft\``))
    } catch (err) {
      logger.error({ err, from }, t('.nft başarısız', '.nft failed'))
      await yaz(t('🖼️ Bir şeyler ters gitti.', '🖼️ Something went wrong.')).catch((e) => logger.error({ err: e }, t('.nft hata mesajı gönderilemedi', '.nft could not send error message')))
    }
  },
}
