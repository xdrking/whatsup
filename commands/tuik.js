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
    lines.push(`⏱️ Bugün açılıştan beri: ${degisim > 0 ? '+' : degisim < 0 ? '−' : ''}%${yuzde.format(Math.abs(degisim))} (anlık)`)
  }
  if (e.bozdurmaKur < e.kur * BOZDURMA_UYARI_ORANI) {
    lines.push(
      `⚠️ Bugün coin bozdurmayın: bozdurma ${binlik(bozdurmaDegeri(1, e.bozdurmaKur))} XP, gün açılış kuruna bağlı ve düşük kaldı.`
        + ' Yarın ilk mesajla güncellenir.',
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
    `🟠 Dolaşımdaki Suly: ${sulyYaz(suly.birim)} (≈ ${binlik(sulyDegeri(suly.birim, suly.usd, suly.kur))} XP)`,
  ]
}

function satir(etiket, oran) {
  if (oran === null) return `${etiket}: veri birikiyor`
  return `${etiket}: %${yuzde.format(oran)} (resmi: %${yuzde.format(oran / 2)})`
}

export default {
  name: 'tüik',
  aliases: ['tuik', 'enflasyon'],
  description: 'Gruptaki para, enflasyon, coin kuru ve en zenginler',
  usage: '.tüik',
  details: [
    'Para, üyelerin cüzdan ve bankasıdır, bot hariçtir. Kasa botun cüzdanı ve bankasıdır. Enflasyon günlük kayıtlardan hesaplanır.',
    'Günlük ve haftalık enflasyon günün ilk mesajındaki kayda göredir, gün içinde değişmez. Gün içindeki değişimi "Bugün açılıştan beri" satırı gösterir.',
    '"Resmi" oran şakadır, gerçeğin yarısıdır.',
  ],
  category: 'ekonomi',
  cooldown: 10,
  ownerOnly: false,

  async execute({ sock, msg, from, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const e = ekonomiDurumu({ chatJid: from })
      if (!e) return await yaz('📊 Kurum şu an kapalı, sonra dene.')

      await yaz(
        [
          '📊 *TÜİK Ekonomi Bülteni*',
          '',
          `💰 Piyasadaki para: ${binlik(e.anlik)} XP`,
          `🪙 Anlık coin kuru: ${binlik(e.kur)} XP`,
          `🌐 Piyasa olayı: ${piyasaOlayi(from, Date.now()).ad}`,
          ...sulySatirlari(e.suly),
          `🏦 Merkez bankası kasası: ${binlik(e.kasa)} XP`,
          `💳 Açık kredi: ${binlik(e.kredi.toplam)} XP (${e.kredi.adet} kişi)`,
          `💼 Bugün ödenen maaş: ${binlik(e.maas)} XP`,
          satir('📈 Günlük enflasyon (dün → bugün açılış)', enflasyon(e.arz, e.dun)),
          satir('📅 Haftalık enflasyon (açılışa göre)', enflasyon(e.arz, e.hafta)),
          ...uyariSatirlari(e),
          '',
          '🏆 *En zenginler*',
          ...e.zenginler.map((z, i) => `${i + 1}. ${displayName(z.user_jid)} — ${binlik(z.servet)} XP`),
        ].join('\n'),
      )
    } catch (err) {
      logger.error({ err, from }, '.tüik başarısız')
      await yaz(t('📊 Bir şeyler ters gitti.', '📊 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, '.tüik hata mesajı gönderilemedi'),
      )
    }
  },
}
