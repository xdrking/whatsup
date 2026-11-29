import { createDatasetCommand } from '../lib/dataset.js'
import { t } from '../lib/dil.js'

export default createDatasetCommand({
  name: 'fal',
  aliases: ['falbak', 'falim', 'falım'],
  en: 'fortune',
  description: t('Rastgele bir fal açar', 'Reads you a random fortune'),
  usage: t('.fal', '.fortune'),
  file: 'fallar.json',
  // Havuzdaki satırlar zaten 🔮 ile başlıyor, ikinci emoji eklenmez.
})
