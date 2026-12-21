import { sureYaz } from './cark.js'
import { grupIdCoz, numaraCoz } from './xpver.js'
import { digerUyeler, groupMetadata } from '../lib/group.js'
import { HAPIS_SAATI } from '../lib/hapis.js'
import { MULKLER } from '../lib/mulk.js'
import { isMuted } from '../lib/mute.js'
import { nftBul } from '../lib/nft.js'
import { cokGrupMetni, HEDEF_YOK, ozelHedefler, ozelUyelikler } from '../lib/ozel.js'
import { binlik } from '../lib/sayi.js'
import { botGonderisi } from '../lib/sosyal.js'
import { botHesabiMi, fidyeKilitle, hackerlarim, hackYap, karaborsaDurumu } from '../lib/stats.js'
import { hackerBul, urunKoduyla } from '../lib/sulymarket.js'
import { displayName, mentionOf } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import { FIDYE_MS, FIDYE_SANSI, FIDYE_YUZDESI } from '../lib/yeralti.js'
import { randomInt } from 'node:crypto'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'
import { ayarDeger } from '../lib/ayarlar.js'

const KULLANIM = t('Kullanım (bota özelden): `.hack <numara ya da id> [çaylak|usta|kara|elit|zeroday]` ya da `.hack fidye <numara ya da id>`', 'Usage (DM the bot): `.hack <number or id> [rookie|pro|black|elite|zeroday]` or `.hack ransom <number or id>`')

function engelMetni({ engel, bitis }) {
  const kalan = bitis ? sureYaz(bitis - Date.now()) : ''
  return {
    'hacker-yok': t('💻 Elinde öyle bir hacker yok. `.sulymarket`', '💻 You don\'t have that hacker. `.sulymarket`'),
    'fidye-yok': t('🔒 Fidye yazılımın yok. `.sulymarket`', '🔒 You have no ransomware. `.sulymarket`'),
    bot: t('🤖 Hazinenin güvenlik duvarı aşılamıyor.', '🤖 The treasury\'s firewall can\'t be breached.'),
    kendin: t('💻 Kendini hackleyemezsin.', '💻 You can\'t hack yourself.'),
    hapis: t(`🚔 Hapishanede internet yok, ${kalan} kaldı.`, `🚔 No internet in jail, ${kalan} left.`),
    hak: t(`💻 Bugünlük ${ayarDeger('hackGunluk')} hack hakkın bitti.`, `💻 You used your ${ayarDeger('hackGunluk')} hacks for today.`),
    duvar: t(`🧱 Hedefin güvenlik duvarı var (${kalan}). Bir şey harcanmadı. Duvarı elit ya da zero-day hacker deler.`, `🧱 The target has a firewall (${kalan}). Nothing was used. Elite or zero-day hackers can break it.`),
    kilit: t('Hedefin bankası kilitli.', 'Target bank is locked.'),
    korunma: t(`🚨 Hedef yeni hacklendi, ${kalan} izleniyor. Bir şey harcanmadı.`, `🚨 The target was just hacked and is watched for ${kalan}. Nothing was used.`),
    bos: t('💻 Hedefte çalacak bir şey yok, bir şey harcanmadı.', '💻 The target has nothing to steal, nothing was used.'),
  }[engel]
}

function ganimet(s) {
  return [
    ...(s.para ? [`💰 ${binlik(s.para)} XP`] : []),
    ...(s.coin ? [t(`🪙 ${binlik(s.coin)} coin`, `🪙 ${binlik(s.coin)} coins`)] : []),
    ...s.mulkler.map((m) => `${MULKLER.find((x) => x.kod === m.kod)?.ad ?? m.kod} x${m.adet}`),
    ...(s.nft ? [`🖼️ ${nftBul(s.nft).ad} (#${s.nft})`] : []),
  ].join('  •  ')
}

/** Kimlik hırsızlığında duyuruda suçlanacak üye: saldırgan, kurban ve bot dışında rastgele biri. */
async function gunahKecisi(sock, chatJid, haric) {
  const adaylar = digerUyeler(await groupMetadata(sock, chatJid), '').filter((j) => !haric.includes(j) && !botHesabiMi(j))
  return adaylar.length ? adaylar[randomInt(adaylar.length)] : null
}

