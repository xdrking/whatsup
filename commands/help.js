import { trLower } from '../lib/turkishWords.js'
import { makamRehberi } from '../lib/devlet.js'
import { ayarDeger } from '../lib/ayarlar.js'
import { EN, t } from '../lib/dil.js'
import { komutAdi } from './index.js'

// .help başlıkları ve sırası. Komut dosyasındaki `category` alanı buradaki kodlardan
// biri olmalı. `adlar`, `.help <kategori>` yazımlarıdır.
// İngilizce bölüm adları her iki dilde de çalışır (Faz 97).
const KATEGORILER = [
  { kod: 'medya', baslik: t('🖼️ *Medya*', '🖼️ *Media*'), adlar: ['medya', 'media'] },
  { kod: 'eğlence', baslik: t('🎉 *Eğlence*', '🎉 *Fun*'), adlar: ['eğlence', 'eglence', 'fun'] },
  { kod: 'grup', baslik: t('👥 *Grup*', '👥 *Group*'), adlar: ['grup', 'group'] },
  { kod: 'istatistik', baslik: t('📊 *İstatistik*', '📊 *Stats*'), adlar: ['istatistik', 'stats', 'statistics'] },
  { kod: 'araç', baslik: t('🛠️ *Araçlar*', '🛠️ *Tools*'), adlar: ['araç', 'arac', 'araçlar', 'araclar', 'tools', 'tool'] },
  { kod: 'oyun', baslik: t('🎮 *Oyunlar*', '🎮 *Games*'), adlar: ['oyun', 'oyunlar', 'games', 'game'] },
  { kod: 'kumar', baslik: t('🎰 *Kumar*', '🎰 *Gambling*'), adlar: ['kumar', 'gambling', 'casino'] },
  { kod: 'ekonomi', baslik: t('💰 *Ekonomi*', '💰 *Economy*'), adlar: ['ekonomi', 'economy'] },
  { kod: 'toplum', baslik: t('🏘️ *Toplum*', '🏘️ *Society*'), adlar: ['toplum', 'society'] },
]
const TUM_LISTE = new Set(['tümü', 'tumu', 'hepsi', 'all'])

const adSirasi = (a, b) => komutAdi(a).localeCompare(komutAdi(b), EN ? 'en' : 'tr')

