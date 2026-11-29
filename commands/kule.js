import { sansliMi } from '../lib/sahipSans.js'
import { requireGroup } from '../lib/group.js'
import { argumanlariAyir, degerAdi, kumarEngeli, MIN_BAHIS, MIN_KUMAR_BAKIYESI, miktarCoz } from '../lib/kumar.js'
import { getStats, kumarYasagi } from '../lib/stats.js'
import { getGame } from '../games/gameManager.js'
import { KAT, kuleCarpani, start, ZORLUK, zorlukCoz } from '../games/kule.js'
import { t } from '../lib/dil.js'

export default {
  name: 'kule',
  en: 'tower',
  aliases: ['ejderha', 'dragon', 'dragontower', 'dragontier'],
  description: t('Ejderha kulesine tırman, her katta yumurtayı bul', 'Climb the dragon tower, find the egg on every floor'),
  usage: t('.kule <miktar|hepsi|yarısı> [kolay|orta|zor]', '.tower <amount|all|half> [easy|medium|hard]'),
  details: t([
    '🐉 *Nasıl oynanır*',
    `1. \`.kule <miktar> <zorluk>\` yaz, ${KAT} katlı kule çıkar. En alt kattan başlarsın.`,
    '2. Botun mesajını yanıtlayarak o kattaki kutulardan birinin numarasını yaz.',
    '3. Altından 🥚 çıkarsa bir kat çıkarsın ve çarpan büyür. 🐉 çıkarsa bahis yanar.',
    '4. İstediğin an `çek` yaz, ulaştığın katın çarpanını al. Tepeye çıkarsan kendiliğinden çekilir.',
    'Kulenin yanındaki sayı o katın çarpanıdır.',
    '📊 *Zorluklar*',
    ...Object.entries(ZORLUK).map(
      ([ad, z]) => `${ad}: ${z.kutu} kutuda ${z.kutu - z.yumurta} ejderha  •  ${[1, 2, 3].map((k) => `${kuleCarpani(ad, k)}x`).join(', ')} … tepe ${kuleCarpani(ad, KAT)}x`,
    ),
    '📝 *Örnek*: `.kule 1000 kolay` → `2` 🥚 (1.28x) → `4` 🥚 (1.7x) → `çek` → 1.700 XP',
    'Zorluk yazılmazsa orta. Yalnızca başlatan oynar.',
    `Süre 3 dk, dolarsa kazanç otomatik çekilir. En az ${MIN_BAHIS} XP basılır, cüzdanda en az ${MIN_KUMAR_BAKIYESI} XP olmalı. Grupta aynı anda tek oyun.`,
  ], [
    '🐉 *How to play*',
    `1. Type \`.tower <amount> <difficulty>\`, a ${KAT}-floor tower appears. You start at the bottom.`,
    '2. Reply to the bot\'s message with the number of one of the boxes on that floor.',
    '3. 🥚 underneath and you climb a floor, the multiplier grows. 🐉 and the bet is gone.',
    '4. Type `cash` any time to take the multiplier of the floor you reached. Reaching the top cashes out automatically.',
    'The number next to the tower is that floor\'s multiplier.',
    '📊 *Difficulties*',
    ...Object.entries(ZORLUK).map(
      ([ad, z]) => `${degerAdi(ad)}: ${z.kutu - z.yumurta} dragon(s) in ${z.kutu} boxes  •  ${[1, 2, 3].map((k) => `${kuleCarpani(ad, k)}x`).join(', ')} … top ${kuleCarpani(ad, KAT)}x`,
    ),
    '📝 *Example*: `.tower 1000 easy` → `2` 🥚 (1.28x) → `4` 🥚 (1.7x) → `cash` → 1,700 XP',
    'Medium if no difficulty is given. Only the starter plays.',
    `Time limit 3 min, then winnings are cashed out automatically. Minimum bet ${MIN_BAHIS} XP, and you need at least ${MIN_KUMAR_BAKIYESI} XP in your wallet. One game per group at a time.`,
  ]),
  category: 'kumar',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })
    if (getGame(from)) return yaz(t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.'))

    const { miktar, secim } = argumanlariAyir(args)
    const zorluk = zorlukCoz(secim)
    if (!zorluk) return yaz(t('🐉 Zorluk `kolay`, `orta` ya da `zor` olmalı.', '🐉 Difficulty must be `easy`, `medium` or `hard`.'))

    const { xp } = getStats(from, sender)
    const engel = kumarEngeli(xp, kumarYasagi(from, sender))
    if (engel) return yaz(`🐉 ${engel}`)

    const cozum = miktarCoz(miktar, xp)
    if (cozum.hata) return yaz(`🐉 ${cozum.hata}`)

    await start({ sock, msg, from, sender, sansli: sansliMi(sender, parsed.senderPn), miktar: cozum.miktar, zorluk })
  },
}
