// Sisli Liman (Faz 107, Faz 134'te genişledi): panelde oynanan gizli rol oyunu. Kurallar saftır, rastgelelik
// dışarıdan verilir; durum ve zamanlayıcılar panel/liman.js'tedir. Tema ve roller özgündür: tür (gizli rol,
// gece eylemi, gündüz yargılaması) ilham alındı, hiçbir oyunun adı, rolü ya da görseli kopyalanmadı.
import { randomInt } from 'node:crypto'
import { t } from './dil.js'

export const MIN_OYUNCU = 4
export const MAX_OYUNCU = 15

// Takımlar: 'liman' (halk), 'kacakci', tek başına oynayan 'meczup', 'korsan', 'yolcu'.
// gece: eylem türü. hedef: 'baska' (kendisi hariç), 'kendi' (yalnızca kendisi), 'herkes'.
export const ROLLER = {
  bekci: { emoji: '🔦', ad: t('Fener Bekçisi', 'Lighthouse Keeper'), takim: 'liman', gece: 'bak', hedef: 'baska',
    aciklama: t('Gece fenerini birine çevirirsin: elinde kaçak mal ya da kan izi varsa "şüpheli" görünür. Reis temiz görünür, kalpazanın damgaladığı şüpheli.', 'At night you shine your light on someone: contraband or blood makes them "suspicious". The Boss looks clean; anyone the Forger framed looks suspicious.') },
  hekim: { emoji: '⚕️', ad: t('Gemi Hekimi', 'Ship Doctor'), takim: 'liman', gece: 'koru', hedef: 'herkes',
    aciklama: t('Gece birini korursun, o gece saldırıya uğrarsa kurtulur. Kendini yalnızca bir kez koruyabilirsin.', 'At night you guard someone; if they are attacked they survive. You can guard yourself only once.') },
  muhafiz: { emoji: '🛡️', ad: t('Liman Muhafızı', 'Harbor Guard'), takim: 'liman', gece: 'nobet', hedef: 'baska',
    aciklama: t('Gece birinin kapısında nöbet tutarsın. Ona saldıran olursa saldırganla boğuşur, ikiniz de ölürsünüz.', 'At night you stand guard at someone\'s door. If anyone attacks them, you fight the attacker and you both die.') },
  gumrukcu: { emoji: '📋', ad: t('Gümrük Memuru', 'Customs Officer'), takim: 'liman', gece: 'izle', hedef: 'baska',
    aciklama: t('Gece birini izlersin, o gece kimin evine gittiğini öğrenirsin.', 'At night you tail someone and learn whose house they visited.') },
  meyhaneci: { emoji: '🍺', ad: t('Meyhaneci', 'Tavern Keeper'), takim: 'liman', gece: 'oyala', hedef: 'baska',
    aciklama: t('Gece birini meyhanede oyalarsın, o gece eylemini yapamaz.', 'At night you keep someone busy at the tavern; they cannot act that night.') },
  zipkinci: { emoji: '🔱', ad: t('Zıpkıncı', 'Harpooner'), takim: 'liman', gece: 'zipkin', hedef: 'baska',
    aciklama: t('İki zıpkının var, ikinci geceden itibaren birini vurabilirsin. Masumu vurursan vicdan azabından ölürsün.', 'You have two harpoons and may strike someone from the second night on. Hit an innocent and guilt kills you.') },
  kaptan: { emoji: '⚓', ad: t('Kaptan', 'Captain'), takim: 'liman', gece: null,
    aciklama: t('Gündüz bir kez kimliğini açıklayabilirsin; o andan sonra oyun 3 sayılır, ama herkes seni tanır.', 'Once, by day, you can reveal yourself; from then on your vote counts as 3, but everyone knows you.') },
  telsizci: { emoji: '📻', ad: t('Telsizci', 'Radio Operator'), takim: 'liman', gece: null,
    aciklama: t('Ölülerin konuşmalarını duyarsın. Gece telsizden onlara adsız yazabilirsin.', 'You hear the dead. At night you can write to them anonymously over the radio.') },
  halk: { emoji: '🧺', ad: t('Liman Halkı', 'Dockworker'), takim: 'liman', gece: null,
    aciklama: t('Gücün sesin ve oyun. Gündüz konuşup kaçakçıları bulun ve asın.', 'Your power is your voice and your vote. Talk by day, find the smugglers and hang them.') },
  reis: { emoji: '🎩', ad: t('Reis', 'Boss'), takim: 'kacakci', gece: 'oldur', hedef: 'baska',
    aciklama: t('Kaçakçıların başısın. Gece hedef seçersin, oyun iki sayılır. Fener seni temiz gösterir.', 'You lead the smugglers. At night you pick the target and your vote counts twice. The lighthouse shows you as clean.') },
  kacakci: { emoji: '🗡️', ad: t('Kaçakçı', 'Smuggler'), takim: 'kacakci', gece: 'oldur', hedef: 'baska',
    aciklama: t('Gece öteki kaçakçılarla anlaşıp birini sise gömersiniz. Limanı ele geçirin.', 'At night you and the other smugglers pick someone to vanish into the fog. Take over the harbor.') },
  santajci: { emoji: '🤐', ad: t('Şantajcı', 'Blackmailer'), takim: 'kacakci', gece: 'sustur', hedef: 'baska',
    aciklama: t('Gece birinin sırrını ele geçirirsin: ertesi gün konuşamaz ve oy veremez.', 'At night you dig up someone\'s secret: the next day they cannot talk or vote.') },
  kalpazan: { emoji: '🖋️', ad: t('Kalpazan', 'Forger'), takim: 'kacakci', gece: 'damga', hedef: 'baska',
    aciklama: t('Gece birinin evine kaçak mal saklarsın: o gece fener ona bakarsa şüpheli görür.', 'At night you plant contraband on someone: if the lighthouse checks them that night they look suspicious.') },
  meczup: { emoji: '🎭', ad: t('Meczup', 'Drifter'), takim: 'meczup', gece: null,
    aciklama: t('Kimsenin tarafında değilsin. Gündüz yargılanıp asılırsan sen kazanırsın.', 'You are on nobody\'s side. If the town tries and hangs you, you win.') },
  korsan: { emoji: '🏴‍☠️', ad: t('Korsan', 'Pirate'), takim: 'korsan', gece: 'yagma', hedef: 'baska',
    aciklama: t('Tek başınasın. Her gece birini öldürürsün. Kaçakçılar ölüp limanda en çok bir kişi kalınca kazanırsın.', 'You work alone and kill someone every night. You win when the smugglers are gone and at most one other person is left.') },
  yolcu: { emoji: '🧳', ad: t('Kaçak Yolcu', 'Stowaway'), takim: 'yolcu', gece: 'yelek', hedef: 'kendi',
    aciklama: t('Kimin kazandığı umurunda değil, sonuna kadar hayatta kal. İki can yeleğin var, gece giyersen saldırıdan kurtulursun.', 'You do not care who wins; just survive to the end. You have two life vests; wear one at night to survive an attack.') },
}

