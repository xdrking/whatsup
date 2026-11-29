import { bozdurmaDegeri } from '../lib/coin.js'
import { sulyDegeri, sulyFiyati, sulyYaz } from '../lib/kripto.js'
import { piyasaOlayi } from '../lib/olay.js'
import { requireGroup } from '../lib/group.js'
import { binlik } from '../lib/sayi.js'
import { ekonomiDurumu } from '../lib/stats.js'
import { displayName } from '../lib/target.js'
import logger from '../lib/logger.js'
import { t, YEREL } from '../lib/dil.js'

const yuzde = new Intl.NumberFormat(YEREL, { maximumFractionDigits: 1 })

function enflasyon(simdi, onceki) {
  return onceki?.arz ? ((simdi - onceki.arz) / onceki.arz) * 100 : null
}

// Bozdurma, anlık kurun bu oranının altındaysa uyarı çıkar: gün açılış kuru geride kalmıştır.
const BOZDURMA_UYARI_ORANI = 0.8

/**
 * Bültenin açıklama satırları. Enflasyon gün açılışındaki kayıttan hesaplandığı için gün
 * içindeki değişim ayrıca yazılır; yoksa düşen para "enflasyon düşmüyor" diye okunuyordu.
 */
export function uyariSatirlari(e) {
  const lines = []
  if (e.arz) {
    const degisim = enflasyon(e.anlik, { arz: e.arz })
    lines.push(t(`⏱️ Bugün açılıştan beri: ${degisim > 0 ? '+' : degisim < 0 ? '−' : ''}%${yuzde.format(Math.abs(degisim))} (anlık)`, `⏱️ Since today\'s open: ${degisim > 0 ? '+' : degisim < 0 ? '−' : ''}${yuzde.format(Math.abs(degisim))}% (live)`))
  }
  if (e.bozdurmaKur < e.kur * BOZDURMA_UYARI_ORANI) {
    lines.push(
      t(`⚠️ Bugün coin bozdurmayın: bozdurma ${binlik(bozdurmaDegeri(1, e.bozdurmaKur))} XP, gün açılış kuruna bağlı ve düşük kaldı.`, `⚠️ Don\'t cash in coins today: cash-in is ${binlik(bozdurmaDegeri(1, e.bozdurmaKur))} XP, tied to today\'s opening rate and lagging behind.`)
        + t(' Yarın ilk mesajla güncellenir.', ' It updates with tomorrow\'s first message.'),
    )
  }
  return lines
}

const dolar = new Intl.NumberFormat(YEREL, { maximumFractionDigits: 0 })

/** Suly'nin son işlem fiyatı, XP karşılığı ve üyelerin elindeki toplamı. Fiyat hiç çekilmediyse satır yok. */
export function sulySatirlari(suly) {
  if (!suly?.usd) return []
  return [
    `🟠 Suly: $${dolar.format(suly.usd)} · 1 Suly = ${binlik(Math.floor(sulyFiyati(suly.usd, suly.kur)))} XP`,
    t(`🟠 Dolaşımdaki Suly: ${sulyYaz(suly.birim)} (≈ ${binlik(sulyDegeri(suly.birim, suly.usd, suly.kur))} XP)`, `🟠 Suly in circulation: ${sulyYaz(suly.birim)} (≈ ${binlik(sulyDegeri(suly.birim, suly.usd, suly.kur))} XP)`),
  ]
}

function satir(etiket, oran) {
  if (oran === null) return t(`${etiket}: veri birikiyor`, `${etiket}: collecting data`)
  return t(`${etiket}: %${yuzde.format(oran)} (resmi: %${yuzde.format(oran / 2)})`, `${etiket}: ${yuzde.format(oran)}% (official: ${yuzde.format(oran / 2)}%)`)
}

export default {
  name: 'tüik',
  aliases: ['tuik', 'enflasyon'],
  en: 'economy',
  description: t('Gruptaki para, enflasyon, coin kuru ve en zenginler', 'The group\'s money supply, inflation, coin rate and the richest'),
  usage: t('.tüik', '.economy'),
  details: t([
    'Para, üyelerin cüzdan ve bankasıdır, bot hariçtir. Kasa botun cüzdanı ve bankasıdır. Enflasyon günlük kayıtlardan hesaplanır.',
    'Günlük ve haftalık enflasyon günün ilk mesajındaki kayda göredir, gün içinde değişmez. Gün içindeki değişimi "Bugün açılıştan beri" satırı gösterir.',
    '"Resmi" oran şakadır, gerçeğin yarısıdır.',
  ], [
    'Money is members\' wallets and banks, the bot excluded. The vault is the bot\'s wallet and bank. Inflation is calculated from daily records.',
    'Daily and weekly inflation follow the record from the first message of the day and don\'t change during the day. The "Since today\'s open" line shows the change during the day.',
    'The "official" rate is a joke, half of the real one.',
  ]),
  category: 'ekonomi',
  cooldown: 10,
  ownerOnly: false,

  async execute({ sock, msg, from, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const e = ekonomiDurumu({ chatJid: from })
      if (!e) return await yaz(t('📊 Kurum şu an kapalı, sonra dene.', '📊 The bureau is closed right now, try later.'))

      await yaz(
        [
          t('📊 *TÜİK Ekonomi Bülteni*', '📊 *Statistics Bureau Economic Bulletin*'),
          '',
          t(`💰 Piyasadaki para: ${binlik(e.anlik)} XP`, `💰 Money supply: ${binlik(e.anlik)} XP`),
          t(`🪙 Anlık coin kuru: ${binlik(e.kur)} XP`, `🪙 Live coin rate: ${binlik(e.kur)} XP`),
          t(`🌐 Piyasa olayı: ${piyasaOlayi(from, Date.now()).ad}`, `🌐 Market event: ${piyasaOlayi(from, Date.now()).ad}`),
          ...sulySatirlari(e.suly),
          t(`🏦 Merkez bankası kasası: ${binlik(e.kasa)} XP`, `🏦 Central bank vault: ${binlik(e.kasa)} XP`),
          t(`💳 Açık kredi: ${binlik(e.kredi.toplam)} XP (${e.kredi.adet} kişi)`, `💳 Open loans: ${binlik(e.kredi.toplam)} XP (${e.kredi.adet} people)`),
          t(`💼 Bugün ödenen maaş: ${binlik(e.maas)} XP`, `💼 Salaries paid today: ${binlik(e.maas)} XP`),
          satir(t('📈 Günlük enflasyon (dün → bugün açılış)', '📈 Daily inflation (yesterday → today\'s open)'), enflasyon(e.arz, e.dun)),
          satir(t('📅 Haftalık enflasyon (açılışa göre)', '📅 Weekly inflation (by opening)'), enflasyon(e.arz, e.hafta)),
          ...uyariSatirlari(e),
          '',
          t('🏆 *En zenginler*', '🏆 *Richest*'),
          ...e.zenginler.map((z, i) => `${i + 1}. ${displayName(z.user_jid)} — ${binlik(z.servet)} XP`),
        ].join('\n'),
      )
    } catch (err) {
      logger.error({ err, from }, t('.tüik başarısız', '.tüik failed'))
      await yaz(t('📊 Bir şeyler ters gitti.', '📊 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.tüik hata mesajı gönderilemedi', '.tüik could not send error message')),
      )
    }
  },
}
