// Kumarhanenin 3D katmanını (panel/3d/*.js + three.js) tek dosyaya paketler: panel/kumar3d.js.
// Üretilen dosya depoya girer: sunucu yalnızca `git pull` yapar, derleme adımı yoktur.
//
//   npm run panel:3d
//
// Dosyanın başına kaynakların özeti yazılır; test/kumar3d.test.js kaynak değişip paket yeniden
// üretilmediyse uyarır.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const kok = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
export const KAYNAK = path.join(kok, 'panel', '3d')
export const CIKTI = path.join(kok, 'panel', 'kumar3d.js')

/** Kaynak dosyalarının ve three.js sürümünün özeti. */
export function kaynakOzeti() {
  const ozet = createHash('sha256')
  for (const ad of readdirSync(KAYNAK).filter((a) => a.endsWith('.js')).sort()) {
    ozet.update(ad)
    ozet.update(readFileSync(path.join(KAYNAK, ad)))
  }
  const three = JSON.parse(readFileSync(path.join(kok, 'node_modules', 'three', 'package.json'), 'utf8'))
  ozet.update(three.version)
  return ozet.digest('hex').slice(0, 16)
}

export const ozetSatiri = (ozet) => `/* kumar3d kaynak:${ozet} */`

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { build } = await import('esbuild')
  const sonuc = await build({
    entryPoints: [path.join(KAYNAK, 'giris.js')],
    bundle: true,
    minify: true,
    format: 'iife',
    target: ['es2020', 'safari15'],
    legalComments: 'eof',
    banner: { js: ozetSatiri(kaynakOzeti()) },
    outfile: CIKTI,
    metafile: true,
  })
  const boyut = Object.values(sonuc.metafile.outputs)[0].bytes
  console.log(`panel/kumar3d.js yazıldı: ${(boyut / 1024).toFixed(0)} KB`)
}
