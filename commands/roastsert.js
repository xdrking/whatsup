import { createDatasetCommand } from '../lib/dataset.js'
import { ayarDeger } from '../lib/ayarlar.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'

// Havuz ağır küfür içerir; komut bilerek ayrı tutulur ki `.roast` yazan
// kimse yanlışlıkla bu havuzdan satır almasın.
const komut = createDatasetCommand({
  name: 'roastsert',
  aliases: ['sertroast', 'agirroast', 'ağırroast'],
  en: 'hardroast',
  description: t('Etiketlenen ya da yanıtlanan kişiyi ağır şekilde kızartır (küfürlü)', 'Roasts the tagged or replied person hard (explicit)'),
  usage: t('.roastsert @kişi  —  ya da bir mesajı yanıtlayarak .roastsert', '.hardroast @someone  —  or reply to a message with .hardroast'),
  file: 'roastsert.json',
  emoji: '☠️',
  target: true,
})

// Küfürlü havuz yeni kurulumda kapalı gelir, yönetim panelinin Gruplar sayfasından açılır (Faz 97).
const calistir = komut.execute
komut.execute = async (ctx) => {
  if (ayarDeger('roastsertAcik')) return calistir(ctx)
  try {
    await ctx.sock.sendMessage(ctx.from, { text: t('🔒 `.roastsert` bu botta kapalı. Bot sahibi yönetim panelinden (Gruplar sayfası) açabilir.', '🔒 `.hardroast` is turned off on this bot. The owner can turn it on in the admin panel (Groups page).') }, { quoted: ctx.msg })
  } catch (err) {
    logger.error({ err }, t('.roastsert kapalı mesajı gönderilemedi', 'Could not send .roastsert disabled message'))
  }
}

export default komut
