import { createDatasetCommand } from '../lib/dataset.js'
import { ayarDeger } from '../lib/ayarlar.js'
import logger from '../lib/logger.js'

// Havuz ağır küfür içerir; komut bilerek ayrı tutulur ki `.roast` yazan
// kimse yanlışlıkla bu havuzdan satır almasın.
const komut = createDatasetCommand({
  name: 'roastsert',
  aliases: ['sertroast', 'agirroast', 'ağırroast'],
  description: 'Etiketlenen ya da yanıtlanan kişiyi ağır şekilde kızartır (küfürlü)',
  usage: '.roastsert @kişi  —  ya da bir mesajı yanıtlayarak .roastsert',
  file: 'roastsert.json',
  emoji: '☠️',
  target: true,
})

// Küfürlü havuz yeni kurulumda kapalı gelir, yönetim panelinin Gruplar sayfasından açılır (Faz 97).
const calistir = komut.execute
komut.execute = async (ctx) => {
  if (ayarDeger('roastsertAcik')) return calistir(ctx)
  try {
    await ctx.sock.sendMessage(ctx.from, { text: '🔒 `.roastsert` bu botta kapalı. Bot sahibi yönetim panelinden (Gruplar sayfası) açabilir.' }, { quoted: ctx.msg })
  } catch (err) {
    logger.error({ err }, '.roastsert kapalı mesajı gönderilemedi')
  }
}

export default komut
