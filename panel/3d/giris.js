// Kumarhanenin 3D katmanının giriş noktası. `npm run panel:3d` bunu three.js ile birlikte tek dosyaya
// (panel/kumar3d.js) paketler; oyun.js o dosyayı yalnızca 3D'li oyunların sayfasında yükler.
import { hazir } from './motor.js'
import { slotBekle, slotOynat } from './slot.js'
import { kaziBekle, kaziOynat } from './kazi.js'
import { kaplama } from './kaplama.js'
import { ruletBekle, ruletOynat } from './rulet.js'
import { blackjackOynat } from './blackjack.js'

window.Kumar3D = { hazir, slotBekle, slotOynat, kaziBekle, kaziOynat, kaplama, ruletBekle, ruletOynat, blackjackOynat }
