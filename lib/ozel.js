// Özel sohbette yazılan komutların (.panel, .hack, .muhbir, maskeli .soygun) ortak yardımcıları:
// özel sohbet grubu söylemez, kişinin botla ortak gruplarından bulunur.
import { jidNormalizedUser } from '@whiskeysockets/baileys'
import { groupMetadata, uyeKimligiBul } from './group.js'
import { kimlikRakam } from './panelHesap.js'
import { anaHesap } from './stats.js'
import { t } from './dil.js'
import { grupBaglaminiAyarla } from './ayarlar.js'

/** Kişinin üye olduğu gruplar ve oradaki kimliği; numara ve LID de üye listesinden öğrenilir. */
export async function uyelikleriBul(sock, kimlikler) {
  const gruplar = await sock.groupFetchAllParticipating()
  const uyelikler = []
  let numara = ''
  let lid = ''
  for (const [chatJid, metadata] of Object.entries(gruplar)) {
    const uye = (metadata.participants || []).find((u) =>
      [u.id, u.jid, u.lid].some((j) => j && kimlikler.has(jidNormalizedUser(j))),
    )
    if (!uye) continue
    // Bot kendi numarasından yazarsa üye listesindeki LID'i değil, parasının durduğu ana hesabı alır.
    uyelikler.push({ chatJid, userJid: anaHesap(jidNormalizedUser(uye.id)) })
    for (const j of [uye.id, uye.jid, uye.lid].filter(Boolean).map((x) => jidNormalizedUser(x))) {
      if (j.endsWith('@s.whatsapp.net')) numara ||= kimlikRakam(j.split('@')[0])
      if (j.endsWith('@lid')) lid ||= kimlikRakam(j.split('@')[0])
    }
  }
  for (const j of kimlikler) {
    if (j.endsWith('@s.whatsapp.net')) numara ||= kimlikRakam(j.split('@')[0])
    if (j.endsWith('@lid')) lid ||= kimlikRakam(j.split('@')[0])
  }
  return { uyelikler, numara, lid }
}

/** Özelden yazanın botla ortak grupları. @returns {Promise<{ chatJid: string, userJid: string }[]>} */
export async function ozelUyelikler(sock, parsed) {
  const kimlikler = new Set([parsed.sender, parsed.senderPn].filter(Boolean).map((j) => jidNormalizedUser(j)))
  const { uyelikler } = await uyelikleriBul(sock, kimlikler)
  // Tek ortak grup varsa komut o grubun fiyat ve haklarıyla çalışır (Faz 115).
  if (uyelikler.length === 1) grupBaglaminiAyarla(uyelikler[0].chatJid)
  return uyelikler
}

/** Numara ya da kimlik; `.id` çıktısındaki "...@lid" kimliğinin yalnız rakamları da kabul edilir. */
export function hedefBul(metadata, kimlik) {
  return uyeKimligiBul(metadata, kimlik) ?? (kimlik.includes('@') ? null : uyeKimligiBul(metadata, `${kimlik}@lid`))
}

/** Hedefin bulunduğu ortak gruplar. `grup` verilirse yalnızca o grup. */
export async function ozelHedefler(sock, uyelikler, kimlik, grup = null) {
  const adaylar = []
  for (const u of uyelikler) {
    if (grup && u.chatJid !== grup) continue
    const hedef = hedefBul(await groupMetadata(sock, u.chatJid), kimlik)
    if (hedef) adaylar.push({ ...u, hedef })
  }
  if (adaylar.length === 1) grupBaglaminiAyarla(adaylar[0].chatJid)
  return adaylar
}

export const HEDEF_YOK = t('❌ Bu kimlik ortak grubunda bulunamadı. `.hack` yazınca kimlikler listelenir.', '❌ This id was not found in a shared group. Type `.hack` to list the ids.')
export const cokGrupMetni = (adaylar) => t(`Hedefle birden çok ortak grubun var, sonuna grup id ekle:\n${adaylar.map((a) => `\`${a.chatJid}\``).join('\n')}`, `You share more than one group with the target, add the group id at the end:\n${adaylar.map((a) => `\`${a.chatJid}\``).join('\n')}`)
