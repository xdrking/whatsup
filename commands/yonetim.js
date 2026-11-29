import logger from '../lib/logger.js'
import { trLower } from '../lib/turkishWords.js'
import { KOD_MS, kodUret, ROLLER, rolCoz, yoneticiGuncelle, yoneticiListesi } from '../lib/yonetim.js'
import { t } from '../lib/dil.js'

const KULLANIM = [
  t('🛠️ *Yönetim paneli*', '🛠️ *Admin panel*'),
  '',
  t('`.yonetim kod` → kendi giriş kodun (👑 sahip)', '`.manage code` → your own login code (👑 owner)'),
  t('`.yonetim kod moderatör Ali` → Ali için moderatör kodu', '`.manage code moderator Ali` → a moderator code for Ali'),
  t('`.yonetim kod yönetici Ayşe` → Ayşe için yönetici kodu', '`.manage code admin Jane` → an admin code for Jane'),
  t('`.yonetim liste` → panele girebilenler', '`.manage list` → who can log in'),
  t('`.yonetim kapat Ali` → Ali\'nin erişimini kapatır', '`.manage close Ali` → revokes Ali\'s access'),
  '',
  t(`Kod tek kullanımlıktır, ${KOD_MS / 60_000} dakika geçerlidir. Panelde *Yönetim girişi*'ne yazılır.`, `A code is single-use and valid for ${KOD_MS / 60_000} minutes. Enter it on the panel under *Admin login*.`),
].join('\n')

export default {
  name: 'yonetim',
  aliases: ['yönetim'],
  en: 'manage',
  description: t('Bot sahibi: yönetim paneline giriş kodu verir', 'Bot owner: gives login codes for the admin panel'),
  usage: t('.yonetim kod [moderatör|yönetici] [ad]', '.manage code [moderator|admin] [name]'),
  category: 'araç',
  // Yalnızca sahip özelden kullanır; grupta yazılırsa iz bırakmadan düşer (bot sahibinin kararı).
  hidden: true,
  ownerOnly: true,
  cooldown: 0,
  details: KULLANIM.split('\n').filter(Boolean),

  async execute({ sock, msg, from, args, parsed }) {
    if (parsed.isGroup) {
      logger.info({ from }, t('.yonetim grupta yazıldı, yok sayıldı', '.yonetim typed in a group, ignored'))
      return
    }
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })
    try {
      const alt = { code: 'kod', list: 'liste', close: 'kapat', revoke: 'kapat' }[trLower(args[0] ?? '')] ?? trLower(args[0] ?? '')

      if (alt === 'kod') {
        const rol = args[1] ? rolCoz(args[1]) : 'sahip'
        const ad = args.slice(2).join(' ').trim().slice(0, 40)
        if (!rol) return await yaz(t('Rol `moderatör` ya da `yönetici` olmalı.\nÖrnek: `.yonetim kod moderatör Ali`', 'The role must be `moderator` or `admin`.\nExample: `.manage code moderator Ali`'))
        if (rol !== 'sahip' && !ad) return await yaz(t('Kime? Ad yaz: `.yonetim kod moderatör Ali`', 'For whom? Write a name: `.manage code moderator Ali`'))
        if (rol !== 'sahip' && trLower(ad) === 'sahip') return await yaz(t('Bu ad sahibe ayrılmış, başka bir ad yaz.', 'That name is reserved for the owner, pick another.'))
        const sonuc = kodUret(rol === 'sahip' ? {} : { rol, ad })
        if (!sonuc) return await yaz(t('❌ Kod üretilemedi, sonra dene.', '❌ The code could not be generated, try later.'))
        const r = ROLLER[sonuc.yonetici.rol]
        return await yaz([
          t(`🔑 *Yönetim giriş kodu* · ${r.emoji} ${sonuc.yonetici.ad} (${r.ad})`, `🔑 *Admin login code* · ${r.emoji} ${sonuc.yonetici.ad} (${r.ad})`),
          '',
          `\`${sonuc.kod}\``,
          '',
          t(`Tek kullanımlık, ${KOD_MS / 60_000} dakika geçerli. Panelde *Yönetim girişi*'ne yaz.`, `Single-use, valid for ${KOD_MS / 60_000} minutes. Enter it on the panel under *Admin login*.`),
          ...(rol === 'sahip' ? [] : [t(`Kodu ${sonuc.yonetici.ad}'ye kendin ilet. Erişimi kapatmak için: \`.yonetim kapat ${sonuc.yonetici.ad}\``, `Pass the code to ${sonuc.yonetici.ad} yourself. To revoke access: \`.manage close ${sonuc.yonetici.ad}\``)]),
        ].join('\n'))
      }

      if (alt === 'liste') {
        const liste = yoneticiListesi()
        if (!liste.length) return await yaz(t('Henüz kimse yok. `.yonetim kod` ile başla.', 'Nobody yet. Start with `.manage code`.'))
        return await yaz([t('🛠️ *Panele girebilenler*', '🛠️ *Who can log in*'), '', ...liste.map((y) =>
          `${ROLLER[y.rol]?.emoji ?? '•'} ${y.ad} — ${ROLLER[y.rol]?.ad ?? y.rol}${y.aktif ? '' : t(' · ⛔ kapalı', ' · ⛔ closed')}`)].join('\n'))
      }

      if (alt === 'kapat') {
        const ad = args.slice(1).join(' ').trim()
        const y = yoneticiListesi().find((x) => x.rol !== 'sahip' && trLower(x.ad) === trLower(ad))
        if (!y) return await yaz(t('Bu adla biri yok. `.yonetim liste` ile bak.', 'Nobody by that name. Check with `.manage list`.'))
        if (!y.aktif) return await yaz(t(`${y.ad} zaten kapalı.`, `${y.ad} is already closed.`))
        if (!yoneticiGuncelle({ id: y.id, aktif: false })) return await yaz(t('❌ Kapatılamadı, sonra dene.', '❌ Could not close it, try later.'))
        return await yaz(t(`⛔ ${y.ad}'nin erişimi kapandı, açık oturumu da düştü. Yeniden açmak için yeni kod ver.`, `⛔ ${y.ad}\'s access is closed and their open session dropped. Give a new code to reopen.`))
      }

      return await yaz(KULLANIM)
    } catch (err) {
      logger.error({ err, from }, t('.yonetim başarısız', '.yonetim failed'))
      await yaz(t('❌ Bir şeyler ters gitti.', '❌ Something went wrong.'))
    }
  },
}
