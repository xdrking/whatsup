import { sureYaz } from './cark.js'
import { requireGroup } from '../lib/group.js'
import { KAMYON_AZAMI, malKoduyla, RUSVET_IADE, sehirBul, sehirKoduyla, SEHIRLER, seferOrani, VPN_RISK_PUANI } from '../lib/kacak.js'
import { sulyYaz } from '../lib/kripto.js'
import { binlik } from '../lib/sayi.js'
import { kacakDurumu, kacakYolla } from '../lib/stats.js'
import { trLower } from '../lib/turkishWords.js'
import logger from '../lib/logger.js'
import { HEPSI, t } from '../lib/dil.js'

const KAPALI = t('🚚 Depo kapalı, sonra dene.', '🚚 The depot is closed, try later.')
const KULLANIM = t('🚚 Örnek: `.kaçak yolla 2 ankara 10`  •  sonuna `vpn` ve `rüşvet` eklenebilir', '🚚 Example: `.smuggle send 2 ankara 10`  •  you can add `vpn` and `bribe` at the end')

const sehirler = SEHIRLER.map((s) => s.kod).join('|')
const yuk = (s) => `${binlik(s.adet)} × ${malKoduyla(s.mal)?.ad ?? s.mal} → ${sehirKoduyla(s.sehir)?.ad ?? s.sehir}`

function sonucSatirlari(s) {
  if (s.durum === 'vardi') return [t(`✅ *Kamyon vardı!* ${yuk(s)}`, `✅ *The truck made it!* ${yuk(s)}`), t(`💰 ${sulyYaz(s.odeme)} Suly aldın (+${sulyYaz(s.odeme - s.bedel)} kâr)`, `💰 You got ${sulyYaz(s.odeme)} Suly (+${sulyYaz(s.odeme - s.bedel)} profit)`)]
  return [
    t(`🚨 *Kamyon çevirmeye takıldı!* ${yuk(s)}`, `🚨 *The truck was stopped!* ${yuk(s)}`),
    s.odeme
      ? t(`💼 Rüşvet işe yaradı, ${sulyYaz(s.odeme)} Suly'lik mal kurtuldu (${sulyYaz(s.bedel - s.odeme)} zarar)`, `💼 The bribe worked, goods worth ${sulyYaz(s.odeme)} Suly were saved (${sulyYaz(s.bedel - s.odeme)} lost)`)
      : t(`💸 Mal gitti: -${sulyYaz(s.bedel)} Suly`, `💸 The goods are gone: -${sulyYaz(s.bedel)} Suly`),
  ]
}

function durumMetni(d) {
  const { sefer: s } = d
  const yolda = s?.durum === 'yolda'
  return [
    t('🚚 *Kaçak mal*', '🚚 *Smuggling*'),
    ...(d.yeni ? ['', ...sonucSatirlari(s)] : []),
    ...(yolda ? ['', t(`🛣️ Yolda: ${yuk(s)}`, `🛣️ On the road: ${yuk(s)}`), t(`⏳ ${sureYaz(s.bitis - Date.now())} kaldı  •  varırsa ${sulyYaz(s.kazanc)} Suly`, `⏳ ${sureYaz(s.bitis - Date.now())} left  •  ${sulyYaz(s.kazanc)} Suly if it arrives`)] : []),
    '',
    t('*Bugünün malları* (kâr / yakalanma riski)', '*Today\'s goods* (profit / risk of getting caught)'),
    ...d.mallar.map((m, i) => `${i + 1}. ${m.ad} — ${binlik(m.birimFiyat)} Suly\n   ${SEHIRLER.map((c) => {
      const o = seferOrani(m, c)
      return t(`${c.ad} %${o.kar} / %${o.risk}`, `${c.ad} ${o.kar}% / ${o.risk}%`)
    }).join('  •  ')}`),
    '',
    `⏱️ ${SEHIRLER.map((c) => t(`${c.ad} ${c.saat} sa`, `${c.ad} ${c.saat} h`)).join('  •  ')}`,
    t(`📦 Bir kamyona en çok ${binlik(d.azami)} Suly'lik mal`, `📦 One truck carries at most ${binlik(d.azami)} Suly of goods`),
    `🟠 Suly: ${sulyYaz(d.birim)}`,
    ...(yolda ? [] : ['', KULLANIM]),
  ].join('\n')
}

