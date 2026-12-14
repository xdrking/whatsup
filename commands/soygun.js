import { binlik } from '../lib/sayi.js'
import { randomInt } from 'node:crypto'
import { sureYaz } from './cark.js'
import { grupIdCoz, numaraCoz } from './xpver.js'
import { digerUyeler, requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import {
  BASARI_YUZDESI, MIN_HIRSIZ_XP, MIN_KURBAN_XP,
} from '../lib/soygun.js'
import { HAPIS_SAATI } from '../lib/hapis.js'
import { isMuted } from '../lib/mute.js'
import { cokGrupMetni, HEDEF_YOK, ozelHedefler, ozelUyelikler } from '../lib/ozel.js'
import { botHesabiMi, ceteSoygunBonusu, hapisDurumu, maskeBitisi, soygunYap, topluSoygun } from '../lib/stats.js'
import { mentionOf, resolveTargets } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'
import { ayarDeger } from '../lib/ayarlar.js'

function engelMetni({ engel, bitis }, kurban) {
  const kalan = bitis ? sureYaz(bitis - Date.now()) : ''
  if (engel === 'hak') return t(`🥷 Bugünlük ${ayarDeger('soygunGunluk')} soygun hakkın bitti.`, `🥷 You used your ${ayarDeger('soygunGunluk')} robbery attempts for today.`)
  if (engel === 'kalkan') return t(`🛡️ ${mentionOf(kurban)} kalkan almış (${kalan} kaldı).`, `🛡️ ${mentionOf(kurban)} has a shield (${kalan} left).`)
  if (engel === 'korunma') return t(`🚓 ${mentionOf(kurban)} yeni soyuldu, ${kalan} dokunulamaz.`, `🚓 ${mentionOf(kurban)} was just robbed, untouchable for ${kalan}.`)
  if (engel === 'kurban-fakir') return t(`🥷 ${mentionOf(kurban)} kişisinde çalacak bir şey yok (en az ${MIN_KURBAN_XP} XP).`, `🥷 ${mentionOf(kurban)} has nothing to steal (at least ${MIN_KURBAN_XP} XP).`)
  return t(`🥷 Soygun için en az ${MIN_HIRSIZ_XP} XP'n olmalı, yakalanırsan ceza ödeyeceksin.`, `🥷 You need at least ${MIN_HIRSIZ_XP} XP to rob, you\'ll pay a fine if caught.`)
}

async function herkesiSoy({ yaz, from, sender, metadata }) {
  const kurbanlar = digerUyeler(metadata, sender).filter((jid) => !botHesabiMi(jid))

  const s = topluSoygun({
    chatJid: from,
    hirsiz: sender,
    kurbanlar,
    sans: () => randomInt(100) < BASARI_YUZDESI,
  })
  if (!s) return yaz(t('🥷 Polis her yerde, sonra dene.', '🥷 Police are everywhere, try later.'))
  if (s.hakYok) return yaz(t('💣 Toplu soygun hakkın yok. `.coinmarket`\'ten 2 coine alınır.', '💣 You have no mass robbery right. Buy one in `.coinmarket` for 2 coins.'))
  if (s.hedefYok) return yaz(t('💣 Soyulacak kimse yok: herkes kalkanlı, korumada ya da fakir. Hakkın yanmadı.', '💣 Nobody to rob: everyone is shielded, protected or broke. Your right was not used.'))

  return yaz(
    [
      t(`💣 *TOPLU SOYGUN*  •  ${mentionOf(sender)}`, `💣 *MASS ROBBERY*  •  ${mentionOf(sender)}`),
      '',
      ...s.soyulanlar.map((k) => `💸 ${mentionOf(k.jid)} — ${binlik(k.miktar)} XP${k.odul ? t(` + ${binlik(k.odul)} XP ödül`, ` + ${binlik(k.odul)} XP bounty`) : ''}`),
      ...s.kacanlar.map((jid) => t(`🏃 ${mentionOf(jid)} kaçtı`, `🏃 ${mentionOf(jid)} got away`)),
      '',
      t(`💰 Toplam *${binlik(s.toplam)} XP*  •  XP'n: ${binlik(s.xp)}`, `💰 Total *${binlik(s.toplam)} XP*  •  Your XP: ${binlik(s.xp)}`),
    ].join('\n'),
    [sender, ...s.soyulanlar.map((k) => k.jid), ...s.kacanlar],
  )
}

function sonucMetni(s, hirsiz, kurban) {
  return s.basarili
    ? [
        t(`🥷 *SOYGUN BAŞARILI*`, `🥷 *ROBBERY SUCCESSFUL*`),
        t(`${mentionOf(hirsiz)}, ${mentionOf(kurban)} kişisinden *${binlik(s.miktar)} XP* çaldı!`, `${mentionOf(hirsiz)} stole *${binlik(s.miktar)} XP* from ${mentionOf(kurban)}!`),
        ...(s.odul ? [t(`🎯 Başındaki *${binlik(s.odul)} XP* ödülü de aldı!`, `🎯 They also took the *${binlik(s.odul)} XP* bounty!`)] : []),
        `💰 ${binlik(s.hirsizXp)} XP  •  😭 ${binlik(s.kurbanXp)} XP`,
        ...(s.kasa ? [t(`🎁 *Kasa düştü:* ${s.kasa.ad}! \`.kasa\` ile bak.`, `🎁 *A case dropped:* ${s.kasa.ad}! Check \`.case\`.`)] : []),
      ].join('\n')
    : [
        t(`🚓 *YAKALANDIN*`, `🚓 *CAUGHT*`),
        t(`${mentionOf(hirsiz)}, ${mentionOf(kurban)} kişisine *${binlik(s.miktar)} XP* ceza ödedi.`, `${mentionOf(hirsiz)} paid ${mentionOf(kurban)} a *${binlik(s.miktar)} XP* fine.`),
        `💸 ${binlik(s.hirsizXp)} XP  •  😎 ${binlik(s.kurbanXp)} XP`,
        t(`🚔 ${HAPIS_SAATI} saat hapis. Kefalet: ${binlik(s.hapis.kefalet)} XP (\`.kefalet\`)`, `🚔 ${HAPIS_SAATI} hours in jail. Bail: ${binlik(s.hapis.kefalet)} XP (\`.bail\`)`),
      ].join('\n')
}

/**
 * Sahte kimlikli soygun özelden yazılır: komut grupta yazılsaydı maskenin anlamı kalmazdı. Sonuç gruba duyurulur
 * (`.hack` gibi); başarıda hırsız "Maskeli", yakalanınca maske düşer.
 */
async function maskeliSoygun({ sock, yaz, args, parsed }) {
  const maskeliler = (await ozelUyelikler(sock, parsed)).filter((u) => maskeBitisi(u.chatJid, u.userJid))
  if (!maskeliler.length) return yaz(t('🎭 Özelden soygun için sahte kimlik gerekir: `.sulymarket kullan kimlik`. Maskesiz soygun grupta yapılır.', '🎭 Robbing in private needs a fake ID: `.sulymarket use id`. Unmasked robbery happens in the group.'))

  const grupArg = args.find((a) => a.endsWith('@g.us'))
  const kimlik = numaraCoz(args.filter((a) => a !== grupArg).join(' '))
  if (!kimlik) return yaz(t('Kullanım (özelden): `.soygun <numara ya da id>`', 'Usage (in private): `.rob <number or id>`'))
  const adaylar = await ozelHedefler(sock, maskeliler, kimlik, grupArg ? grupIdCoz(grupArg) : null)
  if (!adaylar.length) return yaz(HEDEF_YOK)
  if (adaylar.length > 1) return yaz(cokGrupMetni(adaylar))

  const [{ chatJid, userJid, hedef }] = adaylar
  const hapis = hapisDurumu(chatJid, userJid)
  if (hapis) return yaz(t(`🚔 Hapistesin, ${sureYaz(hapis.bitis - Date.now())} kaldı.`, `🚔 You are in jail, ${sureYaz(hapis.bitis - Date.now())} left.`))
  if (hedef === userJid) return yaz(t('Kendini soyamazsın 🙃', 'You can\'t rob yourself 🙃'))
  if (botHesabiMi(hedef)) return yaz(t('🤖 Botun hesabı soyulamaz.', '🤖 The bot\'s account can\'t be robbed.'))

  const bonus = ceteSoygunBonusu(chatJid, userJid)
  const s = soygunYap({ chatJid, hirsiz: userJid, kurban: hedef, sans: () => randomInt(100) < BASARI_YUZDESI + bonus })
  if (!s) return yaz(t('🥷 Polis her yerde, sonra dene.', '🥷 Police are everywhere, try later.'))
  if (s.engel) return yaz(engelMetni(s, hedef), [hedef])

  await yaz(sonucMetni(s, userJid, hedef), [userJid, hedef])
  if (isMuted(chatJid)) return
  const duyuru = s.basarili
    ? t(`🎭 *MASKELİ SOYGUN*\nMaskeli biri ${mentionOf(hedef)} kişisinden *${binlik(s.miktar)} XP* çaldı!`, `🎭 *MASKED ROBBERY*\nSomeone masked stole *${binlik(s.miktar)} XP* from ${mentionOf(hedef)}!`)
    : t(`🎭 Maske düştü!\n${sonucMetni(s, userJid, hedef)}`, `🎭 The mask fell!\n${sonucMetni(s, userJid, hedef)}`)
  await sock.sendMessage(chatJid, { text: duyuru, mentions: s.basarili ? [hedef] : [userJid, hedef] })
}

export default {
  name: 'soygun',
  aliases: ['soy', 'rob'],
  en: 'rob',
  description: t('Birinin XP\'sini çalmayı dene — yakalanırsan sen ödersin', 'Try to steal someone\'s XP — if caught, you pay'),
  usage: t('.soygun @kişi  —  bir mesajı yanıtlayarak .soygun  —  .soygun herkes', '.rob @user  —  replying to a message .rob  —  .rob everyone'),
  get details() {
    return t([
    `Başarı şansı %${BASARI_YUZDESI}, çetenin silahları artırır (\`.sulymarket\`). Başarılıysan kurbanın XP'sinin %10'unu alırsın.`,
    `Yakalanırsan kendi XP'nin %10'unu kurbana ödersin ve ${HAPIS_SAATI} saat hapse girersin (\`.kefalet\`).`,
    `Günde ${ayarDeger('soygunGunluk')} deneme. Soyulan kişiye ${ayarDeger('soygunKorunmaSaat')} saat dokunulamaz. Kalkan \`.market\`'te satılır.`,
    'Sahte kimlik (`.sulymarket`) takılıyken bota özelden `.soygun <kimlik>` yaz: grupta "Maskeli" görünürsün, yakalanırsan maske düşer.',
    '`.soygun herkes` gruptaki herkese ayrı ayrı dener, `.coinmarket`\'ten alınan hakla çalışır. Yakalanma cezası yoktur, kalkan yine korur.',
  ], [
    `Success chance is ${BASARI_YUZDESI}%, your gang\'s weapons raise it (\`.sulymarket\`). If you succeed you take 10% of the victim\'s XP.`,
    `If caught, you pay 10% of your own XP to the victim and go to jail for ${HAPIS_SAATI} hours (\`.bail\`).`,
    `${ayarDeger('soygunGunluk')} attempts a day. Someone just robbed can\'t be touched for ${ayarDeger('soygunKorunmaSaat')} hours. Shields are sold in \`.shop\`.`,
    'With a fake ID (`.sulymarket`) on, DM the bot `.rob <id>`: you show up as "Masked" in the group, if caught the mask falls.',
    '`.rob everyone` tries everyone in the group separately, using a right bought in `.coinmarket`. No penalty for getting caught, shields still protect.',
  ])
  },
  category: 'toplum',
  cooldown: 30,
  ownerOnly: false,

  async execute({ sock, msg, args, from, sender, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      if (!parsed.isGroup) return await maskeliSoygun({ sock, yaz, args, parsed })

      const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
      if (!metadata) return

      const hapis = hapisDurumu(from, sender)
      if (hapis) return await yaz(t(`🚔 Hapistesin, ${sureYaz(hapis.bitis - Date.now())} kaldı. Çıkmak için \`.kefalet\``, `🚔 You are in jail, ${sureYaz(hapis.bitis - Date.now())} left. To get out: \`.bail\``))

      if (['herkes', 'everyone', 'all'].includes(trLower(args[0] || ''))) return await herkesiSoy({ yaz, from, sender, metadata })

      const [hedef] = resolveTargets(parsed)
      if (!hedef) return await yaz(t('Kullanım: `.soygun @kişi`', 'Usage: `.rob @user`'))

      const kurban = uyeKimligiBul(metadata, hedef)
      if (!kurban) return await yaz(t('❌ Bu kişi grupta bulunamadı.', '❌ That person is not in the group.'))
      if (kurban === sender) return await yaz(t('Kendini soyamazsın 🙃', 'You can\'t rob yourself 🙃'))
      // Sonuç mesajı kurbanın bakiyesini yazar, botunki yalnızca .top'ta görünür.
      if (botHesabiMi(kurban)) return await yaz(t('🤖 Botun hesabı soyulamaz.', '🤖 The bot\'s account can\'t be robbed.'))

      const bonus = ceteSoygunBonusu(from, sender)
      const s = soygunYap({
        chatJid: from,
        hirsiz: sender,
        kurban,
        sans: () => randomInt(100) < BASARI_YUZDESI + bonus,
      })
      if (!s) return await yaz(t('🥷 Polis her yerde, sonra dene.', '🥷 Police are everywhere, try later.'))
      if (s.engel) return await yaz(engelMetni(s, kurban), [kurban])

      await yaz(sonucMetni(s, sender, kurban), [sender, kurban])
    } catch (err) {
      logger.error({ err, from }, t('.soygun başarısız', '.soygun failed'))
      await yaz(t('🥷 Bir şeyler ters gitti.', '🥷 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.soygun hata mesajı gönderilemedi', '.soygun could not send error message')),
      )
    }
  },
}
