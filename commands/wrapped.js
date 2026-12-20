import { requireGroup } from '../lib/group.js'
import logger from '../lib/logger.js'
import { binlik } from '../lib/sayi.js'
import { botHesabiMi } from '../lib/stats.js'
import { displayName, fetchAvatar, resolveTargets } from '../lib/target.js'
import { grupWrapped, kisiWrapped, OYUN_ADI } from '../lib/wrapped.js'
import { wrappedKarti } from '../lib/wrappedKart.js'
import { t, YEREL } from '../lib/dil.js'

const GRUP_ADLARI = new Set(['grup', 'group', 'herkes'])

const AYLAR = t(['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'], ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'])

/** '2026-08-16' → '16 Ağu 2026' */
export function tarihYaz(gun) {
  if (!gun) return '?'
  const [y, a, g] = gun.split('-').map(Number)
  return `${g} ${AYLAR[a - 1]} ${y}`
}

const BIRIMLER = t([[1e33, 'desilyon'], [1e30, 'nonilyon'], [1e27, 'oktilyon'], [1e24, 'septilyon'], [1e21, 'sekstilyon'], [1e18, 'kentilyon'], [1e15, 'katrilyon'], [1e12, 'trilyon'], [1e9, 'milyar'], [1e6, 'milyon']], [[1e33, 'decillion'], [1e30, 'nonillion'], [1e27, 'octillion'], [1e24, 'septillion'], [1e21, 'sextillion'], [1e18, 'quintillion'], [1e15, 'quadrillion'], [1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']])

/** Kartta uzun rakam taşmasın: 1234567 → '1,2 milyon'. Milyonun altı binlik yazılır. */
export function kisaSayi(n) {
  const mutlak = Math.abs(n)
  for (const [esik, ad] of BIRIMLER) {
    if (mutlak >= esik) return `${(n / esik).toLocaleString(YEREL, { maximumFractionDigits: 1 })} ${ad}`
  }
  return binlik(n)
}

const isaretli = (n) => `${n > 0 ? '+' : ''}${kisaSayi(n)}`
const saatYaz = (s) => (s === null ? '—' : `${String(s).padStart(2, '0')}:00`)
const yuzde = (oran) => t(`%${(oran * 100).toLocaleString(YEREL, { maximumFractionDigits: 1 })}`, `${(oran * 100).toLocaleString(YEREL, { maximumFractionDigits: 1 })}%`)
const oyunAdi = (kod) => OYUN_ADI[kod] ?? kod
const aralik = (ilk) => (ilk ? t(`${tarihYaz(ilk)} → bugün`, `${tarihYaz(ilk)} → today`) : t('İlk kayıttan bugüne', 'From the first record to today'))
const DIP = t('Toplamlar botun ilk gününden, günlük veriler panel kaydından beri.', 'Totals since the bot\'s first day, daily data since panel recording.')

function kisiKarti(v, ad) {
  const kutular = [
    { ikon: '🏅', etiket: t('Gruptaki sıran', 'Your rank'), deger: `${v.sira}. / ${v.uyeSayisi}`, alt: t(`mesajların ${yuzde(v.grupPayi)}'i senden`, `${yuzde(v.grupPayi)} of messages are yours`) },
    { ikon: '🔥', etiket: t('En uzun seri', 'Longest streak'), deger: t(`${v.seri} gün`, `${v.seri} days`), alt: t('art arda yazdığın', 'days in a row') },
    { ikon: '📅', etiket: t('Aktif gün', 'Active days'), deger: t(`${v.aktifGun} gün`, `${v.aktifGun} days`), alt: v.toplamGun ? t(`${v.toplamGun} günün ${yuzde(v.aktifPay)}'i`, `${yuzde(v.aktifPay)} of ${v.toplamGun} days`) : '' },
    { ikon: '⏰', etiket: t('En aktif saatin', 'Your busiest hour'), deger: saatYaz(v.saat), alt: v.gecePayi ? t(`mesajların ${yuzde(v.gecePayi)}'i gece`, `${yuzde(v.gecePayi)} of messages at night`) : '' },
    ...(v.enYogun ? [{ ikon: '📈', etiket: t('En çok yazdığın gün', 'Your busiest day'), deger: t(`${binlik(v.enYogun.mesaj)} mesaj`, `${binlik(v.enYogun.mesaj)} messages`), alt: tarihYaz(v.enYogun.gun) }] : []),
    { ikon: '😂', etiket: t('Sticker · Ses', 'Stickers · Voice'), deger: `${binlik(v.stickers)} · ${binlik(v.voices)}` },
  ]
  if (v.kumar.games) {
    kutular.push({ ikon: '🎰', etiket: t('Kumar', 'Gambling'), deger: t(`${binlik(v.kumar.games)} el`, `${binlik(v.kumar.games)} hands`), alt: `net ${isaretli(v.kumar.net)} XP` })
    if (v.kumar.favori) kutular.push({ ikon: '🎲', etiket: t('Favori oyunun', 'Favorite game'), deger: oyunAdi(v.kumar.favori.oyun), alt: t(`${binlik(v.kumar.favori.games)} el`, `${binlik(v.kumar.favori.games)} hands`) })
    if (v.kumar.vurgun?.en_buyuk) kutular.push({ ikon: '💥', etiket: t('En büyük vurgunun', 'Your biggest win'), deger: `+${kisaSayi(v.kumar.vurgun.en_buyuk)} XP`, alt: oyunAdi(v.kumar.vurgun.oyun) })
  }
  if (v.zirve?.xp > 0) kutular.push({ ikon: '🏔️', etiket: t('Cüzdan zirven', 'Wallet peak'), deger: `${kisaSayi(v.zirve.xp)} XP`, alt: tarihYaz(v.zirve.gun) })
  if (v.sampiyon) kutular.push({ ikon: '🏆', etiket: t('Sezon şampiyonluğu', 'Season titles'), deger: t(`${v.sampiyon} kez`, `${v.sampiyon} times`) })
  if (v.devirZengini) kutular.push({ ikon: '⭐', etiket: 'Devir zengini', deger: `${v.devirZengini} kez` })
  if (v.es) kutular.push({ ikon: '💍', etiket: t('Evli', 'Married'), deger: displayName(v.es) })
  if (v.cete) kutular.push({ ikon: '🏴', etiket: t('Çete', 'Gang'), deger: v.cete })

  return {
    ust: 'WRAPPED',
    baslik: ad,
    altBaslik: aralik(v.ilkGun),
    hero: { deger: binlik(v.messages), etiket: t('mesaj yazdın', 'messages written') },
    rozet: v.kisilik,
    kutular,
    alt: DIP,
  }
}

function grupKarti(g) {
  const kisi = displayName
  const kutular = [
    { ikon: '👥', etiket: t('Konuşan üye', 'Members talking'), deger: t(`${g.uyeSayisi} kişi`, `${g.uyeSayisi} people`) },
    { ikon: '📅', etiket: t('Aktif gün', 'Active days'), deger: t(`${g.aktifGun} gün`, `${g.aktifGun} days`), alt: g.toplamGun ? t(`${g.toplamGun} gündür kayıtta`, `recorded for ${g.toplamGun} days`) : '' },
    ...(g.enYogun ? [{ ikon: '📈', etiket: t('En yoğun gün', 'Busiest day'), deger: t(`${binlik(g.enYogun.mesaj)} mesaj`, `${binlik(g.enYogun.mesaj)} messages`), alt: tarihYaz(g.enYogun.gun) }] : []),
    { ikon: '⏰', etiket: t('Grubun saati', 'The group\'s hour'), deger: saatYaz(g.saat) },
    { ikon: '🥇', etiket: t('En çok yazanlar', 'Top writers'), deger: kisi(g.yazanlar[0].user_jid), alt: g.yazanlar.map((y, i) => `${i + 1}. ${kisi(y.user_jid)} · ${binlik(y.messages)}`).join('\n') },
    { ikon: '😂', etiket: t('Sticker · Ses', 'Stickers · Voice'), deger: `${binlik(g.sticker)} · ${binlik(g.ses)}` },
  ]
  if (g.stickerKrali?.stickers) kutular.push({ ikon: '🖼️', etiket: t('Sticker kralı', 'Sticker king'), deger: kisi(g.stickerKrali.user_jid), alt: `${binlik(g.stickerKrali.stickers)} sticker` })
  if (g.sesKrali?.voices) kutular.push({ ikon: '🎙️', etiket: t('Podcast\'çi', 'Podcaster'), deger: kisi(g.sesKrali.user_jid), alt: t(`${binlik(g.sesKrali.voices)} ses`, `${binlik(g.sesKrali.voices)} voice notes`) })
  if (g.geceKusu) kutular.push({ ikon: '🦉', etiket: t('Gece kuşu', 'Night owl'), deger: kisi(g.geceKusu.user_jid), alt: t(`00-04 arası ${binlik(g.geceKusu.mesaj)} mesaj`, `${binlik(g.geceKusu.mesaj)} messages between 00-04`) })
  if (g.kumarEl) kutular.push({ ikon: '🎰', etiket: t('Kumar', 'Gambling'), deger: t(`${binlik(g.kumarEl)} el`, `${binlik(g.kumarEl)} hands`), alt: g.favoriOyun ? t(`favori: ${oyunAdi(g.favoriOyun.oyun)}`, `favorite: ${oyunAdi(g.favoriOyun.oyun)}`) : '' })
  if (g.kumarKrali) kutular.push({ ikon: '🤑', etiket: t('Kumarın kralı', 'King of gambling'), deger: kisi(g.kumarKrali.user_jid), alt: `net ${isaretli(g.kumarKrali.net)} XP` })
  if (g.kumarKurbani) kutular.push({ ikon: '🪦', etiket: t('Kumarın kurbanı', 'Victim of gambling'), deger: kisi(g.kumarKurbani.user_jid), alt: `net ${isaretli(g.kumarKurbani.net)} XP` })
  if (g.vurgun?.en_buyuk) kutular.push({ ikon: '💥', etiket: t('En büyük vurgun', 'Biggest win'), deger: `+${kisaSayi(g.vurgun.en_buyuk)} XP`, alt: `${kisi(g.vurgun.user_jid)} · ${oyunAdi(g.vurgun.oyun)}` })
  if (g.zirve?.xp > 0) kutular.push({ ikon: '🏔️', etiket: t('Cüzdan rekoru', 'Wallet record'), deger: `${kisaSayi(g.zirve.xp)} XP`, alt: `${kisi(g.zirve.user_jid)} · ${tarihYaz(g.zirve.gun)}` })
  if (g.sampiyon) kutular.push({ ikon: '🏆', etiket: t('En çok şampiyon', 'Most titles'), deger: kisi(g.sampiyon.user_jid), alt: t(`${g.sampiyon.kez} sezon`, `${g.sampiyon.kez} seasons`) })
  if (g.reborn || g.evlilik) kutular.push({ ikon: '♻️', etiket: 'Reborn · Evlilik', deger: `${g.reborn} · ${g.evlilik}` })

  return {
    ust: t('GRUP WRAPPED', 'GROUP WRAPPED'),
    baslik: g.ad || t('Grubumuz', 'Our group'),
    altBaslik: aralik(g.ilkGun),
    hero: { deger: binlik(g.mesaj), etiket: t('mesaj yazıldı', 'messages written') },
    rozet: null,
    kutular,
    alt: DIP,
  }
}

export default {
  name: 'wrapped',
  aliases: ['yılözeti', 'yilozeti'],
  en: 'wrapped',
  description: t('İlk kayıttan bugüne kişisel ya da grup özeti, görsel kart olarak', 'Personal or group summary from the first record to today, as an image card'),
  usage: t('.wrapped  —  .wrapped @kişi  —  .wrapped grup', '.wrapped  —  .wrapped @user  —  .wrapped group'),
  details: t([
    '`.wrapped` kendi kartın, `.wrapped @kişi` başkasınınki, `.wrapped grup` grubun.',
    'Toplam mesaj, sticker, ses ve saat dağılımı botun ilk gününden; seri, en yoğun gün ve cüzdan zirvesi panel kaydından beri sayılır.',
    'Reborn\'da silinen tablolar (banka, coin, vergi) kartta yoktur.',
  ], [
    '`.wrapped` is your card, `.wrapped @user` someone else\'s, `.wrapped group` the group\'s.',
    'Total messages, stickers, voice notes and hours count from the bot\'s first day; streaks, the busiest day and the wallet peak since the panel started recording.',
  ]),
  category: 'istatistik',
  cooldown: 60,
  ownerOnly: false,

  async execute({ sock, msg, from, args, parsed, isOwner }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      let kart
      let avatarJid
      if (GRUP_ADLARI.has((args[0] || '').toLocaleLowerCase('tr'))) {
        const g = grupWrapped(from)
        if (!g) return await yaz(t('🎁 Bu grubun henüz özeti çıkacak kadar kaydı yok.', '🎁 This group doesn\'t have enough records for a summary yet.'))
        kart = grupKarti(g)
        avatarJid = from
      } else {
        const [jid] = resolveTargets(parsed, { args, limit: 1, includeSender: true })
        if (botHesabiMi(jid) && !isOwner) return await yaz(t('🤖 Botun hesabı gizli.', '🤖 The bot\'s account is private.'))

        const v = kisiWrapped(from, jid)
        if (!v) return await yaz(t('🎁 Bu kişinin henüz kaydı yok.', '🎁 This person has no records yet.'))
        kart = kisiKarti(v, jid === parsed.sender && parsed.pushName ? parsed.pushName : displayName(jid))
        avatarJid = jid
      }

      const gorsel = await wrappedKarti({ ...kart, seed: avatarJid, avatar: await fetchAvatar(sock, avatarJid) })
      await sock.sendMessage(from, { image: gorsel, caption: `🎁 *${kart.ust}* · ${kart.baslik}` }, { quoted: msg })
    } catch (err) {
      logger.error({ err, from }, t('.wrapped başarısız', '.wrapped failed'))
      await yaz(t('🎁 Özet hazırlanamadı, sonra dene.', '🎁 The summary couldn\'t be made, try later.')).catch((e) =>
        logger.error({ err: e }, t('.wrapped hata mesajı gönderilemedi', '.wrapped could not send error message')),
      )
    }
  },
}
