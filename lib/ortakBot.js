// Tombala ve Bom'un WhatsApp tarafı (Faz 139): bot saniyede bir masalara bakar, yeni olan her şeyi tek mesajda yazar.
// Ara haberler yalnızca WhatsApp'tan katılan varsa yazılır. Yalnızca panelden oynanan masa gruba 10 dakikada en çok bir
// kez duyurulur, sonucu da ancak duyurulduysa yazılır: panelde art arda oynanan masalar grubu boğmasın. Sınır kaldırılmaz.
import { getDb } from './db.js'
import { bomDurumu } from './bom.js'
import { binlik } from './sayi.js'
import logger from './logger.js'
import { isMuted } from './mute.js'
import { grupBaglaminda } from './ayarlar.js'
import { displayName, mentionOf } from './target.js'
import { tombalaDurumu } from './tombala.js'
import { t } from './dil.js'

export const DUYURU_ARALIGI_MS = 10 * 60_000
// Bot kapalıyken geçen masanın haberi bayatladıysa yazılmaz.
const BAYAT_MS = 5 * 60_000
// Bomba art arda atılırken her atış mesaj olmaz, son durum yazılır.
const BOM_ARALIGI_MS = 3000
const BITTI = 1_000_000
const ARA_NUMARA = 20
const sonDuyuru = new Map()
const sonBom = new Map()

export const ODUL_ADI = t(['1. çinko', '2. çinko', 'TOMBALA'], ['1st line', '2nd line', 'BINGO'])
export const saniyeYaz = (ms) => t(`${(ms / 1000).toFixed(1).replace('.', ',')} sn`, `${(ms / 1000).toFixed(1)} s`)
const isaretli = (n) => `${n > 0 ? '+' : ''}${binlik(n)}`

/** Kart, sabit genişlikte yazı: çıkan numara köşeli ayraçlıdır. */
export function kartMetni(kart, cikan = []) {
  const set = new Set(cikan)
  return '```' + kart.map((s) => s.map((n) => (!n ? '  · ' : set.has(n) ? `[${String(n).padStart(2)}]` : ` ${String(n).padStart(2)} `)).join('')).join('\n') + '```'
}

const kazananMetni = (o) => {
  const pay = new Map()
  for (const k of o.kazananlar) pay.set(k.user, (pay.get(k.user) ?? 0) + k.pay)
  return [...pay].map(([u, p]) => `${displayName(u)} ${isaretli(p)} XP`).join(', ')
}

const farkSatirlari = (d) => [...d.biletler].sort((a, b) => b.fark - a.fark)
  .map((b) => `${b.fark > 0 ? '✅' : '❌'} ${displayName(b.user_jid)}: *${isaretli(b.fark)} XP*`)

/** Tombalanın `son` haberden sonra olanları. Haber sırası çıkan numara sayısıdır. */
export function tombalaHaberi(d, son) {
  if (d.faz === 'bitti') {
    return { no: BITTI, text: [
      t('🎱 *TOMBALA!*', '🎱 *BINGO!*'), '',
      ...d.oduller.map((o, i) => `${['🥉', '🥈', '🏆'][i]} ${ODUL_ADI[i]} (${o.sira}.): ${kazananMetni(o)}`), '',
      ...farkSatirlari(d), '', t('Yeni masa: `.tombala <kart fiyatı>`', 'New table: `.bingo <card price>`'),
    ].join('\n') }
  }
  if (son < 1) return { no: 1, text: t(`🎱 *Tombala başladı!* ${d.biletler.length} kişi, havuz ${binlik(d.havuz)} XP. Kartların kendiliğinden işaretlenir, bakmak için \`.tombala\` yaz.`, `🎱 *Bingo has started!* ${d.biletler.length} players, pot ${binlik(d.havuz)} XP. Your cards are marked automatically, type \`.bingo\` to see them.`) }
  const adet = d.cikan.length
  const yeniOdul = d.oduller.flatMap((o, i) => (o && o.sira >= son ? [`${['🥉', '🥈', '🏆'][i]} *${ODUL_ADI[i]}!* ${kazananMetni(o)}`] : []))
  const eskiDilim = Math.floor((son - 1) / ARA_NUMARA)
  if (!yeniOdul.length && Math.floor(adet / ARA_NUMARA) <= eskiDilim) return null
  const enYakin = Math.min(...d.biletler.map((b) => b.kalan))
  return { no: adet + 1, text: [
    ...yeniOdul,
    `🎱 ${t(`${adet} numara çıktı, son 5`, `${adet} numbers drawn, last 5`)}: *${d.cikan.slice(-5).join(' · ')}*`,
    t(`🔥 Tombalaya en yakın: ${d.biletler.filter((b) => b.kalan === enYakin).map((b) => displayName(b.user_jid)).join(', ')} (${enYakin} numara kaldı)`, `🔥 Closest to bingo: ${d.biletler.filter((b) => b.kalan === enYakin).map((b) => displayName(b.user_jid)).join(', ')} (${enYakin} to go)`),
  ].join('\n') }
}

