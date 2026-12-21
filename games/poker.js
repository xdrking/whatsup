// .poker akışı: lobi, özelden kartlar, sıra zamanlayıcısı, el sonu ve masanın kapanışı.
// Kurallar lib/poker.js'tedir. Para oyuncular arasıdır: giriş katılırken `xpCek` ile alınır,
// masadan kalkarken `pokerKalk` ile önündeki çip cüzdana döner. Kasa ve hazine yoktur.
import logger from '../lib/logger.js'
import { kumarEngeli } from '../lib/kumar.js'
import {
  elBaslat, eliIadeEt, gorme, hamle, kartlarYaz, MAX_OYUNCU, masaKur, masadakiler, MIN_OYUNCU,
} from '../lib/poker.js'
import { binlik, miktarlariCoz } from '../lib/sayi.js'
import { getStats, kumarYasagi, pokerKalk, xpCek } from '../lib/stats.js'
import { displayName, oyunEtiketi } from '../lib/target.js'
import { endGame, getGame, setLastMessage, startGame, touchGame } from './gameManager.js'
import { katla } from './kimim.js'
import { t } from '../lib/dil.js'

const LOBI_MS = 2 * 60_000
const HAMLE_MS = 90_000
const EL_ARASI_MS = 8_000
// Her hamlede yenilenir; yalnızca takılan masa yuvayı sonsuza dek tutmasın diye.
const GUVENLIK_MS = 10 * 60_000
// Üst üste bu kadar süresi dolan oyuncu masadan kaldırılır, kalanlar onu beklemesin.
const ZAMAN_ASIMI_SINIRI = 2

// Özelden `.poker` yazan oyuncunun masası buradan bulunur: özel sohbet grubu söylemez.
const aktifMasalar = new Set()

// Anahtarlar katla() çıktısıdır: Türkçe harfler ASCII'ye iner, noktalama atılır.
const HAMLELER = {
  pas: 'pas', check: 'pas', kontrol: 'pas',
  gor: 'gor', call: 'gor',
  artir: 'artir', raise: 'artir', yukselt: 'artir',
  hepsi: 'hepsi', allin: 'hepsi',
  cekil: 'cekil', fold: 'cekil', yat: 'cekil',
}

const masada = (state) => getGame(state.chatJid) === state && !state.finished
const isaretli = (n) => `${n >= 0 ? '+' : ''}${binlik(n)}`

function temizle(state) {
  state.finished = true
  clearTimeout(state.timer)
  aktifMasalar.delete(state)
}

function zamanla(state, ms, fn) {
  clearTimeout(state.timer)
  const adim = ++state.adim
  state.timer = setTimeout(() => {
    if (!masada(state) || state.adim !== adim) return
    fn().catch((err) => logger.error({ err, chatJid: state.chatJid }, t('Poker zamanlayıcısı işlenemedi', 'Could not process poker timer')))
  }, ms)
  state.timer.unref?.()
  touchGame(state.chatJid)
}

// Grupta LID, özelde numara gelebilir: ikisine de bakılır.
function oyuncuBul(liste, parsed) {
  const kimlikler = [parsed.sender, parsed.senderPn].filter(Boolean)
  return liste.find((o) => kimlikler.includes(o.jid) || kimlikler.includes(o.pn)) || null
}

async function grubaYaz(state, text, mentions = [], { son = false } = {}) {
  const result = await state.sock.sendMessage(state.chatJid, { text, mentions })
  if (son) {
    const id = result?.key?.id
    if (!id) throw new Error('Poker masa mesajının id\'si alınamadı')
    setLastMessage(state.chatJid, id)
  }
  return result
}

/** Masadan kalkan ya da çipi biten oyuncunun hesabı hemen kapanır, önündeki çip cüzdana döner. */
function oyuncuCikar(state, o) {
  if (o.cikti) return
  const r = pokerKalk({ sonucId: state.sonucId, chatJid: state.chatJid, userJid: o.jid, giris: state.giris, kalan: o.stack })
  o.sonuc = r?.fark ?? o.stack - state.giris
  o.stack = 0
  o.cikti = true
  o.kalkti = true
}

