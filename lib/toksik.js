// `.toksik` (Faz 99): işaretlenen üyenin her mesajına bot toksik bir emojiyle tepki bırakır, yanıt yazmaz.
// Her mesajda bakıldığı için liste bellekte de tutulur (chat → user → { bitis, koyan }); yeniden başlatmada
// işaret sürsün diye `toksik` tablosundadır.
import { randomInt } from 'node:crypto'
import logger from './logger.js'
import { getDb } from './db.js'
import { t } from './dil.js'

export const VARSAYILAN_DAKIKA = 60
export const AZAMI_DAKIKA = 24 * 60
export const TOKSIK_EMOJILER = ['🤢', '🤮', '☢️', '☣️', '🐍', '🧪', '💀', '🤡', '🗑️', '🚮', '😷', '🦠']

// Kişi art arda yazarsa her mesaja tepki WhatsApp'ın hız sınırına takılır ve numara riske girer:
// aynı kişiye 3 sn'de en çok bir tepki. Aradaki mesajlar tepkisiz kalır.
export const TEPKI_ARALIGI_MS = 3_000

// Tepki bırakılamayan ya da anlamsız olan mesaj türleri.
const ATLANAN_TURLER = new Set(['reactionMessage', 'protocolMessage', 'pollUpdateMessage', 'senderKeyDistributionMessage', 'messageContextInfo'])

let liste = null
const sonTepki = new Map()

function yukle() {
  if (liste) return liste
  liste = new Map()
  try {
    for (const { chat_jid, user_jid, bitis, koyan } of getDb()?.prepare('SELECT * FROM toksik').all() ?? []) {
      if (!liste.has(chat_jid)) liste.set(chat_jid, new Map())
      liste.get(chat_jid).set(user_jid, { bitis, koyan })
    }
  } catch (err) {
    logger.error({ err }, t('Toksik listesi okunamadı', 'Could not read the toxic list'))
  }
  return liste
}

/** Kişi işaretli mi? Kişi LID ya da numarayla gelebildiği için birden fazla kimlik verilir. */
export function toksikKaydi(chatJid, kimlikler, now = Date.now()) {
  const grup = yukle().get(chatJid)
  if (!grup) return null
  for (const jid of kimlikler) {
    const kayit = jid && grup.get(jid)
    if (!kayit) continue
    if (now < kayit.bitis) return { jid, ...kayit }
    toksikKaldir(chatJid, jid)
  }
  return null
}

/** @returns {number} bitiş anı (ms) */
export function toksikYap(chatJid, userJid, dakika, koyan, now = Date.now()) {
  const bitis = now + dakika * 60_000
  const l = yukle()
  if (!l.has(chatJid)) l.set(chatJid, new Map())
  l.get(chatJid).set(userJid, { bitis, koyan })
  try {
    getDb()?.prepare('INSERT OR REPLACE INTO toksik (chat_jid, user_jid, bitis, koyan) VALUES (?, ?, ?, ?)').run(chatJid, userJid, bitis, koyan)
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Toksik işareti kaydedilemedi', 'Could not save the toxic mark'))
  }
  return bitis
}

/** @returns {boolean} kişi işaretli miydi */
export function toksikKaldir(chatJid, userJid) {
  const vardi = Boolean(yukle().get(chatJid)?.delete(userJid))
  try {
    getDb()?.prepare('DELETE FROM toksik WHERE chat_jid = ? AND user_jid = ?').run(chatJid, userJid)
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Toksik işareti kaldırılamadı', 'Could not remove the toxic mark'))
  }
  return vardi
}

export function toksikListesi(chatJid, now = Date.now()) {
  return [...(yukle().get(chatJid) ?? new Map())]
    .filter(([, k]) => now < k.bitis)
    .map(([jid, k]) => ({ jid, ...k }))
    .sort((a, b) => a.bitis - b.bitis)
}

/**
 * Bu mesaja tepki bırakılacaksa emojiyi döner, yoksa null.
 * Tür uygun olmalı, kişi işaretli olmalı ve son tepkiden bu yana `TEPKI_ARALIGI_MS` geçmiş olmalı.
 */
export function toksikTepki({ chatJid, kimlikler, tur, now = Date.now(), rnd = randomInt }) {
  if (!tur || ATLANAN_TURLER.has(tur)) return null
  const kayit = toksikKaydi(chatJid, kimlikler, now)
  if (!kayit) return null
  const anahtar = `${chatJid}|${kayit.jid}`
  if (now - (sonTepki.get(anahtar) ?? 0) < TEPKI_ARALIGI_MS) return null
  sonTepki.set(anahtar, now)
  return TOKSIK_EMOJILER[rnd(TOKSIK_EMOJILER.length)]
}
