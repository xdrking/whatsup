import { AZAMI_KISI, bomAt, bomBaslat, bomDurumu, bomKatil, LOBI_MS } from '../lib/bom.js'
import { requireGroup, requireGroupMetadata, uyeKimligiBul } from '../lib/group.js'
import { MIN_BAHIS, MIN_KUMAR_BAKIYESI } from '../lib/kumar.js'
import logger from '../lib/logger.js'
import { saniyeYaz } from '../lib/ortakBot.js'
import { BASLAT, baslatMetni, KATIL, masayaOtur, saniye } from '../lib/ortakKomut.js'
import { binlik } from '../lib/sayi.js'
import { displayName, resolveTargets } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import { t } from '../lib/dil.js'

const AT = new Set(['at', 'fırlat', 'firlat', 'ver', 'throw', 'pass'])

function durumMetni(d, now) {
  if (d.faz === 'lobi') {
    return [
      t(`💣 *BOM* başlamasına ${saniye(d.baslangic - now)} sn`, `💣 *BOMB* starts in ${saniye(d.baslangic - now)} s`),
      t(`Giriş ${binlik(d.fiyat)} XP, havuz ${binlik(d.havuz)} XP`, `Entry ${binlik(d.fiyat)} XP, pot ${binlik(d.havuz)} XP`),
      ...d.biletler.map((b) => `• ${displayName(b.user_jid)}`), '', t('Katıl: `.bom katıl`', 'Join: `.bomb join`'),
    ].join('\n')
  }
  if (d.faz === 'oyun') {
    return [
      t(`💣 Bomba *${displayName(d.tutan)}* elinde.`, `💣 *${displayName(d.tutan)}* has the bomb.`),
      ...d.biletler.map((b) => `• ${displayName(b.user_jid)}: ${saniyeYaz(d.sureler[b.user_jid])}`),
    ].join('\n')
  }
  return t('💣 Açık masa yok. Aç: `.bom 5m`', '💣 No open table. Open one: `.bomb 5m`')
}

