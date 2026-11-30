import { binlik } from '../lib/sayi.js'
import { randomInt } from 'node:crypto'
import { requireGroup } from '../lib/group.js'
import { kumarEngeli, MIN_BAHIS, miktarCoz } from '../lib/kumar.js'
import { getStats, kumarYasagi, piyangoBilet, piyangoBiletleri } from '../lib/stats.js'
import { mentionOf } from '../lib/target.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

/** Bilet yüzde kaç şans veriyor: yatırılan XP oranında. */
// randomInt en çok 2^48'e kadar sayı çeker; enflasyonda havuz 281 trilyonu geçince çekiliş hata verip
// "piyango kapalı" diyordu. Büyük havuzda 48 bitlik rastgele kesir havuzla çarpılır.
const RASTGELE_SINIR = 2 ** 48 - 1

export function agirlikliSec(biletler, rnd = randomInt) {
  const toplam = biletler.reduce((top, b) => top + b.xp, 0)
  let r = toplam <= RASTGELE_SINIR ? rnd(toplam) : Math.floor((rnd(RASTGELE_SINIR) / RASTGELE_SINIR) * toplam)
  for (const b of biletler) {
    if (r < b.xp) return b.user_jid
    r -= b.xp
  }
  return biletler[0].user_jid
}

export default {
  name: 'piyango',
  aliases: ['lotto', 'bilet'],
  en: 'lottery',
  description: t('Ortak havuza XP yatır, çekilişte biri hepsini alır', 'Put XP into a shared pool, one person takes it all in the draw'),
  usage: t('.piyango <miktar|hepsi|yarısı>  —  .piyango (havuzu gösterir)', '.lottery <amount|all|half>  —  .lottery (shows the pool)'),
  details: t([
    'Yatırdığın XP oranında şansın olur: havuzun yarısı senin olursa şansın %50.',
    'Çekilişi bir grup admini ya da bot sahibi `.çekiliş` ile yapar, en az 2 kişi gerekir.',
    `Havuzun tamamı kazananındır. En az ${MIN_BAHIS} XP. Biletler iade edilmez.`,
  ], [
    'Your chance matches the XP you put in: own half the pool and your chance is 50%.',
    'A group admin or the bot owner runs the draw with `.draw`, at least 2 people are needed.',
    `The winner takes the whole pool. At least ${MIN_BAHIS} XP. Tickets are not refunded.`,
  ]),
  category: 'kumar',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      if (args[0]) {
        const { xp } = getStats(from, sender)
        const engel = kumarEngeli(xp, kumarYasagi(from, sender))
        if (engel) return await yaz(`🎫 ${engel}`)

        const cozum = miktarCoz(args[0], xp)
        if (cozum.hata) return await yaz(`🎫 ${cozum.hata}`)

        const s = piyangoBilet({ chatJid: from, userJid: sender, miktar: cozum.miktar })
        if (!s) return await yaz(t('🎫 Piyango şu an kapalı, sonra dene.', '🎫 The lottery is closed right now, try later.'))
        if (s.yetersiz) return await yaz(t(`🎫 O kadar XP'n yok. Senin XP'n: ${binlik(s.xp)}`, `🎫 You don\'t have that much XP. You have: ${binlik(s.xp)}`))
      }

      const biletler = piyangoBiletleri(from)
      if (!biletler.length) return await yaz(t('🎫 Havuz boş. `.piyango 50` ile ilk bileti al.', '🎫 The pool is empty. Buy the first ticket with `.lottery 50`.'))

      const havuz = biletler.reduce((t, b) => t + b.xp, 0)
      const yuzde = (xp) => Math.round((xp / havuz) * 100)
      await yaz(
        [
          t(`🎫 *PİYANGO*  •  Havuz: *${binlik(havuz)} XP*`, `🎫 *LOTTERY*  •  Pool: *${binlik(havuz)} XP*`),
          '',
          ...biletler.map((b) => t(`${mentionOf(b.user_jid)} — ${binlik(b.xp)} XP (%${yuzde(b.xp)})`, `${mentionOf(b.user_jid)} — ${binlik(b.xp)} XP (${yuzde(b.xp)}%)`)),
        ].join('\n'),
        biletler.map((b) => b.user_jid),
      )
    } catch (err) {
      logger.error({ err, from }, t('.piyango başarısız', '.piyango failed'))
      await yaz(t('🎫 Bir şeyler ters gitti.', '🎫 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.piyango hata mesajı gönderilemedi', '.piyango could not send error message')),
      )
    }
  },
}
