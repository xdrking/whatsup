import { sureYaz } from './cark.js'
import { grupIdCoz, numaraCoz } from './xpver.js'
import { sulyYaz } from '../lib/kripto.js'
import { cokGrupMetni, HEDEF_YOK, ozelHedefler, ozelUyelikler } from '../lib/ozel.js'
import { binlik } from '../lib/sayi.js'
import { muhbirDosya, muhbirKim } from '../lib/stats.js'
import { urunKoduyla } from '../lib/sulymarket.js'
import { displayName } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import { MUHBIR_DOSYA, MUHBIR_KIM } from '../lib/yeralti.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

const KAPALI = t('🐀 Muhbir gelmedi, sonra dene.', '🐀 The informant didn\'t show up, try later.')
const KULLANIM = [
  t('🐀 *Muhbir* (yalnızca özelden)', '🐀 *Informant* (private only)'),
  '',
  t(`\`.muhbir kim\` — seni son hackleyeni söyler, en az ${MUHBIR_KIM} Suly`, `\`.informant who\` — names whoever last hacked you, at least ${MUHBIR_KIM} Suly`),
  t(`\`.muhbir dosya <numara ya da id>\` — offshore hesabı, hackerları, duvarı ve cephaneliği, en az ${MUHBIR_DOSYA} Suly`, `\`.informant file <number or id>\` — offshore account, hackers, firewall and armory, at least ${MUHBIR_DOSYA} Suly`),
  '',
  t('_Ücret SulyMarket fiyatlarıyla birlikte anlık değişir._', '_The fee changes live with SulyMarket prices._'),
].join('\n')

const yetersiz = ({ ucret, birim }) => t(`🐀 ${sulyYaz(ucret)} Suly istiyor, sende ${sulyYaz(birim)} var. \`.kripto al suly <miktar>\``, `🐀 He wants ${sulyYaz(ucret)} Suly, you have ${sulyYaz(birim)}. \`.crypto buy suly <amount>\``)
const urunler = (liste) => liste.map((e) => `${urunKoduyla(e.kod)?.ad ?? e.kod} x${binlik(e.adet)}`).join('  •  ')

function kimMetni(s) {
  if (!s) return KAPALI
  if (s.yok) return t('🐀 Son bir haftada seni hackleyen olmamış. Para almadı.', '🐀 Nobody hacked you in the last week. He charged nothing.')
  if (s.vpn) return t('🐀 "VPN kullanmış, ben de bulamadım." Para almadı.', '🐀 "They used a VPN, I couldn\'t find them either." He charged nothing.')
  if (s.yetersiz) return yetersiz(s)
  return t(`🐀 "${s.tur === 'fidye' ? 'Bankanı kilitleyen' : 'Seni soyan'}: *${displayName(s.saldiran)}*. Benden duymadın."\n🟠 Kalan: ${sulyYaz(s.birim)} Suly`, `🐀 "${s.tur === 'fidye' ? 'The one who locked your bank' : 'The one who robbed you'}: *${displayName(s.saldiran)}*. You didn\'t hear it from me."\n🟠 Left: ${sulyYaz(s.birim)} Suly`)
}

function dosyaMetni(ad, s) {
  return [
    t(`🐀 *${ad}* dosyası`, `🐀 *${ad}* file`),
    '',
    t(`🏝️ Offshore: ${s.offshore ? `${binlik(s.offshore.miktar)} XP, ${s.offshore.bitis > Date.now() ? `${sureYaz(s.offshore.bitis - Date.now())} kilitli` : 'kilidi açılmış'}` : 'yok'}`, `🏝️ Offshore: ${s.offshore ? `${binlik(s.offshore.miktar)} XP, ${s.offshore.bitis > Date.now() ? `locked for ${sureYaz(s.offshore.bitis - Date.now())}` : 'unlocked'}` : 'none'}`),
    t(`🎒 Envanter: ${s.envanter.length ? urunler(s.envanter) : 'boş'}`, `🎒 Inventory: ${s.envanter.length ? urunler(s.envanter) : 'empty'}`),
    t(`🧱 Güvenlik duvarı: ${s.duvar ? `${sureYaz(s.duvar - Date.now())} kaldı` : 'yok'}`, `🧱 Firewall: ${s.duvar ? `${sureYaz(s.duvar - Date.now())} left` : 'none'}`),
    t(`🏴 Çete: ${s.cete ?? 'yok'}${s.silahlar.length ? `\n🔫 ${urunler(s.silahlar)}` : ''}`, `🏴 Gang: ${s.cete ?? 'none'}${s.silahlar.length ? `\n🔫 ${urunler(s.silahlar)}` : ''}`),
    '',
    t(`🟠 Kalan: ${sulyYaz(s.birim)} Suly`, `🟠 Left: ${sulyYaz(s.birim)} Suly`),
  ].join('\n')
}