/** Bom'un haberi. Haber sırası atış sayısıdır; bombayı WhatsApp'tan oynayan aldıysa etiketlenir. */
export function bomHaberi(d, son) {
  if (d.faz === 'bitti') {
    return { no: BITTI, text: [
      t(`💥 *BOM!* Bomba ${displayName(d.tutan)} elinde patladı.`, `💥 *BOOM!* The bomb exploded in ${displayName(d.tutan)}'s hands.`), '',
      ...[...d.biletler].sort((a, b) => b.fark - a.fark).map((b) => `${b.user_jid === d.tutan ? '💀' : b.fark > 0 ? '✅' : '❌'} ${displayName(b.user_jid)}: ${t(`${saniyeYaz(d.sureler[b.user_jid])} tuttu`, `held it ${saniyeYaz(d.sureler[b.user_jid])}`)}, *${isaretli(b.fark)} XP*`),
      '', t('Yeni masa: `.bom <miktar>`', 'New table: `.bomb <amount>`'),
    ].join('\n') }
  }
  const no = d.sayac + 1
  if (no <= son) return null
  const wa = d.biletler.find((b) => b.user_jid === d.tutan)?.kaynak === 'wa'
  const bas = son < 1 ? t(`💣 *Fitil yandı!* Havuz ${binlik(d.havuz)} XP. Tuttukça payın büyür, elinde patlarsa her şey gider.\n`, `💣 *The fuse is lit!* Pot ${binlik(d.havuz)} XP. Holding it grows your share, but if it blows up in your hands you lose everything.\n`) : ''
  if (!bas && !wa) return { no, text: '' }
  const kim = wa ? mentionOf(d.tutan) : displayName(d.tutan)
  return { no, text: `${bas}💣 ${t(`Bomba *${kim}* elinde!`, `*${kim}* has the bomb!`)}${wa ? t(' Atmak için `.bom at` ya da `.bom at @kişi`', ' Throw it with `.bomb throw` or `.bomb throw @person`') : ''}`, mentions: wa ? [d.tutan] : [] }
}

function acilisMetni(oyun, d, now) {
  const ilk = displayName(d.biletler[0].user_jid)
  const sn = Math.ceil((d.baslangic - now) / 1000)
  return oyun === 'tombala'
    ? t(`🎱 *TOMBALA MASASI*\n\n${ilk} panelden masa açtı. Kart ${binlik(d.fiyat)} XP, başlamasına ${sn} sn.\nKatıl: \`.tombala katıl\` ya da 3 kartla \`.tombala katıl 3\``, `🎱 *BINGO TABLE*\n\n${ilk} opened a table from the panel. Card ${binlik(d.fiyat)} XP, starts in ${sn} s.\nJoin: \`.bingo join\` or with 3 cards \`.bingo join 3\``)
    : t(`💣 *BOM MASASI*\n\n${ilk} panelden masa açtı. Giriş ${binlik(d.fiyat)} XP, başlamasına ${sn} sn.\nKatıl: \`.bom katıl\``, `💣 *BOMB TABLE*\n\n${ilk} opened a table from the panel. Entry ${binlik(d.fiyat)} XP, starts in ${sn} s.\nJoin: \`.bomb join\``)
}

