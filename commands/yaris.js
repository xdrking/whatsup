import { requireGroup } from '../lib/group.js'
import { argumanlariAyir, kumarEngeli, MIN_BAHIS, MIN_KUMAR_BAKIYESI, miktarCoz } from '../lib/kumar.js'
import { getStats, kumarYasagi } from '../lib/stats.js'
import { ATLAR, atOrani, BAHIS_SURESI_MS, bahisYap, yarisDurumu } from '../games/yaris.js'
import { t } from '../lib/dil.js'

export default {
  name: 'yarış',
  aliases: ['yaris', 'atyarışı', 'atyarisi', 'hipodrom'],
  en: 'race',
  description: t('At yarışı — herkes aynı koşuya bahis yapar', 'Horse race — everyone bets on the same race'),
  usage: t('.yarış <miktar|hepsi|yarısı> <at no>', '.race <amount|all|half> <horse no>'),
  details: t([
    '🏇 *Nasıl oynanır*',
    '1. `.yarış <miktar> <at no>` yaz. Açık yarış yoksa bu bahis yeni yarışı açar.',
    `2. ${BAHIS_SURESI_MS / 1000} sn boyunca gruptaki herkes aynı komutla kendi atına basar. Kişi başı bir bahis.`,
    '3. Süre dolunca atlar koşar. Kazanan ata basan herkes bahsinin oran katını alır, diğerleri bahsini kaybeder.',
    'Bahis komutla verilir, bota yanıt yazmak gerekmez.',
    '📊 *Atlar* (oran büyüdükçe kazanma şansı düşer)',
    ...ATLAR.map((at, i) => `${i + 1}. ${at.ad}  •  ${atOrani(at)}x  •  %${at.sans} şans`),
    '📝 *Örnek*: `.yarış 1000 4` → Tosun kazanırsa 8.000 XP alırsın, kaybederse 1.000 XP gider.',
    '`.yarış` tek başına atları ve açık yarışın bahislerini gösterir. `.oyunbitir` koşuyu hemen başlatır, iade yok.',
    `En az ${MIN_BAHIS} XP basılır, cüzdanda en az ${MIN_KUMAR_BAKIYESI} XP olmalı.`,
  ], [
    '🏇 *How to play*',
    '1. Type `.race <amount> <horse no>`. If no race is open, this bet opens a new one.',
    `2. For ${BAHIS_SURESI_MS / 1000} s everyone in the group backs their own horse with the same command. One bet per person.`,
    '3. When time is up the horses run. Everyone who backed the winner gets their bet times the odds, everyone else loses their bet.',
    'Bets are made with the command, no need to reply to the bot.',
    '📊 *Horses* (higher odds, lower chance to win)',
    ...ATLAR.map((at, i) => `${i + 1}. ${at.ad}  •  ${atOrani(at)}x  •  ${at.sans}% chance`),
    '📝 *Example*: `.race 1000 4` → if Tosun wins you get 8,000 XP, if it loses 1,000 XP is gone.',
    '`.race` alone shows the horses and the bets of the open race. `.endgame` starts the race right away, no refunds.',
    `The minimum bet is ${MIN_BAHIS} XP, you need at least ${MIN_KUMAR_BAKIYESI} XP in your wallet.`,
  ]),
  category: 'kumar',
  cooldown: 5,
  ownerOnly: false,

  async execute({ sock, msg, from, sender, args, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    const yaz = (text) => sock.sendMessage(from, { text }, { quoted: msg })
    if (!args.length) return sock.sendMessage(from, yarisDurumu(from), { quoted: msg })

    const { miktar, secim } = argumanlariAyir(args)
    const no = /^\d$/.test(secim ?? '') ? Number(secim) : 0
    if (no < 1 || no > ATLAR.length) return yaz(t(`🏇 At numarası yaz (1-${ATLAR.length}). Örnek: \`.yarış 1000 3\``, `🏇 Write a horse number (1-${ATLAR.length}). Example: \`.race 1000 3\``))

    const { xp } = getStats(from, sender)
    const engel = kumarEngeli(xp, kumarYasagi(from, sender))
    if (engel) return yaz(`🏇 ${engel}`)

    const cozum = miktarCoz(miktar, xp)
    if (cozum.hata) return yaz(`🏇 ${cozum.hata}`)

    await bahisYap({ sock, msg, from, sender, miktar: cozum.miktar, at: no - 1 })
  },
}
