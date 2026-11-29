// .market'teki random key'ler. Saf; satın alma ve ödülün yazılması lib/stats.js'tedir.
import { randomInt } from 'node:crypto'
import { kurOlcegi } from './coin.js'
import { kartCek, SETLER } from './kart.js'
import { YEREL, t } from './dil.js'

const SAAT_MS = 60 * 60 * 1000

// Tablo Efsane Key'in 1000'i üstünden yazılıdır: 1000 birim 20 milyon XP eder.
const BIRIM = 20_000

const xpEtiketi = (miktar, temel) => `${temel >= 2500 * BIRIM ? '💎' : '💰'} +${miktar.toLocaleString(YEREL)} XP`
const xp = (birim, agirlik) => {
  const miktar = birim * BIRIM
  return { etiket: xpEtiketi(miktar, miktar), agirlik, xp: miktar }
}
const bos = (agirlik) => ({ etiket: t('🔒 Bölge kilitli key çıktı, içi boş', '🔒 Region-locked key, it was empty'), agirlik })
const kat = (yuzde, agirlik) => ({
  etiket: t(`🚀 1 saat oyunlardan ${(100 + yuzde) / 100} kat XP`, `🚀 ${(100 + yuzde) / 100}x XP from games for 1 hour`), agirlik, bonus: yuzde,
})
const kalkan = (saat, agirlik) => ({
  etiket: t(`🛡️ ${saat} saat soygun kalkanı`, `🛡️ ${saat}-hour robbery shield`), agirlik, kalkanMs: saat * SAAT_MS,
})
const carkHakki = (agirlik) => ({ etiket: t('🎡 +1 ücretsiz çark hakkı', '🎡 +1 free wheel spin'), agirlik, carkHakki: 1 })
const soygunHakki = (agirlik) => ({ etiket: t('🥷 Bugünlük +1 soygun hakkı', '🥷 +1 robbery attempt for today'), agirlik, soygunHakki: 1 })
const kart = (set, agirlik) => ({ etiket: t('🃏 Kart', '🃏 Card'), agirlik, kartSet: set })
const unvan = (ad, agirlik, yedek) => ({ etiket: t(`🏷️ Özel unvan: ${ad}`, `🏷️ Special title: ${ad}`), agirlik, unvan: ad, yedekXp: yedek * BIRIM })

// Satın alma sınırsız olduğu için bir key'in beklenen XP'si, kartların set ödülündeki
// payıyla birlikte fiyatının altında kalmalı (test/ekonomi.test.js denetler). Ağırlıkların toplamı 100: ağırlık = yüzde.
export const KASALAR = [
  {
    ad: t('🥉 Bronz Key', '🥉 Bronze Key'), fiyat: 50 * BIRIM, tur: 'kasa',
    oduller: [bos(20), kart(0, 10), xp(20, 28), xp(50, 22), xp(100, 10), xp(250, 2), carkHakki(3), soygunHakki(3), kalkan(6, 2)],
  },
  {
    ad: t('🥈 Gümüş Key', '🥈 Silver Key'), fiyat: 100 * BIRIM, tur: 'kasa',
    oduller: [bos(13), kart(0, 12), xp(50, 28), xp(100, 22), xp(250, 8), xp(500, 2), carkHakki(6), soygunHakki(5), kalkan(6, 4)],
  },
  {
    ad: t('🥇 Altın Key', '🥇 Gold Key'), fiyat: 250 * BIRIM, tur: 'kasa',
    oduller: [bos(12), kart(1, 8), xp(100, 28), xp(250, 20), xp(500, 8), xp(1000, 2), kat(200, 8), carkHakki(6), soygunHakki(2), kalkan(12, 6)],
  },
  {
    ad: t('💠 Platin Key', '💠 Platinum Key'), fiyat: 500 * BIRIM, tur: 'kasa',
    oduller: [bos(7), kart(1, 8), xp(250, 30), xp(500, 20), xp(1000, 8), xp(2500, 2), kat(200, 8), kat(400, 5), kalkan(24, 7), unvan(t('🍀 Şanslı', '🍀 Lucky'), 5, 500)],
  },
  {
    ad: t('💎 Elmas Key', '💎 Diamond Key'), fiyat: 750 * BIRIM, tur: 'kasa',
    oduller: [bos(6), kart(2, 6), xp(250, 22), xp(500, 28), xp(1000, 14), xp(2500, 3), kat(400, 8), kat(900, 3), kalkan(48, 5), unvan(t('🗝️ Key Avcısı', '🗝️ Key Hunter'), 5, 750)],
  },
  {
    ad: t('🐉 Efsane Key', '🐉 Legendary Key'), fiyat: 1000 * BIRIM, tur: 'kasa',
    oduller: [bos(5), kart(2, 5), xp(500, 30), xp(1000, 22), xp(2500, 6), xp(5000, 1), xp(10000, 1), kat(400, 10), kat(900, 6), kalkan(48, 6), unvan(t('🐉 Efsane', '🐉 Legend'), 8, 1000)],
  },
]

/** Key fiyatıyla XP ödülü aynı oranda büyür: beklenen XP fiyatın altında kalır. */
export function odulOlcekle(odul, kur) {
  const olcekli = { ...odul }
  if (odul.xp) {
    olcekli.xp = kurOlcegi(odul.xp, kur)
    olcekli.etiket = xpEtiketi(olcekli.xp, odul.xp)
  }
  if (odul.yedekXp) olcekli.yedekXp = kurOlcegi(odul.yedekXp, kur)
  return olcekli
}

function kartiCoz(odul, rnd) {
  if (odul.kartSet === undefined) return odul
  const set = SETLER[odul.kartSet]
  const secilen = kartCek(set, rnd)
  return { ...odul, etiket: t(`🃏 Kart: ${secilen.ad} (${set.ad})`, `🃏 Card: ${secilen.ad} (${set.ad})`), kart: secilen.no }
}

export function kasaCek(kasa, rnd = randomInt) {
  let r = rnd(kasa.oduller.reduce((t, o) => t + o.agirlik, 0))
  for (const odul of kasa.oduller) {
    if (r < odul.agirlik) return kartiCoz(odul, rnd)
    r -= odul.agirlik
  }
  return kasa.oduller[0]
}
