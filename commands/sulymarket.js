import { sureYaz } from './cark.js'
import { oranYaz } from '../lib/banka.js'
import { digerUyeler, groupMetadata, requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import { sulyYaz } from '../lib/kripto.js'
import { hedefBul, ozelUyelikler } from '../lib/ozel.js'
import { isMuted } from '../lib/mute.js'
import { botGonderisi } from '../lib/sosyal.js'
import { numaraCoz } from './xpver.js'
import { binlik } from '../lib/sayi.js'
import {
  botHesabiMi, casusRaporu, duvarYak, firarEt, kalkanKir, karaborsaAl, karaborsaDurumu, korsanYayin, mantikKur, maskeTak, pasaportKullan,
  rusvetVer, sahteIhbar,
} from '../lib/stats.js'
import {
  AZAMI_ADET, IHBAR_SAATI, katliFiyat, KORSAN_AZAMI, kutuMetni, MANTIK_YUZDE, URUNLER, urunKoduyla, urunNotu, ZAR_SANSI,
} from '../lib/sulymarket.js'
import { displayName, mentionOf, resolveTargets } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'
import { ayarDeger, grupBaglaminiAyarla } from '../lib/ayarlar.js'

const KAPALI = t('🕶️ Satıcı ortadan kayboldu, sonra dene.', '🕶️ The dealer vanished, try later.')

const urunSatiri = (u, kat) => `${URUNLER.indexOf(u) + 1}. ${u.ad} — ${binlik(katliFiyat(u.fiyat, kat))} Suly _(${urunNotu(u)})_`

/**
 * Özelden yazılınca kişinin tek ortak grubu kullanılır. Birden çok grubu varsa komuta grup id'si eklenir
 * (`.sulymarket kullan rüşvet 1203…@g.us`, `@g.us` yazılmasa da olur); id `args`'tan ve `text`'ten çıkarılır.
 * @returns {Promise<{ b?: { chatJid: string, userJid: string }, gruplar?: string[], args: string[], text: string }>}
 */
async function baglam({ sock, from, sender, parsed, args, text }) {
  if (parsed.isGroup) return { b: { chatJid: from, userJid: sender }, args, text }
  const uyelikler = await ozelUyelikler(sock, parsed)
  if (uyelikler.length === 1) return { b: uyelikler[0], args, text }
  const grupMu = (a) => uyelikler.find((u) => u.chatJid === a || u.chatJid === `${a}@g.us`)
  const yazilan = args.find(grupMu)
  if (!yazilan) return { gruplar: uyelikler.map((u) => u.chatJid), args, text }
  const b = grupMu(yazilan)
  grupBaglaminiAyarla(b.chatJid)
  return {
    b,
    args: args.filter((a) => a !== yazilan),
    text: String(text || '').split(/\s+/).filter((a) => a !== yazilan).join(' '),
  }
}

/** Birden çok ortak grubu olana grupların adı ve id'si. */
async function grupSecMetni(sock, gruplar) {
  const satirlar = []
  for (const jid of gruplar) {
    const ad = (await groupMetadata(sock, jid).catch((err) => {
      logger.warn({ err, jid }, t('Grup adı alınamadı', 'Could not get group name'))
      return null
    }))?.subject
    satirlar.push(`• ${ad || jid}\n  \`${jid}\``)
  }
  return [
    t('🕶️ Botla birden çok ortak grubun var. Komutun sonuna grup id\'sini ekle:', '🕶️ You share more than one group with the bot. Add the group id at the end of the command:'),
    ...satirlar,
    '',
    t(`Örnek: \`.sulymarket kullan rüşvet ${gruplar[0]}\``, `Example: \`.sulymarket use bribe ${gruplar[0]}\``),
  ].join('\n')
}

function vitrin(d) {
  const tur = (turler) => URUNLER.filter((u) => turler.includes(u.tur)).map((u) => urunSatiri(u, d.kat))
  return [
    '🕶️ *SulyMarket*',
    t('_Sorular sorulmaz, iade yoktur._', '_No questions asked, no refunds._'),
    ...(d.kat > 1 ? [t(`📈 Fiyatlar grubun servetine göre anlık: taban x${oranYaz(d.kat)}`, `📈 Prices follow the group\'s wealth live: base x${oranYaz(d.kat)}`)] : []),
    '',
    t('*Cephane* (çetene girer)', '*Arms* (go to your gang)'),
    ...tur(['silah']),
    '',
    t('*Hackerlar* (tek kullanımlık)', '*Hackers* (single use)'),
    ...tur(['hacker']),
    '',
    t('*Hizmetler*', '*Services*'),
    ...tur(['arac', 'duvar', 'zar', 'sure', 'kutu']),
    t('☣️ Virüsler · .virüs', '☣️ Viruses · .virus'),
    ...tur(['virus']),
    t('🛡️ Savunma ve istihbarat', '🛡️ Defense and intelligence'),
    ...tur(['savunma']),
    '',
    `🟠 Suly: ${sulyYaz(d.birim)}`,
    ...(d.envanter.length ? [`🎒 ${d.envanter.map((e) => `${urunKoduyla(e.kod)?.ad ?? e.kod} x${e.adet}`).join('  •  ')}`] : []),
    ...(d.duvar ? [t(`🧱 Duvar: ${sureYaz(d.duvar - Date.now())} kaldı`, `🧱 Firewall: ${sureYaz(d.duvar - Date.now())} left`)] : []),
    ...(d.zar ? [t(`🎲 Hileli zar: ${sureYaz(d.zar - Date.now())} kaldı`, `🎲 Loaded dice: ${sureYaz(d.zar - Date.now())} left`)] : []),
    ...(d.etkiler ?? []).map((e) => t(`${urunKoduyla(e.kod).ad}: ${sureYaz(e.bitis - Date.now())} kaldı`, `${urunKoduyla(e.kod).ad}: ${sureYaz(e.bitis - Date.now())} left`)),
    t(`💻 Bugünkü hack hakkın: ${d.hackHakki}/${ayarDeger('hackGunluk')}`, `💻 Hacks left today: ${d.hackHakki}/${ayarDeger('hackGunluk')}`),
    '',
    'Almak: `.sulymarket al <no> [adet]`  •  Suly: `.kripto al suly <miktar>`',
    t('Hack: bota özelden `.hack`  •  Baskın: `.çete bas <çete>`  •  NFT: `.nft`', 'Hack: DM the bot `.hack`  •  Raid: `.gang raid <gang>`  •  NFT: `.nft`'),
    t('Vurgun: `.vurgun`  •  Offshore: `.offshore`  •  Muhbir: özelden `.muhbir`', 'Heist: `.heist`  •  Offshore: `.offshore`  •  Informant: privately `.informant`'),
  ].join('\n')
}

/**
 * Özelden kullanılan ürünlerin (casus, mantık bombası) hedefi: kimlik yazılmazsa gruptaki kimlikler listelenir,
 * grupta `.id @kişi` yazıp hedef belli edilmesin. @returns {Promise<string | null>} hedef; liste yazıldıysa null
 */
async function ozelHedef({ sock, args, yaz, b, ornek }) {
  const metadata = await groupMetadata(sock, b.chatJid)
  const kimlik = numaraCoz(args.slice(2).join(' '))
  const hedef = kimlik && hedefBul(metadata, kimlik)
  if (hedef && !botHesabiMi(hedef)) return hedef
  const satirlar = digerUyeler(metadata, b.userJid).filter((j) => !botHesabiMi(j))
    .map((j) => `• ${displayName(j)} — \`${j.endsWith('@lid') ? j : j.split('@')[0]}\``)
  await yaz([kimlik ? t('❌ Bu kimlik grupta bulunamadı.', '❌ This id was not found in the group.') : t('🎯 Hedefin kimliğini yaz:', '🎯 Write the target\'s id:'), ...satirlar, '', t(`Örnek: \`${ornek}\``, `Example: \`${ornek}\``)].join('\n'))
  return null
}

const OZELDEN = (ornek) => t(`🤫 Bunu grupta mı yapacaksın? Bota *özelden* yaz: \`${ornek}\``, `🤫 Doing this in the group? DM the bot: \`${ornek}\``)

async function kullan({ sock, msg, args, text, from, parsed, yaz, b }) {
  const ham = trLower(args[1] || '')
  // İngilizce ürün adı da kabul edilir; dallar Türkçe adla ayrılır.
  const ad = { spy: 'casus', spyware: 'casus', logic: 'mantık', logicbomb: 'mantık', pirate: 'korsan', broadcast: 'korsan', tip: 'ihbar', report: 'ihbar', escape: 'firar', lockpick: 'çilingir', bribe: 'rüşvet', passport: 'pasaport', id: 'kimlik', mask: 'kimlik' }[ham] ?? ham

  if (['casus', 'casusyazılım', 'casusyazilim'].includes(ad)) {
    if (parsed.isGroup) return yaz(OZELDEN('.sulymarket kullan casus <kimlik>'))
    const hedef = await ozelHedef({ sock, args, yaz, b, ornek: '.sulymarket kullan casus 905551234567' })
    if (!hedef) return
    const s = casusRaporu({ ...b, hedef })
    if (!s) return yaz(KAPALI)
    if (s.kendin) return yaz(t('🕵️ Kendini mi izleyeceksin?', '🕵️ Spying on yourself?'))
    if (s.yok) return yaz(t('🕵️ Casus yazılımın yok. `.sulymarket`', '🕵️ You have no spyware. `.sulymarket`'))
    const kalan = (an) => sureYaz(an - Date.now())
    return yaz([
      t(`🕵️ *GİZLİ RAPOR* — ${displayName(hedef)}`, `🕵️ *SECRET REPORT* — ${displayName(hedef)}`),
      `👛 ${t('Cüzdan', 'Wallet')}: ${binlik(s.cuzdan)} XP`,
      `🏦 ${t('Banka', 'Bank')}: ${binlik(s.banka)} XP`,
      t(`🪙 Coin: ${binlik(s.coin)}  •  🟠 Suly: ${sulyYaz(s.suly)}`, `🪙 Coins: ${binlik(s.coin)}  •  🟠 Suly: ${sulyYaz(s.suly)}`),
      t(`🏠 Mülk: ${s.mulk}  •  🖼️ NFT: ${s.nft}`, `🏠 Property: ${s.mulk}  •  🖼️ NFT: ${s.nft}`),
      s.duvar ? t(`🧱 Güvenlik duvarı: ${kalan(s.duvar)}`, `🧱 Firewall: ${kalan(s.duvar)}`) : t('🧱 Güvenlik duvarı: yok', '🧱 Firewall: none'),
      ...(s.korunma ? [t(`🚨 Yeni hacklenmiş, ${kalan(s.korunma)} izleniyor`, `🚨 Just hacked, watched for ${kalan(s.korunma)}`)] : []),
      ...(s.soguk ? [t(`🔐 Soğuk cüzdan: ${kalan(s.soguk)} (coin ve NFT alınamaz)`, `🔐 Cold wallet: ${kalan(s.soguk)} (coins and NFTs can\'t be taken)`)] : []),
      ...(s.fidye ? [t('🔒 Bankası fidyeyle kilitli', '🔒 Their bank is locked by ransomware')] : []),
    ].join('\n'))
  }

  if (['mantık', 'mantik', 'mantıkbombası', 'mantikbombasi'].includes(ad)) {
    if (parsed.isGroup) return yaz(OZELDEN(t('.sulymarket kullan mantık <kimlik>', '.sulymarket use logic <id>')))
    const hedef = await ozelHedef({ sock, args, yaz, b, ornek: t('.sulymarket kullan mantık 905551234567', '.sulymarket use logic 905551234567') })
    if (!hedef) return
    const s = mantikKur({ ...b, hedef })
    if (!s) return yaz(KAPALI)
    if (s.kendin) return yaz(t('💣 Kendine bomba kurulmaz.', '💣 You can\'t plant a bomb on yourself.'))
    if (s.zatenVar) return yaz(t('💣 Bu kişinin sisteminde zaten bir bomba var.', '💣 There is already a bomb in this person\'s system.'))
    if (s.yok) return yaz(t('💣 Mantık bomban yok. `.sulymarket`', '💣 You have no logic bomb. `.sulymarket`'))
    return yaz(t(`💣 Bomba ${displayName(hedef)} kişisinin bankasına yerleşti. Bir sonraki çekiminin %${MANTIK_YUZDE}'u senin bankana akacak (en geç ${sureYaz(s.kuruldu - Date.now())}).`, `💣 The bomb is planted in ${displayName(hedef)}\'s bank. ${MANTIK_YUZDE}% of their next withdrawal will flow to your bank (expires in ${sureYaz(s.kuruldu - Date.now())}).`))
  }

  if (['korsan', 'korsanyayın', 'korsanyayin', 'yayın', 'yayin'].includes(ad)) {
    if (parsed.isGroup) return yaz(OZELDEN(t('.sulymarket kullan korsan <mesaj>', '.sulymarket use pirate <message>')))
    const metin = String(text || '').trim().replace(/^\S+\s+\S+\s*/, '').trim()
    if (!metin) return yaz(t('📢 Ne yayınlanacak? `.sulymarket kullan korsan Hazinede bir şeyler dönüyor...`', '📢 What to broadcast? `.sulymarket use pirate Something fishy at the treasury...`'))
    if (metin.length > KORSAN_AZAMI) return yaz(t(`📢 En çok ${KORSAN_AZAMI} karakter.`, `📢 At most ${KORSAN_AZAMI} characters.`))
    if (isMuted(b.chatJid)) return yaz(t('📢 Grup susturulmuş, yayın gitmez. Bir şey harcanmadı.', '📢 The group is muted, the broadcast won\'t go out. Nothing was used.'))
    const s = korsanYayin(b)
    if (!s) return yaz(KAPALI)
    if (s.bekle) return yaz(t(`📢 Verici soğuyor, ${sureYaz(s.bekle - Date.now())} sonra.`, `📢 The transmitter is cooling down, try in ${sureYaz(s.bekle - Date.now())}.`))
    if (s.yok) return yaz(t('📢 Korsan yayının yok. `.sulymarket`', '📢 You have no pirate broadcast. `.sulymarket`'))
    await sock.sendMessage(b.chatJid, { text: t(`📢 *KORSAN YAYIN*\n_Kaynağı bilinmeyen bir sinyal yayına girdi:_\n\n${metin}`, `📢 *PIRATE BROADCAST*\n_A signal of unknown origin cut in:_\n\n${metin}`) })
    botGonderisi(b.chatJid, t(`📢 Korsan yayın: ${metin}`, `📢 Pirate broadcast: ${metin}`))
    return yaz(t('📢 Yayın gitti. Kimse senin olduğunu bilmiyor.', '📢 It went out. Nobody knows it was you.'))
  }

  if (['ihbar', 'sahteihbar'].includes(ad)) {
    const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
    if (!metadata) return
    const [hedefHam] = resolveTargets(parsed)
    const hedef = hedefHam && uyeKimligiBul(metadata, hedefHam)
    if (!hedef) return yaz(t('Kullanım: `.sulymarket kullan ihbar @kişi`', 'Usage: `.sulymarket use tip @user`'))
    if (botHesabiMi(hedef)) return yaz(t('🤖 Botu kimse içeri atamaz.', '🤖 Nobody can lock up the bot.'))
    const s = sahteIhbar({ ...b, hedef })
    if (!s) return yaz(KAPALI)
    if (s.kendin) return yaz(t('🚔 Kendini mi ihbar edeceksin?', '🚔 Tipping off on yourself?'))
    if (s.zatenHapiste) return yaz(t('🚔 Zaten içeride, ihbar harcanmadı.', '🚔 Already inside, the tip-off wasn\'t used.'))
    if (s.yok) return yaz(t('🚔 Sahte ihbarın yok. `.sulymarket`', '🚔 You have no false tip-off. `.sulymarket`'))
    if (s.yakalandin) return yaz(t(`🚨 İhbar sahte çıktı, polis seni aldı! ${sureYaz(s.yakalandin.bitis - Date.now())} hapis. Kefalet: ${binlik(s.yakalandin.kefalet)} XP`, `🚨 The tip turned out fake, the police took you! ${sureYaz(s.yakalandin.bitis - Date.now())} in jail. Bail: ${binlik(s.yakalandin.kefalet)} XP`))
    return yaz(t(`🚔 İhbar üzerine ${mentionOf(hedef)} gözaltına alındı (${IHBAR_SAATI * 60} dk). Kefalet: ${binlik(s.gozalti.kefalet)} XP${s.vpn ? '\n🛰️ VPN harcandı, ihbarın izi yok.' : ''}`, `🚔 On a tip-off, ${mentionOf(hedef)} was detained (${IHBAR_SAATI * 60} min). Bail: ${binlik(s.gozalti.kefalet)} XP${s.vpn ? '\n🛰️ VPN used, no trace of the tip.' : ''}`), [hedef])
  }

  if (ad === 'firar') {
    const s = firarEt(b)
    if (!s) return yaz(KAPALI)
    if (s.hapisteDegil) return yaz(t('🪪 Hapiste değilsin.', '🪪 You are not in jail.'))
    if (s.yok) return yaz(t('🪪 Firar planın yok. `.sulymarket`', '🪪 You have no escape plan. `.sulymarket`'))
    return yaz(t('🪪 Tünelden çıktın, özgürsün!', '🪪 You came out of the tunnel, you are free!'))
  }

  if (['çilingir', 'cilingir'].includes(ad)) {
    const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
    if (!metadata) return
    const [hedef] = resolveTargets(parsed)
    const uye = hedef && uyeKimligiBul(metadata, hedef)
    if (!uye) return yaz(t('Kullanım: `.sulymarket kullan çilingir @kişi`', 'Usage: `.sulymarket use lockpick @user`'))
    if (botHesabiMi(uye)) return yaz(t('🤖 Botun kilidi açılmaz.', '🤖 The bot\'s lock can\'t be picked.'))

    const s = kalkanKir({ ...b, hedef: uye })
    if (!s) return yaz(KAPALI)
    if (s.kalkanYok) return yaz(t('🗝️ Bu kişinin kalkanı yok, çilingir harcanmadı.', '🗝️ This person has no shield, the lockpick wasn\'t used.'))
    if (s.yok) return yaz(t('🗝️ Çilingirin yok. `.sulymarket`', '🗝️ You have no lockpick. `.sulymarket`'))
    return yaz(t(`🗝️ ${mentionOf(uye)} kişisinin kalkanı kırıldı!`, `🗝️ ${mentionOf(uye)}\'s shield was broken!`), [uye])
  }

  if (['emp'].includes(ad)) {
    const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
    if (!metadata) return
    const [hedef] = resolveTargets(parsed)
    const uye = hedef && uyeKimligiBul(metadata, hedef)
    if (!uye) return yaz(t('Kullanım: `.sulymarket kullan emp @kişi`', 'Usage: `.sulymarket use emp @user`'))
    const s = duvarYak({ ...b, hedef: uye })
    if (!s) return yaz(KAPALI)
    if (s.duvarYok) return yaz(t('⚡ Bu kişinin güvenlik duvarı yok, EMP harcanmadı.', '⚡ This person has no firewall, the EMP wasn\'t used.'))
    if (s.yok) return yaz(t('⚡ EMP bomban yok. `.sulymarket`', '⚡ You have no EMP bomb. `.sulymarket`'))
    return yaz(t(`⚡ ${mentionOf(uye)} kişisinin güvenlik duvarı yandı!`, `⚡ ${mentionOf(uye)}\'s firewall was fried!`), [uye])
  }

  if (['rüşvet', 'rusvet'].includes(ad)) {
    const s = rusvetVer(b)
    if (!s) return yaz(KAPALI)
    if (s.dosyaYok) return yaz(t('💼 Hakkında açık dosya yok, rüşvet harcanmadı.', '💼 There are no open cases on you, the bribe wasn\'t used.'))
    if (s.yok) return yaz(t('💼 Rüşvet çantan yok. `.sulymarket`', '💼 You have no bribe briefcase. `.sulymarket`'))
    return yaz(t(`💼 Çanta masaya bırakıldı. ${s.silinen} dosya "kayboldu", \`.izsür\` seni bulamaz.`, `💼 The briefcase was left on the desk. ${s.silinen} case files "went missing", \`.trace\` can\'t find you.`))
  }

  if (['pasaport', 'sahtepasaport'].includes(ad)) {
    const s = pasaportKullan(b)
    if (!s) return yaz(KAPALI)
    if (s.ambargoYok) return yaz(t('🛂 Ambargon yok, pasaport harcanmadı.', '🛂 You have no embargo, the passport wasn\'t used.'))
    if (s.yok) return yaz(t('🛂 Sahte pasaportun yok. `.sulymarket`', '🛂 You have no fake passport. `.sulymarket`'))
    return yaz(t('🛂 Yeni kimlikle sınırı geçtin, ambargo kalktı.', '🛂 You crossed the border with a new identity, the embargo is lifted.'))
  }

  if (['kimlik', 'maske', 'sahte'].includes(ad)) {
    const s = maskeTak(b)
    if (!s) return yaz(KAPALI)
    if (s.yok) return yaz(t('🎭 Sahte kimliğin yok. `.sulymarket`', '🎭 You have no fake ID. `.sulymarket`'))
    return yaz(t(`🎭 Maske takıldı, ${sureYaz(s.bitis - Date.now())} sürer. Bota *özelden* \`.soygun <kimlik>\` yaz, adın görünmez.`, `🎭 Mask on for ${sureYaz(s.bitis - Date.now())}. DM the bot \`.rob <id>\`, your name stays hidden.`))
  }

  return yaz(t('Kullanım: `.sulymarket kullan firar|kimlik|rüşvet|pasaport`  •  `kullan çilingir|emp|ihbar @kişi`  •  özelden: `kullan casus|mantık <kimlik>`, `kullan korsan <mesaj>`', 'Usage: `.sulymarket use escape|id|bribe|passport`  •  `use lockpick|emp|tip @user`  •  in private: `use spy|logic <id>`, `use pirate <message>`'))
}

export default {
  name: 'sulymarket',
  aliases: ['sm', 'karaborsa', 'darkweb'],
  en: 'sulymarket',
  description: t('Suly ile kara borsa: çeteye silah, hacker, VPN, firar planı', 'Black market with Suly: weapons for your gang, hackers, VPN, escape plans'),
  usage: t('.sulymarket  —  .sulymarket al <no> [adet]  —  .sulymarket kullan firar|kimlik|rüşvet|pasaport  —  .sulymarket kullan çilingir|emp|ihbar @kişi  —  özelden: kullan casus|mantık <kimlik>, kullan korsan <mesaj>', '.sulymarket  —  .sulymarket buy <no> [amount]  —  .sulymarket use escape|id|bribe|passport  —  .sulymarket use lockpick|emp|tip @user  —  in private: use spy|logic <id>, use pirate <message>'),
  details: t([
    'Fiyatlar anlıktır: grubun en zengin 10 üyesinin serveti büyüdükçe artar, taban fiyatın altına inmez. NFT ve muhbir de aynı.',
    'Her şey Suly ile satılır, ödenen Suly yanar. Bota özelden de yazabilirsin: ne aldığını kimse görmez. Botla birden çok ortak grubun varsa komutun sonuna grup id\'sini ekle (`.sulymarket kullan rüşvet 1203…@g.us`).',
    'Silahlar çetenin cephaneliğine girer ve orada kalır: baskında güç, üyelere soygunda ek şans verir.',
    'Siber Savaş için özelden .virüsler, .virüs <kod> #no, .tarama, .antivirüs, .koruma ve .saldırılarım. Tarama temizlemez. Klasik hack ve virüsler aynı hakkı harcar.',
    'Hacker aldıktan sonra bota *özelden* `.hack` yaz. VPN sonraki saldırıda harcanır: başarıda izini siler, yakalanınca hapse girmezsin.',
    '`.sulymarket kullan kimlik` 1 saatlik maske takar: o sürede özelden `.soygun <kimlik>` yazınca grupta "Maskeli" görünürsün.',
    'Gizemli kutu alındığı an açılır. Polis tuzağı da çıkabilir.',
    '`.sulymarket kullan firar` hapisten kaçırır, `.sulymarket kullan çilingir @ali` Ali\'nin soygun kalkanını kırar.',
    'Güvenlik duvarı alınca başlar, 24 saat sürer, bitmeden yenisi alınmaz. Zero-day duvarı deler, elit %50 deler (delemezse hacker yanar). Kalkan ve sigorta hackten korumaz.',
    '`.sulymarket kullan emp @ali` Ali\'nin duvarını yakar. `kullan rüşvet` hakkındaki açık hack dosyalarını sildirir, `kullan pasaport` ambargoyu kaldırır.',
    '`kullan casus <kimlik>` (özelden) hedefin parasını ve korumalarını raporlar. `kullan mantık <kimlik>` (özelden) hedefin sonraki banka çekiminden pay alır.',
    '`kullan ihbar @ali` Ali\'yi kısa gözaltına aldırır; VPN\'in yoksa sen yakalanabilirsin. `kullan korsan <mesaj>` (özelden) gruba adsız duyuru yapar, günde bir.',
    'Kimlik hırsızlığı ve nazar boncuğu kendiliğinden işler: başarılı hack ya da fidyede suç başkasına atılır, kaybettiğin bahsin yarısı geri gelir. Soğuk cüzdan ve ayarlı makine alındığı an başlar.',
    `Hileli zar alındığı an başlar: süresi boyunca tek elde biten kumarda (bahis, slot, rulet, kazı, plinko, crash; panelde de) kaybeden el %${ZAR_SANSI} olasılıkla yeniden atılır. Bitmeden yenisi alınmaz.`,
  ], [
    'Prices are live: they rise as the group\'s 10 richest members get richer, never below the base price. NFTs and the informant too.',
    'Everything is sold for Suly, the Suly paid is burned. You can also DM the bot: nobody sees what you buy. If you share more than one group with the bot, add the group id at the end (`.sulymarket use bribe 1203…@g.us`).',
    'Weapons go into your gang\'s armory and stay there: power in raids, extra robbery chance for members.',
    'Cyber War commands in DM include .viruses, .virus <code> #id, .scan, .antivirus, .protection and .myattacks. Scanning does not clean. Viruses share the daily hack limit.',
    'After buying a hacker, DM the bot `.hack`. A VPN is used on your next attack: on success it wipes your trail, if caught you skip jail.',
    '`.sulymarket use id` puts on a 1-hour mask: during it, DM `.rob <id>` and you show up as "Masked" in the group.',
    'A mystery box opens the moment you buy it. It may be a police trap.',
    '`.sulymarket use escape` gets you out of jail, `.sulymarket use lockpick @ali` breaks Ali\'s robbery shield.',
    'A firewall starts when bought and lasts 24 hours, no new one until it ends. Zero-day breaks it, elite 50% of the time (the hacker burns if it fails). Shields and insurance don\'t protect against hacks.',
    '`.sulymarket use emp @ali` fries Ali\'s firewall. `use bribe` gets your open hack cases deleted, `use passport` lifts an embargo.',
    '`use spy <id>` (in private) reports the target\'s money and protections. `use logic <id>` (in private) takes a cut of the target\'s next bank withdrawal.',
    '`use tip @ali` gets Ali briefly detained; without a VPN you might get caught. `use pirate <message>` (in private) makes an anonymous announcement to the group, once a day.',
    'Identity theft and the evil eye charm work by themselves: a successful hack or ransom is blamed on someone else, half of a lost bet comes back. The cold wallet and rigged machine start when bought.',
    `Loaded dice start when bought: while they last, a losing single-hand gamble (coinflip, slot, roulette, scratch, plinko, crash; on the panel too) is re-rolled with a ${ZAR_SANSI}% chance. No new one until it ends.`,
  ]),
  category: 'ekonomi',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args: hamArgs, text: hamText, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      const { b, gruplar, args, text } = await baglam({ sock, from, sender, parsed, args: hamArgs, text: hamText })
      if (gruplar?.length) return await yaz(await grupSecMetni(sock, gruplar))
      if (!b) return await yaz(t('🕶️ Botla ortak grubun yok.', '🕶️ You share no group with the bot.'))

      const islem = trLower(args[0] || '')
      if (['al', 'satınal', 'satinal', 'buy'].includes(islem)) {
        const urun = URUNLER[Number(args[1]) - 1]
        const adet = args[2] === undefined ? 1 : Number(args[2])
        if (!urun || !Number.isSafeInteger(adet) || adet < 1 || adet > AZAMI_ADET) {
          return await yaz(t(`🕶️ Ürün numarası yaz: \`.sulymarket al 2 3\` (1-${URUNLER.length})`, `🕶️ Write an item number: \`.sulymarket buy 2 3\` (1-${URUNLER.length})`))
        }
        if (urun.tur === 'kutu' && adet > 1) return await yaz(t('📦 Kutular tek tek açılır.', '📦 Boxes are opened one at a time.'))
        if (['duvar', 'zar', 'sure'].includes(urun.tur) && adet > 1) return await yaz(t(`${urun.ad} tek tek alınır.`, `${urun.ad} is bought one at a time.`))

        const s = karaborsaAl({ ...b, urun, adet })
        if (!s) return await yaz(KAPALI)
        if (s.ceteYok) return await yaz(t('🏴 Silah çeteye alınır, önce bir çeten olmalı: `.çete`', '🏴 Weapons go to a gang, you need a gang first: `.gang`'))
        if (s.suruyor) return await yaz(t(`${urun.ad} hâlâ sürüyor, ${sureYaz(s.suruyor - Date.now())} kaldı. Bitince yenisini alabilirsin.`, `${urun.ad} is still active, ${sureYaz(s.suruyor - Date.now())} left. You can buy a new one when it ends.`))
        if (s.yetersiz) return await yaz(t(`🕶️ ${sulyYaz(s.ucret)} Suly gerekiyor, sende ${sulyYaz(s.birim)} var. \`.kripto al suly <miktar>\``, `🕶️ You need ${sulyYaz(s.ucret)} Suly, you have ${sulyYaz(s.birim)}. \`.crypto buy suly <amount>\``))
        return await yaz([
          t(`🕶️ *${urun.ad}${adet > 1 ? ` x${binlik(adet)}` : ''}* teslim edildi, ${sulyYaz(s.ucret)} Suly ödendi.`, `🕶️ *${urun.ad}${adet > 1 ? ` x${binlik(adet)}` : ''}* delivered, ${sulyYaz(s.ucret)} Suly paid.`),
          ...(s.cete ? [t(`🏴 ${s.cete} cephaneliğine girdi.`, `🏴 It went into the ${s.cete} armory.`)] : []),
          ...(s.duvar ? [t(`🧱 Koruma: ${sureYaz(s.duvar - Date.now())}`, `🧱 Protection: ${sureYaz(s.duvar - Date.now())}`)] : []),
          ...(s.zar ? [t(`🎲 Zar ${sureYaz(s.zar - Date.now())} hileli. Kumarhaneye koş.`, `🎲 The dice are loaded for ${sureYaz(s.zar - Date.now())}. Run to the casino.`)] : []),
          ...(s.sure ? [t(`⏳ ${sureYaz(s.sure - Date.now())} sürecek.`, `⏳ It lasts ${sureYaz(s.sure - Date.now())}.`)] : []),
          ...(s.kutu ? [kutuMetni(s.kutu)] : []),
          ...(urun.kod === 'fidye' ? [t('🔒 Kullanmak için bota *özelden* `.hack fidye <kimlik>` yaz.', '🔒 To use it, DM the bot `.hack ransom <id>`.')] : []),
          ...(urun.tur === 'hacker' ? [t('💻 Kullanmak için bota *özelden* `.hack` yaz.', '💻 To use it, DM the bot `.hack`.')] : []),
          t(`🟠 Kalan: ${sulyYaz(s.birim)} Suly`, `🟠 Left: ${sulyYaz(s.birim)} Suly`),
        ].join('\n'))
      }

      if (islem === 'kullan' || islem === 'use') return await kullan({ sock, msg, args, text, from, parsed, yaz, b })

      const d = karaborsaDurumu(b)
      await yaz(d ? vitrin(d) : KAPALI)
    } catch (err) {
      logger.error({ err, from }, t('.sulymarket başarısız', '.sulymarket failed'))
      await yaz(t('🕶️ Bir şeyler ters gitti.', '🕶️ Something went wrong.')).catch((e) => logger.error({ err: e }, t('.sulymarket hata mesajı gönderilemedi', '.sulymarket could not send error message')))
    }
  },
}
