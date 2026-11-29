import { createDatasetCommand } from '../lib/dataset.js'
import { t } from '../lib/dil.js'

export default createDatasetCommand({
  name: 'roast',
  aliases: ['kizart', 'kızart', 'gir', 'gır'],
  en: 'roast',
  description: t('Etiketlenen ya da yanıtlanan kişiyi hafifçe kızartır', 'Lightly roasts the tagged or replied person'),
  usage: t('.roast @kişi  —  ya da bir mesajı yanıtlayarak .roast', '.roast @someone  —  or reply to a message with .roast'),
  file: 'roast.json',
  emoji: '🔥',
  target: true,
})
