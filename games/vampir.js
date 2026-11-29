import logger from '../lib/logger.js'
import { binlik } from '../lib/sayi.js'
import { oyunOdulu, oyunTutari } from '../lib/stats.js'
import { displayName, mentionOf } from '../lib/target.js'
import {
  gunduzKarari, geceSonucu, kazanan, MAX_OYUNCU, MIN_OYUNCU, oySay, rolAdi, rolDagit, rolSayilari, takimi,
} from '../lib/vampir.js'
import { endGame, getGame, setLastMessage, startGame, touchGame } from './gameManager.js'
import { katla } from './kimim.js'
import { t } from '../lib/dil.js'

const LOBI_MS = 2 * 60_000
const GECE_MS = 120_000
const GUNDUZ_MS = 3 * 60_000
// Fazlar kendi zamanlayıcısıyla ilerler. Bu yalnızca bir faz takılırsa oyun yuvası kilitli kalmasın diye.
const GUVENLIK_MS = 10 * 60_000
// Vampirler az ve yalnız olduğu için kazanmaları zordur, ödülleri büyüktür.
const XP_KOY = 50
const XP_VAMPIR = 80

// Gece eylemleri özelden komutla gelir, sohbet JID'i grubu söylemez: oyuncunun oyunu buradan bulunur.
const aktifOyunlar = new Set()

const oyunda = (state) => getGame(state.chatJid) === state && !state.finished
const canlilar = (state) => state.oyuncular.filter((o) => o.canli)

function temizle(state) {
  state.finished = true
  clearTimeout(state.fazTimer)
  aktifOyunlar.delete(state)
}

/** Fazın kendi süresi. Faz bu arada değiştiyse geç kalan zamanlayıcı hiçbir şey yapmaz. */
function fazZamanla(state, ms, faz, fn) {
  clearTimeout(state.fazTimer)
  state.fazTimer = setTimeout(() => {
    if (!oyunda(state)) return temizle(state)
    if (state.faz !== faz) return
    fn().catch((err) => logger.error({ err, chatJid: state.chatJid, faz }, t('Vampir fazı ilerletilemedi', 'Could not advance vampire phase')))
  }, ms)
  state.fazTimer.unref?.()
  touchGame(state.chatJid)
}

// Grupta LID, özelde numara gelebilir: ikisine de bakılır.
function oyuncuBul(state, parsed) {
  const kimlikler = [parsed.sender, parsed.senderPn].filter(Boolean)
  return state.oyuncular.find((o) => kimlikler.includes(o.jid) || kimlikler.includes(o.pn)) || null
}

const grupListesi = (oyuncular) => oyuncular.map((o) => `${o.no}. ${mentionOf(o.jid)}`).join('\n')

function ozelListe(state, ben) {
  return canlilar(state)
    .map((o) => {
      const isaret = o === ben ? t(' (sen)', ' (you)') : ben.rol === 'vampir' && o.rol === 'vampir' ? ' 🧛' : ''
      return `${o.no}. ${displayName(o.jid)}${isaret}`
    })
    .join('\n')
}

function rolMetni(state, o) {
  const satirlar = [t(`🎭 Rolün: *${rolAdi(o.rol)}*`, `🎭 Your role: *${rolAdi(o.rol)}*`), '']
  if (o.rol === 'vampir') {
    const takim = state.oyuncular.filter((x) => x.rol === 'vampir' && x !== o).map((x) => displayName(x.jid))
    if (takim.length) satirlar.push(t(`🧛 Takım arkadaşların: ${takim.join(', ')}`, `🧛 Your teammates: ${takim.join(', ')}`))
    satirlar.push(t('Her gece bana özelden `.vampir öldür <no>` yaz. Gündüz kimseye belli etme.', 'Every night DM me `.vampire kill <no>`. Don\'t give yourself away during the day.'))
  } else if (o.rol === 'doktor') {
    satirlar.push(t('Her gece bana özelden `.vampir koru <no>` yaz. Kendini de koruyabilirsin, aynı kişiyi iki gece üst üste koruyamazsın.', 'Every night DM me `.vampire protect <no>`. You can protect yourself, but not the same person two nights in a row.'))
  } else if (o.rol === 'kahin') {
    satirlar.push(t('Her gece bana özelden `.vampir bak <no>` yaz, o kişi vampir mi söylerim.', 'Every night DM me `.vampire see <no>` and I\'ll tell you whether they are a vampire.'))
  } else {
    satirlar.push(t('Gece bir şey yapmazsın. Gündüz oylamada vampirleri bul.', 'You do nothing at night. Find the vampires in the day vote.'))
  }
  satirlar.push('', t('Gece komutları yalnızca burada çalışır, grupta yazarsan rolün ortaya çıkar.', 'Night commands only work here; if you type them in the group your role is revealed.'))
  return satirlar.join('\n')
}

