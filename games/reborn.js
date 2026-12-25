// Reborn oylaması: sahip özelden başlatır, grupta herkes etiketlenir, reborn anlatılır, yanıtla evet/hayır.
// Oyun yuvasını (gameManager) tutmaz, `.oyunbitir` durduramaz (darbe gibi). Durum yalnızca bellektedir:
// bot oylama sürerken yeniden başlarsa oylama düşer, hiçbir şey sıfırlanmaz.
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { jidNormalizedUser } from '@whiskeysockets/baileys'
import { getDb } from '../lib/db.js'
import { REBORN_SANS_MS, REBORN_SURE_MS, rebornKabul, rebornOyu, YILDIZ_ADEDI } from '../lib/reborn.js'
import { SON_SEVIYE } from '../lib/coin.js'
import { binlik } from '../lib/sayi.js'
import { botGonderisi } from '../lib/sosyal.js'
import { botHesabiMi, piyasaParasi, rebornYap } from '../lib/stats.js'
import { PARA_TAVANI, paraDondur, paraDonukMu } from '../lib/paraTavani.js'
import { displayName, mentionOf } from '../lib/target.js'
import logger from '../lib/logger.js'
import { endGame } from './gameManager.js'
import { t } from '../lib/dil.js'

const YEDEK_KLASORU = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'yedek')

// Özel mesajlar arasında beklenir: kısa sürede çok kişiye yazmak numarayı ban riskine sokar (darbe gibi).
const DM_ARASI_MS = 3000

const oylamalar = new Map()

export const rebornSuruyor = (chatJid) => oylamalar.has(chatJid)

const bekle = (ms) => new Promise((r) => setTimeout(r, ms))

/** Numarası bilinen üyeye numarasından yazılır: LID'e özel mesaj her zaman ulaşmıyor (bkz. `.tabu`). */
function dmAdresi(uye) {
  return [uye.jid, uye.id].find((j) => j?.endsWith('@s.whatsapp.net')) ?? uye.id
}

/** Oylama iptal edilir ya da biterse kalan üyelere yazılmaz. */
async function ozeldenBildir({ sock, chatJid, state, hedefler, metin }) {
  for (const [i, uye] of hedefler.entries()) {
    if (i) await bekle(DM_ARASI_MS)
    if (oylamalar.get(chatJid) !== state) return
    try {
      await sock.sendMessage(dmAdresi(uye), { text: metin })
    } catch (err) {
      logger.warn({ err, uye: uye.id }, t('Reborn özel mesajı gönderilemedi', 'Could not send reborn DM'))
    }
  }
}

/** Ad panel/yedek.js'in döndürme kalıbına uymaz, günlük yedeklerle birlikte silinmez. */
async function yedekAl() {
  mkdirSync(YEDEK_KLASORU, { recursive: true })
  const dosya = path.join(YEDEK_KLASORU, `reborn-oncesi-${new Date().toISOString().replace(/[:.]/g, '-')}.db`)
  await getDb().backup(dosya)
  return dosya
}

const say = (state, oy) => state.uyeler.filter((j) => state.oylar.get(j) === oy).length