/** Masa hangi anda kapanırsa kapansın para kaybolmaz: yarım elin katkıları iade edilir, herkes kalkar. */
function kapanisMetni(state, giris) {
  if (!state.masa) {
    for (const o of state.oyuncular) {
      pokerKalk({ chatJid: state.chatJid, userJid: o.jid, giris: state.giris, kalan: state.giris, kaydet: false })
    }
    state.oyuncular = []
    return t(`${giris}\nGirişler iade edildi.`, `${giris}\nBuy-ins were refunded.`)
  }
  eliIadeEt(state.masa)
  for (const o of state.masa.oyuncular) oyuncuCikar(state, o)
  // Sıralama listesi değil ama herkesi etiketlemeye gerek yok: ad düz yazılır.
  const satirlar = [...state.masa.oyuncular]
    .sort((a, b) => b.sonuc - a.sonuc)
    .map((o) => `${o.sonuc >= 0 ? '🟢' : '🔴'} ${displayName(o.jid)}: ${isaretli(o.sonuc)} XP`)
  return [giris, '', t('🧾 *Masa sonucu*', '🧾 *Table result*'), ...satirlar].join('\n')
}

async function masaKapat(state, giris) {
  temizle(state)
  endGame(state.chatJid)
  await grubaYaz(state, kapanisMetni(state, giris))
}

function masaMetni(state, ust) {
  const { masa } = state
  const sokak = { preflop: 'Preflop', flop: 'Flop', turn: 'Turn', river: 'River' }[masa.faz]
  const pot = masa.oyuncular.reduce((top, o) => top + o.katki, 0)
  const sira = masa.oyuncular[masa.sira]
  const borc = gorme(masa, sira)

  const liste = masa.oyuncular
    .filter((o) => o.elde)
    .map((o, i) => {
      const isaret = o.cekildi ? ' ❌' : o.hepsi ? t(' 🔥hepsi', ' 🔥all-in') : o === sira ? ' ◀️' : ''
      const dealer = masa.oyuncular.indexOf(o) === masa.dealer ? ' Ⓓ' : ''
      return `${i + 1}. ${displayName(o.jid)}${dealer} · ${binlik(o.stack)}${o.tur ? t(` (bu tur ${binlik(o.tur)})`, ` (this round ${binlik(o.tur)})`) : ''}${isaret}`
    })

  return [
    ...(ust ? [ust, ''] : []),
    t(`🃏 *POKER* · El ${masa.el} · ${sokak} · Körler ${binlik(masa.kucuk)}/${binlik(masa.buyuk)}`, `🃏 *POKER* · Hand ${masa.el} · ${sokak} · Blinds ${binlik(masa.kucuk)}/${binlik(masa.buyuk)}`),
    t(`🂠 Masa: ${masa.board.length ? kartlarYaz(masa.board) : '—'}`, `🂠 Board: ${masa.board.length ? kartlarYaz(masa.board) : '—'}`),
    `💰 Pot: ${binlik(pot)}`,
    '',
    ...liste,
    '',
    `▶️ ${t('Sıra', 'Turn')}: ${oyunEtiketi(sira.jid)}${borc ? t(` · görmek için ${binlik(borc)}`, ` · ${binlik(borc)} to call`) : ''}`,
    t(`↩️ Bu mesaja: ${borc ? '`gör`' : '`pas`'} · \`artır <miktar>\` · \`hepsi\` · \`çekil\` (${HAMLE_MS / 1000} sn)`, `↩️ Reply: ${borc ? '`call`' : '`check`'} · \`raise <amount>\` · \`allin\` · \`fold\` (${HAMLE_MS / 1000} s)`),
  ].join('\n')
}

async function siraSor(state, ust) {
  const o = state.masa.oyuncular[state.masa.sira]
  // Kalkan oyuncu sırası gelince çekilir, kimse onu beklemez.
  if (o.kalkti) return hamleIsle(state, o, 'cekil', 0, true)
  await grubaYaz(state, masaMetni(state, ust), [o.jid], { son: true })
  const { el, sira } = state.masa
  zamanla(state, HAMLE_MS, () => zamanAsimi(state, el, sira))
}

async function zamanAsimi(state, el, sira) {
  const { masa } = state
  if (masa.el !== el || masa.sira !== sira || masa.faz === 'bitti') return
  const o = masa.oyuncular[sira]
  o.zamanAsimi = (o.zamanAsimi ?? 0) + 1
  if (o.zamanAsimi >= ZAMAN_ASIMI_SINIRI) o.kalkti = true
  await hamleIsle(state, o, gorme(masa, o) ? 'cekil' : 'pas', 0, true)
}

