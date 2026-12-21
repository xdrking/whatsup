import { t } from './dil.js'
import { ozelUyelikler, hedefBul } from './ozel.js'
import { groupMetadata, digerUyeler } from './group.js'
import { resolveTargets } from './target.js'
import { btcFiyati } from './kripto.js'
import {
  karaborsaDurumu,
  oyuncuAdi,
  savunmaKullan,
  siberDurum,
  siberKimlik,
  siberHedefler,
  siberOdeme,
  siberUyeler,
  virusKullan,
} from './stats.js'
import { SIBER_URUNLER, siberUrun } from './siber.js'
import { siberMetin, kalan, korumaAdi, tutarlar } from './siberMetin.js'
import { katliFiyat } from './sulymarket.js'
import { grupBaglaminiAyarla } from './ayarlar.js'
import logger from './logger.js'

const virusler = SIBER_URUNLER.filter((x) => x.tur === 'virus')
const ceviri = new Map(
  Object.entries({
    ghostvirus: 'hayalet',
    cryptoransom: 'kriptofidye',
    worm: 'solucan',
    trojan: 'truva',
    cryptominer: 'madenci',
    propertyvirus: 'tapuvirusu',
    clownvirus: 'sakavirusu',
  }),
)
function kodBul(ad) {
  const kod = String(ad).toLocaleLowerCase('tr').replaceAll('ü', 'u').replaceAll('ş', 's').replaceAll('ı', 'i')
  return virusler.find((x) => x.kod === (ceviri.get(kod) ?? kod))?.kod
}
export function siberKomut(name, en, kod, description) {
  const saldiri = kod === 'virus' || siberUrun(kod)?.tur === 'virus'
  const ek = (['virus', 'asi'].includes(kod) ? t(' <virüs>', ' <virus>') : '') + (saldiri ? t(' <hedef>', ' <target>') : '')
  return {
    name,
    en,
    aliases: [kod],
    category: 'ekonomi',
    description,
    usage: t('.' + name, '.' + en) + ek,
    details: [
      t('Özelden grup kimliğini ekleyebilirsin. Hedef listesi için .virüs yaz.', 'In DM you can add a group ID. Type .virus for targets.'),
      ...(saldiri || kod === 'asi' ? virusler.map((x) => x.kod + ' · ' + x.ad + ' · ' + x.not) : []),
    ],
    siber: true,
    cooldown: 5,
    ownerOnly: false,
    async execute({ sock, parsed, from, sender, args, msg }) {
      const adres = parsed.isGroup ? parsed.senderPn || sender : from
      const yaz = (text) => sock.sendMessage(adres, { text }, parsed.isGroup ? {} : { quoted: msg })
      try {
        const uyelik = parsed.isGroup ? [{ chatJid: from, userJid: sender }] : await ozelUyelikler(sock, parsed)
        const sec = uyelik.length === 1 ? uyelik[0] : uyelik.find((u) => args.includes(u.chatJid) || args.includes(u.chatJid.split('@')[0]))
        if (!sec) return await yaz(t('Ortak grup seç', 'Choose shared group') + '\n' + uyelik.map((x) => x.chatJid).join('\n'))
        const { chatJid, userJid } = sec
        grupBaglaminiAyarla(chatJid)
        args = args.filter((a) => a !== chatJid && a + '@g.us' !== chatJid)
        const kim = { chatJid, userJid }
        const market = karaborsaDurumu(kim)
        if (kod === 'virusler')
          return await yaz(
            virusler
              .map(
                (x) =>
                  x.ad +
                  ' · ' +
                  x.kod +
                  ' · ' +
                  katliFiyat(x.fiyat, market.kat) +
                  ' Suly · ×' +
                  (market.envanter.find((y) => y.kod === x.kod)?.adet ?? 0) +
                  '\n' +
                  x.not,
              )
              .join('\n'),
          )
        if (saldiri) {
          const meta = await groupMetadata(sock, chatJid)
          siberUyeler(chatJid, digerUyeler(meta, ''))
          const hedefler = siberHedefler(chatJid).filter((j) => j !== userJid)
          const urun = kod === 'virus' ? kodBul(args.shift()) : kod
          const id = parsed.isGroup ? (resolveTargets(parsed, { args })[0] ?? args.find((a) => a.startsWith('#'))) : args[0]
          const hedef = id?.startsWith('#') ? hedefler.find((j) => siberKimlik(chatJid, j) === id.slice(1)) : id && hedefBul(meta, id)
          if (!urun || !hedef)
            return await yaz(
              [
                t('☣️ .virüs <kod> #no', '☣️ .virus <code> #no'),
                ...hedefler.map((j) => '#' + siberKimlik(chatJid, j) + ' ' + oyuncuAdi(chatJid, j)),
              ].join('\n'),
            )
          const usd = urun === 'kriptofidye' ? (await btcFiyati())?.usd : null
          return await yaz(oyuncuAdi(chatJid, hedef) + '\n' + siberMetin(virusKullan({ ...kim, hedef, kod: urun, usd })))
        }
        if (kod === 'fidyeode') {
          const r = siberOdeme({ ...kim, onay: args[0] })
          return await yaz(siberMetin(r) + (r.token ? '\n' + t('.fidyeöde ', '.payransom ') + r.token : ''))
        }
        if (siberUrun(kod)) return await yaz(siberMetin(savunmaKullan({ ...kim, kod, tur: kodBul(args[0]) })))
        const d = siberDurum({ ...kim, tara: kod === 'tarama' })
        const lines =
          kod === 'saldirilarim'
            ? [
                tutarlar(d.toplam),
                ...d.giden.map((x) => [x.ad, siberUrun(x.kod).ad, x.son ? t('Bitti', 'Ended') : kalan(x.bitis), tutarlar(x)].join(' · ')),
              ]
            : kod === 'koruma'
              ? [...(market.duvar ? ['🧱 ' + kalan(market.duvar)] : []), ...d.koruma.map((x) => korumaAdi(x.kod) + ' · ' + kalan(x.bitis))]
              : d.gelen.map((x) => siberUrun(x.kod).ad + ' · ' + kalan(x.bitis))
        return await yaz(lines.join('\n') || t('Aktif kayıt yok.', 'No active records.'))
      } catch (err) {
        logger.error({ err }, t('Siber işlem başarısız', 'Cyber action failed'))
        if (!parsed.isGroup) await yaz(t('İşlem yapılamadı.', 'Action failed.'))
      }
    },
  }
}