export default {
  name: 'muhbir',
  aliases: ['ispiyon'],
  en: 'informant',
  description: t('Suly karşılığı gizli bilgi satar (bota özelden)', 'Sells secret info for Suly (DM the bot)'),
  usage: t('.muhbir kim  —  .muhbir dosya <numara ya da id> (bota özelden)', '.informant who  —  .informant file <number or id> (DM the bot)'),
  details: t([
    `\`.muhbir kim\` son 7 günde seni son hackleyeni söyler (en az ${MUHBIR_KIM} Suly). VPN kullandıysa bulamaz, para almaz.`,
    `\`.muhbir dosya 905551234567\` kişinin offshore hesabını, yeraltı envanterini ve çetesinin silahlarını yazar (en az ${MUHBIR_DOSYA} Suly). Ücret anlıktır, \`.sulymarket\` gibi.`,
    'Birden çok ortak grubun varsa sonuna grup id ekle. Ödenen Suly yanar.',
  ], [
    `\`.informant who\` names whoever last hacked you in the last 7 days (at least ${MUHBIR_KIM} Suly). If they used a VPN he can't find them and charges nothing.`,
    `\`.informant file 905551234567\` lists the person's offshore account, underground inventory and gang weapons (at least ${MUHBIR_DOSYA} Suly). The fee is live, like \`.sulymarket\`.`,
    'If you share more than one group with the bot, add the group id at the end. Paid Suly is burned.',
  ]),
  category: 'toplum',
  cooldown: 8,
  ownerOnly: false,

  async execute({ sock, msg, from, args, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (parsed.isGroup) return await yaz(t('🤫 Muhbir kalabalıkta konuşmaz. Bota *özelden* yaz: `.muhbir`', '🤫 The informant doesn\'t talk in a crowd. DM the bot: `.informant`'))

      const islem = trLower(args[0] || '')
      const grupArg = args.find((a) => a.endsWith('@g.us'))
      const grup = grupArg ? grupIdCoz(grupArg) : null
      const uyelikler = await ozelUyelikler(sock, parsed)
      if (!uyelikler.length) return await yaz(t('🚫 Botun olduğu hiçbir grupta değilsin.', '🚫 You are not in any group the bot is in.'))

      if (islem === 'kim' || islem === 'who') {
        const adaylar = grup ? uyelikler.filter((u) => u.chatJid === grup) : uyelikler
        if (adaylar.length !== 1) return await yaz(t(`Hangi grup? Sonuna id ekle:\n${uyelikler.map((u) => `\`${u.chatJid}\``).join('\n')}`, `Which group? Add the id at the end:\n${uyelikler.map((u) => `\`${u.chatJid}\``).join('\n')}`))
        return await yaz(kimMetni(muhbirKim(adaylar[0])))
      }

      if (islem === 'dosya' || islem === 'file') {
        const kimlik = numaraCoz(args.slice(1).filter((a) => a !== grupArg).join(' '))
        if (!kimlik) return await yaz(KULLANIM)
        const adaylar = await ozelHedefler(sock, uyelikler, kimlik, grup)
        if (!adaylar.length) return await yaz(HEDEF_YOK)
        if (adaylar.length > 1) return await yaz(cokGrupMetni(adaylar))

        const [a] = adaylar
        const s = muhbirDosya(a)
        if (!s) return await yaz(KAPALI)
        if (s.bot) return await yaz(t('🐀 "Hazineye bulaşmam." Para almadı.', '🐀 "I don\'t mess with the treasury." He charged nothing.'))
        if (s.yetersiz) return await yaz(yetersiz(s))
        return await yaz(dosyaMetni(displayName(a.hedef), s))
      }

      await yaz(KULLANIM)
    } catch (err) {
      logger.error({ err, from }, t('.muhbir başarısız', '.muhbir failed'))
      await yaz(t('🐀 Bir şeyler ters gitti.', '🐀 Something went wrong.')).catch((e) => logger.error({ err: e }, t('.muhbir hata mesajı gönderilemedi', '.muhbir could not send error message')))
    }
  },
}
