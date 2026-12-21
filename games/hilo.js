import { binlik } from '../lib/sayi.js'
import { randomInt } from 'node:crypto'
import logger from '../lib/logger.js'
import { kumarOde, xpCek } from '../lib/stats.js'
import { sonucSatirlari, sahipKurtarir } from '../lib/kumar.js'
import { trLower } from '../lib/turkishWords.js'
import { endGame, setLastMessage, startGame, touchGame } from './gameManager.js'
import { t } from '../lib/dil.js'

const SURE_MS = 3 * 60_000
// Her tahminin çarpanı adil oranın %97'sidir. Tahmin başına uygulandığı için
// uzun seri kasaya daha çok kaldırır; çekmek oyuncunun kararıdır.
const DONUS = 0.97
// Çarpan sınırsız büyüyebilirdi: bu noktada kazanç kendiliğinden çekilir.
export const HILO_TAVAN = 1000

const DEGERLER = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const RENKLER = ['♠', '♥', '♦', '♣']

/** Deste sonsuz sayılır: her kart bağımsız çekilir, sayarak avantaj alınamaz. */
export function kartCek(rnd = randomInt) {
  return { sira: rnd(13) + 1, renk: RENKLER[rnd(4)] }
}

export const kartYaz = (k) => `${DEGERLER[k.sira - 1]}${k.renk}`

/**
 * "Yüksek" aynı ya da daha yüksek, "düşük" aynı ya da daha düşük kart demektir.
 * @returns {number} tahminin tutma olasılığı
 */
export function hiloSans(sira, yon) {
  return yon === 'yüksek' ? (14 - sira) / 13 : sira / 13
}

/** Tek tahminin çarpanı; olasılık 1 ise (As'ta yüksek, Papaz'da düşük) tahmin anlamsızdır. */
export function hiloCarpani(sira, yon) {
  const p = hiloSans(sira, yon)
  return p >= 1 ? null : DONUS / p
}

export function hiloTuttu(onceki, yeni, yon) {
  return yon === 'yüksek' ? yeni >= onceki : yeni <= onceki
}

const goster = (c) => Math.floor(c * 100) / 100

function yonCoz(body) {
  const a = trLower(body.trim())
  if (['yüksek', 'yuksek', 'y', 'üst', 'ust', 'h', 'hi', 'high', 'higher', 'up'].includes(a)) return 'yüksek'
  if (['düşük', 'dusuk', 'd', 'alt', 'l', 'lo', 'low', 'lower', 'down'].includes(a)) return 'düşük'
  if (['geç', 'gec', 'pas', 'skip', 'pass'].includes(a)) return 'geç'
  if (['çek', 'cek', 'dur', 'al', 'cash', 'cashout', 'stop', 'take'].includes(a)) return 'çek'
  return null
}

// Tahmin adı ekranda dile göre yazılır, içeride Türkçe anahtardır.
const YON_ADI = { yüksek: t('yüksek', 'higher'), düşük: t('düşük', 'lower') }

function secenekler(state) {
  const s = state.kart.sira
  const satir = []
  for (const [yon, ok] of [['yüksek', '⬆️'], ['düşük', '⬇️']]) {
    const c = hiloCarpani(s, yon)
    if (c) satir.push(`${ok} \`${YON_ADI[yon]}\`: ${goster(state.carpan * c)}x (${t('%', '')}${Math.round(hiloSans(s, yon) * 100)}${t('', '%')})`)
  }
  return satir
}

function sonuclandir(state, odeme, sebep) {
  state.finished = true
  const s = kumarOde({ oyun: 'hilo', sonucId: state.sonucId, chatJid: state.chatJid, userJid: state.starterJid, bahis: state.bahis, odeme })
  const lines = ['🃏 *HI-LO*', '', `${t('Kartlar', 'Cards')}: ${state.gecmis.join(' ')}`, '', sebep]
  if (s) lines.push(...sonucSatirlari({ once: s.xp - s.fark, xp: s.xp, fark: s.fark, kesilen: s.kesilen, kasa: s.kasa }))
  else lines.push(t('❌ Sonuç yazılamadı.', '❌ Could not record the result.'))
  return { text: lines.join('\n') }
}

function nakitCek(state, sebep) {
  const c = goster(state.carpan)
  return sonuclandir(state, Math.floor(state.bahis * c), `${sebep} (${c}x)`)
}

function durumMesaji(state, ust) {
  return [
    ...ust,
    `🂠 ${t('Kart', 'Card')}: *${kartYaz(state.kart)}*  •  ${t('Şu an', 'Now')}: ${goster(state.carpan)}x = ${binlik(Math.floor(state.bahis * goster(state.carpan)))} XP`,
    '',
    ...secenekler(state),
    t('⏭️ `geç`: kartı değiştir, çarpan aynı  •  💰 `çek`', '⏭️ `skip`: change the card, same multiplier  •  💰 `cash`'),
  ].join('\n')
}

