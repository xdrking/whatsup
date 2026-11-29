import { tutarGecerli } from '../lib/sayi.js'
import { oranYaz } from '../lib/banka.js'
import logger from '../lib/logger.js'
import { requireGroup } from '../lib/group.js'
import {
  BANKALAR, IFLAS_KREDI_YASAK_SAATI, KREDI_LIMITI, KREDI_URUNLERI, KUR_LIMIT_ORANI, krediBankasi, krediUrunu, MIN_KREDI,
  tahsisUcreti, vadeBorcu,
} from '../lib/kredi.js'
import { miktarCoz } from '../lib/kumar.js'
import { krediCek, krediDurumu, krediOde } from '../lib/stats.js'
import { trLower } from '../lib/turkishWords.js'
import { sureYaz } from './cark.js'
import { t, YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)
const kat = new Intl.NumberFormat(YEREL, { maximumFractionDigits: 1 })
const KAPALI = t('💳 Kredi servisi şu an kapalı, sonra dene.', '💳 The loan service is closed right now, try later.')
const KULLANIM = t('💳 Kullanım: `.kredi çek <ürün no> <miktar|max> [vade saat]`  (ör. `.kredi çek 5 10m 6`)', '💳 Usage: `.loan take <product no> <amount|max> [term hours]`  (e.g. `.loan take 5 10m 6`)')

/** Banka adı ya da kodu: "ziraat", "garanti", "iş", "yapı kredi"… */
function bankaBul(kelimeler) {
  const yaz = trLower(kelimeler.join('')).replace(/[^a-zçğıöşü]/g, '')
  if (!yaz) return null
  return BANKALAR.find((b) => {
    const ad = trLower(b.ad).replace(/[^a-zçğıöşü]/g, '')
    // İngilizce kurulumda da Türkçe ad yazılabilir: "iş" Isbank'tır.
    return b.kod === yaz || ad.startsWith(yaz) || (['iş', 'isbankası', 'işbankası'].includes(yaz) && b.kod === 'is')
  }) ?? null
}

function urunSatirlari(u) {
  const borcKati = vadeBorcu(1_000_000, u.vade[1], u.faiz) / 1_000_000
  return [
    `  *${u.no}. ${u.ad}*`,
    t(`   🏷️ Limit ${sayi.format(u.limit)} XP  •  📈 %${oranYaz(u.faiz)}/saat`, `   🏷️ Limit ${sayi.format(u.limit)} XP  •  📈 ${oranYaz(u.faiz)}%/hour`),
    t(`   ⏰ Vade ${u.vade[0]}-${u.vade[1]} saat  •  🧾 ${u.ucret ? `Ücret %${oranYaz(u.ucret)}` : 'Ücretsiz'}  •  ${u.vade[1]} saatte borç ${kat.format(borcKati)} katı`, `   ⏰ Term ${u.vade[0]}-${u.vade[1]} h  •  🧾 ${u.ucret ? `Fee ${oranYaz(u.ucret)}%` : 'No fee'}  •  debt after ${u.vade[1]} h: ${kat.format(borcKati)}x`),
  ]
}

function bankaSatirlari(banka, urunler) {
  return [
    `${banka.simge} *${banka.ad}* — _${banka.not}_`,
    ...urunler.filter((u) => u.banka === banka.kod).flatMap(urunSatirlari),
  ]
}

function borcSatirlari(d) {
  if (!d.kredi) return t(['✅ Açık kredin yok.'], ['✅ You have no open loan.'])
  const u = krediUrunu(d.kredi.urun)
  const b = krediBankasi(u?.banka)
  return [
    `🏦 ${b ? `${b.ad} · ${u.ad}` : t('Eski kredi', 'Old loan')}`,
    t(`📉 Borç: ${sayi.format(d.kredi.borc)} XP${d.kredi.anapara ? `  (çekilen ${sayi.format(d.kredi.anapara)})` : ''}`, `📉 Debt: ${sayi.format(d.kredi.borc)} XP${d.kredi.anapara ? `  (borrowed ${sayi.format(d.kredi.anapara)})` : ''}`),
    t(`📈 Saatlik faiz: %${oranYaz(d.kredi.faiz)}`, `📈 Hourly interest: ${oranYaz(d.kredi.faiz)}%`),
    t(`⏰ Vadeye: ${sureYaz(d.kredi.vade - Date.now())}`, `⏰ Due in: ${sureYaz(d.kredi.vade - Date.now())}`),
  ]
}

