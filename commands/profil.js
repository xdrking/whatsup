import { sakaAdi, siberDurum } from '../lib/stats.js'
import { korumaAdi, kalan } from '../lib/siberMetin.js'
import { bankaBakiyesi, botHesabiMi, coinDurumu, getStats, mulkDurumu, marketDurumu, nftListesi, rebornYildizi, rozetOku, sampiyonlukSayisi, seviyeIlerlemesi, sosyalDurum } from '../lib/stats.js'
import { displayName, mentionOf, resolveTargets } from '../lib/target.js'
import { t, YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)

function cubuk(kazanilan, gereken) {
  const oran = gereken > 0 ? kazanilan / gereken : 0
  const dolu = Math.max(0, Math.min(10, Math.round(oran * 10)))
  return '█'.repeat(dolu) + '░'.repeat(10 - dolu)
}

export default {
  name: 'profil',
  en: 'profile',
  aliases: ['level', 'seviye', 'rank'],
  description: t('Kullanıcının seviye ve XP profilini gösterir', 'Shows a user\'s level and XP profile'),
  usage: t('.profil  —  .profil @kişi  —  bir mesajı yanıtlayarak .profil', '.profile  —  .profile @someone  —  reply to a message with .profile'),
  details: t([
    'Kendin için `.profil`; başkası için etiketle ya da mesajını yanıtla.',
    'XP: mesaj +1, sticker/ses +2 (30 sn\'de bir); `.günlük`, `.görev`, `.çark` ve oyunlar kurla büyüyen ödül verir.',
  ], [
    '`.profile` for yourself; tag someone or reply to their message for others.',
    'XP: message +1, sticker/voice +2 (once per 30 s); `.daily`, `.quests`, `.wheel` and games give rewards that grow with the coin rate.',
  ]),
  category: 'istatistik',
  ownerOnly: false,

  async execute({ sock, msg, from, args, parsed, isOwner }) {
    const [jid] = resolveTargets(parsed, { args, limit: 1, includeSender: true })

    if (botHesabiMi(jid) && jid !== parsed.sender && !isOwner) {
      await sock.sendMessage(from, { text: t('🤖 Botun hesabı gizli.', '🤖 The bot\'s account is private.') }, { quoted: msg })
      return
    }

    const veri = getStats(from, jid)
    const { level, kazanilan, gereken, sonraki } = seviyeIlerlemesi(veri.xp)

    // Hedef komutu yazan kişiyse pushName en taze addır; başkasıysa bilinen ad.
    const ad = sakaAdi(from,jid) || (jid === parsed.sender && parsed.pushName ? parsed.pushName : displayName(jid))

    const { unvan } = marketDurumu(from, jid)

    const banka = bankaBakiyesi(from, jid)
    const sampiyonluk = sampiyonlukSayisi(from, jid)
    const yildiz = rebornYildizi(from, jid)
    const coin = coinDurumu(from, jid).bakiye
    const mulkler = mulkDurumu({ chatJid: from, userJid: jid })
    const sosyal = sosyalDurum(from, jid)
    const nftler = nftListesi(from, jid)

    const lines = [
      `👤 *${ad}*${rozetOku(from, jid) ? ` ${rozetOku(from, jid)}` : ''}  ${mentionOf(jid)}`,
      ...siberDurum({chatJid:from,userJid:jid}).koruma.filter(x=>x.kod!=='tuzakrapor').map(x=>korumaAdi(x.kod)+' · '+kalan(x.bitis)),
      ...(unvan ? [unvan] : []),
      ...(sampiyonluk ? [t(`🏆 Sezon şampiyonu (${sampiyonluk} kez)`, `🏆 Season champion (${sampiyonluk}x)`)] : []),
      ...(yildiz ? [`${t('⭐ Devir zengini', '⭐ Era tycoon')}${yildiz > 1 ? ` (${yildiz}${t(' kez', 'x')})` : ''}`] : []),
      ...(sosyal.baskan ? [t('🏛️ Merkez Bankası Başkanı', '🏛️ Central Bank President')] : []),
      ...(sosyal.hapis ? [t('🚔 Hapiste', '🚔 In jail')] : []),
      `🏅 ${t('Seviye', 'Level')} ${level}  •  ${sayi.format(veri.xp)} XP`,
      `${cubuk(kazanilan, gereken)}  ${sayi.format(kazanilan)}/${sayi.format(gereken)}`,
      t(`⬆️ Sonraki seviye: ${sayi.format(Math.max(0, sonraki - veri.xp))} XP kaldı`, `⬆️ Next level: ${sayi.format(Math.max(0, sonraki - veri.xp))} XP to go`),
      ...(banka ? [`🏦 ${t('Bankada', 'In the bank')}: ${sayi.format(banka)} XP`] : []),
      ...(coin ? [`🪙 Coin: ${sayi.format(coin)}`] : []),
      ...(mulkler.length ? [mulkler.map((m) => `${m.mulk.ad} x${m.adet}`).join('  •  ')] : []),
      ...(nftler.length ? [`🖼️ NFT: ${nftler.map((n) => `#${n.no}`).join(' ')}`] : []),
      ...(sosyal.meslek ? [sosyal.meslek.ad] : []),
      ...(sosyal.cete ? [`🏴 ${t('Çete', 'Gang')}: ${sosyal.cete}`] : []),
      ...(sosyal.es ? [`💍 ${t('Eşi', 'Spouse')}: ${mentionOf(sosyal.es)}`] : []),
      '',
      `💬 ${sayi.format(veri.messages)} ${t('mesaj', 'messages')}  •  😂 ${sayi.format(veri.stickers)} ${t('sticker', 'stickers')}` +
        `  •  🎤 ${sayi.format(veri.voices)} ${t('ses', 'voice notes')}`,
    ]

    await sock.sendMessage(
      from,
      { text: lines.join('\n'), mentions: [jid, ...(sosyal.es ? [sosyal.es] : [])] },
      { quoted: msg },
    )
  },
}
