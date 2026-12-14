import { binlik } from '../lib/sayi.js'
import { requireGroup } from '../lib/group.js'
import { carkCevir, ODULLER } from '../lib/cark.js'
import { carkDurumu, carkOyna, seviye } from '../lib/stats.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'
import { ayarDeger } from '../lib/ayarlar.js'

const EKSTRA_KELIMELERI = new Set(['ekstra', 'extra', 'al', 'satınal', 'satinal', 'buy'])
const DURUM_KELIMELERI = new Set(['durum', 'hak', 'kalan', 'status', 'info'])

/** 3_660_000 → "1 sa 1 dk"; bir dakikanın altı da "1 dk" görünür. */
export function sureYaz(ms) {
  const dakika = Math.max(1, Math.ceil(ms / 60_000))
  const saat = Math.floor(dakika / 60)
  return saat ? t(`${saat} sa ${dakika % 60} dk`, `${saat} h ${dakika % 60} min`) : t(`${dakika} dk`, `${dakika} min`)
}

function bonusSatiri(bonus, now) {
  return t(`🚀 Aktif bonus: oyunlardan ${(100 + bonus.yuzde) / 100} kat XP (${sureYaz(bonus.bitis - now)} kaldı)`, `🚀 Active bonus: ${(100 + bonus.yuzde) / 100}x game XP (${sureYaz(bonus.bitis - now)} left)`)
}

function hakSatiri({ kalan, yenilenme }, now) {
  const satir = t(`🎟️ Kalan hak: ${kalan}`, `🎟️ Spins left: ${kalan}`)
  return yenilenme ? `${satir} (${t('yenilenmesine', 'refills in')} ${sureYaz(yenilenme - now)})` : satir
}

function ekstraSatiri({ ekstraKalan, ekstraFiyat }) {
  const satir = t(`💸 Bugün kalan ekstra: ${Math.max(0, ekstraKalan)}/${ayarDeger('carkEkstraGunluk')}`, `💸 Extra spins left today: ${Math.max(0, ekstraKalan)}/${ayarDeger('carkEkstraGunluk')}`)
  return ekstraFiyat ? `${satir} (${binlik(ekstraFiyat)} XP)` : satir
}

