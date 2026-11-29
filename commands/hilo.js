import { sansliMi } from '../lib/sahipSans.js'
import { requireGroup } from '../lib/group.js'
import { kumarEngeli, MIN_BAHIS, MIN_KUMAR_BAKIYESI, miktarCoz } from '../lib/kumar.js'
import { getStats, kumarYasagi } from '../lib/stats.js'
import { getGame } from '../games/gameManager.js'
import { HILO_TAVAN, hiloCarpani, start } from '../games/hilo.js'
import { t } from '../lib/dil.js'

const goster = (c) => Math.floor(c * 100) / 100

export default {
  name: 'hilo',
  en: 'hilo',
  aliases: ['hi-lo', 'yüksekdüşük', 'yuksekdusuk', 'higherlower'],
  description: t('Sıradaki kart yüksek mi düşük mü — bildikçe çarpan büyür', 'Is the next card higher or lower — the multiplier grows as you guess right'),
  usage: t('.hilo <miktar|hepsi|yarısı>', '.hilo <amount|all|half>'),
  details: t([
    '🃏 *Nasıl oynanır*',
    '1. `.hilo <miktar>` yaz, bot bir kart açar.',
    '2. Botun mesajını yanıtlayarak sıradaki kartı tahmin et:',
    '   `yüksek` → gelecek kart aynı ya da büyük',
    '   `düşük` → gelecek kart aynı ya da küçük',
    '3. Bilirsen çarpan büyür ve yeni kartla devam edersin. Bilemezsen bahis yanar.',
    '4. İstediğin an `çek` yaz, o anki çarpanla kazancı al.',
    '⏭️ `geç`: kartı beğenmezsen çarpana dokunmadan yenisini aç.',
    '📊 *Çarpan*',
    `Bot her kartta iki seçeneğin çarpanını ve şansını yazar. Şansı az olan çok kazandırır: 3 kartında \`yüksek\` ${goster(hiloCarpani(3, 'yüksek'))}x, \`düşük\` ${goster(hiloCarpani(3, 'düşük'))}x.`,
    'Bildikçe çarpanlar çarpılır: önce 1.5x, sonra 2x bilirsen 3x olursun.',
    'Sıra: A en küçük, K en büyük. As\'ta `yüksek`, Papaz\'da `düşük` her zaman tuttuğu için oynanmaz.',
    '📝 *Örnek*: `.hilo 1000` → 4♠ açıldı → `yüksek` → 9♥ geldi ✅ → `çek`',
    `Yalnızca başlatan oynar. ${HILO_TAVAN}x\'te kazanç kendiliğinden çekilir.`,
    `Süre 3 dk, dolarsa kazanç otomatik çekilir. En az ${MIN_BAHIS} XP basılır, cüzdanda en az ${MIN_KUMAR_BAKIYESI} XP olmalı. Grupta aynı anda tek oyun.`,
  ], [
    '🃏 *How to play*',
    '1. Type `.hilo <amount>`, the bot turns over a card.',
    '2. Reply to the bot\'s message to guess the next card:',
    '   `higher` → the next card is the same or higher',
    '   `lower` → the next card is the same or lower',
    '3. Guess right and the multiplier grows, you go on with the new card. Guess wrong and the bet is gone.',
    '4. Type `cash` any time to take your winnings at the current multiplier.',
    '⏭️ `skip`: don\'t like the card? Turn a new one without touching the multiplier.',
    '📊 *Multiplier*',
    `For every card the bot shows both options with their multiplier and chance. The less likely one pays more: on a 3, \`higher\` ${goster(hiloCarpani(3, 'yüksek'))}x, \`lower\` ${goster(hiloCarpani(3, 'düşük'))}x.`,
    'Correct guesses multiply: 1.5x then a 2x guess makes 3x.',
    'Order: A is lowest, K is highest. `higher` on an Ace and `lower` on a King always win, so they are not allowed.',
    '📝 *Example*: `.hilo 1000` → 4♠ → `higher` → 9♥ ✅ → `cash`',
    `Only the starter plays. At ${HILO_TAVAN}x the winnings are cashed out automatically.`,
    `Time limit 3 min, then winnings are cashed out automatically. Minimum bet ${MIN_BAHIS} XP, and you need at least ${MIN_KUMAR_BAKIYESI} XP in your wallet. One game per group at a time.`,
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
    if (engel) return yaz(`🃏 ${engel}`)

    const cozum = miktarCoz(args[0], xp)
    if (cozum.hata) return yaz(`🃏 ${cozum.hata}`)

    await start({ sock, msg, from, sender, sansli: sansliMi(sender, parsed.senderPn), miktar: cozum.miktar })
  },
}