/** Kurban ve grup olanı öğrensin; susturulmuş gruba yazılmaz. Başarıda saldırgan hiç yazılmaz. */
async function duyur(sock, { chatJid, userJid }, kurban, s) {
  const keci = s.sucluGoster ? await gunahKecisi(sock, chatJid, [userJid, kurban]) : null
  const iz = keci ? t(`🔎 İzler ${mentionOf(keci)} kişisini gösteriyor!`, `🔎 The trail points to ${mentionOf(keci)}!`) : t('🕶️ Saldırganın kimliği bilinmiyor.', '🕶️ The attacker\'s identity is unknown.')
  const metin = s.basarili && s.tutar
    ? t(`🔒 *FİDYE YAZILIMI*\n${mentionOf(kurban)} bankası ${FIDYE_MS / 3_600_000} saat kilitlendi.\nAçmak için: \`.fidye öde\` (${binlik(s.tutar)} XP)\n${iz}`, `🔒 *RANSOMWARE*\n${mentionOf(kurban)}\'s bank is locked for ${FIDYE_MS / 3_600_000} hours.\nTo unlock: \`.ransom pay\` (${binlik(s.tutar)} XP)\n${iz}`)
    : s.basarili
    ? t(`💻 *SİBER SALDIRI*\n${mentionOf(kurban)} hacklendi!\n${ganimet(s)}${s.soguk ? '\n🔐 Soğuk cüzdan coinleri ve NFT\'leri korudu.' : ''}\n${iz}`, `💻 *CYBER ATTACK*\n${mentionOf(kurban)} was hacked!\n${ganimet(s)}${s.soguk ? '\n🔐 A cold wallet protected the coins and NFTs.' : ''}\n${iz}`)
    : s.gizli
      ? t(`🧑‍💻 ${mentionOf(kurban)} hesabına sızma girişimi püskürtüldü. Saldırgan VPN ardında kayboldu.`, `🧑‍💻 A break-in attempt on ${mentionOf(kurban)}\'s account was repelled. The attacker vanished behind a VPN.`)
      : t(`🚨 ${mentionOf(userJid)}, ${mentionOf(kurban)} hesabını hacklerken yakalandı!\n🚔 ${HAPIS_SAATI} saat hapis. Kefalet: ${binlik(s.hapis.kefalet)} XP (\`.kefalet\`)`, `🚨 ${mentionOf(userJid)} was caught hacking ${mentionOf(kurban)}!\n🚔 ${HAPIS_SAATI} hours in jail. Bail: ${binlik(s.hapis.kefalet)} XP (\`.bail\`)`)
  if (s.basarili) botGonderisi(chatJid, t(`💻 ${displayName(kurban)} ${s.tutar ? 'fidye yazılımına yakalandı' : 'hacklendi'}. ${keci ? `İzler ${displayName(keci)} kişisini gösteriyor.` : 'Saldırganın kimliği bilinmiyor.'}`, `💻 ${displayName(kurban)} ${s.tutar ? 'was hit by ransomware' : 'was hacked'}. ${keci ? `The trail points to ${displayName(keci)}.` : 'The attacker\'s identity is unknown.'}`))
  if (isMuted(chatJid)) return
  try {
    await sock.sendMessage(chatJid, { text: metin, mentions: s.basarili || s.gizli ? [kurban, ...(keci ? [keci] : [])] : [userJid, kurban] })
  } catch (err) {
    logger.error({ err, chatJid }, t('.hack duyurusu gönderilemedi', 'Could not send .hack announcement'))
  }
}

const elindeVar = (u) => u.hackerlar.length > 0 || u.fidye

/**
 * Bütün ortak gruplar listelenir: hacker grubun kendi envanterindedir, hackersiz grup da görünsün ki
 * kişi "öbür grubum nerede" demesin. Birden çok grupta id de yazılır, hedef iki grupta birden olabilir.
 */
async function liste(sock, gruplar) {
  const satirlar = [t('💻 *Hack terminali*', '💻 *Hack terminal*'), '']
  const cok = gruplar.length > 1
  for (const u of gruplar) {
    const metadata = await groupMetadata(sock, u.chatJid)
    satirlar.push(`*${metadata.subject || u.chatJid}*${cok ? `  \`${u.chatJid}\`` : ''}`)
    if (!elindeVar(u)) {
      satirlar.push(t('🎒 Bu grupta hacker yok. `.sulymarket` (özelden grup id\'siyle: `.sulymarket <grup id>`)', '🎒 No hacker in this group. `.sulymarket` (in private with the group id: `.sulymarket <group id>`)'), '')
      continue
    }
    satirlar.push(`🎒 ${[...u.hackerlar.map((h) => h.kod), ...(u.fidye ? ['fidye'] : [])].map((kod) => urunKoduyla(kod).ad).join(', ')}`)
    for (const jid of digerUyeler(metadata, u.userJid).filter((j) => !botHesabiMi(j))) {
      satirlar.push(`• ${displayName(jid)} — \`${jid.endsWith('@lid') ? jid : jid.split('@')[0]}\``)
    }
    satirlar.push('')
  }
  return [
    ...satirlar,
    KULLANIM,
    t('Hacker yazmazsan elindeki en iyisi kullanılır.', 'If you don\'t name a hacker, your best one is used.'),
    ...(cok ? [t('Hedef birden çok grubundaysa sonuna grup id\'sini ekle.', 'If the target is in more than one of your groups, add the group id at the end.')] : []),
  ].join('\n')
}

