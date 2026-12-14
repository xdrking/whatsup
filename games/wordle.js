import { fileURLToPath } from 'node:url'
import { binlik } from '../lib/sayi.js'
import { botGonderisi } from '../lib/sosyal.js'
import { displayName, mentionOf } from '../lib/target.js'
import { readFile } from 'node:fs/promises'
import logger from '../lib/logger.js'
import { fnv1a } from '../lib/hash.js'
import { istanbulDay } from '../lib/dataset.js'
import { oyunOdulu, oyunTutari, wordleDurumu, wordleKaydet } from '../lib/stats.js'
import { kelimeGecerli, trLower, trUpper, WordServiceError } from '../lib/turkishWords.js'
import { t, veriYolu } from '../lib/dil.js'
import { ayarDeger } from '../lib/ayarlar.js'

export const HARF = 5
/** Kişi başı günlük tahmin. Tahta ortak olduğu için tek kişi bütün tahminleri yapamasın diye sınırlıdır. */
/** Varsayılan günlük hak; geçerli değer yönetim ayarıdır (`wordleHak`, Faz 114). */
export const HAK = 3
/** Taban ödül, gruptaki toplam tahmin sayısına göre; XP'ye `oyunOdulu` kurla çevirir. */
export const ODULLER = [100, 80, 60, 50, 40, 30]

const VERI = veriYolu(fileURLToPath(new URL('.', import.meta.url)), 'kelimeler.json')
const TR_HARF = /^[abcçdefgğhıijklmnoöpqrsştuüvwxyz]+$/

/** Grup tahtası yalnızca bellektedir, bot yeniden başlarsa eski satırlar görünmez; hak ve çözüm veritabanındadır. */
const tahtalar = new Map()

let havuz = null

async function havuzuYukle() {
  if (havuz) return havuz
  const ham = JSON.parse(await readFile(VERI, 'utf8'))
  havuz = ham.map(trLower).filter((k) => [...k].length === HARF && TR_HARF.test(k))
  if (!havuz.length) throw new Error('games/kelimeler.json içinde 5 harfli kelime yok')
  return havuz
}

/** Günün kelimesi her grupta aynıdır ve gün boyu değişmez (`.gününsözü` gibi). */
export function gununKelimesi(liste, gun) {
  return liste[fnv1a(`wordle|${gun}`) % liste.length]
}

/**
 * Wordle renkleri. Önce yerinde olan harfler 🟩 alır, kalan harf sayısı kadar 🟨 dağıtılır:
 * hedefte bir tane "a" varken tahmindeki iki "a"nın ikisi de sarı olmaz.
 */
export function degerlendir(tahmin, hedef) {
  const harfler = [...tahmin]
  const h = [...hedef]
  const sonuc = Array(harfler.length).fill('⬛')
  const kalan = new Map()

  for (let i = 0; i < harfler.length; i += 1) {
    if (harfler[i] === h[i]) sonuc[i] = '🟩'
    else kalan.set(h[i], (kalan.get(h[i]) ?? 0) + 1)
  }
  for (let i = 0; i < harfler.length; i += 1) {
    if (sonuc[i] === '🟩' || !kalan.get(harfler[i])) continue
    sonuc[i] = '🟨'
    kalan.set(harfler[i], kalan.get(harfler[i]) - 1)
  }
  return sonuc.join('')
}

const harfSatiri = (kelime) => [...trUpper(kelime)].join(' ')

export const oduluHesapla = (toplam) => ODULLER[Math.min(toplam, ODULLER.length) - 1]

function tahtaAl(from, gun) {
  const tahta = tahtalar.get(from)
  if (tahta?.gun === gun) return tahta
  const yeni = { gun, satirlar: [] }
  tahtalar.set(from, yeni)
  return yeni
}

/**
 * `.wordle` gövdesi; mesaj nesnesi döner, gönderme komutta yapılır. Tahta gruba aittir:
 * ilk bilen kazanır ve kelime o gün kapanır, bilenin mesajını kopyalamak bir şey kazandırmaz.
 * @param {string} [tahmin]  boşsa yalnızca durum gösterilir
 */