async function hamleIsle(state, o, tip, miktar, otomatik = false) {
  const sonuc = hamle(state.masa, tip, miktar)
  if (sonuc.hata) return sonuc
  clearTimeout(state.timer)
  if (!otomatik) o.zamanAsimi = 0
  const ust = `${otomatik ? '⏱️ ' : ''}${displayName(o.jid)} ${sonuc.aciklama}${o.kalkti && tip === 'cekil' ? t(' ve masadan kalkıyor', ' and leaves the table') : ''}`
  if (state.masa.faz === 'bitti') await elSonu(state, ust)
  else await siraSor(state, ust)
  return sonuc
}

async function kartlariGonder(state) {
  const ulasmayan = []
  for (const o of state.masa.oyuncular.filter((x) => x.elde)) {
    try {
      await state.sock.sendMessage(o.pn, {
        text: t(`🃏 El ${state.masa.el}\nKartların: *${kartlarYaz(o.kartlar)}*\nÖnündeki çip: ${binlik(o.stack)}`, `🃏 Hand ${state.masa.el}\nYour cards: *${kartlarYaz(o.kartlar)}*\nYour chips: ${binlik(o.stack)}`),
      })
    } catch (err) {
      logger.error({ err, chatJid: state.chatJid }, t('Poker kartları özelden gönderilemedi', 'Could not send poker cards privately'))
      ulasmayan.push(o)
    }
  }
  return ulasmayan
}

async function elOyna(state) {
  if (!masada(state)) return
  if (!elBaslat(state.masa)) return masaKapat(state, t('🃏 Masada oynayacak iki kişi kalmadı, masa kapandı.', '🃏 Fewer than two players left, the table closed.'))

  const ulasmayan = await kartlariGonder(state)
  if (!masada(state)) return
  if (ulasmayan.length) {
    const metin = t(`Şu kişilere kartlarını özelden gönderemedim: ${ulasmayan.map((o) => oyunEtiketi(o.jid)).join(' ')}`, `I couldn\'t send cards privately to: ${ulasmayan.map((o) => oyunEtiketi(o.jid)).join(' ')}`)
    // İlk elde kimse oynamadan kapanır; sonraki ellerde oyuncu özelden `.poker` yazıp kartını ister.
    if (state.masa.el === 1) return masaKapat(state, t(`❌ ${metin}\nBota bir kez özelden yazıp tekrar deneyin.`, `❌ ${metin}\nMessage the bot privately once and try again.`))
    await grubaYaz(state, t(`⚠️ ${metin}\nBana özelden \`.poker\` yazınca kartların gelir.`, `⚠️ ${metin}\nDM me \`.poker\` and your cards will come.`), ulasmayan.map((o) => o.jid))
  }

  if (state.masa.faz === 'bitti') return elSonu(state, t('🔥 Körler herkesi hepsi yaptı.', '🔥 The blinds put everyone all in.'))
  await siraSor(state, state.masa.el === 1 ? t('🃏 Kartlar özelden dağıtıldı. Gelmediyse bana özelden `.poker` yaz.', '🃏 Cards were dealt privately. If yours did not arrive, DM me `.poker`.') : '')
}

