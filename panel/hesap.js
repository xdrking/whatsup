import { katliFiyat } from '../lib/sulymarket.js'
import { siberUrun } from '../lib/siber.js'
import { siberMetin } from '../lib/siberMetin.js'
import { duvarYak, oyuncuAdi, siberHedefler, siberKimlik, siberDurum, virusKullan, savunmaKullan, siberOdeme } from '../lib/stats.js'
import { tutarGecerli } from '../lib/sayi.js'
// Panelin hesap bölümü: WhatsApp'ta komutla yapılan para işleri (banka, kredi, coin, günlük,
// çalış, kira) buradan da yapılır. Kurallar kopyalanmaz, komutların çağırdığı `lib/stats.js`
// fonksiyonları çağrılır; iki taraf aynı veritabanına yazar.
import { randomInt } from 'node:crypto'
import { DONUK_MESAJI, paraDonukMu } from '../lib/paraTavani.js'
import { krediBankasi, krediUrunu, MIN_KREDI, vadeBorcu } from '../lib/kredi.js'
import { sulyCoz, sulyYaz } from '../lib/kripto.js'
import { miktarCoz } from '../lib/kumar.js'
import { malKoduyla, sehirKoduyla } from '../lib/kacak.js'
import { nftBul } from '../lib/nft.js'
import {
  bankaCek, bankaDurumu, bankaYatir, calis, claimDaily, coinAl, coinDurumu, coinPiyasasi, coinSat, ekonomiDurumu, faizDurumu, getStats,
  fidyeDurumu, fidyeOde, firarEt, hapisDurumu, karaborsaAl, karaborsaDurumu, kiraTopla, kriptoAl, kriptoDurumu, kriptoSat,
  bakimDurumu, bakimOde, coinFiyatKatiOku, muzayedeDurumu, muzayedeTeklif, susAl, susDurumu, susTak,
  kacakDurumu, kacakYolla, carkDurumu, carkOyna, coinMarketAl, sandikAc, sandikAl, sandikDevret, sandikDurumu, sandikTopluAc,
  krediCek, krediDurumu, krediOde, maskeBitisi, maskeTak, meslekDurumu, mulkAl, mulkDevret, mulkDurumu, mulkSat, mulkYukselt, nftAl, nftBoz, nftListesi, pasaportKullan, rusvetVer, servetDurumu, sulyPiyasasi,
} from '../lib/stats.js'
import { MULKLER, YUKSELTME_ADEDI } from '../lib/mulk.js'
import { carkCevir, ODULLER as CARK_ODULLERI } from '../lib/cark.js'
import { COIN_URUNLERI } from '../lib/coin.js'
import { kasaBul, odulMetni, serit, topluOzet } from '../lib/sandik.js'
import { ayarDeger } from '../lib/ayarlar.js'
import { botGonderisi, uyeler } from '../lib/sosyal.js'
import { displayName } from '../lib/target.js'
import { AZAMI_ADET, empMetni, kutuMetni, urunKoduyla } from '../lib/sulymarket.js'
import { HAZINE_YOK, hazineyiTani, miktarMetni } from './kumar.js'
import { HEPSI, t, YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)
const ARALIK_MS = 700
const KAPALI = t('Banka şu an kapalı, sonra dene.', 'The bank is closed right now, try later.')
const dakika = (ms) => `${Math.max(1, Math.ceil(ms / 60_000))} dk`

const MARKET_KAPALI = t('SulyMarket şu an kapalı, sonra dene.', 'SulyMarket is closed right now, try later.')
const TAPU_KAPALI = t('Tapu şu an kapalı, sonra dene.', 'The land registry is closed right now, try later.')
const mulkKoduyla = (kod) => MULKLER.find((m) => m.kod === kod) ?? null
const FIYAT_YOK = t('Suly fiyatı şu an alınamıyor, alım satım kapalı. Birazdan dene.', 'The Suly price is unavailable right now, trading is closed. Try again shortly.')

const tamam = (metin) => ({ tamam: metin })
const hata = (metin) => ({ hata: metin })

/** "50 milyon", "50m" → tam sayı; okunamazsa 0. */
function tamSayi(ham) {
  const n = Number(miktarMetni(ham))
  return tutarGecerli(n) && n > 0 ? n : 0
}

function kasaSatinAl({ chat, user }, { urun, miktar }, tur) {
  const kasa = kasaBul(urun)
  if (!kasa) return hata(t('Böyle bir kasa yok.', 'No such case.'))
  const adet = miktar ? tamSayi(miktar) : 1
  if (!adet || adet > 999) return hata(t('Kaç tane alacağını yaz.', 'Enter how many to buy.'))
  const s = sandikAl({ chatJid: chat, userJid: user, tur, tier: kasa.tier, adet })
  if (!s) return hata(t('Kasa deposu şu an kapalı.', 'The case depot is closed right now.'))
  if (s.sinir !== undefined) return hata(t(`Bu hafta coinle en çok ${ayarDeger('kasaHaftalikAlim')} kasa alınır. Kalan hakkın: ${Math.max(0, s.sinir)}`, `You can buy at most ${ayarDeger('kasaHaftalikAlim')} cases with coins per week. Remaining: ${Math.max(0, s.sinir)}`))
  if (s.yetersiz) return hata(`${sayi.format(s.ucret)} coin gerekiyor, sende ${sayi.format(s.bakiye)} var.`)
  return tamam(t(`${adet} × ${kasa.ad}${tur === 'anahtar' ? ' anahtarı' : ''} alındı, ${sayi.format(s.ucret)} coin ödendi.`, `Bought ${adet} × ${kasa.ad}${tur === 'anahtar' ? ' key' : ''}, paid ${sayi.format(s.ucret)} coins.`))
}

