import logger from '../lib/logger.js'
import { pickRandom } from '../lib/dataset.js'
import { t } from '../lib/dil.js'

export default {
  name: '8top',
  aliases: ['sihirlitop', 'top8', 'kehanet'],
  en: '8ball',
  description: t('Sihirli 8 topu evet/hayır sorunu cevaplar', 'The magic 8 ball answers your yes/no question'),
  usage: t('.8top bugün yağmur yağar mı?', '.8ball will it rain today?'),
  category: 'eğlence',
  ownerOnly: false,

  async execute({ sock, msg, from, text }) {
    const soru = text.trim()
    if (!soru) {
      await sock.sendMessage(from, { text: t('🎱 Bir soru sor: `.8top yarın sınav iyi geçer mi?`', '🎱 Ask a question: `.8ball will my exam go well tomorrow?`') }, { quoted: msg })
      return
    }

    let cevap
    try {
      cevap = await pickRandom('8top.json', from)
    } catch (err) {
      logger.error({ err }, t('8top havuzu okunamadı', 'Could not read 8ball pool'))
      await sock.sendMessage(
        from,
        { text: t('`data/8top.json` okunamadı; dosya eksik, bozuk ya da boş olabilir.', 'Could not read `data/8top.json`; the file may be missing, broken or empty.') },
        { quoted: msg },
      )
      return
    }

    await sock.sendMessage(from, { text: `🎱 _${soru}_\n\n*${cevap}*` }, { quoted: msg })
  },
}
