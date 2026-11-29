import { requireGroupMetadata, sahipUyeKimligi, uyeKimligiBul } from '../lib/group.js'
import { OY_UCRETI, SECIM_SURE_MS } from '../lib/secim.js'
import { MAKAMLAR, makamBul, makamKoduyla } from '../lib/devlet.js'
import { binlik } from '../lib/sayi.js'
import { adayOl, oyVer, secimDurumu } from '../lib/stats.js'
import { displayName, mentionOf, resolveTargets } from '../lib/target.js'
import { trLower } from '../lib/turkishWords.js'
import { secimSonucunuZamanla } from '../games/secim.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

const KAPALI = t('🗳️ Sandıklar şu an kapalı, sonra dene.', '🗳️ The ballot boxes are closed right now, try later.')
const askida = (makam) => (makam.kod === 'baskan' ? t('🪖 Başkanlık seçimi askıya alındı.', '🪖 The presidential election is suspended.') : t(`🪖 ${makam.ad} kayyumla yönetiliyor, seçim askıda.`, `🪖 The ${makam.ad} is under a trustee, the election is suspended.`))
const MAKAM_LISTESI = MAKAMLAR.map((m) => m.adlar[0]).join(', ')
const SURE_DK = SECIM_SURE_MS / 60_000
const kalanDk = (bitis) => Math.max(1, Math.ceil((bitis - Date.now()) / 60_000))

/** `.seçim oy [makam] @kişi`: makam yazılmazsa başkanlık. */
async function oyKullan({ yaz, args, from, sender, parsed, metadata }) {
  const makam = makamBul(args[1]) ?? makamKoduyla('baskan')
  const [hedef] = resolveTargets(parsed)
  if (!hedef) return yaz(t(`Kullanım: \`.seçim oy [makam] @kişi\`  •  Makamlar: ${MAKAM_LISTESI}`, `Usage: \`.election vote [office] @user\`  •  Offices: ${MAKAM_LISTESI}`))

  const aday = uyeKimligiBul(metadata, hedef)
  if (!aday) return yaz(t('❌ Bu kişi grupta bulunamadı.', '❌ That person is not in the group.'))

  const s = oyVer({ chatJid: from, secmen: sender, aday, makam: makam.kod })
  if (!s) return yaz(KAPALI)
  if (s.askida) return yaz(askida(makam))
  if (s.secimYok) return yaz(t(`🗳️ ${makam.ad} için açık seçim yok. Başlatmak için: \`.seçim aday ${makam.adlar[0]}\``, `🗳️ No open election for ${makam.ad}. To start one: \`.election run ${makam.adlar[0]}\``))
  if (s.adayDegil) return yaz(t(`🗳️ ${mentionOf(aday)} ${makam.ad} adayı değil.`, `🗳️ ${mentionOf(aday)} is not a candidate for ${makam.ad}.`), [aday])
  if (s.zaten) return yaz(t(`🗳️ ${makam.ad} seçiminde oyunu kullandın.`, `🗳️ You already voted in the ${makam.ad} election.`))
  if (s.yetersiz) return yaz(t(`🗳️ Oy ${OY_UCRETI} XP, cüzdanında ${binlik(s.xp)} XP var.`, `🗳️ A vote costs ${OY_UCRETI} XP, your wallet has ${binlik(s.xp)} XP.`))

  return yaz(t(`🗳️ ${makam.ad} oyun sandığa atıldı.  •  ⏱️ ${kalanDk(s.bitis)} dk kaldı  •  💰 ${binlik(s.xp)} XP`, `🗳️ Your ${makam.ad} vote is in.  •  ⏱️ ${kalanDk(s.bitis)} min left  •  💰 ${binlik(s.xp)} XP`))
}

