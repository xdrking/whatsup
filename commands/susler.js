import { requireGroup } from '../lib/group.js'
import { RENKLER, ROZETLER, susTuru } from '../lib/prestij.js'
import { binlik } from '../lib/sayi.js'
import { coinDurumu, coinFiyatKatiOku, susAl, susDurumu, susTak } from '../lib/stats.js'
import { katliCoin } from '../lib/coin.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

const KAPALI = t('🎨 Süs dükkânı şu an kapalı, sonra dene.', '🎨 The style shop is closed right now, try later.')
const KULLANIM = t('Kullanım: `.süs al renk altın`  •  `.süs al rozet taç`  •  `.süs tak renk safir`  •  `.süs çıkar rozet`', 'Usage: `.style buy color gold`  •  `.style buy badge crown`  •  `.style wear color sapphire`  •  `.style remove badge`')

export default {
  name: 'süs',
  aliases: ['süsler', 'stil'],
  en: 'style',
  description: t('Coinle panelde isim rengi ve rozet al', 'Buy a name color and badge for the panel with coins'),
  usage: t('.süs  —  .süs al renk|rozet <ad>  —  .süs tak renk|rozet <ad>  —  .süs çıkar renk|rozet', '.style  —  .style buy color|badge <name>  —  .style wear color|badge <name>  —  .style remove color|badge'),
  details: t([
    'Renk paneldeki sosyal bölümde adını boyar, rozet adının yanında görünür (`.profil`te de). Ödenen coin yanar.',
    'Alınan süs senin kalır, istediğin zaman `.süs tak` ile değiştirirsin; `.süs çıkar` takılı olanı çıkarır.',
    'Örnek: `.süs al rozet 👑` ya da `.süs al rozet taç`.',
  ], [
    'The color paints your name in the panel social section, the badge shows next to your name (also in `.profile`). Coins paid are burned.',
    'Bought styles stay yours, swap them any time with `.style wear`; `.style remove` takes off the worn one.',
    'Example: `.style buy badge 👑` or `.style buy badge crown`.',
  ]),
  category: 'ekonomi',
  cooldown: 3,
  ownerOnly: false,

  async execute({ sock, msg, args, from, sender, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })
    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return
      const islem = { buy: 'al', wear: 'tak', equip: 'tak', remove: 'çıkar' }[trLower(args[0] || '')] ?? trLower(args[0] || '')
      const tur = susTuru(args[1])
      const ad = args.slice(2).join(' ')

      if (islem === 'al') {
        if (!tur || !ad) return await yaz(KULLANIM)
        const s = susAl({ chatJid: from, userJid: sender, tur, ad })
        if (!s) return await yaz(KAPALI)
        if (s.yok) return await yaz(t('🎨 Böyle bir süs yok, liste için `.süs`.', '🎨 No such style, see `.style` for the list.'))
        if (s.zatenVar) return await yaz(t('🎨 Bu sende zaten var, takmak için `.süs tak`.', '🎨 You already own it, use `.style wear` to wear it.'))
        if (s.yetersiz) return await yaz(t(`🎨 ${binlik(s.fiyat)} coin gerekiyor. Senin coinin: ${binlik(s.bakiye)}`, `🎨 You need ${binlik(s.fiyat)} coins. You have: ${binlik(s.bakiye)}`))
        return await yaz(t(`🎨 *${s.oge.emoji ?? ''}${s.oge.emoji ? ' ' : ''}${s.oge.ad}* alındı ve takıldı.\n🪙 Kalan coin: ${binlik(s.bakiye)}`, `🎨 Bought and wearing *${s.oge.emoji ?? ''}${s.oge.emoji ? ' ' : ''}${s.oge.ad}*.\n🪙 Coins left: ${binlik(s.bakiye)}`))
      }

      if (islem === 'tak' || ['çıkar', 'cikar'].includes(islem)) {
        if (!tur || (islem === 'tak' && !ad)) return await yaz(KULLANIM)
        const s = susTak({ chatJid: from, userJid: sender, tur, ad: islem === 'tak' ? ad : '' })
        if (!s) return await yaz(KAPALI)
        if (s.yok) return await yaz(t('🎨 Böyle bir süs yok.', '🎨 No such style.'))
        if (s.sahipDegil) return await yaz(t('🎨 Bu süs sende yok, önce `.süs al`.', '🎨 You don\'t own that style, first `.style buy`.'))
        return await yaz(s.oge ? t(`🎨 ${s.oge.emoji ?? ''} ${s.oge.ad} takıldı.`, `🎨 Wearing ${s.oge.emoji ?? ''} ${s.oge.ad}.`) : t('🎨 Çıkarıldı.', '🎨 Removed.'))
      }

      const d = susDurumu(from, sender)
      const kat = coinFiyatKatiOku(from)
      const isaret = (liste, kod, secili) => (kod === secili ? '✅' : liste.includes(kod) ? '☑️' : '▫️')
      return await yaz([
        t('🎨 *Süs dükkânı*', '🎨 *Style shop*'),
        '',
        t('*İsim renkleri* (panelde adın)', '*Name colors* (your name in the panel)'),
        ...RENKLER.map((r) => `${isaret(d.renkler, r.kod, d.renk)} ${r.ad} — ${binlik(katliCoin(r.fiyat, kat))} ${t('coin', 'coins')}`),
        '',
        t('*Rozetler*', '*Badges*'),
        ...ROZETLER.map((r) => `${isaret(d.rozetler, r.kod, d.rozet)} ${r.emoji} ${r.ad} — ${binlik(katliCoin(r.fiyat, kat))} ${t('coin', 'coins')}`),
        '',
        t(`✅ takılı  ☑️ sende  •  🪙 Coinin: ${binlik(coinDurumu(from, sender).bakiye)}`, `✅ worn  ☑️ owned  •  🪙 Your coins: ${binlik(coinDurumu(from, sender).bakiye)}`),
        KULLANIM,
      ].join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('.süs başarısız', '.süs failed'))
      await yaz(t('🎨 Bir şeyler ters gitti.', '🎨 Something went wrong.')).catch((e) => logger.error({ err: e }, t('.süs hata mesajı gönderilemedi', '.süs could not send error message')))
    }
  },
}
