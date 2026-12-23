import { sansliMi } from '../lib/sahipSans.js'
import { binlik } from '../lib/sayi.js'
import { requireGroup } from '../lib/group.js'
import {
  argumanlariAyir, CRASH_DONUS, CRASH_EN_AZ, CRASH_EN_COK, crashHedefCoz, crashUc, kumarOyna, MIN_BAHIS, MIN_KUMAR_BAKIYESI,
  SAHIP_CRASH_ARALIK, SAHIP_CRASH_TABAN, sansliCevir, varlikAyir } from '../lib/kumar.js'
import { REBORN_CRASH_SANSI } from '../lib/reborn.js'
import { kumarOyunSayisi, rebornSansiVar } from '../lib/stats.js'
import { t } from '../lib/dil.js'

/** Roketin yolu: patlama noktasına kadar birkaç ara çarpan. */
function ucus(nokta, hedef) {
  const duraklar = [1, 1.5, 2, 3, 5, 10, 25, 50, 100, 250, 500, 1000].filter((x) => x < Math.min(nokta, hedef))
  return [...duraklar.slice(-4).map((x) => `${x}x`), nokta >= hedef ? `✅ ${hedef}x` : `💥 ${nokta}x`].join(' → ')
}

export default {
  name: 'crash',
  en: 'crash',
  aliases: [],
  description: t('Roket hedef çarpana varmadan patlamazsa kazanırsın', 'You win if the rocket reaches your target multiplier before it crashes'),
  usage: t('.crash <miktar|hepsi|yarısı> <hedef çarpan>', '.crash <amount|all|half> <target multiplier>'),
  details: t([
    '🚀 *Nasıl oynanır*',
    '1. `.crash <miktar> <hedef>` yaz. Hedef, roketin varmasını beklediğin çarpandır.',
    '2. Roket 1x\'ten kalkar, çarpan yükselir ve rastgele bir noktada patlar.',
    '3. Patlamadan hedefe varırsa bahsinin hedef katını alırsın, varamazsa bahis yanar.',
    'Tek mesajlık oyun: canlı "şimdi çek" yok, hedef otomatik çekimdir. Grupça canlısı `.roket`.',
    '📊 *Tutma şansı* (hedef büyüdükçe kazanç artar, şans düşer)',
    [1.5, 2, 5, 10, 100].map((h) => `${h}x → %${Math.round(CRASH_DONUS * 1000 / h) / 10}`).join('  •  '),
    '📝 *Örnek*: `.crash 1000 2` → roket 3.4x\'te patlarsa 2.000 XP alırsın, 1.7x\'te patlarsa 1.000 XP gider.',
    `Hedef ${CRASH_EN_AZ}x-${binlik(CRASH_EN_COK)}x, ondalık \`2.5\` ya da \`2,5\` yazılır. Önce miktar, sonra hedef.`,
    `En az ${MIN_BAHIS} XP basılır, cüzdanda en az ${MIN_KUMAR_BAKIYESI} XP olmalı.`,
    '🪙 Coin ya da mülkle de oynanır: `.crash 5 coin 2`, `.crash otel 1.5`. Mülk kaybedilirse bota geçer, kazanılırsa mülk kalır, kazanç coin olarak gelir.',
  ], [
    '🚀 *How to play*',
    '1. Type `.crash <amount> <target>`. The target is the multiplier you expect the rocket to reach.',
    '2. The rocket starts at 1x, the multiplier climbs and it explodes at a random point.',
    '3. If it reaches your target first you get your bet times the target, otherwise the bet is lost.',
    'One-message game: there is no live "cash out", the target is your automatic cash out. The live group version is `.rocket`.',
    '📊 *Chance to hit* (higher targets pay more but hit less often)',
    [1.5, 2, 5, 10, 100].map((h) => `${h}x → ${Math.round(CRASH_DONUS * 1000 / h) / 10}%`).join('  •  '),
    '📝 *Example*: `.crash 1000 2` → if it explodes at 3.4x you get 2,000 XP, at 1.7x you lose 1,000 XP.',
    `Target ${CRASH_EN_AZ}x-${binlik(CRASH_EN_COK)}x, decimals as \`2.5\`. Amount first, then the target.`,
    `Minimum bet ${MIN_BAHIS} XP, and you need at least ${MIN_KUMAR_BAKIYESI} XP in your wallet.`,
    '🪙 You can also bet coins or property: `.crash 5 coins 2`, `.crash hotel 1.5`. A lost property goes to the house; if you win you keep it and the winnings come as coins.',
  ]),
  category: 'kumar',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    const { varlik, kalan } = varlikAyir(args)
    const { miktar, secim } = varlik ? { miktar: null, secim: kalan[0] ?? null } : argumanlariAyir(args)
    const hedef = crashHedefCoz(secim)
    if (!hedef) {
      await sock.sendMessage(
        from,
        { text: t(`🚀 Hedef çarpanı yaz (${CRASH_EN_AZ}-${CRASH_EN_COK}). Örnek: \`.crash 1000 2.5\``, `🚀 Type the target multiplier (${CRASH_EN_AZ}-${CRASH_EN_COK}). Example: \`.crash 1000 2.5\``) },
        { quoted: msg },
      )
      return
    }

    const sahipTuru = sansliMi(sender, parsed.senderPn) && (kumarOyunSayisi(from, sender, 'crash') + 1) % SAHIP_CRASH_ARALIK === 0

    const cevir = () => crashUc(hedef, undefined, sahipTuru ? SAHIP_CRASH_TABAN : 0)

    await kumarOyna({
      oyun: 'crash',
      sock, msg, from, sender,
      sahip: sansliMi(sender, parsed.senderPn),
      miktarArg: miktar,
      varlik,
      // Reborn'dan sonraki gizli şans: mesajda görünmez (lib/reborn.js).
      cevir: rebornSansiVar(from) ? sansliCevir(cevir, REBORN_CRASH_SANSI) : cevir,
      anlat: (s) => [
        `🚀 *CRASH*  •  ${t('hedef', 'target')} ${s.hedef}x`,
        '',
        ucus(s.nokta, s.hedef),
        '',
        s.carpan ? t(`Roket ${s.hedef}x'i geçti, ${s.nokta}x'te patladı.`, `The rocket passed ${s.hedef}x and exploded at ${s.nokta}x.`) : t(`Roket ${s.nokta}x'te patladı.`, `The rocket exploded at ${s.nokta}x.`),
      ],
    })
  },
}
