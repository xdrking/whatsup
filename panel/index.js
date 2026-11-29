// Bottan ayrı süreç: bot çökse ya da numara ban yese de panel çalışır.
import 'dotenv/config'
import path from 'node:path'
import logger from '../lib/logger.js'
import { etkinlikHatirlat } from '../lib/sosyal.js'
import { sunucuKur } from './sunucu.js'
import { DATA_DIR, veriAc } from './veri.js'
import { yedekAl } from './yedek.js'
import { t } from '../lib/dil.js'

const SAAT_MS = 60 * 60 * 1000
const port = Number(process.env.PANEL_PORT) || 8787
const sifreHash = process.env.PANEL_SIFRE_HASH
const yedekKlasoru = path.join(DATA_DIR, 'yedek')

if (!sifreHash) {
  logger.error(t('PANEL_SIFRE_HASH yok. `npm run panel:sifre` çalıştırıp çıkan satırı .env dosyasına ekle.', 'PANEL_SIFRE_HASH missing. Run `npm run panel:sifre` and add the printed line to .env.'))
  process.exit(1)
}

const veri = veriAc()

async function yedekle() {
  try {
    const alinan = await yedekAl(veri.db, yedekKlasoru)
    if (alinan) logger.info({ alinan }, t('Veritabanı yedeklendi', 'Database backed up'))
  } catch (err) {
    logger.error({ err }, t('Veritabanı yedeklenemedi', 'Could not back up database'))
  }
}

await yedekle()
setInterval(yedekle, SAAT_MS)

// Bot kendiliğinden yazmadığı için etkinlik hatırlatmasını panel atar (bildirim + push).
setInterval(() => {
  try {
    etkinlikHatirlat()
  } catch (err) {
    logger.error({ err }, t('Etkinlik hatırlatması yazılamadı', 'Could not write event reminder'))
  }
}, 5 * 60 * 1000)

sunucuKur({ sifreHash, veri, yedekKlasoru }).listen(port, '127.0.0.1', () => {
  logger.info({ port }, t('Panel hazır', 'Panel ready'))
})
