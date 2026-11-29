import { bankaBakiyesi, botHesabiMi, coinDurumu, getStats, mulkDurumu, marketDurumu, nftListesi, rebornYildizi, sampiyonlukSayisi, seviyeIlerlemesi, sosyalDurum } from '../lib/stats.js'
import { displayName, mentionOf, resolveTargets } from '../lib/target.js'
import { YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)

function cubuk(kazanilan, gereken) {
  const oran = gereken > 0 ? kazanilan / gereken : 0
  const dolu = Math.max(0, Math.min(10, Math.round(oran * 10)))
  return '█'.repeat(dolu) + '░'.repeat(10 - dolu)
}

export default {
  name: 'profil',
  aliases: ['profile', 'level', 'seviye'],
  description: 'Kullanıcının seviye ve XP profilini gösterir',
  usage: '.profil  —  .profil @kişi  —  bir mesajı yanıtlayarak .profil',
  details: [
    'Kendin için `.profil`; başkası için etiketle ya da mesajını yanıtla.',
    'XP: mesaj +1, sticker/ses +2 (30 sn\'de bir), `.günlük` 20-50, oyunlar +3/+5/+10.',
  ],
  category: 'istatistik',
  ownerOnly: false,

  async execute({ sock, msg, from, args, parsed, isOwner }) {
    const [jid] = resolveTargets(parsed, { args, limit: 1, includeSender: true })

    if (botHesabiMi(jid) && jid !== parsed.sender && !isOwner) {
      await sock.sendMessage(from, { text: '🤖 Botun hesabı gizli.' }, { quoted: msg })
      return
    }

    const veri = getStats(from, jid)
    const { level, kazanilan, gereken, sonraki } = seviyeIlerlemesi(veri.xp)

    // Hedef komutu yazan kişiyse pushName en taze addır; başkasıysa bilinen ad.
    const ad = jid === parsed.sender && parsed.pushName ? parsed.pushName : displayName(jid)

    const { unvan } = marketDurumu(from, jid)

    const banka = bankaBakiyesi(from, jid)
    const sampiyonluk = sampiyonlukSayisi(from, jid)
    const yildiz = rebornYildizi(from, jid)
    const coin = coinDurumu(from, jid).bakiye
    const mulkler = mulkDurumu({ chatJid: from, userJid: jid })
    const sosyal = sosyalDurum(from, jid)
    const nftler = nftListesi(from, jid)

    const lines = [
      `👤 *${ad}*  ${mentionOf(jid)}`,
      ...(unvan ? [unvan] : []),
      ...(sampiyonluk ? [`🏆 Sezon şampiyonu (${sampiyonluk} kez)`] : []),
      ...(yildiz ? [`⭐ Devir zengini${yildiz > 1 ? ` (${yildiz} kez)` : ''}`] : []),
      ...(sosyal.baskan ? ['🏛️ Merkez Bankası Başkanı'] : []),
      ...(sosyal.hapis ? ['🚔 Hapiste'] : []),
      `🏅 Seviye ${level}  •  ${sayi.format(veri.xp)} XP`,
      `${cubuk(kazanilan, gereken)}  ${sayi.format(kazanilan)}/${sayi.format(gereken)}`,
      `⬆️ Sonraki seviye: ${sayi.format(Math.max(0, sonraki - veri.xp))} XP kaldı`,
      ...(banka ? [`🏦 Bankada: ${sayi.format(banka)} XP`] : []),
      ...(coin ? [`🪙 Coin: ${sayi.format(coin)}`] : []),
      ...(mulkler.length ? [mulkler.map((m) => `${m.mulk.ad} x${m.adet}`).join('  •  ')] : []),
      ...(nftler.length ? [`🖼️ NFT: ${nftler.map((n) => `#${n.no}`).join(' ')}`] : []),
      ...(sosyal.meslek ? [sosyal.meslek.ad] : []),
      ...(sosyal.cete ? [`🏴 Çete: ${sosyal.cete}`] : []),
      ...(sosyal.es ? [`💍 Eşi: ${mentionOf(sosyal.es)}`] : []),
      '',
      `💬 ${sayi.format(veri.messages)} mesaj  •  😂 ${sayi.format(veri.stickers)} sticker` +
        `  •  🎤 ${sayi.format(veri.voices)} ses`,
    ]

    await sock.sendMessage(
      from,
      { text: lines.join('\n'), mentions: [jid, ...(sosyal.es ? [sosyal.es] : [])] },
      { quoted: msg },
    )
  },
}