export default {
  name: 'çark',
  en: 'wheel',
  aliases: ['cark', 'spin'],
  description: t('Şans çarkı: XP ya da 1 saatlik oyun XP bonusu kazandırır', 'Wheel of fortune: wins XP or a 1-hour game XP bonus'),
  usage: t('.çark  —  .çark ekstra  —  .çark durum', '.wheel  —  .wheel extra  —  .wheel status'),
  get details() {
    return t([
    `24 saatte ${ayarDeger('carkUcretsiz')} ücretsiz hakkın var; süre o turdaki ilk çevirmenle başlar.`,
    `Hakkın bitince \`.çark ekstra\` kurla artan bir ücretle bir kez daha çevirir, günde en çok ${ayarDeger('carkEkstraGunluk')} kez.`,
    '`.çark durum` kalan hakkını ve aktif bonusunu gösterir.',
    'Ödüller: XP (oyun ödülleri gibi kurla büyür, güncel tutarlar `.çark durum`\'da), 3/5/10 kat oyun bonusu ya da boş.',
    'Bonus yalnızca oyun XP\'sine işler (.kelime, .kimim, .quiz, .düello, .emoji, .adamasmaca).',
    'Bonus varken yenisi çıkarsa güçlü olan kalır, süre 1 saate döner. Hak ve bonus her grupta ayrıdır.',
  ], [
    `You get ${ayarDeger('carkUcretsiz')} free spins every 24 hours; the timer starts with that round's first spin.`,
    `When they run out, \`.wheel extra\` spins again for a fee that grows with the coin rate, at most ${ayarDeger('carkEkstraGunluk')} times a day.`,
    '`.wheel status` shows your spins left and active bonus.',
    'Prizes: XP (grows with the coin rate like game rewards, current amounts in `.wheel status`), a 3/5/10x game bonus, or nothing.',
    'The bonus only applies to game XP (.word, .whoami, .quiz, .duel, .emoji, .hangman).',
    'If a new bonus comes while one is active, the stronger one stays and the timer resets to 1 hour. Spins and bonuses are per group.',
  ])
  },
  category: 'kumar',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const secim = trLower(args[0] || '')
      const kisi = { chatJid: from, userJid: sender }
      const now = Date.now()

      if (DURUM_KELIMELERI.has(secim)) {
        const durum = carkDurumu(kisi)
        if (!durum) return await yaz(t('🎡 Çark şu an kapalı, sonra dene.', '🎡 The wheel is closed right now, try later.'))

        const lines = [hakSatiri(durum, now), ekstraSatiri(durum)]
        if (durum.bonus) lines.push(bonusSatiri(durum.bonus, now))
        lines.push('', t('🎯 Dilimler (bugünkü kurla):', '🎯 Slices (at today\'s rate):'))
        ODULLER.forEach((o, i) => lines.push(`• ${durum.dilimler[i].etiket}  %${o.agirlik}`))
        return await yaz(lines.join('\n'))
      }

      // Yanlış yazım XP harcatmasın ya da hak yakmasın.
      if (secim && !EKSTRA_KELIMELERI.has(secim)) {
        return await yaz(t('🎡 Kullanım: `.çark`, `.çark ekstra` ya da `.çark durum`', '🎡 Usage: `.wheel`, `.wheel extra` or `.wheel status`'))
      }

      const s = carkOyna({ ...kisi, ekstra: Boolean(secim), cevir: carkCevir, now })
      if (!s) return await yaz(t('🎡 Çark şu an kapalı, sonra dene.', '🎡 The wheel is closed right now, try later.'))

      if (s.hakYok) {
        return await yaz([
          t(`🎡 Ücretsiz hakkın bitti. Yenilenmesine ${sureYaz(s.yenilenme - now)} var.`, `🎡 No free spins left. They refill in ${sureYaz(s.yenilenme - now)}.`),
          s.ekstraKalan > 0
            ? t(`💸 Beklemek istemezsen \`.çark ekstra\` (${binlik(s.ekstraFiyat)} XP, bugün ${s.ekstraKalan} hak).`, `💸 Don't want to wait? \`.wheel extra\` (${binlik(s.ekstraFiyat)} XP, ${s.ekstraKalan} left today).`)
            : t('💸 Bugünkü ekstra haklarını da kullandın.', '💸 You also used today\'s extra spins.'),
        ].join('\n'))
      }
      if (s.ekstraBitti) return await yaz(t(`🎡 Günde en çok ${ayarDeger('carkEkstraGunluk')} ekstra çevirme alınır, yarın tekrar dene.`, `🎡 At most ${ayarDeger('carkEkstraGunluk')} extra spins a day, try again tomorrow.`))
      if (s.yetersiz) return await yaz(t(`🎡 Ekstra çevirme ${binlik(s.ekstraFiyat)} XP. Senin XP'n: ${binlik(s.xp)}`, `🎡 An extra spin costs ${binlik(s.ekstraFiyat)} XP. You have: ${binlik(s.xp)}`))

      const lines = [t('🎡 Çark döndü…', '🎡 The wheel spins…'), `*${s.etiket}*`, '']
      if (s.ucret) lines.push(`💸 ${t('Ücret', 'Fee')}: ${binlik(s.ucret)} XP`)
      if (s.xp !== s.once) lines.push(`💰 XP: ${binlik(s.once)} → ${binlik(s.xp)}`)
      if (s.bonus) lines.push(bonusSatiri(s.bonus, now))
      lines.push(hakSatiri(s, now))
      if (s.ucret) lines.push(ekstraSatiri(s))

      const yeni = seviye(s.xp)
      if (yeni > seviye(s.once)) lines.push(t(`🆙 Seviye ${yeni} oldun!`, `🆙 You reached level ${yeni}!`))

      await yaz(lines.join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('.çark başarısız', '.çark failed'))
      await yaz(t('🎡 Bir şeyler ters gitti.', '🎡 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.çark hata mesajı gönderilemedi', '.çark could not send error message')),
      )
    }
  },
}
