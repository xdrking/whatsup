// Panelde büyük tutarların okunuşu (Faz 127, bot sahibinin isteği): WhatsApp'taki gibi 1 milyar ve üstü
// tutarın yanına "16,5 kentilyon" yazılır. Sayfalar tek tek değişmesin diye gönderilen HTML'in metnine
// sunucuda eklenir (panel/sunucu.js:gonder); sayılar zaten `h` ile kaçırılmış metindir.
import { EN } from '../lib/dil.js'
import { okunus } from '../lib/sayi.js'

const AYRILMIS_SAYI = EN ? /(?<![\d.,])-?\d{1,3}(?:,\d{3})+(?![\d]|[.,]\d)( (?:XP|coins?|Suly)\b)?/g : /(?<![\d.,])-?\d{1,3}(?:\.\d{3})+(?![\d]|[.,]\d)( (?:XP|coin|Suly)\b)?/g
// İçinde HTML öğesi yazılamayan ya da metni betiğin okuduğu yerler atlanır.
const ATLANAN = new Set(['script', 'style', 'textarea', 'title', 'option', 'svg', 'head'])

/** HTML'in görünen metnindeki büyük tutarların arkasına `<span class="okunus">` ekler. */
export function okunusHtml(html) {
  if (typeof html !== 'string' || !html) return html
  const parcalar = html.split(/(<[^>]*>)/)
  const yigin = []
  for (let i = 0; i < parcalar.length; i++) {
    const p = parcalar[i]
    if (p.startsWith('<')) {
      const m = /^<(\/?)([a-zA-Z][\w-]*)/.exec(p)
      if (!m) continue
      const ad = m[2].toLowerCase()
      if (!ATLANAN.has(ad)) continue
      if (m[1]) {
        const yer = yigin.lastIndexOf(ad)
        if (yer >= 0) yigin.splice(yer)
      } else if (!p.endsWith('/>')) yigin.push(ad)
      continue
    }
    if (yigin.length || !p) continue
    parcalar[i] = p.replace(AYRILMIS_SAYI, (tum, birim = '') => {
      const sayi = tum.slice(0, tum.length - birim.length)
      const o = okunus(Number(sayi.replace(/[.,]/g, '')))
      // <wbr>: dar ekranda uzun tutar rakamın ortasından değil, binlik ayırıcıdan bölünsün. Birim okunuştan önce kalır.
      return o ? `${sayi.replace(/[.,]/g, '$&<wbr>')}${birim}<span class="okunus">${o}</span>` : tum
    })
  }
  return parcalar.join('')
}