function rolDokumu(state) {
  return state.oyuncular
    .map((o) => `${o.canli ? '' : '💀 '}${mentionOf(o.jid)}: ${rolAdi(o.rol)}`)
    .join('\n')
}

async function grubaYaz(state, text, { son = false } = {}) {
  const mentions = state.oyuncular.map((o) => o.jid)
  const result = await state.sock.sendMessage(state.chatJid, { text, mentions })
  if (son) {
    const id = result?.key?.id
    if (!id) throw new Error('Vampir oyun mesajının id\'si alınamadı')
    setLastMessage(state.chatJid, id)
  }
  return result
}

async function oyunBitir(state, takim, giris) {
  temizle(state)
  endGame(state.chatJid)

  const tutar = takim === 'vampir' ? XP_VAMPIR : XP_KOY
  const odul = state.oyuncular
    .filter((o) => takimi(o.rol) === takim)
    .map((o) => `⭐ ${mentionOf(o.jid)} +${binlik(oyunOdulu({ chatJid: state.chatJid, userJid: o.jid, amount: tutar }))} XP`)

  await grubaYaz(state, [
    giris, '',
    takim === 'vampir' ? t('🧛 *VAMPİRLER KAZANDI!* Köy düştü.', '🧛 *THE VAMPIRES WIN!* The village has fallen.') : t('🏘️ *KÖY KAZANDI!* Bütün vampirler öldü.', '🏘️ *THE VILLAGE WINS!* All vampires are dead.'),
    '', t('🎭 *Roller*', '🎭 *Roles*'), rolDokumu(state), '', ...odul,
  ].join('\n'))
}

/** Faz sonunda kazanan varsa oyunu bitirir. */
async function kazananVarsa(state, giris) {
  const takim = kazanan(state.oyuncular)
  if (!takim) return false
  await oyunBitir(state, takim, giris)
  return true
}

async function geceBaslat(state, giris = '') {
  state.gece += 1
  state.faz = 'gece'
  state.vampirOylari = new Map()
  state.korunan = null
  state.doktorEtti = false
  state.bakti = false

  await grubaYaz(state, [
    ...(giris ? [giris, ''] : []),
    t(`🌙 *GECE ${state.gece}*`, `🌙 *NIGHT ${state.gece}*`), '',
    t('Köy uyuyor. Gece rolleri bana özelden yazsın.', 'The village sleeps. Night roles, DM me.'),
    t('Rolün ya da liste gelmediyse bana özelden `.vampir` yaz.', 'If your role or the list did not arrive, DM me `.vampire`.'),
    t(`⏱️ ${GECE_MS / 1000} sn`, `⏱️ ${GECE_MS / 1000} s`), '',
    grupListesi(canlilar(state)),
  ].join('\n'), { son: true })
  if (!oyunda(state)) return

  for (const o of canlilar(state).filter((x) => x.rol !== 'koylu')) {
    try {
      await state.sock.sendMessage(o.pn, { text: [t(`🌙 *Gece ${state.gece}*`, `🌙 *Night ${state.gece}*`), '', ozelListe(state, o)].join('\n') })
    } catch (err) {
      logger.error({ err, chatJid: state.chatJid }, t('Vampir gece listesi özelden gönderilemedi', 'Could not send vampire night list privately'))
    }
  }
  // Listeler giderken herkes eylemini yapmış olabilir: gece o zaman zaten kapanmıştır.
  if (!oyunda(state) || state.faz !== 'gece') return
  fazZamanla(state, GECE_MS, 'gece', () => geceBitir(state))
}