async function bitir(sock, chatJid) {
  const state = oylamalar.get(chatJid)
  if (!state) return
  oylamalar.delete(chatJid)

  const evet = say(state, 'evet')
  const hayir = say(state, 'hayir')
  const sayim = t(`✅ Evet: ${evet}  •  ❌ Hayır: ${hayir}  •  🤐 Oy vermeyen: ${state.uyeler.length - evet - hayir}`, `✅ Yes: ${evet}  •  ❌ No: ${hayir}  •  🤐 Didn\'t vote: ${state.uyeler.length - evet - hayir}`)

  if (!rebornKabul(evet, hayir)) {
    // Para tavanındayken reddedilen reborn ekonomiyi dondurur (Faz 105, bot sahibinin kararı).
    const tavanda = (piyasaParasi(chatJid) ?? 0) >= PARA_TAVANI
    if (tavanda && !paraDonukMu(chatJid)) {
      paraDondur(chatJid)
      logger.warn({ chatJid }, t('Reborn reddedildi, ekonomi donduruldu', 'Reborn rejected, economy frozen'))
    }
    const satirlar = [t('♻️ *Reborn reddedildi*', '♻️ *Reborn rejected*'), '', sayim, '']
    if (tavanda) {
      satirlar.push(
        t('🧊 *EKONOMİ DONDU*', '🧊 *THE ECONOMY IS FROZEN*'),
        t(`Piyasadaki para ${binlik(PARA_TAVANI)} XP sınırında. Reborn istemediniz, bundan sonra *kimse para kazanamaz*: kumar, maaş, faiz, kira, oyun ödülleri, soygun ve devir durdu.`, `The money supply is at the ${binlik(PARA_TAVANI)} XP cap. You didn't want a reborn, so from now on *nobody can earn money*: gambling, salaries, interest, rent, game rewards, robberies and transfers are stopped.`),
        t('Bakmak serbest: `.servet`, `.tüik`, `.kumartop`. Ekonomiyi yalnızca reborn açar.', 'Looking is free: `.wealth`, `.economy`, `.gambletop`. Only a reborn reopens the economy.'),
      )
    } else {
      satirlar.push(t('Evet çoğunlukta değil, ekonomi olduğu gibi kaldı.', 'Yes is not the majority, the economy stays as it is.'))
    }
    await sock.sendMessage(chatJid, { text: satirlar.join('\n') })
    if (tavanda) botGonderisi(chatJid, t('🧊 Reborn reddedildi, ekonomi dondu: kimse para kazanamaz.', '🧊 Reborn rejected, the economy froze: nobody can earn money.'))
    return
  }

  // Yedek alınamazsa sıfırlama yapılmaz: geri dönüşü olmayan işlem yedeksiz başlamasın.
  try {
    logger.info({ chatJid, dosya: await yedekAl() }, t('Reborn öncesi yedek alındı', 'Pre-reborn backup taken'))
  } catch (err) {
    logger.error({ err, chatJid }, t('Reborn öncesi yedek alınamadı', 'Could not take pre-reborn backup'))
    await sock.sendMessage(chatJid, { text: t(`♻️ Oylama kabul etti ama yedek alınamadı, reborn *yapılmadı*.\n${sayim}`, `♻️ The vote passed but the backup failed, the reborn was *not* applied.\n${sayim}`) })
    return
  }

  // Açık oyunun bahsi eski paradır; kapatılmazsa sonradan eski rakamla ödenirdi.
  endGame(chatJid)

  const s = rebornYap({ chatJid })
  if (!s) {
    await sock.sendMessage(chatJid, { text: t('♻️ Reborn uygulanamadı, ekonomi olduğu gibi kaldı.', '♻️ The reborn could not be applied, the economy stays as it is.') })
    return
  }

  const lines = [
    t(`♻️♻️ *REBORN GELDİ* — ${s.no}. devir bitti, yenisi başladı ♻️♻️`, `♻️♻️ *REBORN* — era ${s.no} is over, a new one begins ♻️♻️`),
    '',
    sayim,
    '',
    t(`📉 Biten devrin son kuru: 1 coin = ${binlik(s.kur)} XP  •  piyasadaki para: ${binlik(s.arz)} XP`, `📉 Final rate of the era: 1 coin = ${binlik(s.kur)} XP  •  money supply: ${binlik(s.arz)} XP`),
    t('🧹 Cüzdanlar, bankalar, borçlar, coin, mülk, Suly, hisse, yatırım, meslekler ve hazine sıfırlandı.', '🧹 Wallets, banks, debts, coins, property, Suly, shares, investments, jobs and the treasury were reset.'),
    t('🛡️ Mesaj sayıları, rozetler, kartlar, evcil hayvanlar, evlilikler, makamlar, unvanlar, kumar karneleri ve şampiyonluklar yerinde.', '🛡️ Message counts, badges, cards, pets, marriages, offices, titles, gambling reports and championships remain.'),
  ]
  if (s.yukseldi) lines.push(t(`📈 Ekonomi ${s.seviye + 1}. seviyeye çıktı (en çok ${SON_SEVIYE + 1}): oyun ödülleri, maaşlar ve fiyatlar büyüdü.`, `📈 The economy reached level ${s.seviye + 1} (of ${SON_SEVIYE + 1}): game rewards, wages and prices grew.`))
  if (s.zenginler.length) {
    lines.push('', t('⭐ *Biten devrin zenginleri* (profillerinde kalıcı yıldız)', '⭐ *The era\'s richest* (a permanent star on their profile)'))
    s.zenginler.forEach((z, i) => lines.push(`${i + 1}. ${displayName(z.user_jid)} — ${binlik(z.servet)} XP`))
  }
  lines.push(
    '',
    t(`🎰 Önümüzdeki ${Math.round(REBORN_SANS_MS / 3_600_000)} saat bazı kumar oyunlarında şans arttı. Hangileri olduğunu siz bulun.`, `🎰 For the next ${Math.round(REBORN_SANS_MS / 3_600_000)} hours luck is up in some gambling games. Find out which ones.`),
    t('🚀 Herkes sıfırdan: mesaj yaz, `.günlük` al, `.meslek seç` ile işe gir.', '🚀 Everyone starts from zero: chat, take your `.daily`, get a job with `.job pick`.'),
  )
  await sock.sendMessage(chatJid, { text: lines.join('\n') })
  botGonderisi(chatJid, t(`♻️ Reborn geldi: ${s.no}. devir bitti, ekonomi sıfırdan başladı.${s.zenginler.length ? ` Biten devrin zengini ${displayName(s.zenginler[0].user_jid)}.` : ''}`, `♻️ Reborn: era ${s.no} is over, the economy started from zero.${s.zenginler.length ? ` The richest of the era: ${displayName(s.zenginler[0].user_jid)}.` : ''}`))
}

