// Sosyal bölümün yolları (Faz 66): /s altında. Oyuncu oturumuyla girilir, kişi her grupta
// o gruptaki üye kimliğiyle (panel_hesap.user_jid) görünür. Yazma lib/sosyal.js'tedir.
import { createReadStream, existsSync } from 'node:fs'
import { DONUK_MESAJI, paraDonukMu } from '../lib/paraTavani.js'
import logger from '../lib/logger.js'
import { ROZETLER } from '../lib/rozet.js'
import * as S from '../lib/sosyal.js'
import { miktarlariCoz } from '../lib/sayi.js'
import { getBusiestHour, getDailyStreak, getStats, oyunTutari, profilVitrini, seviye, xpAyarla, xpDevret } from '../lib/stats.js'
import { kisiWrapped } from '../lib/wrapped.js'
import { hamGovde, multipartCoz } from './multipart.js'
import { endpointGecerli, panelAdresiKaydet, vapid } from './push.js'
import * as P from './sosyalSayfalar.js'
import { t, YEREL } from '../lib/dil.js'

const ARALIK_MS = 1500
const sayi = new Intl.NumberFormat(YEREL)
const DUZ = { 'Content-Type': 'text/plain; charset=utf-8' }

/** Gönderi XP'si: taban kurla ölçeklenir (`oyunTutari`), görev ve sezon puanı yazmaz. */
function xpVer({ chatJid, userJid, taban, now }) {
  const miktar = oyunTutari(chatJid, taban, now)
  return xpAyarla({ chatJid, userJid, miktar, at: now }) ? miktar : 0
}

// "Yazıyor…" son sinyalden bu kadar sonra düşer; betik yazarken 2,5 sn'de bir sinyal yollar.
const YAZIYOR_MS = 5000
// Çevrimiçi anı her istekte değil, kişi başı dakikada bir yazılır.
const AKTIF_YAZMA_MS = 60_000
// Bahşiş düğmelerinin tabanı; gönderi XP'si gibi kurla ölçeklenir (`oyunTutari`).
const BAHSIS_TABANLARI = [10, 50, 200]
const TEMALAR = ['', 'acik', 'koyu']

/** Tema yalnızca bu tarayıcının tercihidir, çerezde durur; sunucu `<html data-tema>` yazar. */
function temaOku(req) {
  for (const parca of String(req.headers.cookie ?? '').split(';')) {
    const [ad, deger] = parca.trim().split('=')
    if (ad === 'tema' && TEMALAR.includes(deger)) return deger
  }
  return ''
}

/** Bellekteki durum: bir kez gösterilen sonuç, iki yazma arası bekleme ve "yazıyor" sinyalleri. */
export function sosyalMotoru({ saat = Date.now } = {}) {
  const bildirimler = new Map()
  const sonIslem = new Map()
  // kanal: "d<alıcı>" (DM) ya da "s<sohbet id>"; kanal → (yazan → son sinyal). Yalnızca panel belleği.
  const yazanlar = new Map()
  const anahtar = (kim) => `${kim.chat}|${kim.user}`
  const aktifler = new Map()
  return {
    /** Çevrimiçi anı yazılmalı mı? Dakikada bir true döner. */
    aktifMi(kim) {
      const simdi = saat()
      if (simdi - (aktifler.get(anahtar(kim)) ?? 0) < AKTIF_YAZMA_MS) return false
      aktifler.set(anahtar(kim), simdi)
      return true
    },
    yaziyor(chat, kanal, user) {
      const k = `${chat}|${kanal}`
      if (!yazanlar.has(k)) yazanlar.set(k, new Map())
      yazanlar.get(k).set(user, saat())
    },
    /** Kanalda son YAZIYOR_MS içinde yazan kişiler, `haric` dışında. */
    kimYaziyor(chat, kanal, haric) {
      const k = `${chat}|${kanal}`
      const liste = yazanlar.get(k)
      if (!liste) return []
      const simdi = saat()
      for (const [u, t] of liste) if (simdi - t > YAZIYOR_MS) liste.delete(u)
      if (!liste.size) yazanlar.delete(k)
      return [...liste.keys()].filter((u) => u !== haric)
    },
    /** Mesaj gidince "yazıyor" hemen düşer. */
    yazmayiBitir(chat, kanal, user) {
      yazanlar.get(`${chat}|${kanal}`)?.delete(user)
    },
    bildir: (kim, metin, hata = false) => bildirimler.set(anahtar(kim), { metin, hata }),
    bildirimAl(kim) {
      const b = bildirimler.get(anahtar(kim)) ?? null
      bildirimler.delete(anahtar(kim))
      return b
    },
    /** Aynı kişinin iki yazması arasında ARALIK_MS olmalı: form iki kez gönderilmesin, akış dolmasın. */
    hizli(kim) {
      const simdi = saat()
      if (simdi - (sonIslem.get(anahtar(kim)) ?? 0) < ARALIK_MS) return true
      sonIslem.set(anahtar(kim), simdi)
      return false
    },
    /** @returns {Promise<string | null>} dosya yoksa '', görsel değilse null */
    async fotoKaydet(dosya, ayar) {
      if (!dosya) return ''
      try {
        return await S.medyaKaydet(dosya, ayar)
      } catch (err) {
        logger.warn({ err: err.message }, t('Yüklenen dosya görsel değil', 'Uploaded file is not an image'))
        return null
      }
    },
  }
}

