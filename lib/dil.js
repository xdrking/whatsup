import { existsSync } from 'node:fs'
import path from 'node:path'

// Botun dili (Faz 97). `.env`'de `BOT_DIL=en` İngilizce, yoksa Türkçe. Süreç başında bir kez okunur:
// dil kurulumda seçilir, çalışırken değişmez. Metinler kodda yan yana yazılır, `t('Türkçe', 'English')`:
// ayrı bir çeviri dosyası bir metni değiştirenin öbürünü unutmasına yol açardı.
export const DIL = String(process.env.BOT_DIL || 'tr').toLowerCase().startsWith('en') ? 'en' : 'tr'
export const EN = DIL === 'en'

/** Dile göre metin. İngilizcesi yazılmamışsa Türkçesi döner, komut yine çalışır. */
export const t = (tr, en) => (EN && en !== undefined ? en : tr)

/** Sayı ve tarih biçimi: Türkçede 1.000.000, İngilizcede 1,000,000. */
export const YEREL = EN ? 'en-US' : 'tr-TR'

/**
 * Komutların alt kelimeleri (`yatır`, `hepsi`…) iki dilde de kabul edilir; yalnızca yanıtlar dile göre değişir.
 * Böylece İngilizce kurulumda Türkçe yazan da, Türkçe kurulumda İngilizce yazan da anlaşılır.
 */
export const HEPSI = new Set(['hepsi', 'tümü', 'tumu', 'all', 'allin', 'hep', 'max'])
export const YARISI = new Set(['yarısı', 'yarisi', 'yarı', 'yari', 'half'])

/**
 * Dile göre içerik dosyası: İngilizce kurulumda `<klasör>/en/<dosya>` varsa o, yoksa Türkçesi.
 * `games/kelimeler.json` gibi oyun havuzları için (Faz 97).
 */
export function veriYolu(klasor, dosya) {
  const ingilizce = path.join(klasor, 'en', dosya)
  return EN && existsSync(ingilizce) ? ingilizce : path.join(klasor, dosya)
}

/**
 * Panelin tarayıcı betikleri bu dosyayı okuyamaz: sunucu betiğin başına dili yazar, betik
 * `self.PANEL_EN`'e bakar. Noktalı virgül şart: betik `(() => {` ile başlıyor.
 */
export const betikDili = (icerik) => Buffer.concat([Buffer.from(`self.PANEL_EN = ${EN};\n`), icerik])
