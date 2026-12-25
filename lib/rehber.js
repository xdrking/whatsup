// Yeni üye rehberi (`.başla`): beş adım ve kişinin hangilerini yaptığı. Yalnızca okur, hiçbir şey yazmaz.
import { getDb } from './db.js'
import { istanbulDay } from './dataset.js'
import { ISSIZ } from './meslek.js'
import { t } from './dil.js'
import logger from './logger.js'

export const ADIMLAR = [
  { kod: 'gunluk', ad: t('Günlük ödülünü al', 'Claim your daily reward'), nasil: t('`.günlük` yaz. Her gün gelirsen ödül büyür.', 'Type `.daily`. Come back every day and it grows.') },
  { kod: 'oyun', ad: t('İlk oyununu kazan', 'Win your first game'), nasil: t('`.quiz` ya da `.kelime` yaz, botun mesajını *yanıtlayarak* cevap ver.', 'Type `.quiz` or `.word` and answer by *replying* to the bot\'s message.') },
  { kod: 'meslek', ad: t('Meslek seç', 'Pick a job'), nasil: t('`.meslek` listeyi açar, `.meslek seç kurye` seçer. Sonra 30 dakikada bir `.çalış`.', '`.job` shows the list, `.job pick courier` picks one. Then `.work` every 30 minutes.') },
  { kod: 'banka', ad: t('Paranı bankaya koy', 'Put your money in the bank'), nasil: t('`.banka yatır hepsi` yaz. Bankadaki para soyulmaz ve faiz alır.', 'Type `.bank deposit all`. Money in the bank can\'t be robbed and earns interest.') },
  { kod: 'panel', ad: t('Web paneline kaydol', 'Sign up for the web panel'), nasil: t('Bota *özelden* `.panel kayıt <şifre>` yaz. Kumarhane, kasalar ve grubun sosyal ağı orada.', 'Send the bot a *private* message: `.panel register <password>`. The casino, cases and the group\'s social feed are there.') },
]

/** @returns {Set<string> | null} yapılmış adımların kodları; null: veritabanı kullanılamıyor. */
export function yapilanAdimlar(chatJid, userJid, now = new Date()) {
  try {
    const db = getDb()
    if (!db) return null
    const var_ = (sql, ...p) => Boolean(db.prepare(sql).get(chatJid, userJid, ...p))
    const sonuc = {
      gunluk: var_('SELECT 1 FROM daily WHERE chat_jid = ? AND user_jid = ? AND last_day = ?', istanbulDay(now)),
      // Görev satırı gün değişince silinmez, sıfırlanır: satır varsa kişi en az bir oyun kazanmıştır.
      oyun: var_("SELECT 1 FROM gorev WHERE chat_jid = ? AND user_jid = ? AND anahtar = 'oyun'"),
      meslek: var_('SELECT 1 FROM meslek WHERE chat_jid = ? AND user_jid = ? AND kod <> ?', ISSIZ),
      banka: var_('SELECT 1 FROM banka WHERE chat_jid = ? AND user_jid = ? AND bakiye > 0'),
      panel: var_('SELECT 1 FROM panel_hesap WHERE chat_jid = ? AND user_jid = ?'),
    }
    return new Set(Object.keys(sonuc).filter((k) => sonuc[k]))
  } catch (err) {
    logger.error({ err, chatJid, userJid }, t('Rehber okunamadı', 'Could not read the guide'))
    return null
  }
}

export function rehberMetni(yapilan = new Set()) {
  const siradaki = ADIMLAR.find((a) => !yapilan.has(a.kod))
  return [
    t('👋 *Hoş geldin! 5 adımda başla*', '👋 *Welcome! Get started in 5 steps*'),
    t('Burada her şey XP ile döner: mesaj yazdıkça ve oyun kazandıkça XP alırsın.', 'Everything here runs on XP: you earn it by chatting and winning games.'),
    '',
    ...ADIMLAR.flatMap((a, i) => [
      `${yapilan.has(a.kod) ? '✅' : a === siradaki ? '👉' : '⬜'} *${i + 1}. ${a.ad}*`,
      ...(yapilan.has(a.kod) ? [] : [`    ${a.nasil}`]),
    ]),
    '',
    siradaki
      ? t(`${yapilan.size}/${ADIMLAR.length} tamam. Bitirdikçe yine \`.başla\` yaz.`, `${yapilan.size}/${ADIMLAR.length} done. Type \`.start\` again as you go.`)
      : t('🎉 Hepsi tamam! Sırada `.görev`, `.kasa` ve `.çark` var.', '🎉 All done! Next up: `.quests`, `.case` and `.wheel`.'),
    t('📖 Bütün komutlar: `.help`', '📖 All commands: `.help`'),
  ].join('\n')
}