export async function wordleOyna({ from, sender, tahmin, now = new Date() }) {
  const gun = istanbulDay(now)
  const liste = await havuzuYukle()
  const hedef = gununKelimesi(liste, gun)
  const tahta = tahtaAl(from, gun)
  const durum = wordleDurumu(from, sender, gun)

  const baslik = `🟩 *WORDLE*  •  ${gun}`
  const kapali = (cozen) => ({
    text: t(`✅ Bugünkü kelimeyi ${mentionOf(cozen)} bildi: *${trUpper(hedef)}*. Yeni kelime yarın.`, `✅ ${mentionOf(cozen)} solved today\'s word: *${trUpper(hedef)}*. New word tomorrow.`),
    mentions: [cozen],
  })

  if (durum.cozen) return kapali(durum.cozen)

  if (!tahmin) {
    const lines = [baslik, '']
    if (tahta.satirlar.length) lines.push(...tahta.satirlar, '')
    lines.push(
      t(`${HARF} harfli Türkçe kelimeyi grupça bulun, ilk bilen kazanır: \`.wordle kelime\``, `Find the ${HARF}-letter word together, the first to solve it wins: \`.wordle word\``),
      t('🟩 doğru yer  🟨 kelimede var, yeri yanlış  ⬛ yok', '🟩 right spot  🟨 in the word, wrong spot  ⬛ not in the word'),
      t(`Senin kalan hakkın: ${Math.max(0, ayarDeger('wordleHak') - durum.deneme)}  •  Şu an bilene ${binlik(oyunTutari(from, oduluHesapla(durum.toplam + 1)))} XP`, `Your guesses left: ${Math.max(0, ayarDeger('wordleHak') - durum.deneme)}  •  Solving now pays ${binlik(oyunTutari(from, oduluHesapla(durum.toplam + 1)))} XP`),
    )
    return { text: lines.join('\n') }
  }

  if (durum.deneme >= ayarDeger('wordleHak')) return { text: t(`❌ Bugünkü ${ayarDeger('wordleHak')} hakkını kullandın. Diğerleri bulabilir, yeni kelime yarın.`, `❌ You used your ${ayarDeger('wordleHak')} guesses for today. Others can still solve it, new word tomorrow.`) }

  const kelime = trLower(tahmin)
  if ([...kelime].length !== HARF || !TR_HARF.test(kelime)) {
    return { text: t(`🟩 Tahmin ${HARF} harfli tek bir Türkçe kelime olmalı.`, `🟩 Your guess must be a single ${HARF}-letter word.`) }
  }

  // Sözlük denetimi şart: yoksa "aeıou" gibi harf avı tahminleri yapılırdı. Ağ en sona bırakılır.
  if (kelime !== hedef && !liste.includes(kelime)) {
    try {
      if (!(await kelimeGecerli(kelime))) return { text: t(`🟩 *${trUpper(kelime)}* sözlükte yok, hakkın yanmadı.`, `🟩 *${trUpper(kelime)}* is not in the dictionary, no guess used.`) }
    } catch (err) {
      if (!(err instanceof WordServiceError)) throw err
      logger.warn({ err, from }, t('Wordle kelimesi doğrulanamadı', 'Could not validate wordle word'))
      return { text: t('🟩 Sözlük servisine ulaşılamıyor, hakkın yanmadı. Birazdan tekrar dene.', '🟩 The dictionary is not reachable, no guess used. Try again shortly.') }
    }
  }

  const dogru = kelime === hedef
  const kayit = wordleKaydet({ chatJid: from, userJid: sender, gun, dogru, hak: ayarDeger('wordleHak') })
  if (!kayit) return { text: t('🟩 Wordle şu an kapalı, sonra dene.', '🟩 Wordle is closed right now, try later.') }
  if (kayit.kapandi) return kapali(kayit.kapandi)
  if (kayit.hakYok) return { text: t(`❌ Bugünkü ${ayarDeger('wordleHak')} hakkını kullandın.`, `❌ You used your ${ayarDeger('wordleHak')} guesses for today.`) }

  tahta.satirlar.push(`${degerlendir(kelime, hedef)}  ${harfSatiri(kelime)}  (${displayName(sender)})`)
  const lines = [baslik, '', ...tahta.satirlar, '']

  if (dogru) {
    const kazanc = oyunOdulu({ chatJid: from, userJid: sender, amount: oduluHesapla(kayit.toplam) })
    botGonderisi(from, t(`🟩 Bugünün wordle'ını ${displayName(sender)} buldu. Grup ${kayit.toplam} tahminde çözdü.`, `🟩 ${displayName(sender)} solved today\'s wordle. The group needed ${kayit.toplam} guesses.`))
    lines.push(t(`🎉 ${mentionOf(sender)} bildi! Grup ${kayit.toplam} tahminde buldu. ⭐ +${binlik(kazanc)} XP`, `🎉 ${mentionOf(sender)} solved it! The group needed ${kayit.toplam} guesses. ⭐ +${binlik(kazanc)} XP`), t('Yeni kelime yarın.', 'New word tomorrow.'))
    return { text: lines.join('\n'), mentions: [sender] }
  }
  lines.push(t(`Senin kalan hakkın: ${ayarDeger('wordleHak') - kayit.deneme}`, `Your guesses left: ${ayarDeger('wordleHak') - kayit.deneme}`))
  return { text: lines.join('\n') }
}
