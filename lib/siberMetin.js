import { t, YEREL } from './dil.js'
import { sulyYaz } from './kripto.js'
import { binlik } from './sayi.js'
import { siberUrun } from './siber.js'

const hatalar = {
  uye: t('Geçerli bir grup oyuncusu seç.', 'Choose a valid group player.'),
  duvar: t('🧱 Duvar engelledi. Ürün sende.', '🧱 Firewall blocked it. Item retained.'),
  korunma: t('Hedef yeni hacklendi, koruma altında.', 'Target protected after a recent hack.'),
  antivirus: t('🧴 Antivirüs engelledi. Ürün sende.', '🧴 Antivirus blocked it. Item retained.'),
  asi: t('💉 Hedef aşılı. Ürün sende.', '💉 Target vaccinated. Item retained.'),
  hapis: t('Hapiste saldırı yapamazsın.', 'You cannot attack from jail.'),
  hak: t('Günlük hack hakkın bitti.', 'No hacks left today.'),
  yok: t('Ürün envanterinde yok.', 'Item missing from inventory.'),
  cakisma: t('Etki çakışıyor veya virüs sınırı doldu.', 'Conflicting effect or virus limit reached.'),
  bekle: t('Bu hedef için bekleme süren dolmadı.', 'Target cooldown is still active.'),
  mulk: t('Hedefin mülkü yok.', 'Target owns no property.'),
  bos: t('Kur yok veya fidye çok düşük.', 'No quote or ransom too small.'),
  aktif: t('Koruma zaten etkin.', 'Protection already active.'),
  tur: t('Bir virüs türü seç.', 'Select a virus type.'),
  limit: t('Sınıra ulaşıldı.', 'Limit reached.'),
  kayit: t('Son 24 saatte iz yok.', 'No traces in the last 24 hours.'),
  kilit: t('Aktif Suly fidyesi yok.', 'No active Suly ransom.'),
  suly: t('Suly yetersiz.', 'Insufficient Suly.'),
  onay: t('Onay geçersiz veya süresi doldu.', 'Invalid or expired confirmation.'),
  donuk: t('Ekonomi donmuş.', 'Economy frozen.'),
}
export const kalan = (bitis, now = Date.now()) => {
  const dk = Math.max(0, Math.ceil((bitis - now) / 60000))
  return t(`${Math.floor(dk / 60)} sa ${dk % 60} dk`, `${Math.floor(dk / 60)} h ${dk % 60} min`)
}
export const tutarlar = (r) => `${binlik(r.xp)} XP · ${binlik(r.coin)} coin · ${sulyYaz(r.birim)} Suly`
export function korumaAdi(kod) {
  if (kod === 'tuzakrapor') return t('🍯 Tuzak çalıştı, kayıp yok', '🍯 Trap triggered, no loss')
  if (kod.startsWith('asi_')) return '💉 ' + siberUrun(kod.slice(4))?.ad
  return siberUrun(kod)?.ad ?? kod
}
export function siberMetin(r) {
  if (r.engel) return hatalar[r.engel] ?? t('🛡️ Hedef korunuyor.', '🛡️ Target protected.')
  if (r.tuzak) return t('🍯 Sahte hesap bulundu. Ganimet 0 XP.', '🍯 Decoy account found. Loot 0 XP.')
  if (r.ayna) return t('🪞 Ters köşe! Saldırın yansıtıldı.', '🪞 Surprise! Your attack was reflected.')
  if (r.rapor)
    return r.rapor
      .map((x) =>
        [
          new Date(x.zaman).toLocaleString(YEREL, { timeZone: 'Europe/Istanbul' }),
          siberUrun(x.tur)?.ad ?? x.tur,
          x.ad || t('İz yok', 'No trace'),
          tutarlar(x),
        ].join(' · '),
      )
      .join('\n')
  if (r.temiz) return t('🧴 Sistem temizlendi', '🧴 System clean') + ' · ' + r.temiz.map((x) => siberUrun(x).ad).join(', ')
  if (r.odendi) return t('🔓 Banka açıldı', '🔓 Bank unlocked') + ' · ' + sulyYaz(r.odendi) + ' Suly'
  if (r.token)
    return t('Fidyeyi saldırgana aktar ve bankayı aç', 'Transfer ransom to attacker and unlock bank') + ' · ' + sulyYaz(r.fidye) + ' Suly'
  return [siberUrun(r.kod)?.ad, kalan(r.bitis), siberUrun(r.kod)?.not].join(' · ')
}