export default {
  name: 'hack',
  aliases: ['hackle'],
  en: 'hack',
  description: t('Hacker\'la birinin parasına el koy (bota özelden)', 'Seize someone\'s money with a hacker (DM the bot)'),
  usage: t('.hack  —  .hack <numara ya da id> [çaylak|usta|kara|elit|zeroday]  —  .hack fidye <numara ya da id> (bota özelden)', '.hack  —  .hack <number or id> [rookie|pro|black|elite|zeroday]  —  .hack ransom <number or id> (DM the bot)'),
  get details() {
    return t([
    'Önce `.sulymarket`\'ten hacker al. Bota *özelden* `.hack` yazınca hedeflerin kimlikleri listelenir.',
    '`.hack 905551234567 usta` — para doğrudan senin *bankana* geçer, coin ve mülkler senin olur. Kimliğin gizli kalır.',
    `Başarısız olursan yakalanır, ${HAPIS_SAATI} saat hapse girersin. VPN her saldırıda harcanır: yakalanınca hapisten korur, başarıda izini siler.`,
    'VPN\'siz başarılı saldırının izini İçişleri Bakanı 24 saat sürebilir (`.izsür`).',
    `\`.hack fidye <kimlik>\` hedefin bankasını ${FIDYE_MS / 3_600_000} saat kilitler (başarı %${FIDYE_SANSI}); açmak isterse bankasının %${FIDYE_YUZDESI}'sini sana öder.`,
    `Günde ${ayarDeger('hackGunluk')} hack. Hacklenen kişi ${ayarDeger('hackKorunmaSaat')} saat korunur.`,
    'Güvenlik duvarını yalnızca zero-day kesin, elit %50 deler; delinen duvar çöker. Delemeyen hacker yanar, hak gider, hapis yok. Fidye duvarı delemez.',
  ], [
    'First buy a hacker in `.sulymarket`. DM the bot `.hack` and it lists your targets\' ids.',
    '`.hack 905551234567 pro` — money goes straight to your *bank*, coins and property become yours. Your identity stays hidden.',
    `If you fail you get caught and go to jail for ${HAPIS_SAATI} hours. A VPN is used up on every attack: it keeps you out of jail when caught and wipes your trail on success.`,
    'The Interior Minister can trace a successful attack without a VPN for 24 hours (`.trace`).',
    `\`.hack ransom <id>\` locks the target's bank for ${FIDYE_MS / 3_600_000} hours (${FIDYE_SANSI}% success); to unlock, they pay you ${FIDYE_YUZDESI}% of their bank.`,
    `${ayarDeger('hackGunluk')} hacks a day. Someone hacked is protected for ${ayarDeger('hackKorunmaSaat')} hours.`,
    'Only zero-day surely breaks a firewall, elite breaks it 50% of the time; a broken firewall collapses. A hacker that fails to break it burns, the right is used, no jail. Ransomware can\'t break a firewall.',
  ])
  },
  category: 'toplum',
  cooldown: 15,
  ownerOnly: false,

  async execute({ sock, msg, from, args, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (parsed.isGroup) return await yaz(t('🤫 Grupta hack mi planlanır? Bota *özelden* yaz: `.hack`', '🤫 Planning a hack in the group? DM the bot: `.hack`'))

      const gruplar = (await ozelUyelikler(sock, parsed))
        .map((u) => ({
          ...u,
          hackerlar: hackerlarim(u.chatJid, u.userJid),
          fidye: Boolean(karaborsaDurumu(u)?.envanter.some((e) => e.kod === 'fidye')),
        }))
      if (!gruplar.some(elindeVar)) return await yaz(t('💻 Hiçbir grubunda hacker ya da fidye yazılımı yok. `.sulymarket`\'ten al.', '💻 You have no hacker or ransomware in any group. Buy one in `.sulymarket`.'))

      if (!args.length) return await yaz(await liste(sock, gruplar))

      const fidyeArg = args.find((a) => ['fidye', 'ransom'].includes(trLower(a)))
      const hackerArg = fidyeArg ?? args.find((a) => hackerBul(a))
      const grupArg = args.find((a) => a.endsWith('@g.us'))
      const kimlik = numaraCoz(args.filter((a) => a !== hackerArg && a !== grupArg).join(' '))
      if (!kimlik) return await yaz(KULLANIM)

      const grup = grupArg ? grupIdCoz(grupArg) : null
      const adaylar = await ozelHedefler(sock, gruplar.filter(elindeVar), kimlik, grup)
      if (!adaylar.length) {
        // Hedef var ama o grupta hacker yoksa bunu söyle, "kimlik bulunamadı" yanıltır.
        const hackersiz = await ozelHedefler(sock, gruplar.filter((u) => !elindeVar(u)), kimlik, grup)
        if (hackersiz.length) return await yaz(t('💻 Hedefin olduğu grupta hackerın yok. Hacker grubun kendi envanterindedir: o grupta `.sulymarket`\'ten al.', '💻 You have no hacker in the target\'s group. Hackers belong to each group\'s inventory: buy one there in `.sulymarket`.'))
        return await yaz(HEDEF_YOK)
      }
      if (adaylar.length > 1) return await yaz(cokGrupMetni(adaylar))

      const [a] = adaylar
      const taraflar = { chatJid: a.chatJid, hacker: a.userJid, kurban: a.hedef, sans: (yuzde) => randomInt(100) < yuzde }
      const hacker = fidyeArg ? null : hackerArg ? hackerBul(hackerArg) : a.hackerlar[0]
      const s = fidyeArg ? fidyeKilitle(taraflar) : hackYap({ ...taraflar, kod: hacker?.kod })
      if (!s) return await yaz(t('💻 Bağlantı koptu, sonra dene.', '💻 The connection dropped, try later.'))
      if (s.engel) return await yaz(engelMetni(s))
      if (s.duvarDayandi) return await yaz(t(`🧱 Güvenlik duvarı dayandı! ${urunKoduyla(hacker.kod).ad} yandı, bugünkü bir hakkın gitti. Alarm çalmadı, iz yok.`, `🧱 The firewall held! ${urunKoduyla(hacker.kod).ad} burned and one of today\'s rights is gone. No alarm, no trail.`))

      const ad = displayName(a.hedef)
      await yaz(s.basarili && s.tutar
        ? t(`✅ *KİLİTLENDİ* — ${ad}\n🔒 Fidye: ${binlik(s.tutar)} XP, öderse bankana gelir.`, `✅ *LOCKED* — ${ad}\n🔒 Ransom: ${binlik(s.tutar)} XP, it goes to your bank if they pay.`)
        : s.basarili
        ? [t(`✅ *SIZMA BAŞARILI* — ${ad}`, `✅ *BREACH SUCCESSFUL* — ${ad}`), ...(s.duvarDelindi ? [t('🧱 Güvenlik duvarı delindi ve çöktü.', '🧱 The firewall was broken and collapsed.')] : []), ...(s.soguk ? [t('🔐 Soğuk cüzdanı vardı: coin ve NFT alınamadı.', '🔐 They had a cold wallet: coins and NFTs couldn\'t be taken.')] : []), ...(s.sucluGoster ? [t('🎭 Kimlik hırsızlığı devrede: suç başkasına atılacak.', '🎭 Identity theft is on: the blame goes to someone else.')] : []), ganimet(s), t(`🏦 Bankan: ${binlik(s.banka)} XP`, `🏦 Your bank: ${binlik(s.banka)} XP`), s.vpn ? t('🛰️ VPN harcandı, iz kalmadı.', '🛰️ VPN used, no trail left.') : t('🕶️ Kimliğin gizli, ama VPN yoktu: İçişleri Bakanı 24 saat izini sürebilir.', '🕶️ Your identity is hidden, but there was no VPN: the Interior Minister can trace you for 24 hours.')].join('\n')
        : s.gizli
          ? t(`❌ ${ad} hesabına sızılamadı. 🛰️ VPN seni sakladı (VPN harcandı).`, `❌ Couldn\'t breach ${ad}. 🛰️ The VPN hid you (VPN used).`)
          : t(`🚨 Yakalandın! ${HAPIS_SAATI} saat hapis. Kefalet: ${binlik(s.hapis.kefalet)} XP`, `🚨 You got caught! ${HAPIS_SAATI} hours in jail. Bail: ${binlik(s.hapis.kefalet)} XP`))
      await duyur(sock, a, a.hedef, s)
    } catch (err) {
      logger.error({ err, from }, t('.hack başarısız', '.hack failed'))
      await yaz(t('💻 Bir şeyler ters gitti.', '💻 Something went wrong.')).catch((e) => logger.error({ err: e }, t('.hack hata mesajı gönderilemedi', '.hack could not send error message')))
    }
  },
}