export const rolAdi = (rol) => `${ROLLER[rol].emoji} ${ROLLER[rol].ad}`
export const takimi = (rol) => ROLLER[rol].takim
export const kotuMu = (rol) => takimi(rol) === 'kacakci'
// Gece öldürme oyuna katılanlar; destek rolleri katil kalmayınca kaçakçıya terfi eder.
export const katilMi = (rol) => rol === 'kacakci' || rol === 'reis'
// Fenerde şüpheli görünenler (kalpazanın damgası ayrıca).
export const supheliMi = (rol) => (kotuMu(rol) && rol !== 'reis') || rol === 'korsan'

export const ZIPKIN = 2
export const YELEK = 2

/** Oyuncu sayısına göre roller. Önce takımlar ve özel roller, kalan yer liman halkıdır. */
export function rolListesi(n, rnd = randomInt) {
  const destek = rnd(2) ? 'santajci' : 'kalpazan'
  const kotu = n >= 11 ? ['reis', 'kacakci', destek] : n >= 9 ? ['reis', destek] : n >= 7 ? ['kacakci', destek] : ['kacakci']
  const tarafsiz = [n >= 7 && 'meczup', n >= 9 && 'yolcu', n >= 13 && 'korsan'].filter(Boolean)
  const ozel = [
    ['bekci', 4], ['hekim', 4], ['gumrukcu', 6], ['meyhaneci', 7], ['muhafiz', 9], ['zipkinci', 10], ['kaptan', 12], ['telsizci', 14],
  ].filter(([, esik]) => n >= esik).map(([r]) => r)
  const roller = [...kotu, ...tarafsiz, ...ozel]
  // Sayı aşılırsa son eklenen liman rolleri düşer: kötüler ve tarafsızlar dengenin parçasıdır.
  while (roller.length > n) roller.pop()
  while (roller.length < n) roller.push('halk')
  return roller
}