async function elSonu(state, ust) {
  const { masa } = state
  const { sonuc } = masa
  const satirlar = [ust, '', t(`🃏 *El ${masa.el} bitti*`, `🃏 *Hand ${masa.el} is over*`)]
  if (sonuc.showdown) {
    satirlar.push(t(`🂠 Masa: ${kartlarYaz(masa.board)}`, `🂠 Board: ${kartlarYaz(masa.board)}`), '')
    for (const e of sonuc.eller) satirlar.push(`${displayName(e.oyuncu.jid)}: ${kartlarYaz(e.oyuncu.kartlar)} · ${e.ad}`)
  }
  satirlar.push('')
  sonuc.potlar.forEach((p, i) => {
    const ad = sonuc.potlar.length > 1 ? (i === 0 ? t('Ana pot', 'Main pot') : t(`Yan pot ${i}`, `Side pot ${i}`)) : 'Pot'
    satirlar.push(`🏆 ${ad} (${binlik(p.miktar)}): ${p.kazananlar.map((o) => displayName(o.jid)).join(', ')}`)
  })

  const cikanlar = []
  for (const o of masa.oyuncular) {
    if (o.cikti || (o.stack > 0 && !o.kalkti)) continue
    const bitti = o.stack === 0
    cikanlar.push(bitti ? t(`💸 ${displayName(o.jid)} çipini bitirdi`, `💸 ${displayName(o.jid)} ran out of chips`) : t(`🚶 ${displayName(o.jid)} masadan kalktı (${binlik(o.stack)})`, `🚶 ${displayName(o.jid)} left the table (${binlik(o.stack)})`))
    oyuncuCikar(state, o)
  }
  if (cikanlar.length) satirlar.push('', ...cikanlar)

  if (masadakiler(masa).length < MIN_OYUNCU) {
    temizle(state)
    endGame(state.chatJid)
    satirlar.push('', kapanisMetni(state, t('🃏 Masada tek kişi kaldı, masa kapandı.', '🃏 One player left, the table closed.')))
    return grubaYaz(state, satirlar.join('\n'))
  }

  satirlar.push('', t(`⏭️ Sonraki el ${EL_ARASI_MS / 1000} sn sonra. Kalkmak için masa mesajına \`kalk\` yaz.`, `⏭️ Next hand in ${EL_ARASI_MS / 1000} s. Reply \`leave\` to the table message to leave.`))
  await grubaYaz(state, satirlar.join('\n'))
  zamanla(state, EL_ARASI_MS, () => elOyna(state))
}

function girisAl(state, jid) {
  const xp = getStats(state.chatJid, jid).xp
  const engel = kumarEngeli(xp, kumarYasagi(state.chatJid, jid))
  if (engel) return engel
  const r = xpCek({ chatJid: state.chatJid, userJid: jid, miktar: state.giris })
  if (!r || r.yetersiz) return t(`Masaya oturmak için ${binlik(state.giris)} XP gerekiyor, cüzdanında ${binlik(xp)} var.`, `You need ${binlik(state.giris)} XP to sit, your wallet has ${binlik(xp)}.`)
  return null
}

async function lobiCevap({ sock, msg, parsed, state, body }) {
  const yaz = (text, mentions = []) => sock.sendMessage(state.chatJid, { text, mentions }, { quoted: msg })
  const k = katla(body)
  const ben = oyuncuBul(state.oyuncular, parsed)

  if (k === 'katil' || k === 'join' || k === 'sit') {
    if (ben) return yaz(t('Zaten masadasın.', 'You are already at the table.'))
    if (state.oyuncular.length >= MAX_OYUNCU) return yaz(t(`Masa dolu (${MAX_OYUNCU} kişi).`, `The table is full (${MAX_OYUNCU} people).`))
    const engel = girisAl(state, parsed.sender)
    if (engel) return yaz(`❌ ${engel}`)
    state.oyuncular.push({ jid: parsed.sender, pn: parsed.senderPn || parsed.sender })
    return yaz(t(`✅ ${oyunEtiketi(parsed.sender)} masaya oturdu, ${binlik(state.giris)} XP çip aldı (${state.oyuncular.length} kişi).`, `✅ ${oyunEtiketi(parsed.sender)} sat down with ${binlik(state.giris)} XP in chips (${state.oyuncular.length} people).`), [parsed.sender])
  }
  if (k === 'cik' || k === 'kalk' || k === 'leave' || k === 'quit') {
    if (!ben) return
    if (ben.jid === state.starterJid) return yaz(t('Masayı kuran çıkamaz, `.oyunbitir` ile kapatabilirsin.', 'The host can\'t leave, close the table with `.endgame`.'))
    state.oyuncular.splice(state.oyuncular.indexOf(ben), 1)
    pokerKalk({ chatJid: state.chatJid, userJid: ben.jid, giris: state.giris, kalan: state.giris, kaydet: false })
    return yaz(t(`👋 ${displayName(ben.jid)} masadan kalktı, girişi iade edildi (${state.oyuncular.length} kişi).`, `👋 ${displayName(ben.jid)} left, buy-in refunded (${state.oyuncular.length} people).`))
  }
  if (k === 'basla' || k === 'start') {
    if (parsed.sender !== state.starterJid) return yaz(t('Oyunu yalnızca masayı kuran başlatabilir.', 'Only the host can start the game.'))
    if (state.oyuncular.length < MIN_OYUNCU) return yaz(t(`En az ${MIN_OYUNCU} kişi gerekiyor, şu an ${state.oyuncular.length}.`, `At least ${MIN_OYUNCU} people needed, now ${state.oyuncular.length}.`))
    return lobiBitir(state)
  }
  return yaz(t('`katıl`, `çık` ya da `başla` yaz.', 'Type `join`, `leave` or `start`.'))
}