export default {
  name: 'kaçak',
  aliases: ['kacak', 'kaçakmal', 'kacakmal', 'kamyon'],
  en: 'smuggle',
  description: t('Suly ile mal al, şehre yolla: varırsa kâr, yakalanırsa mal gider', 'Buy goods with Suly and truck them to a city: profit if they arrive, gone if caught'),
  usage: t(`.kaçak  —  .kaçak yolla <mal no> <${sehirler}> [adet|hepsi] [vpn] [rüşvet]`, `.smuggle  —  .smuggle send <item no> <${sehirler}> [amount|all] [vpn] [bribe]`),
  details: t([
    'Mallar ve kârları her gün değişir. Uzak şehir çok kazandırır ama kamyon daha sık yakalanır.',
    'Aynı anda tek kamyonun olur. Süre dolunca `.kaçak` yaz ya da paneldeki Kaçak mal sayfasına bak: Suly o an gelir.',
    `Bir kamyona taban ${KAMYON_AZAMI} Suly'lik mal sığar, sınır SulyMarket fiyatlarıyla büyür. \`hepsi\` kamyonu paranın yettiği kadar doldurur.`,
    `Sonuna \`vpn\` yazarsan bir VPN harcanır, risk ${VPN_RISK_PUANI} puan düşer. \`rüşvet\` yazarsan çanta kamyona konur: yakalanırsan harcanır ve malın %${RUSVET_IADE}'i geri gelir, varırsa çanta sana döner.`,
    'Örnek: `.kaçak yolla 1 berlin hepsi vpn`',
  ], [
    'Goods and profits change every day. A far city pays more, but the truck gets caught more often.',
    'You can have one truck at a time. When time is up, type `.smuggle` or open the Smuggling page on the panel: the Suly arrives then.',
    `A truck holds goods worth ${KAMYON_AZAMI} Suly at base prices, growing with SulyMarket prices. \`all\` fills it as far as your Suly goes.`,
    `Add \`vpn\` to use up a VPN and lower the risk by ${VPN_RISK_PUANI} points. Add \`bribe\` to put a briefcase on the truck: if caught it is used and ${RUSVET_IADE}% of the goods come back, otherwise it returns to you.`,
    'Example: `.smuggle send 1 berlin all vpn`',
  ]),
  category: 'ekonomi',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return
      const kim = { chatJid: from, userJid: sender }
      const d = kacakDurumu(kim)
      if (!d) return await yaz(KAPALI)

      if (!['yolla', 'gönder', 'gonder', 'send'].includes(trLower(args[0] || ''))) return await yaz(durumMetni(d))

      const ekler = args.slice(3).map((a) => trLower(a))
      const vpn = ekler.includes('vpn')
      const rusvet = ekler.some((a) => ['rüşvet', 'rusvet', 'bribe'].includes(a))
      const adetler = ekler.filter((a) => !['vpn', 'rüşvet', 'rusvet', 'bribe'].includes(a))
      const mal = d.mallar[Number(args[1]) - 1]
      const sehir = sehirBul(args[2])
      const adet = !adetler.length ? 1 : HEPSI.has(adetler[0]) ? 'hepsi' : Number(adetler[0])
      if (!mal || !sehir || adetler.length > 1 || (adet !== 'hepsi' && !(Number.isSafeInteger(adet) && adet > 0))) return await yaz(KULLANIM)

      const s = kacakYolla({ ...kim, mal: mal.kod, sehir: sehir.kod, adet, vpn, rusvet })
      const once = d.yeni ? `${sonucSatirlari(d.sefer).join('\n')}\n\n` : ''
      if (!s) return await yaz(KAPALI)
      await yaz(once + (s.hata ?? [
        t(`🚚 *Kamyon yola çıktı!* ${yuk(s)}`, `🚚 *The truck is off!* ${yuk(s)}`),
        t(`💸 Mal bedeli: ${sulyYaz(s.bedel)} Suly  •  varırsa ${sulyYaz(s.kazanc)} Suly`, `💸 Goods: ${sulyYaz(s.bedel)} Suly  •  ${sulyYaz(s.kazanc)} Suly if it arrives`),
        t(`🚨 Yakalanma riski: %${s.risk}${vpn ? ' (VPN harcandı)' : ''}`, `🚨 Risk of getting caught: ${s.risk}%${vpn ? ' (VPN used)' : ''}`),
        ...(rusvet ? [t('💼 Rüşvet çantası şoförde.', '💼 The driver has the bribe briefcase.')] : []),
        t(`⏳ ${sureYaz(s.bitis - Date.now())} sonra \`.kaçak\` yaz.`, `⏳ Type \`.smuggle\` in ${sureYaz(s.bitis - Date.now())}.`),
      ].join('\n')))
    } catch (err) {
      logger.error({ err, from }, t('.kaçak başarısız', '.smuggle failed'))
      await yaz(t('🚚 Bir şeyler ters gitti.', '🚚 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.kaçak hata mesajı gönderilemedi', '.smuggle could not send error message')))
    }
  },
}