export default {
  name: 'kredi',
  aliases: ['borç', 'borc', 'credit'],
  en: 'loan',
  description: t('Bankalardan faizli kredi çeker (hepsi merkez hazineye bağlı)', 'Takes a loan with interest from the banks (all backed by the central treasury)'),
  usage: t('.kredi  —  .kredi <banka>  —  .kredi çek <ürün no> <miktar> [saat]  —  .kredi hesapla <no> <miktar> [saat]  —  .kredi öde <miktar|hepsi>', '.loan  —  .loan <bank>  —  .loan take <product no> <amount> [hours]  —  .loan calc <no> <amount> [hours]  —  .loan pay <amount|all>'),
  details: t([
    `Ziraat, Garanti BBVA, TEB, İş Bankası, Akbank ve Yapı Kredi'nin ${KREDI_URUNLERI.length} kredisi var. Hepsi merkez hazineden verir, ödemeler hazineye döner.`,
    `Limit anlık kurla (enflasyonla) büyür: taban limit kurun %${KUR_LIMIT_ORANI * 100}'i, en az ${sayi.format(KREDI_LIMITI)} XP. Ürünün limiti tabanın katıdır, tek kredi hazinenin yarısını geçemez.`,
    'Vadeyi sen seçersin (1-12 saat, her ürünün kendi aralığı). Faiz saatlik bileşiktir, banka faizinin ürüne göre 1,5-7 puan üstündedir. Tahsis ücreti peşin kesilir.',
    `\`.kredi çek 5 10m 6\` → TEB Mega Kredi'den 10 milyon, 6 saat vade. \`max\` limitin tamamıdır. En az ${MIN_KREDI} XP, aynı anda tek kredi.`,
    'Borç varken `.banka yatır` önce borcu keser, `.devret` kapalıdır. Vade dolunca borç cüzdandan, sonra bankadan alınır, kalanı cüzdana eksi yazılır.',
    `Eksi bakiye oyun ve görev XP'siyle kapanır ya da \`.iflas\` ile silinir, iflastan sonra ${IFLAS_KREDI_YASAK_SAATI} saat kredi çekilemez.`,
  ], [
    `Ziraat Bank, Garanti BBVA, TEB, Isbank, Akbank and Yapi Kredi offer ${KREDI_URUNLERI.length} loans. All of them lend from the central treasury and repayments go back to it.`,
    `Limits grow with the live coin rate (inflation): the base limit is ${KUR_LIMIT_ORANI * 100}% of the rate, at least ${sayi.format(KREDI_LIMITI)} XP. A product's limit is a multiple of the base, and one loan can't exceed half of the treasury.`,
    'You pick the term (1-12 hours, each product has its own range). Interest compounds hourly, 1.5-7 points above the bank rate depending on the product. The arrangement fee is taken up front.',
    `\`.loan take 5 10m 6\` → 10 million from TEB Mega Loan for 6 hours. \`max\` is the full limit. At least ${MIN_KREDI} XP, one loan at a time.`,
    'While in debt, `.bank deposit` pays the loan first and `.transfer` is closed. When the term ends the debt is taken from your wallet, then your bank; the rest is written to your wallet as negative.',
    `A negative balance is paid off with game and quest XP or cleared with \`.bankrupt\`; after bankruptcy you can't take a loan for ${IFLAS_KREDI_YASAK_SAATI} hours.`,
  ]),
  category: 'ekonomi',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      const durum = krediDurumu({ chatJid: from, userJid: sender })
      if (!durum) return await yaz(KAPALI)

      const islem = trLower(args[0] || '')

      if (['çek', 'cek', 'al', 'hesapla', 'hesap', 'take', 'get', 'calc', 'calculate'].includes(islem)) {
        const hesapla = islem.startsWith('hesap') || islem.startsWith('calc')
        const urun = durum.urunler.find((u) => u.no === Number(args[1]))
        if (!urun || !args[2]) return await yaz(hesapla ? KULLANIM.replace('çek', 'hesapla').replace('take', 'calc') : KULLANIM)

        const maks = ['max', 'maks', 'hepsi', 'limit'].includes(trLower(args[2]))
        const miktar = maks ? urun.limit : Number(args[2])
        if (!tutarGecerli(miktar) || miktar < MIN_KREDI) {
          return await yaz(maks ? t('💳 Hazinede bu ürün için kredi verecek kadar XP yok.', '💳 The treasury does not have enough XP to lend for this product.') : t(`💳 En az ${MIN_KREDI} XP çekilir.`, `💳 The minimum loan is ${MIN_KREDI} XP.`))
        }
        const vade = args[3] === undefined ? urun.vade[1] : Number(args[3])
        if (!Number.isInteger(vade) || vade < urun.vade[0] || vade > urun.vade[1]) {
          return await yaz(t(`💳 ${urun.ad} vadesi ${urun.vade[0]}-${urun.vade[1]} saat arasında seçilir.`, `💳 The term for ${urun.ad} is ${urun.vade[0]}-${urun.vade[1]} hours.`))
        }
        const banka = krediBankasi(urun.banka)

        if (hesapla) {
          const ucret = tahsisUcreti(urun, miktar)
          const borc = vadeBorcu(miktar, vade, urun.faiz)
          return await yaz([
            `🧮 *${banka.ad} · ${urun.ad}*`,
            t(`💰 Çekilen: ${sayi.format(miktar)} XP`, `💰 Borrowed: ${sayi.format(miktar)} XP`),
            t(`🧾 Tahsis ücreti: ${sayi.format(ucret)} XP  →  eline geçen ${sayi.format(miktar - ucret)} XP`, `🧾 Arrangement fee: ${sayi.format(ucret)} XP  →  you receive ${sayi.format(miktar - ucret)} XP`),
            t(`📈 %${oranYaz(urun.faiz)}/saat × ${vade} saat`, `📈 ${oranYaz(urun.faiz)}%/hour × ${vade} hours`),
            t(`📉 Vadede borç: ${sayi.format(borc)} XP  (faiz ${sayi.format(borc - miktar)} XP)`, `📉 Debt at the end: ${sayi.format(borc)} XP  (interest ${sayi.format(borc - miktar)} XP)`),
            miktar > urun.limit ? t(`⚠️ Şu an limitin ${sayi.format(urun.limit)} XP.`, `⚠️ Your current limit is ${sayi.format(urun.limit)} XP.`) : t(`\`.kredi çek ${urun.no} ${miktar} ${vade}\``, `\`.loan take ${urun.no} ${miktar} ${vade}\``),
          ].join('\n'))
        }

        const s = krediCek({ chatJid: from, userJid: sender, miktar, urun: urun.no, vade })
        if (!s || s.kapali) return await yaz(KAPALI)
        if (s.acik) return await yaz(t(`💳 Önce mevcut borcunu kapat: ${sayi.format(s.borc)} XP`, `💳 Pay off your current loan first: ${sayi.format(s.borc)} XP`))
        if (s.eksi) return await yaz(t(`💳 Cüzdanın ekside, kredi verilmez: ${sayi.format(s.xp)} XP`, `💳 Your wallet is negative, no loans: ${sayi.format(s.xp)} XP`))
        if (s.limit) return await yaz(t(`💳 ${urun.ad} limiti ${sayi.format(s.limit)} XP.`, `💳 The limit for ${urun.ad} is ${sayi.format(s.limit)} XP.`))
        if (s.yasak) return await yaz(t(`💳 İflas ettiğin için kredi yasağın var, ${sureYaz(s.yasak - Date.now())} kaldı.`, `💳 You went bankrupt, so you are banned from loans for ${sureYaz(s.yasak - Date.now())}.`))
        if (s.kasaLimit !== undefined) {
          return await yaz(s.kasaLimit < MIN_KREDI
            ? t('💳 Hazinede kredi verecek kadar XP yok.', '💳 The treasury does not have enough XP to lend.')
            : t(`💳 Hazine az, bu üründen en çok ${sayi.format(s.kasaLimit)} XP çekebilirsin.`, `💳 The treasury is low, you can borrow at most ${sayi.format(s.kasaLimit)} XP from this product.`))
        }
        if (s.vadeHata) return await yaz(t(`💳 Vade ${s.vadeHata[0]}-${s.vadeHata[1]} saat arasında seçilir.`, `💳 The term must be ${s.vadeHata[0]}-${s.vadeHata[1]} hours.`))
        if (s.urunYok) return await yaz(KULLANIM)

        return await yaz([
          `💳 *${banka.ad} · ${urun.ad}*`,
          t(`💰 ${sayi.format(miktar)} XP kredi çekildi${s.ucret ? `, ${sayi.format(s.ucret)} XP tahsis ücreti kesildi` : ''}.`, `💰 You borrowed ${sayi.format(miktar)} XP${s.ucret ? `, a ${sayi.format(s.ucret)} XP arrangement fee was taken` : ''}.`),
          t(`⏰ Vade: ${s.vade} saat  •  📈 Saatlik faiz: %${oranYaz(s.faiz)}`, `⏰ Term: ${s.vade} hours  •  📈 Hourly interest: ${oranYaz(s.faiz)}%`),
          t(`📉 Vadede borç: ${sayi.format(vadeBorcu(miktar, s.vade, s.faiz))} XP`, `📉 Debt at the end: ${sayi.format(vadeBorcu(miktar, s.vade, s.faiz))} XP`),
          `👛 ${t('Cüzdan', 'Wallet')}: ${sayi.format(s.xp)} XP`,
        ].join('\n'))
      }

      if (['öde', 'ode', 'kapat', 'pay', 'repay'].includes(islem)) {
        if (!durum.borc) return await yaz(t('💳 Borcun yok.', '💳 You have no debt.'))

        const hepsi = ['hepsi', 'all', 'hep', 'tümü', 'tumu'].includes(trLower(args[1] || ''))
        const c = hepsi ? { miktar: durum.xp } : miktarCoz(args[1], durum.xp)
        if (c.hata) return await yaz(`💳 ${c.hata}`)

        const s = krediOde({ chatJid: from, userJid: sender, miktar: c.miktar })
        if (!s) return await yaz(KAPALI)
        if (s.yetersiz) return await yaz(t(`💳 Ödeyecek XP'n yok. Senin XP'n: ${sayi.format(s.xp)}`, `💳 You have no XP to pay with. You have: ${sayi.format(s.xp)}`))

        return await yaz([
          t(`💳 ${sayi.format(s.odenen)} XP ödendi.`, `💳 Paid ${sayi.format(s.odenen)} XP.`),
          s.borc ? t(`📉 Kalan borç: ${sayi.format(s.borc)} XP`, `📉 Debt left: ${sayi.format(s.borc)} XP`) : t('✅ Borcun bitti.', '✅ Your debt is paid off.'),
          `👛 ${t('Cüzdan', 'Wallet')}: ${sayi.format(s.xp)} XP`,
        ].join('\n'))
      }

      const tekBanka = args.length ? bankaBul(args) : null
      if (args.length && !tekBanka) return await yaz(t(`💳 Böyle bir banka yok. Bankalar: ${BANKALAR.map((b) => b.ad).join(', ')}`, `💳 No such bank. Banks: ${BANKALAR.map((b) => b.ad).join(', ')}`))

      const lines = [t('💳 *Kredi*', '💳 *Loans*'), '', ...borcSatirlari(durum)]
      lines.push(
        `👛 ${t('Cüzdan', 'Wallet')}: ${sayi.format(durum.xp)} XP`,
        '',
        t(`📊 Taban limit: ${sayi.format(durum.tabanLimit)} XP (coin kuru ${sayi.format(durum.kur)} XP, enflasyonla büyür)`, `📊 Base limit: ${sayi.format(durum.tabanLimit)} XP (coin rate ${sayi.format(durum.kur)} XP, grows with inflation)`),
        t(`🏛️ Merkez hazine: ${sayi.format(durum.kasa)} XP  •  tek kredi en çok ${sayi.format(Math.floor(durum.kasa / 2))} XP`, `🏛️ Central treasury: ${sayi.format(durum.kasa)} XP  •  one loan at most ${sayi.format(Math.floor(durum.kasa / 2))} XP`),
        t(`📈 Banka faizi: %${oranYaz(durum.bankaFaizi)}/saat`, `📈 Bank interest: ${oranYaz(durum.bankaFaizi)}%/hour`),
        '',
      )
      for (const b of tekBanka ? [tekBanka] : BANKALAR) lines.push(...bankaSatirlari(b, durum.urunler), '')
      if (durum.xp < 0) lines.push(t('🔴 Cüzdanın ekside. Oyun ve görevlerden XP kazanarak kapat ya da `.iflas` yaz.', '🔴 Your wallet is negative. Earn XP from games and quests to clear it, or type `.bankrupt`.'), '')
      lines.push(t('`.kredi çek 5 10m 6`  •  `.kredi hesapla 5 10m 6`  •  `.kredi öde hepsi`', '`.loan take 5 10m 6`  •  `.loan calc 5 10m 6`  •  `.loan pay all`'))

      await yaz(lines.join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('.kredi başarısız', '.kredi failed'))
      await yaz(t('💳 Bir şeyler ters gitti.', '💳 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.kredi hata mesajı gönderilemedi', '.kredi could not send error message')),
      )
    }
  },
}
