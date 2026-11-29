// Rozetler yalnızca mevcut sayaçlardan hesaplanır; ayrıca saklanmaz. Yeni rozet
// = bu listeye bir satır. `deger` kişinin verisinden ilerlemeyi, `hedef` eşiği verir.
export const ROZETLER = [
  { ad: t('✍️ Çaylak Yazar', '✍️ Rookie Writer'), aciklama: t('100 mesaj', '100 messages'), deger: (v) => v.messages, hedef: 100 },
  { ad: t('💬 Geveze', '💬 Chatterbox'), aciklama: t('1.000 mesaj', '1,000 messages'), deger: (v) => v.messages, hedef: 1000 },
  { ad: t('⌨️ Klavye Delikanlısı', '⌨️ Keyboard Warrior'), aciklama: t('10.000 mesaj', '10,000 messages'), deger: (v) => v.messages, hedef: 10000 },
  { ad: t('😂 Sticker Avcısı', '😂 Sticker Hunter'), aciklama: t('100 sticker', '100 stickers'), deger: (v) => v.stickers, hedef: 100 },
  { ad: t('🖼️ Sticker Ustası', '🖼️ Sticker Master'), aciklama: t('1.000 sticker', '1,000 stickers'), deger: (v) => v.stickers, hedef: 1000 },
  { ad: t('🎤 Podcast\'çi', '🎤 Podcaster'), aciklama: t('100 sesli mesaj', '100 voice notes'), deger: (v) => v.voices, hedef: 100 },
  { ad: t('⭐ Yükselen Yıldız', '⭐ Rising Star'), aciklama: t('Seviye 5', 'Level 5'), deger: (v) => v.level, hedef: 5 },
  { ad: t('🏅 Kıdemli', '🏅 Veteran'), aciklama: t('Seviye 10', 'Level 10'), deger: (v) => v.level, hedef: 10 },
  { ad: t('👑 Efsane', '👑 Legend'), aciklama: t('Seviye 20', 'Level 20'), deger: (v) => v.level, hedef: 20 },
  { ad: t('🔥 Sadık', '🔥 Loyal'), aciklama: t('7 günlük `.günlük` serisi', '7-day `.daily` streak'), deger: (v) => v.seri, hedef: 7 },
  { ad: t('💎 Bağımlı', '💎 Addicted'), aciklama: t('30 günlük `.günlük` serisi', '30-day `.daily` streak'), deger: (v) => v.seri, hedef: 30 },
  // Saat rozetleri eşik değil durumdur: en aktif saat bu aralıktaysa kazanılır.
  { ad: t('🦉 Gece Kuşu', '🦉 Night Owl'), aciklama: t('En aktif saat 00-04', 'Most active hour 00-04'), deger: (v) => (v.saat !== null && v.saat <= 4 ? 1 : 0), hedef: 1 },
  { ad: t('🐓 Erkenci', '🐓 Early Bird'), aciklama: t('En aktif saat 05-08', 'Most active hour 05-08'), deger: (v) => (v.saat >= 5 && v.saat <= 8 ? 1 : 0), hedef: 1 },
]

import { t } from './dil.js'