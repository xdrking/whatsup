import { sureYaz } from './cark.js'
import { requireGroup } from '../lib/group.js'
import { HAPIS_SAATI } from '../lib/hapis.js'
import { vurgunBekleme } from '../lib/stats.js'
import { ROLLER, VURGUN_ARZ_YUZDESI, VURGUN_EN_AZ, VURGUN_KASA_YUZDESI } from '../lib/yeralti.js'
import { start } from '../games/vurgun.js'
import { getGame } from '../games/gameManager.js'
import logger from '../lib/logger.js'
import { t } from '../lib/dil.js'
import { ayarDeger } from '../lib/ayarlar.js'

export default {
  name: 'vurgun',
  aliases: ['merkezbankası', 'merkezbankasi', 'banksoygunu'],
  en: 'heist',
  description: t('Ekip kurup Merkez Bankası\'nı (hazineyi) soyma oyunu', 'Form a crew and rob the Central Bank (the treasury)'),
  usage: t('.vurgun', '.heist'),
  get details() {
    return t([
    `${VURGUN_EN_AZ}-${ROLLER.length} kişi. Lobi mesajına rolünü yanıtla: ${ROLLER.map((r) => r.adlar[0]).join(', ')}. Her rolden bir kişi. Kuran \`başla\` yazar.`,
    ...ROLLER.map((r) => `${r.ad}: ${r.not}`),
    `Ganimet hazinenin %${VURGUN_KASA_YUZDESI}'udur, piyasanın %${VURGUN_ARZ_YUZDESI}'unu geçmez; ekibe eşit bölünür. Başarısızsa VPN'i olmayan ${HAPIS_SAATI} saat hapse girer.`,
    `Grupta ${ayarDeger('vurgunAralikSaat')} saatte bir yapılır. Harcanan hacker ve çilingir geri gelmez.`,
  ], [
    `${VURGUN_EN_AZ}-${ROLLER.length} people. Reply to the lobby message with your role: ${ROLLER.map((r) => r.adlar[0]).join(', ')}. One person per role. The creator types \`start\`.`,
    `The loot is ${VURGUN_KASA_YUZDESI}% of the treasury, at most ${VURGUN_ARZ_YUZDESI}% of the money supply; split evenly. If it fails, anyone without a VPN goes to jail for ${HAPIS_SAATI} hours.`,
    `Once every ${ayarDeger('vurgunAralikSaat')} hours per group. Spent hackers and lockpicks don't come back.`,
  ])
  },
  category: 'oyun',
  cooldown: 10,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, parsed }) {
    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })

    try {
      if (!(await requireGroup({ sock, msg, from, parsed }))) return
      if (getGame(from)) return await yaz(t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.'))
      const hazir = vurgunBekleme(from)
      if (hazir) return await yaz(t(`🚓 Merkez Bankası hâlâ polis kaynıyor, ${sureYaz(hazir - Date.now())} kaldı.`, `🚓 The Central Bank is still crawling with police, ${sureYaz(hazir - Date.now())} left.`))
      await start({ sock, msg, from, sender })
    } catch (err) {
      logger.error({ err, from }, t('.vurgun başarısız', '.vurgun failed'))
      await yaz(t('🏦 Bir şeyler ters gitti.', '🏦 Something went wrong.')).catch((e) => logger.error({ err: e }, t('.vurgun hata mesajı gönderilemedi', '.vurgun could not send error message')))
    }
  },
}