/** Üye seçme kutuları `uye0…uyeN` adıyla gelir: multipart ayrıştırıcı aynı adlı alanların yalnızca ilkini tutar. */
const secilenUyeler = (form) => [...form.alanlar].filter(([ad, deger]) => /^uye\d+$/.test(ad) && deger).map(([, deger]) => deger)

async function formOku(req, govdeOku) {
  const tur = String(req.headers['content-type'] ?? '')
  if (tur.startsWith('multipart/form-data')) {
    const ham = await hamGovde(req)
    return ham && multipartCoz(ham, tur)
  }
  const form = await govdeOku(req, 8 * 1024)
  return form && { alanlar: new Map(form), dosya: null }
}

/** Aynı panel içindeki geri adres; dışarı yönlendirme yapılmaz. */
function geriAdres(req, yedek) {
  try {
    const u = new URL(req.headers.referer ?? '', 'http://panel')
    return u.pathname.startsWith('/s') ? u.pathname + u.search : yedek
  } catch {
    return yedek
  }
}

async function postIsle({ req, res, yol, hesapBul, ortak, motor, now }) {
  const { gonder, yonlendir } = ortak
  const form = await formOku(req, ortak.govdeOku)
  if (!form) return gonder(res, 413, t('Dosya çok büyük ya da bozuk. En çok 12 MB.', 'The file is too large or corrupt. 12 MB at most.'), DUZ)
  const al = (ad) => form.alanlar.get(ad) ?? ''
  const chat = al('grup')
  const hesap = hesapBul(chat)
  if (!hesap) return yonlendir(res, '/s')

  const kim = { chat, user: hesap.user_jid }
  const ben = kim.user
  const istemci = req.headers['x-istemci'] === '1'
  const id = Number(al('id')) || 0

  if (yol === '/s/begen') {
    const s = S.begen(chat, ben, id, now, al('tepki'))
    if (istemci) {
      const [g] = s ? S.akis(chat, ben, { id, adet: 1 }) : []
      return gonder(res, g ? 200 : 404, g ? P.eylemCubugu(chat, g, { jid: ben, tutarlar: bahsisTutarlari(chat, now) }).metin : '')
    }
    return yonlendir(res, `${geriAdres(req, P.sLink(chat))}#g${id}`)
  }

  // "Yazıyor" sinyali yazma sayılmaz: bekleme süresine girseydi hemen ardından giden mesaj reddedilirdi.
  if (yol === '/s/yaziyor') {
    const sohbet = Number(al('sohbet')) || 0
    const ile = al('ile')
    const kanal = sohbet ? (S.sohbetOku(chat, ben, sohbet) ? `s${sohbet}` : '') : (ile && S.uyeBul(chat, ile) ? `d${ile}` : '')
    if (kanal) motor.yaziyor(chat, kanal, ben)
    return gonder(res, 204, '')
  }

  if (motor.hizli(kim)) return istemci ? gonder(res, 429, t('Biraz yavaş.', 'Slow down a little.'), DUZ) : yonlendir(res, geriAdres(req, P.sLink(chat)))

  // Yönetimin yazma engeli (Faz 92): okumak ve tepki serbest, yazmak kapalı.
  const engel = S.engelBitisi(chat, ben, now)
  if (engel) {
    const metin = t(`Yönetim seni ${new Date(engel).toLocaleString(YEREL, { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} tarihine kadar yazmaktan engelledi.`, `The admins have blocked you from posting until ${new Date(engel).toLocaleString(YEREL, { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}.`)
    if (istemci) return gonder(res, 403, metin, DUZ)
    motor.bildir(kim, metin, true)
    return yonlendir(res, geriAdres(req, P.sLink(chat)))
  }

  if (yol === '/s/paylas') {
    const don = al('don')
    const medya = await motor.fotoKaydet(form.dosya)
    if (medya === null) motor.bildir(kim, t('Bu dosya bir fotoğraf değil.', 'This file is not a photo.'), true)
    else {
      const alintiId = Number(al('alinti')) || 0
      const secenekler = [1, 2, 3, 4].map((i) => al(`secenek${i}`)).filter((x) => x.trim())
      const anket = secenekler.length ? S.anketHazirla(secenekler, al('sure'), now) : null
      const etkinlik = al('etkinlik_baslik').trim() || al('etkinlik_tarih')
        ? S.etkinlikHazirla({ baslik: al('etkinlik_baslik'), tarih: al('etkinlik_tarih'), saat: al('etkinlik_saat'), yer: al('etkinlik_yer') }, now)
        : null
      const s = S.gonderiYaz({ chatJid: chat, userJid: ben, hedefJid: al('hedef'), metin: al('metin'), medya, alintiId, anket, etkinlik, now, xpVer })
      if (s.hata) {
        if (medya) S.medyaSil(medya)
        motor.bildir(kim, s.hata, true)
      } else if (s.geriAlindi) motor.bildir(kim, t('Paylaşımı geri aldın.', 'You undid the share.'))
      else if (s.xp) motor.bildir(kim, t(`Paylaşıldı. +${sayi.format(s.xp)} XP`, `Posted. +${sayi.format(s.xp)} XP`))
      else if (alintiId) motor.bildir(kim, t('Paylaşıldı.', 'Posted.'))
      // Düz paylaşım kişiyi olduğu yerde bırakır, alıntı akışa döner.
      if (alintiId && !al('metin').trim() && !medya) return yonlendir(res, `${geriAdres(req, P.sLink(chat))}#g${alintiId}`)
    }
    return yonlendir(res, don ? P.sLink(chat, '/profil', { id: don }) : P.sLink(chat))
  }
  if (yol === '/s/yorum') {
    const y = S.yorumYaz(chat, ben, id, al('metin'), now, Number(al('yanit')) || 0)
    if (istemci) return yorumDali(gonder, res, chat, ben, y?.id, now)
    return yonlendir(res, `${geriAdres(req, P.sLink(chat, '/gonderi', { id }))}#${y ? `c${y.id}` : `g${id}`}`)
  }
  if (yol === '/s/anket-oy') {
    const s = S.anketOy(chat, ben, id, Number(al('secim')), now)
    if (istemci) {
      const [g] = S.akis(chat, ben, { id, adet: 1 })
      if (!g?.anket) return gonder(res, 404, '')
      return gonder(res, s.hata ? 409 : 200, P.anketCiz(chat, g, S.uyeler(chat), now).metin)
    }
    if (s.hata) motor.bildir(kim, s.hata, true)
    return yonlendir(res, `${geriAdres(req, P.sLink(chat))}#g${id}`)
  }
  if (yol === '/s/etkinlik') {
    const s = S.etkinlikKatil(chat, ben, id, al('durum'), now)
    if (istemci) {
      const [g] = S.akis(chat, ben, { id, adet: 1 })
      if (!g?.etkinlik) return gonder(res, 404, '')
      return gonder(res, s.hata ? 409 : 200, P.etkinlikCiz(chat, g, S.uyeler(chat), now).metin)
    }
    if (s.hata) motor.bildir(kim, s.hata, true)
    return yonlendir(res, `${geriAdres(req, P.sLink(chat))}#g${id}`)
  }
  if (yol === '/s/hikaye-yanit') {
    const s = S.hikayeYanit(chat, ben, id, { tepki: al('tepki'), metin: al('metin') }, now)
    motor.bildir(kim, s.hata ?? (al('tepki') ? t('Tepkin gönderildi.', 'Your reaction was sent.') : t('Yanıtın mesaj olarak gitti.', 'Your reply was sent as a message.')), Boolean(s.hata))
    const sonraki = Number(al('sonraki')) || 0
    return yonlendir(res, sonraki ? P.sLink(chat, '/hikaye', { id: sonraki }) : P.sLink(chat))
  }
  if (yol === '/s/sohbet-kur') {
    const s = S.sohbetKur({ chatJid: chat, kuran: ben, ad: al('ad'), uyeJidler: secilenUyeler(form), now })
    if (s.hata) {
      motor.bildir(kim, s.hata, true)
      return yonlendir(res, P.sLink(chat, '/mesaj'))
    }
    return yonlendir(res, P.sLink(chat, '/sohbet', { id: s.id }))
  }
  if (yol === '/s/sohbet-yaz') {
    const medya = await motor.fotoKaydet(form.dosya, { boyut: 1024 })
    if (medya !== null && !S.sohbetYaz({ chatJid: chat, userJid: ben, id, metin: al('metin'), medya, now }) && medya) S.medyaSil(medya)
    motor.yazmayiBitir(chat, `s${id}`, ben)
    return istemci ? gonder(res, 204, '') : yonlendir(res, P.sLink(chat, '/sohbet', { id }))
  }
  if (yol === '/s/sohbet-ekle') {
    const s = S.sohbetEkle(chat, ben, id, secilenUyeler(form), now)
    if (s.hata) motor.bildir(kim, s.hata, true)
    return yonlendir(res, P.sLink(chat, '/sohbet', { id }))
  }
  if (yol === '/s/sohbet-cik') {
    if (S.sohbetCik(chat, ben, id, now)) motor.bildir(kim, t('Sohbetten ayrıldın.', 'You left the chat.'))
    return yonlendir(res, P.sLink(chat, '/mesaj'))
  }
  if (yol === '/s/yorum-tepki') {
    const anaId = S.yorumTepki(chat, ben, id, al('tepki'), now)
    if (istemci) return yorumDali(gonder, res, chat, ben, anaId, now)
    return yonlendir(res, `${geriAdres(req, P.sLink(chat))}#c${id}`)
  }
  if (yol === '/s/kaydet') {
    const s = S.kaydetDegistir(chat, ben, id, now)
    if (s) motor.bildir(kim, s.kaydedildi ? t('Kaydedildi. Kaydedilenler’de bulursun.', 'Saved. You will find it under Saved.') : t('Kayıt kaldırıldı.', 'Removed from saved.'))
    return yonlendir(res, `${geriAdres(req, P.sLink(chat))}#g${id}`)
  }
  if (yol === '/s/sabitle') {
    const s = S.sabitle(chat, ben, id)
    if (s?.hata) motor.bildir(kim, s.hata, true)
    else if (s) motor.bildir(kim, s.sabit ? t('Gönderi profilinin başına sabitlendi.', 'Post pinned to the top of your profile.') : t('Sabitleme kaldırıldı.', 'Unpinned.'))
    return yonlendir(res, P.sLink(chat, '/profil', { id: ben }))
  }
  if (yol === '/s/duzenle') {
    const s = S.gonderiDuzenle(chat, ben, id, al('metin'), now)
    if (s.hata) {
      motor.bildir(kim, s.hata, true)
      return yonlendir(res, s.bitti ? P.sLink(chat, '/gonderi', { id }) : P.sLink(chat, '/duzenle', { id }))
    }
    if (s.tamam) motor.bildir(kim, t('Gönderi düzenlendi.', 'Post edited.'))
    return yonlendir(res, P.sLink(chat, '/gonderi', { id }))
  }
  if (yol === '/s/bahsis') {
    // Hazır düğme `miktar`, elle yazılan `ozel` gelir; yazılı tutar (`50 bin`) .devret gibi çözülür.
    const ham = al('miktar') || al('ozel').trim()
    const [cozulen] = miktarlariCoz(ham.split(/\s+/)).filter(Boolean)
    const miktar = Number(cozulen)
    if (paraDonukMu(chat)) {
      motor.bildir(kim, DONUK_MESAJI(), true)
      return yonlendir(res, `${geriAdres(req, P.sLink(chat))}#g${id}`)
    }
    const s = S.bahsisVer({ chatJid: chat, userJid: ben, id, miktar, devret: xpDevret, now })
    if (s.hata) motor.bildir(kim, s.hata, true)
    else motor.bildir(kim, t(`☕ ${sayi.format(miktar)} XP bahşiş gönderdin. Cüzdanında ${sayi.format(s.kalan)} XP kaldı.`, `☕ You tipped ${sayi.format(miktar)} XP. ${sayi.format(s.kalan)} XP left in your wallet.`))
    return yonlendir(res, `${geriAdres(req, P.sLink(chat))}#g${id}`)
  }
  if (yol === '/s/vurgun') {
    // Kazanç sunucunun kumar belleğinden alınır: sayfadan gelen rakama güvenilmez, bir kez paylaşılır.
    const v = ortak.vurgunAl?.(kim)
    if (!v) {
      motor.bildir(kim, t('Paylaşılacak bir büyük kazanç yok ya da zaten paylaşıldı.', 'There is no big win to share, or it was already shared.'), true)
      return yonlendir(res, P.sLink(chat))
    }
    const s = S.gonderiYaz({ chatJid: chat, userJid: ben, metin: al('metin'), vurgun: { oyun: v.oyun, bahis: v.bahis, kazanc: v.kazanc, carpan: v.carpan }, now })
    motor.bildir(kim, s.hata ?? t('Kazancın akışta. 📣', 'Your win is on the feed. 📣'), Boolean(s.hata))
    return yonlendir(res, s.id ? `${P.sLink(chat)}#g${s.id}` : P.sLink(chat))
  }
  if (yol === '/s/sil') {
    S.gonderiSil(chat, ben, id)
    return yonlendir(res, geriAdres(req, P.sLink(chat)))
  }
  if (yol === '/s/yorum-sil') {
    S.yorumSil(chat, ben, id)
    return yonlendir(res, geriAdres(req, P.sLink(chat)))
  }
  if (yol === '/s/durt') {
    const hedef = al('id')
    const s = S.uyeBul(chat, hedef) ? S.durt(chat, ben, hedef, now) : null
    if (s?.tamam) motor.bildir(kim, t('Dürttün.', 'You poked them.'))
    else if (s?.bekleMs) motor.bildir(kim, t(`Az önce dürttün. ${Math.ceil(s.bekleMs / 60_000)} dk sonra yine dürtebilirsin.`, `You just poked them. You can poke again in ${Math.ceil(s.bekleMs / 60_000)} min.`), true)
    return yonlendir(res, P.sLink(chat, '/profil', { id: hedef }))
  }
  if (yol === '/s/mesaj-yaz') {
    const ile = al('ile')
    if (S.uyeBul(chat, ile)?.panelde) {
      const medya = await motor.fotoKaydet(form.dosya, { boyut: 1024 })
      if (medya !== null) S.dmYaz({ chatJid: chat, gonderen: ben, alici: ile, metin: al('metin'), medya, now })
      motor.yazmayiBitir(chat, `d${ile}`, ben)
    }
    return istemci ? gonder(res, 204, '') : yonlendir(res, P.sLink(chat, '/mesaj', { ile }))
  }
  if (yol === '/s/hikaye-yaz') {
    const medya = await motor.fotoKaydet(form.dosya, { boyut: 1080 })
    if (!medya) motor.bildir(kim, medya === null ? t('Bu dosya bir fotoğraf değil.', 'This file is not a photo.') : t('Önce bir fotoğraf seç.', 'Pick a photo first.'), true)
    else {
      S.hikayeYaz({ chatJid: chat, userJid: ben, medya, metin: al('metin'), now })
      motor.bildir(kim, t('Hikâyen paylaşıldı. Herkes bir kez görebilir.', 'Your story is up. Everyone can see it once.'))
    }
    return yonlendir(res, P.sLink(chat))
  }
  if (yol === '/s/profil-yaz') {
    const tur = al('tur') === 'kapak' ? 'kapak' : 'avatar'
    const medya = await motor.fotoKaydet(form.dosya, tur === 'avatar' ? { boyut: 400, kare: true } : { boyut: 1500 })
    if (medya === null) motor.bildir(kim, t('Bu dosya bir fotoğraf değil.', 'This file is not a photo.'), true)
    else {
      S.profilYaz(chat, ben, { bio: al('bio'), durum: al('durum'), now, ...(medya ? { [tur]: medya } : {}) })
      motor.bildir(kim, t('Profil kaydedildi.', 'Profile saved.'))
    }
    return yonlendir(res, P.sLink(chat, '/ayar'))
  }
  return yonlendir(res, P.sLink(chat))
}

