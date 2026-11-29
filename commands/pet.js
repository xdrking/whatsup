import logger from '../lib/logger.js'
import { requireGroup } from '../lib/group.js'
import {
  AD_UZUNLUK, adTemizle, cubuk, HEDIYE_ESIGI, MAMA_FIYATI, MAMA_TOKLUK, ruhHali, seviye, TURLER, turBul, turKodu,
} from '../lib/pet.js'
import { binlik } from '../lib/sayi.js'
import {
  petAdDegistir, petBesle, petBirak, petFiyati, petHediye, petOku, petOyna, petSahiplen, petSiralamasi,
} from '../lib/stats.js'
import { mentionOf, resolveTargets } from '../lib/target.js'
import { katla } from '../games/kimim.js'
import { t } from '../lib/dil.js'

const SAAT_MS = 3_600_000

function sureYaz(ms) {
  const dk = Math.ceil(ms / 60_000)
  if (dk < 60) return `${dk} ${t('dk', 'min')}`
  const sa = Math.floor(dk / 60)
  return dk % 60 ? `${sa} ${t('sa', 'h')} ${dk % 60} ${t('dk', 'min')}` : `${sa} ${t('sa', 'h')}`
}

const petAdi = (pet) => `${TURLER[pet.tur].emoji} *${pet.ad}*`

function kart(pet, d, sahip, now) {
  const yas = Math.floor((now - pet.dogum) / (24 * SAAT_MS))
  return [
    `${petAdi(pet)} (${TURLER[pet.tur].ad})`,
    t(`👤 Sahibi: ${mentionOf(sahip)}`, `👤 Owner: ${mentionOf(sahip)}`),
    t(`⭐ Seviye ${seviye(pet.pet_xp)}  •  Pet XP ${pet.pet_xp}`, `⭐ Level ${seviye(pet.pet_xp)}  •  Pet XP ${pet.pet_xp}`),
    t(`🍖 Tokluk   ${cubuk(d.tokluk)}`, `🍖 Fullness  ${cubuk(d.tokluk)}`),
    t(`🎾 Mutluluk ${cubuk(d.mutluluk)}`, `🎾 Happiness ${cubuk(d.mutluluk)}`),
    `Ruh hali: ${ruhHali(d)}`,
    t(`🎂 Yaşı: ${yas ? `${yas} gün` : 'yeni doğdu'}`, `🎂 Age: ${yas ? `${yas} days` : 'just born'}`),
  ].join('\n')
}

function turListesi(chatJid) {
  return Object.entries(TURLER)
    .map(([kod, tur]) => `${tur.emoji} ${tur.ad} (\`${turKodu(kod)}\`): ${binlik(petFiyati(chatJid, tur.fiyat))} XP${tur.carpan !== 1 ? `  •  ${t('hediye', 'gift')} x${String(tur.carpan).replace('.', t(',', '.'))}` : ''}`)
    .join('\n')
}

const seviyeSatiri = (once, pet) =>
  seviye(pet.pet_xp) > seviye(once) ? t(`\n🎉 *${pet.ad}* seviye atladı: ${seviye(pet.pet_xp)}!`, `\n🎉 *${pet.ad}* leveled up: ${seviye(pet.pet_xp)}!`) : ''