/**
 * Oylamayı duyurur: herkesi etiketler, reborn'un ne olduğunu anlatır.
 * `otomatik`: piyasa para tavanına ulaştı (Faz 105); başlatan kişi yoktur, özelden yazılmaz.
 * @returns {Promise<boolean>} grup mesajı gönderilemezse ya da oylama zaten sürüyorsa false
 */
export async function rebornDuyur({ sock, chatJid, metadata, sahip, otomatik = false }) {
  if (oylamalar.has(chatJid)) return false

  const katilimcilar = (metadata.participants || [])
    .filter((u) => ![u.id, u.jid, u.lid].some((j) => j && botHesabiMi(jidNormalizedUser(j))))
  const uyeler = katilimcilar.map((u) => jidNormalizedUser(u.id))
  const sure = Math.round(REBORN_SURE_MS / 60_000)

  const metin = [
    t('♻️♻️ *REBORN OYLAMASI* ♻️♻️', '♻️♻️ *REBORN VOTE* ♻️♻️'),
    '',
    otomatik
      ? t(`💰 Piyasadaki para *${binlik(PARA_TAVANI)} XP* sınırına ulaştı. Ekonomi sıfırdan başlasın mı? Reddedilirse ekonomi donar, *kimse para kazanamaz*.`, `💰 The money supply hit the *${binlik(PARA_TAVANI)} XP* cap. Restart the economy from zero? If rejected, the economy freezes and *nobody can earn money*.`)
      : t(`${mentionOf(sahip)} ekonomiyi sıfırdan başlatmayı oylamaya sunuyor.`, `${mentionOf(sahip)} puts restarting the economy from zero to a vote.`),
    '',
    t('❓ *Reborn nedir?*', '❓ *What is a reborn?*'),
    t('Para o kadar şişti ki rakamların anlamı kalmadı. Reborn herkesi aynı çizgiye çeker: ekonomi sıfırlanır, yeni bir devir başlar, herkes yeniden sıfırdan zengin olmaya çalışır.', 'Money has inflated so much the numbers mean nothing. A reborn puts everyone back on the same line: the economy resets, a new era begins and everyone tries to get rich from scratch.'),
    '',
    t('🧹 *Sıfırlananlar*', '🧹 *Reset*'),
    t('Cüzdan (XP ve seviye), banka, kredi ve tefeci borçları, coin, mülk, Suly, hisse, yatırım, çete kasası, piyango biletleri, başa konan ödüller, meslekler, hapis ve hazine.', 'Wallet (XP and level), bank, loan and loan-shark debts, coins, property, Suly, shares, investments, gang vaults, lottery tickets, bounties, jobs, jail and the treasury.'),
    '',
    t('🛡️ *Kalanlar*', '🛡️ *Kept*'),
    t('Mesaj, sticker ve ses sayıları, rozetler, kartlar, evcil hayvan, evlilik, makamlar, unvan, kumar karnesi, şampiyonluklar ve çeteler.', 'Message, sticker and voice counts, badges, cards, pets, marriages, offices, titles, gambling reports, championships and gangs.'),
    '',
    t(`⭐ O anki en zengin ${YILDIZ_ADEDI} kişi profilinde kalıcı yıldız taşır.`, `⭐ The ${YILDIZ_ADEDI} richest people at that moment get a permanent star on their profile.`),
    t('🎰 Reborn gelirse bazı kumar oyunlarında şans bir süreliğine artar. Hangileri olduğu söylenmeyecek.', '🎰 If the reborn passes, luck goes up for a while in some gambling games. Which ones won\'t be said.'),
    t('📉 İlk günlerde piyasada para olmayacağı için oyun ödülleri de küçük başlar, ekonomiyle birlikte büyür.', '📉 With little money around at first, game rewards start small and grow with the economy.'),
    '',
    t(`↩️ Bu mesaja *evet* ya da *hayır* yazarak yanıt ver. ⏱️ ${sure} dakika. Evet oyları hayırdan fazlaysa reborn gelir.`, `↩️ Reply *yes* or *no* to this message. ⏱️ ${sure} minutes. If yes beats no, the reborn happens.`),
    '',
    ...uyeler.map((j) => `• ${mentionOf(j)}`),
  ].join('\n')

  const gonderilen = await sock.sendMessage(chatJid, { text: metin, mentions: [...new Set([sahip, ...uyeler].filter(Boolean))] })
  const mesajId = gonderilen?.key?.id
  if (!mesajId) return false

  const state = { uyeler, mesajId, oylar: new Map(), timer: null, otomatik }
  state.timer = setTimeout(() => {
    bitir(sock, chatJid).catch((err) => logger.error({ err, chatJid }, t('Reborn sonucu işlenemedi', 'Could not process reborn result')))
  }, REBORN_SURE_MS)
  state.timer.unref?.()
  oylamalar.set(chatJid, state)

  const dm = [
    t('♻️ *REBORN OYLAMASI*', '♻️ *REBORN VOTE*'),
    '',
    t(`*${metadata.subject || 'Grup'}* grubunda ekonomiyi sıfırdan başlatmak oylanıyor.`, `*${metadata.subject || 'The group'}* is voting on restarting the economy from zero.`),
    '',
    t('Kabul edilirse cüzdan, banka, borçlar, coin, mülk, Suly, hisse, yatırım ve meslekler sıfırlanır; mesaj sayıları, rozetler, kartlar, evcil hayvan, evlilik, makamlar ve unvan kalır.', 'If it passes, wallets, banks, debts, coins, property, Suly, shares, investments and jobs reset; message counts, badges, cards, pets, marriages, offices and titles stay.'),
    '',
    t(`Gruptaki oylama mesajına *evet* ya da *hayır* yazarak yanıt ver. ⏱️ ${sure} dakikan var. Buraya yazılan oy sayılmaz.`, `Reply *yes* or *no* to the vote message in the group. ⏱️ You have ${sure} minutes. Votes written here don\'t count.`),
  ].join('\n')
  // Otomatik oylamada kimseye özelden yazılmaz: sahibin kararı değil, grup etiketi yeter (ban riski).
  if (otomatik) return true
  // Oylamayı başlatan zaten biliyor, ona yazılmaz.
  const hedefler = katilimcilar.filter((u) => jidNormalizedUser(u.id) !== sahip)
  ozeldenBildir({ sock, chatJid, state, hedefler, metin: dm })
    .catch((err) => logger.error({ err, chatJid }, t('Reborn özel mesajları yarıda kaldı', 'Reborn DMs interrupted')))

  return true
}