function medyaGonder(res, ortak, ad, onbellek) {
  if (!ad || !existsSync(S.medyaYolu(ad))) return ortak.gonder(res, 404, '', DUZ)
  res.writeHead(200, { ...ortak.guvenlik, 'Content-Type': 'image/webp', 'Cache-Control': onbellek })
  createReadStream(S.medyaYolu(ad)).on('error', (err) => {
    logger.error({ err }, t('Medya gönderilemedi', 'Could not send media'))
    res.destroy()
  }).pipe(res)
}

/**
 * @returns {Promise<boolean>} istek bu bölümünse true
 * `ortak`: { gonder, yonlendir, govdeOku, grupAdlari, guvenlik }
 */
export async function sosyalIsle({ req, res, url, yontem, hesaplar, ortak, motor }) {
  if (url.pathname !== '/s' && !url.pathname.startsWith('/s/')) return false
  const { gonder, yonlendir } = ortak
  const hesapBul = (chat) => hesaplar.find((r) => r.chat_jid === chat)
  const cokGrup = hesaplar.length > 1
  const now = Date.now()

  // Web Push (Faz 67): abonelik cihaza aittir, gruba değil.
  if (yontem === 'POST' && (url.pathname === '/s/push-kayit' || url.pathname === '/s/push-sil')) {
    const form = await ortak.govdeOku(req, 2048)
    const endpoint = form?.get('endpoint') ?? ''
    if (!endpointGecerli(endpoint)) return gonder(res, 400, t('Geçersiz abonelik.', 'Invalid subscription.'), DUZ), true
    if (url.pathname === '/s/push-sil') S.pushSil(endpoint)
    else {
      S.pushKaydet({ endpoint, numara: hesaplar[0].numara, lid: hesaplar[0].lid, now })
      // VAPID'in `sub` alanı panelin kendi adresidir; nginx Host'u ve https'i verir.
      if (req.headers.host) panelAdresiKaydet(`https://${req.headers.host}`)
    }
    gonder(res, 204, '')
    return true
  }
  if (yontem === 'GET' && url.pathname === '/s/push-anahtar') {
    gonder(res, 200, vapid().acik, DUZ)
    return true
  }
  if (yontem === 'GET' && url.pathname === '/s/push-ozet') {
    gonder(res, 200, JSON.stringify(pushOzeti(hesaplar, ortak.grupAdlari())), { 'Content-Type': 'application/json; charset=utf-8' })
    return true
  }

  if (yontem === 'POST' && url.pathname === '/s/tema') {
    const form = await ortak.govdeOku(req, 1024)
    const tema = form?.get('tema') ?? ''
    const deger = TEMALAR.includes(tema) ? tema : ''
    yonlendir(res, geriAdres(req, '/s'), { 'Set-Cookie': `tema=${deger}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${deger ? 31_536_000 : 0}` })
    return true
  }
  if (yontem === 'POST') {
    await postIsle({ req, res, yol: url.pathname, hesapBul, ortak, motor, now })
    return true
  }
  if (yontem !== 'GET') return false

  const chat = url.searchParams.get('grup') ?? (hesaplar.length === 1 ? hesaplar[0].chat_jid : '')
  const hesap = hesapBul(chat)
  if (!hesap) {
    const adlar = ortak.grupAdlari()
    gonder(res, 200, P.sosyalGrupSecimi(hesaplar.map((r) => ({ chat: r.chat_jid, ad: adlar.get(r.chat_jid) ?? '' }))))
    return true
  }
  const kim = { chat, user: hesap.user_jid }

  const medyaAdi = /^\/s\/medya\/([a-f0-9]{32})$/.exec(url.pathname)?.[1]
  if (medyaAdi) {
    medyaGonder(res, ortak, S.medyaIzni(chat, kim.user, medyaAdi) ? medyaAdi : null, 'private, max-age=86400')
    return true
  }
  if (url.pathname === '/s/hikaye-medya') {
    // Hikâye bir kez görünür, tarayıcı da saklamasın.
    medyaGonder(res, ortak, S.hikayeMedyasi(chat, kim.user, Number(url.searchParams.get('id')) || 0, now), 'no-store')
    return true
  }
  if (url.pathname === '/s/sayac') {
    const s = S.sayaclar(chat, kim.user)
    gonder(res, 200, `${s.bildirim}:${s.dm}`, DUZ)
    return true
  }

  if (motor.aktifMi(kim)) S.aktifYaz(chat, kim.user, now)
  const uyeler = S.uyeler(chat)
  const benimProfil = S.profilOku(chat, kim.user, now)
  const ben = {
    ...(uyeler.find((u) => u.jid === kim.user) ?? { jid: kim.user, ad: '', xp: 0, avatar: '' }),
    sabit: benimProfil.sabit,
    tutarlar: bahsisTutarlari(chat, now),
  }

  // DM ve grup sohbeti yoklaması: yeni balonlar, kim yazıyor ve görüldü durumu birlikte döner.
  const JSON_TUR = { 'Content-Type': 'application/json; charset=utf-8' }
  if (url.pathname === '/s/mesaj-yeni') {
    const ile = url.searchParams.get('ile') ?? ''
    const yeni = S.dmAkis(chat, kim.user, ile, { sonId: Number(url.searchParams.get('son')) || 0 })
    // Bana yazan kişinin sinyali "d<ben>" kanalındadır: kanal alıcıya göre adlanır.
    const yaziyor = motor.kimYaziyor(chat, `d${kim.user}`, kim.user).includes(ile)
    gonder(res, 200, JSON.stringify({
      html: P.dmBalonlari(chat, yeni, ben).map((p) => p.metin).join(''),
      yaziyor: yaziyor ? t(`${P.adi(uyeler.find((u) => u.jid === ile))} yazıyor…`, `${P.adi(uyeler.find((u) => u.jid === ile))} is typing…`) : '',
      goruldu: S.dmGoruldu(chat, kim.user, ile),
    }), JSON_TUR)
    return true
  }
  if (url.pathname === '/s/sohbet-yeni') {
    const id = Number(url.searchParams.get('id')) || 0
    if (!S.sohbetOku(chat, kim.user, id)) {
      gonder(res, 404, '{}', JSON_TUR)
      return true
    }
    const yeni = S.sohbetAkis(chat, kim.user, id, { sonId: Number(url.searchParams.get('son')) || 0 })
    const yazanlar = motor.kimYaziyor(chat, `s${id}`, kim.user).map((j) => P.adi(uyeler.find((u) => u.jid === j)))
    gonder(res, 200, JSON.stringify({
      html: P.sohbetBalonlari(chat, yeni, ben, uyeler).map((p) => p.metin).join(''),
      yaziyor: yazanlar.length ? t(`${yazanlar.join(', ')} yazıyor…`, `${yazanlar.join(', ')} ${yazanlar.length > 1 ? 'are' : 'is'} typing…`) : '',
      gorenler: P.gorenlerMetni(S.sohbetOku(chat, kim.user, id), ben, uyeler),
    }), JSON_TUR)
    return true
  }

  if (url.pathname === '/s/akis-parca') {
    const etiket = url.searchParams.get('ad')
    const once = Number(url.searchParams.get('once')) || 0
    const gonderiler = etiket ? S.etiketAkisi(chat, kim.user, etiket, { once }) : S.akis(chat, kim.user, { once, kisi: url.searchParams.get('kisi') ?? '' })
    const sonraki = gonderiler.length >= S.AKIS_SAYFA ? gonderiler.at(-1).id : 0
    gonder(res, 200, gonderiler.map((g) => P.gonderiCiz(chat, g, uyeler, ben, now).metin).join(''), { 'X-Sonraki': String(sonraki) })
    return true
  }
  if (url.pathname === '/s/yeni-sayi') {
    gonder(res, 200, String(S.yeniGonderiSayisi(chat, Number(url.searchParams.get('son')) || 0, kim.user)), DUZ)
    return true
  }

  const grupAdi = ortak.grupAdlari().get(chat) ?? ''
  const tema = temaOku(req)
  const sayfa = (baslik, icerik, secili, sag = P.sagSutun(chat, uyeler, now, S.gundem(chat, now), S.yaklasanEtkinlikler(chat, now))) => {
    gonder(res, 200, P.sosyalKabuk(baslik, icerik, {
      chat, ben, grupAdi, sayac: S.sayaclar(chat, kim.user), secili, sag, cokGrup, sorgu: url.searchParams.get('q') ?? '',
      tema, uyeAdlari: uyeler.filter((u) => u.ad && u.jid !== ben.jid).map((u) => u.ad),
    }))
    return true
  }
  const bildirim = () => motor.bildirimAl(kim)

  switch (url.pathname) {
    case '/s': {
      try {
        S.gazeteKontrol(chat, now, xpVer)
      } catch (err) {
        logger.error({ err, chat }, t('Haftalık gazete yazılamadı', 'Could not write weekly gazette'))
      }
      const once = Number(url.searchParams.get('once')) || 0
      const gonderiler = S.akis(chat, kim.user, { once })
      // "Buraya kadar okudun" yalnızca ilk sayfadadır; görülen yer ilk sayfa açılınca ilerler.
      const okunan = once ? 0 : S.akisGorulen(chat, kim.user, gonderiler[0]?.id ?? 0)
      return sayfa(t('Haber kaynağı', 'News feed'), P.akisSayfasi({ chat, ben, gonderiler, uyeler, hikayeler: S.hikayeler(chat, kim.user, now), bildirim: bildirim(), okunan, now }), 'akis')
    }
    case '/s/gonderi': {
      const [g] = S.akis(chat, kim.user, { id: Number(url.searchParams.get('id')) || -1, adet: 1 })
      return sayfa(t('Gönderi', 'Post'), P.tekGonderiSayfasi({ chat, ben, gonderi: g, uyeler, now }), 'akis')
    }
    case '/s/profil': {
      const kisi = uyeler.find((u) => u.jid === url.searchParams.get('id')) ?? ben
      const stats = getStats(chat, kisi.jid)
      const veri = { ...stats, level: seviye(stats.xp), seri: getDailyStreak(chat, kisi.jid), saat: getBusiestHour(chat, kisi.jid)?.hour ?? null }
      const profil = S.profilOku(chat, kisi.jid, now)
      const [sabitGonderi] = profil.sabit ? S.akis(chat, kim.user, { id: profil.sabit, adet: 1 }) : []
      return sayfa(P.adi(kisi), P.profilSayfasi({
        chat, ben, kisi, profil, stats, seviye: veri.level,
        rozetler: ROZETLER.filter((r) => r.deger(veri) >= r.hedef),
        wrapped: kisiWrapped(chat, kisi.jid, now),
        vitrin: profilVitrini(chat, kisi.jid, now),
        sabitGonderi: sabitGonderi ?? null,
        kayitSayisi: kisi.jid === ben.jid ? S.kayitSayisi(chat, kim.user) : 0,
        gonderiler: S.akis(chat, kim.user, { kisi: kisi.jid }), uyeler, bildirim: bildirim(), now,
      }), kisi.jid === ben.jid ? 'profil' : '')
    }
    case '/s/etiket': {
      const etiket = (url.searchParams.get('ad') ?? '').toLocaleLowerCase('tr').slice(0, 40)
      const gonderiler = S.etiketAkisi(chat, kim.user, etiket, { once: Number(url.searchParams.get('once')) || 0 })
      return sayfa(`#${etiket}`, P.etiketSayfasi({ chat, ben, etiket, gonderiler, uyeler, now }), '')
    }
    case '/s/alinti': {
      const [g] = S.akis(chat, kim.user, { id: Number(url.searchParams.get('id')) || -1, adet: 1 })
      // Düz paylaşım alıntılanırsa özgün gönderi alıntılanır.
      const hedef = g && g.alinti_id && !g.metin && !g.medya && g.alinti && !g.alinti.silindi ? g.alinti : g
      return sayfa(t('Alıntıla', 'Quote'), P.alintiSayfasi({ chat, ben, gonderi: hedef, uyeler, now }), '')
    }
    case '/s/ayar':
      return sayfa(t('Profili düzenle', 'Edit profile'), P.ayarSayfasi({ chat, profil: benimProfil, bildirim: bildirim(), tema, now }), 'ayar')
    case '/s/kaydedilen':
      return sayfa(t('Kaydedilenler', 'Saved'), P.kaydedilenSayfasi({ chat, ben, gonderiler: S.kaydedilenler(chat, kim.user), uyeler, bildirim: bildirim(), now }), 'kaydedilen')
    case '/s/duzenle': {
      const [g] = S.akis(chat, kim.user, { id: Number(url.searchParams.get('id')) || -1, adet: 1 })
      if (!g || !S.duzenlenebilir(g, kim.user, now)) {
        motor.bildir(kim, g ? t('Gönderi yalnızca ilk 10 dakikada düzenlenebilir.', 'A post can only be edited in its first 10 minutes.') : t('Bu gönderi silinmiş.', 'This post was deleted.'), true)
        yonlendir(res, g ? P.sLink(chat, '/gonderi', { id: g.id }) : P.sLink(chat))
        return true
      }
      return sayfa(t('Düzenle', 'Edit'), P.duzenleSayfasi({ chat, gonderi: g, bildirim: bildirim(), now }), '')
    }
    case '/s/arkadas':
      return sayfa(t('Arkadaşlar', 'Friends'), P.arkadasSayfasi({ chat, uyeler: uyeler.filter((u) => u.jid !== ben.jid), now }), 'arkadas')
    case '/s/bildirim': {
      const liste = S.bildirimler(chat, kim.user)
      S.bildirimleriOku(chat, kim.user)
      return sayfa(t('Bildirimler', 'Notifications'), P.bildirimSayfasi({ chat, liste, uyeler, now }), 'bildirim')
    }
    case '/s/ara': {
      const sorgu = (url.searchParams.get('q') ?? '').slice(0, 80)
      if (/^#[\p{L}\p{N}_]{1,40}$/u.test(sorgu.trim())) {
        yonlendir(res, P.sLink(chat, '/etiket', { ad: sorgu.trim().slice(1).toLocaleLowerCase('tr') }))
        return true
      }
      return sayfa(t('Ara', 'Search'), P.araSayfasi({ chat, ben, sorgu, sonuc: S.ara(chat, kim.user, sorgu), uyeler, now }), 'ara')
    }
    case '/s/sohbet': {
      const sohbet = S.sohbetOku(chat, kim.user, Number(url.searchParams.get('id')) || 0)
      if (!sohbet) {
        motor.bildir(kim, t('Bu sohbet yok ya da ondan ayrıldın.', "This chat doesn't exist or you left it."), true)
        yonlendir(res, P.sLink(chat, '/mesaj'))
        return true
      }
      const mesajlar = S.sohbetAkis(chat, kim.user, sohbet.id)
      return sayfa(sohbet.ad, P.grupSohbetSayfasi({
        chat, ben, sohbet: S.sohbetOku(chat, kim.user, sohbet.id), mesajlar, uyeler, bildirim: bildirim(), now,
      }), 'mesaj', '')
    }
    case '/s/mesaj': {
      const ile = url.searchParams.get('ile')
      const karsi = ile && ile !== ben.jid ? uyeler.find((u) => u.jid === ile) : null
      if (karsi) {
        const mesajlar = S.dmAkis(chat, kim.user, karsi.jid)
        return sayfa(P.adi(karsi), P.sohbetSayfasi({ chat, ben, karsi, mesajlar, goruldu: S.dmGoruldu(chat, kim.user, karsi.jid) }), 'mesaj', '')
      }
      return sayfa(t('Mesajlar', 'Messages'), P.mesajListesi({
        chat, konusmalar: S.konusmalar(chat, kim.user), sohbetler: S.sohbetler(chat, kim.user), uyeler, ben, bildirim: bildirim(), now,
      }), 'mesaj')
    }
    case '/s/hikaye': {
      const id = Number(url.searchParams.get('id')) || 0
      const acilan = S.hikayeAc(chat, kim.user, id, now)
      if (!acilan?.hikaye) {
        motor.bildir(kim, acilan?.goruldu ? t('Bu hikâyeyi zaten gördün.', 'You already saw this story.') : t('Bu hikâye artık yok.', 'This story is gone.'), true)
        yonlendir(res, P.sLink(chat))
        return true
      }
      const hikaye = acilan.hikaye
      const kendim = hikaye.user_jid === kim.user
      const hk = S.hikayeler(chat, kim.user, now)
      const benimKi = hk.benim.findIndex((x) => x.id === hikaye.id)
      const sonraki = kendim ? (hk.benim[benimKi + 1]?.id ?? 0) : (hk.kisiler.flatMap((k) => k.liste)[0]?.id ?? 0)
      const sahip = uyeler.find((u) => u.jid === hikaye.user_jid) ?? { jid: hikaye.user_jid, ad: '' }
      return sayfa(t('Hikâye', 'Story'), P.hikayeSayfasi({
        chat, hikaye, sahip, kendim, izleyenler: kendim ? hk.benim[benimKi]?.izleyenler ?? [] : [], uyeler, sonraki, bildirim: bildirim(), now,
      }), '', '')
    }
    default:
      yonlendir(res, P.sLink(chat))
      return true
  }
}

