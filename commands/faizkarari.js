import { ASGARI_FAIZ, AZAMI_FAIZ, faizOranCoz, gunlukFaiz, oranYaz } from '../lib/banka.js'
import { requireGroup } from '../lib/group.js'
import { baskanMi, faizDurumu, faizKarari } from '../lib/stats.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

export default {
  name: 'faizkararı',
  aliases: ['faizkarari'],
  en: 'setrate',
  description: t('Başkan: grubun banka ve kredi faizini belirler', 'President: sets the group\'s bank and loan interest'),
  usage: t('.faizkararı <oran>', '.setrate <rate>'),
  details: t([
    `Saatlik banka faizi ${ASGARI_FAIZ} ile ${AZAMI_FAIZ} arasında olabilir, ondalık da yazılır: \`.faizkararı 0,25\`. Eksi faiz bankadaki parayı eritir. Kredi faizi 4 puan üstünde kalır, eksiye inmez.`,
    'Faiz saatlik ve bileşiktir, küçük oran bile günde büyür:',
    [0.1, 0.25, 0.5, 1, 5, 15].map((o) => `%${oranYaz(o)} → günde %${oranYaz(gunlukFaiz(o))}`).join('  •  '),
    'Birikmiş faiz eski orandan işlenir, yeni oran bundan sonraki saatlere uygulanır.',
    'Başkan günde bir karar verir (`.seçim`), bot sahibi sınırsızdır.',
  ], [
    `The hourly bank interest can be between ${ASGARI_FAIZ} and ${AZAMI_FAIZ}, decimals allowed: \`.setrate 0.25\`. Negative interest melts money in the bank. Loan interest stays 4 points above and never goes negative.`,
    'Interest is hourly and compounding, even a small rate grows over a day:',
    [0.1, 0.25, 0.5, 1, 5, 15].map((o) => `${oranYaz(o)}% → ${oranYaz(gunlukFaiz(o))}% a day`).join('  •  '),
    'Accrued interest is applied at the old rate, the new rate applies to the hours after.',
    'The president decides once a day (`.election`), the bot owner has no limit.',
  ]),
  category: 'ekonomi',
  ownerOnly: false,

  async execute({ sock, msg, args, from, sender, parsed, isOwner }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return

      if (!args[0]) {
        const f = faizDurumu(from)
        return await yaz(t(`🏦 Banka: %${oranYaz(f.banka)} (günde %${oranYaz(gunlukFaiz(f.banka))})  •  Kredi: %${oranYaz(f.kredi)}\nDeğiştirmek için \`.faizkararı <oran>\``, `🏦 Bank: ${oranYaz(f.banka)}% (${oranYaz(gunlukFaiz(f.banka))}% a day)  •  Loan: ${oranYaz(f.kredi)}%\nTo change it: \`.setrate <rate>\``))
      }

      const oran = faizOranCoz(args[0])
      if (oran === null) {
        return await yaz(t(`🏦 Oran ${ASGARI_FAIZ} ile ${AZAMI_FAIZ} arasında olmalı, en çok 2 ondalık basamak. Örnek: \`.faizkararı 0,25\`, \`.faizkararı -0,5\``, `🏦 The rate must be between ${ASGARI_FAIZ} and ${AZAMI_FAIZ}, at most 2 decimals. Example: \`.setrate 0.25\`, \`.setrate -0.5\``))
      }

      if (!isOwner && !baskanMi(from, sender)) return await yaz(t('🏛️ Faiz kararını yalnızca başkan verir.', '🏛️ Only the president sets the interest rate.'))

      const s = faizKarari({ chatJid: from, oran, baskan: !isOwner })
      if (!s) return await yaz(t('🏦 Kurul toplanamadı, sonra dene.', '🏦 The board couldn\'t meet, try later.'))
      if (s.bugunVar) return await yaz(t('🏛️ Bugünkü faiz kararını verdin, yarın tekrar.', '🏛️ You already set the rate today, try again tomorrow.'))

      await yaz([
        t('🏛️ *MERKEZ BANKASI FAİZ KARARI*', '🏛️ *CENTRAL BANK RATE DECISION*'),
        '',
        t(`🏦 Banka faizi: %${oranYaz(s.once)} → *%${oranYaz(s.banka)}* saatlik (günde %${oranYaz(gunlukFaiz(s.banka))})`, `🏦 Bank interest: ${oranYaz(s.once)}% → *${oranYaz(s.banka)}%* hourly (${oranYaz(gunlukFaiz(s.banka))}% a day)`),
        t(`💳 Kredi faizi: *%${oranYaz(s.kredi)}* saatlik`, `💳 Loan interest: *${oranYaz(s.kredi)}%* hourly`),
      ].join('\n'))
    } catch (err) {
      logger.error({ err, from }, t('.faizkararı başarısız', '.faizkararı failed'))
      await yaz(t('🏦 Bir şeyler ters gitti.', '🏦 Something went wrong.')).catch((e) =>
        logger.error({ err: e }, t('.faizkararı hata mesajı gönderilemedi', '.faizkararı could not send error message')),
      )
    }
  },
}
