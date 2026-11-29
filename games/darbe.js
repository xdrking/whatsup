// Darbe akışı: grup duyurusu, üyelere özel mesaj, yanıtla destek/karşı, 10 dk sonra sonuç.
// Oyun yuvasını (gameManager) tutmaz: darbe oyunları kilitlemesin ve `.oyunbitir` ile durdurulamasın.
// Durum yalnızca bellektedir; bot yeniden başlarsa yönetim yine sahipte kalır, ceza ve ödül işlenmez.
import { jidNormalizedUser } from '@whiskeysockets/baileys'
import { DARBE_BORSA_DUSUS, DARBE_SURE_MS, DARBE_YUZDE, darbeOyu } from '../lib/devlet.js'
import { MULKLER } from '../lib/mulk.js'
import { binlik } from '../lib/sayi.js'
import { botGonderisi } from '../lib/sosyal.js'
import { botHesabiMi, darbeSonuc } from '../lib/stats.js'
import { displayName, mentionOf } from '../lib/target.js'
import logger from '../lib/logger.js'
import { sulyYaz } from '../lib/kripto.js'
import { t } from '../lib/dil.js'

// Özel mesajlar arasında beklenir: kısa sürede çok kişiye yazmak numarayı ban riskine sokar.
const DM_ARASI_MS = 3000

const darbeler = new Map()

export const darbeSuruyor = (chatJid) => darbeler.has(chatJid)

const bekle = (ms) => new Promise((r) => setTimeout(r, ms))

function tehdit(odul) {
  return [
    t(`✅ Destek verenlere hazineden *${binlik(odul)} XP* ödül verilecektir.`, `✅ Supporters will get a *${binlik(odul)} XP* reward from the treasury.`),
    t(`❌ Destek vermeyenlerin banka ve cüzdanlarının, coinlerinin ve Suly'lerinin %${DARBE_YUZDE.banka}'ına, mülklerinin 3'te 2'sine devlet adına el konulacaktır.`, `❌ Everyone who doesn\'t support will have ${DARBE_YUZDE.banka}% of their bank, wallet, coins and Suly and two thirds of their property seized by the state.`),
    t(`📉 Darbeyle birlikte borsadaki hisseler %${DARBE_BORSA_DUSUS[0]}-${DARBE_BORSA_DUSUS[1]} değer kaybedecek.`, `📉 With the coup, stocks will lose ${DARBE_BORSA_DUSUS[0]}-${DARBE_BORSA_DUSUS[1]}% of their value.`),
  ]
}

/** Numarası bilinen üyeye numarasından yazılır: LID'e özel mesaj her zaman ulaşmıyor (bkz. `.tabu`). */
function dmAdresi(uye) {
  return [uye.jid, uye.id].find((j) => j?.endsWith('@s.whatsapp.net')) ?? uye.id
}

async function ozeldenBildir({ sock, hedefler, metin }) {
  for (const [i, uye] of hedefler.entries()) {
    if (i) await bekle(DM_ARASI_MS)
    try {
      await sock.sendMessage(dmAdresi(uye), { text: metin })
    } catch (err) {
      logger.warn({ err, uye: uye.id }, t('Darbe özel mesajı gönderilemedi', 'Could not send coup DM'))
    }
  }
}

function cezaSatiri(c) {
  const parcalar = []
  if (c.banka) parcalar.push(t(`banka ${binlik(c.banka)}`, `bank ${binlik(c.banka)}`))
  if (c.cuzdan) parcalar.push(t(`cüzdan ${binlik(c.cuzdan)}`, `wallet ${binlik(c.cuzdan)}`))
  if (c.coin) parcalar.push(t(`${c.coin} coin`, `${c.coin} coins`))
  if (c.suly) parcalar.push(`${sulyYaz(c.suly)} Suly`)
  for (const m of c.mulkler) parcalar.push(`${m.adet} ${MULKLER.find((x) => x.kod === m.kod)?.ad ?? m.kod}`)
  return `• ${displayName(c.jid)}: ${parcalar.length ? parcalar.join(', ') : t('el konacak bir şeyi yoktu', 'had nothing to seize')}`
}

async function bitir(sock, chatJid) {
  const state = darbeler.get(chatJid)
  if (!state) return
  darbeler.delete(chatJid)

  const destekciler = state.uyeler.filter((j) => state.oylar.get(j) === 'destek')
  const muhalifler = state.uyeler.filter((j) => state.oylar.get(j) !== 'destek')
  const karsi = muhalifler.filter((j) => state.oylar.get(j) === 'karsi').length
  const s = darbeSonuc({ chatJid, destekciler, muhalifler, odul: state.odul })
  if (!s) {
    await sock.sendMessage(chatJid, { text: t('🪖 Darbe sonucu işlenemedi. Yönetim yine de el değiştirdi.', '🪖 The coup result could not be processed. Control changed hands anyway.') })
    return
  }

  const cogunluk = destekciler.length > muhalifler.length
  const lines = [
    t('🪖 *DARBE TAMAMLANDI*', '🪖 *COUP COMPLETE*'),
    '',
    t(`🏛️ Yönetim artık ${displayName(state.sahip)} elinde. ${cogunluk ? 'Halk darbeyi destekledi.' : 'Halk desteklemese de yönetim el değiştirdi.'}`, `🏛️ ${displayName(state.sahip)} now rules. ${cogunluk ? 'The people backed the coup.' : 'The people didn\'t back it, but control changed hands anyway.'}`),
    '',
    t(`✅ Destek: ${destekciler.length} kişi${s.destek.length ? `, kişi başı ${binlik(s.destek[0].odul)} XP ödül` : ''}`, `✅ Support: ${destekciler.length} people${s.destek.length ? `, ${binlik(s.destek[0].odul)} XP reward each` : ''}`),
    t(`❌ Karşı: ${karsi} kişi  •  🤐 Sessiz: ${muhalifler.length - karsi} kişi`, `❌ Against: ${karsi} people  •  🤐 Silent: ${muhalifler.length - karsi} people`),
  ]
  if (s.ceza.length) lines.push('', t('⚖️ *El konulanlar* (devlete geçti)', '⚖️ *Seized* (went to the state)'), ...s.ceza.map(cezaSatiri))
  if (s.borsa.length) {
    lines.push('', t(`📉 *Borsa çöktü:* ${s.borsa.map((h) => `${h.ad} -%${h.dusus}`).join(', ')}`, `📉 *Stocks crashed:* ${s.borsa.map((h) => `${h.ad} -${h.dusus}%`).join(', ')}`))
  }
  await sock.sendMessage(chatJid, { text: lines.join('\n') })
  botGonderisi(chatJid, t(`🪖 Darbe tamamlandı. Yönetim ${displayName(state.sahip)} elinde. Destek: ${destekciler.length}, karşı: ${karsi}, sessiz: ${muhalifler.length - karsi}.`, `🪖 The coup is complete. ${displayName(state.sahip)} rules now. Support: ${destekciler.length}, against: ${karsi}, silent: ${muhalifler.length - karsi}.`))
}

