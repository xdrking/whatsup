import { sansliMi } from '../lib/sahipSans.js'
import { requireGroup } from '../lib/group.js'
import { argumanlariAyir, kumarEngeli, MIN_BAHIS, MIN_KUMAR_BAKIYESI, miktarCoz } from '../lib/kumar.js'
import { getStats, kumarYasagi } from '../lib/stats.js'
import { getGame } from '../games/gameManager.js'
import { penaltiCarpani, start, SUT } from '../games/penalti.js'
import { t } from '../lib/dil.js'

const oranlar = [1, 2, 3, 5, SUT].map((n) => t(`${n} gol ${penaltiCarpani(n)}x`, `${n} goal${n > 1 ? 's' : ''} ${penaltiCarpani(n)}x`)).join(', ')

export default {
  name: 'penaltı',
  en: 'penalty',
  aliases: ['penalti', 'penalties'],
  description: t('Köşeni seç, kaleciyi geç, her golde çarpan büyür', 'Pick your spot, beat the keeper, the multiplier grows with every goal'),
  usage: t('.penaltı <miktar|hepsi|yarısı>', '.penalty <amount|all|half>'),
  details: t([
    '⚽ *Nasıl oynanır*',
    '1. `.penaltı <miktar>` yaz, top penaltı noktasına konur.',
    '2. Botun mesajını yanıtlayarak `sol`, `orta` ya da `sağ` yaz.',
    '3. Kaleci başka köşeye yatarsa gol, çarpan büyür. Aynı köşeye yatarsa kurtarır, bahis yanar.',
    '4. İstediğin an `çek` yaz, kazancı al.',
    `📊 ${oranlar}`,
    `Yalnızca başlatan oynar. Süre 3 dk, dolarsa kazanç otomatik çekilir. En az ${MIN_BAHIS} XP basılır, cüzdanda en az ${MIN_KUMAR_BAKIYESI} XP olmalı. Grupta aynı anda tek oyun.`,
  ], [
    '⚽ *How to play*',
    '1. Type `.penalty <amount>` and the ball goes on the spot.',
    '2. Reply to the bot\'s message with `left`, `middle` or `right`.',
    '3. If the keeper dives elsewhere it\'s a goal and the multiplier grows. If the keeper picks the same spot it\'s saved and the bet is gone.',
    '4. Type `cash` any time to take the winnings.',
    `📊 ${oranlar}`,
    `Only the starter plays. Time limit 3 min, then winnings are cashed out automatically. Minimum bet ${MIN_BAHIS} XP, and you need at least ${MIN_KUMAR_BAKIYESI} XP in your wallet. One game per group at a time.`,
  ]),
  category: 'kumar',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })
    if (getGame(from)) return yaz(t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.'))

    const { xp } = getStats(from, sender)
    const engel = kumarEngeli(xp, kumarYasagi(from, sender))
    if (engel) return yaz(`⚽ ${engel}`)
    const cozum = miktarCoz(argumanlariAyir(args).miktar, xp)
    if (cozum.hata) return yaz(`⚽ ${cozum.hata}`)
    await start({ sock, msg, from, sender, sansli: sansliMi(sender, parsed.senderPn), miktar: cozum.miktar })
  },
}
