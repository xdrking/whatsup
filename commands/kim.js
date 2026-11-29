import { createDatasetCommand } from '../lib/dataset.js'
import { t } from '../lib/dil.js'

export default createDatasetCommand({
  name: 'kim',
  aliases: ['soru', 'kimsoru'],
  en: 'who',
  description: t('Gruba rastgele bir "bu grupta en çok kim..." sorusu sorar', 'Asks the group a random "who in this group is most likely to..." question'),
  usage: t('.kim', '.who'),
  file: 'sorular.json',
  emoji: '🤔',
})
