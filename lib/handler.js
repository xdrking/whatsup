import { jidNormalizedUser } from '@whiskeysockets/baileys'
import { grupBaglaminda } from './ayarlar.js'
import logger from './logger.js'
import { parseMessage } from './messageParser.js'
import { rememberName } from './contacts.js'
import { sahipUyesiniHatirla } from './sahipKoruma.js'
import { groupMetadata, grupAdiniOgren } from './group.js'
import { recordActivity } from './activity.js'
import { sentByBot } from './outgoing.js'
import { botHesabiniTani, piyasaParasi, recordMessage } from './stats.js'
import { checkCooldown } from './cooldown.js'
import { isMuted } from './mute.js'
import { komutKapali } from './komutKilit.js'
import { susturulanKimlik } from './uyeSustur.js'
import { toksikTepki } from './toksik.js'
import { yaraticiKontrol } from './yaratici.js'
import { susturmaIhlali } from './spamCeza.js'
import { miktarlariCoz } from './sayi.js'
import { ilkKezMi } from './islenenMesaj.js'
import { handleGameReply } from '../games/gameManager.js'
import { darbeSuruyor, darbeYaniti } from '../games/darbe.js'
import { rebornDuyur, rebornSuruyor, rebornYaniti } from '../games/reborn.js'
import { denetimZamani, DONUK_MESAJI, donuktaKapali, PARA_TAVANI, paraDonukMu } from './paraTavani.js'
import { t } from './dil.js'

const PREFIX = process.env.PREFIX || '.'

/**
 * Piyasa para tavanına ulaştıysa otomatik reborn oylaması (Faz 105). Grup başına dakikada bir bakılır.
 * Donmuş grupta, süren oylama ya da darbede ve susturulmuş grupta başlamaz. Beklenmez.
 */
async function paraTavaniDenetle(sock, chatJid) {
  if (isMuted(chatJid) || paraDonukMu(chatJid) || rebornSuruyor(chatJid) || darbeSuruyor(chatJid)) return
  if (!denetimZamani(chatJid)) return
  const para = piyasaParasi(chatJid)
  if (para === null || para < PARA_TAVANI) return
  const metadata = await groupMetadata(sock, chatJid)
  if (!metadata) return
  if (await rebornDuyur({ sock, chatJid, metadata, otomatik: true })) {
    logger.warn({ chatJid, para }, t('Para tavanına ulaşıldı, otomatik reborn oylaması başladı', 'Money cap reached, automatic reborn vote started'))
  }
}

// JID'ler "905551112233@s.whatsapp.net" ya da "905551112233:12@s.whatsapp.net"
// biçiminde gelebilir. Karşılaştırma için yalnızca rakamlar alınır. LID'nin
// rakamları telefon numarası değildir; bu yüzden çağıran taraf `senderPn` verir.
function toDigits(jid) {
  return jid.split('@')[0].split(':')[0].replace(/\D/g, '')
}

// WhatsApp bazen (özellikle LID'li hesaplarda özel sohbette) numarayı hiç
// vermez, yalnızca "...@lid" kimliği gelir. O durumda sahip, .env'deki
// OWNER_LID listesiyle tanınır (virgülle birden fazla yazılabilir).
export function isOwner(senderPn, sender = '') {
  const owner = (process.env.OWNER_NUMBER || '').replace(/\D/g, '')
  if (owner && senderPn && toDigits(senderPn) === owner) return true

  const lidler = (process.env.OWNER_LID || '')
    .split(',')
    .map((l) => l.trim().replace(/@lid$/, ''))
    .filter(Boolean)
  return Boolean(sender) && sender.endsWith('@lid') && lidler.includes(toDigits(sender))
}

/** Mesajın grubu ayar bağlamına girer (Faz 115): gruba özel fiyat ve haklar bu mesaj boyunca geçerlidir. */
export function handleMessage(args) {
  const sohbet = args.msg?.key?.remoteJid ?? ''
  return grupBaglaminda(sohbet.endsWith('@g.us') ? sohbet : '', () => mesajIsle(args))
}

