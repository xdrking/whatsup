import { jidNormalizedUser } from '@whiskeysockets/baileys'
import { getDb } from './db.js'
import logger from './logger.js'
import { t } from './dil.js'

// Grup meta verisi her komutta yeniden sorulursa WhatsApp hız sınırına takılır
// (art arda .etiket + .admin + .say yazmak bunu kolayca tetikler).
const CACHE_MS = 60_000

const cache = new Map()
const adiSorulanlar = new Set()

function grupAdiYaz(jid, ad) {
  if (!ad) return
  try {
    getDb()?.prepare(`
      INSERT INTO gruplar (chat_jid, ad) VALUES (?, ?)
      ON CONFLICT (chat_jid) DO UPDATE SET ad = excluded.ad
    `).run(jid, ad)
  } catch (err) {
    logger.error({ err, jid }, t('Grup adı kaydedilemedi', 'Could not save group name'))
  }
}

/** Panel grup adını bilsin diye süreç başına bir kez sorulur; hata mesajı akışını durdurmaz. */
export async function grupAdiniOgren(sock, jid) {
  if (adiSorulanlar.has(jid)) return
  adiSorulanlar.add(jid)
  try {
    await groupMetadata(sock, jid)
  } catch (err) {
    logger.warn({ err, jid }, t('Grup adı öğrenilemedi', 'Could not learn group name'))
  }
}

/** Grup bilgisi; 60 sn içinde tekrar istenirse önbellekten döner. */
export async function groupMetadata(sock, jid) {
  const hit = cache.get(jid)
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.metadata

  const metadata = await sock.groupMetadata(jid)
  cache.set(jid, { at: Date.now(), metadata })
  grupAdiYaz(jid, metadata.subject)
  logger.debug({ jid, uye: metadata.participants?.length }, t('Grup bilgisi tazelendi', 'Group info refreshed'))

  return metadata
}

/**
 * Baileys'in `cachedGroupMetadata` kancası. Verilmezse Baileys gruba giden her mesajda
 * (yeniden gönderme dahil) grup bilgisini WhatsApp'a sorar; yoğun anda `rate-overlimit`
 * alınıp gönderimler düşer, alıcılar mesajı yeniden ister ve oturumlar `Bad MAC` ile bozulur
 * (2026-11-19'da böyle oldu). Sorgu başarısız olursa eski bilgi döner: hız sınırındayken
 * Baileys'in kendisinin bir daha sorması durumu kötüleştirir.
 */
export async function soketGrupBilgisi(sock, jid) {
  try {
    return await groupMetadata(sock, jid)
  } catch (err) {
    logger.warn({ err: err?.message, jid }, t('Grup bilgisi tazelenemedi, önbellekteki kullanılıyor', 'Could not refresh group info, using cache'))
    return cache.get(jid)?.metadata
  }
}

/** Üye değişince önbellek düşer; yoksa yeni üyeye grup anahtarı gönderilmez, botu okuyamaz. */
export function grupOnbellekSil(jid) {
  const hit = cache.get(jid)
  if (hit) hit.at = 0
}

export function isAdmin(participant) {
  return participant.admin === 'admin' || participant.admin === 'superadmin'
}

/**
 * Kişi grupta admin mi? Katılımcı LID ya da numara JID'iyle gelebildiği için
 * `id`, `lid` ve `jid` alanlarının hepsine bakılır; ham `===` güvenilmez.
 */
export function isGroupAdmin(metadata, jid) {
  const hedef = jidNormalizedUser(jid)

  return (metadata.participants || []).some(
    (uye) =>
      isAdmin(uye) &&
      [uye.id, uye.lid, uye.jid].some((j) => j && jidNormalizedUser(j) === hedef),
  )
}

/**
 * `isGroupAdmin`'in soket alan hali: grup bilgisi alınamazsa kişi admin
 * sayılmaz, çünkü yetkiyi bilmeden yetkili iş yapılmamalı.
 */
export async function senderIsAdmin(sock, chatJid, jid) {
  try {
    return isGroupAdmin(await groupMetadata(sock, chatJid), jid)
  } catch (err) {
    logger.error({ err, chatJid }, t('Grup bilgisi alınamadı, admin kontrolü yapılamadı', 'Could not fetch group info, admin check skipped'))
    return false
  }
}

/**
 * Grup komutlarının tek kapısı: özel sohbette komut çalışmaz, kısa bir mesajla
 * döner. Komutlar `if (!(await requireGroup(...))) return` ile başlar.
 */
export async function requireGroup({ sock, msg, from, parsed }) {
  if (parsed.isGroup) return true

  await sock.sendMessage(
    from,
    { text: t('Bu komut yalnızca grup içinde çalışır.', 'This command only works in a group.') },
    { quoted: msg },
  )
  return false
}

/**
 * Grup komutlarının ortak girişi: özel sohbeti eler, meta veriyi getirir,
 * hatayı kullanıcıya kısa bir mesajla bildirir. `null` dönerse komut susar.
 */
export async function requireGroupMetadata({ sock, msg, from, parsed }) {
  if (!(await requireGroup({ sock, msg, from, parsed }))) return null

  try {
    return await groupMetadata(sock, from)
  } catch (err) {
    logger.error({ err, from }, t('Grup bilgisi alınamadı', 'Could not fetch group info'))
    await sock.sendMessage(
      from,
      { text: t('Grup bilgisi alınamadı. WhatsApp cevap vermedi, biraz sonra tekrar dene.', 'Could not read the group info. WhatsApp did not answer, try again in a bit.') },
      { quoted: msg },
    )
    return null
  }
}

/**
 * Telefon numarasından ya da "...@lid" kimliğinden grup üyesini bulur. LID'li gruplarda üyenin `id`'si
 * "...@lid"dir ve istatistikler o kimlikle tutulur; numara yalnızca `jid`
 * alanında gelir. Dönen değer istatistik anahtarı olarak kullanılacak kimliktir.
 *
 * @returns {string | null}  üye bulunamazsa ya da WhatsApp numarayı vermiyorsa null
 */
/** Kendisi dışındaki üyelerin kimlikleri. Kişi `id`, `jid` ya da `lid` ile tanınabilir. */
export function digerUyeler(metadata, jid) {
  return (metadata.participants || [])
    .filter((u) => ![u.id, u.jid, u.lid].some((j) => j && jidNormalizedUser(j) === jid))
    .map((u) => jidNormalizedUser(u.id))
}

export function uyeKimligiBul(metadata, numaraYaDaLid) {
  const hedef = numaraYaDaLid.includes('@') ? numaraYaDaLid : `${numaraYaDaLid}@s.whatsapp.net`
  const uye = (metadata.participants || []).find((u) =>
    [u.id, u.jid, u.lid].some((j) => j && jidNormalizedUser(j) === hedef),
  )
  return uye ? jidNormalizedUser(uye.id) : null
}

/** Bot sahibinin bu gruptaki üye kimliği (önce OWNER_NUMBER, sonra OWNER_LID); grupta yoksa null. */
export function sahipUyeKimligi(metadata) {
  const numara = (process.env.OWNER_NUMBER || '').replace(/\D/g, '')
  const lidler = (process.env.OWNER_LID || '').split(',').map((l) => l.trim().replace(/@lid$/, '')).filter(Boolean)
  for (const aday of [numara, ...lidler.map((l) => `${l}@lid`)].filter(Boolean)) {
    const kimlik = uyeKimligiBul(metadata, aday)
    if (kimlik) return kimlik
  }
  return null
}