export default {
  name: 'seçim',
  aliases: ['secim', 'başkan', 'baskan'],
  en: 'election',
  description: t('30 dakikalık başkan ve bakan seçimleri', '30-minute elections for president and ministers'),
  usage: t('.seçim  —  .seçim aday [makam]  —  .seçim oy [makam] @kişi', '.election  —  .election run [office]  —  .election vote [office] @user'),
  details: t([
    `Makamlar: ${MAKAMLAR.map((m) => m.ad).join(', ')}. Makam yazılmazsa başkanlık sayılır.`,
    `Bir makama ilk aday olan o makamın seçimini başlatır, sandık ${SECIM_SURE_MS / 60_000} dakika sonra kapanır. En çok oy alan (en az 1 oy) kazanır ve yenisi seçilene kadar görevde kalır. Başkan seçilmeden önce başkan bot sahibidir.`,
    'Başkan günde bir `.faizkararı` verir, `.hazine ver` ile hazineden para dağıtır. Bakanların yetkisi `.bakan`\'dadır.',
    `Adaylık coin kurunun %1'i, oy ${OY_UCRETI} XP'dir, ikisi de yanar. Seçim başına tek oy, kendine de verebilirsin.`,
    'Eşitlikte önce aday olan kazanır. Sonuç süre dolunca gruba yazılır.',
  ], [
    `Offices: ${MAKAMLAR.map((m) => m.ad).join(', ')}. With no office given, the presidency is meant.`,
    `The first candidate for an office starts its election, the ballot closes after ${SECIM_SURE_MS / 60_000} minutes. Whoever gets the most votes (at least 1) wins and stays in office until a new one is elected. Before a president is elected, the bot owner is president.`,
    'The president sets `.setrate` once a day and hands out treasury money with `.treasury give`. Ministers\' powers are in `.minister`.',
    `Running costs 1% of the coin rate, a vote costs ${OY_UCRETI} XP, both are burned. One vote per election, you can vote for yourself.`,
    'On a tie, whoever ran first wins. The result is posted to the group when time is up.',
  ]),
  category: 'toplum',
  ownerOnly: false,

  async execute({ sock, msg, args, from, sender, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })

    try {
      const metadata = await requireGroupMetadata({ sock, msg, from, parsed })
      if (!metadata) return

      const islem = trLower(args[0] || '')

      if (islem === 'oy' || islem === 'vote') return await oyKullan({ yaz, args, from, sender, parsed, metadata })

      if (islem === 'aday' || islem === 'run') {
        const makam = args[1] ? makamBul(args[1]) : makamKoduyla('baskan')
        if (!makam) return await yaz(t(`🗳️ Böyle bir makam yok. Makamlar: ${MAKAM_LISTESI}`, `🗳️ No such office. Offices: ${MAKAM_LISTESI}`))
        const s = adayOl({ chatJid: from, userJid: sender, makam: makam.kod })
        if (!s) return await yaz(KAPALI)
        if (s.askida) return await yaz(askida(makam))
        if (s.zaten) return await yaz(t(`🗳️ Zaten ${makam.ad} adayısın.`, `🗳️ You are already a candidate for ${makam.ad}.`))
        if (s.yetersiz) return await yaz(t(`🗳️ Adaylık ${binlik(s.ucret)} XP, cüzdanında ${binlik(s.xp)} XP var.`, `🗳️ Running costs ${binlik(s.ucret)} XP, your wallet has ${binlik(s.xp)} XP.`))
        secimSonucunuZamanla({ sock, chatJid: from, makam: makam.kod, bitis: s.bitis })
        const baslik = s.basladi
          ? t(`🗳️ *${makam.ad} seçimi başladı!* ${mentionOf(sender)} ilk aday. ⏱️ ${SURE_DK} dakika sonra sandık kapanır.`, `🗳️ *The ${makam.ad} election has started!* ${mentionOf(sender)} is the first candidate. ⏱️ The ballot closes in ${SURE_DK} minutes.`)
          : t(`🗳️ ${mentionOf(sender)} ${makam.ad} adayı oldu!  •  ⏱️ ${kalanDk(s.bitis)} dk kaldı`, `🗳️ ${mentionOf(sender)} is running for ${makam.ad}!  •  ⏱️ ${kalanDk(s.bitis)} min left`)
        return await yaz(t(`${baslik}\nOy: \`.seçim oy ${makam.kod === 'baskan' ? '' : `${makam.adlar[0]} `}@kişi\`\n💸 ${binlik(s.ucret)} XP  •  💰 ${binlik(s.xp)} XP`, `${baslik}\nVote: \`.election vote ${makam.kod === 'baskan' ? '' : `${makam.adlar[0]} `}@user\`\n💸 ${binlik(s.ucret)} XP  •  💰 ${binlik(s.xp)} XP`), [sender])
      }

      const s = secimDurumu({ chatJid: from, userJid: sender })
      if (!s) return await yaz(KAPALI)

      const sahip = sahipUyeKimligi(metadata)
      const lines = []

      // Yeni gelenler bir kez, kapanışta duyurulur ve etiketlenir.
      for (const y of s.yeniler) lines.push(t(`🎉 ${makamKoduyla(y.makam).ad}: ${mentionOf(y.user_jid)} (${y.oy} oy)`, `🎉 ${makamKoduyla(y.makam).ad}: ${mentionOf(y.user_jid)} (${y.oy} votes)`))
      if (s.yeniler.length) lines.push('')

      lines.push(t('🏛️ *Hükümet*', '🏛️ *Government*'))
      for (const m of s.makamlar) {
        const kisi = m.sahip ?? (m.kod === 'baskan' ? sahip : null)
        lines.push(t(`${makamKoduyla(m.kod).ad}: ${kisi ? displayName(kisi) : 'boş'}${m.askida && m.kod !== 'baskan' ? ' (kayyum)' : ''}`, `${makamKoduyla(m.kod).ad}: ${kisi ? displayName(kisi) : 'vacant'}${m.askida && m.kod !== 'baskan' ? ' (trustee)' : ''}`))
      }

      lines.push('', t('🗳️ *Açık seçimler*', '🗳️ *Open elections*'))
      let acikVar = false
      for (const m of MAKAMLAR) {
        if (s.makamlar.find((x) => x.kod === m.kod)?.askida) {
          lines.push('', t(`${m.ad}: askıda`, `${m.ad}: suspended`))
          continue
        }
        const secim = s.secimler[m.kod]
        if (!secim) continue
        acikVar = true
        lines.push('', t(`${m.ad}  •  ⏱️ ${kalanDk(secim.bitis)} dk kaldı${secim.oyVerdi ? '  ✅' : ''}`, `${m.ad}  •  ⏱️ ${kalanDk(secim.bitis)} min left${secim.oyVerdi ? '  ✅' : ''}`))
        lines.push(...secim.adaylar.map((a) => t(`👤 ${displayName(a.user_jid)} — ${a.oy} oy`, `👤 ${displayName(a.user_jid)} — ${a.oy} votes`)))
      }
      if (!acikVar) lines.push(t('Şu an açık seçim yok.', 'No open elections right now.'))

      lines.push('', t(`Aday ol ya da seçim başlat: \`.seçim aday [makam]\` (${binlik(s.ucret)} XP)`, `Run or start an election: \`.election run [office]\` (${binlik(s.ucret)} XP)`))
      lines.push(t(`Oy ver: \`.seçim oy [makam] @kişi\` (${OY_UCRETI} XP)  •  Makamlar: ${MAKAM_LISTESI}`, `Vote: \`.election vote [office] @user\` (${OY_UCRETI} XP)  •  Offices: ${MAKAM_LISTESI}`))

      await yaz(lines.join('\n'), s.yeniler.map((y) => y.user_jid))
    } catch (err) {
      logger.error({ err, from }, t('.seçim başarısız', '.seçim failed'))
      await yaz(t('🗳️ Bir şeyler ters gitti.', '🗳️ Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.seçim hata mesajı gönderilemedi', '.seçim could not send error message')),
      )
    }
  },
}
