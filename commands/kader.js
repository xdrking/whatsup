import { createDatasetCommand } from '../lib/dataset.js'
import { t } from '../lib/dil.js'

export default createDatasetCommand({
  name: 'kader',
  aliases: ['kismet', 'kısmet'],
  en: 'fate',
  description: t('Rastgele bir kader mesajı gönderir', 'Sends a random fate message'),
  usage: t('.kader', '.fate'),
  file: 'kader.json',
  emoji: '🪄',
})
