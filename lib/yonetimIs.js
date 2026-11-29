// Bot tarafı: yönetim panelinin bıraktığı işleri (duyuru, kasa dağıtımı, susturma, darbe) birkaç saniyede bir işler ve nabız yazar.
// Panel WhatsApp'a bağlanmadığı için gruba mesajı bot atar. Duyuru bot sahibinin kararıyla "kendiliğinden mesaj"
// kuralının istisnasıdır; aynı gruba 10 dakikada birden sık atılmaz (lib/yonetim.js:isEkle).
import { endGame, getGame } from '../games/gameManager.js'
import { darbeDuyur, darbeSuruyor } from '../games/darbe.js'
import { rebornDuyur, rebornIptal, rebornSuruyor } from '../games/reborn.js'
import { groupMetadata, sahipUyeKimligi } from './group.js'
import logger from './logger.js'
import { isMuted, setMuted } from './mute.js'
import { kasaYagmuruMetni } from './sandik.js'
import { botHesabiniTani, darbeBaslat, sandikDagit } from './stats.js'
import { uyeSerbest, uyeSustur } from './uyeSustur.js'
import { displayName } from './target.js'
import { isAl, isBitir, nabizYaz, yarimIsleriKapat } from './yonetim.js'
import { t } from './dil.js'

const TUR_MS = 5000

/** Duyuru metni. İmza "Yönetim"dir: kimin yazdığı grupta görünmez, kayıt defterinde durur. */
export const duyuruMetni = (metin) => t(`📢 *DUYURU*\n\n${metin}\n\n— _Yönetim_`, `📢 *ANNOUNCEMENT*\n\n${metin}\n\n— _Admins_`)

const ISLEYICILER = {
  async duyuru(sock, is) {
    const metin = String(is.veri.metin ?? '').trim()
    if (!metin) return t('Boş duyuru', 'Empty announcement')
    let mentions = []
    if (is.veri.etiket) {
      const meta = await groupMetadata(sock, is.chat_jid)
      // Etiketler metne yazılmaz (gizli etiket): 50 kişilik @ listesi duyuruyu okunmaz yapardı, bildirim yine düşer.
      mentions = (meta.participants || []).map((u) => u.id)
    }
    await sock.sendMessage(is.chat_jid, { text: duyuruMetni(metin), mentions })
    return mentions.length ? t(`${mentions.length} kişi etiketlendi`, `${mentions.length} people tagged`) : t('Etiketsiz gönderildi', 'Sent without tags')
  },

  async kasa_dagit(sock, is) {
    const meta = await groupMetadata(sock, is.chat_jid)
    const dagitilan = sandikDagit({ chatJid: is.chat_jid, uyeler: (meta.participants || []).map((u) => u.id) })
    if (!dagitilan) throw new Error(t('Kasa deposu kapalı', 'The case depot is closed'))
    await sock.sendMessage(is.chat_jid, { text: kasaYagmuruMetni(dagitilan, displayName) })
    return t(`${dagitilan.length} kişiye kasa verildi`, `Cases given to ${dagitilan.length} people`)
  },

  // Susturma bot belleğinde de tutulduğu için (lib/mute.js, lib/uyeSustur.js) panel yazamaz, bot yazar (Faz 91).
  async sus(sock, is) {
    if (isMuted(is.chat_jid)) return t('Zaten susturulmuştu', 'It was already silenced')
    if (getGame(is.chat_jid)) endGame(is.chat_jid)
    await sock.sendMessage(is.chat_jid, { text: t('🤐 Yönetim beni susturdu. Tekrar konuşmam için bir admin `.konuş` yazsın.', '🤐 The admins muted me. A group admin can type `.unmute` to let me talk again.') })
    setMuted(is.chat_jid, true)
    return 'Bot susturuldu'
  },

  async konus(sock, is) {
    if (!isMuted(is.chat_jid)) return t('Zaten konuşuyordu', 'It was already talking')
    setMuted(is.chat_jid, false)
    await sock.sendMessage(is.chat_jid, { text: t('🗣️ Geri döndüm!', '🗣️ I\'m back!') })
    return t('Bot konuşuyor', 'The bot is talking')
  },

  // Üye susturma gruba duyurulmaz (`.sustur` gibi).
  async sustur(sock, is) {
    uyeSustur(is.chat_jid, is.veri.kisi, is.veri.dakika || 0)
    return is.veri.dakika ? t(`${is.veri.dakika} dakika susturuldu`, `Silenced for ${is.veri.dakika} minutes`) : t('Kaldırılana kadar susturuldu', 'Silenced until lifted')
  },

  async sustur_kaldir(sock, is) {
    uyeSerbest(is.chat_jid, is.veri.kisi)
    return t('Susturma kaldırıldı', 'Silence lifted')
  },

  // `.darbe <grup id>` ile aynıdır: yönetim sahibe geçer, grupta herkes etiketlenir, üyelere özelden yazılır.
  async darbe(sock, is) {
    if (darbeSuruyor(is.chat_jid)) throw new Error(t('Bu grupta darbe zaten sürüyor', 'A coup is already running in this group'))
    const metadata = await groupMetadata(sock, is.chat_jid)
    const sahip = sahipUyeKimligi(metadata)
    if (!sahip) throw new Error(t('Sahip grupta görünmüyor', 'The owner is not visible in the group'))
    const s = darbeBaslat({ chatJid: is.chat_jid, userJid: sahip })
    if (!s) throw new Error(t('Darbe başlatılamadı', 'The coup could not be started'))
    if (!(await darbeDuyur({ sock, chatJid: is.chat_jid, metadata, sahip, odul: s.odul }))) {
      throw new Error(t('Yönetim sahibe geçti ama duyuru gönderilemedi, ceza ve ödül işlenmeyecek', 'Control passed to the owner but the announcement could not be sent; penalties and rewards will not be applied'))
    }
    return t('Darbe başladı, sonuç 10 dakika sonra', 'The coup started, result in 10 minutes')
  },

  // `.reborn onay <grup id>` ile aynıdır: oylama başlar, 10 dakika sonra sonuç gruba yazılır (Faz 92).
  async reborn(sock, is) {
    if (rebornSuruyor(is.chat_jid)) throw new Error(t('Bu grupta oylama zaten sürüyor', 'A vote is already running in this group'))
    if (darbeSuruyor(is.chat_jid)) throw new Error(t('Bu grupta darbe sürüyor', 'A coup is running in this group'))
    const metadata = await groupMetadata(sock, is.chat_jid)
    const sahip = sahipUyeKimligi(metadata)
    if (!sahip) throw new Error(t('Sahip grupta görünmüyor', 'The owner is not visible in the group'))
    if (!(await rebornDuyur({ sock, chatJid: is.chat_jid, metadata, sahip }))) throw new Error(t('Grup duyurusu gönderilemedi, oylama başlamadı', 'The group announcement could not be sent, the vote did not start'))
    return t('Oylama başladı, sonuç 10 dakika sonra', 'The vote started, result in 10 minutes')
  },

  async reborn_iptal(sock, is) {
    if (!rebornIptal(is.chat_jid)) throw new Error(t('Süren oylama yok', 'No vote is running'))
    return 'Oylama iptal edildi'
  },
}

