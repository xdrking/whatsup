// Merkez Bankası soygunu: lobi yanıtla dolar, kuran başlatır. Kurallar lib/yeralti.js'te, para
// lib/stats.js:vurgunYap()'tadır. Lobide hiçbir şey harcanmaz; `.oyunbitir` ve zaman aşımı yalnızca lobiyi kapatır.
import { sureYaz } from '../commands/cark.js'
import { HAPIS_SAATI } from '../lib/hapis.js'
import logger from '../lib/logger.js'
import { binlik } from '../lib/sayi.js'
import { botGonderisi } from '../lib/sosyal.js'
import { vurgunYap } from '../lib/stats.js'
import { displayName, mentionOf } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import { rolBul, rolKoduyla, ROLLER, VURGUN_EN_AZ, VURGUN_LOBI_MS } from '../lib/yeralti.js'
import { endGame, setLastMessage, startGame } from './gameManager.js'
import { t } from '../lib/dil.js'

const ekipListesi = (state) => ROLLER
  .map((r) => [r, state.ekip.find((u) => u.rol === r.kod)])
  .map(([r, u]) => `${r.ad}: ${u ? mentionOf(u.jid) : '—'}`)
  .join('\n')

function engelMetni({ engel, jid, bitis }) {
  const kim = jid ? mentionOf(jid) : ''
  const kalan = bitis ? sureYaz(bitis - Date.now()) : ''
  return {
    bekle: t(`🚓 Merkez Bankası polis kaynıyor, ${kalan} kaldı.`, `🚓 The Central Bank is crawling with police, ${kalan} left.`),
    'kasa-bos': t('🏦 Kasa tam takır, soyacak bir şey yok.', '🏦 The vault is bone dry, nothing to steal.'),
    hapis: t(`🚔 ${kim} hapiste (${kalan}). \`çık\` yazsın ya da beklesin.`, `🚔 ${kim} is in jail (${kalan}). They should type \`leave\` or wait.`),
    'hacker-yok': t(`💻 ${kim} hacker'sız gelmiş. \`.sulymarket\``, `💻 ${kim} showed up without a hacker. \`.sulymarket\``),
    'cilingir-yok': t(`🗝️ ${kim} çilingir almamış. \`.sulymarket\``, `🗝️ ${kim} didn't buy a lockpick. \`.sulymarket\``),
    'silah-yok': t(`🔫 ${kim} silahlı bir çetede değil. \`.sulymarket\``, `🔫 ${kim} is not in an armed gang. \`.sulymarket\``),
  }[engel]
}

async function sonuc(state, s, yaz) {
  if (s.basarili) {
    botGonderisi(state.chatJid, t(`🏦 Merkez Bankası soyuldu! Ekip ${binlik(s.toplam)} XP ile kaçtı: ${state.ekip.map((u) => displayName(u.jid)).join(', ')}`, `🏦 The Central Bank was robbed! The crew got away with ${binlik(s.toplam)} XP: ${state.ekip.map((u) => displayName(u.jid)).join(', ')}`))
    return yaz([
      t('🏦💥 *VURGUN BAŞARILI!*', '🏦💥 *HEIST SUCCESSFUL!*'),
      t(`Şans %${s.sans} idi. Hazineden *${binlik(s.toplam)} XP* çıktı.`, `The odds were ${s.sans}%. *${binlik(s.toplam)} XP* left the treasury.`),
      '',
      ...state.ekip.map((u) => `${rolKoduyla(u.rol).ad} ${mentionOf(u.jid)}: +${binlik(s.pay)} XP`),
    ].join('\n'), state.ekip.map((u) => u.jid))
  }
  return yaz([
    t('🚨 *VURGUN PATLADI!*', '🚨 *THE HEIST BLEW UP!*'),
    t(`Şans %${s.sans} idi, polis kapıda bekliyormuş.`, `The odds were ${s.sans}%, the police were waiting at the door.`),
    '',
    ...s.yakalananlar.map((y) => t(`🚔 ${mentionOf(y.jid)}: ${HAPIS_SAATI} saat hapis, kefalet ${binlik(y.kefalet)} XP`, `🚔 ${mentionOf(y.jid)}: ${HAPIS_SAATI} hours in jail, bail ${binlik(y.kefalet)} XP`)),
    ...s.kacanlar.map((jid) => t(`🛰️ ${mentionOf(jid)} VPN'iyle iz bırakmadan kaçtı`, `🛰️ ${mentionOf(jid)} escaped without a trace thanks to their VPN`)),
  ].join('\n'), state.ekip.map((u) => u.jid))
}