async function mesajIsle({ sock, msg, commands }) {
  if (!msg.message) return

  // Aynı mesaj ikinci kez gelirse hiçbir şey yapılmaz (Faz 94): telefon, botun çözemediği kendi mesajını
  // sonradan yeni zaman damgasıyla yeniden gönderebiliyor, komut tekrar çalışıyordu.
  if (!ilkKezMi(msg.key)) {
    logger.warn({ id: msg.key?.id, from: msg.key?.remoteJid, fromMe: msg.key?.fromMe }, t('Aynı mesaj yeniden geldi, yok sayıldı', 'Same message arrived again, ignored'))
    return
  }

  const meJid = jidNormalizedUser(sock.user?.id || '')
  botHesabiniTani(sock.user)
  const parsed = parseMessage(msg, meJid)
  if (!parsed) return

  // Prefix kontrolünden ÖNCE: yanıtlanan mesajın yazarının adını öğrenmenin tek
  // yolu, o mesaj geçerken pushName'i not etmektir. Komut olmayan mesajlar da
  // buraya düşer ve `.sticker` alıntı kartı adı oradan bulur.
  rememberName(parsed.sender, parsed.pushName)
  if (parsed.isGroup) grupAdiniOgren(sock, parsed.from)
  // Yönetim paneli sahibi tanısın (lib/sahipKoruma.js): bot hesabının kendi mesajı sahip sayılmaz.
  if (parsed.isGroup && !sentByBot(msg.key?.id) && isOwner(parsed.senderPn, parsed.sender)) sahipUyesiniHatirla(parsed.from, parsed.sender)

  // `.sustur` ile susturulan üyenin mesajı silinir, sayılmaz, komutu da çalışmaz.
  // Silmek için bot grupta admin olmalı; değilse WhatsApp reddeder, yalnızca loglanır.
  const susturulan = parsed.isGroup && !msg.key.fromMe && susturulanKimlik(parsed.from, [parsed.sender, parsed.senderPn])
  if (susturulan) {
    try {
      await sock.sendMessage(parsed.from, { delete: msg.key })
    } catch (err) {
      logger.warn({ err, from: parsed.from, sender: parsed.sender }, t('Susturulan üyenin mesajı silinemedi', "Could not delete silenced member's message"))
    }
    try {
      await susturmaIhlali({ sock, parsed, kimlik: susturulan })
    } catch (err) {
      logger.error({ err, from: parsed.from, sender: parsed.sender }, t('Susturma ihlali işlenemedi', 'Could not process silence violation'))
    }
    return
  }

  // Botun kendi yanıtları da bu olaya düşer; sayılırsa `.son` hep botu gösterir
  // ve bot sahibinin istatistiği şişer.
  if (!sentByBot(msg.key?.id)) {
    // .son ve .kimvar bunun üzerinden çalışır: komut olmayan mesajlar da
    // sayılır, yoksa "son yazan" hep bot komutu yazanlar olurdu.
    recordActivity(parsed.from, parsed.sender)

    recordMessage({ chatJid: parsed.from, userJid: parsed.sender, type: parsed.type })

    if (parsed.isGroup) {
      paraTavaniDenetle(sock, parsed.from)
        .catch((err) => logger.error({ err, from: parsed.from }, t('Para tavanı denetlenemedi', 'Could not check the money cap')))
    }
  }

  // `.toksik` ile işaretlenen üyenin mesajına emoji tepkisi; yanıt yazılmaz. Susturulmuş grupta bot sessizdir.
  // Beklenmez: tepki gitmese de mesaj komut olarak işlenmeye devam etmeli.
  if (parsed.isGroup && !msg.key.fromMe && !isMuted(parsed.from)) {
    const emoji = toksikTepki({ chatJid: parsed.from, kimlikler: [parsed.sender, parsed.senderPn], tur: parsed.type })
    if (emoji) {
      sock.sendMessage(parsed.from, { react: { text: emoji, key: msg.key } })
        .catch((err) => logger.warn({ err, from: parsed.from }, t('Toksik tepkisi gönderilemedi', 'Could not send the toxic reaction')))
    }
  }

  if (!parsed.body) return

  // Yaratıcının adı geçince ❤️ ve kısa yanıt (Faz 100). Botun kendi mesajı atlanır: yanıtta da ad geçtiği için
  // bot kendine yanıt verip döngüye girerdi. Komutlar atlanır (`.profil Ad Soyad` gibi). Beklenmez.
  if (parsed.isGroup && !sentByBot(msg.key?.id) && !isMuted(parsed.from) && !parsed.body.trim().startsWith(PREFIX)) {
    const yap = yaraticiKontrol({ chatJid: parsed.from, metin: parsed.body })
    if (yap?.tepki) {
      sock.sendMessage(parsed.from, { react: { text: '❤️', key: msg.key } })
        .catch((err) => logger.warn({ err, from: parsed.from }, t('Yaratıcı tepkisi gönderilemedi', 'Could not send the creator reaction')))
    }
    if (yap?.yanit) {
      sock.sendMessage(parsed.from, { text: yap.yanit }, { quoted: msg })
        .catch((err) => logger.warn({ err, from: parsed.from }, t('Yaratıcı yanıtı gönderilemedi', 'Could not send the creator reply')))
    }
  }

  // Susturulan grupta sayaçlar işlemeye devam eder ama bot konuşmaz: oyun
  // cevapları da komutlar da düşer. Tek istisna `worksWhenMuted` (.konuş).
  // Darbe oyu susturulmuş grupta da işlenir: darbeyi bot sahibi başlatır, sonucu yine gruba yazılır.
  if (!sentByBot(msg.key?.id) && (await darbeYaniti({ sock, msg, parsed }))) return
  // Reborn oyu da öyle: oylamayı sahip başlatır.
  if (!sentByBot(msg.key?.id) && (await rebornYaniti({ sock, msg, parsed }))) return

  const susturuldu = parsed.isGroup && isMuted(parsed.from)

  // Oyun cevapları prefix taşımaz, bu yüzden prefix kontrolünden önce bakılır.
  // Kanca yalnızca aktif oyunun *son* mesajına gelen yanıtları tüketir; başka
  // her mesaj olduğu gibi akışa devam eder. sentByBot şart: botun kendi oyun
  // mesajları da `append` olarak geri düşer ve alıntı taşır.
  if (!susturuldu && !sentByBot(msg.key?.id) && (await handleGameReply({ sock, msg, parsed }))) return

  const body = parsed.body.trim()
  if (!body.startsWith(PREFIX)) return

  const withoutPrefix = body.slice(PREFIX.length).trim()
  const name = withoutPrefix.split(/\s+/)[0]?.toLowerCase()
  if (!name) return

  const command = commands.get(name)
  // Bilinmeyen komutta sessiz kalınır: grup içinde her yanlış yazımda bot
  // konuşursa rahatsız edici olur.
  if (!command) return

  if (susturuldu && !command.worksWhenMuted) {
    logger.debug({ from: parsed.from, command: name }, t('Grup susturulmuş, komut atlandı', 'Group is muted, command skipped'))
    return
  }

  const senderIsOwner = isOwner(parsed.senderPn, parsed.sender)

  if (command.ownerOnly && !senderIsOwner) {
    logger.warn({ sender: parsed.sender, command: name }, t('Yetkisiz komut denemesi', 'Unauthorised command attempt'))
    return
  }

  // Bot sahibi sınırsız: komutları denerken kendini bekletmesin.
  if (!senderIsOwner) {
    const bekleme = checkCooldown({ userJid: parsed.sender, command })
    if (!bekleme.ok) {
      logger.debug({ sender: parsed.sender, command: name }, t('Komut bekleme süresinde', 'Command on cooldown'))
      if (bekleme.uyar && !command.siber) {
        await sock.sendMessage(
          parsed.from,
          { text: t(`⏳ Biraz yavaş, ${bekleme.kalanSn} sn sonra tekrar dene.`, `⏳ Slow down, try again in ${bekleme.kalanSn}s.`) },
          { quoted: msg },
        )
      }
      return
    }
  }

  // Yönetim panelinden bakıma alınan komut (Faz 91). Sahip muaftır: denerken kendini kilitlemesin.
  // Bekleme süresinden sonradır: bakım yanıtı da spam olmasın.
  if (!senderIsOwner && komutKapali(parsed.from, command.name)) {
    if (command.siber && parsed.isGroup) return
    await sock.sendMessage(parsed.from, { text: t(`🔧 \`.${command.name}\` şu an bakımda.`, `🔧 \`.${name}\` is under maintenance right now.`) }, { quoted: msg })
    return
  }

  // Donmuş ekonomide para getiren ve taşıyan komutlar kapalı (Faz 105). Özel sohbette herhangi bir grup donmuşsa.
  if (donuktaKapali(command) && paraDonukMu(parsed.isGroup ? parsed.from : null)) {
    if (command.siber && parsed.isGroup) return
    await sock.sendMessage(parsed.from, { text: DONUK_MESAJI() }, { quoted: msg })
    return
  }

  const text = withoutPrefix.slice(name.length).trim()
  const args = miktarlariCoz(text ? text.split(/\s+/) : [])

  logger.info({ command: name, from: parsed.from, sender: parsed.sender }, t('Komut çalıştırılıyor', 'Running command'))

  try {
    await command.execute({
      sock,
      msg,
      args,
      text,
      from: parsed.from,
      sender: parsed.sender,
      parsed,
      // .help gibi komutlar kayıt defterine ve yetki durumuna ihtiyaç duyar.
      commands,
      isOwner: senderIsOwner,
    })
  } catch (err) {
    logger.error({ err, command: name }, t('Komut çalışırken hata', 'Error while running command'))
    if (command.siber && parsed.isGroup) return
    try {
      await sock.sendMessage(
        parsed.from,
        { text: t(`\`${PREFIX}${name}\` çalışırken bir hata oldu.`, `Something went wrong while running \`${PREFIX}${name}\`.`) },
        { quoted: msg },
      )
    } catch (sendErr) {
      logger.error({ err: sendErr }, t('Hata mesajı gönderilemedi', 'Could not send error message'))
    }
  }
}
