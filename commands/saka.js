import { createDatasetCommand } from '../lib/dataset.js'
import { t } from '../lib/dil.js'

export default createDatasetCommand({
  name: 'saka',
  aliases: ['şaka', 'espri', 'fikra', 'fıkra'],
  en: 'joke',
  description: t('Rastgele bir şaka gönderir', 'Sends a random joke'),
  usage: t('.saka', '.joke'),
  file: 'sakalar.json',
  emoji: '😄',
})