export default {
  name: 'bom',
  en: 'bomb',
  aliases: ['bomba'],
  description: t('Elden ele bomba: tuttukça pay kazan, elinde patlamasın', 'Pass the bomb: earn a share while you hold it, don\'t let it blow up'),
  usage: t('.bom <miktar>  —  .bom katıl  —  .bom at [@kişi]', '.bomb <amount>  —  .bomb join  —  .bomb throw [@person]'),
  details: t([
    '💣 *Nasıl oynanır*',
    `1. \`.bom 5m\` masayı açar, giriş 5 milyon XP olur. Başlamasına ${LOBI_MS / 1000} saniye var. Diğerleri \`.bom katıl\` yazar ya da panelden oturur (Kumarhane › Bom). 2-${AZAMI_KISI} kişi.`,
    '2. Bomba rastgele birinin elinde başlar. Fitilin ne zaman biteceğini kimse bilmez.',
    '3. Bomba sendeyken `.bom at` rastgele birine, `.bom at @kişi` istediğine atar. Sana atana geri atamazsın.',
    '💰 *Para:* bombayı tuttuğun her saniye payını büyütür. Patlayınca elinde olan her şeyini kaybeder, havuz ötekilere tuttukları süreye göre bölünür. Hiç tutmayan pay alamaz.',
    'Yani hemen atarsan az kazanırsın, çok tutarsan elinde patlar.',
    'Bütün para oyuncular arasında döner, kasa pay almaz. Masayı açan `.bom başlat` ile beklemeden başlatır.',
    `En az ${MIN_BAHIS} XP basılır, cüzdanda en az ${MIN_KUMAR_BAKIYESI} XP olmalı.`,
  ], [
    '💣 *How to play*',
    `1. \`.bomb 5m\` opens a table with a 5 million XP entry. It starts in ${LOBI_MS / 1000} seconds. Others type \`.bomb join\` or join from the panel (Casino › Bomb). 2-${AZAMI_KISI} players.`,
    '2. The bomb starts in a random player\'s hands. Nobody knows how long the fuse is.',
    '3. When you have it, `.bomb throw` sends it to a random player, `.bomb throw @person` to the one you pick. You can\'t throw it straight back.',
    '💰 *Money:* every second you hold it grows your share. Whoever is holding it when it explodes loses everything, and the pot is split between the others by the time they held it. If you never held it you get nothing.',
    'Throw too early and you earn little, hold too long and it blows up on you.',
    'All the money moves between players, the house takes nothing. Whoever opened the table can start early with `.bomb start`.',
    `Minimum bet ${MIN_BAHIS} XP, and you need at least ${MIN_KUMAR_BAKIYESI} XP in your wallet.`,
  ]),
  category: 'kumar',
  // Kısa tutulur: bomba eldeyken beklemeye takılmak haksızlık olurdu, atışın kendi en az tutma süresi vardır.
  cooldown: 1,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    const now = Date.now()
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })
    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return
      if (!args.length) return await yaz(durumMetni(bomDurumu(from, now), now))
      const ilk = trLower(args[0])

      if (AT.has(ilk)) {
        const [ham] = resolveTargets({ ...parsed, quoted: null })
        let hedef = ham ?? null
        if (hedef && !bomDurumu(from, now).biletler.some((b) => b.user_jid === hedef)) {
          const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
          if (!metadata) return
          hedef = uyeKimligiBul(metadata, hedef) ?? hedef
        }
        const s = bomAt({ chatJid: from, userJid: sender, hedef, now })
        if (!s) return await yaz(t('💣 Atılamadı, yeniden dene.', '💣 Could not throw it, try again.'))
        if (s.yok) return await yaz(t('💣 Süren bir masada değilsin.', '💣 You are not in a running game.'))
        if (s.degil) return await yaz(t(`💣 Bomba sende değil, ${displayName(s.degil)} tutuyor.`, `💣 You don't have the bomb, ${displayName(s.degil)} does.`))
        if (s.bulunamadi) return await yaz(t('💣 O kişi masada değil.', '💣 That person is not at the table.'))
        if (s.geri) return await yaz(t('💣 Sana atana geri atamazsın, başkasını seç.', '💣 You can\'t throw it straight back, pick someone else.'))
        if (s.erken) return await yaz(t('💣 Daha yeni aldın, bir saniye tut.', '💣 You just got it, hold it for a second.'))
        // Yeni tutan masa haberinde yazılır (lib/ortakBot.js); atana yalnızca tepki gider, grup dolmasın.
        return await sock.sendMessage(from, { react: { text: '💨', key: msg.key } })
      }
      if (BASLAT.has(ilk)) return await yaz(`💣 ${baslatMetni(bomBaslat({ chatJid: from, userJid: sender, now }))}`)

      const s = masayaOtur({ katil: bomKatil, chatJid: from, userJid: sender, fiyatArg: KATIL.has(ilk) ? '' : args[0], kaynak: 'wa', now })
      if (s.hata) return await yaz(`💣 ${s.hata}`)
      return await yaz([
        s.acti ? t('💣 *BOM MASASI AÇILDI*', '💣 *BOMB TABLE OPENED*') : t(`💣 *Masadasın!* ${s.kisi} kişi var.`, `💣 *You're in!* ${s.kisi} players.`),
        t(`🎫 Giriş ${binlik(s.fiyat)} XP, başlamasına ${saniye(s.baslangic - now)} sn`, `🎫 Entry ${binlik(s.fiyat)} XP, starts in ${saniye(s.baslangic - now)} s`),
        ...(s.acti ? ['', t('Katıl: `.bom katıl`, panelden de olur.', 'Join: `.bomb join`, or from the panel.'), t('Bomba sana gelince `.bom at` ya da `.bom at @kişi`. Tuttukça payın büyür, patlarsa hepsi gider.', 'When you get the bomb: `.bomb throw` or `.bomb throw @person`. Holding it grows your share, but if it explodes you lose it all.')] : []),
      ].join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('Bom komutu başarısız', 'Bomb command failed'))
      await yaz(t('💣 Bir şeyler ters gitti.', '💣 Something went wrong.')).catch((e) => logger.error({ err: e }, t('Bom hata mesajı gönderilemedi', 'Could not send bomb error message')))
    }
  },
}