const OYUNLAR = { tombala: [tombalaDurumu, tombalaHaberi], bom: [bomDurumu, bomHaberi] }

/** duyuru: -1 sessiz (panel masası), 0 açılış bekliyor, 1 duyuruldu. haber: son yazılan haberin sırası. */
export async function ortakTuru(sock, now = Date.now()) {
  const db = getDb()
  if (!db) return
  const isaretle = (id, alan, deger) => db.prepare(`UPDATE masa_tur SET ${alan} = ? WHERE id = ?`).run(deger, id)
  for (const { chat_jid: chat, oyun } of db.prepare(`SELECT DISTINCT chat_jid, oyun FROM masa_tur WHERE durum = 'acik' OR haber < ${BITTI}`).all()) {
    await grupBaglaminda(chat, async () => {
      const [oku, haberci] = OYUNLAR[oyun]
      const d = oku(chat, now)
      // Haberi yazılmadan yeni masa açıldıysa eskisinin haberi burada kapanır.
      db.prepare(`UPDATE masa_tur SET haber = ${BITTI} WHERE chat_jid = ? AND oyun = ? AND id < ?`).run(chat, oyun, d.id)
      let mesaj = null
      if (d.faz === 'lobi') {
        if (d.duyuru !== 0) return
        const izin = now - (sonDuyuru.get(chat) ?? 0) >= DUYURU_ARALIGI_MS
        isaretle(d.id, 'duyuru', izin ? 1 : -1)
        if (izin) {
          sonDuyuru.set(chat, now)
          mesaj = { text: acilisMetni(oyun, d, now) }
        }
      } else if (d.faz === 'iptal') {
        isaretle(d.id, 'haber', BITTI)
        if (d.duyuru > 0 && now - d.bitis < BAYAT_MS) mesaj = { text: t(`${oyun === 'bom' ? '💣' : '🎱'} Masaya ikinci kişi gelmedi, para iade edildi.`, `${oyun === 'bom' ? '💣' : '🎱'} Nobody else joined, the bet was refunded.`) }
      } else {
        const wa = d.biletler.some((b) => b.kaynak === 'wa')
        if (d.faz === 'oyun' && !wa) return
        const bitti = d.faz === 'bitti'
        if (oyun === 'bom' && !bitti && now - (sonBom.get(chat) ?? 0) < BOM_ARALIGI_MS) return
        const haber = haberci(d, d.haber)
        if (!haber) return
        isaretle(d.id, 'haber', haber.no)
        if (haber.text && (!bitti || (d.duyuru > 0 && now - d.bitis < BAYAT_MS))) mesaj = { text: haber.text, mentions: haber.mentions ?? [] }
        if (oyun === 'bom' && mesaj) sonBom.set(chat, now)
      }
      // İşaret mesajdan önce yazılır: gönderim düşerse aynı haber her saniye yeniden denenmesin.
      if (mesaj && !isMuted(chat)) await sock.sendMessage(chat, mesaj)
    }).catch((err) => logger.error({ err, chat, oyun }, t('Masa haberi gönderilemedi', 'Could not send the table update')))
  }
}

/** `index.js` bir kez çağırır; `sockAl` açık soketi verir. Bağlantı yokken masa sonraki bakışta kapanır, para kaybolmaz. */
export function ortakDongusu(sockAl) {
  let calisiyor = false
  setInterval(() => {
    const sock = sockAl()
    if (calisiyor || !sock?.user) return
    calisiyor = true
    ortakTuru(sock)
      .catch((err) => logger.error({ err }, t('Masa döngüsü başarısız', 'Table loop failed')))
      .finally(() => { calisiyor = false })
  }, 1000).unref()
}