/** Her işlem `(kim, form alanları, şimdi)` alır, `{ tamam }` ya da `{ hata }` döner. */
const ISLEMLER = {
  'siber-kullan': ({chat,user},{urun,hedef,usd},now) => {
    const kim = {chatJid:chat,userJid:user,kod:urun,now}
    const sonuc = siberUrun(urun)?.tur==='virus' ? virusKullan({...kim,hedef:siberHedefler(chat).find(j=>siberKimlik(chat,j)===hedef),usd}) : savunmaKullan({...kim,tur:hedef})
    return (sonuc.engel ? hata : tamam)(siberMetin(sonuc))
  },
  // SulyMarket'in EMP'si (Faz 77) hedef istediği için burada kullanılır.
  'siber-emp': ({ chat, user }, { hedef }, now) => {
    const jid = siberHedefler(chat).find((j) => siberKimlik(chat, j) === hedef)
    if (!jid) return hata(t('Hedef bulunamadı.', 'Target not found.'))
    const s = duvarYak({ chatJid: chat, userJid: user, hedef: jid, now })
    if (!s) return hata(KAPALI)
    return (s.yakildi ? tamam : hata)(empMetni(s, oyuncuAdi(chat, jid)))
  },
  'siber-tara': ({chat,user},_,now) => {
    const d=siberDurum({chatJid:chat,userJid:user,tara:true,now})
    return tamam(t('Bulunan virüs sayısı','Viruses found')+' · '+d.gelen.length)
  },
  'siber-ode': ({chat,user},{onay},now) => {
    const r=siberOdeme({chatJid:chat,userJid:user,onay,now})
    return r.engel ? hata(siberMetin(r)) : {...tamam(siberMetin(r)),onay:r.token}
  },
  'banka-yatir': ({ chat, user }, { miktar }) => {
    const durum = bankaDurumu({ chatJid: chat, userJid: user })
    if (!durum) return hata(KAPALI)
    const c = miktarCoz(miktarMetni(miktar), durum.xp)
    if (c.hata) return hata(c.hata)
    const s = bankaYatir({ chatJid: chat, userJid: user, miktar: c.miktar })
    if (!s) return hata(KAPALI)
    if (s.kripto) return hata(t('Hesap kilitli.', 'Account locked.'))
    if (s.yetersiz) return hata(t(`O kadar XP'n yok. Cüzdanın: ${sayi.format(s.xp)} XP`, `You don't have that much XP. Wallet: ${sayi.format(s.xp)} XP`))
    return tamam([
      ...(s.krediOdeme ? [t(`${sayi.format(s.krediOdeme)} XP kredi borcuna kesildi.`, `${sayi.format(s.krediOdeme)} XP went to your loan.`)] : []),
      ...(c.miktar > s.krediOdeme ? [t(`${sayi.format(c.miktar - s.krediOdeme)} XP bankaya yatırıldı.`, `${sayi.format(c.miktar - s.krediOdeme)} XP deposited.`)] : []),
    ].join(' '))
  },

  'banka-cek': ({ chat, user }, { miktar }) => {
    const durum = bankaDurumu({ chatJid: chat, userJid: user })
    if (!durum) return hata(KAPALI)
    if (durum.hayalet) return hata(t('Hesap bulunamadı.','Account not found.'))
    if (durum.kripto) return hata(t('Hesap kilitli.', 'Account locked.'))
    const c = miktarCoz(miktarMetni(miktar), durum.bakiye)
    if (c.hata) return hata(c.hata.replace('Senin XP\'n', 'Hesabın'))
    const s = bankaCek({ chatJid: chat, userJid: user, miktar: c.miktar })
    if (!s) return hata(KAPALI)
    if (s.hayalet || s.kripto) return hata(KAPALI)
    if (s.kilitli) return hata(t(`Bankan fidye yazılımıyla kilitli, ${dakika(s.kilitli - Date.now())} kaldı. SulyMarket sayfasından fidyeyi ödeyebilirsin.`, `Your bank is locked by ransomware, ${dakika(s.kilitli - Date.now())} left. You can pay the ransom on the SulyMarket page.`))
    if (s.yetersiz) return hata(t(`Hesabında o kadar yok: ${sayi.format(s.bakiye)} XP`, `Your account doesn't have that much: ${sayi.format(s.bakiye)} XP`))
    return tamam(t(`${sayi.format(c.miktar)} XP çekildi, kesinti ${sayi.format(s.kesinti)} XP.${s.mantik ? ` 💣 Mantık bombası patladı: ${sayi.format(s.mantik)} XP bilinmeyen bir hesaba aktı.` : ''}`, `Withdrew ${sayi.format(c.miktar)} XP, fee ${sayi.format(s.kesinti)} XP.${s.mantik ? ` 💣 A logic bomb went off: ${sayi.format(s.mantik)} XP flowed to an unknown account.` : ''}`))
  },

  'kredi-cek': ({ chat, user }, { miktar, urun: urunNo, vade }, simdi) => {
    const urun = krediUrunu(Number(urunNo))
    if (!urun) return hata(t('Bir kredi seç.', 'Pick a loan.'))
    const vadeSaat = Number(vade) || urun.vade[1]
    const maks = ['max', 'maks', 'hepsi', 'limit'].includes(String(miktar).trim().toLocaleLowerCase('tr'))
    const tutar = maks
      ? krediDurumu({ chatJid: chat, userJid: user })?.urunler.find((u) => u.no === urun.no)?.limit ?? 0
      : tamSayi(miktar)
    if (tutar < MIN_KREDI) return hata(maks ? t('Hazinede bu kredi için yeterli XP yok.', 'The treasury does not have enough XP for this loan.') : t(`En az ${MIN_KREDI} XP kredi çekilir.`, `The minimum loan is ${MIN_KREDI} XP.`))
    const s = krediCek({ chatJid: chat, userJid: user, miktar: tutar, urun: urun.no, vade: vadeSaat })
    if (!s || s.kapali) return hata(t('Kredi servisi şu an kapalı, sonra dene.', 'The loan service is closed right now, try later.'))
    if (s.acik) return hata(t(`Önce mevcut borcunu kapat: ${sayi.format(s.borc)} XP`, `Pay off your current loan first: ${sayi.format(s.borc)} XP`))
    if (s.eksi) return hata(t('Cüzdanın ekside, kredi verilmez.', 'Your wallet is negative, no loan.'))
    if (s.limit) return hata(`${urun.ad} limiti ${sayi.format(s.limit)} XP.`)
    if (s.vadeHata) return hata(t(`${urun.ad} vadesi ${s.vadeHata[0]}-${s.vadeHata[1]} saat arasında seçilir.`, `${urun.ad} term must be ${s.vadeHata[0]}-${s.vadeHata[1]} hours.`))
    if (s.yasak) return hata(t(`İflas ettiğin için kredi yasağın var, ${dakika(s.yasak - simdi)} kaldı.`, `You are banned from loans after going bankrupt, ${dakika(s.yasak - simdi)} left.`))
    if (s.kasaLimit !== undefined) {
      return hata(s.kasaLimit < MIN_KREDI ? t('Kasada kredi verecek kadar XP yok.', 'The treasury has too little XP to lend.') : t(`Kasa az, en çok ${sayi.format(s.kasaLimit)} XP çekebilirsin.`, `The treasury is low, you can borrow at most ${sayi.format(s.kasaLimit)} XP.`))
    }
    const banka = krediBankasi(urun.banka)
    return tamam(t(`${banka.ad} · ${urun.ad}: ${sayi.format(tutar)} XP kredi çekildi${s.ucret ? `, ${sayi.format(s.ucret)} XP tahsis ücreti kesildi` : ''}. Vade ${s.vade} saat, vadede borç ${sayi.format(vadeBorcu(tutar, s.vade, s.faiz))} XP.`, `${banka.ad} · ${urun.ad}: borrowed ${sayi.format(tutar)} XP${s.ucret ? `, ${sayi.format(s.ucret)} XP arrangement fee deducted` : ''}. Term ${s.vade} hours, owed at maturity ${sayi.format(vadeBorcu(tutar, s.vade, s.faiz))} XP.`))
  },

  'kredi-ode': ({ chat, user }, { miktar }) => {
    const durum = krediDurumu({ chatJid: chat, userJid: user })
    if (!durum) return hata(t('Kredi servisi şu an kapalı, sonra dene.', 'The loan service is closed right now, try later.'))
    if (!durum.borc) return hata(t('Borcun yok.', 'You have no debt.'))
    const metin = miktarMetni(miktar)
    const c = metin === 'hepsi' ? { miktar: durum.xp } : miktarCoz(metin, durum.xp)
    if (c.hata) return hata(c.hata)
    const s = krediOde({ chatJid: chat, userJid: user, miktar: c.miktar })
    if (!s) return hata(t('Kredi servisi şu an kapalı, sonra dene.', 'The loan service is closed right now, try later.'))
    if (s.yetersiz) return hata(t('Ödeyecek XP\'n yok.', "You don't have XP to pay with."))
    return tamam(t(`${sayi.format(s.odenen)} XP ödendi. ${s.borc ? `Kalan borç ${sayi.format(s.borc)} XP.` : 'Borcun bitti.'}`, `Paid ${sayi.format(s.odenen)} XP. ${s.borc ? `Remaining debt ${sayi.format(s.borc)} XP.` : 'Your debt is cleared.'}`))
  },

  'coin-al': ({ chat, user }, { miktar }) => {
    const adet = tamSayi(miktar)
    if (!adet) return hata(t('Kaç coin alacağını yaz.', 'Enter how many coins to buy.'))
    const s = coinAl({ chatJid: chat, userJid: user, adet })
    if (!s) return hata(t('Coin market şu an kapalı, sonra dene.', 'The coin market is closed right now, try later.'))
    if (s.kredili) return hata(t('Açık kredin varken coin alamazsın, önce krediyi öde.', 'You cannot buy coins with an open loan, pay it off first.'))
    if (s.yetersiz) return hata(t(`${sayi.format(s.ucret)} XP gerekiyor. Cüzdanın: ${sayi.format(s.xp)} XP`, `You need ${sayi.format(s.ucret)} XP. Wallet: ${sayi.format(s.xp)} XP`))
    return tamam(t(`${sayi.format(adet)} coin aldın, ${sayi.format(s.ucret)} XP ödedin.`, `You bought ${sayi.format(adet)} coins for ${sayi.format(s.ucret)} XP.`))
  },

  // XP bütçesiyle: o paranın aldığı en çok tam coin, artan XP cüzdanda kalır.
  'coin-al-xp': ({ chat, user }, { miktar }) => {
    const c = miktarCoz(miktarMetni(miktar), getStats(chat, user).xp)
    if (c.hata) return hata(c.hata.replace('basıyorsun', 'harcıyorsun').replace('basabilirsin', 'harcayabilirsin'))
    const s = coinAl({ chatJid: chat, userJid: user, xpButce: c.miktar })
    if (!s) return hata(t('Coin market şu an kapalı, sonra dene.', 'The coin market is closed right now, try later.'))
    if (s.kredili) return hata(t('Açık kredin varken coin alamazsın, önce krediyi öde.', 'You cannot buy coins with an open loan, pay it off first.'))
    if (s.azXp) return hata(`O para 1 coine yetmiyor. 1 coin = ${sayi.format(s.kur)} XP`)
    if (s.yetersiz) return hata(t(`${sayi.format(s.ucret)} XP gerekiyor. Cüzdanın: ${sayi.format(s.xp)} XP`, `You need ${sayi.format(s.ucret)} XP. Wallet: ${sayi.format(s.xp)} XP`))
    return tamam(t(`${sayi.format(s.adet)} coin aldın, ${sayi.format(s.ucret)} XP ödedin.`, `You bought ${sayi.format(s.adet)} coins for ${sayi.format(s.ucret)} XP.`))
  },

  'coin-sat': ({ chat, user }, { miktar }) => {
    const adet = tamSayi(miktar)
    if (!adet) return hata(t('Kaç coin bozduracağını yaz.', 'Enter how many coins to cash out.'))
    const s = coinSat({ chatJid: chat, userJid: user, adet })
    if (!s) return hata(t('Coin market şu an kapalı, sonra dene.', 'The coin market is closed right now, try later.'))
    if (s.yetersiz) return hata(t(`O kadar coinin yok: ${sayi.format(s.bakiye)}`, `You don't have that many coins: ${sayi.format(s.bakiye)}`))
    return tamam(t(`${sayi.format(adet)} coin bozdurdun: +${sayi.format(s.kazanc)} XP`, `You cashed out ${sayi.format(adet)} coins: +${sayi.format(s.kazanc)} XP`))
  },

  gunluk: ({ chat, user }) => {
    const s = claimDaily({ chatJid: chat, userJid: user })
    if (!s) return hata(t('Günlük ödül şu an kullanılamıyor.', 'The daily reward is unavailable right now.'))
    if (!s.alindi) return hata(t(`Bugünkü ödülünü zaten aldın. Seri: ${s.seri} gün`, `You already claimed today's reward. Streak: ${s.seri} days`))
    return tamam(t(`Günlük ödül: +${sayi.format(s.miktar)} XP. Seri: ${s.seri} gün`, `Daily reward: +${sayi.format(s.miktar)} XP. Streak: ${s.seri} days`))
  },

  calis: ({ chat, user }, _alanlar, simdi) => {
    const s = calis({ chatJid: chat, userJid: user, rnd: randomInt })
    if (!s) return hata(t('Bugün dükkân kapalı, sonra dene.', 'The shop is closed today, try later.'))
    if (s.kariyerBitti) return hata(t(`${s.kariyerBitti.ad} kariyerin bitti. Yeni mesleği WhatsApp'tan .meslek ile seç.`, `Your ${s.kariyerBitti.ad} career is over. Pick a new job on WhatsApp with .job.`))
    if (s.meslekYok) return hata(t('Önce WhatsApp\'tan meslek seç: .meslek', 'Pick a job on WhatsApp first: .job'))
    if (s.hapis) return hata(t(`Hapistesin, ${dakika(s.hapis - simdi)} kaldı.`, `You are in jail, ${dakika(s.hapis - simdi)} left.`))
    if (s.bekle) return hata(t(`Mesain bitmedi, ${dakika(s.bekle - simdi)} sonra gel.`, `Your shift isn't over, come back in ${dakika(s.bekle - simdi)}.`))
    const bonus = s.esBonusu ? t(` Evlilik bonusu +${sayi.format(s.esBonusu)} XP.`, ` Marriage bonus +${sayi.format(s.esBonusu)} XP.`) : ''
    return tamam(s.maas ? t(`${s.meslek.ad}: maaş +${sayi.format(s.maas)} XP.${bonus}`, `${s.meslek.ad}: wage +${sayi.format(s.maas)} XP.${bonus}`) : t(`${s.meslek.ad}: bu sefer para çıkmadı.`, `${s.meslek.ad}: no money this time.`))
  },

  kira: ({ chat, user }) => {
    const s = kiraTopla({ chatJid: chat, userJid: user })
    if (!s) return hata(t('Tapu şu an kapalı, sonra dene.', 'The land registry is closed right now, try later.'))
    if (!s.kira) return hata(t('Toplanacak kira yok.', 'No rent to collect.'))
    return tamam(t(`Kira toplandı: +${sayi.format(s.kira)} XP`, `Rent collected: +${sayi.format(s.kira)} XP`))
  },

  'mulk-al': ({ chat, user }, { urun }) => {
    const mulk = mulkKoduyla(urun)
    if (!mulk) return hata(t('Böyle bir mülk yok.', 'No such property.'))
    const s = mulkAl({ chatJid: chat, userJid: user, mulk })
    if (!s) return hata(TAPU_KAPALI)
    if (s.satilmaz) return hata(t(`${mulk.ad} satın alınmaz, ${YUKSELTME_ADEDI} taneden yükseltmeyle çıkar.`, `${mulk.ad} cannot be bought, it comes from upgrading ${YUKSELTME_ADEDI} of them.`))
    if (s.yetersiz) return hata(t(`${sayi.format(s.fiyat)} coin gerekiyor, sende ${sayi.format(s.bakiye)} var.`, `You need ${sayi.format(s.fiyat)} coins, you have ${sayi.format(s.bakiye)}.`))
    return tamam(t(`${mulk.ad} senin! ${s.adet} tane oldu. Kalan coin: ${sayi.format(s.bakiye)}`, `${mulk.ad} is yours! You own ${s.adet}. Coins left: ${sayi.format(s.bakiye)}`))
  },

  // mulkSat bir tane satar; adet kadar tekrarlanır, her biri kendi transaction'ındadır.
  'mulk-sat': ({ chat, user }, { urun, miktar }) => {
    const mulk = mulkKoduyla(urun)
    if (!mulk) return hata(t('Böyle bir mülk yok.', 'No such property.'))
    const adet = miktar ? tamSayi(miktar) : 1
    if (!adet || adet > 9999) return hata(t('Kaç tane satacağını yaz.', 'Enter how many to sell.'))
    let kazanc = 0
    let kira = 0
    let satilan = 0
    for (; satilan < adet; satilan += 1) {
      const s = mulkSat({ chatJid: chat, userJid: user, mulk })
      if (!s) return satilan ? tamam(t(`${satilan} ${mulk.ad} satıldı: +${sayi.format(kazanc + kira)} XP`, `Sold ${satilan} ${mulk.ad}: +${sayi.format(kazanc + kira)} XP`)) : hata(TAPU_KAPALI)
      if (s.yok) break
      kazanc += s.kazanc
      kira += s.kira
    }
    if (!satilan) return hata(t(`Sende ${mulk.ad} yok.`, `You don't own a ${mulk.ad}.`))
    return tamam(t(`${satilan} ${mulk.ad} satıldı: +${sayi.format(kazanc)} XP${kira ? `, birikmiş kira +${sayi.format(kira)} XP` : ''}`, `Sold ${satilan} ${mulk.ad}: +${sayi.format(kazanc)} XP${kira ? `, accrued rent +${sayi.format(kira)} XP` : ''}`))
  },

  // Hedef formdan gelir; yalnızca bu grubun istatistiği olan bir üye olabilir (bot `uyeler`'de yoktur).
  'mulk-devret': ({ chat, user }, { urun, miktar, hedef }) => {
    const mulk = mulkKoduyla(urun)
    if (!mulk) return hata(t('Böyle bir mülk yok.', 'No such property.'))
    const kisi = uyeler(chat).find((u) => u.jid === hedef)
    if (!kisi) return hata(t('Kime vereceğini seç.', 'Pick who to give it to.'))
    if (kisi.jid === user) return hata(t('Kendine mülk veremezsin.', 'You cannot give property to yourself.'))
    const adet = miktar ? tamSayi(miktar) : 1
    if (!adet || adet > 9999) return hata(t('Kaç tane vereceğini yaz.', 'Enter how many to give.'))
    const s = mulkDevret({ chatJid: chat, kaynak: user, hedef: kisi.jid, mulk, adet })
    if (!s) return hata(TAPU_KAPALI)
    if (s.ambargo) return hata(t(`Ambargodasın, ${dakika(s.ambargo - Date.now())} kaldı.`, `You are under embargo, ${dakika(s.ambargo - Date.now())} left.`))
    if (s.borclu) return hata(t('Kredi borcun ya da eksi cüzdanın varken mülk devredilemez.', 'You cannot transfer property with a loan or a negative wallet.'))
    if (s.yetersiz) return hata(t(`O kadar ${mulk.ad} yok. Sende: ${s.adet}`, `You don't have that many ${mulk.ad}. You have: ${s.adet}`))
    const ad = kisi.ad || displayName(kisi.jid)
    return tamam(t(`${adet} ${mulk.ad} → ${ad}. Sende ${s.kaynakAdet}, onda ${s.hedefAdet} tane.${s.kira ? ` Birikmiş kira sana ödendi: +${sayi.format(s.kira)} XP` : ''}`, `${adet} ${mulk.ad} → ${ad}. You have ${s.kaynakAdet}, they have ${s.hedefAdet}.${s.kira ? ` Accrued rent was paid to you: +${sayi.format(s.kira)} XP` : ''}`))
  },

  // Sonuç işlem anında belli olur; `yukselt` alanı sayfada sandık açılışı olarak oynatılır (panel/emlak.js).
  'mulk-yukselt': ({ chat, user }, { urun, miktar }) => {
    const mulk = mulkKoduyla(urun)
    if (!mulk) return hata(t('Böyle bir mülk yok.', 'No such property.'))
    const adet = miktar ? tamSayi(miktar) : YUKSELTME_ADEDI
    if (!adet || adet > YUKSELTME_ADEDI) return hata(t(`1 ile ${YUKSELTME_ADEDI} arası mülk konur.`, `Put in between 1 and ${YUKSELTME_ADEDI} properties.`))
    const s = mulkYukselt({ chatJid: chat, userJid: user, mulk, adet })
    if (!s) return hata(TAPU_KAPALI)
    if (s.efsaneYok) return hata(t('Efsanevi mülk daha fazla yükseltilmez.', 'Legendary property cannot be upgraded further.'))
    if (s.yetersiz) return hata(t(`${adet} tane ${mulk.ad} gerekiyor. Sende: ${s.adet}`, `You need ${adet} ${mulk.ad}. You have: ${s.adet}`))
    if (s.basarili) botGonderisi(chat, t(`✨ ${displayName(user)} ${adet} ${mulk.ad} koydu, %${s.sans} şansla ${s.efsane.ad} çıkardı!`, `✨ ${displayName(user)} put in ${adet} ${mulk.ad} and got ${s.efsane.ad} with a ${s.sans}% chance!`))
    return {
      tamam: s.basarili
        ? t(`${s.efsane.ad} senin! ${s.efsaneAdet} tane oldu, kira %${String(s.efsane.kiraYuzde).replace('.', ',')}.`, `${s.efsane.ad} is yours! You own ${s.efsaneAdet}, rent ${s.efsane.kiraYuzde}%.`)
        : t(`Tutmadı, ${adet} ${mulk.ad} yandı.`, `No luck, ${adet} ${mulk.ad} burned.`),
      yukselt: {
        basarili: s.basarili, sans: s.sans, adet, kalan: s.kalan, kira: s.kira,
        taban: mulk.ad, efsane: s.efsane.ad, efsaneAdet: s.efsaneAdet,
      },
    }
  },

  // Çark: sonuç sunucuda çekilir, `cark` alanı sayfada çarkın döndüğü dilimdir (panel/kasa.js oynatır).
  cark: ({ chat, user }, { urun }, simdi) => {
    const s = carkOyna({ chatJid: chat, userJid: user, ekstra: urun === 'ekstra', cevir: carkCevir, now: simdi })
    if (!s) return hata(t('Çark şu an kapalı, sonra dene.', 'The wheel is closed right now, try later.'))
    if (s.hakYok) return hata(t(`Ücretsiz hakkın bitti, ${dakika(s.yenilenme - simdi)} sonra yenilenir.${s.ekstraKalan > 0 ? ' Ekstra çevirme alabilirsin.' : ''}`, `Your free spins are used up, they refresh in ${dakika(s.yenilenme - simdi)}.${s.ekstraKalan > 0 ? ' You can buy an extra spin.' : ''}`))
    if (s.ekstraBitti) return hata(t(`Günde en çok ${ayarDeger('carkEkstraGunluk')} ekstra çevirme alınır.`, `You can buy at most ${ayarDeger('carkEkstraGunluk')} extra spins a day.`))
    if (s.yetersiz) return hata(t(`Ekstra çevirme ${sayi.format(s.ekstraFiyat)} XP, cüzdanın yetmiyor.`, `An extra spin costs ${sayi.format(s.ekstraFiyat)} XP, your wallet is short.`))
    return { tamam: `${s.etiket}${s.ucret ? t(` · ücret ${sayi.format(s.ucret)} XP`, ` · fee ${sayi.format(s.ucret)} XP`) : ''}`, cark: { dilim: CARK_ODULLERI.indexOf(s.odul) } }
  },

  // Faz 109: bakım, süs, müzayede. Kural kopyalanmaz, komutların fonksiyonları çağrılır.
  'mulk-bakim': ({ chat, user }, { miktar }, simdi) => {
    const s = bakimOde({ chatJid: chat, userJid: user, gun: tamSayi(miktar) || 1, now: simdi })
    if (!s) return hata(TAPU_KAPALI)
    if (s.gerekYok) return hata(t('Bakım isteyen büyük mülkün yok.', 'You have no big property that needs upkeep.'))
    if (s.dolu) return hata(t('Bakım en çok 7 gün peşin ödenir, şu an dolu.', 'Upkeep can be prepaid 7 days at most, it is full now.'))
    if (s.yetersiz) return hata(t(`${sayi.format(s.ucret)} coin gerekiyor, sende ${sayi.format(s.bakiye)} var.`, `You need ${sayi.format(s.ucret)} coins, you have ${sayi.format(s.bakiye)}.`))
    return tamam(t(`${s.gun} günlük bakım ödendi: ${sayi.format(s.ucret)} coin.`, `Paid ${s.gun} day(s) of upkeep: ${sayi.format(s.ucret)} coins.`))
  },

  // `urun` "renk:altin" biçimindedir: form alanları sunucuda sabit bir listeden okunur.
  'sus-al': ({ chat, user }, { urun }) => {
    const [tur, kod = ''] = String(urun).split(':')
    const s = susAl({ chatJid: chat, userJid: user, tur, ad: kod })
    if (!s) return hata(t('Süs dükkânı şu an kapalı.', 'The style shop is closed right now.'))
    if (s.yok) return hata(t('Böyle bir süs yok.', 'No such style.'))
    if (s.zatenVar) return hata(t('Bu sende zaten var.', 'You already own it.'))
    if (s.yetersiz) return hata(t(`${sayi.format(s.fiyat)} coin gerekiyor, sende ${sayi.format(s.bakiye)} var.`, `You need ${sayi.format(s.fiyat)} coins, you have ${sayi.format(s.bakiye)}.`))
    return tamam(t(`${s.oge.emoji ?? ''} ${s.oge.ad} alındı ve takıldı.`, `Bought and wearing ${s.oge.emoji ?? ''} ${s.oge.ad}.`))
  },

  'sus-tak': ({ chat, user }, { urun }) => {
    const [tur, kod = ''] = String(urun).split(':')
    const s = susTak({ chatJid: chat, userJid: user, tur, ad: kod })
    if (!s) return hata(t('Süs dükkânı şu an kapalı.', 'The style shop is closed right now.'))
    if (s.yok || s.sahipDegil) return hata(t('Bu süs sende yok.', 'You don\'t own that style.'))
    return tamam(s.oge ? t(`${s.oge.emoji ?? ''} ${s.oge.ad} takıldı.`, `Wearing ${s.oge.emoji ?? ''} ${s.oge.ad}.`) : t('Çıkarıldı.', 'Removed.'))
  },

  'muzayede-teklif': ({ chat, user }, { miktar }, simdi) => {
    const teklif = tamSayi(miktar)
    if (!teklif) return hata(t('Teklifi coin olarak yaz.', 'Write your bid in coins.'))
    const s = muzayedeTeklif({ chatJid: chat, userJid: user, teklif, now: simdi })
    if (!s) return hata(t('Müzayede şu an kapalı.', 'The auction is closed right now.'))
    if (s.bot) return hata(t('Bot teklif veremez.', 'The bot can\'t bid.'))
    if (s.dusuk) return hata(t(`En az ${sayi.format(s.asgari)} coin teklif etmelisin.`, `You must bid at least ${sayi.format(s.asgari)} coins.`))
    if (s.yetersiz) return hata(t(`${sayi.format(s.gereken)} coin gerekiyor, sende ${sayi.format(s.bakiye)} var.`, `You need ${sayi.format(s.gereken)} coins, you have ${sayi.format(s.bakiye)}.`))
    botGonderisi(chat, t(`🔨 Müzayede: ${s.lot.unvan} için yeni teklif ${sayi.format(s.teklif)} coin.`, `🔨 Auction: new bid of ${sayi.format(s.teklif)} coins for ${s.lot.unvan}.`))
    return tamam(t(`En yüksek teklif senin: ${sayi.format(s.teklif)} coin.`, `You hold the top bid: ${sayi.format(s.teklif)} coins.`))
  },

  'coinmarket-al': ({ chat, user }, { urun: no }) => {
    const urun = COIN_URUNLERI[Number(no) - 1]
    if (!urun) return hata(t('Böyle bir ürün yok.', 'No such item.'))
    if (urun.topluHaciz || urun.sigortaDelici) return hata(t('Bu ürün satın alınmaz, WhatsApp\'ta .hacizall yazınca işler.', 'This item is not bought here, it works when you type .seizeall on WhatsApp.'))
    const s = coinMarketAl({ chatJid: chat, userJid: user, urun })
    if (!s) return hata(t('Coin market şu an kapalı.', 'The coin market is closed right now.'))
    if (s.zatenVar) return hata(t('Bu unvan zaten sende.', 'You already have this title.'))
    if (s.gereksiz) return hata(urun.hapisAf ? t('Hapiste değilsin, coin harcanmadı.', "You're not in jail, no coins spent.") : t('Kumar tavanına takılmadın, coin harcanmadı.', "You haven't hit the gambling cap, no coins spent."))
    if (s.yetersiz) return hata(t(`${sayi.format(s.fiyat)} coin gerekiyor, sende ${sayi.format(s.bakiye)} var.`, `You need ${sayi.format(s.fiyat)} coins, you have ${sayi.format(s.bakiye)}.`))
    return tamam(t(`${urun.ad} alındı. Kalan coin: ${sayi.format(s.bakiye)}`, `Bought ${urun.ad}. Coins left: ${sayi.format(s.bakiye)}`))
  },

  'kasa-al': (h, alanlar) => kasaSatinAl(h, alanlar, 'kasa'),
  'anahtar-al': (h, alanlar) => kasaSatinAl(h, alanlar, 'anahtar'),

  // Sonuç işlem anında belli olur; `kasaAc` alanı açılış şerididir, panel/kasa.js oynatır.
  'kasa-ac': ({ chat, user }, { urun }) => {
    const kasa = kasaBul(urun)
    if (!kasa) return hata(t('Böyle bir kasa yok.', 'No such case.'))
    const s = sandikAc({ chatJid: chat, userJid: user, tier: kasa.tier })
    if (!s) return hata(t('Kasa deposu şu an kapalı.', 'The case depot is closed right now.'))
    if (s.kasaYok) return hata(t(`Sende ${kasa.ad} yok.`, `You don't have a ${kasa.ad}.`))
    if (s.anahtarYok) return hata(t(`${kasa.ad} için T${kasa.tier} anahtarın yok.`, `You have no T${kasa.tier} key for ${kasa.ad}.`))
    const metin = odulMetni(s.odul, s.sonuc).replace(/\*/g, '').replace(/^\S+\s/, '')
    return { tamam: metin, kasaAc: { tier: kasa.tier, ad: kasa.ad, serit: serit(kasa, s.odul), renk: s.odul.renk, metin, nft: s.sonuc.nft?.no ?? 0, coinEk: s.sonuc.coin ?? 0 } }
  },

  // Toplu açma: `urun` tier ya da `hepsi`. Kural `.kasa aç <tier> hepsi` ile aynıdır.
  'kasa-toplu': ({ chat, user }, { urun }) => {
    const kasa = urun === 'hepsi' ? null : kasaBul(urun)
    if (urun !== 'hepsi' && !kasa) return hata(t('Böyle bir kasa yok.', 'No such case.'))
    const s = sandikTopluAc({ chatJid: chat, userJid: user, tier: kasa?.tier ?? null })
    if (!s) return hata(t('Kasa deposu şu an kapalı.', 'The case depot is closed right now.'))
    if (s.hicYok) return hata(t('Açılacak kasa yok: aynı tier\'den hem kasa hem anahtar gerekir.', 'Nothing to open: you need both a case and a key of the same tier.'))
    return { tamam: t(`${s.acilan.length} kasa açıldı.`, `${s.acilan.length} cases opened.`), kasaToplu: { ...topluOzet(s.acilan), kalan: s.kalan } }
  },

  'kasa-devret': ({ chat, user }, { urun, miktar, hedef }) => {
    const [tur, tierHam] = String(urun).split(':')
    const kasa = kasaBul(tierHam)
    if (!kasa || !['kasa', 'anahtar'].includes(tur)) return hata(t('Neyi devredeceğini seç.', 'Pick what to transfer.'))
    const kisi = uyeler(chat).find((u) => u.jid === hedef)
    if (!kisi || kisi.jid === user) return hata(t('Kime vereceğini seç.', 'Pick who to give it to.'))
    const adet = miktar ? tamSayi(miktar) : 1
    if (!adet || adet > 999) return hata(t('Kaç tane vereceğini yaz.', 'Enter how many to give.'))
    const s = sandikDevret({ chatJid: chat, kaynak: user, hedef: kisi.jid, tur, tier: kasa.tier, adet })
    if (!s) return hata(t('Kasa deposu şu an kapalı.', 'The case depot is closed right now.'))
    if (s.ambargo) return hata(t(`Ambargodasın, ${dakika(s.ambargo - Date.now())} kaldı.`, `You are under embargo, ${dakika(s.ambargo - Date.now())} left.`))
    if (s.borclu) return hata(t('Kredi borcun ya da eksi cüzdanın varken devredemezsin.', 'You cannot transfer with a loan or a negative wallet.'))
    if (s.yetersiz) return hata(t(`O kadar yok. Sende: ${s.adet}`, `You don't have that many. You have: ${s.adet}`))
    return tamam(t(`${adet} × T${kasa.tier} ${tur} → ${kisi.ad || displayName(kisi.jid)}.`, `${adet} × T${kasa.tier} ${tur === 'kasa' ? 'case' : 'key'} → ${kisi.ad || displayName(kisi.jid)}.`))
  },

  // `usd` sunucudan gelir (taze fiyat), formdan değil: kişi kendi fiyatını yazamasın.
  'suly-al': ({ chat, user }, { miktar, usd }) => {
    if (!usd) return hata(FIYAT_YOK)
    const birim = sulyCoz(miktar)
    if (!birim) return hata(t('Kaç Suly alacağını yaz: 1 ya da 0,25', 'Enter how much Suly to buy: 1 or 0.25'))
    const s = kriptoAl({ chatJid: chat, userJid: user, birim, usd })
    if (!s) return hata(FIYAT_YOK)
    if (s.borclu) return hata(t('Borçluyken Suly alamazsın, önce borcunu kapat.', 'You cannot buy Suly while in debt, pay it off first.'))
    if (s.yetersiz) return hata(t(`${sayi.format(s.ucret)} XP gerekiyor. Cüzdanın: ${sayi.format(s.xp)} XP`, `You need ${sayi.format(s.ucret)} XP. Wallet: ${sayi.format(s.xp)} XP`))
    return tamam(t(`${sulyYaz(birim)} Suly aldın, ${sayi.format(s.ucret)} XP ödedin.`, `You bought ${sulyYaz(birim)} Suly for ${sayi.format(s.ucret)} XP.`))
  },

  'suly-al-xp': ({ chat, user }, { miktar, usd }) => {
    if (!usd) return hata(FIYAT_YOK)
    const c = miktarCoz(miktarMetni(miktar), getStats(chat, user).xp)
    if (c.hata) return hata(c.hata.replace('basıyorsun', 'harcıyorsun').replace('basabilirsin', 'harcayabilirsin'))
    const s = kriptoAl({ chatJid: chat, userJid: user, xpButce: c.miktar, usd })
    if (!s) return hata(FIYAT_YOK)
    if (s.borclu) return hata(t('Borçluyken Suly alamazsın, önce borcunu kapat.', 'You cannot buy Suly while in debt, pay it off first.'))
    if (s.azXp) return hata(t('O para Suly\'nin en küçük biriminin bile altında.', "That amount is below even the smallest unit of Suly."))
    if (s.yetersiz) return hata(t(`${sayi.format(s.ucret)} XP gerekiyor. Cüzdanın: ${sayi.format(s.xp)} XP`, `You need ${sayi.format(s.ucret)} XP. Wallet: ${sayi.format(s.xp)} XP`))
    return tamam(t(`${sulyYaz(s.alinan)} Suly aldın, ${sayi.format(s.ucret)} XP ödedin.`, `You bought ${sulyYaz(s.alinan)} Suly for ${sayi.format(s.ucret)} XP.`))
  },

  'suly-sat': ({ chat, user }, { miktar, usd }) => {
    if (!usd) return hata(FIYAT_YOK)
    const hepsi = HEPSI.has(String(miktar).trim().toLocaleLowerCase('tr'))
    const birim = hepsi ? null : sulyCoz(miktar)
    if (!hepsi && !birim) return hata(t('Kaç Suly satacağını yaz: 1, 0,25 ya da hepsi', 'Enter how much Suly to sell: 1, 0.25 or all'))
    const s = kriptoSat({ chatJid: chat, userJid: user, birim, usd })
    if (!s) return hata(FIYAT_YOK)
    if (s.yetersiz) return hata(t(`O kadar Suly yok. Sende: ${sulyYaz(s.birim)}`, `You don't have that much Suly. You have: ${sulyYaz(s.birim)}`))
    return tamam(t(`${sulyYaz(s.satilan)} Suly sattın: +${sayi.format(s.kazanc)} XP (kesinti ${sayi.format(s.kesinti)} XP)`, `You sold ${sulyYaz(s.satilan)} Suly: +${sayi.format(s.kazanc)} XP (fee ${sayi.format(s.kesinti)} XP)`))
  },

  'market-al': ({ chat, user }, { miktar, urun: kod, onay }) => {
    const urun = urunKoduyla(kod)
    if (!urun) return hata(t('Böyle bir ürün yok.', 'No such item.'))
    if (siberUrun(kod) && ((miktar && miktar !== '1') || onay!==String(katliFiyat(urun.fiyat,karaborsaDurumu({chatJid:chat,userJid:user}).kat)))) return hata(t('Satın alma gerçekleşmedi. Sayfayı yenileyip tekrar dene.', 'Purchase failed. Refresh the page and try again.'))
    const adet = miktar ? tamSayi(miktar) : 1
    if (!adet || adet > AZAMI_ADET) return hata(t(`Adet 1 ile ${AZAMI_ADET} arası olmalı.`, `Quantity must be between 1 and ${AZAMI_ADET}.`))
    if (urun.tur === 'kutu' && adet > 1) return hata(t('Kutular tek tek açılır.', 'Boxes are opened one at a time.'))
    if (['duvar', 'zar'].includes(urun.tur) && adet > 1) return hata(t(`${urun.ad} tek tek alınır.`, `${urun.ad} is bought one at a time.`))
    const s = karaborsaAl({ chatJid: chat, userJid: user, urun, adet })
    if (!s) return hata(MARKET_KAPALI)
    if (s.ceteYok) return hata(t('Silah için çeten olmalı. WhatsApp\'tan .çete kur', 'You need a gang for weapons. On WhatsApp: .gang create'))
    if (s.suruyor) return hata(t(`${urun.ad} hâlâ sürüyor, ${dakika(s.suruyor - Date.now())} kaldı.`, `${urun.ad} is still active, ${dakika(s.suruyor - Date.now())} left.`))
    if (s.yetersiz) return hata(`${sulyYaz(s.ucret)} Suly gerekiyor, sende ${sulyYaz(s.birim)} var.`)
    if (s.kutu) return tamam(kutuMetni(s.kutu))
    return tamam(t(`${urun.ad}${adet > 1 ? ` x${sayi.format(adet)}` : ''} alındı${s.cete ? `, ${s.cete} cephaneliğine girdi` : ''}. Kalan ${sulyYaz(s.birim)} Suly`, `Bought ${urun.ad}${adet > 1 ? ` x${sayi.format(adet)}` : ''}${s.cete ? `, added to the ${s.cete} armoury` : ''}. ${sulyYaz(s.birim)} Suly left`))
  },

  'market-firar': ({ chat, user }) => {
    const s = firarEt({ chatJid: chat, userJid: user })
    if (!s) return hata(MARKET_KAPALI)
    if (s.hapisteDegil) return hata(t('Hapiste değilsin.', 'You are not in jail.'))
    if (s.yok) return hata(t('Firar planın yok.', 'You have no escape plan.'))
    return tamam(t('🪪 Hapisten kaçtın.', '🪪 You escaped from jail.'))
  },

  'market-kimlik': ({ chat, user }, _alanlar, simdi) => {
    const s = maskeTak({ chatJid: chat, userJid: user })
    if (!s) return hata(MARKET_KAPALI)
    if (s.yok) return hata(t('Sahte kimliğin yok.', 'You have no fake ID.'))
    return tamam(t(`🎭 Maske takıldı, ${dakika(s.bitis - simdi)} sürer. Bota özelden .soygun yaz.`, `🎭 Mask on, it lasts ${dakika(s.bitis - simdi)}. Message the bot privately with .rob.`))
  },

  'market-rusvet': ({ chat, user }) => {
    const s = rusvetVer({ chatJid: chat, userJid: user })
    if (!s) return hata(MARKET_KAPALI)
    if (s.dosyaYok) return hata(t('Hakkında açık dosya yok, rüşvet harcanmadı.', 'There is no open file on you, the bribe was not used.'))
    if (s.yok) return hata(t('Rüşvet çantan yok.', 'You have no bribe bag.'))
    return tamam(t(`💼 ${s.silinen} dosya kayboldu.`, `💼 ${s.silinen} files vanished.`))
  },

  'market-pasaport': ({ chat, user }) => {
    const s = pasaportKullan({ chatJid: chat, userJid: user })
    if (!s) return hata(MARKET_KAPALI)
    if (s.ambargoYok) return hata(t('Ambargon yok, pasaport harcanmadı.', 'You are not under embargo, the passport was not used.'))
    if (s.yok) return hata(t('Sahte pasaportun yok.', 'You have no fake passport.'))
    return tamam(t('🛂 Ambargo kalktı.', '🛂 Embargo lifted.'))
  },

  'fidye-ode': ({ chat, user }) => {
    const s = fidyeOde({ chatJid: chat, userJid: user })
    if (!s) return hata(MARKET_KAPALI)
    if (s.yok) return hata(t('Bankan kilitli değil.', 'Your bank is not locked.'))
    return tamam(t(`🔓 ${sayi.format(s.odenen)} XP fidye ödendi, bankan açıldı.`, `🔓 Paid ${sayi.format(s.odenen)} XP ransom, your bank is unlocked.`))
  },

  'kacak-yolla': ({ chat, user }, { urun, hedef, miktar, vpn, rusvet }) => {
    const mal = malKoduyla(urun)
    const sehir = sehirKoduyla(hedef)
    const adet = HEPSI.has(miktar.trim().toLowerCase()) ? 'hepsi' : tamSayi(miktar)
    if (!mal || !sehir) return hata(t('Mal ve şehir seç.', 'Choose goods and a city.'))
    if (!adet) return hata(t('Kaç tane yollayacağını yaz.', 'Enter how many to send.'))
    const s = kacakYolla({ chatJid: chat, userJid: user, mal: mal.kod, sehir: sehir.kod, adet, vpn, rusvet })
    if (!s) return hata(t('Depo şu an kapalı, sonra dene.', 'The depot is closed right now, try later.'))
    if (s.hata) return hata(s.hata)
    return tamam(t(`🚚 ${sayi.format(s.adet)} × ${mal.ad} ${sehir.ad} yolunda. Yakalanma riski %${s.risk}.`, `🚚 ${sayi.format(s.adet)} × ${mal.ad} on the way to ${sehir.ad}. Risk of getting caught ${s.risk}%.`))
  },

  'nft-al': ({ chat, user }, { urun }) => {
    const nft = nftBul(urun)
    if (!nft) return hata(t('Böyle bir NFT yok.', 'No such NFT.'))
    const s = nftAl({ chatJid: chat, userJid: user, no: nft.no })
    if (!s) return hata(MARKET_KAPALI)
    if (s.senin) return hata('Bu NFT zaten senin.')
    if (s.satilikDegil) return hata(t('Sahibi bunu satmıyor.', 'The owner is not selling it.'))
    if (s.borclu) return hata(t('Borçluyken üyeden NFT alamazsın.', 'You cannot buy an NFT from a member while in debt.'))
    if (s.ambargo) return hata(t(`Ambargodasın, ${dakika(s.ambargo - Date.now())} kaldı.`, `You are under embargo, ${dakika(s.ambargo - Date.now())} left.`))
    if (s.saticiEngelli) return hata(t('Satıcı borçlu ya da ambargoda, satış yapılamıyor.', 'The seller is in debt or under embargo, the sale cannot go through.'))
    if (s.yetersiz) return hata(`${sulyYaz(s.fiyat)} Suly gerekiyor, sende ${sulyYaz(s.birim)} var.`)
    if (nft.sinif !== 'siradan') botGonderisi(chat, t(`🖼️ ${displayName(user)}, ${nft.ad} (#${nft.no}) NFT'sini ${sulyYaz(s.fiyat)} Suly'ye aldı.`, `🖼️ ${displayName(user)} bought the ${nft.ad} (#${nft.no}) NFT for ${sulyYaz(s.fiyat)} Suly.`))
    return tamam(t(`🖼️ ${nft.ad} #${nft.no} artık senin. Kalan ${sulyYaz(s.birim)} Suly`, `🖼️ ${nft.ad} #${nft.no} is now yours. ${sulyYaz(s.birim)} Suly left`))
  },

  'nft-boz': ({ chat, user }, { urun }) => {
    const nft = nftBul(urun)
    const s = nft && nftBoz({ chatJid: chat, userJid: user, no: nft.no })
    if (!s) return hata(MARKET_KAPALI)
    if (s.senDegil) return hata(t('Bu NFT senin değil.', 'This NFT is not yours.'))
    return tamam(t(`♻️ ${nft.ad} markete döndü: +${sulyYaz(s.odeme)} Suly`, `♻️ ${nft.ad} went back to the market: +${sulyYaz(s.odeme)} Suly`))
  },
}

