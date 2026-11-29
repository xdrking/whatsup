import { requireGroup } from '../lib/group.js'
import { binlik } from '../lib/sayi.js'
import { botHesabiMi, kumarKarnesi } from '../lib/stats.js'
import { degerAdi } from '../lib/kumar.js'
import { mentionOf, resolveTargets } from '../lib/target.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

// Bu oyunlarda kayıp başka oyuncuya gider, kasaya değil.
const OYUNCUYA_KARSI = new Set(['vs', 'piyango'])

const isaretli = (n) => `${n > 0 ? '+' : ''}${binlik(n)}`

export default {
  name: 'kumarkarnem',
  aliases: ['karnem', 'kumarkarne'],
  en: 'gamblestats',
  description: t('Kendi kumar geçmişin: oyun oyun kazanç, kayıp ve kasaya kaptırdığın', 'Your gambling history: winnings, losses and what you lost to the house, game by game'),
  usage: t('.kumarkarnem  —  .kumarkarnem @kişi', '.gamblestats  —  .gamblestats @user'),
  details: t([
    'Her oyunda net sonuç, oyun sayısı, en büyük vurgun ve en ağır kayıp yazılır.',
    'Oyun dökümü bu özellik eklendiğinden beri tutulur, eski oyunlar yalnızca toplamda görünür.',
  ], [
    'Each game shows the net result, number of games, the biggest win and the worst loss.',
    'The game breakdown is kept since this feature was added, older games only show in the total.',
  ]),
  category: 'kumar',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, args, parsed, isOwner }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const [jid] = resolveTargets(parsed, { args, limit: 1, includeSender: true })
      if (botHesabiMi(jid) && !isOwner) return await yaz(t('🤖 Kasanın karnesi gizli.', '🤖 The house\'s report is private.'))

      const { toplam, oyunlar } = kumarKarnesi(from, jid)
      if (!toplam?.games) return await yaz(t(`🎰 ${mentionOf(jid)} henüz kumar oynamadı.`, `🎰 ${mentionOf(jid)} hasn\'t gambled yet.`), [jid])

      const kasa = oyunlar.filter((o) => !OYUNCUYA_KARSI.has(o.oyun)).reduce((t, o) => t + o.lost - o.won, 0)
      const vurgun = oyunlar.reduce((en, o) => (o.en_buyuk > (en?.en_buyuk ?? 0) ? o : en), null)
      const darbe = oyunlar.reduce((en, o) => (o.en_kotu > (en?.en_kotu ?? 0) ? o : en), null)

      const lines = [
        t(`🎰 ${mentionOf(jid)} *kumar karnesi*`, `🎰 ${mentionOf(jid)} *gambling report*`),
        '',
        t(`📊 Net: *${isaretli(toplam.won - toplam.lost)} XP*  •  ${binlik(toplam.games)} oyun`, `📊 Net: *${isaretli(toplam.won - toplam.lost)} XP*  •  ${binlik(toplam.games)} games`),
        t(`✅ Kazanılan: ${binlik(toplam.won)} XP  •  ❌ Kaybedilen: ${binlik(toplam.lost)} XP`, `✅ Won: ${binlik(toplam.won)} XP  •  ❌ Lost: ${binlik(toplam.lost)} XP`),
      ]

      if (oyunlar.length) {
        lines.push('', t('*Oyunlar*', '*Games*'), ...oyunlar.map((o) => t(`${o.won >= o.lost ? '🟢' : '🔴'} ${degerAdi(o.oyun)}: ${isaretli(o.won - o.lost)} XP (${binlik(o.games)} oyun)`, `${o.won >= o.lost ? '🟢' : '🔴'} ${degerAdi(o.oyun)}: ${isaretli(o.won - o.lost)} XP (${binlik(o.games)} games)`)))
        if (vurgun) lines.push('', t(`💰 En büyük vurgun: +${binlik(vurgun.en_buyuk)} XP (${degerAdi(vurgun.oyun)})`, `💰 Biggest win: +${binlik(vurgun.en_buyuk)} XP (${degerAdi(vurgun.oyun)})`))
        if (darbe) lines.push(t(`💀 En ağır kayıp: −${binlik(darbe.en_kotu)} XP (${degerAdi(darbe.oyun)})`, `💀 Worst loss: −${binlik(darbe.en_kotu)} XP (${degerAdi(darbe.oyun)})`))
        if (kasa > 0) lines.push(t(`🤖 Kasaya net kaptırılan: ${binlik(kasa)} XP`, `🤖 Net lost to the house: ${binlik(kasa)} XP`))
        else if (kasa < 0) lines.push(t(`🤖 Kasadan net kazanılan: ${binlik(-kasa)} XP`, `🤖 Net won from the house: ${binlik(-kasa)} XP`))
      } else {
        lines.push('', t('_Oyun dökümü yeni tutulmaya başladı, bundan sonraki oyunlar burada görünecek._', '_The game breakdown just started, future games will show here._'))
      }

      await yaz(lines.join('\n'), [jid])
    } catch (err) {
      logger.error({ err, from }, t('.kumarkarnem başarısız', '.kumarkarnem failed'))
      await yaz(t('❌ Bir şeyler ters gitti.', '❌ Something went wrong.')).catch((e) => logger.error({ err: e }, t('.kumarkarnem hata mesajı gönderilemedi', '.kumarkarnem could not send error message')))
    }
  },
}
