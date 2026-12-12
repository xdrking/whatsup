// Sisli Liman sayfası (Faz 107). Bütün masa `#liman` bölümündedir: tarayıcı betiği (liman.js) onu
// durum değişince yerinde yeniler. Betik yoksa her form normal gönderilir, sayfa "Yenile" ile güncellenir.
import { h, kabuk } from './sayfalar.js'
import { yanMenu } from './oyunSayfalari.js'
import { MAX_OYUNCU, MIN_OYUNCU, ROLLER, rolAdi } from '../lib/liman.js'
import { MESAJ_AZAMI } from './liman.js'
import { t, YEREL } from '../lib/dil.js'

const sayi = new Intl.NumberFormat(YEREL)
const saatBicim = new Intl.DateTimeFormat(YEREL, { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' })

const FAZ = {
  lobi: t('Lobi', 'Lobby'), gece: t('Gece', 'Night'), gunduz: t('Gündüz', 'Day'), bitti: t('Bitti', 'Over'),
}
const EYLEM = {
  oldur: t('🗡️ Hedef al', '🗡️ Target'), bak: t('🔦 Fener çevir', '🔦 Shine light'), koru: t('⚕️ Koru', '⚕️ Guard'),
}

const form = (chat, islem, icerik, sinif = '') => h`<form method="post" action="/oyun/liman" class="liman-form ${sinif}" data-liman>
<input type="hidden" name="grup" value="${chat}"><input type="hidden" name="islem" value="${islem}">${icerik}</form>`

const dugme = (chat, islem, etiket, { hedef = '', sinif = '', kapali = false } = {}) =>
  form(chat, islem, h`${hedef ? h`<input type="hidden" name="hedef" value="${hedef}">` : ''}<button class="${sinif}"${kapali ? h` disabled` : ''}>${etiket}</button>`, 'satir-ici')

function kurallar() {
  return h`<details class="liman-kural"><summary>${t('📜 Nasıl oynanır?', '📜 How to play')}</summary>
<p>${t(`Masayı biri kurar, en az ${MIN_OYUNCU}, en çok ${MAX_OYUNCU} kişi oturur, kuran başlatır. Herkese gizli bir rol düşer.`, `Someone opens a table, ${MIN_OYUNCU} to ${MAX_OYUNCU} players sit down and the opener starts. Everyone gets a secret role.`)}</p>
<p>${t('🌙 Gece genel sohbet kapanır. Rolü olanlar eylemini seçer, kaçakçılar kendi kanalında konuşur.', '🌙 At night the public chat closes. Roles with a night action pick a target; smugglers talk in their own channel.')}</p>
<p>${t('☀️ Gündüz gecenin sonucu açıklanır, herkes konuşur ve oy verir. Tek başına en çok oyu alan asılır, rolü açılır.', '☀️ By day the night\'s outcome is revealed, everyone talks and votes. Whoever alone gets the most votes is hanged and their role is revealed.')}</p>
<ul>${Object.keys(ROLLER).map((r) => h`<li><strong>${rolAdi(r)}</strong> — ${ROLLER[r].aciklama}</li>`)}</ul>
<p>${t('Kazanan takım XP ödülü alır (ölüler dahil). Kaçakçı 4-6 kişide 1, 7-10\'da 2, 11+\'da 3; meczup 7 kişiden itibaren.', 'The winning team earns XP (the dead included). Smugglers: 1 for 4-6 players, 2 for 7-10, 3 for 11+; the drifter from 7 players.')}</p>
</details>`
}

function oyuncuKarti(chat, g, o) {
  const { masa, ben } = g
  const eylemTuru = ben && masa.durum === 'gece' && ben.canli ? ROLLER[ben.rol].gece : null
  let dugmeHtml = ''
  if (o.canli && eylemTuru) {
    const olur = !(eylemTuru === 'oldur' && o.rol === 'kacakci') && !(eylemTuru === 'bak' && o.ben) && !(eylemTuru === 'koru' && o.ben && ben.kendini)
    if (olur) dugmeHtml = dugme(chat, 'eylem', ben.eylem === o.jid ? h`✔ ${EYLEM[eylemTuru]}` : EYLEM[eylemTuru], { hedef: o.jid, sinif: ben.eylem === o.jid ? 'secili' : '' })
  } else if (o.canli && ben?.canli && masa.durum === 'gunduz' && !o.ben) {
    dugmeHtml = dugme(chat, 'oy', ben.oy === o.jid ? t('✔ Oyun burada', '✔ Your vote') : t('🗳️ Oy ver', '🗳️ Vote'), { hedef: o.jid, sinif: ben.oy === o.jid ? 'secili' : '' })
  }
  const rol = o.rol ? h`<span class="rol r-${o.rol}">${rolAdi(o.rol)}</span>` : h`<span class="rol gizli">❔</span>`
  return h`<li class="oyuncu${o.canli ? '' : ' olu'}${o.ben ? ' ben' : ''}" data-jid="${o.jid}" data-ad="${o.ad}" data-canli="${o.canli ? 1 : 0}" data-oy="${o.oy ?? 0}">
  <span class="ad">${o.canli ? '' : '💀 '}${o.ad}${o.ben ? t(' (sen)', ' (you)') : ''}${o.jid === masa.kuran && masa.durum === 'lobi' ? ' 👑' : ''}</span>
  ${masa.durum === 'lobi' ? '' : rol}
  ${!o.canli && o.sebep ? h`<small>${o.sebep}</small>` : ''}
  ${masa.durum === 'gunduz' && o.oy ? h`<span class="oy-sayi">🗳️ ${o.oy}</span>` : ''}
  ${masa.durum === 'bitti' && o.odul ? h`<span class="liman-odul">+${sayi.format(o.odul)} XP</span>` : ''}
  ${dugmeHtml}
</li>`
}

function rolKarti(g) {
  const { masa, ben } = g
  if (!ben?.rol || masa.durum === 'lobi') return ''
  const r = ROLLER[ben.rol]
  const ipucu = !ben.canli ? t('Öldün. Ölüler kanalında konuşabilir, oyunu izleyebilirsin.', 'You are dead. You can talk in the dead channel and watch.')
    : masa.durum === 'gece' && r.gece ? (ben.eylem ? t('Seçimin kaydedildi, istersen değiştir.', 'Your choice is saved, you can change it.') : t('Aşağıdan hedefini seç.', 'Pick your target below.'))
      : masa.durum === 'gunduz' ? (ben.oy ? t('Oyun kaydedildi, değiştirebilirsin.', 'Your vote is saved, you can change it.') : t('Konuş ve oy ver.', 'Talk and vote.')) : ''
  return h`<section class="rol-kart r-${ben.rol}${ben.canli ? '' : ' olu'}">
  <div class="rol-emoji" aria-hidden="true">${r.emoji}</div>
  <div><small>${t('Rolün', 'Your role')}</small><strong>${r.ad}</strong><p>${r.aciklama}</p>
  ${ipucu ? h`<p class="ipucu">${ipucu}</p>` : ''}
  ${ben.notlar.length ? h`<ul class="notlar">${ben.notlar.map((n) => h`<li>${n}</li>`)}</ul>` : ''}</div>
</section>`
}

function sohbet(chat, g) {
  const { masa, ben } = g
  const kanalAdi = { genel: '', kacakci: t('🗡️ kaçakçı', '🗡️ smugglers'), olu: t('💀 ölüler', '💀 dead') }
  const yazilabilir = masa.yazilabilir
  const yer = yazilabilir === 'kacakci' ? t('Kaçakçılara yaz…', 'Message the smugglers…')
    : yazilabilir === 'olu' ? t('Ölülere yaz…', 'Message the dead…') : t('Limana yaz…', 'Message the harbor…')
  const kapali = masa.durum === 'gece' ? t('🌙 Gece genel sohbet kapalı.', '🌙 Public chat is closed at night.') : t('Masada değilsin, yalnızca izliyorsun.', 'You are not at the table, just watching.')
  return h`<section class="liman-sohbet">
  <ol class="mesajlar">${masa.sohbet.map((s) => h`<li class="${s.kim ? 'kisi' : 'sistem'} k-${s.kanal}${ben && s.kim === ben.jid ? ' benim' : ''}">
    ${kanalAdi[s.kanal] ? h`<span class="kanal">${kanalAdi[s.kanal]}</span>` : ''}${s.kim ? h`<b>${s.ad}</b> ` : ''}<span>${s.metin}</span><time>${saatBicim.format(s.zaman)}</time></li>`)}</ol>
  ${yazilabilir
    ? form(chat, 'yaz', h`<input type="hidden" name="kanal" value="${yazilabilir}"><input name="metin" maxlength="${MESAJ_AZAMI}" placeholder="${yer}" autocomplete="off" required><button>${t('Gönder', 'Send')}</button>`, 'yaz-form')
    : h`<p class="not orta">${kapali}</p>`}
</section>`
}

/** Arka plandaki liman sahnesinin hali: gece, gündüz ya da bitişte kazanana göre. */
function sahneSinifi(masa) {
  if (!masa || masa.durum === 'lobi') return 'sahne-alacakaranlik'
  if (masa.durum === 'bitti') return masa.sonuc === 'liman' ? 'sahne-gunduz sahne-zafer' : 'sahne-gece sahne-kanli'
  return masa.durum === 'gunduz' ? 'sahne-gunduz' : 'sahne-gece'
}

// Sahne `#liman`'ın dışındadır: betik masayı 2 sn'de bir değiştirdiğinde sis, dalga ve fener baştan başlamasın.
// Katmanlar yalnızca transform ve opaklıkla oynar (kumarhane.css), betik yalnızca sınıfını değiştirir.
const SAHNE = h`<div class="gok gok-gece"></div><div class="gok gok-gunduz"></div><div class="yildizlar"></div>
<div class="ay"></div><div class="gunes"></div>
<div class="fener"><div class="fener-isik"></div><div class="fener-kule"></div></div>
<div class="sis s1"></div><div class="sis s2"></div>
<div class="deniz"><div class="yakamoz"></div><div class="dalga d1"></div><div class="dalga d2"></div></div>
<div class="sis s3"></div>`

/** Masanın kendisi: betik bunu yerinde değiştirir. */
export function limanIcerik(chat, g, hata = '') {
  const { masa, ben } = g
  if (!masa) {
    return h`<section id="liman" class="liman faz-yok" data-grup="${chat}" data-surum="0" data-sahne="${sahneSinifi(null)}">
  ${hata ? h`<p class="hata" role="alert">${hata}</p>` : ''}
  <div class="liman-giris">
    <div class="sis" aria-hidden="true">🌫️⚓🌫️</div>
    <h2>${t('Sisli Liman', 'Foggy Harbor')}</h2>
    <p>${t('Limana sis çöktü. Aranızda kaçakçılar var. Geceleri biri kayboluyor, gündüzleri liman kimi asacağına karar veriyor.', 'Fog has settled over the harbor. Smugglers walk among you. At night someone vanishes; by day the harbor decides who to hang.')}</p>
    ${dugme(chat, 'kur', t('🌫️ Masa kur', '🌫️ Open a table'), { sinif: 'buyuk-dugme' })}
  </div>
  ${kurallar()}
</section>`
  }

  const oturuyor = Boolean(ben)
  const sayac = masa.bitis && (masa.durum === 'gece' || masa.durum === 'gunduz') ? h`<span class="geri-sayim" data-bitis="${masa.bitis}">⏱️</span>` : ''
  const baslik = masa.durum === 'lobi' ? t(`${masa.oyuncular.length}/${MAX_OYUNCU} kişi`, `${masa.oyuncular.length}/${MAX_OYUNCU} players`)
    : masa.durum === 'bitti' ? '' : t(`${masa.gun}. ${masa.durum === 'gece' ? 'gece' : 'gün'}`, `${masa.durum === 'gece' ? 'Night' : 'Day'} ${masa.gun}`)

  let eylemler = ''
  if (masa.durum === 'lobi') {
    const kuran = ben && masa.kuran === ben.jid
    eylemler = h`<div class="liman-eylem">
    ${oturuyor ? dugme(chat, 'cik', t('Masadan kalk', 'Leave table'), { sinif: 'ikincil' }) : dugme(chat, 'katil', t('➕ Masaya otur', '➕ Join table'), { sinif: 'buyuk-dugme' })}
    ${kuran ? dugme(chat, 'basla', masa.oyuncular.length < MIN_OYUNCU ? t(`▶ Başlat (en az ${MIN_OYUNCU})`, `▶ Start (min ${MIN_OYUNCU})`) : t('▶ Oyunu başlat', '▶ Start game'), { sinif: 'buyuk-dugme', kapali: masa.oyuncular.length < MIN_OYUNCU }) : ''}
    ${kuran ? dugme(chat, 'iptal', t('Lobiyi kapat', 'Close lobby'), { sinif: 'ikincil' }) : ''}
  </div>`
  } else if (masa.durum === 'gunduz' && ben?.canli) {
    eylemler = h`<div class="liman-eylem">${dugme(chat, 'oy', ben.oy === 'pas' ? t('✔ Pas geçtin', '✔ You passed') : t('🤷 Pas geç', '🤷 Pass'), { hedef: 'pas', sinif: ben.oy === 'pas' ? 'secili ikincil' : 'ikincil' })}
    ${masa.pas ? h`<small>${t(`${masa.pas} pas`, `${masa.pas} passed`)}</small>` : ''}</div>`
  } else if (masa.durum === 'bitti') {
    const sonuc = masa.sonuc === 'liman' ? t('⚓ Liman kazandı!', '⚓ The harbor wins!') : masa.sonuc === 'kacakci' ? t('🗡️ Kaçakçılar kazandı!', '🗡️ The smugglers win!') : t('🌫️ Kazanan yok', '🌫️ No winner')
    eylemler = h`<div class="liman-sonuc s-${masa.sonuc ?? 'yok'}"><strong>${sonuc}</strong>${masa.meczupKazandi ? h`<small>${t('🎭 Meczup de kazandı', '🎭 The drifter also won')}</small>` : ''}</div>
  <div class="liman-eylem">${dugme(chat, 'kur', t('🌫️ Yeni masa kur', '🌫️ Open a new table'), { sinif: 'buyuk-dugme' })}</div>`
  } else if (oturuyor && ben.canli) {
    eylemler = h`<div class="liman-eylem">${dugme(chat, 'cik', t('🏃 Limandan kaç (oyundan çık)', '🏃 Flee the harbor (leave game)'), { sinif: 'ikincil kucuk' })}</div>`
  }

  return h`<section id="liman" class="liman faz-${masa.durum}" data-grup="${chat}" data-surum="${masa.surum}" data-simdi="${Date.now()}" data-gun="${masa.gun ?? 0}" data-sahne="${sahneSinifi(masa)}">
  <header class="liman-ust"><h2>🌫️ ${t('Sisli Liman', 'Foggy Harbor')}</h2><span class="faz">${FAZ[masa.durum]}${baslik ? h` · ${baslik}` : ''}</span>${sayac}</header>
  ${hata ? h`<p class="hata" role="alert">${hata}</p>` : ''}
  ${rolKarti(g)}
  ${eylemler}
  <div class="liman-govde">
    <ul class="oyuncular">${masa.oyuncular.map((o) => oyuncuKarti(chat, g, o))}</ul>
    ${sohbet(chat, g)}
  </div>
  ${kurallar()}
  <p class="not orta"><a href="/oyun/liman?grup=${encodeURIComponent(chat)}">${t('↻ Yenile', '↻ Refresh')}</a></p>
</section>`
}

export function limanSayfasi({ chat, cokGrup, gorunum, hata = '' }) {
  const icerik = h`<div class="liman-kap"><div class="liman-sahne ${sahneSinifi(gorunum.masa)}" aria-hidden="true">${SAHNE}</div>${limanIcerik(chat, gorunum, hata)}</div>`
  return kabuk(t('Sisli Liman', 'Foggy Harbor'), icerik, {
    ust: t('🌫️ Sisli Liman', '🌫️ Foggy Harbor'), kumarhane: true, yan: yanMenu({ chat, cokGrup, secili: 'liman' }),
  })
}