const OZET_METNI = {
  begeni: t('gönderine tepki verdi', 'reacted to your post'), yorum: t('gönderine yorum yaptı', 'commented on your post'), etiket: t('seni etiketledi', 'tagged you'), duvar: t('duvarına yazdı', 'wrote on your wall'),
  durt: t('seni dürttü', 'poked you'), paylasim: t('gönderini paylaştı', 'shared your post'), alinti: t('gönderini alıntıladı', 'quoted your post'),
  yanit: t('yorumuna yanıt verdi', 'replied to your comment'), yorum_tepki: t('yorumuna tepki verdi', 'reacted to your comment'), anket_oy: t('anketine oy verdi', 'voted in your poll'),
  etkinlik_katil: t('etkinliğine geliyor', 'is coming to your event'), bahsis: t('gönderine bahşiş bıraktı ☕', 'tipped your post ☕'),
}

function bahsisTutarlari(chat, now) {
  return [...new Set(BAHSIS_TABANLARI.map((n) => oyunTutari(chat, n, now)))].filter((n) => n > 0)
}

/** Servis işçisinin gösterdiği bildirim; DM metni gösterilmez, kilit ekranında okunmasın. */
function pushOzeti(hesaplar, grupAdlari) {
  const son = S.sonOkunmamis(hesaplar)
  if (!son) return { baslik: t('Yeni bildirim', 'New notification'), metin: t('Açıp bak.', 'Open to see.'), adres: '/s' }
  const ad = (jid) => S.uyeBul(son.chat_jid, jid)?.ad || 'Biri'
  const grup = grupAdlari.get(son.chat_jid) || t('Grup', 'Group')
  if (son.kaynak === 'dm') return { baslik: grup, metin: t(`${ad(son.gonderen)} sana mesaj gönderdi`, `${ad(son.gonderen)} sent you a message`), adres: P.sLink(son.chat_jid, '/mesaj', { ile: son.gonderen }), etiket: `dm-${son.gonderen}` }
  if (son.kaynak === 'sohbet') return { baslik: grup, metin: t(`${ad(son.gonderen)}, ${son.ad} sohbetine yazdı`, `${ad(son.gonderen)} wrote in ${son.ad}`), adres: P.sLink(son.chat_jid, '/sohbet', { id: son.sohbet_id }), etiket: `sohbet-${son.sohbet_id}` }
  if (son.tur === 'etkinlik_yakin') return { baslik: grup, metin: t('📅 Katılacağın etkinlik 1 saat içinde başlıyor', '📅 An event you are going to starts within an hour'), adres: P.sLink(son.chat_jid, '/gonderi', { id: son.gonderi_id }), etiket: `b-${son.id}` }
  if (son.tur === 'hafta') return { baslik: grup, metin: t('🏆 Gönderin haftanın gönderisi seçildi', '🏆 Your post was picked as post of the week'), adres: P.sLink(son.chat_jid, '/gonderi', { id: son.gonderi_id }), etiket: `b-${son.id}` }
  return {
    baslik: grup,
    metin: `${ad(son.kimden)} ${OZET_METNI[son.tur] ?? t('bir şey yaptı', 'did something')}`,
    adres: son.gonderi_id ? P.sLink(son.chat_jid, '/gonderi', { id: son.gonderi_id }) : P.sLink(son.chat_jid, '/bildirim'),
    etiket: `b-${son.id}`,
  }
}

/** Betik için yorum dalının (ana yorum ve yanıtları) güncel HTML'i. */
function yorumDali(gonder, res, chat, ben, yorumId, now) {
  const y = yorumId ? S.yorumOku(chat, ben, yorumId) : null
  const [g] = y ? S.akis(chat, ben, { id: y.gonderi_id, adet: 1 }) : []
  if (!g) return gonder(res, 404, '')
  const uyeler = S.uyeler(chat)
  return gonder(res, 200, P.yorumCiz(chat, g, y, uyeler, uyeler.find((u) => u.jid === ben) ?? { jid: ben }, now).metin)
}
