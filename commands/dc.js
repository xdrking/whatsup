import logger from '../lib/logger.js'
import { pickRandom } from '../lib/dataset.js'
import { mentionOf, resolveTargets } from '../lib/target.js'
import { t } from '../lib/dil.js'

const TURLER = {
  doğruluk: { dosya: 'dogruluk.json', baslik: t('🟢 *DOĞRULUK*', '🟢 *TRUTH*') },
  cesaret: { dosya: 'cesaret.json', baslik: t('🔴 *CESARET*', '🔴 *DARE*') },
}

// ".dc d", ".dc doğruluk", ".dc dogruluk" hepsi aynı.
function turCoz(arg) {
  const a = (arg || '').toLocaleLowerCase('tr')
  if (['d', 'doğruluk', 'dogruluk', 't', 'truth'].includes(a)) return 'doğruluk'
  if (['c', 'cesaret', 'dare'].includes(a)) return 'cesaret'
  return null
}

export default {
  name: 'dc',
  en: 'tod',
  aliases: ['doğrulukcesaret', 'dogrulukcesaret', 'td', 'truthordare'],
  description: t('Doğruluk mu cesaret mi — hedefe soru ya da görev verir', 'Truth or dare — gives the target a question or a task'),
  usage: t('.dc  —  .dc d @kişi  —  .dc c (bir mesajı yanıtlayarak)', '.tod  —  .tod truth @someone  —  .tod dare (replying to a message)'),
  details: t([
    '`.dc` → kendine rastgele doğruluk ya da cesaret.',
    '`.dc d` → doğruluk sorusu, `.dc c` → cesaret görevi.',
    'Başkasına vermek için etiketle ya da mesajını yanıtla: `.dc c @kişi`',
  ], [
    '`.tod` → a random truth or dare for yourself.',
    '`.tod truth` → a truth question, `.tod dare` → a dare.',
    'To give it to someone else, tag them or reply to their message: `.tod dare @someone`',
  ]),
  category: 'eğlence',
  ownerOnly: false,

  async execute({ sock, msg, from, args, parsed }) {
    const tur = turCoz(args[0]) || (Math.random() < 0.5 ? 'doğruluk' : 'cesaret')
    const { dosya, baslik } = TURLER[tur]

    // Hedef yoksa komutu yazan kişi oynar.
    const [jid] = resolveTargets(parsed, { args, limit: 1, includeSender: true })

    let satir
    try {
      satir = await pickRandom(dosya, from)
    } catch (err) {
      logger.error({ err, dosya }, t('Doğruluk/cesaret havuzu okunamadı', 'Could not read truth/dare pool'))
      await sock.sendMessage(
        from,
        { text: t(`\`data/${dosya}\` okunamadı; dosya eksik, bozuk ya da boş olabilir.`, `Could not read \`data/${dosya}\`; the file may be missing, broken or empty.`) },
        { quoted: msg },
      )
      return
    }

    await sock.sendMessage(
      from,
      { text: [`${baslik}  ${mentionOf(jid)}`, '', satir].join('\n'), mentions: [jid] },
      { quoted: msg },
    )
  },
}