function geceTamam(state) {
  const canli = canlilar(state)
  return canli.filter((o) => o.rol === 'vampir').every((v) => state.vampirOylari.has(v.no))
    && (!canli.some((o) => o.rol === 'doktor') || state.doktorEtti)
    && (!canli.some((o) => o.rol === 'kahin') || state.bakti)
}

async function geceBitir(state) {
  if (state.faz !== 'gece') return
  state.faz = 'gecis'

  const sonuc = geceSonucu({ vampirOylari: state.vampirOylari, korunan: state.korunan })
  state.sonKorunan = state.korunan

  let giris
  if (sonuc.hedef) {
    const olen = state.oyuncular.find((o) => o.no === sonuc.hedef)
    olen.canli = false
    giris = t(`☀️ Sabah oldu. ${mentionOf(olen.jid)} gece ısırılarak öldü. Rolü: *${rolAdi(olen.rol)}*`, `☀️ Morning came. ${mentionOf(olen.jid)} was bitten to death in the night. Role: *${rolAdi(olen.rol)}*`)
  } else if (sonuc.kurtarildi) {
    giris = t('☀️ Sabah oldu. Vampirler saldırdı ama 🩺 doktor kurbanı kurtardı!', '☀️ Morning came. The vampires attacked but the 🩺 doctor saved the victim!')
  } else {
    giris = t('☀️ Sabah oldu. Sessiz bir geceydi, kimse ölmedi.', '☀️ Morning came. It was a quiet night, nobody died.')
  }

  if (await kazananVarsa(state, giris)) return
  await gunduzBaslat(state, giris)
}

async function gunduzBaslat(state, giris) {
  state.faz = 'gunduz'
  state.oylar = new Map()

  await grubaYaz(state, [
    giris, '',
    t(`🗳️ *GÜNDÜZ ${state.gece} OYLAMASI*`, `🗳️ *DAY ${state.gece} VOTE*`), '',
    t('Vampir sandığın kişinin numarasını *bu mesaja yanıt olarak* yaz. Kimseyi asmamak için `pas`.', 'Write the number of who you think is a vampire *as a reply to this message*. `pass` to hang nobody.'),
    t(`Oyunu değiştirebilirsin. ⏱️ ${GUNDUZ_MS / 60_000} dk`, `You can change your vote. ⏱️ ${GUNDUZ_MS / 60_000} min`), '',
    grupListesi(canlilar(state)),
  ].join('\n'), { son: true })
  if (!oyunda(state) || state.faz !== 'gunduz') return
  fazZamanla(state, GUNDUZ_MS, 'gunduz', () => gunduzBitir(state))
}

async function gunduzBitir(state) {
  if (state.faz !== 'gunduz') return
  state.faz = 'gecis'

  const sayim = [...oySay(state.oylar)]
    .sort((a, b) => b[1] - a[1])
    .map(([no, s]) => `${displayName(state.oyuncular.find((o) => o.no === no).jid)}: ${s}`)
    .join(', ')
  const karar = gunduzKarari(state.oylar)

  let giris
  if (karar) {
    const asilan = state.oyuncular.find((o) => o.no === karar)
    asilan.canli = false
    giris = t(`⚖️ Köy ${mentionOf(asilan.jid)} kişisini astı. Rolü: *${rolAdi(asilan.rol)}*`, `⚖️ The village hanged ${mentionOf(asilan.jid)}. Role: *${rolAdi(asilan.rol)}*`)
  } else {
    giris = t('⚖️ Köy karar veremedi, kimse asılmadı.', '⚖️ The village could not decide, nobody was hanged.')
  }
  if (sayim) giris += `\n📊 ${sayim}`

  if (await kazananVarsa(state, giris)) return
  await geceBaslat(state, giris)
}