export default {
  name: 'help',
  en: 'help',
  aliases: ['yardim', 'yardım', 'menu', 'komutlar', 'commands'],
  description: t('Komut menüsünü, bir bölümü ya da tek komutun ayrıntısını gösterir', 'Shows the command menu, a section or one command in detail'),
  usage: t('.help  —  .help oyun  —  .help sticker  —  .help başkan  —  .help tümü', '.help  —  .help games  —  .help sticker  —  .help president  —  .help all'),
  category: 'araç',
  ownerOnly: false,

  async execute({ sock, msg, from, args, commands, isOwner, parsed }) {
    const prefix = process.env.PREFIX || '.'
    const botName = process.env.BOT_NAME || 'wp-bot'

    // ownerOnly komutlar, sahibi olmayana hiç gösterilmez. `hidden` komutlar
    // sahibe bile gösterilmez: sahip .help'i grupta yazınca herkes görür.
    const gizli = (c) => c.hidden || (c.ownerOnly && !isOwner)
    const visible = [...new Set(commands.values())].filter((c) => !gizli(c))

    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })
    const satir = (c) => `• \`${prefix}${komutAdi(c)}\` — ${c.description}${c.ownerOnly ? t(' _(sadece sahip)_', ' _(owner only)_') : ''}`
    const uyeleri = (kod) => visible.filter((c) => c.category === kod).toSorted(adSirasi)

    // Kategorisi unutulmuş komut listeden kaybolmasın: sona "Diğer" olarak düşer.
    const bilinen = new Set(KATEGORILER.map((k) => k.kod))
    const digerleri = visible.filter((c) => !bilinen.has(c.category)).toSorted(adSirasi)
    const bolumler = [
      ...KATEGORILER.map((k) => ({ ...k, komutlar: uyeleri(k.kod) })),
      { baslik: t('📦 *Diğer*', '📦 *Other*'), adlar: [], komutlar: digerleri },
    ].filter((b) => b.komutlar.length)

    const istek = trLower(args[0] || '')

    if (TUM_LISTE.has(istek)) {
      await yaz(bolumler.flatMap((b) => [b.baslik, ...b.komutlar.map(satir), '']).join('\n').trim())
      return
    }

    // `.help grup` kategoridir, aynı adlı komut `.help .grup` ile açılır.
    const bolum = bolumler.find((b) => b.adlar.includes(istek))
    if (bolum) {
      const ayniAd = commands.get(istek) && komutAdi(commands.get(istek)) === istek ? [t(`\`${prefix}${istek}\` komutu için: \`${prefix}help ${prefix}${istek}\``, `For the \`${prefix}${istek}\` command: \`${prefix}help ${prefix}${istek}\``)] : []
      await yaz([bolum.baslik, '', ...bolum.komutlar.map(satir), '', ...ayniAd, t(`Ayrıntı: \`${prefix}help <komut>\``, `Details: \`${prefix}help <command>\``)].join('\n'))
      return
    }

    // Makam adı `.seçim`'in alias'ı olan `başkan`'ı ezer: makam sahibi görevini okusun (bot sahibinin isteği).
    const rehber = makamRehberi(istek, { bakan: ayarDeger('bakanGunluk'), hazine: ayarDeger('hazineKisi') })
    if (rehber) {
      await yaz(rehber)
      return
    }

    if (args[0]) {
      const wanted = args[0].toLowerCase().replace(prefix, '')
      const command = commands.get(wanted)

      // Rehberi olan gizli komut (.darbe) yalnızca sahibe ve özelden açılır: grupta herkes görürdü.
      const sahibeOzel = command?.hidden && command.details?.length && isOwner && parsed?.isGroup === false
      if (!command || (gizli(command) && !sahibeOzel)) {
        await yaz(t(`\`${wanted}\` diye bir komut yok. Listeyi görmek için \`${prefix}help\`.`, `There is no \`${wanted}\` command. Type \`${prefix}help\` for the list.`))
        return
      }

      const ad = komutAdi(command)
      const digerAdlar = [command.name, command.en, ...(command.aliases || [])].filter((a) => a && a !== ad).map((a) => `${prefix}${a}`).join(', ')

      await yaz([
        `*${prefix}${ad}*`,
        command.description,
        '',
        `${t('Kullanım', 'Usage')}: \`${command.usage}\``,
        // Karmaşık komutlar örnekli açıklama taşır; basit komutlarda yoktur.
        ...(command.details?.length ? ['', ...command.details] : []),
        ...(digerAdlar ? ['', `${t('Diğer adları', 'Other names')}: ${digerAdlar}`] : []),
      ].join('\n'))
      return
    }

    await yaz([
      `🤖 *${botName}* — ${visible.length} ${t('komut', 'commands')}`,
      ...bolumler.flatMap((b) => ['', `${b.baslik} (${b.komutlar.length})`, b.komutlar.map((c) => `${prefix}${komutAdi(c)}`).join('  ')]),
      '',
      t(`👋 Yeni misin? \`${prefix}başla\``, `👋 New here? \`${prefix}start\``),
      t(`📖 Bir bölüm: \`${prefix}help oyun\``, `📖 A section: \`${prefix}help games\``),
      t(`🔎 Bir komut: \`${prefix}help sticker\``, `🔎 A command: \`${prefix}help sticker\``),
      t(`📜 Açıklamalı liste: \`${prefix}help tümü\``, `📜 Full list: \`${prefix}help all\``),
    ].join('\n'))
  },
}