export default {
  name: 'pet',
  aliases: ['hayvan', 'evcil'],
  en: 'pet',
  description: t('Evcil hayvan sahiplen, besle, oyna, günlük hediyesini al', 'Adopt a pet, feed it, play with it, collect its daily gift'),
  usage: t('.pet  —  .pet sahiplen <tür> <ad>  —  .pet besle|oyna|hediye|top', '.pet  —  .pet adopt <type> <name>  —  .pet feed|play|gift|top'),
  details: t([
    '`.pet sahiplen kedi Pamuk` hayvanı alır, ücret yanar. Kişi başı bir hayvan.',
    `\`.pet besle\` mama alır (tokluk +${MAMA_TOKLUK}, ${100 - MAMA_TOKLUK} üstündeyse tok), \`.pet oyna\` saatte bir mutluluk verir.`,
    `\`.pet hediye\` günde bir XP getirir. Tokluk ve mutluluk ${HEDIYE_ESIGI}'un altındaysa getirmez, seviye ve mutluluk arttıkça büyür.`,
    'Tokluk 25 saatte, mutluluk 33 saatte biter. 2 gün aç kalan hayvan kaçar!',
    '`.pet @kişi` başkasının hayvanı, `.pet ad <yeni ad>`, `.pet bırak onay`, `.pet top` sıralama.',
  ], [
    '`.pet adopt cat Fluffy` gets the pet, the fee is burned. One pet per person.',
    `\`.pet feed\` buys food (fullness +${MAMA_TOKLUK}, full above ${100 - MAMA_TOKLUK}), \`.pet play\` gives happiness once an hour.`,
    `\`.pet gift\` brings XP once a day. Not if fullness or happiness is below ${HEDIYE_ESIGI}; it grows with level and happiness.`,
    'Fullness runs out in 25 hours, happiness in 33. A pet left hungry for 2 days runs away!',
    '`.pet @user` shows someone else\'s pet, `.pet name <new name>`, `.pet release confirm`, `.pet top` ranking.',
  ]),
  category: 'ekonomi',
  ownerOnly: false,

  async execute({ sock, msg, args, from, sender, parsed }) {
    const yaz = (text, mentions = []) => sock.sendMessage(from, { text, mentions }, { quoted: msg })
    const now = Date.now()

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return
      const alt = { adopt: 'sahiplen', feed: 'besle', play: 'oyna', gift: 'hediye', name: 'ad', release: 'birak', price: 'fiyat', shelter: 'barinak' }[katla(args[0] || '')] ?? katla(args[0] || '')
      const ortak = { chatJid: from, userJid: sender, now }

      // Ortak cevaplar: veritabanı yok, hayvan yok, hayvan kaçtı. true dönerse komut biter.
      const genel = async (s) => {
        if (!s) {
          await yaz(t('🐾 Şu an hayvan barınağı kapalı, sonra dene.', '🐾 The animal shelter is closed right now, try later.'))
          return true
        }
        if (s.kacti) {
          await yaz(t(`💔 ${petAdi(s.pet)} çok aç kaldığı için kaçtı... Yenisini \`.pet sahiplen\` ile alabilirsin.`, `💔 ${petAdi(s.pet)} was so hungry it ran away... Get a new one with \`.pet adopt\`.`))
          return true
        }
        if (s.yok) {
          await yaz(t(`🐾 Hayvanın yok. Sahiplen: \`.pet sahiplen <tür> <ad>\`\n\n${turListesi(from)}`, `🐾 You have no pet. Adopt one: \`.pet adopt <type> <name>\`\n\n${turListesi(from)}`))
          return true
        }
        return false
      }

      // Yanıtla yazılan `.pet besle` yanıtlanan kişinin kartını açmasın: hedef yalnızca alt komutsuzken aranır.
      if (!alt || alt.startsWith('@')) {
        const [hedef] = resolveTargets(parsed, { includeSender: true })
        const s = petOku({ chatJid: from, userJid: hedef, now })
        if (hedef !== sender && (s?.yok || s?.kacti)) return await yaz(t(`🐾 ${mentionOf(hedef)} kişisinin hayvanı yok.`, `🐾 ${mentionOf(hedef)} has no pet.`), [hedef])
        if (await genel(s)) return
        return await yaz(kart(s.pet, s.durum, hedef, now), [hedef])
      }

      if (alt === 'sahiplen' || alt === 'al') {
        const tur = turBul(args[1])
        const ad = adTemizle(args.slice(2).join(' '))
        if (!tur || !ad) return await yaz(t(`Kullanım: \`.pet sahiplen <tür> <ad>\` (ad en çok ${AD_UZUNLUK} harf)\n\n${turListesi(from)}`, `Usage: \`.pet adopt <type> <name>\` (name at most ${AD_UZUNLUK} letters)\n\n${turListesi(from)}`))
        const s = petSahiplen({ ...ortak, tur, ad })
        if (!s) return await genel(s)
        if (s.kacti) return await yaz(t(`💔 Eski hayvanın ${s.pet.ad} kaçmış. Tekrar yaz, yenisini alalım.`, `💔 Your old pet ${s.pet.ad} ran away. Type it again and let\'s get a new one.`))
        if (s.zatenVar) return await yaz(t(`Zaten ${petAdi(s.zatenVar)} var. Önce \`.pet bırak onay\`.`, `You already have ${petAdi(s.zatenVar)}. First \`.pet release confirm\`.`))
        if (s.yetersiz) return await yaz(t(`💸 ${TURLER[tur].ad} ${binlik(s.fiyat)} XP. XP'n: ${binlik(s.xp)}`, `💸 A ${TURLER[tur].ad} costs ${binlik(s.fiyat)} XP. Your XP: ${binlik(s.xp)}`))
        return await yaz(t(`🎉 ${petAdi(s.pet)} artık senin! -${binlik(s.fiyat)} XP\nBeslemeyi ve oynamayı unutma: \`.pet besle\`, \`.pet oyna\``, `🎉 ${petAdi(s.pet)} is yours now! -${binlik(s.fiyat)} XP\nDon\'t forget to feed and play: \`.pet feed\`, \`.pet play\``))
      }

      if (alt === 'besle' || alt === 'mama') {
        const s = petBesle(ortak)
        if (await genel(s)) return
        if (s.tok) return await yaz(t(`😋 ${petAdi(s.pet)} tok (${Math.round(s.durum.tokluk)}). Sonra besle.`, `😋 ${petAdi(s.pet)} is full (${Math.round(s.durum.tokluk)}). Feed it later.`))
        if (s.yetersiz) return await yaz(t(`💸 Mama ${binlik(s.fiyat)} XP. XP'n: ${binlik(s.xp)}`, `💸 Food costs ${binlik(s.fiyat)} XP. Your XP: ${binlik(s.xp)}`))
        return await yaz(t(`🍖 ${petAdi(s.pet)} mamasını yedi! Tokluk ${Math.round(s.pet.tokluk)}  •  -${binlik(s.fiyat)} XP${seviyeSatiri(s.oncekiXp, s.pet)}`, `🍖 ${petAdi(s.pet)} ate its food! Fullness ${Math.round(s.pet.tokluk)}  •  -${binlik(s.fiyat)} XP${seviyeSatiri(s.oncekiXp, s.pet)}`))
      }

      if (alt === 'oyna' || alt === 'sev') {
        const s = petOyna(ortak)
        if (await genel(s)) return
        if (s.bekle) return await yaz(t(`😴 ${petAdi(s.pet)} yoruldu, ${sureYaz(s.bekle)} sonra oyna.`, `😴 ${petAdi(s.pet)} is tired, play again in ${sureYaz(s.bekle)}.`))
        if (s.ac) return await yaz(t(`🥺 ${petAdi(s.pet)} çok aç, oynamak istemiyor. Önce \`.pet besle\`.`, `🥺 ${petAdi(s.pet)} is too hungry to play. First \`.pet feed\`.`))
        return await yaz(t(`🎾 ${petAdi(s.pet)} ile oynadın! Mutluluk ${Math.round(s.pet.mutluluk)}${seviyeSatiri(s.oncekiXp, s.pet)}`, `🎾 You played with ${petAdi(s.pet)}! Happiness ${Math.round(s.pet.mutluluk)}${seviyeSatiri(s.oncekiXp, s.pet)}`))
      }

      if (alt === 'hediye') {
        const s = petHediye(ortak)
        if (await genel(s)) return
        if (s.bekle) return await yaz(t(`🎁 ${petAdi(s.pet)} bugünkü hediyesini getirdi. ${sureYaz(s.bekle)} sonra tekrar.`, `🎁 ${petAdi(s.pet)} already brought today\'s gift. Again in ${sureYaz(s.bekle)}.`))
        if (s.isteksiz) return await yaz(t(`😿 ${petAdi(s.pet)} hediye aramaya gidecek halde değil. Tokluk ve mutluluk ${HEDIYE_ESIGI}'un üstünde olmalı.`, `😿 ${petAdi(s.pet)} isn\'t in the mood to look for gifts. Fullness and happiness must be above ${HEDIYE_ESIGI}.`))
        return await yaz(t(`🎁 ${petAdi(s.pet)} ağzında bir kese ile geldi: *+${binlik(s.xp)} XP*`, `🎁 ${petAdi(s.pet)} came back with a pouch in its mouth: *+${binlik(s.xp)} XP*`))
      }

      if (alt === 'ad' || alt === 'isim') {
        const ad = adTemizle(args.slice(1).join(' '))
        if (!ad) return await yaz(t(`Kullanım: \`.pet ad <yeni ad>\` (en çok ${AD_UZUNLUK} harf)`, `Usage: \`.pet name <new name>\` (at most ${AD_UZUNLUK} letters)`))
        const s = petAdDegistir({ ...ortak, ad })
        if (await genel(s)) return
        return await yaz(t(`✏️ ${s.eski} artık ${petAdi(s.pet)}.`, `✏️ ${s.eski} is now ${petAdi(s.pet)}.`))
      }

      if (alt === 'birak' || alt === 'sal') {
        if (!['onay', 'confirm'].includes(katla(args[1] || ''))) {
          return await yaz(t('⚠️ Hayvanın gider, ücreti geri gelmez. Emin isen `.pet bırak onay`.', '⚠️ Your pet will be gone and the fee won\'t come back. If you are sure: `.pet release confirm`.'))
        }
        const s = petBirak(ortak)
        if (await genel(s)) return
        return await yaz(t(`👋 ${petAdi(s.pet)} barınağa bırakıldı.`, `👋 ${petAdi(s.pet)} was left at the shelter.`))
      }

      if (alt === 'top' || alt === 'sira') {
        const liste = petSiralamasi(from)
        if (!liste.length) return await yaz(t('🐾 Bu grupta henüz evcil hayvan yok.', '🐾 No pets in this group yet.'))
        return await yaz(
          [t('🏆 *En iyi evcil hayvanlar*', '🏆 *Top pets*'), '', ...liste.map((p, i) =>
            t(`${i + 1}. ${petAdi(p)}  •  Sv ${seviye(p.pet_xp)}  •  ${mentionOf(p.user_jid)}`, `${i + 1}. ${petAdi(p)}  •  Lv ${seviye(p.pet_xp)}  •  ${mentionOf(p.user_jid)}`))].join('\n'),
          liste.map((p) => p.user_jid),
        )
      }

      if (alt === 'fiyat' || alt === 'barinak') {
        return await yaz(t(`🐾 *Barınak*\n\n${turListesi(from)}\n\n🍖 Mama: ${binlik(petFiyati(from, MAMA_FIYATI))} XP`, `🐾 *Shelter*\n\n${turListesi(from)}\n\n🍖 Food: ${binlik(petFiyati(from, MAMA_FIYATI))} XP`))
      }

      await yaz(t('Kullanım: `.pet`, `.pet sahiplen <tür> <ad>`, `.pet besle`, `.pet oyna`, `.pet hediye`, `.pet top`', 'Usage: `.pet`, `.pet adopt <type> <name>`, `.pet feed`, `.pet play`, `.pet gift`, `.pet top`'))
    } catch (err) {
      logger.error({ err, from }, t('.pet başarısız', '.pet failed'))
      await yaz(t('🐾 Bir şeyler ters gitti.', '🐾 Something went wrong.')).catch((e) => logger.error({ err: e }, t('.pet hata mesajı gönderilemedi', '.pet could not send error message')))
    }
  },
}