async function lobiBitir(state) {
  if (state.faz !== 'lobi') return
  state.faz = 'gecis'
  const { sock, chatJid } = state

  if (state.oyuncular.length < MIN_OYUNCU) {
    temizle(state)
    endGame(chatJid)
    await sock.sendMessage(chatJid, { text: t(`🧛 Yeterli oyuncu toplanmadı (en az ${MIN_OYUNCU}), oyun iptal.`, `🧛 Not enough players (at least ${MIN_OYUNCU}), game cancelled.`) })
    return
  }

  const roller = rolDagit(state.oyuncular.length)
  state.oyuncular.forEach((o, i) => Object.assign(o, { no: i + 1, rol: roller[i], canli: true }))

  const ulasmayan = []
  for (const o of state.oyuncular) {
    try {
      await sock.sendMessage(o.pn, { text: rolMetni(state, o) })
    } catch (err) {
      logger.error({ err, chatJid }, t('Vampir rolü özelden gönderilemedi', 'Could not send vampire role privately'))
      ulasmayan.push(o)
    }
  }
  if (!oyunda(state)) return

  if (ulasmayan.length) {
    temizle(state)
    endGame(chatJid)
    await sock.sendMessage(chatJid, {
      text: t(`❌ Şu kişilere özelden yazamadım: ${ulasmayan.map((o) => mentionOf(o.jid)).join(' ')}\nBota bir kez özelden yazıp tekrar deneyin.`, `❌ I couldn\'t DM: ${ulasmayan.map((o) => mentionOf(o.jid)).join(' ')}\nMessage the bot privately once and try again.`),
      mentions: ulasmayan.map((o) => o.jid),
    })
    return
  }

  const s = rolSayilari(state.oyuncular.length)
  const dagilim = [t(`🧛 ${s.vampir} vampir`, `🧛 ${s.vampir} vampire`), s.doktor && t('🩺 doktor', '🩺 doctor'), t('🔮 kahin', '🔮 seer'), t(`👨‍🌾 ${s.koylu} köylü`, `👨‍🌾 ${s.koylu} villager`)]
  await geceBaslat(state, [
    t('🧛 *VAMPİR KÖYLÜ BAŞLADI*', '🧛 *VAMPIRE VILLAGE HAS STARTED*'), '',
    t(`${state.oyuncular.length} oyuncu: ${dagilim.filter(Boolean).join(', ')}`, `${state.oyuncular.length} players: ${dagilim.filter(Boolean).join(', ')}`),
    t('Roller özelden gitti. Ölen kişinin rolü açıklanır.', 'Roles were sent privately. The role of anyone who dies is revealed.'),
  ].join('\n'))
}

function lobiMetni(state) {
  return [
    t('🧛 *VAMPİR KÖYLÜ*', '🧛 *VAMPIRE VILLAGE*'), '',
    t(`${mentionOf(state.starterJid)} bir köy kuruyor.`, `${mentionOf(state.starterJid)} is founding a village.`),
    t('↩️ Katılmak için *bu mesaja* `katıl`, ayrılmak için `çık` yaz.', '↩️ Reply `join` to *this message* to join, `leave` to leave.'),
    t(`Kuran \`başla\` yazınca ya da ${LOBI_MS / 60_000} dk dolunca oyun başlar (${MIN_OYUNCU}-${MAX_OYUNCU} kişi).`, `The game starts when the creator types \`start\` or after ${LOBI_MS / 60_000} min (${MIN_OYUNCU}-${MAX_OYUNCU} people).`),
    t(`🏆 Kazanan köylüler +${binlik(oyunTutari(state.chatJid, XP_KOY))} XP, vampirler +${binlik(oyunTutari(state.chatJid, XP_VAMPIR))} XP`, `🏆 Winning villagers +${binlik(oyunTutari(state.chatJid, XP_KOY))} XP, vampires +${binlik(oyunTutari(state.chatJid, XP_VAMPIR))} XP`),
    t('⚠️ Roller özelden gelir. Bota hiç özelden yazmamış olana ulaşamayabilirim.', '⚠️ Roles come in private. I may not reach someone who has never messaged the bot privately.'),
  ].join('\n')
}

