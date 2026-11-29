import { fnv1a } from '../lib/hash.js'
import { digitsOf, mentionOf, resolveTargets } from '../lib/target.js'
import { t } from '../lib/dil.js'

// Yüzdeye göre yorum; ilk eşleşen kazanır, bu yüzden yüksekten alçağa sıralı.
const YORUMLAR = [
  [90, t('💍 Bu iş bitmiş, düğün ne zaman?', '💍 It\'s a done deal, when is the wedding?')],
  [75, t('❤️‍🔥 Ciddi bir şeyler var burada.', '❤️‍🔥 Something serious is going on here.')],
  [55, t('🙂 Fena değil, biraz emek ister.', '🙂 Not bad, needs a little effort.')],
  [35, t('😅 Arkadaş kalın derim.', '😅 Better stay friends.')],
  [15, t('🧊 Buz gibi.', '🧊 Ice cold.')],
  [0, t('💀 Aynı gruba düşmeleri bile tesadüf.', '💀 Even being in the same group is a coincidence.')],
]

function yorumla(percent) {
  return YORUMLAR.find(([esik]) => percent >= esik)[1]
}

function bar(percent) {
  const dolu = Math.round(percent / 10)
  return '█'.repeat(dolu) + '░'.repeat(10 - dolu)
}

// Sonuç iki JID'e sabitlenir: sıra değişse de, bot yeniden başlasa da aynı
// çift hep aynı yüzdeyi alır. Bu yüzden Math.random() kullanılmaz.
export function uyumluluk(first, second) {
  const key = [digitsOf(first), digitsOf(second)].sort().join('|')
  return fnv1a(key) % 101
}

export default {
  name: 'ship',
  en: 'ship',
  aliases: ['uyum', 'eşleştir', 'eslestir', 'match'],
  description: t('İki kişi arasında uyumluluk yüzdesi hesaplar (hep aynı sonucu verir)', 'Calculates a compatibility percentage for two people (always the same result)'),
  usage: t('.ship @kişi1 @kişi2  —  tek kişi etiketlersen seninle eşleştirir', '.ship @person1 @person2  —  tag one person to match them with you'),
  details: t([
    '`.ship @a @b` → iki kişinin uyumu.',
    'Tek kişi etiketlersen seninle eşleştirir.',
    'Aynı çift için sonuç hep aynıdır; sıra fark etmez.',
  ], [
    '`.ship @a @b` → how well two people match.',
    'Tag one person to match them with you.',
    'The same pair always gets the same result; order does not matter.',
  ]),
  category: 'eğlence',
  ownerOnly: false,

  async execute({ sock, msg, from, args, parsed }) {
    const prefix = process.env.PREFIX || '.'
    const targets = resolveTargets(parsed, { args, limit: 2 })

    if (!targets.length) {
      await sock.sendMessage(
        from,
        { text: t(`Kimi kiminle eşleştireyim? \`${prefix}ship @kişi1 @kişi2\``, `Who should I match with whom? \`${prefix}ship @person1 @person2\``) },
        { quoted: msg },
      )
      return
    }

    // Tek hedef verildiyse ikinci taraf komutu yazan kişidir.
    const [first, second] = targets.length === 1 ? [parsed.sender, targets[0]] : targets

    if (digitsOf(first) === digitsOf(second)) {
      await sock.sendMessage(
        from,
        { text: t('Aynı kişiyi kendisiyle eşleştiremem, iki farklı kişi lazım.', 'I can\'t match someone with themselves, I need two different people.') },
        { quoted: msg },
      )
      return
    }

    const percent = uyumluluk(first, second)

    await sock.sendMessage(
      from,
      {
        text: [
          `💘 ${mentionOf(first)} ❤️ ${mentionOf(second)}`,
          `${bar(percent)} %${percent}`,
          yorumla(percent),
        ].join('\n'),
        mentions: [first, second],
      },
      { quoted: msg },
    )
  },
}