/**
 * Darbeyi duyurur. Yönetim çağırmadan önce `darbeBaslat()` ile sahibe geçmiş olmalıdır.
 * @returns {Promise<boolean>} grup mesajı gönderilemezse false
 */
export async function darbeDuyur({ sock, chatJid, metadata, sahip, odul }) {
  if (darbeler.has(chatJid)) return false

  const katilimcilar = (metadata.participants || []).filter((u) => {
    const id = jidNormalizedUser(u.id)
    return id !== sahip && ![u.id, u.jid, u.lid].some((j) => j && botHesabiMi(jidNormalizedUser(j)))
  })
  const uyeler = katilimcilar.map((u) => jidNormalizedUser(u.id))
  const sure = Math.round(DARBE_SURE_MS / 60_000)

  const metin = [
    t('🪖🪖🪖 *DARBE!* 🪖🪖🪖', '🪖🪖🪖 *COUP!* 🪖🪖🪖'),
    '',
    t(`${mentionOf(sahip)} yönetime el koydu. Başkanlık seçimleri askıya alındı.`, `${mentionOf(sahip)} has seized power. Presidential elections are suspended.`),
    '',
    ...tehdit(odul),
    '',
    t(`↩️ Bu mesaja *destek* ya da *karşı* yazarak yanıt ver. ⏱️ ${sure} dakikanız var.`, `↩️ Reply *support* or *against* to this message. ⏱️ You have ${sure} minutes.`),
    '',
    ...uyeler.map((j) => `• ${mentionOf(j)}`),
  ].join('\n')

  const gonderilen = await sock.sendMessage(chatJid, { text: metin, mentions: [sahip, ...uyeler] })
  const mesajId = gonderilen?.key?.id
  if (!mesajId) return false

  const state = { sahip, uyeler, odul, mesajId, oylar: new Map(), timer: null }
  state.timer = setTimeout(() => {
    bitir(sock, chatJid).catch((err) => logger.error({ err, chatJid }, t('Darbe sonucu gönderilemedi', 'Could not send coup result')))
  }, DARBE_SURE_MS)
  state.timer.unref?.()
  darbeler.set(chatJid, state)

  const dm = [
    t('🪖 *DARBE BİLDİRİMİ*', '🪖 *COUP NOTICE*'),
    '',
    t(`*${metadata.subject || 'Grup'}* grubunda yönetime ${displayName(sahip)} el koydu.`, `${displayName(sahip)} has seized power in *${metadata.subject || 'the group'}*.`),
    '',
    ...tehdit(odul),
    '',
    t(`Gruptaki darbe mesajına *destek* ya da *karşı* yazarak yanıt ver. ⏱️ ${sure} dakikan var.`, `Reply *support* or *against* to the coup message in the group. ⏱️ You have ${sure} minutes.`),
  ].join('\n')
  ozeldenBildir({ sock, hedefler: katilimcilar, metin: dm })
    .catch((err) => logger.error({ err, chatJid }, t('Darbe özel mesajları yarıda kaldı', 'Coup DMs interrupted')))

  return true
}

/**
 * Darbe mesajına verilen yanıtı işler. Oy değiştirilebilir, son yanıt geçerlidir.
 * @returns {Promise<boolean>} true ise mesaj tüketildi
 */
export async function darbeYaniti({ sock, msg, parsed }) {
  if (!parsed.isGroup) return false
  const state = darbeler.get(parsed.from)
  if (!state || parsed.quoted?.key?.id !== state.mesajId) return false

  const body = parsed.body?.trim()
  const prefix = process.env.PREFIX || '.'
  if (!body || body.startsWith(prefix)) return false
  if (!state.uyeler.includes(parsed.sender)) return true

  const oy = darbeOyu(body)
  try {
    if (!oy) {
      await sock.sendMessage(parsed.from, { text: t('🪖 *destek* ya da *karşı* yaz.', '🪖 Type *support* or *against*.') }, { quoted: msg })
      return true
    }
    state.oylar.set(parsed.sender, oy)
    await sock.sendMessage(parsed.from, { react: { text: oy === 'destek' ? '✅' : '❌', key: msg.key } })
  } catch (err) {
    logger.error({ err, chatJid: parsed.from }, t('Darbe yanıtı işlenemedi', 'Could not process coup reply'))
  }
  return true
}