/** Rolleri karıştırır (Fisher-Yates). */
export function rolDagit(n, rnd = randomInt) {
  const roller = rolListesi(n, rnd)
  for (let i = roller.length - 1; i > 0; i -= 1) {
    const j = rnd(i + 1)
    ;[roller[i], roller[j]] = [roller[j], roller[i]]
  }
  return roller
}

/** Oy sayımı: { hedef: ağırlıklı adet }. 'pas' de sayılır. */
export function oySay(oylar, agirlik = () => 1) {
  const sayim = {}
  for (const [kim, hedef] of oylar) sayim[hedef] = (sayim[hedef] ?? 0) + agirlik(kim)
  return sayim
}

/**
 * Gündüz: tek başına en çok oyu alan yargılanır. Beraberlikte ya da pas en çoksa kimse yargılanmaz:
 * rastgele seçmek masumu zarla öldürmek olurdu.
 * @returns {string | null}
 */
export function gunduzKarari(oylar, agirlik) {
  const sayim = Object.entries(oySay(oylar, agirlik)).sort((a, b) => b[1] - a[1])
  if (!sayim.length) return null
  if (sayim.length > 1 && sayim[0][1] === sayim[1][1]) return null
  return sayim[0][0] === 'pas' ? null : sayim[0][0]
}

/** Yargı: "asılsın" oyları "bırakılsın"dan fazlaysa asılır. Eşitlikte bırakılır. */
export function yargiKarari(oylar, agirlik) {
  const s = oySay(oylar, agirlik)
  return (s.suclu ?? 0) > (s.masum ?? 0)
}

/**
 * Gece çözümü. Sıra: meyhaneci oyalar → kalpazan damgalar, şantajcı susturur → korumalar → saldırılar
 * → fener ve gümrük. Bütün eylemler aynı anda olur: gece ölen de o gecenin eylemini yapmış sayılır.
 * @param {{ oyuncular: {jid:string, ad:string, rol:string, canli:boolean}[], eylemler: Map<string, {hedef:string}>, gun: number }} girdi
 * @returns {{ olenler: {jid:string, sebep:string}[], notlar: Map<string, string[]>, susturulan: Set<string>,
 *   duyurular: string[], harcanan: Map<string, string> }}
 */