async function cevapAl({ sock, msg, parsed, state, body }) {
  if (state.finished) return
  const yaz = (text, mentions = []) => sock.sendMessage(state.chatJid, { text, mentions }, { quoted: msg })
  const jidler = () => state.ekip.map((u) => u.jid)
  const metin = trLower(body.trim())
  const ben = state.ekip.find((u) => u.jid === parsed.sender)

  if (['çık', 'cik', 'kaç', 'kac', 'leave', 'quit'].includes(metin)) {
    if (!ben) return
    state.ekip = state.ekip.filter((u) => u !== ben)
    return yaz(t(`🚪 ${mentionOf(parsed.sender)} ekipten çıktı.\n\n${ekipListesi(state)}`, `🚪 ${mentionOf(parsed.sender)} left the crew.\n\n${ekipListesi(state)}`), [parsed.sender, ...jidler()])
  }

  if (['başla', 'basla', 'başlat', 'baslat', 'start', 'go'].includes(metin)) {
    if (parsed.sender !== state.starterJid) return yaz(t('🏦 Vurgunu yalnızca kuran başlatır.', '🏦 Only the creator can start the heist.'))
    if (state.ekip.length < VURGUN_EN_AZ) return yaz(t(`🏦 En az ${VURGUN_EN_AZ} kişi gerekiyor, şu an ${state.ekip.length}.`, `🏦 At least ${VURGUN_EN_AZ} people needed, now ${state.ekip.length}.`))
    const s = vurgunYap({ chatJid: state.chatJid, ekip: state.ekip })
    if (!s) return yaz(t('🏦 Plan suya düştü, sonra dene.', '🏦 The plan fell apart, try later.'))
    if (s.engel) return yaz(engelMetni(s), s.jid ? [s.jid] : [])
    state.finished = true
    endGame(state.chatJid)
    return sonuc(state, s, yaz)
  }

  const rol = rolBul(metin)
  if (!rol) return yaz(t(`🏦 Rolünü yaz: ${ROLLER.map((r) => `\`${r.adlar[0]}\``).join(', ')}. Çıkmak için \`çık\`.`, `🏦 Type your role: ${ROLLER.map((r) => `\`${r.adlar[0]}\``).join(', ')}. Type \`leave\` to leave.`))
  if (state.ekip.some((u) => u.rol === rol.kod && u !== ben)) return yaz(`${rol.ad} dolu.`)
  // setLastMessage çağrılmaz: herkes baştaki lobi mesajına yanıt vermeye devam etsin.
  state.ekip = [...state.ekip.filter((u) => u !== ben), { jid: parsed.sender, rol: rol.kod }]
  return yaz(ekipListesi(state), jidler())
}

/** `.vurgun` gövdesi; komut boş oyun yuvasını ve bekleme süresini denetlemiştir. */
export async function start({ sock, msg, from, sender }) {
  const iptal = { text: t('🏦 Vurgun lobisi kapandı, ekip toplanamadı. Kimse bir şey harcamadı.', '🏦 The heist lobby closed, the crew didn\'t come together. Nobody spent anything.') }
  const state = startGame(from, {
    type: 'vurgun',
    starterJid: sender,
    lastMessageId: null,
    timeoutMs: VURGUN_LOBI_MS,
    ekip: [],
    finished: false,
    onAnswer: cevapAl,
    summarize: () => iptal,
    onTimeout: async () => {
      if (!state.finished) await sock.sendMessage(from, iptal)
    },
  })
  if (!state) return sock.sendMessage(from, { text: t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.') }, { quoted: msg })

  const result = await sock.sendMessage(from, {
    text: [
      t('🏦 *MERKEZ BANKASI VURGUNU*', '🏦 *CENTRAL BANK HEIST*'),
      t(`${mentionOf(sender)} ekip topluyor! En az ${VURGUN_EN_AZ} kişi.`, `${mentionOf(sender)} is putting a crew together! At least ${VURGUN_EN_AZ} people.`),
      '',
      ...ROLLER.map((r) => `${r.ad} — ${r.not}`),
      '',
      t(`↩️ Bu mesaja rolünü yanıtla: ${ROLLER.map((r) => r.adlar[0]).join(', ')}`, `↩️ Reply to this message with your role: ${ROLLER.map((r) => r.adlar[0]).join(', ')}`),
      t(`Kuran da rol seçer, sonra \`başla\` yazar. ${VURGUN_LOBI_MS / 60_000} dk sonra lobi kapanır.`, `The creator picks a role too, then types \`start\`. The lobby closes in ${VURGUN_LOBI_MS / 60_000} min.`),
    ].join('\n'),
    mentions: [sender],
  }, { quoted: msg })

  const id = result?.key?.id
  if (!id) {
    logger.error({ from }, t('Oyun mesajının id\'si alınamadı, vurgun iptal edildi', 'Could not get game message id, heist cancelled'))
    endGame(from)
    return
  }
  setLastMessage(from, id)
}
