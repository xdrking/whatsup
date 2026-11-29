import { requireGroup } from '../lib/group.js'
import { getGame } from '../games/gameManager.js'
import { start } from '../games/quiz.js'
import { t } from '../lib/dil.js'

export default {
  name: 'quiz',
  aliases: ['bilmece', 'bilgi', 'yarışma', 'yarisma', 'trivia'],
  en: 'quiz',
  description: t('4 şıklı bilgi sorusu — ilk bilen XP kazanır', '4-option trivia question — the first to answer right wins XP'),
  usage: t('.quiz', '.quiz'),
  details: t([
    'Bot 4 şıklı bir bilgi sorusu sorar.',
    'Cevabı soru mesajını yanıtlayarak yaz: harf (`b`), numara (`2`) ya da şıkkın kendisi.',
    'Herkesin tek hakkı var; ilk doğru cevap kurla artan XP alır.',
    '10 dakika içinde bilen çıkmazsa oyun kapanır ve cevap söylenir.',
  ], [
    'The bot asks a trivia question with 4 options.',
    'Reply to the question with your answer: a letter (`b`), a number (`2`) or the option itself.',
    'Everyone gets one try; the first correct answer gets XP that grows with the coin rate.',
    'If nobody gets it in 10 minutes the game closes and the answer is revealed.',
  ]),
  category: 'oyun',
  ownerOnly: false,

  async execute({ sock, msg, from, sender, parsed }) {
    if (!(await requireGroup({ sock, msg, from, parsed }))) return

    if (getGame(from)) {
      await sock.sendMessage(
        from,
        { text: t('⚠️ Bu grupta zaten aktif bir oyun var.', '⚠️ There is already an active game in this group.') },
        { quoted: msg },
      )
      return
    }

    await start({ sock, msg, from, sender })
  },
}
