import { createDatasetCommand } from '../lib/dataset.js'
import { t } from '../lib/dil.js'

// Rastgele değil: seçim Türkiye takvim gününe sabitlenir, gün boyunca kaç kez
// çağrılırsa çağrılsın aynı söz döner (bkz. lib/dataset.js -> pickDaily).
export default createDatasetCommand({
  name: 'gününsözü',
  aliases: ['gununsozu', 'gunun', 'günün', 'soz', 'söz'],
  en: 'quote',
  description: t('Günün sözü — gün boyunca değişmez', 'Quote of the day — stays the same all day'),
  usage: t('.gününsözü', '.quote'),
  file: 'sozler.json',
  emoji: '📜',
  daily: true,
})