// Susturulmuş grupta da yapılanlar: konuşturmak, üye susturmak, darbe ve reborn (komutları da susturmayı dinlemez).
const SUSKUNDA_DA = new Set(['konus', 'sustur', 'sustur_kaldir', 'darbe', 'reborn', 'reborn_iptal'])

export async function yonetimTuru(sock) {
  // Bağlantı yokken iş alınmaz (gönderim düşer, iş boşuna hata olurdu) ve nabız yazılmaz: panel botu çevrimdışı görür.
  if (!sock?.user) return
  nabizYaz()
  botHesabiniTani(sock.user)
  for (let is = isAl(); is; is = isAl()) {
    try {
      if (isMuted(is.chat_jid) && !SUSKUNDA_DA.has(is.tur)) {
        isBitir(is.id, { tamam: false, sonuc: t('Grup .sus ile susturulmuş', 'The group is silenced with .mute') })
        continue
      }
      const sonuc = await ISLEYICILER[is.tur](sock, is)
      isBitir(is.id, { tamam: true, sonuc })
      logger.info({ id: is.id, tur: is.tur, chat: is.chat_jid }, t('Yönetim işi yapıldı', 'Admin job done'))
    } catch (err) {
      logger.error({ err, id: is.id, tur: is.tur }, t('Yönetim işi yapılamadı', 'Admin job failed'))
      isBitir(is.id, { tamam: false, sonuc: err?.message ?? t('Bilinmeyen hata', 'Unknown error') })
    }
  }
}

/** `index.js` bir kez çağırır; `sockAl` o anki soketi verir (yeniden bağlanınca soket değişir). */
export function yonetimDongusu(sockAl) {
  const kapanan = yarimIsleriKapat()
  if (kapanan) logger.warn({ kapanan }, t('Yarıda kalan yönetim işleri hata sayıldı', 'Interrupted admin jobs marked as failed'))
  let calisiyor = false
  setInterval(() => {
    if (calisiyor) return
    calisiyor = true
    yonetimTuru(sockAl())
      .catch((err) => logger.error({ err }, t('Yönetim turu başarısız', 'Admin cycle failed')))
      .finally(() => { calisiyor = false })
  }, TUR_MS)
}