export function geceCoz({ oyuncular, eylemler, gun }, rnd = randomInt) {
  const bul = new Map(oyuncular.map((o) => [o.jid, o]))
  const canli = (jid) => bul.get(jid)?.canli
  const notlar = new Map()
  const not = (jid, metin) => { if (!notlar.has(jid)) notlar.set(jid, []); notlar.get(jid).push(metin) }
  const ad = (jid) => bul.get(jid)?.ad ?? '?'
  const harcanan = new Map()

  // Geçerli eylemler: canlı oyuncu, canlı hedef, kendi rolünün eylemi.
  const eylem = new Map()
  for (const [jid, e] of eylemler) {
    const o = bul.get(jid)
    if (!o?.canli || !ROLLER[o.rol]?.gece || !canli(e.hedef)) continue
    eylem.set(jid, e.hedef)
  }

  // 1. Meyhaneci: oyalanan kişinin eylemi düşer.
  for (const [jid, hedef] of [...eylem]) {
    if (bul.get(jid).rol !== 'meyhaneci' || !eylem.has(jid)) continue
    if (eylem.has(hedef) && hedef !== jid) {
      eylem.delete(hedef)
      not(hedef, t(`🍺 ${gun}. gece: meyhanede oyalandın, eylemini yapamadın.`, `🍺 Night ${gun}: you were kept busy at the tavern and could not act.`))
    }
  }

  const tur = (jid) => ROLLER[bul.get(jid).rol].gece
  const ile = (ad_) => [...eylem].filter(([jid]) => tur(jid) === ad_)

  // 2. Damga ve şantaj.
  const damgali = new Set(ile('damga').map(([, h]) => h))
  const susturulan = new Set(ile('sustur').map(([, h]) => h))
  for (const h of susturulan) not(h, t(`🤐 ${gun}. gece: biri sırrını ele geçirdi. Bugün konuşamaz ve oy veremezsin.`, `🤐 Night ${gun}: someone has your secret. Today you cannot talk or vote.`))

  // 3. Korumalar.
  const korunan = new Map()
  for (const [jid, h] of ile('koru')) korunan.set(h, jid)
  const nobet = new Map()
  for (const [jid, h] of ile('nobet')) nobet.set(h, jid)
  const yelekli = new Set()
  for (const [jid] of ile('yelek')) {
    yelekli.add(jid)
    harcanan.set(jid, 'yelek')
  }

  // 4. Saldırılar: kaçakçı oyu (reis iki sayılır), korsan, zıpkın.
  const saldirilar = []
  const kacakciOy = new Map(ile('oldur'))
  if (kacakciOy.size) {
    const sayim = oySay(kacakciOy, (k) => (bul.get(k).rol === 'reis' ? 2 : 1))
    const enCok = Math.max(...Object.values(sayim))
    const adaylar = Object.keys(sayim).filter((h) => sayim[h] === enCok)
    const hedef = adaylar[rnd(adaylar.length)]
    const oyVerenler = [...kacakciOy].filter(([, h]) => h === hedef).map(([k]) => k)
    // Kapıya giden: reis emir verir, kaçakçı varsa o gider.
    const gelen = oyVerenler.find((k) => bul.get(k).rol !== 'reis') ?? oyVerenler[0]
    saldirilar.push({ hedef, saldiran: gelen, tur: 'kacakci' })
  }
  for (const [jid, h] of ile('yagma')) saldirilar.push({ hedef: h, saldiran: jid, tur: 'korsan' })
  for (const [jid, h] of ile('zipkin')) {
    saldirilar.push({ hedef: h, saldiran: jid, tur: 'zipkin' })
    harcanan.set(jid, 'zipkin')
  }

  const olenler = []
  const olu = new Set()
  const oldur = (jid, sebep) => {
    if (olu.has(jid)) return
    olu.add(jid)
    olenler.push({ jid, sebep })
  }
  const duyurular = []
  const nobetciKullandi = new Set()
  for (const s of saldirilar) {
    const muhafiz = nobet.get(s.hedef)
    if (muhafiz && !nobetciKullandi.has(muhafiz) && muhafiz !== s.saldiran) {
      nobetciKullandi.add(muhafiz)
      oldur(muhafiz, t(`${gun}. gece nöbette öldü`, `died on guard on night ${gun}`))
      oldur(s.saldiran, t(`${gun}. gece muhafızla boğuşurken öldü`, `died fighting a guard on night ${gun}`))
      duyurular.push(t('🛡️ Gece bir kapının önünde boğuşma oldu.', '🛡️ There was a fight at someone\'s door last night.'))
      not(s.hedef, t(`🛡️ ${gun}. gece: biri sana saldırdı ama kapındaki muhafız seni kurtardı.`, `🛡️ Night ${gun}: someone attacked you but the guard at your door saved you.`))
      continue
    }
    if (korunan.has(s.hedef) || yelekli.has(s.hedef)) {
      if (korunan.has(s.hedef)) not(korunan.get(s.hedef), t(`⚕️ ${gun}. gece: koruduğun ${ad(s.hedef)} saldırıya uğradı, kurtardın.`, `⚕️ Night ${gun}: ${ad(s.hedef)}, whom you guarded, was attacked and you saved them.`))
      not(s.hedef, t(`💫 ${gun}. gece: biri sana saldırdı ama kurtuldun.`, `💫 Night ${gun}: someone attacked you but you survived.`))
      duyurular.push(t('⚕️ Gece birine saldırıldı ama kurtuldu.', '⚕️ Someone was attacked last night but survived.'))
      continue
    }
    const sebep = s.tur === 'korsan' ? t(`${gun}. gece korsan tarafından yağmalandı`, `plundered by a pirate on night ${gun}`)
      : s.tur === 'zipkin' ? t(`${gun}. gece zıpkınla vuruldu`, `harpooned on night ${gun}`)
        : t(`${gun}. gece sise karıştı`, `vanished in the fog on night ${gun}`)
    oldur(s.hedef, sebep)
    // Zıpkıncı masumu (liman ya da meczup, yolcu) vurursa vicdan azabından ölür.
    if (s.tur === 'zipkin') {
      const h = bul.get(s.hedef)
      if (!kotuMu(h.rol) && h.rol !== 'korsan') oldur(s.saldiran, t(`${gun}. gece vicdan azabından öldü`, `died of guilt on night ${gun}`))
    }
  }

  // 5. Fener ve gümrük.
  for (const [jid, h] of ile('bak')) {
    const hd = bul.get(h)
    not(jid, supheliMi(hd.rol) || damgali.has(h)
      ? t(`🔦 ${gun}. gece: ${hd.ad} ŞÜPHELİ! Elinde kaçak mal ya da kan izi var.`, `🔦 Night ${gun}: ${hd.ad} is SUSPICIOUS! Contraband or blood on their hands.`)
      : t(`🔦 ${gun}. gece: ${hd.ad} temiz görünüyor.`, `🔦 Night ${gun}: ${hd.ad} looks clean.`))
  }
  for (const [jid, h] of ile('izle')) {
    const gitti = eylem.get(h)
    not(jid, gitti && gitti !== h
      ? t(`📋 ${gun}. gece: ${ad(h)}, ${ad(gitti)} adlı kişinin evine gitti.`, `📋 Night ${gun}: ${ad(h)} visited ${ad(gitti)}.`)
      : t(`📋 ${gun}. gece: ${ad(h)} evinden çıkmadı.`, `📋 Night ${gun}: ${ad(h)} stayed home.`))
  }

  return { olenler, notlar, susturulan, duyurular, harcanan }
}

/**
 * Kazanan: 'liman', 'kacakci', 'korsan', kimse kalmadıysa 'yok', sürüyorsa null.
 * Tarafsızlar (meczup, yolcu) sayıya girer: kaçakçıların önünde birer kişidir.
 */
export function kazanan(oyuncular) {
  const canli = oyuncular.filter((o) => o.canli)
  if (!canli.length) return 'yok'
  const kotu = canli.filter((o) => kotuMu(o.rol)).length
  const korsan = canli.filter((o) => o.rol === 'korsan').length
  if (!kotu && !korsan) return 'liman'
  if (!korsan && kotu >= canli.length - kotu) return 'kacakci'
  if (!kotu && korsan && canli.length <= 2) return 'korsan'
  return null
}

/** Ödül tabanı (oyunOdulu'na verilir, kurla büyür). */
export const ODUL = { liman: 120, kacakci: 200, meczup: 250, korsan: 300, yolcu: 150 }
