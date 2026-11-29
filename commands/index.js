import { readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import logger from '../lib/logger.js'
import { EN, t } from '../lib/dil.js'

/** Komutun gösterilen adı: İngilizce kurulumda `en` alanı (varsa), yoksa `name` (Faz 97). */
export const komutAdi = (c) => (EN && c.en ? c.en : c.name)

const COMMANDS_DIR = path.dirname(fileURLToPath(import.meta.url))

/**
 * commands/ klasörünü tarar ve her komutu adı + alias'ları ile eşler.
 * Yeni komut eklemek için bu dosyaya dokunmak gerekmez; klasöre dosya
 * koymak yeterlidir.
 *
 * @returns {Promise<Map<string, object>>} ad/alias -> komut nesnesi
 */
export async function loadCommands() {
  const commands = new Map()
  const entries = await readdir(COMMANDS_DIR, { withFileTypes: true })
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.js') && entry.name !== 'index.js')
    .map((entry) => entry.name)

  for (const file of files) {
    try {
      const module = await import(pathToFileURL(path.join(COMMANDS_DIR, file)).href)
      const command = module.default

      if (!command?.name || typeof command.execute !== 'function') {
        logger.warn({ file }, t('Komut sözleşmesine uymuyor (name + execute gerekli), atlandı', 'Does not follow the command contract (name + execute required), skipped'))
        continue
      }

      // `en` İngilizce asıl addır, iki dilde de çalışır; .help İngilizce kurulumda onu gösterir.
      for (const alias of new Set([command.name, ...(command.en ? [command.en] : []), ...(command.aliases || [])].map((k) => String(k).toLowerCase()))) {
        if (commands.has(alias)) {
          logger.warn({ file, alias }, t('Komut adı çakışıyor, bu ad atlandı', 'Command name clash, this name skipped'))
          continue
        }
        commands.set(alias, command)
      }
    } catch (err) {
      logger.error({ err, file }, t('Komut yüklenemedi', 'Could not load command'))
    }
  }

  return commands
}
