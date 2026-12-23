import { requireGroup } from '../lib/group.js'
import { MIN_BAHIS, MIN_KUMAR_BAKIYESI } from '../lib/kumar.js'
import logger from '../lib/logger.js'
import { kartMetni, ODUL_ADI } from '../lib/ortakBot.js'
import { BASLAT, baslatMetni, KATIL, masayaOtur, saniye } from '../lib/ortakKomut.js'
import { binlik } from '../lib/sayi.js'
import { displayName } from '../lib/target.js'
import { ARALIK_MS, AZAMI_KART, LOBI_MS, PAYLAR, tombalaBaslat, tombalaDurumu, tombalaKatil } from '../lib/tombala.js'
import { trLower } from '../lib/turkishWords.js'
import { t } from '../lib/dil.js'

const kartlar = (bilet, cikan) => bilet.veri.map((k) => kartMetni(k, cikan)).join('\n')
const paylar = PAYLAR.map((p, i) => `${ODUL_ADI[i]} ${t(`%${p * 100}`, `${p * 100}%`)}`).join(', ')

function durumMetni(d, ben, now) {
  const benim = d.biletler.find((b) => b.user_jid === ben)
  if (d.faz === 'lobi') {
    return [
      t(`🎱 *TOMBALA* başlamasına ${saniye(d.baslangic - now)} sn`, `🎱 *BINGO* starts in ${saniye(d.baslangic - now)} s`),
      t(`Kart ${binlik(d.fiyat)} XP, havuz ${binlik(d.havuz)} XP`, `Card ${binlik(d.fiyat)} XP, pot ${binlik(d.havuz)} XP`),
      ...d.biletler.map((b) => `• ${displayName(b.user_jid)}: ${t(`${b.adet} kart`, `${b.adet} card(s)`)}`),
      '', t('Katıl: `.tombala katıl` ya da `.tombala katıl 3`', 'Join: `.bingo join` or `.bingo join 3`'),
    ].join('\n')
  }
  if (d.faz === 'oyun') {
    return [
      t(`🎱 *TOMBALA* ${d.cikan.length} numara çıktı`, `🎱 *BINGO* ${d.cikan.length} numbers drawn`),
      d.cikan.length ? d.cikan.join(' ') : t('İlk numara geliyor.', 'The first number is coming.'),
      ...(benim ? ['', kartlar(benim, d.cikan), t(`Tombalaya ${benim.kalan} numara kaldı.`, `${benim.kalan} numbers to bingo.`)] : []),
    ].join('\n')
  }
  return t('🎱 Açık masa yok. Aç: `.tombala 5m` (kart fiyatı) ya da `.tombala 5m 3` (3 kart)', '🎱 No open table. Open one: `.bingo 5m` (card price) or `.bingo 5m 3` (3 cards)')
}

export default {
  name: 'tombala',
  en: 'bingo',
  aliases: [],
  description: t('Bütün grupla tombala: çinko ve tombala havuzu alır', 'Bingo with the whole group: lines and bingo win the pot'),
  usage: t('.tombala <kart fiyatı> [kart sayısı]  —  .tombala katıl [kart sayısı]', '.bingo <card price> [cards]  —  .bingo join [cards]'),
  details: t([
    '🎱 *Nasıl oynanır*',
    `1. \`.tombala 5m\` masayı açar, kart 5 milyon XP olur. Başlamasına ${LOBI_MS / 1000} saniye var.`,
    `2. Herkes \`.tombala katıl\` yazar ya da panelden oturur (Kumarhane › Tombala). Kişi başı en çok ${AZAMI_KART} kart: \`.tombala katıl 3\``,
    `3. Bot ${ARALIK_MS / 1000} saniyede bir numara çeker (1-90). Kartların kendiliğinden işaretlenir, bir şey yazman gerekmez.`,
    `💰 *Havuz:* ${paylar}`,
    '1. çinko: bir satırı ilk dolduran. 2. çinko: iki satırı ilk dolduran. Tombala: kartın tamamı. Aynı numarada tamamlayanlar bölüşür.',
    'Bütün para oyuncular arasında döner, kasa pay almaz.',
    '👀 Kartlarına bakmak için `.tombala`, beklemeden başlatmak için (masayı açan) `.tombala başlat`',
    `En az 2 kişi gerekir, gelmezse para iade edilir. Kart en az ${MIN_BAHIS} XP, cüzdanda en az ${MIN_KUMAR_BAKIYESI} XP olmalı.`,
  ], [
    '🎱 *How to play*',
    `1. \`.bingo 5m\` opens a table with cards at 5 million XP. It starts in ${LOBI_MS / 1000} seconds.`,
    `2. Everyone types \`.bingo join\` or joins from the panel (Casino › Bingo). Up to ${AZAMI_KART} cards each: \`.bingo join 3\``,
    `3. The bot draws a number (1-90) every ${ARALIK_MS / 1000} seconds. Your cards are marked automatically, you don't have to type anything.`,
    `💰 *Pot:* ${paylar}`,
    '1st line: first to complete a row. 2nd line: first to complete two rows. Bingo: the full card. Ties share the prize.',
    'All the money moves between players, the house takes nothing.',
    '👀 See your cards with `.bingo`; whoever opened the table can start early with `.bingo start`',
    `At least 2 players are needed, otherwise bets are refunded. Cards cost at least ${MIN_BAHIS} XP, and you need at least ${MIN_KUMAR_BAKIYESI} XP in your wallet.`,
  ]),
  category: 'kumar',
  cooldown: 2,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    const now = Date.now()
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })
    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return
      if (!args.length) return await yaz(durumMetni(tombalaDurumu(from, now), sender, now))
      const ilk = trLower(args[0])
      if (BASLAT.has(ilk)) return await yaz(`🎱 ${baslatMetni(tombalaBaslat({ chatJid: from, userJid: sender, now }))}`)

      const katilim = KATIL.has(ilk)
      const adet = args[1] === undefined ? 1 : Number(args[1])
      if (!Number.isInteger(adet) || adet < 1 || adet > AZAMI_KART) return await yaz(t(`🎱 Kart sayısı 1-${AZAMI_KART} olmalı.`, `🎱 The number of cards must be 1-${AZAMI_KART}.`))
      const s = masayaOtur({ katil: tombalaKatil, chatJid: from, userJid: sender, fiyatArg: katilim ? '' : args[0], adet, kaynak: 'wa', now })
      if (s.hata) return await yaz(`🎱 ${s.hata}`)
      return await yaz([
        s.acti ? t('🎱 *TOMBALA MASASI AÇILDI*', '🎱 *BINGO TABLE OPENED*') : t(`🎱 *Masadasın!* ${s.kisi} kişi var.`, `🎱 *You're in!* ${s.kisi} players.`),
        t(`🎫 ${s.bilet.adet} kart, toplam ${binlik(s.bilet.miktar)} XP`, `🎫 ${s.bilet.adet} card(s), ${binlik(s.bilet.miktar)} XP in total`),
        kartlar(s.bilet),
        t(`⏳ Başlamasına ${saniye(s.baslangic - now)} sn`, `⏳ Starts in ${saniye(s.baslangic - now)} s`),
        ...(s.acti ? [t('Herkes katılabilir: `.tombala katıl`, panelden de.', 'Anyone can join: `.bingo join`, or from the panel.')] : []),
      ].join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('Tombala komutu başarısız', 'Bingo command failed'))
      await yaz(t('🎱 Bir şeyler ters gitti.', '🎱 Something went wrong.')).catch((e) => logger.error({ err: e }, t('Tombala hata mesajı gönderilemedi', 'Could not send bingo error message')))
    }
  },
}