async function lobiBitir(state) {
  if (state.faz !== 'lobi') return
  if (state.oyuncular.length < MIN_OYUNCU) {
    return masaKapat(state, t(`🃏 Yeterli oyuncu toplanmadı (en az ${MIN_OYUNCU}), masa açılmadı.`, `🃏 Not enough players (at least ${MIN_OYUNCU}), the table did not open.`))
  }
  state.faz = 'masa'
  state.masa = masaKur({ oyuncular: state.oyuncular, giris: state.giris })
  await elOyna(state)
}

async function masaCevap({ sock, msg, parsed, state, body }) {
  const yaz = (text) => sock.sendMessage(state.chatJid, { text }, { quoted: msg })
  const { masa } = state
  const ben = oyuncuBul(masa.oyuncular, parsed)
  if (!ben || ben.cikti) return

  const [ilk, ...geri] = body.trim().split(/\s+/)
  const kelime = katla(ilk)
  if (kelime === 'kalk' || kelime === 'leave') {
    if (ben.kalkti) return
    ben.kalkti = true
    if (masa.faz !== 'bitti' && masa.oyuncular[masa.sira] === ben) return hamleIsle(state, ben, 'cekil', 0)
    if (masa.faz === 'bitti' || !ben.elde || ben.cekildi) return yaz(t('🚶 El bitince çipin cüzdanına döner.', '🚶 Your chips return to your wallet when the hand ends.'))
    return yaz(t('🚶 Sıran gelince çekileceksin, el bitince çipin cüzdanına döner.', '🚶 You will fold on your turn, your chips return to your wallet when the hand ends.'))
  }

  const tip = HAMLELER[kelime]
  if (!tip) return
  if (masa.faz === 'bitti') return yaz(t('Sonraki el birazdan başlıyor.', 'The next hand starts soon.'))
  if (masa.oyuncular[masa.sira] !== ben) return yaz(t(`Sıra sende değil, ${displayName(masa.oyuncular[masa.sira].jid)} bekleniyor.`, `Not your turn, waiting for ${displayName(masa.oyuncular[masa.sira].jid)}.`))

  const miktar = tip === 'artir' ? Number.parseInt(miktarlariCoz(geri).join(''), 10) : 0
  const sonuc = await hamleIsle(state, ben, tip, miktar)
  if (sonuc?.hata) await yaz(`❌ ${sonuc.hata}`)
}

async function cevapAl(args) {
  if (args.state.faz === 'lobi') return lobiCevap(args)
  if (args.state.faz === 'masa') return masaCevap(args)
}

function lobiMetni(state) {
  return [
    t('🃏 *POKER MASASI* (Texas Hold\'em)', '🃏 *POKER TABLE* (Texas Hold\'em)'), '',
    t(`${oyunEtiketi(state.starterJid)} masa kuruyor. Giriş: *${binlik(state.giris)} XP*`, `${oyunEtiketi(state.starterJid)} is opening a table. Buy-in: *${binlik(state.giris)} XP*`),
    t('↩️ Oturmak için *bu mesaja* `katıl`, kalkmak için `çık` yaz.', '↩️ Reply `join` to *this message* to sit, `leave` to stand up.'),
    t(`Kuran \`başla\` yazınca ya da ${LOBI_MS / 60_000} dk dolunca oyun başlar (${MIN_OYUNCU}-${MAX_OYUNCU} kişi).`, `The game starts when the host types \`start\` or after ${LOBI_MS / 60_000} min (${MIN_OYUNCU}-${MAX_OYUNCU} people).`),
    t('Para oyuncular arasındadır, kasa yoktur. Masa kapanınca önündeki çip cüzdanına döner.', 'The money is between players, there is no house. When the table closes your chips return to your wallet.'),
    t('⚠️ Kartlar özelden gelir. Bota hiç özelden yazmamış olana ulaşamayabilirim.', '⚠️ Cards come in private. I may not reach someone who has never messaged the bot privately.'),
  ].join('\n')
}