async function lobiCevap({ sock, msg, parsed, state, body }) {
  const yaz = (text, mentions = []) => sock.sendMessage(state.chatJid, { text, mentions }, { quoted: msg })
  const k = katla(body)
  const ben = oyuncuBul(state, parsed)

  if (k === 'katil' || k === 'join') {
    if (ben) return yaz(t('Zaten köydesin.', 'You are already in the village.'))
    if (state.oyuncular.length >= MAX_OYUNCU) return yaz(t(`Köy dolu (${MAX_OYUNCU} kişi).`, `The village is full (${MAX_OYUNCU} people).`))
    state.oyuncular.push({ jid: parsed.sender, pn: parsed.senderPn || parsed.sender })
    return yaz(t(`✅ ${mentionOf(parsed.sender)} köye katıldı (${state.oyuncular.length} kişi).`, `✅ ${mentionOf(parsed.sender)} joined the village (${state.oyuncular.length} people).`), [parsed.sender])
  }
  if (k === 'cik' || k === 'leave') {
    if (!ben) return
    if (ben.jid === state.starterJid) return yaz(t('Köyü kuran çıkamaz, `.oyunbitir` ile kapatabilirsin.', 'The founder can\'t leave, close it with `.endgame`.'))
    state.oyuncular.splice(state.oyuncular.indexOf(ben), 1)
    return yaz(t(`👋 ${displayName(ben.jid)} köyden ayrıldı (${state.oyuncular.length} kişi).`, `👋 ${displayName(ben.jid)} left the village (${state.oyuncular.length} people).`))
  }
  if (k === 'basla' || k === 'start') {
    if (parsed.sender !== state.starterJid) return yaz(t('Oyunu yalnızca köyü kuran başlatabilir.', 'Only the founder can start the game.'))
    if (state.oyuncular.length < MIN_OYUNCU) return yaz(t(`En az ${MIN_OYUNCU} kişi gerekiyor, şu an ${state.oyuncular.length}.`, `At least ${MIN_OYUNCU} people needed, now ${state.oyuncular.length}.`))
    return lobiBitir(state)
  }
  return yaz(t('`katıl`, `çık` ya da `başla` yaz.', 'Type `join`, `leave` or `start`.'))
}

async function oyCevap({ sock, msg, parsed, state, body }) {
  const yaz = (text) => sock.sendMessage(state.chatJid, { text }, { quoted: msg })
  const ben = oyuncuBul(state, parsed)
  // Seyircinin yanıtı sohbettir, cevap verilmez.
  if (!ben) return
  if (!ben.canli) return yaz(t('💀 Ölüler oy veremez.', '💀 The dead can\'t vote.'))

  const k = katla(body)
  let hedef = null
  if (k !== 'pas' && k !== 'pass' && k !== 'skip') {
    const no = Number.parseInt(k, 10)
    hedef = canlilar(state).find((o) => o.no === no)
    if (!hedef) return yaz(t('Yaşayan bir oyuncunun numarasını ya da `pas` yaz.', 'Write a living player\'s number or `pass`.'))
    if (hedef === ben) return yaz(t('Kendine oy veremezsin.', 'You can\'t vote for yourself.'))
  }

  state.oylar.set(ben.no, hedef?.no ?? null)
  const toplam = canlilar(state).length
  await yaz(`🗳️ ${displayName(ben.jid)} → ${hedef ? displayName(hedef.jid) : t('pas', 'pass')} (${state.oylar.size}/${toplam})`)
  if (state.faz === 'gunduz' && state.oylar.size >= toplam) await gunduzBitir(state)
}

