import { createDatasetCommand } from '../lib/dataset.js'
import { t } from '../lib/dil.js'

export default createDatasetCommand({
  name: 'iltifat',
  aliases: ['ovgu', 'övgü', 'kompliman'],
  en: 'compliment',
  description: t('Etiketlenen ya da yanıtlanan kişiye iltifat eder', 'Compliments the tagged or replied person'),
  usage: t('.iltifat @kişi  —  ya da bir mesajı yanıtlayarak .iltifat', '.compliment @someone  —  or reply to a message with .compliment'),
  file: 'iltifatlar.json',
  emoji: '💐',
  target: true,
})