async function cevapAl({ sock, msg, parsed, state, body }) {
  const from = state.chatJid
  if (state.finished || parsed.sender !== state.starterJid) return

  const yaz = (content) => sock.sendMessage(from, content, { quoted: msg })
  const bitir = async (sonuc) => {
    endGame(from)
    await yaz(sonuc)
  }
  const devam = async (text) => {
    touchGame(from)
    const result = await yaz({ text })
    setLastMessage(from, result?.key?.id)
  }

  const yon = yonCoz(body)
  if (!yon) return devam(t('🃏 `yüksek`, `düşük`, `geç` ya da `çek` yaz.', '🃏 Type `higher`, `lower`, `skip` or `cash`.'))
  if (yon === 'çek') return bitir(nakitCek(state, t('💰 Parayı çektin', '💰 You cashed out')))

  let yeni = kartCek()
  // Sahibin gizli şansı: tutmayan kart bazen bir kez daha çekilir.
  if (yon !== 'geç' && state.sansli && hiloCarpani(state.kart.sira, yon) && !hiloTuttu(state.kart.sira, yeni.sira, yon) && sahipKurtarir()) yeni = kartCek()
  state.gecmis.push(kartYaz(yeni))

  if (yon === 'geç') {
    state.kart = yeni
    return devam(durumMesaji(state, [t('⏭️ Kart değişti.', '⏭️ Card changed.')]))
  }

  const c = hiloCarpani(state.kart.sira, yon)
  if (!c) {
    state.gecmis.pop()
    return devam(t(`🃏 ${kartYaz(state.kart)} üstünde \`${yon}\` her zaman tutar, oynanmaz. Öbürünü ya da \`geç\` yaz.`, `🃏 \`${YON_ADI[yon]}\` always wins on ${kartYaz(state.kart)}, so it is not allowed. Pick the other one or \`skip\`.`))
  }

  if (!hiloTuttu(state.kart.sira, yeni.sira, yon)) {
    return bitir(sonuclandir(state, 0, t(`💥 ${kartYaz(yeni)} geldi, \`${yon}\` tutmadı!`, `💥 ${kartYaz(yeni)} came, \`${YON_ADI[yon]}\` missed!`)))
  }

  state.carpan *= c
  state.kart = yeni
  if (state.carpan >= HILO_TAVAN) return bitir(nakitCek(state, t(`🏆 ${HILO_TAVAN}x tavanına ulaştın`, `🏆 You reached the ${HILO_TAVAN}x cap`)))

  await devam(durumMesaji(state, [t(`✅ ${kartYaz(yeni)} geldi!`, `✅ ${kartYaz(yeni)} came!`)]))
}

/** `.hilo` gövdesi. Çağıran miktarı ve boş oyun yuvasını denetlemiştir. */
export async function start({ sock, msg, from, sender, miktar, sansli = false }) {
  const yaz = (content) => sock.sendMessage(from, content, { quoted: msg })

  const cekim = xpCek({ chatJid: from, userJid: sender, miktar })
  if (!cekim) return yaz({ text: t('🃏 Masa şu an kapalı, sonra dene.', '🃏 The table is closed right now, try later.') })
  if (cekim.yetersiz) return yaz({ text: t(`🃏 O kadar XP'n yok. Senin XP'n: ${binlik(cekim.xp)}`, `🃏 You don't have that much XP. You have: ${binlik(cekim.xp)}`) })

  const kart = kartCek()
  const state = startGame(from, {
    type: 'hilo',
    starterJid: sender,
    lastMessageId: null,
    timeoutMs: SURE_MS,
    bahis: miktar,
    kart,
    carpan: 1,
    gecmis: [kartYaz(kart)],
    sansli,
    finished: false,
    onAnswer: cevapAl,
    summarize: (s) => nakitCek(s, t('🛑 Oyun elle bitirildi, kazanç çekildi', '🛑 The game was ended manually, winnings cashed out')),
    onTimeout: async () => {
      if (!state.finished) await sock.sendMessage(from, nakitCek(state, t('⏱️ Süre doldu, kazanç çekildi', '⏱️ Time is up, winnings cashed out')))
    },
  })

  if (!state) {
    kumarOde({ oyun: 'hilo', chatJid: from, userJid: sender, bahis: miktar, odeme: miktar })
    return yaz({ text: t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.') })
  }

  const result = await yaz({
    text: durumMesaji(state, [
      '🃏 *HI-LO*',
      `💸 ${t('Bahis', 'Bet')}: ${binlik(miktar)} XP`,
      t('Sıradaki kart aynı ya da yüksek mi, aynı ya da düşük mü?', 'Will the next card be the same or higher, or the same or lower?'),
      '',
    ]) + t('\n↩️ Bu mesaja yanıt ver. ⏱️ 3 dk', '\n↩️ Reply to this message. ⏱️ 3 min'),
  })

  const id = result?.key?.id
  if (!id) {
    logger.error({ from }, t('Oyun mesajının id\'si alınamadı, hi-lo iade edildi', 'Could not get game message id, hi-lo refunded'))
    endGame(from)
    kumarOde({ oyun: 'hilo', chatJid: from, userJid: sender, bahis: miktar, odeme: miktar })
    return yaz({ text: t('Oyun başlatılamadı, bahsin iade edildi.', 'The game could not start, your bet was refunded.') })
  }
  setLastMessage(from, id)
}