async function cevapAl(ctx) {
  const { state } = ctx
  if (!oyunda(state)) return
  if (state.faz === 'lobi') return lobiCevap(ctx)
  if (state.faz === 'gunduz') return oyCevap(ctx)
  if (state.faz === 'gece' && oyuncuBul(state, ctx.parsed)) {
    await ctx.sock.sendMessage(state.chatJid, { text: t('🌙 Gece, köy uyuyor. Gece rolleri bana özelden yazar.', '🌙 It\'s night, the village sleeps. Night roles DM me.') }, { quoted: ctx.msg })
  }
}

const EYLEMLER = {
  oldur: 'vampir', isir: 'vampir',
  koru: 'doktor',
  bak: 'kahin', kontrol: 'kahin',
  kill: 'vampir', bite: 'vampir', protect: 'doktor', save: 'doktor', see: 'kahin', check: 'kahin',
}

/** Bu kelime bir gece eylemi mi? Komut grupta yazılınca uyarmak için. */
export const geceEylemiMi = (kelime) => Boolean(EYLEMLER[katla(kelime)])

/** Özelden gelen `.vampir öldür|koru|bak <no>`. */
/** Özelden yazanın oyununu bulur. İki grupta birden oynayan için gecesi süren oyun öne alınır. */
function oyunumuBul(parsed) {
  let state = null
  let ben = null
  for (const s of aktifOyunlar) {
    if (!oyunda(s)) {
      temizle(s)
      continue
    }
    const o = oyuncuBul(s, parsed)
    if (o && (!state || (s.faz === 'gece' && state.faz !== 'gece'))) {
      state = s
      ben = o
    }
  }
  return { state, ben }
}

/**
 * Özelden `.vampir`: rolü ve gecenin listesini yeniden yollar. Alıcının telefonu çevrimdışıyken
 * giden mesaj tek tikte kalıp hiç düşmeyebiliyor, oyuncu kendi isteyince yanıt hemen ulaşıyor.
 */
export async function rolHatirlat({ sock, msg, parsed }) {
  const yaz = (text) => sock.sendMessage(parsed.from, { text }, { quoted: msg })
  const { state, ben } = oyunumuBul(parsed)
  if (!state) return yaz(t('Aktif bir vampir oyununda değilsin. Oyunu grupta `.vampir` ile kur.', 'You are not in an active vampire game. Start one in the group with `.vampire`.'))
  if (state.faz === 'lobi') return yaz(t('Oyun henüz başlamadı, roller başlayınca gelir.', 'The game hasn\'t started yet, roles come when it starts.'))
  const satirlar = [rolMetni(state, ben)]
  if (!ben.canli) satirlar.push('', t('💀 Öldün, artık bir şey yapamazsın.', '💀 You are dead, you can\'t do anything now.'))
  else if (state.faz === 'gece' && ben.rol !== 'koylu') satirlar.push('', t(`🌙 *Gece ${state.gece}*`, `🌙 *Night ${state.gece}*`), '', ozelListe(state, ben))
  return yaz(satirlar.join('\n'))
}