/** Süren oylamayı sonuçsuz kapatır. @returns {boolean} oylama var mıydı */
export function rebornIptal(chatJid) {
  const state = oylamalar.get(chatJid)
  if (!state) return false
  clearTimeout(state.timer)
  oylamalar.delete(chatJid)
  return true
}

/**
 * Oylama mesajına verilen yanıtı işler. Oy değiştirilebilir, son yanıt geçerlidir.
 * @returns {Promise<boolean>} true ise mesaj tüketildi
 */
export async function rebornYaniti({ sock, msg, parsed }) {
  if (!parsed.isGroup) return false
  const state = oylamalar.get(parsed.from)
  if (!state || parsed.quoted?.key?.id !== state.mesajId) return false

  const body = parsed.body?.trim()
  const prefix = process.env.PREFIX || '.'
  if (!body || body.startsWith(prefix)) return false
  if (!state.uyeler.includes(parsed.sender)) return true

  const oy = rebornOyu(body)
  try {
    if (!oy) {
      await sock.sendMessage(parsed.from, { text: t('♻️ *evet* ya da *hayır* yaz.', '♻️ Type *yes* or *no*.') }, { quoted: msg })
      return true
    }
    state.oylar.set(parsed.sender, oy)
    await sock.sendMessage(parsed.from, { react: { text: oy === 'evet' ? '✅' : '❌', key: msg.key } })
  } catch (err) {
    logger.error({ err, chatJid: parsed.from }, t('Reborn yanıtı işlenemedi', 'Could not process reborn reply'))
  }
  return true
}
