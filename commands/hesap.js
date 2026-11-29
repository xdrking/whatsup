import { CalcError, calculate } from '../lib/calc.js'
import { t, YEREL } from '../lib/dil.js'

const MAX_UZUNLUK = 100

const sayi = new Intl.NumberFormat(YEREL, { maximumFractionDigits: 10 })

export default {
  name: 'hesap',
  en: 'calc',
  aliases: ['hesapla', 'math'],
  description: t('Dört işlem, üs, mod ve parantezli hesap yapar', 'Calculates with + - * /, powers, modulo and parentheses'),
  usage: t('.hesap (12 + 3) * 4 / 2', '.calc (12 + 3) * 4 / 2'),
  details: t([
    'İşlemler: `+ - * / % ^` ve parantez. `×`, `x`, `÷`, `:` de olur.',
    'Ondalık için virgül ya da nokta: `.hesap 3,5 * 2`',
    'Örnekler: `.hesap 2^10`  •  `.hesap (120 - 20) / 4`  •  `.hesap 17 % 5`',
  ], [
    'Operators: `+ - * / % ^` and parentheses. `×`, `x`, `÷`, `:` work too.',
    'Decimals with a dot or comma: `.calc 3.5 * 2`',
    'Examples: `.calc 2^10`  •  `.calc (120 - 20) / 4`  •  `.calc 17 % 5`',
  ]),
  category: 'araç',
  ownerOnly: false,

  async execute({ sock, msg, from, text }) {
    const ifade = text.trim()

    if (!ifade || ifade.length > MAX_UZUNLUK) {
      await sock.sendMessage(
        from,
        { text: t(`🧮 Kullanım: \`.hesap 12 * (3 + 4)\` (en fazla ${MAX_UZUNLUK} karakter)`, `🧮 Usage: \`.calc 12 * (3 + 4)\` (at most ${MAX_UZUNLUK} characters)`) },
        { quoted: msg },
      )
      return
    }

    let sonuc
    try {
      sonuc = calculate(ifade)
    } catch (err) {
      // Hatalı ifade kullanıcı hatasıdır, teknik hata değil: yalnızca sebebi yazılır.
      if (!(err instanceof CalcError)) throw err
      await sock.sendMessage(from, { text: t(`🧮 Hesaplayamadım: ${err.message}.`, `🧮 Could not calculate: ${err.message}.`) }, { quoted: msg })
      return
    }

    await sock.sendMessage(from, { text: `🧮 ${ifade} = *${sayi.format(sonuc)}*` }, { quoted: msg })
  },
}