export function hesapMotoru({ saat = Date.now } = {}) {
  const bildirimler = new Map() // anahtar → son işlemin sonucu, bir kez gösterilir
  const sonIslem = new Map()
  const anahtar = (h) => `${h.chat}|${h.user}`

  function islem(h, alanlar) {
    const k = anahtar(h)
    const simdi = saat()
    // Form iki kez gönderilirse aynı işlem iki kez yapılmasın.
    if (simdi - (sonIslem.get(k) ?? 0) < ARALIK_MS) return
    sonIslem.set(k, simdi)

    const calistir = Object.hasOwn(ISLEMLER, alanlar.islem) ? ISLEMLER[alanlar.islem] : null
    if (!calistir) return bildirimler.set(k, hata(t('Böyle bir işlem yok.', 'No such action.')))
    // Maaş, kira ve kredi hazineden çıkar; bot kimliği bilinmeden hazine bulunamaz.
    if (!hazineyiTani()) return bildirimler.set(k, hata(HAZINE_YOK))
    // Donmuş ekonomide hesap işlemi yapılmaz (Faz 105): para getiren ya da taşıyan her işlem tetikleyiciye takılırdı.
    if (paraDonukMu(h.chat)) return bildirimler.set(k, hata(DONUK_MESAJI()))
    const sonuc = calistir(h, alanlar, simdi)
    bildirimler.set(k, sonuc.hata ? hata(sonuc.hata.replace(/`/g, '')) : sonuc)
  }

  /** Hesap sayfalarının verisi. Faiz ve kira okunurken işlenir (`.banka`, `.mülk` gibi). */
  function durum(h) {
    const k = anahtar(h)
    const kim = { chatJid: h.chat, userJid: h.user }
    const bildirim = bildirimler.get(k) ?? null
    bildirimler.delete(k)
    const banka = bankaDurumu(kim)
    const mulkler = mulkDurumu(kim)
    return {
      bildirim,
      banka,
      mulkler,
      faiz: faizDurumu(h.chat),
      kredi: krediDurumu(kim),
      coin: coinDurumu(h.chat, h.user),
      ekonomi: ekonomiDurumu({ chatJid: h.chat }),
      meslek: meslekDurumu(h.chat, h.user),
      servet: servetDurumu(kim),
      simdi: saat(),
    }
  }

  /** Suly sayfasının kişisel ve grup verisi; fiyatı sunucu ekler. Bildirimi tüketmez, canlı yenileme de okur. */
  function suly(h) {
    hazineyiTani()
    const k = kriptoDurumu({ chatJid: h.chat, userJid: h.user })
    return k && { birim: k.birim, kur: k.kur, sonFiyat: k.fiyat, ...sulyPiyasasi({ chatJid: h.chat }), ekonomi: ekonomiDurumu({ chatJid: h.chat }) }
  }

  /** Emlak sayfası: devir için grubun öteki üyeleri. */
  function emlak(h) {
    return { kat: coinFiyatKatiOku(h.chat), bakim: bakimDurumu({ chatJid: h.chat, userJid: h.user, now: saat() }), uyeler: uyeler(h.chat).filter((u) => u.jid !== h.user).map((u) => ({ jid: u.jid, ad: u.ad || displayName(u.jid) })) }
  }

  /** Coin borsasının grup verisi; bildirimi tüketmez, canlı yenileme de okur. */
  function coinBorsa(h) {
    return { ekonomi: ekonomiDurumu({ chatJid: h.chat }), ...coinPiyasasi({ chatJid: h.chat }), coin: coinDurumu(h.chat, h.user), simdi: saat() }
  }

  function market(h) {
    const kim = { chatJid: h.chat, userJid: h.user }
    return {
      durum: karaborsaDurumu(kim),
      nftler: nftListesi(h.chat),
      fidye: fidyeDurumu(h.chat, h.user),
      hapis: hapisDurumu(h.chat, h.user)?.bitis ?? 0,
      maske: maskeBitisi(h.chat, h.user),
    }
  }

  /** Kasa sayfası: gecelik anahtar burada verilir (sandikDurumu yazar). */
  function kasalar(h) {
    return { sandik: sandikDurumu({ chatJid: h.chat, userJid: h.user }), ...emlak(h) }
  }

  /** Kaçak mal sayfası; süresi dolan sefer okunurken kapanır. */
  const kacak = (h) => kacakDurumu({ chatJid: h.chat, userJid: h.user, now: saat() })

  const cark = (h) => carkDurumu({ chatJid: h.chat, userJid: h.user })

  /** Coin Market sayfası: süsler ve haftanın müzayedesi (Faz 109). */
  function coinmarket(h) {
    const muzayede = muzayedeDurumu({ chatJid: h.chat, now: saat() })
    const adOf = (jid) => (jid ? uyeler(h.chat).find((u) => u.jid === jid)?.ad || displayName(jid) : '')
    return { kat: coinFiyatKatiOku(h.chat), sus: susDurumu(h.chat, h.user), muzayede, ben: h.user, simdi: saat(), teklifci: adOf(muzayede?.enYuksek?.user), sonKazanan: adOf(muzayede?.son?.user_jid) }
  }

  return { islem, durum, suly, coinBorsa, market, emlak, kasalar, cark, coinmarket, kacak }
}