export async function geceEylemi({ sock, msg, parsed, args }) {
  const yaz = (text) => sock.sendMessage(parsed.from, { text }, { quoted: msg })
  const gerekenRol = EYLEMLER[katla(args[0])]

  const { state, ben } = oyunumuBul(parsed)
  if (!state) return yaz(t('Aktif bir vampir oyununda değilsin.', 'You are not in an active vampire game.'))
  if (state.faz !== 'gece') return yaz(t('Şu an gece değil.', 'It\'s not night right now.'))
  if (!ben.canli) return yaz(t('💀 Ölüler bir şey yapamaz.', '💀 The dead can\'t do anything.'))
  if (ben.rol !== gerekenRol) return yaz(t(`Bu senin rolünün işi değil. Rolün: ${rolAdi(ben.rol)}`, `That is not your role\'s job. Your role: ${rolAdi(ben.rol)}`))

  const no = Number.parseInt(args[1], 10)
  const hedef = canlilar(state).find((o) => o.no === no)
  if (!hedef) return yaz(t(`Yaşayan bir oyuncunun numarasını yaz:\n\n${ozelListe(state, ben)}`, `Write a living player\'s number:\n\n${ozelListe(state, ben)}`))
  const ad = displayName(hedef.jid)

  if (ben.rol === 'vampir') {
    if (hedef.rol === 'vampir') return yaz(t('Kendi takımını ısıramazsın.', 'You can\'t bite your own team.'))
    state.vampirOylari.set(ben.no, hedef.no)
    await yaz(t(`🩸 Hedefin: *${ad}*. Vampirler farklı seçerse kurban en çok seçilenlerden çekilir.`, `🩸 Your target: *${ad}*. If the vampires choose differently, the victim is drawn from the most chosen.`))
  } else if (ben.rol === 'doktor') {
    if (hedef.no === state.sonKorunan) return yaz(t('Aynı kişiyi iki gece üst üste koruyamazsın.', 'You can\'t protect the same person two nights in a row.'))
    state.korunan = hedef.no
    state.doktorEtti = true
    await yaz(t(`🩺 Bu gece *${ad}* korunuyor.`, `🩺 *${ad}* is protected tonight.`))
  } else {
    if (state.bakti) return yaz(t('Bu gece zaten baktın.', 'You already looked tonight.'))
    state.bakti = true
    await yaz(hedef.rol === 'vampir' ? t(`🔮 *${ad}* bir VAMPİR! 🧛`, `🔮 *${ad}* is a VAMPIRE! 🧛`) : t(`🔮 *${ad}* vampir değil.`, `🔮 *${ad}* is not a vampire.`))
  }

  if (state.faz === 'gece' && oyunda(state) && geceTamam(state)) await geceBitir(state)
}

/** `.vampir` gövdesi. Çağıran grubu ve boş oyun yuvasını denetlemiştir. */
export async function start({ sock, msg, from, sender, senderPn }) {
  const state = startGame(from, {
    type: 'vampir',
    starterJid: sender,
    sock,
    faz: 'lobi',
    gece: 0,
    oyuncular: [{ jid: sender, pn: senderPn || sender }],
    sonKorunan: null,
    lastMessageId: null,
    timeoutMs: GUVENLIK_MS,
    finished: false,
    fazTimer: null,
    onAnswer: cevapAl,
    summarize: (s) => {
      const basladi = s.oyuncular.every((o) => o.rol)
      temizle(s)
      return {
        text: [t('🛑 Vampir oyunu durduruldu.', '🛑 The vampire game was stopped.'), ...(basladi ? ['', t('🎭 *Roller*', '🎭 *Roles*'), rolDokumu(s)] : [])].join('\n'),
        mentions: s.oyuncular.map((o) => o.jid),
      }
    },
    onTimeout: async () => {
      temizle(state)
      await sock.sendMessage(from, { text: t('⏱️ Vampir oyunu uzun süre ilerlemedi, kapatıldı.', '⏱️ The vampire game stalled for too long and was closed.') })
    },
  })
  if (!state) {
    await sock.sendMessage(from, { text: t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.') }, { quoted: msg })
    return
  }
  aktifOyunlar.add(state)

  const result = await sock.sendMessage(from, { text: lobiMetni(state), mentions: [sender] }, { quoted: msg })
  const id = result?.key?.id
  if (!id) {
    logger.error({ from }, t('Vampir lobi mesajının id\'si alınamadı, oyun iptal edildi', 'Could not get vampire lobby message id, game cancelled'))
    temizle(state)
    endGame(from)
    return
  }
  // Katılımlarda güncellenmez: herkes aynı lobi mesajına yanıt verir.
  setLastMessage(from, id)
  fazZamanla(state, LOBI_MS, 'lobi', () => lobiBitir(state))
}