/** Özelden `.poker`: kartları, masayı ve önündeki çipi yeniden yollar. */
export async function kartHatirlat({ sock, msg, parsed }) {
  const yaz = (text) => sock.sendMessage(parsed.from, { text }, { quoted: msg })
  for (const state of aktifMasalar) {
    if (!masada(state)) {
      temizle(state)
      continue
    }
    const ben = state.masa && oyuncuBul(state.masa.oyuncular, parsed)
    if (!ben || ben.cikti) continue
    if (!ben.elde || state.masa.faz === 'bitti') return yaz(t(`🃏 Şu an elde değilsin. Önündeki çip: ${binlik(ben.stack)}`, `🃏 You are not in this hand. Your chips: ${binlik(ben.stack)}`))
    return yaz([
      t(`🃏 El ${state.masa.el}`, `🃏 Hand ${state.masa.el}`),
      t(`Kartların: *${kartlarYaz(ben.kartlar)}*`, `Your cards: *${kartlarYaz(ben.kartlar)}*`),
      `Masa: ${state.masa.board.length ? kartlarYaz(state.masa.board) : '—'}`,
      t(`Önündeki çip: ${binlik(ben.stack)}`, `Your chips: ${binlik(ben.stack)}`),
    ].join('\n'))
  }
  return yaz(t('Açık bir poker masasında değilsin. Masayı grupta `.poker <giriş>` ile kur.', 'You are not at an open poker table. Open one in the group with `.poker <buy-in>`.'))
}

/** `.poker <giriş>` gövdesi. Çağıran grubu, boş oyun yuvasını ve tutarı denetlemiştir. */
export async function start({ sock, msg, from, sender, senderPn, giris }) {
  const state = startGame(from, {
    type: 'poker',
    starterJid: sender,
    sock,
    giris,
    faz: 'lobi',
    oyuncular: [],
    masa: null,
    adim: 0,
    lastMessageId: null,
    timeoutMs: GUVENLIK_MS,
    finished: false,
    timer: null,
    onAnswer: cevapAl,
    // .sus ve reborn oyunu doğrudan endGame ile kapatır; çip burada iade edilir. kapanisMetni
    // tekrar çağrılmaya dayanıklıdır (kalkan oyuncu bir daha ödenmez).
    onEnd: (s) => {
      temizle(s)
      kapanisMetni(s, '')
    },
    summarize: (s) => {
      temizle(s)
      return { text: kapanisMetni(s, t('🛑 Poker masası kapatıldı.', '🛑 The poker table was closed.')) }
    },
    onTimeout: async () => {
      temizle(state)
      await sock.sendMessage(from, { text: kapanisMetni(state, t('⏱️ Poker masası uzun süre ilerlemedi, kapatıldı.', '⏱️ The poker table stalled for too long and was closed.')) })
    },
  })
  if (!state) {
    await sock.sendMessage(from, { text: t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.') }, { quoted: msg })
    return
  }

  const engel = girisAl(state, sender)
  if (engel) {
    temizle(state)
    endGame(from)
    await sock.sendMessage(from, { text: `❌ ${engel}` }, { quoted: msg })
    return
  }
  state.oyuncular.push({ jid: sender, pn: senderPn || sender })
  aktifMasalar.add(state)

  const result = await sock.sendMessage(from, { text: lobiMetni(state), mentions: [sender] }, { quoted: msg })
  const id = result?.key?.id
  if (!id) {
    logger.error({ from }, t('Poker lobi mesajının id\'si alınamadı, masa kapatıldı', 'Could not get poker lobby message id, table closed'))
    temizle(state)
    endGame(from)
    kapanisMetni(state, '')
    return
  }
  // Katılımlarda güncellenmez: herkes aynı lobi mesajına yanıt verir.
  setLastMessage(from, id)
  zamanla(state, LOBI_MS, () => lobiBitir(state))
}
