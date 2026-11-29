import { fetchAvatar, mentionOf, resolveTargets } from '../lib/target.js'
import { t } from '../lib/dil.js'

export default {
  name: 'pp',
  aliases: ['profilfoto', 'avatar'],
  en: 'pfp',
  description: t('Hedefin profil fotoğrafını getirir', 'Fetches the target\'s profile picture'),
  usage: t('.pp @kişi  —  bir mesajı yanıtlayarak .pp  —  hedefsiz .pp kendi fotoğrafını getirir', '.pfp @someone  —  reply to a message with .pfp  —  .pfp alone fetches your own'),
  category: 'grup',
  ownerOnly: false,

  async execute({ sock, msg, from, args, parsed }) {
    const [jid] = resolveTargets(parsed, { args, limit: 1, includeSender: true })

    const avatar = await fetchAvatar(sock, jid)

    // fetchAvatar hatayı yutmaz, loglar; kullanıcıya sebebi ayırt etmeden söylemek
    // yeterli: fotoğraf yoksa da gizliyse de sonuç aynı.
    if (!avatar) {
      await sock.sendMessage(
        from,
        {
          text: t(`${mentionOf(jid)} için profil fotoğrafı alınamadı: ya fotoğraf yok ` +
            'ya da gizlilik ayarı kapatıyor.', `Could not get ${mentionOf(jid)}'s profile picture: either there is none ` +
            'or their privacy settings hide it.'),
          mentions: [jid],
        },
        { quoted: msg },
      )
      return
    }

    await sock.sendMessage(
      from,
      { image: avatar, caption: `🖼️ ${mentionOf(jid)}`, mentions: [jid] },
      { quoted: msg },
    )
  },
}
