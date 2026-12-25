# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proje Amacı ve Kapsamı

Kişisel, eğlence amaçlı bir WhatsApp botu. Tek bir arkadaş grubunda kullanılır.

- **Ticari değil.** Ücretli özellik, müşteri, SLA yok.
- **Toplu mesaj / spam / numara toplama yapılmaz.** Bot yalnızca kendisine gelen komutlara yanıt verir; kendiliğinden mesaj başlatmaz. İstisnalar sahibin `.darbe`'si ve `.reborn` oylaması (grup üyelerine özelden yazar, Faz 49 ve Faz 63) ve susturulduğu halde yazmaya devam edene özelden giden uyarıdır (Faz 54), bir de özelden yazılan `.hack`'in ve maskeli `.soygun`'un gruba düşen duyurusudur (Faz 73, Faz 74), bir de yönetim panelinden atılan duyuru ve kasa yağmurudur (Faz 90, aynı gruba 10 dakikada en çok bir duyuru), bir de panelden açılan Roket turunun duyurusu ve sonucudur (Faz 138, grup başına 10 dakikada en çok bir tur), bir de aynı sınırla panelden açılan Tombala ve Bom masasıdır (Faz 139), bir de `.toksik` ile işaretlenen üyenin mesajlarına bırakılan emoji tepkisidir (Faz 99, yanıt yazılmaz), bir de grupta yaratıcının adı geçince bırakılan ❤️ ve kısa yanıttır (Faz 100, grup başına 10 dakikada en çok bir yanıt); ilk ikisi de bot sahibinin kararıdır, ban riski bilerek kabul edildi.
- Kod kalitesi hedefi: bir kişinin altı ay sonra okuyup anlayabileceği sadelik. Üretim ölçekli soyutlama, DI container, mikroservis vb. **istenmiyor**.

## Panel tasarım kuralı

Kullanıcı açıkça istemedikçe mevcut sayfa düzeni, renkler, şekiller, yazı biçimi ve görsel tarz kesinlikle değiştirilmez. Yeni bir düğme veya ekran eklemeden önce aynı işlevi gören eski örnekleri incele. Aynı HTML yardımcılarını ve CSS sınıflarını kullan. Suly simgesi her zaman 🟠.

## Skill'ler

`.claude/skills/` dışarıdan alınmış, değiştirilmemiş talimat dosyalarıdır; botun çalışmasına etkileri yoktur. Çakışırsa bu dosyanın kuralları geçerlidir: `make-interfaces-feel-better` panel tasarım kuralını aşmaz, `caveman` yanıtın dilini değiştirmez.

- `JuliusBrussee/caveman` (Apache-2.0, `c5fea1e`): `caveman`, `ultracave`, `caveman-review`.
- `affaan-m/ECC` (MIT, `40de59a`): `verification-loop`, `make-interfaces-feel-better`, `click-path-audit`, `change-impact`, `safety-guard`, `ai-regression-testing`.

ECC'nin tamamı (329 skill, hook'lar) bilerek kurulmadı: çoğu bu projede kullanılmayan teknolojiler içindir ve her oturumun bağlamını doldurur. `caveman-commit` commit imzası kuralıyla çakıştığı için alınmadı. Güncellerken yeni metin okunmadan kopyalanmaz.

## Stack

| Katman | Seçim |
|---|---|
| Runtime | Node.js 22+, **ESM** (`"type": "module"`) |
| WhatsApp | `@whiskeysockets/baileys` |
| Görsel işleme | `sharp` (statik sticker) |
| Sticker metadata | `node-webpmux` (WebP EXIF pack bilgisi) |
| Video/GIF | sistem `ffmpeg` (animasyonlu WebP) |
| TTS | `google-tts-api` (API key gerekmez) |
| Log | `pino` + `pino-pretty` |
| QR | `qrcode-terminal` |
| Config | `dotenv` |
| İstatistik veritabanı | `better-sqlite3` (tek dosya SQLite, senkron API) |

`ffmpeg` bir npm paketi değil, **sistem bağımlılığıdır**. Yoksa `.sticker` komutunun video kolu çalışmaz.

Alıntı sticker'ı da sistemdeki **fontlara** bağlıdır: `lib/quote.js` metni sharp/libvips üzerinden pango ile çizer, pango da fontconfig'ten okur. `DejaVu Sans` (Türkçe karakterler) ve renkli emoji fontu kurulu değilse metin kutu karakterlere döner. Kontrol: `fc-list | grep -i dejavu`.

### Baileys sürümü sabittir — yükseltme

`@whiskeysockets/baileys` **`6.7.24` olarak tam sabitlenmiştir** (`^` yok). Sebep:

- npm'in `latest` tag'i `7.0.0-rc14`'ü gösteriyor ve bu sürüm bağlantıyı QR üretmeden `428 Connection Terminated` ile kapatıyor (2026-08 itibarıyla test edildi). `6.7.24` sorunsuz QR üretiyor.
- `^6.7.24` yazılırsa npm `6.17.16`'ya çıkar; bu da doğrulanmamış bir sürümdür.

Yükseltme denenecekse: sürümü değiştir, `npm start` ile QR'ın gerçekten basıldığını gör, sonra bırak. QR basılmıyorsa `6.7.24`'e geri dön.

`better-sqlite3` yerine `node:sqlite` **kullanılmıyor**: Node 22'de hâlâ
`--experimental-sqlite` bayrağı gerektiriyor, `npm start` ise bayraksız çalışıyor.
`better-sqlite3` senkron olduğu için tek süreçli bu botta yazma sırası zaten
seriliş — ayrı bir kilit/kuyruk katmanı gerekmez.

`google-tts-api`, açığı bulunan `axios@0.21.4`'ü çekiyor. `package.json` içindeki `overrides` bloğu bunu `axios@1.x`'e yükseltir — bu blok silinmemeli (`npm audit`: 0 açık).

## Komutlar

```bash
npm install        # bağımlılıklar
npm start          # botu başlat (node index.js)
npm run dev        # otomatik yeniden başlatmalı geliştirme (node --watch index.js)
npm test           # node --test: test/*.test.js
npm run panel      # web panelini başlat (bottan ayrı süreç)
npm run panel:sifre  # panel şifresi üret, .env satırını yazar
```

Otomatik testler (`test/`) WhatsApp bağlantısı gerektirmeyen kısmı kapsar: hesap
ayrıştırıcısı, bekleme süresi, oyun cevap eşleştirme, XP/günlük seri, `.foto`
efektleri, komut sözleşmesi ve içerik havuzlarının biçimi. Testler `STATS_DB=:memory:`
ile çalışır, `data/stats.db`'ye dokunmaz. Soket davranışı (mesaj gönderme, medya
indirme, gruplar) hâlâ canlı bağlantıyla elle doğrulanır (aşağıya bak).

Yeni komut ya da havuz eklendiğinde `npm test` çalıştırılır: `test/komutlar.test.js`
kategori, ad çakışması, `details` biçimi ve `data/*.json` hatalarını yakalar.

## Klasör Yapısı

```
index.js        Giriş noktası: Baileys soketi, QR, yeniden bağlanma, event kaydı
lib/            Paylaşılan yardımcılar (logger, mesaj parse, komut yönlendirme)
commands/       Her komut ayrı dosya + index.js komutları otomatik yükler
games/          Oyun mantığı ve oyun veri havuzları (.kelime, .kimim, .quiz, .düello, .emoji, .adamasmaca, .evlen, .dava, .hilo, .kule, .yarış, .wordle, .tabu, .vampir, .poker, .vurgun, .penaltı)
panel/          Web paneli: bottan ayrı süreç, istatistiği salt okunur okur, kumarhane XP yazar (Faz 58), sosyal bölüm (Faz 66), Suly borsası ve SulyMarket (Faz 74), Kasalar (Faz 89), yönetim paneli `/yonetim` (Faz 90)
scripts/        Tek seferlik bakım raporları, veritabanını salt okunur açar (`wordle-rapor.js`)
test/           node --test dosyaları (soket gerektirmeyen mantık)
data/           Eğlence komutlarının içerik havuzları (JSON dizileri) + stats.db; data/en/ ve games/en/ İngilizce havuzlar (Faz 97)
auth/           Baileys oturum dosyaları — GİT'E ASLA GİRMEZ
temp/           Medya işleme sırasında geçici dosyalar — her işlemden sonra silinir
```

`games/` içindeki `.js` dosyaları komut değildir; `commands/index.js` klasörü düz
tarar, alt klasöre inmez. Oyun komutları `commands/kelime.js`, `commands/kimim.js`,
`commands/quiz.js`, `commands/duello.js`, `commands/emoji.js`, `commands/adamasmaca.js` ve
`commands/oyunbitir.js`'tir; gövde `games/` altındadır.

`data/*.json` dosyaları **elle yazılmış içerik havuzlarıdır** (şaka, fal, roast…).
Biçim: düz string dizisi. Kod bu dosyaları asla yazmaz, yalnızca okur.
`data/stats.db` ise SQLite veritabanıdır ve commit edilmez.

## Mimari

Akış tek yönlü ve kısa:

```
index.js (soket + connection.update + messages.upsert)
   -> lib/handler.js       prefix kontrolü, yetki, komut çözümleme
      -> lib/messageParser.js   ham Baileys mesajını düz nesneye çevirir
      -> commands/<ad>.js       execute() çağrılır
```

**Bilinmesi gereken üç şey:**

1. **`commands/index.js` klasörü tarar.** Yeni komut eklemek = `commands/` içine dosya koymak. Router'a, `index.js`'e veya bir kayıt listesine dokunulmaz. Komut adı ve alias'ları dosyanın kendi export'undan okunur.

2. **Baileys mesaj nesnesi iç içedir** (`conversation`, `extendedTextMessage.text`, `imageMessage.caption`, `message.ephemeralMessage.message...`). Bu karmaşa **yalnızca `lib/messageParser.js` içinde** çözülür. Komut dosyaları asla `msg.message.extendedTextMessage...` şeklinde derine inmez; parse edilmiş nesneyi kullanır.

3. **Yanıtlanan mesaj (quoted) sticker için kritiktir.** Medya, komutun yazıldığı mesajda değil, yanıtlanan mesajda bulunur. Parser bunu `quoted` alanında hazır verir.

### `messages.upsert` olay tipleri

`event.type` **`notify` ve `append` olmak üzere ikisi de işlenmelidir.**

- `notify` — başkasından gelen yeni mesaj
- `append` — bu hesabın **kendi cihazından** gönderilen mesaj

Bot sahibi kendi telefonundan komut yazdığında olay `append` tipiyle düşer. Yalnızca `notify` kabul eden bir filtre, bot sahibi için **hiçbir komutun çalışmamasına** yol açar — belirti "bot tamamen sessiz" olduğu için bağlantı sorunu sanılır. Bu hata bir kez yapıldı, tekrar edilmemeli.

Geçmiş senkronu upsert'ten gelmez, `messaging-history.set` olayından gelir. Eski mesajların tekrar işlenmesine karşı doğru koruma tip filtresi değil, `messageTimestamp` yaş kontrolüdür (`index.js`, 90 sn).

Şifresi çözülemeyen mesajlar upsert'e `message: null` ile düşer; komut çıkarılamayacağı için atlanır.

**Aynı mesaj ikinci kez işlenmez (Faz 94).** Botun kendi telefonundan yazılan mesaj (sahibin bot numarasından yazdığı `.panel kayıt`, `.devret`, birine özelden `.news`) bağlı cihaza şifreli gelir; çözülemezse bot telefondan yeniden ister ve telefon mesajı dakikalar ya da saatler sonra yeni zaman damgasıyla tekrar gönderebilir. 90 sn'lik yaş denetimi bunu yakalamıyordu: `.panel kayıt` günde 15 kez, `.devret` 5 dakika sonra yeniden çalıştı (bot sahibinin şikâyeti). `lib/handler.js` her mesajın başında `lib/islenenMesaj.js:ilkKezMi()` çağırır: anahtar `sohbet|yazan|key.id`'dir, `islenen_mesaj(anahtar PK, zaman)` tablosuna yazılır, aynı anahtar gelirse mesaj log'a "yeniden geldi" yazılıp atlanır. Yeniden başlatmada da hatırlansın diye veritabanındadır; 7 günden eskisi saatte bir silinir. `message: null` gelen mesaj kaydedilmez: sonradan çözülen kopyası bir kez işlensin. Kimliksiz mesaj ve veritabanı hatası engellenmez, bot susmasın. Bu denetim kaldırılmaz.

### Ad önbelleği (`lib/contacts.js`)

Baileys, yanıtlanan mesajın **yazarının adını vermez** — `contextInfo` yalnızca JID taşır. Bu yüzden `lib/handler.js`, prefix kontrolünden önce her gelen mesajın `pushName`'ini `rememberName()` ile not eder; `.sticker` alıntı kartı adı oradan okur.

Adlar `isimler` tablosunda da kalıcıdır: grup ya da numara giderse kimin kim olduğu bilinsin diye bot sahibinin kararıyla eklendi. Her mesajda veritabanına gidilmesin diye bellekteki harita önde durur, tabloya yalnızca ad değişince yazılır. Hiç mesajı görülmemiş kişinin adı yoktur, çağıran taraf numaraya düşer.

### Durum (state) nerede tutulur

Komutlar durumsuzdur; durum yalnızca şu yerlerdedir:

| Yer | İçerik | Kalıcılık |
|---|---|---|
| `lib/contacts.js` | JID → pushName | bellek + `data/stats.db` (kalıcı) |
| `lib/activity.js` | sohbet başına son mesaj atanlar (`.son`, `.kimvar`) | bellek (süreçle ölür) |
| `lib/outgoing.js` | botun kendi gönderdiği son 300 mesajın id'si ve gövdesi | bellek (süreçle ölür) |
| `lib/cooldown.js` | kullanıcı+komut başına bekleme süresi | bellek (süreçle ölür) |
| `games/gameManager.js` | grup başına aktif oyun (`.kelime`, `.kimim`, `.quiz`, `.düello`, `.emoji`, `.adamasmaca`, `.blackjack`, `.mayın`, `.hilo`, `.kule`, `.yarış`, `.vs`, `.evlen` teklifi, `.dava`, `.vampir`, `.poker` masası…) | bellek (süreçle ölür) |
| `games/wordle.js` | grubun bugünkü wordle tahtası (tahmin satırları) | bellek (süreçle ölür) |
| `lib/db.js` + `lib/stats.js` | `.wordle` kişi başı günlük hak, grubun toplam tahmini ve bileni | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/stats.js` | mesaj/sticker/ses sayaçları, XP, saat dağılımı | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/stats.js` | `.günlük` son alınan gün + seri | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/stats.js` | `.çark` hak penceresi ve aktif oyun XP bonusu | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/stats.js` | kumar karnesi (toplam ve oyun başına), günlük kumar tavanı ve `.piyango` biletleri | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/stats.js` | `.görev` ilerlemesi, `.market` unvan/kalkan, `.soygun` hak/korunma, `.ödül` | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/stats.js` | `.kredi` açık borçları | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/stats.js` | coin bakiyesi, toplu soygun hakkı, sigorta, mülkler, günlük kur | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/stats.js` | hapis, seçim, başkan ve bakanlar, hazine aktarımı, evlilik, meslek, çete | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/stats.js` | grubun ekonomi seviyesi (`ekonomi_seviye`) | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/roket.js` | açık Roket turu, biletler ve son 50 tur | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/ortakTur.js` | açık Tombala ve Bom masaları, biletleri ve son 50 tur | `data/stats.db` (kalıcı) |
| `lib/ortakBot.js` | grup başına son panel masası duyurusu, son Bom haberi | bellek (süreçle ölür) |
| `lib/roketBot.js` | grup başına son panel turu duyurusu | bellek (süreçle ölür) |
| `games/darbe.js` | süren darbenin oyları | bellek (süreçle ölür) |
| `games/reborn.js` | süren reborn oylamasının oyları | bellek (süreçle ölür) |
| `lib/db.js` + `lib/stats.js` | geçmiş reborn'lar ve o anki en zenginler | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/stats.js` | `.pet` evcil hayvanlar | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/stats.js` | mülk bakımının bitişi, `.süs` envanteri ve takılı olanlar, çete üssü, haftalık müzayedenin en yüksek teklifi | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/stats.js` | kasa ve anahtar envanteri, haftalık düşme ve alım sayaçları, gecelik anahtarın günü | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/stats.js` | `.kripto` Suly bakiyeleri ve son Bitcoin fiyatı | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/stats.js` | kara borsa envanteri, hack hakkı ve duvarı, çete cephaneliği, NFT sahipleri | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/stats.js` | offshore hesapları, saldırı kayıtları, fidye kilidi, maske, son vurgun, hileli zar, SulyMarket'in süreli etkileri | `data/stats.db` (kalıcı) |
| `lib/kripto.js` | son çekilen Bitcoin fiyatı (20 sn) ve panel grafiğinin geçmişi (30 sn) | bellek (süreçle ölür) |
| `lib/db.js` + `lib/sahipSans.js` | gizli kumar şansı açık kişilerin kimlikleri (`.şans`), 10 sn bellekte | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/mute.js` | `.sus` ile susturulan gruplar (bellekte de önbellekli) | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/uyeSustur.js` | `.sustur` ile susturulan üyeler ve bitişleri (bellekte de önbellekli) | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/toksik.js` | `.toksik` ile işaretlenen üyeler, bitiş ve koyan (bellekte de önbellekli); kişi başı son tepki anı yalnızca bellekte | `data/stats.db` (kalıcı) |
| `lib/signalGurultu.js` | dakikalık Signal oturum yenileme sayısı, yeniden isteyen cihazlar, Baileys yeniden deneme sayaçları (1 saat), cihaz başı yeniden deneme kotası (10 dk) | bellek (süreçle ölür) |
| `lib/yaratici.js` | grup başına son yaratıcı tepkisi ve yanıtının anı | bellek (süreçle ölür) |
| `lib/uyeSustur.js` | susturulan üyenin silinen mesaj sayısı | bellek (süreçle ölür) |
| `lib/db.js` + `lib/turkishWords.js` | TDK kelime doğrulama önbelleği | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/panelHesap.js` | panel oyuncu hesapları (`.panel kayıt`) | `data/stats.db` (kalıcı) |
| `panel/kumar.js` | paneldeki açık blackjack/mayın/kule/hi-lo/Şeker Zinciri eli ve son sonuç | panel belleği (panelle ölür) |
| `panel/hesap.js` | paneldeki son hesap işleminin bildirimi | panel belleği (panelle ölür) |
| `lib/db.js` + `lib/sosyal.js` | sosyal bölümün gönderi, yorum, beğeni, DM, grup sohbeti, hikâye, etkinlik, bildirim, profil kayıtları | `data/stats.db` + `data/medya/` (kalıcı) |
| `panel/sosyal.js` | sosyal bölümde bir kez gösterilen sonuç, iki yazma arası bekleme, DM ve grup sohbetinde "yazıyor" sinyali, son çevrimiçi yazımı | panel belleği (panelle ölür) |
| `panel/kumar.js` | paylaşılmamış son büyük kazanç (akışta paylaşılır) | panel belleği (panelle ölür) |
| `panel/liman.js` | Sisli Liman masaları: oyuncular, roller, gece eylemleri, oylar, yargı, sohbet, canlı akış dinleyicileri | panel belleği (panelle ölür) |
| `lib/db.js` + `lib/panelHesap.js` | panel oturumları (jetonun sha256 özeti) | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/yonetim.js` | yöneticiler, giriş kodları (sha256 özeti), panelin bota bıraktığı işler, işlem kaydı, bot nabzı | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/ayarlar.js` | yönetim panelinden değişen ayarlar (`ayar.yonetim:*`, gruba özel olanlar `yonetim:<anahtar>@<grup>`), 10 sn bellekte | `data/stats.db` (kalıcı) |
| `panel/yonetim.js` | yönetim panelinde bir kez gösterilen sonuç, iki işlem arası bekleme | panel belleği (panelle ölür) |
| `lib/db.js` + `lib/komutKilit.js` | bakıma alınan komutlar ve panel oyunları, 10 sn bellekte | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/sosyal.js` | yönetimin sosyal bölümde koyduğu yazma engeli | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/yonetim.js` | yönetim uyarıları ve uyarı alan cihazlar | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/sahipKoruma.js` | sahibin gruptaki üye kimliği (`ayar.sahip_uye:<grup>`) | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/islenenMesaj.js` | son 7 günde işlenen mesajların kimliği (yalnızca kimlik, içerik değil) | `data/stats.db` (kalıcı) |
| `lib/db.js` + `lib/paraTavani.js` | donmuş ekonomi bayrağı (`ayar.para_donuk:<grup>`), 10 sn bellekte; grup başına son tavan denetimi yalnızca bellekte | `data/stats.db` (kalıcı) |
| `panel/yonetim.js` | botun son bilinen bağlantı durumu, yöneticiye gösterilen son uyarı | panel belleği (panelle ölür) |
| tarayıcı çerezi `tema` | sosyal bölümün açık/koyu tema tercihi | tarayıcıda |

WhatsApp mesajlarının **içeriği** saklanmaz — ne diske ne belleğe. Panelin sosyal bölümüne (Faz 66) üyelerin kendi yazdığı gönderi, DM ve fotoğraf bunun dışındadır, WhatsApp'tan gelmez. Tek WhatsApp yolu bir üyenin açıkça yazdığı `.paylaş`'tır (Faz 69): yalnızca yanıtlanan o mesaj akışa yazılır. Tek WhatsApp istisnası botun **kendi** gönderdiği son 300 mesajdır (`lib/outgoing.js`, yalnızca bellek): alıcının telefonu mesajı çözemeyip yeniden isterse Baileys gövdeyi `index.js`'teki `getMessage` ile alır. `getMessage` verilmezse botla daha önce özel yazışmamış kişide özel mesaj kalıcı olarak "Bu mesaj bekleniyor" der (`.vampir` rolleri böyle kayboldu). Bu kanca kaldırılmaz. Bilinmeyen id'ye `undefined` değil yer tutucu (`KAYIP_MESAJ`) döner: Baileys `undefined`'da yeniden deneme sayacını hiç artırmıyor, her istekte oturumu zorla yeniliyordu; bu döngü bütün oturumları bozup botu `Bad MAC` ile sağır bıraktı.

### Komut sözleşmesi

Her `commands/*.js` dosyası şunu export eder:

```js
export default {
  name: 'sticker',
  aliases: ['s'],
  description: 'Yanıtlanan görsel/video/gif dosyasını sticker yapar',
  usage: '.sticker (bir medyayı yanıtlayarak)',
  ownerOnly: false,
  cooldown: 10,          // opsiyonel, saniye; yoksa 3, 0 = sınırsız
  details: ['…'],        // opsiyonel, `.help <komut>` örnekli açıklaması
  category: 'medya',     // .help başlığı: medya|eğlence|grup|istatistik|araç|oyun|kumar|ekonomi|toplum
  async execute({ sock, msg, args, text, from, sender, parsed, commands, isOwner }) { }
}
```

- `args` — prefix ve komut adı ayrıldıktan sonraki kelime dizisi. Yazılı tutarlar handler'da
  `lib/sayi.js:miktarlariCoz()` ile rakama çevrilmiştir (`50 milyon`, `1,5 milyar`, `50m`, `50.000.000` →
  `50000000`), komut yalnızca rakam okur. Birimsiz ondalık (`0,25`) dokunulmadan gelir. `text` ham kalır
- `text` — aynı bölümün ham hali (`.tts` gibi serbest metin alan komutlar için)
- `from` — sohbetin JID'i (yanıt buraya gider)
- `sender` — mesajı yazan kişinin JID'i (grupta `from`'dan farklıdır)
- `parsed` — `lib/messageParser.js` çıktısı; `parsed.quoted.body` yanıtlanan mesajın metni,
  `parsed.quoted.message` medyası (`downloadMediaMessage`'a doğrudan verilebilir),
  `parsed.mentions` mesajda etiketlenen JID'ler
- `commands` — ad/alias → komut eşlemesi (`.help` bunu kullanır)
- `isOwner` — gönderen `OWNER_NUMBER` (ya da `OWNER_LID`) mı

`category` zorunludur; bilinmeyen kategori `.help`'te "Diğer" başlığına düşer ve
`npm test` hata verir. Başlıkların sırası `commands/help.js:KATEGORILER`'dedir.
`.help` yalnızca komut adlarını yazan kısa menüdür: WhatsApp'ta 100 satırlık liste okunmuyordu.
Açıklamalar `.help <bölüm>` ve `.help tümü`'dedir. Bölüm adı komutla çakışırsa (`.help grup`) bölüm kazanır,
komut `.help .grup` ile açılır.
Makam adları (`.help başkan`, `.help adalet`, `.help makamlar`) makamın görev metnini açar (`lib/devlet.js:makamRehberi`), `başkan` alias'ı olan `.seçim`'i ezer.
`createDatasetCommand` ile üretilen havuz komutları varsayılan olarak `eğlence`'dir.

`details` yalnızca kullanımı tek satıra sığmayan komutlara yazılır (`.tts`, `.efekt`,
oyunlar…); `.ping`, `.zar` gibi basit komutlarda yoktur. Değer koddan türetilebiliyorsa
elle tekrar yazılmaz: `.efekt`'in listesi `EFEKTLER`'den üretilir.

### Yetki

Komutlar varsayılan olarak herkese açıktır. `ownerOnly: true` işaretli komutlar yalnızca `.env` içindeki `OWNER_NUMBER` için çalışır. Yetkisiz kullanımda komut sessizce reddedilir, hata detayı sohbete yazılmaz.

Sahip kontrolü `parsed.senderPn` ile yapılır, `parsed.sender` ile **değil**. LID adreslemeli gruplarda `sender` "...@lid" gelir ve rakamları telefon numarası değildir; `senderPn`, Baileys'in `key.participantPn` / `key.senderPn` alanından gelen numaralı JID'dir (yoksa `sender`'a düşer). `sender` bilerek LID olarak kalır: istatistik ve etiketler WhatsApp'ın verdiği kimlikle çalışır.

WhatsApp bazen numarayı hiç vermez (LID'li hesaptan **özel sohbet**: `senderPn` de "...@lid" olur). Bu durumda sahip `.env`'deki `OWNER_LID` (virgülle ayrılmış liste, `@lid` eki isteğe bağlı) ile tanınır; eşleşme yalnızca `sender` gerçekten "...@lid" ise yapılır. Değer log'daki "Yetkisiz komut denemesi" satırından ya da grupta `.id` çıktısından alınır.

Grup admini kontrolü `lib/group.js:senderIsAdmin()` ile yapılır (`.oyunbitir`, `.sus`, `.konuş`, `.sustur`).

JID karşılaştırırken `jidNormalizedUser()` kullan. Baileys yeni sürümlerde grup katılımcısını LID (`@lid`) olarak verebilir; ham string eşitliği (`===`) güvenilir değildir.

### Prefix

`.` — `.env` içindeki `PREFIX` ile değiştirilebilir. Prefix'siz mesajlara bot hiç tepki vermez.

## Kod Stili

- `async/await`. `.then()` zinciri yok.
- Her `execute()` kendi `try/catch`'ini taşır. Hata: kullanıcıya kısa Türkçe mesaj, konsola `logger.error` ile teknik detay.
- Hatalar yutulmaz. Boş `catch {}` veya sessiz `return` yasak — en azından loglanır.
- Geçici dosya oluşturan her akış `finally` bloğunda temizler. Hata durumunda `temp/` dolu kalmamalı.
- Yorum satırı ancak "neden" açıklıyorsa yazılır; "ne" yaptığını kod söylesin.

## Güvenlik Kuralları

**`auth/` klasörü asla commit edilmez.** İçindeki oturum dosyaları telefon numarasını ve WhatsApp kimlik anahtarlarını taşır. Sızması, hesabın başkası tarafından ele geçirilmesi anlamına gelir. `.gitignore` içinde olduğu her `git status` öncesi varsayılan kabul edilmez, gerektiğinde doğrulanır.

**`.env` commit edilmez.** Paylaşılan şablon `.env.example`'dır ve içinde gerçek değer bulunmaz.

**`data/yedek/` commit edilmez**, `stats.db` ile aynı veriyi taşır. **`data/medya/` commit edilmez**, sosyal bölüme yüklenen fotoğraflardır.

**`data/stats.db` commit edilmez.** İçinde grup üyelerinin JID'leri, WhatsApp adları ve aktivite sayaçları vardır. Mesaj içeriği tutulmaz, ama JID listesi de paylaşılacak bir şey değildir. `data/*.json` havuzları commit edilir.

Oturum dosyalarının içeriği (creds, keys) hiçbir koşulda loglanmaz. libsignal oturum değişikliklerini (`Closing session`, `Removing old closed session`…) özel zincir anahtarlarıyla birlikte `console.info`'ya döker; `lib/signalGurultu.js` bu satırları süreç başında yutar, yalnızca sayar (Faz 102). Bu filtre kaldırılmaz. `pino` logger'ı Baileys'e verilirken seviye `silent`/`warn` tutulur; `level: 'debug'` protokol mesajlarını ham haliyle konsola döker.

## Yapılmayacaklar

- `printQRInTerminal` kullanma — Baileys'te deprecated. QR, `connection.update` event'inden alınıp `qrcode-terminal` ile basılır.
- `DisconnectReason.loggedOut` sonrası yeniden bağlanmayı deneme — oturum ölmüştür, sonsuz döngüye girer. `auth/` temizlenip yeni QR okutulması gerekir; konsola bunu açıkça yaz.
- İndirilen medyayı `temp/` dışında bırakma, işlem sonrası silmeyi atlama.
- Komut dosyası içinde `process.env` okuma dışında global durum tutma — komutlar durumsuzdur.
- Mention'ı elle biçimlendirme: metinde `@<numara>` yazıp `mentions` dizisini boş bırakma ya da tam JID'i (`@...@s.whatsapp.net`) metne basma. İkisi de tıklanmayan çirkin metin üretir. `lib/target.js` içindeki `mentionOf()` kullanılır.
- Sıralama listelerinde etiket atma (`.top`, `.servet top`, `.kumartop`, `.tüik`, `.vergitop`, `.sezon`, `.özet`): ad `lib/target.js:displayName()` ile düz yazılır, `mentions` boş kalır. Her çağrıda listedeki herkese bildirim gidiyordu (bot sahibinin kararı). İstisna `.sezon` kapanışındaki ödül alanlardır, haftada bir kez etiketlenir.
- `.kimvar`'ı "online listesi" gibi sunma — bkz. Faz 8.
- `data/*.json` havuzlarını koddan yazma/düzenleme; bunlar elle bakılan içeriktir.

## Yol Haritası

Her komut kendi adımında eklenir; bir adım bitmeden sonrakine geçilmez.

- **Faz 1 (tamam):** CLAUDE.md
- **Faz 2:** `package.json`, `index.js` iskeleti, `lib/`, komut router'ı. Komut gövdeleri boş.
- **Faz 3 (tamam):** `.sticker` — `lib/sticker.js` dönüştürmeyi yapar. Görsel: `sharp` ile
  512x512 saydam dolgulu WebP. Video/GIF: `ffmpeg -c:v libwebp_anim`, ilk 6 sn, 800 KB
  sınırını aşarsa kalite basamakları (15/60 → 12/40 → 10/20) ile yeniden denenir.
- **Faz 4 (tamam):** `.tts <metin> | <dil kodu>` — `lib/tts.js`. Google TTS'ten parçalı MP3
  indirilir, `ffmpeg -c:a libopus` ile pipe üzerinden ogg/opus'a çevrilir ve `ptt: true` ile
  sesli mesaj olarak gönderilir (MP3 gönderilirse dosya eki gibi görünür). Sınır 500 karakter.
  Metin yazılmazsa yanıtlanan mesajın metni okunur (`parsed.quoted.body`); dil kodu yine
  komuttan gelir (`.tts | en`).
- **Faz 5 (tamam):** `.help` (kayıt defterinden otomatik liste, `ownerOnly` komutları
  gizler), `.ping`, `.al` (sticker → görsel/video)
- **Faz 6 (tamam):** `.sticker` metin dalı — yanıtlanan düz metin mesajı, yazarının adı ve
  profil fotoğrafıyla birlikte sohbet balonu sticker'ına çevrilir. Çizim `lib/quote.js`
  içinde sharp'ın pango tabanlı `text` girişiyle yapılır (satır kaydırma pango'ya bırakılır,
  karakter genişliği elle hesaplanmaz). Profil fotoğrafı yoksa/gizliyse baş harfli renkli
  daire üretilir. Medya her zaman önceliklidir: açıklamalı bir görsele yanıt verilirse
  görselin kendisi sticker olur, açıklamasının kartı değil.
- **Faz 7 (tamam):** eğlence komutları — `data/*.json` havuzlarından rastgele içerik +
  hedef alan (mention/reply) komutlar. Ayrıntı aşağıda.
- **Faz 8 (tamam):** grup yardımcı komutları — grup bilgisi, üye listesi, etiketleme,
  profil fotoğrafı. Ayrıntı aşağıda.
- **Faz 9 (tamam):** istatistik + XP/level sistemi (SQLite). Kalıcı veri katmanını
  getirdiği için en son yapıldı. Ayrıntı aşağıda.
- **Faz 10 (tamam):** `.kelime` ve `.kimim` grup oyunları — `games/` altında ayrı
  bir oyun katmanı, yanıt (reply) tabanlı cevap akışı. Ayrıntı aşağıda.
- **Faz 11 (tamam):** komut bekleme süresi, `.anket`, `.günlük`, `.quiz`. Ayrıntı aşağıda.
- **Faz 12 (tamam):** LID sahip düzeltmesi, `.sus`/`.konuş`, `.dc`, `.efekt`, `.hava`,
  `.düello`, `.seç`, `.hesap`. Ayrıntı aşağıda.
- **Faz 13 (tamam):** `.help` kategorileri, otomatik testler, `.foto`, `.yaz`,
  `.deprem`, `.döviz`, `.namaz`, `.8top`, `.burç`, `.rozet`. Ayrıntı aşağıda.
- **Faz 14 (tamam):** `.kimim` alternatif cevapları, `.emoji` ve `.adamasmaca`. Ayrıntı aşağıda.
- **Faz 15 (tamam):** XP kumar komutları: `.bahis`, `.slot`, `.rulet`. Ayrıntı aşağıda.
- **Faz 16 (tamam):** `.xpver` — sahibin özelden elle XP vermesi. Ayrıntı aşağıda.
- **Faz 17 (tamam):** `.devret` — kullanıcılar arası XP devri. Ayrıntı aşağıda.
- **Faz 18 (tamam):** `.çark` — günlük haklı şans çarkı ve oyun XP bonusu. Ayrıntı aşağıda.
- **Faz 19 (tamam):** yeni kumar: `.kazı`, `.blackjack`, `.mayın`, `.vs`, `.piyango`, `.çekiliş`, `.kumartop`. Ayrıntı aşağıda.
- **Faz 20 (tamam):** XP oyunları: `.tahmin`, `.karışık`, `.sayıoyunu`. Ayrıntı aşağıda.
- **Faz 21 (tamam):** XP ekonomisi: `.görev`, `.market`, `.soygun`. Ayrıntı aşağıda.
- **Faz 22 (tamam):** `.açıkartırma`. Ayrıntı aşağıda.
- **Faz 23 (tamam):** `.market` random key'leri. Ayrıntı aşağıda.
- **Faz 24 (tamam):** `.ödül`. Ayrıntı aşağıda.
- **Faz 25 (tamam):** `.banka` ve servet vergisi. Ayrıntı aşağıda.
- **Faz 26 (tamam):** `.sezon`. Ayrıntı aşağıda.
- **Faz 27 (tamam):** `.borsa`. Ayrıntı aşağıda.
- **Faz 28 (tamam):** `.kart`. Ayrıntı aşağıda.
- **Faz 29 (tamam):** `.market` vitrini. Ayrıntı aşağıda.
- **Faz 30 (tamam):** saatlik banka faizi, gerçekçi `.borsa`. Faz 25 ve Faz 27 bölümlerine işlendi.
- **Faz 31 (tamam):** web paneli ve günlük yedek. Ayrıntı aşağıda.
- **Faz 32 (tamam):** kumar kayıpları bot numarasının XP'sine gider. Ayrıntı aşağıda.
- **Faz 33 (tamam):** `.haber` parodi haberleri. Ayrıntı aşağıda.
- **Faz 34 (tamam):** `.kredi`, eksi bakiye ve kumar için 500 XP şartı. Ayrıntı aşağıda.
- **Faz 35 (tamam):** `.iflas`. Faz 34 bölümüne işlendi.
- **Faz 36 (tamam):** coin ve `.coinmarket`. Ayrıntı aşağıda.
- **Faz 37 (tamam):** coin kuru, haciz sigortası, `.tüik`, `.mülk`. Faz 36 bölümüne işlendi.
- **Faz 38 (tamam):** `.faizkararı`, `.teşvik`, artan oranlı vergi, panelde ekonomi kartı. Faz 36 bölümüne işlendi.
- **Faz 39 (tamam):** `.hapis`, `.kefalet`, `.seçim` (askıda), `.evlen`, `.boşan`, `.meslek`, `.çalış`, `.çete`, `.dava`, `.özet`. Ayrıntı aşağıda.
- **Faz 40 (tamam):** `.vergitop`, `.vergikaçır`, `.tüik` kasa ve maaş satırları. Faz 25 ve Faz 36 bölümlerine işlendi.
- **Faz 41 (tamam):** `.piyasa` olayları, `.yatırım`, `.tefeci`. Ayrıntı aşağıda.
- **Faz 42 (tamam):** `.plinko`, `.crash`, `.hilo`, `.kule`, `.yarış`, `.wordle`. Ayrıntı aşağıda.
- **Faz 43 (tamam):** `.istifa`, futbolcu onayı, `.coindevret`. Faz 36 ve Faz 39 bölümlerine işlendi.
- **Faz 44 (tamam):** yazılı tutarlar (`50 milyon`) ve `.devret hepsi`. Komut sözleşmesindeki `args` maddesine işlendi.
- **Faz 45 (tamam):** `.servet`, `.kumarkarnem`, `.tabu`. Ayrıntı aşağıda.
- **Faz 46 (tamam):** `.vampir`. Ayrıntı aşağıda.
- **Faz 47 (tamam):** `.pet`. Ayrıntı aşağıda.
- **Faz 48 (tamam):** sıfır atma betiği. Ayrıntı aşağıda.
- **Faz 49 (tamam):** `.seçim` geri döndü, bakanlıklar, `.hazine`, gizli `.darbe`. Ayrıntı aşağıda.
- **Faz 50 (tamam):** `.kripto` ve Suly. Ayrıntı aşağıda.
- **Faz 51 (tamam):** `.mülk devret` ve `.sustur`. Ayrıntı aşağıda.
- **Faz 52 (tamam):** `.kayyum`, Dışişleri ve ambargo, bakanlara günde 5 hak. Ayrıntı aşağıda.
- **Faz 53 (tamam):** günlük kumar kazanç tavanı. Ayrıntı aşağıda.
- **Faz 54 (tamam):** susturmayı dinlemeyenin varlığına el konur. Ayrıntı aşağıda.
- **Faz 55 (tamam):** panelin eksik kartları. Ayrıntı aşağıda.
- **Faz 56 (tamam):** `.coinver`. Ayrıntı aşağıda.
- **Faz 57 (tamam):** `.kumaraf`. Ayrıntı aşağıda.
- **Faz 58 (tamam):** panelde kumar ve `.panel`. Ayrıntı aşağıda.
- **Faz 59 (tamam):** kumarhane görünümü, ses ve animasyon. Faz 58 bölümüne işlendi.
- **Faz 60 (tamam):** kumarhanede yan menü, oyun başına sayfa, hesap bölümü; panelde kumar yasağı yok. Ayrıntı aşağıda.
- **Faz 61 (tamam):** panel blackjack'inde çift, böl, sigorta, teslim. Ayrıntı aşağıda.
- **Faz 62 (tamam):** slot geçiş hatası, lobide vurgun şeridi, telefonda alt menü. Ayrıntı aşağıda.
- **Faz 63 (tamam):** `.reborn`. Ayrıntı aşağıda.
- **Faz 64 (tamam):** `.wrapped`. Ayrıntı aşağıda.
- **Faz 65 (tamam):** `.poker`. Ayrıntı aşağıda.
- **Faz 66 (tamam):** panelde sosyal bölüm ve PWA. Ayrıntı aşağıda.
- **Faz 67 (tamam):** Web Push, paylaşım ve alıntı, #etiket ve gündem, emoji tepkileri, akış iyileştirmeleri. Ayrıntı aşağıda.
- **Faz 68 (tamam):** yorum yanıtı ve yorum tepkisi, her girişte bildirim izni ve iPhone kurulum rehberi. Ayrıntı aşağıda.
- **Faz 69 (tamam):** `.paylaş` ile WhatsApp'tan akışa, anket gönderisi, haftalık gazete. Ayrıntı aşağıda.
- **Faz 70 (tamam):** arama, DM'de yazıyor ve görüldü, hikâye yanıtı ve tepkisi, grup sohbeti, etkinlik, haftanın gönderisi. Ayrıntı aşağıda.
- **Faz 71 (tamam):** sosyal bölümün yeni görünümü ve SVG simgeler. Faz 66 "Tasarım" maddesine işlendi.
- **Faz 72 (tamam):** kalıcı panel oturumu, @ önerisi, düzenleme, kaydetme, sabitleme, çevrimiçi, durum, okundu çizgisi, tema, bahşiş, kazanç kartı, profil vitrini. Ayrıntı aşağıda.
- **Faz 73 (tamam):** `.sulymarket`, `.hack`, `.çete bas`, `.nft`. Ayrıntı aşağıda.
- **Faz 74 (tamam):** `.vurgun`, `.offshore`, `.izsür`, `.fidye`, `.muhbir`, sahte kimlik, gizemli kutu; panelde Suly borsası, SulyMarket ve NFT vitrini. Ayrıntı aşağıda.
- **Faz 75 (tamam):** SulyMarket'te anlık fiyat. Faz 73 bölümüne işlendi.
- **Faz 76 (tamam):** SulyMarket'e elit ve zero-day hacker, hackerlara zam. Faz 73 bölümüne işlendi.
- **Faz 77 (tamam):** duvarı delen hackerlar, 24 saatlik duvar, EMP, rüşvet, sahte pasaport, hileli zar, efsanevi mülk ve `.mülk yükselt`, yeni NFT serisi. Ayrıntı aşağıda.
- **Faz 78 (tamam):** panelde coin borsası, coin ve Suly'yi XP tutarıyla alma. Faz 74 bölümüne işlendi.
- **Faz 79 (tamam):** SulyMarket'e mantık bombası, kimlik hırsızlığı, casus yazılımı, soğuk cüzdan, ayarlı makine, nazar boncuğu, korsan yayın, sahte ihbar; Omar NFT'si. Faz 77 bölümüne işlendi.
- **Faz 80 (tamam):** banka kredileri, enflasyona bağlı limit. Faz 34 bölümüne işlendi.
- **Faz 81 (tamam):** panelde Şeker Fırtınası. Ayrıntı aşağıda.
- **Faz 82 (tamam):** `.şans` kişiye bağlı, panelde ve bütün kumar oyunlarında. Faz 42'deki "Sahip şansı" maddesine işlendi.
- **Faz 83 (tamam):** panelde Şeker Zinciri. Ayrıntı aşağıda.
- **Faz 84 (tamam):** Şeker Zinciri'nde süper parlak meyve, şeker yağmuru, ipucu. Faz 83 bölümüne işlendi.
- **Faz 85 (tamam):** Şeker Zinciri kazandırır: 5 çeşit, birleşim ek ödülü yok, ödeme insan oyuncuya göre. Faz 83 bölümüne işlendi.
- **Faz 86 (tamam):** panelde Yıldırım Kalesi. Ayrıntı aşağıda.
- **Faz 87 (tamam):** Suly piyasadan çıktı (kur döngüsü), alış kuru, `.tüik`'te Suly fiyatı. Faz 36 ve Faz 50 bölümlerine işlendi.
- **Faz 88 (tamam):** panelde Emlak: mülk al, sat, devret, animasyonlu yükseltme. Ayrıntı aşağıda.
- **Faz 89 (tamam):** `.kasa` (5 tier kasa ve anahtar), coinmarket'te kasa, taktik NFT serisi, Mistik; panelde Kasalar, Çark ve Coin Market. Ayrıntı aşağıda.
- **Faz 90 (tamam):** yönetim paneli 1. aşama: `.yonetim kod`, roller, ayarlar, duyuru, ekonomi ve kasa işlemleri, kayıt defteri. Ayrıntı aşağıda.
- **Faz 91 (tamam):** yönetim paneli 2. aşama: üyeler, devlet, kumarhane bakım modu, grup ayarları. Ayrıntı aşağıda.
- **Faz 92 (tamam):** yönetim paneli 3. aşama: sosyal moderasyon, zamanlanmış duyuru, yedek ve reborn. Ayrıntı aşağıda.
- **Faz 93 (tamam):** yönetim paneli 4. aşama: ekonomi grafikleri, uyarılar ve push, toplu işlem, fiyat ayarları, kayıt defterinde arama. Ayrıntı aşağıda.
- **Faz 94 (tamam):** aynı mesajın ikinci kez işlenmesi engellendi (mesaj kimliği). `messages.upsert` bölümüne işlendi.
- **Faz 95 (tamam):** sabit kalan ödüller kura bağlandı: çark, `.günlük`, `.görev`, kart setleri, sezon ve çete sezon ödülü. Ayrıntı aşağıda.
- **Faz 96 (tamam):** para sınırı 1 katrilyondan 1 kentilyona çıktı, yazılabilen tutar 100 kentilyon. Ayrıntı aşağıda.
- **Faz 97 (tamam):** İngilizce dil desteği, yeni kurulumda şans kapalı, faiz %0,5, `.roastsert` kapalı. Ayrıntı aşağıda.
- **Faz 98 (tamam):** web paneli ve loglar İngilizce. Faz 97 bölümüne işlendi.
- **Faz 99 (tamam):** `.toksik`. Ayrıntı aşağıda.
- **Faz 100 (tamam):** yaratıcı adı. Ayrıntı aşağıda.
- **Faz 101 (tamam):** SulyMarket katı anlık kurla ölçülür. Faz 73 bölümüne işlendi.
- **Faz 102 (tamam):** libsignal oturum dökümleri susturuldu, yeniden deneme sayacı kalıcı. Ayrıntı aşağıda.
- **Faz 103 (tamam):** sesli sticker teşhisi ve `.seslisticker`. Ayrıntı aşağıda.
- **Faz 104 (tamam):** kasalardan Suly. Faz 89 bölümüne işlendi.
- **Faz 105 (tamam):** 999 sekstilyon para tavanı, otomatik reborn oylaması, donmuş ekonomi. Ayrıntı aşağıda.
- **Faz 106 (tamam):** coin ve mülkle kumar (WhatsApp ve panel). Ayrıntı aşağıda.
- **Faz 107 (tamam):** panelde Sisli Liman (gizli rol grup oyunu). Ayrıntı aşağıda.
- **Faz 108 (tamam):** panelde coinle mayın, kule, hi-lo ve blackjack; slot makarası görünmüyordu; coinmarkete yeni ürünler, yeni mülkler. Ayrıntı aşağıda.
- **Faz 109 (tamam):** mülk bakımı, `.süs` (isim rengi ve rozet), çete üssü, `.müzayede`. Ayrıntı aşağıda.
- **Faz 110 (tamam):** SulyMarket katı Suly'ye, coinle satılanlar coin fiyat katına bağlandı. Ayrıntı aşağıda.
- **Faz 111 (tamam):** kumarhanede 3D: slot, kazı, Şeker Fırtınası ve Yıldırım Kalesi efektleri (three.js). Ayrıntı aşağıda.
- **Faz 112 (tamam):** kumarhanede 3D rulet çarkı ve blackjack masası. Faz 111 bölümüne işlendi.
- **Faz 113 (tamam):** kasa açılışında sandık sahnesi, geri süzülen şerit, ışınlı sonuç. Faz 89 "Açılış animasyonu" maddesine işlendi.
- **Faz 114 (tamam):** yönetim panelinde fiyat katları, günlük haklar ve bekleme süreleri. Ayrıntı aşağıda.
- **Faz 115 (tamam):** fiyat ve haklar grup bazında. Ayrıntı aşağıda.
- **Faz 116 (tamam):** `.kasa aç` ile toplu kasa açma (yalnızca WhatsApp). Ayrıntı aşağıda.
- **Faz 117 (tamam):** yönetim panelinde bot sahibi korunur. Ayrıntı aşağıda.
- **Faz 118 (tamam):** yönetim sahibe XP, coin ve kasa verebilir, alamaz. Faz 117 bölümüne işlendi.
- **Faz 119 (tamam):** T6-T10 kasalar, yeni NFT nadirlikleri ve kasa serisi; Suly NFT'si yalnızca T9 ve T10'dan. Ayrıntı aşağıda.
- **Faz 120 (tamam):** `.hacizall` 50 kat pahalı, coinin %15'ini de alır. Faz 36 bölümüne işlendi.
- **Faz 121 (tamam):** özelden `.sulymarket` birden çok ortak grupta grup id'siyle çalışır. Faz 73 bölümüne işlendi.
- **Faz 122 (tamam):** özelden `.hack` bütün ortak grupları listeler. Faz 73 bölümüne işlendi.
- **Faz 123 (tamam):** mülk anlık fiyattan sayılır, para tavanı 999 desilyon. Ayrıntı aşağıda.
- **Faz 124 (tamam):** `.hacizall delici`: sigorta delici. Faz 36 bölümüne işlendi.
- **Faz 125 (tamam):** `.hacizall` kişi başı 12 saatte bir. Faz 36 bölümüne işlendi.
- **Faz 126 (tamam):** büyük tutarların okunuşu (16,5 kentilyon). Ayrıntı aşağıda.
- **Faz 127 (tamam):** panelde tutarların okunuşu. Faz 126 bölümüne işlendi.
- **Faz 128 (tamam):** `.kaçak` (kaçak mal). Ayrıntı aşağıda.
- **Faz 129 (tamam):** SulyMarket ve Siber Savaş. Ayrıntı aşağıda.
- **Faz 130 (tamam):** Suly simgesi ve market kartları. Ayrıntı aşağıda.
- **Faz 131 (tamam):** panelin mobil düzeni. Ayrıntı aşağıda.
- **Faz 132 (tamam):** siber NFT serisi. Ayrıntı aşağıda.
- **Faz 133 (tamam):** piksel NFT serisi. Ayrıntı aşağıda.
- **Faz 134 (tamam):** Sisli Liman 2.5D iskele, 16 rol, mahkeme, canlı akış (SSE). Ayrıntı aşağıda.
- **Faz 135 (tamam):** Sisli Liman masası bütün ortak gruplardan görünür. Ayrıntı aşağıda.
- **Faz 136 (tamam):** Anadolu NFT serisi ve 50 yeni quiz sorusu. Ayrıntı aşağıda.
- **Faz 137 (tamam):** 3D Hologram NFT serisi ve yeni nadirlik. Ayrıntı aşağıda.
- **Faz 138 (tamam):** `.roket`: grubun ortak canlı crash turu, WhatsApp ve panel. Ayrıntı aşağıda.
- **Faz 139 (tamam):** `.tombala` ve `.bom` (WhatsApp ve panelin ortak masası), `.barbut`, `.penaltı`. Ayrıntı aşağıda.
- **Faz 140 (tamam):** yeni grupta küçük ekonomi (ekonomi seviyesi), `.başla`, panelde toplu kasa açma. Ayrıntı aşağıda.
- **Faz 141+:** yeni komutlar, her biri ayrı adım

### Faz 7 — Eğlence komutları

Ortak altyapı:

- `lib/dataset.js` — `data/*.json` okur, **bir kez** yükleyip önbelleğe alır,
  biçimi doğrular (boş olmayan string dizisi olmalı). Bozuk/boş/eksik dosyada
  `throw` etmez; komut kullanıcıya kısa Türkçe hata yazar, konsola detay düşer.
  Aynı içeriğin arka arkaya çıkmasını engellemek için sohbet+havuz başına son
  seçilenlerin küçük bir geçmişi bellekte tutulur (havuzun ~üçte biri kadar).
- `lib/target.js` — komutun hedef kullanıcısını çözer. Öncelik sırası:
  **mention → yanıtlanan mesajın sahibi → (varsa) yazılan numara**. Hiçbiri
  yoksa komuta göre ya kullanıcının kendisi hedef olur ya da kullanım metni
  yazılır. Mention hep `mentionOf()` ile üretilir, JID ham basılmaz.
- `lib/messageParser.js` artık `mentions` alanı da döner
  (`contextInfo.mentionedJid`); komutlar `contextInfo`'ya elle inmez.

Komutlar:

| Komut | Havuz | Not |
|---|---|---|
| `.saka` | `sakalar.json` | — |
| `.kader` | `kader.json` | — |
| `.fal` | `fallar.json` | — |
| `.haber` | `haberler.json` | büyük harf kalın, altında "parodihaber" etiketi |
| `.kim` | `sorular.json` | — |
| `.gününsözü` | `sozler.json` | **rastgele değil**: tarih seed'li, gün boyu aynı |
| `.iltifat` | `iltifatlar.json` | `{user}` → hedefin mention'ı |
| `.roast` | `roast.json` | `{user}` → hedefin mention'ı |
| `.roastsert` | `roastsert.json` | `{user}` → hedefin mention'ı; varsayılan kapalı, yönetim panelinden açılır (`ayar.yonetim:roastsertAcik`, Faz 97) |
| `.ship` | — | iki hedefin JID'inden hash, **deterministik** yüzde |
| `.zar` | — | 1-6 |
| `.coin` | — | yazı/tura |
| `.meme` | — | ücretsiz `meme-api.com`, API key yok |

`.gününsözü` seed'i **Europe/Istanbul** takvim gününden üretilir
(`Intl.DateTimeFormat` ile, sunucu saat dilimine güvenilmez). Aynı gün içinde
kaç kez çağrılırsa çağrılsın aynı söz döner.

`.ship` yüzdesi iki JID'in **sıralanmış** çiftinden FNV-1a hash ile üretilir:
sıra değişse de sonuç aynıdır ve bot yeniden başlayınca değişmez.

`.meme`, `.hava`, `.deprem`, `.döviz`, `.namaz` ve `.kripto` dış servise bağlı komutlardır
(son dördü `lib/http.js:getJson` kullanır). Zaman aşımı verilir
(`AbortSignal.timeout`), NSFW işaretli gönderi atlanır, servis düşükse
kullanıcıya "meme servisi şu an cevap vermiyor" yazılır — bot çökmez.

**`data/*.json` içeriği değiştirilmez.** Yeni içerik eklemek dosyaya satır
eklemektir; kod tarafı dosyaları yazmaz.

### Faz 8 — Grup komutları

- `lib/group.js` — `sock.groupMetadata()` sonucunu kısa süre (60 sn) önbelleğe
  alır. Her komutta yeniden sorulursa WhatsApp hız sınırına takılır.
  Ayrıca grup dışı kullanımı tek yerden reddeden yardımcıyı barındırır:
  özel sohbette grup komutu **çalışmaz**, kısa bir mesajla döner.
- `lib/activity.js` — sohbet başına "en son kim yazdı" halkasını bellekte tutar.

| Komut | Yapar |
|---|---|
| `.id` | Kullanan kişinin (ve sohbetin) JID'ini gösterir |
| `.pp` | Hedefin profil fotoğrafını gönderir; yoksa/gizliyse açıkça söyler |
| `.grup` | Grup adı, ID, üye/admin sayısı, oluşturulma tarihi |
| `.admin` | Adminleri mention'layarak listeler |
| `.üyeler` | Üye listesi (uzun listede sayfalanmadan, sade metin) |
| `.say` | Üye sayısı |
| `.etiket` | Tüm üyeleri mention'lar |
| `.etiket 3` | Rastgele 3 üyeyi mention'lar |
| `.kimvar` | **Son mesaj atan** aktif kullanıcılar |
| `.son` | Grupta en son yazan kişi |

**`.kimvar` "online" göstermez.** Baileys'te presence bilgisi ancak
`presence.subscribe` + `presence.update` ile, kişi bazında ve WhatsApp'ın
verdiği ölçüde gelir; "şu an grupta online olan herkes" güvenilir biçimde
çıkarılamaz. Bu yüzden komut **taklit etmez**: son N dakikada mesaj atanları
listeler ve çıktıda bunun "son aktivite" olduğunu açıkça yazar. Bu davranışı
"online listesi"ne çevirme.

### Faz 9 — İstatistik + XP/level (SQLite)

Projedeki **tek** veritabanı `data/stats.db`'dir; ikinci bir depolama sistemi
eklenmez.

- `lib/db.js` — `better-sqlite3` bağlantısı, WAL modu, şema kurulumu.
- `lib/stats.js` — sayaç güncelleme, XP, level hesabı, sorgular.

Şema (sohbet başına ayrı sayılır; grup istatistiği gruba aittir):

```
stats(chat_jid, user_jid, messages, stickers, voices, xp, last_seen)   PK(chat_jid,user_jid)
hours(chat_jid, user_jid, hour, count)                                 PK(chat_jid,user_jid,hour)
```

Kayıt noktası `lib/handler.js`'tir — prefix kontrolünden önce, `rememberName`
ile aynı yerde.

**Botun kendi mesajları sayılmaz.** `sock.sendMessage` ile giden her mesaj
`messages.upsert`'e `append` tipiyle geri düşer; ayıklanmazsa bot kendi
yanıtlarını bot sahibinin mesajı sayar ve `.son` hep botu gösterir. `index.js`
soketi kurduktan sonra `trackOutgoing(sock)` çağırır: giden mesajların id'leri
`lib/outgoing.js` içinde tutulur, handler bunlara bakıp atlar. Bu, `index.js`'in
Faz 9'da değişen tek yeridir. Bir mesaj tipi birden fazla sayaca
girmez: sticker sticker'a, ses (`audioMessage`, `ptt` olsun olmasın) sese,
kalan her şey mesaja.

XP: normal mesaj +1, sticker +2, ses +2. **Cooldown**: aynı kullanıcıya
cooldown süresi içinde gelen mesajlar sayaçlara işlenir ama XP vermez — spam
ile level kasılmasın. Cooldown bellekte tutulur (`Map`), diske yazılmaz.

Level formülü tek yerde (`lib/stats.js`): `level = floor(sqrt(xp / 50))`.
Bir sonraki seviyeye kalan XP de aynı fonksiyondan hesaplanır.

Yazma maliyeti: her mesajda hazırlanmış (`prepare`) UPSERT çalışır, sorgu her
seferinde yeniden derlenmez. `better-sqlite3` senkron olduğu için iki mesaj
aynı satırı yarıda kesemez — race condition yoktur. Okuma yapan komutlar
(`.stats`, `.profil`, `.top`) yazma yolundan bağımsızdır.

| Komut | Yapar |
|---|---|
| `.stats` | Hedefin mesaj/sticker/ses/en aktif saat/XP dökümü |
| `.profil` | Ad, level, XP, sayaçlar |
| `.top` | Sohbetteki en yüksek XP'li kullanıcılar, mention'lı |

`.stats` ve `.profil` hedefi: **mention → reply sahibi → komutu yazan**.

İstatistikler bot yeniden başlayınca kaybolmaz; kaybolan tek şey XP cooldown
haritasıdır (zararsız).

### Faz 10 — `.kelime` ve `.kimim` grup oyunları

Oyunlar `commands/` içine değil, **`games/` altına** yazılır; `commands/kelime.js`
ve `commands/kimim.js` yalnızca grup kontrolü yapıp oyunu başlatır.
`commands/index.js` klasörü düz taradığı için `games/*.js` komut sanılmaz.

```
games/gameManager.js  grup başına aktif oyun state'i, zaman aşımı, yanıt yönlendirme
games/kelime.js       kelime zinciri
games/kimim.js        karakter tahmini
games/kelimeler.json  başlangıç kelimeleri (elle yazılır, kod yazmaz)
games/kimim.json      karakter + ipucu + alternatif cevap havuzu (elle yazılır, kod yazmaz)
```

**Bir grupta aynı anda tek oyun.** `startGame()` zaten oyun varsa `null` döner,
komut "⚠️ Bu grupta zaten aktif bir oyun var." yazar. Durum yalnızca bellektedir;
bot yeniden başlayınca yarım oyunlar düşer — beklenen davranış.

#### Yanıt (reply) tabanlı cevap akışı

Oyun cevapları prefix taşımaz, bu yüzden `lib/handler.js` prefix kontrolünden
**önce** `handleGameReply()` çağırır. Kanca yalnızca şu koşulların tamamı
sağlanırsa mesajı tüketir: grup + aktif oyun + mesaj bir yanıt + yanıtlanan id
oyunun `lastMessageId`'si + gövde prefix ile başlamıyor. Aksi halde `false`
döner ve mesaj hiç dokunulmadan normal akışa devam eder.

`lastMessageId`, botun **en son** oyun mesajının id'sidir ve her yeni oyun
mesajından sonra `setLastMessage()` ile güncellenir. Eski oyun mesajına verilen
yanıtlar sessizce yok sayılır.

Kancanın `sentByBot` kontrolü zorunludur: botun kendi oyun mesajları `append`
olarak geri düşer ve `{ quoted: msg }` ile gönderildiği için alıntı taşır —
süzülmezse bot kendi cevabını oyuncu tahmini sanar.

#### `.kelime`

Kabul sırası: tek kelime mi → doğru harfle mi başlıyor → daha önce kullanıldı mı
→ TDK'de var mı. **Ağ isteği en sona bırakılır.** Geçersiz cevapta `currentWord`,
`requiredLetter`, `lastMessageId` ve zaman aşımı sayacı **değişmez**.

Aynı kişinin art arda kelime sınırı yoktur (bot sahibinin kararı, önceden 10'du).

Doğrulama `lib/turkishWords.js:isValidTurkishWord()` üzerinden yapılır; oyun kodu
TDK'yı bilmez. Birincil kaynak `sozluk.gov.tr/gts` (Node yerleşik `fetch`,
6 sn timeout): madde dizisi → geçerli, `{error: "Sonuç bulunamadı"}` → geçersiz.
Yedek kaynak `tdk-all-api` paketidir ama **şu an çalışmıyor** (aşağıya bak).

Servise ulaşılamazsa `WordServiceError` atılır ve **kelime geçersiz sayılmaz**;
kullanıcıya "servise ulaşılamıyor" yazılır, oyun aynı noktadan devam eder.
Sonuçlar `data/stats.db` içindeki `word_cache` tablosunda saklanır — yalnızca
kesin sonuçlar, hata asla önbelleğe girmez.

Zincir harfi `lastLetter()` ile bulunur: kelime `ğ` ile bitiyorsa bir önceki
harfe düşülür, çünkü Türkçede hiçbir kelime `ğ` ile başlamaz.

Karşılaştırmalar `toLocaleLowerCase('tr')` / `toLocaleUpperCase('tr')` ile
yapılır (`trLower` / `trUpper`); varsayılan locale "İ" ve "ı" harflerini bozar.

**Eşzamanlı iki cevap:** TDK isteği bir `await` noktasıdır. Kilit yerine
"await sonrası yeniden doğrulama" kullanılır: oyun `lastMessageId` ve
`currentWord`'ü await'ten önce not eder, sonra değişmiş mi diye bakar.
Değişmişse geç kalan cevap sessizce düşer — **ilk geçerli cevap kazanır.**

#### `.kimim`

`games/kimim.json` biçimi: `[{ name, aliases?[], hints[] }]`. Bozuk kayıtlar elenir, hiç
kullanılabilir kayıt kalmazsa komut kısa bir Türkçe hata yazar, bot çökmez.

İlk ipucu başlangıçta gösterilir, sonrakiler **her 3 yanlış tahminde** açılır.
Yanlış tahmin oyunu bitirmez ve süreyi **uzatmaz** — 1 saat, doğru cevap
gelmediği sürece işler. Doğru cevap oyunu bitirir.

Cevap eşleştirme tamamen yereldir, ağ kullanılmaz: Türkçe harfler ASCII'ye
katlanır (`ç→c, ğ→g, ı/İ→i, ö→o, ş→s, ü→u`), noktalama atılır. Tam ad, soyad
(en az 4 harf) ve "ad + soyad" kabul edilir. Yabancı aksanlar da atılır
(`Timothée` → `timothee`). Bu kurala uymayan bilinen adlar (`Ronaldo`, `Tayyip
Erdoğan`, `İbo`) kayda `aliases` olarak yazılır; alternatif yalnızca tam eşleşir.

#### Zaman aşımı ve XP

Her iki oyun da **1 saat** sonra kapanır (`OYUN_TIMEOUT_MS` ile denemede
kısaltılabilir). `.kelime`'de sayaç her geçerli kelimede sıfırlanır
(`touchGame`), `.kimim`'de yalnızca doğru cevap oyunu bitirir. Zaman aşımı
mesajı gönderilemese bile oyun mutlaka temizlenir, yoksa grup kalıcı olarak
"zaten aktif bir oyun var" durumunda kilitlenir.

XP `lib/stats.js:oyunOdulu()` ile verilir: oyun taban sayı yazar (kelime 30, tahmin 100), XP'ye
`lib/coin.js:oyunOlcegi()` çevirir, kur 2.300.000 iken 50 taban 230.000 XP eder ve ödül kurun karekökü kadar büyür (bot sahibinin kararı): doğrusal olsaydı ödül arzı, arz kuru, kur ödülü büyütüp enflasyonu hızlandırırdı.
Sezon puanı taban kalır, kurla büyüseydi mesaj ve görev puanını ezerdi. `addXp` elle XP içindir, kurla büyümez. `recordMessage`'ın 30 sn'lik cooldown'u burada uygulanmaz (oyun XP'si
kazanılmış XP'dir) ve `hours` tablosuna yazılmaz. `.stats`, `.profil` ve `.top`
aynı `stats.xp` sütununu okuduğu için ek iş yoktur.

`.oyunbitir` oyunu erkenden kapatır; **oyunu başlatan kişi**, **grup adminleri**
ve `OWNER_NUMBER` çalıştırabilir. Admin kontrolü `lib/group.js:isGroupAdmin()`
ile yapılır (60 sn önbellekli grup bilgisi; katılımcının `id`/`lid`/`jid`
alanlarının hepsine bakılır). Grup bilgisi alınamazsa kişi admin sayılmaz.
Başlatan kişi ve sahip için grup bilgisi hiç sorulmaz.

#### `tdk-all-api` neden yedek ve neden şu an ölü

Paket kelime başına yedi ardışık TDK isteği atar, zaman aşımı yoktur ve tüm
gövdesi boş bir `catch` içindedir. Bu yüzden hem "kelime yok" hem "servis çöktü"
durumunda `undefined` döner — ikisi ayırt edilemez. Dahası, çağırdığı uçlardan
biri (`terim?eser_ad=tümü`) 2026-08 itibarıyla bağlantıyı reddediyor, yani paket
**her kelime için** `undefined` döndürüyor. Bu nedenle:

- birincil yol doğrudan `fetch`'tir,
- paketten yalnızca **olumlu** sonuç kabul edilir, `undefined` "karar veremedim"
  sayılır,
- import dinamiktir; paket silinse bile bot açılışta patlamaz.

Paket kaldırılırsa `lib/turkishWords.js` içindeki `yedekSorgula()` silinir,
başka hiçbir yer etkilenmez.

### Faz 11 — Bekleme süresi, `.anket`, `.günlük`, `.quiz`

#### Komut bekleme süresi (`lib/cooldown.js`)

`lib/handler.js`, yetki kontrolünden sonra `checkCooldown()` çağırır. Anahtar
**kullanıcı + komut adı**dır (alias'lar aynı komuta düşer). Süre komut
dosyasındaki `cooldown` alanından (saniye) okunur, yoksa 3 sn. Ağır komutlar:
`.sticker`/`.al`/`.tts`/`.meme`/`.anket` 10 sn, `.etiket` 30 sn.

- Bekleme penceresinde **ilk** reddedilen denemeye bir kez "⏳ biraz yavaş"
  yazılır, sonrakiler sessizce düşer — her spam'e cevap vermek de spam olurdu.
- Süre komut çalışmadan **önce** başlar: komut hatalı kullanılsa da bekleme
  işler. Bilinçli: aksi halde eşzamanlı iki çağrı ikisi de geçer.
- Bot sahibi (`OWNER_NUMBER`) muaftır.
- Oyun cevapları komut değildir, bekleme süresinden etkilenmez.

#### `.anket`

`.anket Soru | a | b | c` → Baileys'in yerel `poll` mesajı, tek seçimli
(`selectableCount: 1`). 2-12 seçenek; aynı seçenek iki kez yazılırsa reddedilir.
Oylar WhatsApp'ta kalır, bot oyları okumaz/saymaz.

#### `.günlük`

Günde bir kez XP. Gün sınırı `.gününsözü` ile aynıdır: `istanbulDay()`
(Europe/Istanbul). Ödül tabanı `100 + 25 × (seri − 1)`, seri 7'de tavan (250); XP'ye `oyunOlcegi` çevirir (Faz 95). Dün
alınmadıysa seri 1'e döner. Hesap tek yerde: `lib/stats.js:claimDaily()`.

```
daily(chat_jid, user_jid, last_day 'YYYY-MM-DD', streak)   PK(chat_jid,user_jid)
```

Okuma + yazma + XP ekleme tek transaction'dadır. XP `stats.xp`'ye gider;
`.profil`/`.top` ek iş olmadan görür.

#### `.quiz`

`games/quiz.js` + `games/quiz.json` (`[{ question, options[2-4], answer }]`,
`answer` seçeneklerden birinin **metni**; tutmayan kayıt elenir). Seçenek
sırası her oyunda karışır.

- Cevap harf (`b`, `B)`), sıra numarası (`2`) ya da seçeneğin kendisi olabilir.
  Anlaşılmayan yanıta kısa bir hatırlatma yazılır, hak yanmaz.
- **Kişi başı tek hak**: yanlış cevap veren o soruda tekrar deneyemez —
  şıkları sırayla deneyerek kazanılmasın.
- Süre 10 dk: `startGame` state'inde `timeoutMs` verilirse `gameManager` onu
  kullanır; `OYUN_TIMEOUT_MS` daha kısaysa o kazanır. Diğer oyunlar 1 saatte.
- Doğru cevap taban +50 (`oyunOdulu`).

### Faz 12 — LID sahip, susturma, `.dc`, `.efekt`, `.hava`, `.düello`, `.seç`, `.hesap`

#### Susturma (`.sus` / `.konuş`, `lib/mute.js`)

Yalnızca grup adminleri ve `OWNER_NUMBER`. Durum `muted_chats` tablosundadır,
yeniden başlatmada korunur (yoksa her çökmede bot kendiliğinden konuşmaya başlar).

```
muted_chats(chat_jid PK, muted_at ms)
```

`lib/handler.js` susturulmuş grupta: sayaçlar **işlemeye devam eder**, oyun
cevap kancası çağrılmaz, komutlar düşer. Tek istisna `worksWhenMuted: true`
taşıyan komuttur (`.konuş`). `.sus` aktif oyunu da kapatır, aksi halde zaman
aşımı mesajı susturulmuş gruba kendiliğinden düşer.

#### `.efekt` ve `lib/audio.js`

`lib/audio.js:toVoiceNote()` ffmpeg ile her sesi ogg/opus sesli mesaja çevirir;
`.tts` ve `.efekt` aynı fonksiyonu kullanır. `.efekt` yanıtlanan `audioMessage`'ı
indirir, `-af` filtresi uygular; girdinin yalnızca ilk 60 sn'si işlenir (`-t`
girdiden önce, `areverse` tüm sesi belleğe aldığı için). Yeni efekt =
`commands/efekt.js` içindeki `EFEKTLER`'e bir satır.

#### `.dc`

`data/dogruluk.json` ve `data/cesaret.json` (düz string dizisi, elle yazılır).
`.dc d` / `.dc c` türü seçer, yoksa rastgele. Hedef: mention → reply sahibi →
komutu yazan.

#### `.hava`

Open-Meteo (API key yok, 6 sn timeout). Geocoding ilk sonucu küçük bir köy
olabildiği için ("Kadıköy" → Yalova'da bir köy) ilk 5 sonuçtan **nüfusu en
büyük** olan seçilir.

#### `.düello`

`games/duello.js`. İki oyuncu aynı tam sayılı işlemi görür (+, −, ×). Yalnızca
iki oyuncunun yanıtı sayılır, seyirci yanıtı yok sayılır. Kişi başı tek hak;
ikisi de yanarsa berabere biter. Galibe +50 XP, süre 2 dk (`timeoutMs`).

#### `.hesap` ve `lib/calc.js`

Elle yazılmış özyinelemeli ayrıştırıcı: `+ - * / % ^ ( )`, `×`/`x`, `÷`/`:`,
ondalık virgül. **`eval`/`Function` kullanılmaz** — grupta herkes yazabildiği için
girdi asla kod olarak çalışmamalı. Sıfıra bölme / sonsuz sonuç `CalcError` olur.

### Faz 13 — Kategoriler, testler, medya ve bilgi komutları

#### Görsel komutları

- `.foto <efekt>` — yanıtlanan `imageMessage`'a `sharp` efekti (sb, sepya, bulanık,
  keskin, ayna, ters, negatif, piksel). Önce `rotate()` (EXIF yönü) ve en fazla
  1280 px'e küçültme. `EFEKTLER` dışa açıktır, `test/foto.test.js` her efekti dener.
- `.yaz <metin>` — `lib/quote.js:renderTextSticker()`: beyaz kalın yazı, siyah
  kopyanın 8 yöne kaydırılmasıyla kenarlık (pango'da stroke yok), sonra
  `imageToSticker`. Metin yazılmazsa yanıtlanan mesajın metni kullanılır.

#### Bilgi komutları (API key yok)

| Komut | Servis | Not |
|---|---|---|
| `.deprem` | AFAD `apiv2/event/filter` | Tarihler UTC gönderilir/gelir, İstanbul saatine çevrilir. Varsayılan son 24 saat 2.5+, `.deprem 4` son 7 gün |
| `.döviz` | Frankfurter (ECB) | Günlük referans kur, anlık değil; EUR tabanlı gelir, TL'ye çevrilir |
| `.namaz` | Aladhan `timingsByAddress`, `method=13` | Diyanet hesabı; imsak = `Fajr` (Aladhan'ın `Imsak` alanı 10 dk ihtiyatlıdır, kullanılmaz). Bulunamayan adres 400 döner |

#### Eğlence ve istatistik

- `.8top` — `data/8top.json`, rastgele.
- `.burç` — `data/burclar.json`; seçim `fnv1a(burç|istanbulDay())`, yani aynı gün
  aynı burç aynı yorumu ve aynı yıldızları alır (`.gününsözü` gibi).
- `.rozet` — hiçbir şey saklamaz; `stats`, `hours` ve `daily`'den hesaplar. Yeni
  rozet = `commands/rozet.js:ROZETLER`'e bir satır. Seri için
  `lib/stats.js:getDailyStreak()` (son ödül bugün ya da dün değilse 0).

### Faz 14 — Alternatif cevaplar, `.emoji`, `.adamasmaca`

#### `.emoji`

`games/emoji.js` + `games/emoji.json` (`[{ emoji, type, answer, aliases?[] }]`,
`type` başlangıçta gösterilir: Film/Dizi/Şarkı). Eşleştirme `.kimim`'in
`katla()`'sını kullanır ama **yalnızca tam eşleşme** kabul eder — soyad kuralı
yok, "Kurtlar Vadisi" için "vadisi" geçmez. Yabancı yapımlar Türkçe adıyla
sorulur, bilinen özgün adı `aliases`'a yazılır. Her 3 yanlışta ipucu: önce harf
kalıbı (`_ _ _ _   _ _ _`), sonra baş harfler. Süre 10 dk (`timeoutMs`), +50 XP.

#### `.adamasmaca`

`games/adamasmaca.js`; ayrı havuz yok, `games/kelimeler.json`'daki 4-10 harfli
kelimeler kullanılır. Yanıt tek harf ya da tek kelime olmalı, başka her şeye
kısa bir hatırlatma yazılır ve ceza verilmez. Tekrar edilen harf ceza almaz;
yanlış harf ve yanlış kelime tahmini 1 yanlış sayılır, 6'da oyun biter.
Değerlendirme (`tahminEt`) senkron olduğu için eşzamanlı iki tahmin sırayla
işlenir. Süre her tahminde sıfırlanır (`touchGame`), 10 dk tahmin gelmezse
kapanır. Kelimeyi tamamlayan ya da bilen +50 XP.

### Faz 15 — XP kumarı (`.bahis`, `.slot`, `.rulet`)

Para birimi `stats.xp`'dir; ayrı bakiye tablosu yok. Oyun mantığı saf
fonksiyonlar olarak `lib/kumar.js`'tedir (rastgelelik `crypto.randomInt`,
testte dışarıdan verilir), üç komutun ortak akışı `kumarOyna()`'dadır.

- Bakiye kontrolü + çekiliş + XP yazımı tek transaction'dadır
  (`lib/stats.js:bahisOyna()`): çekiliş ancak XP yetiyorsa yapılır, aynı XP iki
  bahse basılamaz. Net fark `floor(miktar × çarpan) − miktar` olarak eklenir.
- XP hiçbir zaman negatife düşmez (bahis ≤ bakiye). Kaybeden seviye de düşer.
- En az 10 XP; `hepsi` / `yarısı` kabul edilir. Komut bekleme süresi 5 sn.
- Yazı-tura adildir (2x). Rulet Avrupa ruletidir (tek sıfır, renk/tek-çift 2x,
  sayı 36x). Slot'un beklenen dönüşü ~%96'dır; sembol ağırlığı ya da çarpanı
  değişirse `test/kumar.test.js` beklenen dönüşü %90-100 aralığında tutar.
- Grup komutudur; kasa her grupta ayrıdır (XP gibi).

### Faz 16 — `.xpver`

`.xpver <grup id> <numara> <miktar>`: `ownerOnly` **ve yalnızca özel sohbet**.
`hidden: true` taşır: `.help` onu sahibe bile listelemez, `.help xpver` "böyle
bir komut yok" der (sahip `.help`'i grupta yazınca liste herkese görünür).
Kullanımı yalnızca README'dedir.
Grupta yazılırsa sahip için bile sessizce düşer (yalnızca loglanır) — kimin XP
bastığı grupta görünmesin. Eksi miktar XP alır, `lib/stats.js:xpAyarla()` sıfırın
altına indirmez.

Numara doğrudan istatistik anahtarı **yapılmaz**: LID'li gruplarda istatistikler
"...@lid" kimliğiyle tutulur. `lib/group.js:uyeKimligiBul()` grup üyelerinde
numarayı (`id` ya da `jid` alanı) arar ve üyenin `id`'sini döner. WhatsApp
numarayı vermiyorsa üye bulunamaz ve hiçbir şey yazılmaz; bu durumda `.id @kişi`
çıktısındaki "...@lid" kimliği numara yerine verilebilir (üyelik yine doğrulanır).

### Faz 17 — `.devret`

`.devret @kişi <miktar>` (ya da mesaja yanıtla `.devret <miktar>`): gönderenin
XP'si hedefe geçer. `.devret @a @b <miktar>` yalnızca sahip içindir (`isOwner`,
yani `.env`'deki sahip; grup kurucusu ya da admini değil), iki etiketli kullanımı
sıradan üye yazarsa reddedilir. Sözdizimi bilerek `details`'te yok, README'dedir.

- Toplam XP değişmez: `lib/stats.js:xpDevret()` bakiye kontrolü ve iki yazmayı tek
  transaction'da yapar. Sahip de kaynağın bakiyesini aşamaz; XP basmak `.xpver`'in işi.
- `last_seen` değişmez (`xpAktar`): devir alan kişi mesaj yazmış görünmesin.
- Hedef `uyeKimligiBul()` ile gruptaki üye kimliğine çevrilir; üye değilse devir yapılmaz.
- `hepsi`/`yarısı` kaynağın o anki cüzdanıdır, sahip başkası adına da kullanabilir.
- `mentionedJid` sırasına güvenilmez: XP'nin yönü `etiketSirasi()` ile metindeki
  sıradan çıkar.

### Faz 18 — `.çark`

Ödül tablosu ve hak hesabı saf fonksiyonlar olarak `lib/cark.js`'tedir; yazma
`lib/stats.js:carkOyna()`'da tek transaction'dır. Grup komutudur.

```
cark(chat_jid, user_jid, window_start ms, spins, bonus_percent, bonus_until ms)   PK(chat_jid,user_jid)
```

- **Hak:** 24 saatte 2 ücretsiz çevirme. Pencere ilk ücretsiz çevirmeyle başlar;
  takvim günü kullanılmaz, yoksa gece yarısının iki yanında 4 hak kullanılabilirdi.
- **Ekstra:** `.çark ekstra` kur 2.300.000 iken 2.500.000 XP'dir (`EKSTRA_FIYATI`), `kurOlcegi()` ile kurla büyür,
  günde en çok 3 kez alınır (`cark_ekstra(chat_jid, user_jid, day, adet)`, bot sahibinin kararı): oyunlar kurla
  ödül verdiği için bonus sınırsız ve ucuz olursa XP basardı. Ücretsiz hak varken ekstra istense de
  XP alınmaz. Tek çevirmenin beklenen XP'si ücretin altında kalmalı; `test/cark.test.js` bunu denetler.
- **Bonus:** `addXp()` aktif bonusu uygular ve kazanılan miktarı döner, oyunlar mesajda
  bunu gösterir. `addXp` yalnızca oyun ödülü içindir; başka XP yolu bonus almaz.
  Ödüller katlıdır (3/5/10 kat): oyunlar o zaman 3-10 XP verdiği için %20 gibi yüzdeler
  yalnızca +1 XP ediyordu. `bonus_percent` yine yüzde tutar (200 = 3 kat). Yeni bonus
  gelince güçlü olan kalır, süre 1 saate döner.

### Faz 19 — Yeni kumar komutları

```
kumar(chat_jid, user_jid, won, lost, games)   PK(chat_jid,user_jid)
piyango(chat_jid, user_jid, xp)               PK(chat_jid,user_jid)
```

- **Karne:** bütün kumar sonuçları `kumarKaydet()` ile `kumar` tablosuna düşer,
  `.kumartop` buradan okur. Yeni kumar oyunu bu yoldan geçmelidir.
- **`.kazı`:** tek adımlı, `kumarOyna()` kullanır. Önce ödül çekilir, kart sonra ona
  göre dizilir; beklenen dönüş %95.
- **`.blackjack`, `.mayın`:** oyun katmanındadır (`games/`), gruptaki tek oyun yuvasını
  3 dk tutar, yalnızca başlatan kişi oynar. Bahis `xpCek()` ile baştan alınır,
  `kumarOde()` ile kapanır. Bot yeniden başlarsa yarım oyundaki bahis yanar.
- **Elle bitirme iade değildir:** `.oyunbitir` ve zaman aşımı eli `dur`, mayını `çek`
  sayar. İade olsaydı kötü eli gören başlatan kişi `.oyunbitir` ile kaçardı.
- **`.vs`:** XP'ye yalnızca kabulde dokunulur; bakiyeler `vsOyna()` transaction'ında
  yeniden denetlenir. `vs` önceden `.düello`'nun alias'ıydı, oradan kaldırıldı.
- **`.piyango`:** şans yatırılan XP oranındadır. Biletler gerçek XP olduğu için
  kalıcıdır. `.çekiliş` yalnızca admin ve sahip içindir, en az 2 kişi gerekir.

### Faz 20 — `.tahmin`, `.karışık`, `.sayıoyunu`

Üçü de `games/` altındadır, XP'yi `addXp()` ile verir (`.çark` bonusu işler).

- **`.karışık`:** havuz `games/kelimeler.json`, en az 4 harf. Her 3 yanlışta baştan bir harf açılır.
- **`.sayıoyunu`:** hedef sayılardan gerçekten hesaplandığı için her bulmacanın çözümü
  vardır. İşlem `islemDenetle()` ile denetlenir, hesabı `lib/calc.js` yapar; `eval` yok.
  `^`, `%` ve ondalık kabul edilmez.

### Faz 21 — `.görev`, `.market`, `.soygun`

```
gorev(chat_jid, user_jid, anahtar, day, sayac, alindi)    PK(chat_jid,user_jid,anahtar)
market(chat_jid, user_jid, unvan, kalkan_until ms)        PK(chat_jid,user_jid)
soygun(chat_jid, user_jid, day, deneme, korunma_until ms) PK(chat_jid,user_jid)
```

- **`.görev`:** tanımlar `lib/gorev.js`'tedir, gün hash'ine göre 5 görevden 3'ü çıkar.
  Sayaçlar `gorevIlerlet()` ile stats yazma yollarında artar (`recordMessage`, `addXp`,
  `kumarKaydet`, `carkOyna`, `soygunYap`). Bot kendiliğinden mesaj atmadığı için ödül
  `.görev` yazılınca verilir. Satır gün değişince sıfırlanır, tablo büyümez.
- **`.market`:** yeni ürün `lib/market.js:URUNLER`'e bir satır. `fiyat` kur 2.300.000 iken geçerli XP'dir, gerçek fiyat `lib/coin.js:kurOlcegi()` ile anlık kura göre hesaplanır (bot sahibinin kararı). Key ve vitrin de `kasaAc()`'ta aynı ölçeği alır, key'in XP ödülleri `odulOlcekle()` ile büyür: fiyat tek başına büyürse key beklentisi bozulur, ödül tek başına büyürse XP basılır. XP'nin ekonomiden çıktığı
  ana yerdir. Bonus ürünü `.çark` bonusuyla aynı alanı yazar, çark hakkına dokunmaz.
- **`.soygun`:** kurallar `lib/soygun.js`'tedir. Toplam XP değişmez. Engeller (kalkan,
  korunma, bakiye) deneme hakkı yakmaz. Başarıyla soyulan kişi 6 saat korunur.

### Faz 22 — `.açıkartırma`

`games/acikartirma.js`. Teklif yalnızca sayıdır; **bot XP aktarmaz ve teklifi tahsil
etmez**, süre bitince kazananı yazar, satıcı `.devret` ile kendisi gönderir. Bu bilinçli:
"otomatik aktarım" eklenmemeli.

- Satıcı yalnızca sahip olduğu XP'yi çıkarabilir; sahip muaftır, sonradan `.xpver` kullanabilir.
- Oyun yuvasını süre boyunca tutar. Diğer oyunların aksine `setLastMessage` teklifte
  çağrılmaz: herkes baştaki mesaja yanıt verir, yoksa aynı anda yazanların teklifi düşerdi.
- Her çağrı tüm gruba bildirim düşürdüğü için bekleme süresi 60 sn.

### Faz 23 — Random key'ler

`lib/kasa.js:KASALAR`, `URUNLER`'in sonuna eklenir: `.market al <numara>` ile açılır, açma
`lib/stats.js:kasaAc()`'ta tek transaction'dır. Yeni ödül = `oduller`'e bir satır.

- Satın alma sınırsızdır: her key'in beklenen XP'si fiyatının altında kalmalı,
  `test/ekonomi.test.js` denetler. Ağırlıkların toplamı 100'dür.
- Çıkan unvan var olan unvanı ezmez, yerine `yedekXp` verilir: pahalı unvan şansla silinmesin.
- Fazladan çark/soygun hakkı, harcanan hak sayısını eksiye indirir. Çark penceresi kapalıysa
  açılır, yoksa `hakDurumu()` eski sayıyı yok sayardı.
- Kumar karnesine ve `.görev` kumar sayacına yazılmaz: ödül XP olmayabilir.

### Faz 24 — `.ödül`

```
odul(chat_jid, user_jid, xp)   PK(chat_jid,user_jid)
```

Ödül `soygunYap()` içinde başarılı soygunda hırsıza geçer. %10 kesinti yanar. Başında ödül
olan kişiye `MIN_KURBAN_XP` uygulanmaz, yoksa fakir birinin ödülü sonsuza dek kalırdı.
`ödül` önceden `.günlük`'ün alias'ıydı, oradan kaldırıldı.

### Faz 25 — `.banka` ve servet vergisi

```
banka(chat_jid, user_jid, bakiye, faiz_saat, faiz_artik, bekleyen, vergi_day, son_vergi)   PK(chat_jid,user_jid)
```

Kurallar `lib/banka.js`'te saftır. Faiz saatliktir (yeni grupta %0,5, Faz 97'den önce kurulan gruplarda %15; sahip `.faizkararı` ile grup başına değiştirir), bileşiktir ve bakiyenin tamamına
işler, tavan yoktur. XP bastığı için boşta en çok 7 günlük (168 saat) birikir ve `.banka`
yazılınca işlenir. 1 XP'yi bulmayan küsurat `faiz_artik`'te devreder, yoksa küçük bakiye her
saat bakınca hiç faiz alamazdı. Faiz saat başlarında işler. O saat diliminde yatırılan para `bekleyen`'dedir, ilk saat başında faiz almaz: yoksa
saat başına bir dakika kala yatıran tam saatin faizini alırdı. Her işlem önce faizi işlediği için `bekleyen` hep `faiz_saat` dilimine aittir. Çekimde önce o düşer.
`BANKA_TAVANI` (1 kentilyon, Faz 96'dan önce 1 katrilyon) kaldırılmaz: faiz bileşik olduğu için tavansız bakiye günler içinde Infinity'ye gider.
Çekimdeki %5 ile vergi bot hesabına gider (Faz 32).

Vergi artan oranlıdır (`servetVergisi`, dilimler `VERGI_DILIMLERI`, coin kuru cinsinden), cüzdan ve banka birlikte sayılır, önce cüzdandan alınır, bot muaftır.
Vergi `recordMessage()` içinde kişinin günün ilk mesajında kesilir: komutla kesilseydi
kaçılabilirdi. Bot kendiliğinden yazmadığı için vergiyi `.banka` gösterir. Mesaj başına DB'ye
gidilmesin diye denetim bellektedir, yeniden başlatmada `vergi_day` çift kesintiyi önler.

Kesilen her vergi `vergi(chat_jid, user_jid, toplam)` tablosunda birikir, `.vergitop` buradan okur. Tablodan önceki vergiler kayıtlı değildir.

`.vergikaçır` `vergi_kacak(chat_jid, user_jid, aktif, sonuc, tutar)` tablosuna plan yazar. Komut da mesaj olduğu için o günün vergisi çoktan kesilmiştir, plan bir sonraki kesime işler. Zar `vergiAl()` içinde atılır (`kacisSonucu`). Bot kendiliğinden yazmadığı için sonuç `.vergikaçır` yazılınca görünür. Yakalanmanın beklentisi vergiden kötü kalmalı (%60, 3 kat), yoksa herkes her gün kaçardı.

### Faz 26 — `.sezon`

```
sezon(chat_jid, user_jid, hafta, puan)           PK(chat_jid,user_jid,hafta)
sampiyon(chat_jid, user_jid, kez, son_hafta)     PK(chat_jid,user_jid)
```

Puan `sezonPuani()` ile yazılır: `recordMessage`, `addXp`, `claimDaily`, `gorevTopla`. Kumar ve
soygun bilerek girmez, yoksa zengin hep kazanırdı. Hafta `haftaAnahtari()` ile pazartesi başlar.
Kapanış `sezonDurumu()` içindedir ve yeni haftadaki ilk `.sezon`'da olur; ödül ve silme aynı
transaction'da olduğu için çift ödeme olmaz. Şampiyonluk unvan değildir, satın alınan unvanı ezmez.

### Faz 27 — `.borsa`

```
borsa(chat_jid, hisse, fiyat, onceki, adim, haber, haber_adim)   PK(chat_jid,hisse)
portfoy(chat_jid, user_jid, hisse, adet, maliyet)            PK(chat_jid,user_jid,hisse)
```

Hisseler `lib/borsa.js:HISSELER`'dedir. Fiyat, her grupta ayrı, simetrik rastgele yürüyüştür ve
`.borsa` çağrılınca geçen 15 dakikalık adımlar kadar ilerler (en çok 48 saat). Gerçekçiliği üç
yönsüz parça verir: 6 saatte bir değişen piyasa havası (`piyasaHavasi()`, sertliği belirler,
hash'le çıkar, saklanmaz), bütün hisseleri birlikte iten ortak hareket ve fiyatı sıçratan haberler.
**Ortalamaya dönen, trendi süren ya da tabanı olan bir fiyat yazılmamalı:** üçünde de "düşükte al,
yüksekte sat" XP basar. Bu yüzden hisse tabanda durmaz, batar ve paylar silinir. Kumar karnesine
yazılmaz. Her adım bir işlem günü kadar serttir (bot sahibinin kararı, gerçekçi hali sıkıcıydı): oynaklık
yüksek olduğu için hisseler sık batar, bu beklenen davranıştır.

### Faz 28 — `.kart`

```
kart(chat_jid, user_jid, no, adet)   PK(chat_jid,user_jid,no)
```

Kartlar `lib/kart.js`'tedir, `no` veritabanına yazılır: **sıra değiştirilmez**, yeni set sona eklenir.
Key'den çıkar (`kasaCek()` kartı çözer, `kasaAc()` yazar). Nadir kart darboğaz olduğu için kartın
değeri `set ödülü / setCekisi` sayılır ve key beklenti testine girer; set ödülü artırılırsa test uyarır.
Takasta bot XP'ye dokunmaz, aynı `.açıkartırma` gibi karşılık `.devret` ile verilir.

### Faz 29 — Haftalık vitrin

```
vitrin(chat_jid, hafta, user_jid)   PK(chat_jid,hafta,user_jid)
```

Ürünler `lib/vitrin.js:VITRIN`'dedir, `vitrinUrunu()` hafta hash'iyle seçer. Satış `kasaAc()`
üzerinden `vitrinHafta` ile yapılır, ödül key ödülleriyle aynı biçimdedir. Satır sayısı satılan
stoktur, eski haftalar satışta silinir. Liste numarası `URUNLER`'in hemen sonrasıdır, `URUNLER`'e
girmez: yeni ürün eklenince numarası kayar.

### Faz 31 — Web paneli

Numara ban yese ya da grup dağılsa da veriler görülsün diye vardır. Bottan ayrı süreçtir, WhatsApp'a
hiç bağlanmaz, istatistikleri `data/stats.db`'den **salt okunur** okur. Yazan özellikler kumarhane (Faz 58), sosyal bölüm (Faz 66), oturum tablosu (Faz 72) ve yönetim panelidir (Faz 90); kumarhane, sosyal bölüm ve yönetim paneli bot sahibinin kararıdır; başka veri değiştiren panel özelliği eklenmez.
Yeni npm paketi yoktur: Node `http` + sunucuda üretilen HTML + `panel/stil.css`.

```
panel/index.js     başlatma, saatlik yedek denetimi
panel/sunucu.js    HTTP, giriş, çerez
panel/guvenlik.js  scrypt, deneme sınırı, oturumlar
panel/veri.js      bütün sorgular
panel/kumar.js     kumarhane: oyun eli ve XP yazımı (Faz 58)
panel/oyunSayfalari.js  kumarhane HTML
panel/kumarhane.css  kumarhane stili ve animasyonlar
panel/oyun.js      kumarhane betiği: sayfa yenilemeden oynama, ses
panel/sayfalar.js  HTML
panel/yedek.js     günlük yedek
```

- **HTML yalnızca `h` şablonuyla üretilir.** Değerleri o kaçırır. WhatsApp adını üye kendisi yazar,
  elle birleştirilen HTML XSS açar. CSP satır içi betiğe kapalıdır: tek betik kumarhanenin `panel/oyun.js` dosyasıdır (Faz 59), istatistik sayfalarında JavaScript yoktur.
- **Panel yalnızca 127.0.0.1'i dinler**, dışarıya sunucudaki nginx açar, HTTPS'i certbot verir (`nginx-panel.conf.example`). `0.0.0.0` yapılmaz: gerçek IP
  `X-Forwarded-For`'dan okunduğu için doğrudan erişim deneme sınırını atlatırdı.
- **Şifre elle seçilmez**, `npm run panel:sifre` 24 karakter üretir. `.env`'e yalnızca scrypt özeti girer.
- **Deneme sayacı şifreye bakılmadan önce artar:** IP başına 5 hak, sonra 15 dk kilit, her kilit iki
  katına çıkar (en çok 24 saat). Genel sınır 10 dakikada 30 deneme. Sınır dolunca açık oturumlar etkilenmez.
- Oturumlar `panel_oturum`'a da yazılır (Faz 72), panel yeniden başlayınca (`pm2 restart`) kimse düşmez. Tabloda jetonun kendisi değil sha256 özeti durur. Süre 7 gün, süresi dolanlar yeni oturum açılınca silinir. Çıkış yapan ve şifre değiştiren (`surum`) yine düşer.
- **Yedek:** panel açıkken günde bir `data/yedek/`'e alınır, 14 tane kalır. Aynı sunucuda durduğu için
  sunucu ölürse gider; bu yüzden panelde indirme düğmesi vardır.
- Banka ve portföy son işlenen değerdir: panel faiz işlemez, borsayı ilerletmez.
- Panel yazamadığı için grafik verisini bot yazar: `gecmis` (`recordMessage`, kişinin günlük mesajı ve
  XP'si), `borsa_gecmis` (`borsaGuncelle`, saat başı fiyat, 30 gün; yalnızca `.borsa` kullanılınca dolar),
  `gruplar` (`groupMetadata`, grup adı; `lib/handler.js` süreç başına bir kez sorar).
- Rozetler `lib/rozet.js`'tedir, `.rozet` ve panel ortak kullanır. Rekorlar `panel/veri.js:REKORLAR`'dadır.
- `/hisse` mum ve çizgi grafiğini sunucuda SVG olarak çizer. Yalnızca saat başı kapanış saklandığı için mumlar bu kapanışlardan türetilir. JavaScript olmadığı için ayrıntı SVG `<title>` ve fiyat tablosundadır. SVG'deki yazı küçülmesin diye grafik dar ve geniş iki boyutta üretilir, CSS seçer.
- `stil.css` tarayıcıda 1 saat önbelleklenir, bu yüzden adresi içerik özetiyle sürümlüdür (`STIL_SURUMU`). Sürüm kaldırılırsa güncellemeden sonra yeni HTML eski stille açılır. Panel denenirken CSS sayfaya gömülmez, gerçek sunucudan yüklenir.
- CSP satır içi `style` kabul etmez: yüzdeler SVG öznitelikleri ya da `<progress>` ile çizilir.

### Faz 32 — Bot hesabı

Bot hesabı, QR ile bağlı numaranın `stats` satırıdır: `jidNormalizedUser(sock.user.id)`, yani
`parseMessage`'ın bot numarasından yazılan mesaja verdiği kimlik. Ayrı tablo yoktur.

Bota karşı oynanan kumarda (`bahisOyna`, `kumarOde`) kaybedilen XP, banka çekim kesintisi, servet
vergisi ve borsa komisyonu `botaYaz()` ile o satıra eklenir. Bu kesintiler üyelerin elinden XP almaya
devam eder, bot harcamadığı sürece ekonomi dengesi değişmez. Kaynak ayrı tutulmaz.
Oyuncu kazancı ve kira hazineden (botun cüzdanı, sonra bankası) ödenir, yetmeyen kısım basılır (`hazinedenOde`, bot sahibinin kararı): hazine kumarın ve devletin ortak kasasıdır. `.vs` ve `.piyango` yazmaz, orada kayıp başka oyuncuya gider. Yarım kalan
oyunun yanan bahsi de yazılmaz. `lib/handler.js` her mesajda `botHesabiniTani()` çağırır.

LID'li grupta bot üye listesinde "...@lid" görünür. `xpDevret`, `xpAyarla` ve `getStats` bu kimliği `hesapKimligi()` ile ana hesaba çevirir. Eski devirlerin açtığı LID satırı `botHesabiniTani()` kimliği öğrenince ana hesaba taşınır ve silinir.

Bakiye gruba `.top`'ta ve `.tüik` kasa satırında görünür: `.profil` ve `.stats` başkasına "gizli" der, `.soygun` ve
`.devret` botu hedef alamaz, çünkü sonuç mesajları bakiye yazar. Sahip `.profil @bot` ile görebilir.

### Faz 33 — `.haber`

`data/haberler.json` elle yazılmış parodi başlıklarıdır, komut biçimi `commands/haber.js`'te verir. "parodihaber"
etiketi her mesajda olmalıdır: gerçek haber sanılmasın diye bot sahibinin şartıdır, kaldırılmaz.

Gerçek kişiler saçma ve zararsız şakayla yazılabilir. Havuza yazılmayanlar: inandırıcı yalan haber, afet, ölüm,
saldırı, gerçek kişiye uydurma suç isnadı, din ve etnik hedef, Erdoğan. Hatay yemekle anılır, deprem şakası yapılmaz.

### Faz 34 — `.kredi` ve eksi bakiye

```
kredi(chat_jid, user_jid, borc, faiz_saat, vade ms)   PK(chat_jid,user_jid)
```

Kurallar `lib/kredi.js`'te saftır. Bot sahibinin amacı kısa sürede bol para, sonra enflasyondur: banka %15 kalır, kredi saatlik %19'dur.
**Kredi faizi banka faizinin üstünde kalmalı**, yoksa kredi çekip bankaya yatıran XP basar; `test/kredi.test.js` denetler.

- **Kasa:** botun banka hesabıdır. Hazineden çıkan her para (kredi, kumar kazancı, kira, `.hazine ver`, `.teşvik`) önce botun cüzdanından, yetmezse bankasından alınır, ödemeler hep bankaya girer (`kasadanCek`, `kasayaYatir`). Sıra bot sahibinin kararıdır: banka önce harcanınca sahibin faiz için bankaya yatırdığı para gün içinde ödemelerle eriyordu. Limit Faz 80'den beri anlık kura bağlıdır (en az 50.000 XP), tek kredi kasanın yarısını geçemez (`azamiKredi`): verilen kadar XP kasada kalmalı.
- **Bankalar (Faz 80, bot sahibinin isteği):** `BANKALAR` ve `KREDI_URUNLERI` `lib/kredi.js`'tedir (Ziraat, Garanti BBVA, TEB, İş, Akbank, Yapı Kredi; bankaya 2 ürün). Ürünün `no`'su kredi satırına `urun` olarak yazılır, sıra değiştirilmez, yeni ürün sona eklenir. Hepsi merkez hazineden verir (`kasadanCek`, `kasayaYatir`), ayrı kasa yoktur. Limit `krediLimiti(anlikKur) × limitKat`'tır: taban anlık kurun %5'i (`KUR_LIMIT_ORANI`), en az `KREDI_LIMITI` (50.000; kurun tabanında tam bu). Kasanın yarısı sınırı sürer. Faiz `krediFaizi(banka, fark)`'tır, `fark` çekilirken satıra yazılır, ürün sonradan değişse de açık kredi eski farkla işler; `fark` en az 1 olmalı (`test/kredi.test.js`), yoksa kredi çekip bankaya yatıran XP basardı. Vadeyi kullanıcı seçer (ürünün aralığı, 1-12 saat). Tahsis ücreti (`ucret` yüzdesi) peşin kesilir: kişiye `miktar - ücret` geçer, borç `miktar`'dır, ücret hazineden hiç çıkmaz. `krediCek` ürün verilmezse 11'i (Yapı Kredi World: +4, ücretsiz, 12 saat) kullanır, eski davranışın aynısı. Eski satırlar `urun = 0`, `fark = 4` ile taşınır. `.kredi` ve panelin Banka sayfası bütün ürünleri limit, faiz, vade ve ücretle gösterir; panel ayrıca vadedeki borç tablosunu ve açık kredinin dökümünü çizer.
- **Vade:** `krediGuncelle()` faizi işler, vade geçtiyse tahsil eder. `recordMessage` her mesajda çağırır, çünkü bot kendiliğinden yazmaz. Tahsilat sırası cüzdan, banka, eksi. Satır silinir.
- **Eksi bakiye** `stats.xp`'nin eksi olmasıdır, ayrı alan yoktur. Faiz vadede durur, yoksa borç hiç kapanmazdı. Eksiyi kapatan XP bota gitmez, yanar.
- **`.banka yatır`** borçluyken önce borcu keser. `.devret` borçluyken kapalıdır, para arkadaşa aktarılıp borçtan kaçılmasın. Sahibin başkası adına yaptığı devir (`sahipDevri`) muaftır, grup adminleri değil.
- **Kumar şartı:** `kumarEngeli()` komut katmanındadır, `lib/stats.js` şart bilmez. Yeni kumar komutu bunu çağırmalı. Borsa kumar sayılmaz.
- **`.iflas`:** eksi cüzdanı sıfırlar, 12 saat kumar ve 24 saat kredi yasağı getirir (`iflas(chat_jid, user_jid, yasak_bitis)`; kumar bitişi saklanır, kredi bitişi ondan hesaplanır), silinen XP kimseye gitmez. Açık kredi silinmez, yoksa kredi çekip harcamak bedava olurdu. Hisse varken reddedilir, yoksa krediyle alınan hisse iflastan sonra borçsuz paraya dönerdi. Yasak `kumarEngeli()`'nin ikinci argümanıdır, yeni kumar komutu `kumarYasagi()` ile birlikte çağırmalı.
- **`.haciz`:** `ownerOnly`. Önce bankadan, sonra cüzdandan botun bankasına aktarır (`hacizEt`), kalanı cüzdana eksi yazar. Kasaya yalnızca gerçekten alınan girer, yoksa eksi kısım yoktan XP basardı (bot sahibinin kararı). Kesinti yoktur, kredi borcundan düşmez.
- Eksi XP `xpAyarla`'da eksiltilmez, `soygunYap`'ta soyulmaz. Panelde **Borçlular** kartı açık kredileri ve eksi cüzdanları listeler. Kredi tutarı orada yalnızca gösterim için hesaplanır, veritabanına yazılmaz. Servet çubuğu eksiyi atlar.

### Faz 36 — Coin ve `.coinmarket`

```
coin(chat_jid, user_jid, bakiye, toplu_hak)                  PK(chat_jid,user_jid)
ekonomi(chat_jid, day, arz, kur)                             PK(chat_jid,day)
sigorta(chat_jid, user_jid, bitis)                           PK(chat_jid,user_jid)
mulk(chat_jid, user_jid, kod, adet, kira_saat, bekleyen)     PK(chat_jid,user_jid,kod)
```

XP TL ise coin altındır (bot sahibinin benzetmesi). Kurallar ve ürünler `lib/coin.js`'tedir, yeni ürün `COIN_URUNLERI`'ne bir satırdır. Komut adı `.coinmarket`'tir: `.coin` yazı-tura komutudur.

- **Kur:** `coinKuru()` piyasadaki paranın yüzde biridir, en az 1.000.000 XP (düşük ekonomi seviyesinde daha az, Faz 140). Para, üyelerin artı cüzdanı ve bankasıdır (`paraArzi`). Bot sayılmaz: kasa kendi faiziyle büyür. Gösterilen kur anlıktır (`anlikKur`, bot sahibinin kararı). Coin ve Suly alışı anlık kurla günün kurundan yüksek olanıdır (`alisKuru`, Faz 87): yoksa parayı gün içinde harcayıp piyasayı küçülten kişi günün kurunun altından ucuza coin alırdı. Bozdurma anlık kurla günün kurundan düşük olanıdır (`bozdurmaKuru`), bu kaldırılmamalı: yoksa kredi çekip kuru %10 farkın üstüne şişiren kişi coinini bozup XP basardı. Maaş, kira, mülk satışı ve vergi günün ilk mesajında sabitlenen kuru kullanır (`gununEkonomisi`).
- **İşlenmemiş faiz arza yazılır,** veritabanına yazılmadan hesaplanır. Yazılmazsa faizi birikmiş kişi ucuza coin alır, `.banka` ile kuru sıçratır, bozdururdu.
- **Alış satış:** ödenen XP yanar. `.coinmarket sat` kurun %90'ını öder, bu fark kaldırılmamalı. Coin soyulmaz, sahibin `.haciz`'i almaz; yalnızca `.hacizall` %15'ini alır (Faz 120).
- **`.coindevret`:** bot sahibinin kararıyla eklendi (`coinDevret`). Borçlu (`borcluMu`: kredi ya da eksi cüzdan) gönderemez: coin tahsilata ve hacze girmediği için arkadaşa aktarılıp `.iflas` ile borçtan kaçılırdı. Bota yalnızca sahip gönderir. Sahip `.coindevret @a @b <adet>` ile a'nın coinini b'ye taşır (`.devret` gibi, `sahipDevri` borç ve ambargo engeline takılmaz), bot da a olabilir. Tefeci borcu `.devret`'teki gibi engel değildir.
- **`.iflas`** coin ya da mülk varken reddedilir, yoksa iflastan sonra borçsuz paraya dönerdi.
- **Sigorta:** yalnızca `.hacizall`'ı durdurur, sahibin `.haciz`'ini durdurmaz. `.hacizall delici` (Faz 124) sigortayı deler.
- **`.tüik`:** kasa, açık kredi ve gün maaşını da yazar (`maas_gun(chat_jid, day, toplam)`, `calis` yazar). Kasa toplamının gösterilmesi bot sahibinin kararıdır. Günlük ve haftalık enflasyon `ekonomi` kayıtlarından çıkar. Kayıt `recordMessage`'da günün ilk mesajıyla yazılır, sohbet başına denetim bellektedir. Enflasyon satırları bu açılış kaydına göredir, gün içinde değişmez; bu yüzden bülten anlık değişimi ayrıca yazar ve bozdurma kuru anlık kurun %80'inin altındaysa "bugün bozdurmayın" uyarısı verir (`uyariSatirlari`): hiperenflasyon gününde açılış kuru geride kalınca coin bozdurmak neredeyse değersizdi. "Resmi" oran şakadır, gerçeğin yarısıdır.
- **`.mülk`:** tanımlar `lib/mulk.js`'tedir, `kod` veritabanına yazılır, değiştirilmez. Fiyat coindir, satış coin gibi kurun %90'ıdır, kira günün kuruna bağlıdır ve saat başı `bekleyen`e işlenir. Toplanmazsa 24 saatte durur. Kira hazineden ödenir, hazine yetmezse basılır. Sahip `.haciz @kişi ev` ile bir tane siler, değeri kasaya girer, kira sahibinde kalır.
- **Kredi:** açık kredisi olan coin alamaz (`coinAl`), yoksa kredi parası tahsilatın dokunmadığı coine çevrilirdi.
- **Ürün fiyatları** tabandır, satışta coin fiyat katıyla çarpılır (Faz 110). 3 coinden başlar, etki ürünleri 150 coini geçmez (`.hacizall` hariç); unvanlar 10.000 coine kadar çıkar (Faz 108), mülkler 9-10.000 coin. Coin zaten piyasanın yüzde biri olduğu için XP karşılığı kurla kendiliğinden artar. `.hacizall` fiyatı, alacağı paradan yüksek kalmalı: 1 coin piyasanın %1'idir, haciz en çok %50 alır. Etki alanları key ödülleriyle aynıdır (`soygunHakki`, `kalkanMs`, `bonus`, `unvan`).
- **`.soygun herkes`:** `topluSoygun()` her üyeye ayrı zar atar (%40, kurbanın %10'u). Hak coinle alındığı için yakalanma cezası yoktur, günlük hak harcanmaz. Kalkan, korunma ve fakir kuralı normal soygunla aynıdır (`kurbanEngeli`). Soyulacak kimse yoksa hak yanmaz.
- **`.hacizall`:** herkese açıktır, taban 4500 coin (Faz 120'de 90'dan 50 katına çıktı) yazıldığı an düşer, saklanan hak yoktur (`topluHaciz`). Listede görünür ama `.coinmarket al` ile alınmaz. Bankanın %45'i ve cüzdanın %50'si alıcının cüzdanına, coinin %15'i (`HACIZ_COIN_YUZDESI`, aşağı yuvarlanır) alıcının coinine geçer. Botun kasasına dokunmaz. `.haciz` ayrı komuttur: yalnızca sahip kullanır, para bota gider. Kalkan korumaz, sigorta korur, bot hariçtir. Alınacak para yoksa coin düşmez. **Kişi başı 12 saatte bir** (Faz 125, bot sahibinin kararı, `HACIZ_BEKLEME_MS`): coini yeten de hakkı dolmadan kullanamaz (`bekle` döner, coin düşmez). Bitiş `sureli` tablosunda `kod = 'hacizall'` satırıdır, yalnızca başarılı hacizde yazılır (yetersiz coin ve boş hedef hak yakmaz), reborn siler.
- **Sigorta delici (Faz 124, bot sahibinin isteği):** `.hacizall delici` sigortalıları da haczeder. `COIN_URUNLERI`'nin sonundaki `sigortaDelici` ürünüdür, coin fiyat katına girer; `.hacizall` gibi satın alınmaz (`coinMarketAl` ikisine de `satilmaz` döner), yazıldığı an düşer. **Ücret delinen her sigortalı başınadır**, taban 25.000 coin (`.hacizall`'ın 5,5 katı; bot sahibinin şikâyeti: ilk sürümde tek seferlik 4500 coindi, sigortanın anlamı kalmamıştı). `topluHaciz({ delici })` baştan `.hacizall` fiyatı + bütün sigortalılar × birim kadar coin arar (`yetersiz` dönüşünde `sigortaliSayi`, `deliciBirim`), yalnızca gerçekten haczedilen sigortalılar için alır (`delinen`; hiç yoksa `deliciBos`, mesaj ücretin alınmadığını yazar). Delinen kişi `kurbanlar`'da `delindi: true` taşır, mesajda 🗡️ ile yazılır.
- Mesajlardaki XP tutarları `lib/sayi.js:binlik()` ile yazılır. Kopyalanacak komut metninde (`.devret @kişi 1000`) ham sayı kalır, yoksa `.devret` okuyamaz.
- **`.faizkararı`:** `faiz(chat_jid, oran)`, satır yoksa varsayılan geçerlidir. Sınır -5 ile 50, en çok 2 ondalık basamak (`faizOranCoz`). Eksi faiz bankadaki parayı eritir, eriyen XP kimseye gitmez (bot sahibinin kararı, enflasyonla mücadele için); kredi faizi `KREDI_FAIZ_FARKI`'nın altına inmez: faiz saatlik ve bileşik olduğu için %1 bile günde 1,27 kat eder, tam sayı enflasyonu frenlemeye yetmiyordu (bot sahibinin kararı). `oran` sütunu `INTEGER` tanımlıdır ama SQLite ondalığı kayıpsız saklar, taşıma gerekmez. Kredi hep `KREDI_FAIZ_FARKI` üstündedir, toplam `krediFaizi()` ile yuvarlanır. Oran ekranda `oranYaz()` ile virgüllü yazılır. Karar önce gruptaki bütün faizi eski orandan işler, yoksa yeni oran geçmiş saatlere uygulanırdı.
- **`.teşvik`:** kasadan son 7 günde yazan üyelere eşit dağıtır (`tesvikDagit`), bölünmeyen artık kasada kalır.
- **Panel:** grup sayfasında Ekonomi kartı `ekonomi` kaydını gösterir, yani kur ve para bugünün kaydıdır, anlık değildir. Tablolar bot yeni sürümle açılmadan yoktur, `ekonomiTablolariVar()` bu yüzden vardır.

### Faz 39 — Toplum komutları

```
hapis(chat_jid, user_jid, bitis, kefalet)                    PK(chat_jid,user_jid)
evlilik(chat_jid, user_jid, es_jid, tarih)                   PK(chat_jid,user_jid)
meslek(chat_jid, user_jid, kod, secim, son_calisma)          PK(chat_jid,user_jid)
meslek_biten(chat_jid, user_jid, kod)                        PK(chat_jid,user_jid,kod)
cete(chat_jid, anahtar, ad, lider, kasa)                     PK(chat_jid,anahtar)
cete_uye(chat_jid, user_jid, anahtar, katilma)               PK(chat_jid,user_jid)
```

Kurallar `lib/hapis.js`, `lib/secim.js`, `lib/evlilik.js`, `lib/meslek.js`, `lib/cete.js`, `lib/dava.js`'te saftır, yazma `lib/stats.js`'tedir.

- **`.hapis`:** `.soygun`'da yakalanan 2 saat girer. Toplu soygunda yakalanma olmadığı için hapis de yoktur. `kumarYasagi()` iflas ve hapsin geç biteni döner, kumar komutları ayrıca bir şey çağırmaz. `.soygun` ve `.çalış` kendisi denetler.
- **`.kefalet`:** tutar yakalanırken cüzdan ve banka toplamının %20'sidir (bot sahibinin kararı) ve saklanır, sonradan harcamak düşürmez. Ödeyenin cüzdanından alınır, botun bankasına gider (`kasayaYatir`). Eş yarı fiyata öder.
- **`.seçim`, başkan ve bakanlar:** Faz 49'a taşındı.
- **`.evlen`:** teklif oyun yuvasını 2 dk tutar, yalnızca teklif edilen yanıtlar. Bonus `.çalış`'ta %20 maaş ve yarı fiyat kefalettir. `.günlük`'e konmadı: 50 XP'nin bonusu bu ekonomide bir şey etmez.
- **`.boşan`:** isteyen, cüzdan ve bankasının %20'sini eşine öder. `.boşan` tutarı gösterir, `.boşan onay` uygular. Borçluyken kapalıdır (`borcluMu`), yoksa evlenip boşanarak para borçtan kaçırılırdı.
- **`.meslek`:** tanımlar `lib/meslek.js`'tedir, `kod` veritabanına yazılır, değiştirilmez. Maaş kurun on binde payıdır, 30 dakikada bir alınır, XP basar. Maaşlar gerçek hayattaki kazanca göredir (bot sahibinin kararı): yazılımcının en düşük maaşı garsonun en yükseğinden az olmamalı, `test/toplum.test.js` denetler. `kariyerSaati` olan meslek (futbolcu, 24 saat) süresi dolunca `aktifMeslek()` ile kişinin ilk meslek okumasında kapanır, `meslek_biten`'e yazılır, bir daha seçilemez. Satır silindiği için kişi hemen yeni meslek seçebilir. Kariyerli meslek `onay` yazılmadan seçilmez (bot sahibinin kararı, insanlar bilmeden futbolcu seçip yakıyordu). `addXp`'den geçmez, sezon puanı yazmaz: maaş mesaj ve oyun puanlarını ezerdi.
- **`.istifa`:** satır silinmez, `kod` `ISSIZ` olur (`meslekIstifa`): silinseydi istifa edip hemen yeni meslek seçerek 24 saatlik değişim beklemesi atlanırdı. Kariyerli meslekte istifa kariyeri bitirir (`meslek_biten`) ve satırı siler, süresi dolan kariyer gibi yeni meslek hemen seçilir.
- **`.çete`:** kasa faiz almaz, vergi, soygun ve hacizden muaftır. Bu yüzden yatırırken %5 kesilir ve bota gider, borçlu yatıramaz, kasası dolu lider `.iflas` edemez. Kasa `paraArzi`'ne girer, yoksa yatırmak kuru düşürürdü. Sıralama üyelerin `sezon` puanı toplamıdır, ödül `sezonDurumu()` kapanışında puanlar silinmeden yazılır.
- **`.dava`:** `.anket` oyları okunamadığı için oylama yanıt tabanlıdır, `setLastMessage` oyda çağrılmaz (`.açıkartırma` gibi). Taraflar oy veremez. Kaybeden öder, davacı da. Miktar sanığın cüzdanının %25'iyle sınırlıdır, çoğunluk tek oylamayla birini sıfırlayamasın. Harç peşin bota gider, `.oyunbitir` dahil hiçbir durumda iade edilmez. Borçlu taraf kabul edilmez, kapanışta da denetlenir: dava para kaçırma yolu olmasın.
- **Panel:** grup sayfasında Çeteler, Hapishane, Evlilikler, Meslekler, kişi sayfasında Hayat kartı vardır. Veri yoksa kart çıkmaz. Tablolar bot yeni sürümle açılmadan yoktur, `toplumTablolariVar()` bu yüzden vardır. Hükümet kartı Faz 55'tedir.
- **`.özet`:** yeni tablo yoktur. Mesajlar `gecmis`'ten son 7 gündür, gece kuşu ve kumar tüm zamanlardır, çünkü o tablolar haftalık tutulmaz. Çıktı bunu ayrı başlıkla yazar.

### Faz 41 — Piyasa olayları, `.yatırım`, `.tefeci`

```
yatirim(chat_jid, user_jid, miktar, risk, carpan, bitis)                              PK(chat_jid,user_jid)
tefeci(chat_jid, borclu, alacakli, anapara, borc, saat, vade, durum, teklif_bitis)    PK(chat_jid,borclu)
```

Kurallar `lib/olay.js`, `lib/yatirim.js`, `lib/tefeci.js`'te saftır, yazma `lib/stats.js`'tedir.

- **Olay:** `piyasaOlayi()` grup ve 6 saatlik dilimden hash'le çıkar, saklanmaz (`.borsa` havası gibi). Dilim İstanbul 00/06/12/18'de başlar. Etkiler yüzdedir, `olayUygula()` uygular: maaş (`calis`), kira (`kiraIsle`, toplandığı andaki olay), market (`marketAl`, `marketFiyati`), oyun (`oyunOdulu`, `oyunTutari`), yatırım. **Coin kuru ve key fiyatı olaydan etkilenmez:** krizde ucuz coin alıp bozdurmak ve indirimde key beklentisini fiyatın üstüne çıkarmak XP basardı. Testler sabit zaman verir, olay hash'i bu yüzden belirlidir; market fiyatı bekleyen test `marketFiyati()` ile hesaplar.
- **`.yatırım`:** sonuç yatırılırken zarla belirlenir, `carpan` anaparanın yüzdesidir; olay yalnızca kâr kısmını büyütür ya da küçültür. Kilitli para `paraArzi`'ne girer, yoksa yatırmak kuru düşürürdü. Borçlu yatıramaz (kredi parası tahsilatın dokunmadığı yere kaçmasın), açık yatırımla `.iflas` edilmez.
- **`.tefeci`:** teklif tabloda `durum = 'teklif'` olarak 10 dk durur, para kabulde geçer ve alacaklının bakiyesi kabulde yeniden denetlenir. Faiz tek seferliktir (`geriOdeme`). Vade sonrası `tefeciTahsil()` `recordMessage`'da her mesajda borçlunun cüzdanından ve bankasından alır, yetmezse borç kalır, cüzdan eksiye düşmez. `.devret`'i etkilemez (bot sahibinin kararı): `borcluMu` tefeci borcunu saymaz. Kredi borcu ya da eksi bakiyesi olan borç veremez, yoksa kredi parası tahsilattan kaçırılırdı.

### Faz 42 — Yeni kumar oyunları ve `.wordle`

```
wordle(chat_jid, user_jid, day, deneme, cozuldu)   PK(chat_jid,user_jid)
wordle_grup(chat_jid, day, toplam, cozen)          PK(chat_jid)
```

Kumarın bütün kuralları (`kumarEngeli`, `kumarYasagi`, karne, bot hesabı) eski oyunlarla aynıdır. Her oyunun beklenen dönüşü %90-100 arasındadır, `test/kumar3.test.js` denetler.

- **`.plinko`, `.crash`:** tek adımlıdır, `kumarOyna()` kullanır, kurallar `lib/kumar.js`'tedir. Plinko 8 sıradır, kutu sağa sapma sayısıdır (binom). WhatsApp'ta canlı "şimdi çek" yazılamadığı için crash'te hedef baştan verilir. Patlama noktası `P(X ≥ x) = 0.96 / x` ile çekilir, bu yüzden her hedefin beklenen dönüşü aynıdır.
- **`.hilo`, `.kule`:** `.mayın` gibi oyun katmanındadır (`games/`), bahis `xpCek()` ile baştan alınır, zaman aşımı ve `.oyunbitir` kazancı çeker. Hi-lo'da deste sonsuzdur (her kart bağımsız), "yüksek" ve "düşük" eşit kartı da kapsar. Olasılığı 1 olan tahmin (As'ta yüksek) reddedilir. Çarpan her tahminde %97 ile çarpılır, `HILO_TAVAN`'da (1000x) kendiliğinden çekilir: tavan olmasa çarpan sınırsız büyürdü. Kule 8 kattır, çarpanı `.mayın` gibi adil oranın %96'sıdır. "Uzman" zorluğu (3 kutuda 1 yumurta) bilerek yok: tepe çarpanı 6.000x'i geçiyordu.
- **`.yarış`:** oyun yuvasını 60 sn tutar. Bahis yanıtla değil komutla verilir (`lastMessageId` hep null), kişi başı bir bahis. Oranlar sabit ve bota karşıdır, her atın beklenen dönüşü %96'dır: havuz paylaşımı olsaydı tek kişinin bastığı yarışta karşı taraf olmazdı. Kazanan önce çekilir, pist ona göre çizilir. Koşu bitip sonuç gönderilirken gelen bahis reddedilir (`finished`), yoksa ödenmeyecek bir bahis alınırdı. `.oyunbitir` koşuyu hemen yapar, iade yoktur.
- **Sahip şansı (gizli, bot sahibinin kararı):** sahibin kaybeden çekilişi %30 olasılıkla bir kez daha atılır, iyisi kalır (`sahipSansi`); her 50. `.crash`'inde patlama noktası en az 100x'tir (`kumar_oyun.games` sayar). Çok adımlı oyunlarda (blackjack, mayın, kule, hi-lo) kaybettiren kart, mayın ya da ejderha %30 olasılıkla kurtarılır (`sahipKurtarir`, `tuzakTasi`), Şeker Fırtınası'nda kaybeden çevirme iki kez %60 ile yeniden döner (`sahipSekerSansi`). WhatsApp'ta ve panelde aynıdır (Faz 82). `.help`'te ve oyun mesajında görünmez. **Şans kişiye bağlıdır** (`lib/sahipSans.js`, bot sahibinin isteği: test için sahiplik verilen bir arkadaş şansını açık bırakmıştı): sahip özelden `.şans aç` yazınca kendi numarası, LID'i ve `.env`'deki sahip kimlikleri `ayar.sahip_sans`'a JSON olarak yazılır, listede başka kim varsa şansı kapanır; `.şans kapat` listeyi boşaltır. Oynayan ayrıca **şu an da sahip olmalıdır** (`sansliMi`: kimlik listede ve `OWNER_NUMBER`/`OWNER_LID`'de): sahipliği `.env`'den alınan kişi listede kalsa bile şans almaz. Panelde kimlik `panel_hesap`'ın numarası ve LID'idir. Kayıt yoksa şans kapalıdır (Faz 97, yeni kurulum kapalı gelir); eski tek bayrak (`'1'`) şu anki sahip için açık okunur. Bot ve panel ayrı süreç olduğu için liste 10 sn bellekte durur. Grupta yazılan `.şans` iz bırakmadan düşer. `.poker`, `.vs`, `.yarış`, `.piyango` oyuncular arası ya da havuzlu olduğu için şans almaz.
- **`.wordle`:** oyun yuvasını tutmaz, komutla oynanır. Kelime `games/kelimeler.json`'daki 5 harfli kelimelerden `fnv1a(wordle|gün)` ile seçilir, her grupta aynıdır. **Tahta gruba aittir:** herkes aynı tahtaya yazar, ilk bilen ödülü alır ve kelime o gün kapanır (`wordle_grup.cozen`). Kişi tahtası olmaz: tahminler grupta göründüğü için bilenin mesajı kopyalanıp herkes ödül alıyordu (bu hata bir kez yapıldı). Kişi başı günde 3 hak (`wordle`), tek kişi bütün tahminleri yapamasın. Ödül gruptaki toplam tahmin sayısına göre azalır (100 → 30 taban, `oyunOdulu`). Havuzda olmayan tahmin TDK'de doğrulanır, servis yoksa hak yanmaz. Hak ve çözen veritabanındadır, yeniden başlatma hak tazelemesin diye. Tahminler saklanmaz, tahta satırları yalnızca bellektedir. Sayım TDK isteğinden sonra `wordleKaydet()` transaction'ında yeniden denetlenir: bu arada başkası bilmiş olabilir.

### Faz 45 — `.servet`, `.kumarkarnem`, `.tabu`

```
kumar_oyun(chat_jid, user_jid, oyun, won, lost, games, en_buyuk, en_kotu)   PK(chat_jid,user_jid,oyun)
```

- **`.servet`:** `servetHesapla()` hiçbir şey yazmaz; faiz, kira ve kredi faizi yalnızca gösterim için hesaplanır (panel gibi). Her şey bugün nakde çevrilse ne edeceğiyle sayılır: coin `bozdurmaKuru`, mülk satış fiyatı, hisse son işlenen fiyat (borsa ilerletilmez). Çete kasası kişinin değildir, sayılmaz. `.servet top` bot hariç bütün üyeleri hesaplar, kurlar bir kez okunur.
- **`.kumarkarnem`:** `kumarKaydet()`'e verilen `oyun` adı `kumar_oyun`'a yazılır. Yeni kumar oyunu `kumarOyna({ oyun })` ya da `kumarOde({ oyun })` ile adını vermeli, yoksa yalnızca toplamda görünür. Tablodan önceki oyunlar dökümde yoktur. "Kasaya kaptırılan" `.vs` ve `.piyango` dışındaki oyunların netidir.
- **`.tabu`:** kart anlatana özelden gider (bot sahibinin onayıyla): mesajı anlatanın kendi komutu tetikler. `senderPn`'e gönderilir, LID'e özel mesaj her zaman ulaşmıyor. Gönderilemezse oyun kapanır. İpucu ve tahminler aynı tabu mesajına yanıttır, `setLastMessage` yalnızca başta çağrılır (`.açıkartırma` gibi). Anlatanın yanıtı ipucudur, yasaklı sözcük (4+ harfliler ekli haliyle, kısalar tam) oyunu bitirir. Anlatan da ödül alır ama bilenden az: kelimeyi özelden arkadaşına söyleyip XP kasmak cazip olmasın, bekleme süresi bu yüzden 5 dk. Kartlar `games/tabu.json`'dadır (`[{ kelime, yasak[] }]`, elle yazılır).

### Faz 46 — `.vampir`

Kurallar `lib/vampir.js`'te saftır, akış `games/vampir.js`'tedir. Veritabanına yalnızca kazanan takımın `oyunOdulu`'su yazılır.

- **Fazlar:** lobi (2 dk, `katıl`/`çık`/`başla`, 4-16 kişi) → gece (2 dk) → gündüz (3 dk) → gece… Her fazın kendi zamanlayıcısı vardır, `gameManager` zaman aşımı (10 dk, her fazda `touchGame`) yalnızca takılan oyunu kapatır. Faz geçişi `faz = 'gecis'` ile await'ten önce kilitlenir, geç gelen zamanlayıcı ya da son oy ikinci kez geçiş yapmaz.
- **Özel mesaj:** roller ve gece listeleri oyunculara özelden gider (bot sahibinin onayıyla, oyuncu `katıl` yazarak ister). `senderPn`'e gönderilir, `.tabu` gibi. Bir role ulaşılamazsa oyun başlamadan kapanır. Alıcının telefonu çevrimdışıyken mesaj tek tikte kalıp hiç düşmeyebiliyor: oyuncu özelden `.vampir` yazınca rolü ve gecenin listesi yanıt olarak yeniden gelir (`rolHatirlat`).
- **Gece eylemi** komutla ve özelden yazılır (`.vampir öldür|koru|bak <no>`): özel sohbet grubu söylemediği için oyuncunun oyunu `aktifOyunlar`'dan bulunur. Grupta yazılırsa bot uyarır, eylem işlenmez. Herkes eylemini yapınca gece erken biter.
- **Oylama** son gündüz mesajına yanıttır, `setLastMessage` oyda çağrılmaz. Tek başına en çok oyu alan asılır, beraberlikte ya da pas oyları yetişince kimse asılmaz: rastgele asmak masumu zarla öldürmek olurdu. Vampir oyları bölünürse kurban berabere kalanlardan çekilir.
- **Kazanma:** vampir kalmazsa köy, vampirler kalan köylülere yetişirse vampirler. Ölüler dahil kazanan takımın herkesi ödül alır, vampirin ödülü büyüktür. `.oyunbitir` ve zaman aşımı ödülsüzdür, rolleri açıklar.

### Faz 47 — `.pet`

```
pet(chat_jid, user_jid, tur, ad, tokluk, mutluluk, guncelleme ms, pet_xp, son_oyun ms, son_hediye ms, dogum ms)   PK(chat_jid,user_jid)
```

Kurallar `lib/pet.js`'te saftır, yazma `lib/stats.js`'in sonundaki pet bölümündedir (`petIslem` tek transaction). Kişi başı bir hayvan, tür `kod` ile yazılır, `TURLER` anahtarları değiştirilmez.

- **Zamanla azalma saklanmaz:** tokluk ve mutluluk `guncelleme` anındaki değerdir, `durum()` her okumada hesaplar (banka faizi gibi). Bot kendiliğinden yazmadığı için arka plan işi yoktur.
- **Kaçma:** tokluk sıfıra indikten 48 saat sonra hayvan kaçar, satır sahibinin ilk `.pet` okumasında silinir. Ücret geri gelmez.
- **Ekonomi:** hayvan ve mama `kurOlcegi()` ile doğrusal büyür, ücret yanar (market gibi). Hediye `oyunOdulu()`'dür, kurun kareköküyle büyür: düşük kurda hediye mamadan fazla XP getirebilir, yüksek kurda hayvan XP yakar. Hediye için tokluk ve mutluluk 30'un üstünde olmalı, günde bir kez alınır.
- `son_oyun`/`son_hediye` 0 "hiç" demektir, bekleme denetimi onu atlar.

### Faz 48 — Sıfır atma

`scripts/sifir-at.js` tek seferliktir, bot sahibi elle ve **bot kapalıyken** çalıştırır: XP cinsinden her tutarı 1000'e böler (`lib/sifirAt.js:SIFIR_AT_SUTUNLARI`). Argümansız önizler, `--uygula` önce `data/yedek/sifir-at-oncesi-*.db` yedeği alır, sonra tek transaction'da yazar; grup id verilirse yalnızca o grup. Coin, mülk adedi ve hisse fiyatı bölünmez: kur paradan hesaplandığı için kendiliğinden düşer, hissede pay adedi bölünür. Level XP'den hesaplandığı için düşer. `--bolen=10` bir sıfır atar, `--bot-haric` botun cüzdanını ve bankasını (hazine) bölmez (bot sahibinin kararı, `ayar.bot_jid`'den okunur); botun öteki satırları (mülk kirası, karne) yine bölünür. Bot hariç tutulunca hazine piyasaya göre büyür. Yeni bir XP sütunu eklenirse listeye yazılır, `test/sifirat.test.js` listedeki sütunların şemada olduğunu denetler.

**Enflasyonu durdurmaz**, yalnızca rakamları küçültür: maaş ve kira kurla doğrusal büyüdüğü için para kendini besler.

### Faz 49 — Seçim, bakanlıklar, hazine, darbe

```
makam_secim(chat_jid, makam, baslangic ms)                   PK(chat_jid,makam)
makam_aday(chat_jid, secim, makam, user_jid, oy, sira)       PK(chat_jid,secim,makam,user_jid)
makam_oy(chat_jid, secim, makam, user_jid)                   PK(chat_jid,secim,makam,user_jid)
makam(chat_jid, makam, user_jid, kalici, karar_gun)          PK(chat_jid,makam)
hazine_aktarim(chat_jid, day, user_jid, miktar)              PK(chat_jid,day,user_jid)
```

Kurallar `lib/devlet.js` ve `lib/secim.js`'te saftır, yazma `lib/stats.js`'tedir. Makamlar `MAKAMLAR`'dadır, `kod` veritabanına yazılır, değiştirilmez.

- **Seçim:** her makamın (başkan, İçişleri, Adalet, Savunma) ayrı seçimi vardır. Makama ilk aday olan seçimi başlatır (`makam_secim`), sandık **30 dakika** sonra kapanır (`SECIM_SURE_MS`, bot sahibinin kararı: haftalık seçimi grup bekleyemiyordu). `secim` sütunu seçimin başlangıcıdır (ms, metin). En çok oy alan (en az 1) kazanır, eşitlikte önce aday olan; kazanan **yenisi seçilene kadar** makamda kalır, oy çıkmazsa makam değişmez. Kapanış her seçim okumasında `secimKapat`'tadır; ayrıca `games/secim.js` adaylıkta kurulan zamanlayıcıyla sonucu gruba yazar (susturulmuş grupta yazmaz). Bot yeniden başlarsa zamanlayıcı ölür, sonuç bir sonraki `.seçim`'de görünür. Oy gizlidir: kimin verdiği tutulur, kime verdiği tutulmaz. Seçim başına tek oy, oy satın alınamaz. Haftalık sürümden kalan `hafta` sütunları taşınırken bekleyen seçim ilk adaylık anında (`sira`) başlamış sayılır. Eski tek makamlı tablolar (`baskan`, `secim_*`) taşınmadan silinir: ilk başkan bot sahibidir (bot sahibinin kararı). Başkan satırı yokken başkan sahiptir, bunu komut katmanı `sahipUyeKimligi()` ile gösterir, veritabanına yazılmaz.
- **Başkan:** günde bir `.faizkararı` (`karar_gun`), sahip sınırsız. `.hazine ver`: günde en çok 10 kişi, kişi başı **anlık piyasanın %20'si** (`hazineLimiti(paraArzi)`), kendine yok. Günün açılışı değil anlık piyasa: hiperenflasyonda açılış çok geride kalıyordu. Bugün hazineden aktarılan para piyasadan düşülerek hesaplanır: düşülmeseydi her aktarım sınırı büyütür, 5 ya da daha çok alıcıya tur tur verilerek kasa bir günde boşaltılırdı (bu açık bir kez kullanıldı). Böylece bir günde piyasa en çok 3 katına çıkar. Hazinenin yüzdesi değildir: hazine piyasadan kat kat büyük olduğu için kur bir günde katlanırdı (bot sahibinin kararı). Sahip `.hazine ver`'i başkan gibi kullanır. `.teşvik` ve `.haciz` yalnızca sahibindir.
- **Bakanlar:** yetki günde 5 (Faz 52), para basmaz: İçişleri `af` (hapis satırını siler), Adalet `tutukla` (1 saat, kefalet soygundaki gibi), Savunma `kalkan` (24 saat, `market.kalkan_until`). Hedef engeli hakkı yakmaz.
- **`.darbe` (gizli):** `hidden: true`, `ownerOnly`, yalnızca özelden; grupta yazılırsa iz bırakmadan düşer (`.xpver` gibi). `.help`'te görünmez, satılmaz. Rehberi `details`'tedir: `.help darbe` yalnızca sahip özelden yazınca açılır, grupta ve başkasına "böyle bir komut yok" der (`commands/help.js:sahibeOzel`, `details` taşıyan gizli komutlar için). `.darbe <grup id>` yönetimi **hemen** sahibe verir (`makam.kalici = 1`), başkan seçimi askıya alınır; bakanlıklar sürer. `.darbe bitir <grup id>` bütün askıları (kayyumlar dahil) kaldırır, başkan yenisi seçilene kadar sahiptir.
- **Darbe akışı** (`games/darbe.js`): oyun yuvasını tutmaz, `.oyunbitir` durduramaz. Grupta herkes etiketlenir, her üyeye özelden yazılır (aralarında 3 sn, numara biliniyorsa numaraya). Duyuru mesajına `destek`/`karşı` yanıtı oydur, son yanıt geçerli, tepki emojisiyle onaylanır. Kanca `lib/handler.js`'te oyun kancasından öncedir ve susturulmuş grupta da çalışır. 10 dk sonra `darbeSonuc()`: destekçiye 1 coinin XP karşılığı hazineden (yetmezse azı), **destek vermeyen herkesten** (karşı ve sessiz) bot hesabına geçer, hiçbir şey yanmaz (bot sahibinin kararı): banka ve cüzdanın %60'ı hazineye (botun bankası), coinin ve Suly'nin %60'ı botun coin ve Suly bakiyesine, mülklerin toplam adedinin 3'te 2'si (aşağı yuvarlanır, en pahalıdan başlanır) botun mülküne. Birikmiş kira eski sahibinde kalır, bot kirayı alındığı andan biriktirir (toplayan olmadığı için 24 saatte durur). Ardından borsa bugüne getirilir ve her hisse %45-55 düşer (`DARBE_BORSA_DUSUS`); düşüş yalnızca bir kez, darbede uygulanır, sonrası yine yönsüz yürüyüştür. Eksi cüzdan alınmaz. Sigorta ve kalkan korumaz. Bot yeniden başlarsa yönetim sahipte kalır, ceza ve ödül işlenmez.

### Faz 50 — `.kripto` ve Suly

```
kripto(chat_jid, user_jid, birim)          PK(chat_jid,user_jid)
kripto_fiyat(sembol, usd, zaman ms)        PK(sembol)
```

Kurallar `lib/kripto.js`'te, yazma `lib/stats.js`'in sonundaki kripto bölümündedir. Suly gerçek Bitcoin'in dolar fiyatına endekslidir (bot sahibinin kararı).

- **Birim:** 1 Suly = 100.000.000 `birim` (satoshi gibi), tam sayı saklanır. Miktar en çok 8 ondalıktır, virgül ve nokta ikisi de ondalıktır. Miktar `args`'tan değil ham `text`'ten okunur (`miktarMetni`): `miktarlariCoz` "0.001"i binlik sanıp 1 yapardı.
- **Fiyat:** Coinbase, düşerse Binance (BTCUSDT), API key yok, 20 sn bellekte. Fiyat alınamazsa alım satım ve haciz yapılmaz, `.kripto` son bilinen fiyatı "alım satım kapalı" notuyla gösterir. Bayat fiyatla işlem yapılmaz: gerçek fiyatı gören kişi bayat fiyattan alıp satardı.
- **XP fiyatı:** `usd × kur / REFERANS_KUR` (bot sahibinin kararı, market fiyatları gibi kurla büyür). Değer ve satış `kriptoKuru()` ile, yani coin bozdurma kuruyla (`bozdurmaKuru`, anlık ve günün kurunun düşüğü) hesaplanır; alış `alisKuru` iledir (Faz 87). Alışta ücret yukarı, satışta ödeme aşağı yuvarlanır.
- **Piyasa (Faz 87, bot sahibinin kararı):** Suly `paraArzi`'ne **girmez**. Önceden girerdi; ama Suly'nin XP fiyatı kurla, kur da Suly'yi sayan arzla büyüdüğü için kur/fiyat döngüsü kendini besliyordu: grupta ~3.800 Suly'nin üstünde kur her gün katlanıyordu (242.000 Suly ile günde ~64 kat, SulyMarket'ten sonra). Alışta ödenen XP yanar ve piyasa küçülür, satışta basılır. Suly alıp kuru düşürüp ucuz coin alma açığını `alisKuru` kapatır, şişirip pahalı bozdurmayı `bozdurmaKuru`. Bot Suly'yi yalnızca darbeden alır, onunki sayılmaz.
- **Satış:** %1 kesinti hazineye (`kasayaYatir`). Kesinti kaldırılmamalı: fiyat herkese açık, dakikalık oynama bedava kâr olurdu.
- **Haciz:** yalnızca sahibin `.haciz @kişi suly <miktar|hepsi>`'i alır (bot sahibinin kararı), kesintisiz değer hazineye girer. `.hacizall`, soygun, bakanlar ve sigorta Suly'ye dokunmaz. Darbe %60'ını bot hesabına geçirir; bot Suly'si `paraArzi`'ne girmez (bot parası gibi).
- Borçlu (`borcluMu`) alamaz, Suly varken `.iflas` reddedilir: Suly tahsilata girmediği için borçtan kaçış olurdu. `.servet` satış değeriyle sayar. Panelde Suly kartı vardır (Faz 55). Sıfır atma Suly'ye dokunmaz: XP fiyatı kurla kendiliğinden düşer.

### Faz 51 — `.mülk devret` ve `.sustur`

```
susturulan_uye(chat_jid, user_jid, bitis ms)   PK(chat_jid,user_jid)
```

- **`.mülk devret @kişi <mülk> [adet]`:** `mulkDevret()` tek transaction'dır. Birikmiş kira verende kalır: son tanesi giderse kira ona ödenir (hazineden, `kiraTopla` gibi), alan kirayı devir anından biriktirir. Borçlu (`borcluMu`) veremez, yoksa mülk arkadaşa aktarılıp `.iflas` ile borçtan kaçılırdı. Bota verilmez. Adet en çok 4 hanedir, elle yazılmış numara adet sanılmasın.
- **`.sustur @kişi [dakika]`:** yalnızca grup adminleri içindir, sahip de admin değilse kullanamaz (bot sahibinin kararı). Susturulan üyenin her mesajını `lib/handler.js` istatistikten **önce** `{ delete: msg.key }` ile siler: mesaj sayılmaz, komutu çalışmaz. Silmek için bot grupta admin olmalı, komut bunu baştan denetler; sonradan adminlik alınırsa silme yalnızca loglanır. Dakika verilmezse kaldırılana kadar sürer (`bitis = 0`), süre dolunca ilk mesajda kendiliğinden düşer, bot kendiliğinden duyurmaz. Bot sahibi, bot ve adminler susturulamaz; botu susturmak `.sus`'un işidir. Kişi LID ya da numarayla gelebildiği için `sender` ve `senderPn` ikisine de bakılır. `.sus` (grubu susturma) ile karışmaz; susturulmuş grupta da silme sürer.

### Faz 52 — Kayyum, Dışişleri, günde 5 hak

```
bakan_hak(chat_jid, makam, user_jid, day, adet)   PK(chat_jid,makam)
ambargo(chat_jid, user_jid, bitis ms)             PK(chat_jid,user_jid)
```

- **`.kayyum <bakanlık> @kişi`:** başkan kullanır, sahip başkan sayılır (`.hazine` gibi, bot sahibinin kararı). `kayyumAta()` makamı hemen hedefe verir, `makam.kalici = 1` yazar: kalici artık her makamda "seçim askıda" demektir (başkanda darbe, bakanlıkta kayyum). Açık seçim iptal olur, adaylık ve oy ücretleri yanar. Eski bakan sıradan üye olur. `.kayyum kaldır <bakanlık>` askıyı kaldırır, kayyum yenisi seçilene kadar kalır. Başkanlığa kayyum atanmaz.
- **Günlük hak:** her bakanlık günde `BAKAN_GUNLUK` (5) kez kullanılır, sayaç `bakan_hak`'tadır (bot sahibinin kararı). Sayaç kişiye bağlıdır: makama yeni gelen sıfırdan başlar. `makam.karar_gun` artık yalnızca başkanın `.faizkararı`'dır.
- **Dışişleri (`ambargo`):** hedef 24 saat `.devret`, `.coindevret`, `.mülk devret` yapamaz (`ambargoBitisi`, gönderen tarafta denetlenir). Sahibin başkası adına devri (`sahipDevri`) muaftır. Alması engellenmez. `.tefeci`, `.çete yatır`, `.ödül` ambargoya girmez.

### Faz 53 — Günlük kumar tavanı

```
kumar_gun(chat_jid, user_jid, day, net, tavan)   PK(chat_jid,user_jid)
```

Darbeden sonra kasa piyasadan kat kat büyüdü, bir üye bir gecede hi-lo ile kasadan 1 trilyon çekip kuru şişirdi (bot sahibinin kararı). Kişinin bota karşı oyunlardan (`bahisOyna`, `kumarOde`) günlük net kazancı `KUMAR_GUNLUK_TAVAN` (anlık piyasanın %50'si, %10 az bulundu) ile sınırlıdır. `.vs` ve `.piyango` girmez, orada para kasadan çıkmaz.

- Tavanı aşan kazanç ödenmez, kasada kalır (`kumarTavaniUygula`), mesaj bunu yazar. Kayıp net'i düşürür.
- Tavan günün ilk kumarında sabitlenir: kazanç piyasayı büyüttüğü için kayan tavan hiç dolmazdı.
- Dolunca `kumarYasagi()` İstanbul gece yarısını döner, bütün kumar komutları kendiliğinden kapanır. Sahip muaf değildir, bot hesabı muaftır.

### Faz 54 — Susturmayı dinlemeyene el koyma

`.sustur` komutunun parçası değildir, `lib/spamCeza.js`'te ayrı bir özelliktir; `lib/handler.js` susturulan üyenin mesajını sildikten sonra `susturmaIhlali()` çağırır. Silinen mesajlar `lib/uyeSustur.js:ihlalSay()` ile sayılır (yalnızca bellek, yeniden başlatmada sıfırlanır; `.sustur` ve `.sustur kaldır` da sıfırlar).

- `UYARI_ESIGI`'nci (3) silinen mesajda kişiye özelden "`CEZA_ARALIGI` (3) mesaj daha yazarsan tüm mal varlığının yarısına el koyarım" yazılır. Numara biliniyorsa numarasına gider (`.tabu` gibi).
- 3 mesaj daha yazarsa `spamElKoy()` her şeyin yarısını alır (`SPAM_YUZDE`): banka ve cüzdan hazineye, coin, Suly ve mülklerin yarısı (aşağı yuvarlanır, en pahalıdan) bot hesabına. Darbeyle aynı yoldur (`varlikElKoy`). Eksi cüzdan alınmaz, sigorta ve kalkan korumaz. Sonuç özelden yazılır, gruba duyurulmaz.
- Sonra sayım sıfırlanır, yazmaya devam ederse döngü baştan başlar (yeni uyarı, yeni ceza).
- **Özel mesaj kişi başı 10 dakikada birdir** (`DM_ARALIGI_MS`, `dmIzni`): el koyma sürer, yalnızca mesaj atlanır. 150 mesajlık spam kişiye art arda 50 özel mesaj attırmıştı; alıcının telefonu çözemeyip yeniden istedikçe Signal oturumları bozuldu, bot `Bad MAC` yüzünden hiçbir mesajı okuyamaz oldu. Bu sınır kaldırılmaz.

### Faz 55 — Panelin eksik kartları

Faz 36'dan sonra eklenen her şey panele işlendi. Yeni tablolar `tum()`/`tek()` ile sorulur: tablo yoksa boş döner, eski veritabanında panel çökmez.

- **Hazine:** panel WhatsApp'a bağlanmadığı için bot hesabını bilmez; bot kimliğini `ayar.bot_jid`'e yazar (`botHesabiniTani`). Grup sayfasında kasa, bot cüzdanı, coini ve mülkü, bugünkü maaş, toplam vergi ve bugünkü `.hazine ver` aktarımları. Sıralamada bot "🤖 Hazine" yazar, rekorlara girmez.
- **Grup:** Hükümet (makamlar, darbe ya da kayyum, açık seçimler ve adayların oyu), Kumarhane (en çok kazanan ve kaybeden 3), vergi rekortmenleri, 🟠 Suly (son işlem fiyatı, sahipler), bugünün wordle'ı, evcil hayvanlar (kaçanlar hariç), Cezalılar (`.sustur` ve ambargo). Borçlulara açık tefeci borçları eklendi. Yeni rekorlar: coin baronu, emlak kralı.
- **Servet** artık `.servet` gibi coin, Suly, mülk (toplanmamış kira dahil) ve yatırımı da sayar. Panel anlık kuru hesaplamaz: coin ve mülk son `ekonomi` kaydının kuruyla `bozdurmaDegeri`, Suly `sulySatisDegeri` ile sayılır. Servet çubuğu bu parçaları da çizer.
- **Kişi:** Varlıklar (coin, Suly, mülkler, yatırım, ödenen vergi), Borç ve alacak (kredi, tefeci borcu, verdiği tefeci borçları), kumar karnesinde oyun dökümü (`kumar_oyun`), Hayat kartında makam, susturma, ambargo, kalkan, sigorta ve pet.
- Fiyat grafiğinde `.vuru` dikdörtgenine `fill="transparent"`, yazılara `font-size` özniteliği verildi: stil yüklenmezse grafik siyah dikdörtgen ve dev yazıya dönüyordu (`test/panelhata/` ekran görüntüsü). CSP öznitelikleri engellemez, yalnızca satır içi `style`'ı engeller.

### Faz 56 — `.coinver`

`.xpver`'in coin hali (`commands/coinver.js`, `lib/stats.js:coinAyarla()`): `ownerOnly`, `hidden`, yalnızca özelden, grupta iz bırakmadan düşer. Numara ve grup ayrıştırması `xpver.js`'ten alınır, üye `uyeKimligiBul()` ile bulunur. Eksi adet coin alır, bakiye sıfırın altına inmez. Basılan coin bozdurulunca XP olur, kuru doğrudan etkilemez (coin `paraArzi`'ne girmez).

### Faz 57 — `.kumaraf`

`.kumaraf @kişi` günlük kumar tavanını (Faz 53) dolduranın yasağını kaldırır (`lib/stats.js:kumarAffet()`). Etiket yoksa yazan kendini affeder (WhatsApp kendini etiketlemeye izin vermiyor). Yalnızca bot sahibi ve İçişleri Bakanı kullanır (bot sahibinin kararı). Bakan için `.bakan af` ile aynı `bakan_hak` sayacını harcar, sahip sınırsızdır. Yasak `kumar_gun.net` sıfırlanarak kalkar, tavan aynı kalır: net silinmeseydi tavan dolu olduğu için her kazanç kasada kalırdı. Yani af kişiye o gün bir tavan daha açar. Tavana takılmamış hedef hak yakmaz. İflas ve hapis yasağına dokunmaz, hapis `.bakan af`'ın işidir.

### Faz 58 — Panelde kumar, `.panel`

```
panel_hesap(chat_jid, user_jid, numara, lid, sifre, surum ms)   PK(chat_jid,user_jid)
```

Bot sahibinin kararıyla panel salt okunur olmaktan çıktı: grup üyeleri kumar oyunlarını panelden de oynar. Her hamle bir form gönderimidir, sonuç yönlendirmeden sonra bir kez gösterilir; `oyun.js` bunu sayfa yenilemeden yapar (Faz 59).

- **Kayıt:** `.panel kayıt <şifre>` yalnızca özelden. Kimliği WhatsApp verir, kimse başkasının numarasıyla hesap açamaz. Bot `groupFetchAllParticipating()` ile kişinin üye olduğu grupları bulur, her grup için bir satır yazar (`user_jid` gruptaki üye kimliği, `numara`/`lid` giriş adı, rakamlar). Bot kendi numarasından kayıt olursa `user_jid` üye listesindeki LID değil ana hesaptır (`lib/ozel.js:uyelikleriBul`, `anaHesap`): para (hazine, `.coinver` ile verilen coin) orada durur, LID satırı panelde boş görünüyordu. Grupta yazılırsa şifre kaydedilmez, mesaj silinmeye çalışılır. Şifre `args`'tan değil `text`'ten okunur (`miktarlariCoz` "50m"i sayıya çevirirdi).
- **Gruptan çıkan girmez:** `index.js` `group-participants.update`'te `remove` gelince satırı siler, bot çıkarılırsa grubun bütün satırlarını. Panel her istekte satırları yeniden okur, `surum` oturumdakiyle tutmazsa (şifre değişti) oturum düşer.
- **Giriş:** numara alanı boşsa eski yönetici şifresi, doluysa oyuncu. Oyuncu oturumu yalnızca `/oyun` yollarını görür. Hesap yoksa da scrypt çalışır (`sahteHash`). Deneme sınırı ikisinde ortaktır.
- **Kumar:** `panel/kumar.js` WhatsApp'la aynı fonksiyonları çağırır (`kumarEngeli`, `kumarYasagi`, `miktarCoz`, `bahisOyna`, `xpCek`, `kumarOde`); oyun mantığı `lib/kumar.js` ve `games/*.js`'in dışa açık saf fonksiyonlarıdır, kopyalanmaz. Panel bot kimliğini `ayar.bot_jid`'den öğrenip `botHesabiniTani()`'ya verir; kayıt yoksa kumar kapalıdır, yoksa kayıp ve kazanç hazineye yazılmazdı. İki süreç aynı dosyaya yazar: WAL ve better-sqlite3'ün 5 sn bekleme süresi yeter, her işlem zaten tek transaction.
- **Çok adımlı el** panel belleğindedir, gruptaki oyun yuvasını tutmaz. 3 dk hamle gelmezse WhatsApp'taki gibi kapanır (blackjack `dur`, öteki `çek`). Panel yeniden başlarsa yarım bahis yanar. Açık el varken başka oyun açılmaz. Aynı kişinin iki işlemi arasında 700 ms olmalı: form iki kez gönderilmesin.
- Oyun adı formdan gelir, `Object.hasOwn` ile denetlenir (`constructor` gibi adlar nesne alanı sayılmasın).
- Sahip şansı panelde de işler (Faz 82, Faz 42'deki madde). `.yarış`, `.vs`, `.piyango` panelde yoktur.
- **Görünüm (Faz 59, bot sahibinin isteği: grup aktif kalsın):** `panel/kumarhane.css` yalnızca `body.kumarhane`'yi etkiler. Animasyonlar CSS'tedir, betik olmadan da oynar; gecikmeler satır içi `style` yerine sınıflarla verilir (`d1…d9`, `m1…m3`), çünkü CSP satır içi stili engeller. Sonuç metni (`.gecikmeli`) animasyon bitince açılır, süreler oyuna göre CSS'tedir. Slot şeridi 15 semboldür, son sembol sonuçtur (`SERIT_UZUNLUGU`); uzunluk değişirse `@keyframes makara` da değişir.
- **Bakiye sayacı:** `oyun.js` bakiyeyi eski değerde tutar, animasyon bitince yeni değere sayar (`bakiyeSay`); hemen yazılsaydı makaralar durmadan sonuç belli olurdu. Kazanç ve kayıp halesi de aynı gecikmeyle yanar (`kumarhane.css`'teki `animation-delay` çiftleri).
- **Hızlı bahis:** ½, 2x, Hepsi düğmeleri (`.cipler`) sunucudan `hidden` gelir, `oyun.js` açar; bir karta yazılan bahis bütün kartlara geçer. Betik yoksa düğmeler görünmez, alan elle doldurulur.
- **Duyarlı düzen:** ölçüler `clamp()` iledir, 320 px'te yatay taşma olmamalı. Tek düğmeli oyunlarda (`.masa-kart.tek`) bahis alanı ile düğme yan yanadır. Kart üstüne gelme efekti yalnızca `@media (hover: hover)` içindedir, telefonda dokununca yapışıp kalıyordu.
- **`panel/oyun.js`:** CSP `script-src 'self'; connect-src 'self'` yalnızca bu dosya içindir, satır içi betik yasak kalır. Formu `fetch` ile gönderir, gelen sayfanın `<main>`'ini yerine koyar; hata olursa sayfayı yeniler. Betik yoksa formlar normal çalışır, bu korunmalı. Sesler Web Audio ile üretilir, ses dosyası yoktur; tarayıcı sesi tıklamadan sonra açtığı için bağlam form gönderiminde kurulur. Ses tercihi yalnızca `localStorage`'dadır. Sesin zamanlaması CSS animasyonuna bağlıdır (`canlandir`): biri değişirse öbürü de değişir.

### Faz 60 — Kumarhane düzeni, hesap bölümü, panelde yasak yok

Bot sahibinin isteğiyle kumarhane gerçek bir oyun sitesi gibi düzenlendi ve WhatsApp'taki para komutları panele taşındı. Panele betik yazılabilir (bot sahibinin kararı); satır içi betik ve stil yine yasaktır, CSP değişmedi.

```
panel/hesap.js           hesap işlemleri: banka, kredi, coin, günlük, çalış, kira
panel/hesapSayfalari.js  hesap bölümünün HTML'i
```

- **Sayfalar:** `/oyun?grup=` lobi (kategorili oyun kutuları), `/oyun?grup=&oyun=` tek oyunun sayfası, `/oyun/hesap|banka|coin` hesap bölümü. Oyun ve kategori tanımları `panel/oyunSayfalari.js:VITRIN` ve `KATEGORILER`'dedir; yeni oyun ikisine de yazılır. `POST /oyun/oyna` ve `/oyun/hamle` oyunun kendi sayfasına döner, hamle formu bu yüzden `oyun` alanını taşır.
- **Yan menü** (`yanMenu`) `kabuk`'un `yan` seçeneğiyle `<main>`'in dışına çizilir: `oyun.js` yalnızca `<main>`'i değiştirir. Telefonda `menu-ac` onay kutusuyla açılan çekmecedir, betik gerekmez; 960 px üstünde sabittir.
- **Açık el** hangi sayfada olursa olsun tektir. Başka oyunun sayfasında bahis formu yerine ele dönen bağlantı çıkar, lobide de aynı bağlantı vardır.
- **Hesap işlemleri** (`POST /oyun/islem`) kural kopyalamaz, komutların çağırdığı `lib/stats.js` fonksiyonlarını çağırır (`bankaYatir`, `bankaCek`, `krediCek`, `krediOde`, `coinAl`, `coinSat`, `claimDaily`, `calis`, `kiraTopla`). İşlem adı `Object.hasOwn` ile denetlenir. Sonuç bir kez gösterilir (`bildirim`). Tutar alanının adı `tutar`'dır: `oyun.js` `miktar` adlı bahis alanlarını birbirine eşitler.
- Hesap sayfası açılınca faiz ve kira işlenir (`bankaDurumu`, `mulkDurumu`), `.banka` ve `.mülk` yazmak gibi. Servet `servetDurumu` ile hesaplanır, yazmaz.
- Meslek seçimi, market, borsa, soygun ve grup oyunları panelde yoktur, WhatsApp'ta kalır. Suly (Faz 74) ve mülk (Faz 88) sonradan panele geldi.
- **Panelde kumar yasağı yoktur (bot sahibinin kararı, "enflasyon umrumuzda değil"):** `panel/kumar.js` `kumarYasagi()` çağırmaz; iflas, hapis ve dolan günlük tavan yalnızca WhatsApp komutlarını kapatır. `bahisOyna` ve `kumarOde` panelden `tavansiz: true` ile çağrılır: kazanç kırpılmaz ve `kumar_gun.net`'e yazılmaz, yani panel kazancı WhatsApp'taki tavanı da doldurmaz. 500 XP şartı (`kumarEngeli`) panelde de geçerlidir. Faz 53 ve Faz 58'deki "tavan ve yasaklar ortaktır" notları panel için artık geçerli değildir.

### Faz 61 — Panel blackjack'i: çift, böl, sigorta, teslim

Yalnızca paneldedir (`panel/kumar.js:blackjackHamle`); WhatsApp'taki `.blackjack` hâlâ `kart`/`dur`'dur, çünkü orada her hamle bir yanıt mesajıdır. El artık `el.eller` dizisidir (bölününce iki el), `el.aktif` sıradaki eldir.

- **Ek bahis** (çift, böl, sigorta) `ekBahis()` ile o an cüzdandan çekilir; XP yetmezse hamle reddedilir, el bozulmaz. `el.bahis` toplam yatırılandır ve `kumarOde`'ye o gider, `el.taban` masaya oturulan tutardır (sonraki elin bahis alanı bununla dolar).
- **Çift:** yalnızca iki kartlı elde, bahis ikiye katlanır, tek kart gelir, el kapanır. Bölünmüş elde de yapılır.
- **Böl:** aynı puanlı iki kart (10, J, Q, K eşittir), el başına bir kez. Bölünen aslara birer kart gelir ve eller kapanır. Bölünen elde 21 doğal blackjack sayılmaz, 2x öder (`bjElOdemesi`): sayılsaydı as bölmek 2,5x basardı.
- **Sigorta:** krupiyenin açık kartı as ise ilk hamleden önce sorulur (`sigortaSor`), tutarı bahsin yarısıdır, krupiye blackjack yaparsa 3 katı döner.
- **Krupiye kapalı karta bakar:** açık kart 10'luksa el başlarken, as ise sigorta kararından sonra. Blackjack'i varsa el hemen biter; bakmasaydı çift ve böl parası baştan kaybedilmiş ele yatırılırdı.
- **Teslim:** yalnızca ilk hamlede, bahsin yarısı geri döner.
- Süre dolunca açık bütün eller "dur" sayılır, sorulan sigorta alınmamış sayılır.
- Sayfa yalnızca yapılabilecek hamlenin düğmesini çizer (`gorunum`'daki `cift`, `bol`, `teslim`); denetim yine motordadır. Testler `kumarMotoru({ deste })` ile sabit deste verir, kartlar dizinin sonundan çekilir.

### Faz 62 — Slot geçişi, vurgun şeridi, alt menü

- **Bekleme kutusu** (`oyun.js:beklemeGoster`) gelecek sonuç kartıyla aynı yerde ve ölçüdedir: eski `#sonuc`'un yerine geçer, başlığı ve sonuç yazısı kadar boşluğu (`.bekleme-bosluk`) vardır. Önceden eski sonuç ile dönen makine birlikte görünüyor, yanıt gelince makine aşağı zıplayıp kart yeniden açılıyordu. Sonuç bekleme kutusunun yerine geliyorsa `main.yerinde` yazılır, kartın giriş animasyonu (`--giris`) kapanır; makara şeridi bulanık başlar ki geçişte net kare görünmesin. `.bekleme-bosluk` yüksekliği sonuç yazısı değişirse onunla değişir.
- **Vurgun şeridi:** lobide `kumar_oyun.en_buyuk`'tan grubun en büyük tek el kazançları kayar (`panel/kumar.js:buyukVurgunlar`), bot yoktur. Ad `isimler`'den gelir, `h` kaçırır. Liste dikişsiz dönsün diye iki kez yazılır.
- **Çarpan rozeti ve ödeme tablosu:** tek adımlı oyunda kazanılınca sonuç kartı çarpanı (`.kat`) yazar. Slot ve kazı kazan sayfasındaki ödeme tablosu `SEMBOLLER`, `IKILI_CARPAN` ve `KAZI_ODULLERI`'nden üretilir, elle yazılmaz. Slottaki ödeme çizgisi bot sahibinin isteğiyle kaldırıldı.
- **Rulet çarkı** (`ruletCarki`) sunucuda SVG çizilir, cepler gerçek Avrupa sırasındadır (`RULET_SIRASI`). Kazanan cep dönüş grubunun `transform` özniteliğiyle tepeye çevrilir (satır içi stil yasak), çark tam turla döndüğü için durunca yine tepededir. Top çarkın içindedir: yörüngesi çarka göre ters döner, 3 sn'de cebe düşer, sonra çarkla döner. Bekleme çarkı sayfadaki `<template id="rulet-sablon">`'dan kopyalanır. Süreler (`kumarhane.css`) ile ses (`oyun.js`) eşlidir.
- **İskambil kartı** (`kart()`, blackjack ve hi-lo): yüz ve sırt üst üste durur, kart Y ekseninde döner. Kart sağ üstteki dağıtma kutusundan sırtı dönük uçar, masada çevrilir. Blackjack'te dağıtma sırası gerçek masadaki gibidir (oyuncu, krupiye, oyuncu, krupiye: `d` sınıfı). `oyun.js:kartlariEsle` önceki hamlede masada olan kartı yeniden dağıtmaz (`eski`), açılan kapalı kartı çevirir (`acildi`), yeni kartları 0,4 sn arayla getirir; el bitince sonuç yazısı son kart inince açılır (`bekleN`). Betik yoksa bütün kartlar her sayfada dağıtılır.
- **Masaüstü** (960 px üstü): çark, kartlar ve sonuç kartı telefondakinin kabaca 1,5 katıdır.
- **Alt menü** (`.alt-menu`) telefonda sabittir, 960 px üstünde gizlenir; `yanMenu` ile birlikte `<main>`'in dışında çizilir.

### Faz 63 — `.reborn`

```
reborn(chat_jid, no, zaman ms, arz, kur)              PK(chat_jid,no)
reborn_zengin(chat_jid, no, sira, user_jid, servet)   PK(chat_jid,no,sira)
```

Enflasyon rakamları anlamsızlaştırınca grubun ekonomisi sıfırdan başlar (bot sahibinin kararı). **Enflasyonu durdurmaz**, saati başa sarar. Kurallar `lib/reborn.js`'te, yazma `lib/stats.js:rebornYap()`'ta, oylama `games/reborn.js`'tedir.

- **Tetikleme:** `hidden`, `ownerOnly`, yalnızca özelden (`.darbe` gibi, grupta iz bırakmadan düşer). `.reborn <grup id>` önizler, `.reborn onay <grup id>` oylamayı başlatır, `.reborn iptal <grup id>` kapatır. Rehber `.help reborn` ile yalnızca sahibe özelden açılır.
- **Oylama:** grupta herkes etiketlenir, reborn'un ne olduğu anlatılır; duyuruya `evet`/`hayır` yanıtı oydur, son yanıt geçerli. Her üyeye özelden de kısa bir bildirim gider (bot sahibinin kararı; darbe gibi aralarında 3 sn, numara biliniyorsa numaraya, başlatan sahibe yazılmaz). Özelden yazılan oy sayılmaz, oylama iptal edilirse kalanlara yazılmaz. 10 dk sonra evet hayırdan fazlaysa uygulanır; eşitlik ve oysuz oylama reborn getirmez. Oyun yuvasını tutmaz, kanca `lib/handler.js`'te darbe kancasının yanındadır. Durum bellektedir, bot yeniden başlarsa oylama düşer.
- **Sıfırlanan:** `stats.xp` (seviye de), `SILINEN_TABLOLAR` (banka, kredi, tefeci, yatırım, piyango, ödül, coin, Suly, mülk, portföy, hapis, iflas, sigorta, meslek, `meslek_biten`, ekonomi kayıtları, vergi, kumar tavanı, hazine aktarımı), çete kasaları. Hazine de sıfırlanır, bankasına `HAZINE_TOHUMU` konur: boş kasa krediyi kapatırdı. Yeni para tablosu listeye yazılır.
- **Kalan (bot sahibinin kararı):** mesaj/sticker/ses, rozet, kart, pet, evlilik, makam, unvan, kumar karnesi, şampiyonluk, çete üyeliği, sezon puanı, borsa fiyatları.
- **Yedek:** uygulamadan önce `data/yedek/reborn-oncesi-*.db` alınır, alınamazsa reborn yapılmaz.
- **Açık oyunlar:** gruptaki oyun `endGame` ile kapanır, bahis yanar. Paneldeki açık el `el.reborn` ile damgalıdır, reborn'dan sonra ödenmeden kapanır: ödenseydi eski rakam yeni ekonomiye girerdi.
- **Yıldız:** reborn anındaki en zengin 3 kişi `reborn_zengin`'e yazılır, `.profil` "⭐ Devir zengini" gösterir. Ekonomik bonus yoktur: kalıcı bonus enflasyonu hızlandırırdı.
- **Gizli crash şansı (bot sahibinin kararı):** reborn'dan sonraki 6 saat (`REBORN_SANS_MS`) `.crash`'te ve paneldeki crash'te herkesin kaybeden çekilişi %25 olasılıkla bir kez daha atılır (`sansliCevir`, sahip şansıyla aynı yol). Duyuru yalnızca "bazı kumar oyunlarında şans arttı" der; oyunun adı hiçbir grup mesajına, `.help crash`'e ya da panele yazılmaz. Çarpanı doğrudan büyütmek yerine yeniden atılır: `P = 1,2/x` olsaydı 1,2x altındaki hedef garanti kazanırdı. Beklenen dönüş bu sürede %100'ün üstündedir (yüksek hedefte ~%120), bilerek.
- **Panel:** grup sayfasında Devirler kartı (`panel/veri.js:devirler`) her reborn'un bitiş anını, son kurunu, piyasasını ve zenginlerini gösterir. Gizli şans panelde yazmaz.
- `ekonomiDenetimi` sıfırlanır: silinen günün ekonomi kaydı ilk mesajda yeniden yazılsın.

### Faz 64 — `.wrapped`

Kişinin (`.wrapped`, `.wrapped @kişi`) ya da grubun (`.wrapped grup`) ilk kayıttan bugüne özeti, görsel kart olarak. Yeni tablo yoktur, hiçbir şey yazmaz. Veri `lib/wrapped.js`'te, çizim `lib/wrappedKart.js`'tedir.

- **Kaynaklar** reborn'da silinmeyen tablolardır: `stats` ve `hours` botun ilk gününden sayar; aktif gün, seri, en yoğun gün ve cüzdan zirvesi `gecmis`'ten gelir, o da Faz 31'de başladı. Kart dipte bunu yazar. Kumar toplamı `kumar`'dan, favori oyun ve vurgun `kumar_oyun`'dan (Faz 45'ten önceki eller dökümde yoktur). Reborn'da silinen tablolar (banka, coin, vergi) kullanılmaz: sonuç dönemden döneme tutarsız olurdu.
- **Cüzdan zirvesi** `gecmis.xp`'nin en büyüğüdür, yani gün sonu değil o günün son mesajındaki cüzdandır; banka sayılmaz.
- **Kişilik** (`kisilik()`) sıralı kurallardır, ilk tutan kazanır. Yeni kişilik listeye bir satırdır.
- Bot sıralamalara ve grup toplamına girmez, `.profil` gibi başkasına "gizli"dir. Grup kartında ad düz yazılır, kimse etiketlenmez.
- Metin pango ile çizilir (`dpi: 72`, punto = piksel); kutu yüksekliği metne göre hesaplanır, kart uzar. `quote.js`'teki `circleAvatar`/`letterAvatar` boyut alır.

### Faz 65 — `.poker`

No-limit Texas Hold'em, 2-8 kişi. Kurallar `lib/poker.js`'te saftır (el değeri, yan potlar, bahis akışı), akış `games/poker.js`'tedir. Yeni tablo yoktur.

- **Para oyuncular arasıdır** (`.vs` gibi): kasa, hazine, bot hesabı ve günlük kumar tavanı yoktur, XP basılmaz ve yanmaz. Giriş katılırken `xpCek` ile alınır, oyuncu masadan kalkınca (`kalk`, çipi biter, masa kapanır) `pokerKalk` önündeki çipi cüzdana yazar ve neti `kumar_oyun`'a `poker` adıyla işler. Lobide çıkana giriş karnesiz iade edilir. Kumar şartı (`kumarEngeli`, `kumarYasagi`) oturmada denetlenir.
- **Masa hangi yoldan kapanırsa kapansın para iade edilir:** `.sus` ve reborn oyunu doğrudan `endGame` ile kapatır, bu yüzden `gameManager.endGame` oyunun `onEnd` kancasını çağırır. Poker orada yarım elin katkılarını iade eder (`eliIadeEt`) ve herkesi kaldırır. Kanca tekrar çağrılmaya dayanıklıdır (`cikti` işareti), normal kapanış da aynı yoldan geçer. Reborn `endGame`'i sıfırlamadan önce çağırdığı için iade edilen eski para sonra silinir.
- **Kartlar her elde özelden gider** (bot sahibinin isteğiyle, `.vampir` gibi): mesajı oyuncunun kendi `katıl`ı tetikler, `senderPn`'e gönderilir. İlk elde birine ulaşılamazsa masa kimse oynamadan kapanır, sonraki ellerde grupta uyarılır; oyuncu özelden `.poker` yazınca kartları, masa ve çipi yanıt olarak gelir (`kartHatirlat`).
- **Hamleler son masa mesajına yanıttır**, her hamleden sonra yeni masa mesajı gider ve `setLastMessage` güncellenir. Yalnızca sıradaki oyuncunun hamlesi işlenir; `kalk` her an yazılabilir, sıra gelince çekilir. 90 sn hamle gelmezse borç varsa çekil, yoksa pas sayılır; üst üste 2 zaman aşımı masadan kaldırır.
- **Körler** girişin 50'de biridir (küçük kör yarısı), her 8 elde ikiye katlanır: masa sonsuza dek sürmesin. İki kişide dealer küçük kördür.
- **Bilerek sade:** kısa hepsi (min artırmanın altında kalan all-in) de masayı yeniden açar. Bölünmeyen artık çip dealer'dan sonraki ilk kazanana gider.
- `test/poker.test.js` rastgele binlerce elde çip korunumunu denetler; kural değişirse bu test geçmeli.

### Faz 66 — Panelde sosyal bölüm

Bot sahibinin isteğiyle panel, grubun kendi küçük sosyal ağına dönüştü (ileride ayrı uygulama olacak prototip). Oyuncu girişi artık `/s`'e açılır, kumarhane sol menüdeki "Oyunlar"dır. Kurallar ve yazma `lib/sosyal.js`'te, yollar `panel/sosyal.js`'te, HTML `panel/sosyalSayfalar.js`'te, stil `panel/sosyal.css`'te, betik `panel/sosyal-istemci.js`'tedir. Yeni paket yoktur.

```
sosyal_gonderi(id, chat_jid, user_jid, hedef_jid, metin, medya, zaman)   user_jid '' = bot
sosyal_begeni(gonderi_id, user_jid, zaman)        sosyal_yorum(id, gonderi_id, user_jid, metin, zaman)
sosyal_profil(chat_jid, user_jid, bio, avatar, kapak)
sosyal_dm(id, chat_jid, gonderen, alici, metin, medya, zaman, okundu)
sosyal_hikaye(id, chat_jid, user_jid, medya, metin, zaman)   sosyal_izleme(hikaye_id, user_jid, zaman)
sosyal_bildirim(id, chat_jid, user_jid, kimden, tur, gonderi_id, zaman, okundu)
sosyal_durt(chat_jid, kimden, kime, zaman)        sosyal_xp(chat_jid, user_jid, day, adet)
```

- **Ağ gruptur:** her şey `chat_jid`'e aittir, grubun istatistiği olan herkes otomatik arkadaştır, kişi o gruptaki üye kimliğiyle (`panel_hesap.user_jid`) görünür. Birden çok gruptaki kişi grubu seçer. Başka grubun gönderisi, DM'si ya da görseli görülmez.
- **Medya:** `sharp` ile WebP'ye çevrilip `data/medya/<32 hex>.webp`'ye yazılır; `rotate()` yönü düzeltir, metadata (konum) atılır, görsel olmayan dosya reddedilir. Görsel `/s/medya/<ad>` ile yalnızca o grubun gönderisinde, profilinde ya da kişinin kendi DM'sinde geçiyorsa verilir (`medyaIzni`). Yükleme elle yazılmış multipart ayrıştırıcıyla okunur (`panel/multipart.js`), sınır 12 MB. Medya günlük yedeğe girmez.
- **Hikâye (Snapchat gibi, bot sahibinin kararı):** sahibi dışındaki herkes bir kez görür; açılışta izleme yazılır, görsel yalnızca sonraki `HIKAYE_MEDYA_MS` (2 dk) içinde yüklenir ve önbelleklenmez. Panel hesabı olan herkes görünce ya da 7 gün dolunca (`HIKAYE_AZAMI_MS`, hiç girmeyen yüzünden disk dolmasın) dosyasıyla silinir. Silme izlemeden 2 dk sonra sayılır: yoksa son izleyici görseli yükleyemiyordu.
- **DM** panelde kalır, WhatsApp'a gitmez; yalnızca panel hesabı olana yazılır. WebSocket yoktur, betik 3 sn'de bir yeni mesajı sorar (`/s/mesaj-yeni`, HTML parçası döner, `h` ile kaçırılmış). Uçtan uca şifreleme yoktur: sunucuya erişen DM'yi okuyabilir.
- **XP (bot sahibinin kararı, "az XP"):** günün ilk `SOSYAL_XP_HAKKI` (3) gönderisi `SOSYAL_XP_TABAN` (10) tabanın kurla ölçeğini (`oyunTutari`) `xpAyarla` ile alır; görev ve sezon puanı yazmaz, beğeni ve yorum XP vermez: spam ile XP kasılmasın.
- **Duvar, dürtme, etiket, bildirim:** başkasının profiline yazılan gönderi `hedef_jid` taşır, yazan da duvar sahibi de siler. Dürtme kişi başı saatte birdir. `@Ad` etiketi grubun adlarıyla eşleşir, uzun ad önce (`etiketleriBul`). Beğeni, yorum, etiket, duvar ve dürtme `sosyal_bildirim`'e düşer.
- **Bot olayları** `botGonderisi()` ile akışa "Grup Bülteni" olarak düşer: reborn, darbe sonucu, wordle çözümü, grubun tek el kumar rekoru (`kumarKaydet`, ilk kayıt rekor sayılmaz). Yeni olay bir çağrıdır, hata botu durdurmaz.
- **Profil:** kapak, avatar, biyografi, `.stats` sayıları, rozetler (`lib/rozet.js`), wrapped özeti (`kisiWrapped`).
- **PWA:** `/manifest.webmanifest`, `/sw.js`, ikon (`panel/pwa.js`, SVG'den bellekte üretilir). Servis işçisi yalnızca stil, betik ve ikonu önbellekler; sayfalar kişiye özel olduğu için hep ağdan gelir, ağ yoksa çevrimdışı notu çıkar. CSP'ye `img-src 'self' blob:` (seçilen fotoğrafın önizlemesi), `manifest-src` ve `worker-src` eklendi; satır içi betik ve stil yine yasaktır.
- **Tasarım (Faz 71, bot sahibinin isteği: "old school sosyal medya ama güncel frontend"):** eski Facebook düzeni kalır (mavi üst çubuk, sol menü, orta akış, sağda etkinlik, gündem, son görülenler ve zirve), üstüne yuvarlak köşe (10 px), hafif gölge, hap biçimli giriş kutuları. Simgeler `panel/ikonlar.js`'teki satır içi SVG'dir (`ikon(ad)`, renk `currentColor`, boyut CSS'te), unicode glif kullanılmaz; yeni simge `IKONLAR`'a bir satırdır. Yazı tipi sistem yazı tipidir: CSP `font-src` vermez. 1100 px altında sağ sütun, 760 px altında sol menü kalkar, kartlar kenara yapışır, buzlu alt sekme çıkar (ortadaki Paylaş vurgulu). 370 px altında eylem çubuğunda yalnızca simge kalır, 320 px'te yatay taşma olmamalı. Koyu tema `prefers-color-scheme` iledir. İstemci betiğinin dayandığı sınıf adları (`.eylem`, `.tepki-ana`, `.dm-akis`…) değiştirilmez.
- Betik yoksa her form normal gönderilir (beğeni ve DM sayfayı yeniler). İki yazma arası 1,5 sn'dir (`sosyalMotoru`).

### Faz 67 — Web Push, paylaşım, etiket, tepki

```
sosyal_gonderi.alinti_id   paylaşılan ya da alıntılanan gönderi (0 = yok)
sosyal_begeni.tepki        TEPKILER'den biri; eski beğeniler ❤️
sosyal_push(endpoint, numara, lid, zaman)
```

- **Web Push (`panel/push.js`), paket yok:** push **gövdesiz** gider. Şifreli payload (RFC 8291) yazılmadı, yalnızca VAPID imzası (ES256, `node:crypto`) atılır. Telefon uyanınca servis işçisi metni `/s/push-ozet`'ten çerezle çeker. DM metni bildirimde gösterilmez, yalnızca "X sana mesaj gönderdi" yazar: kilit ekranında okunmasın. VAPID anahtarı ilk kullanımda üretilir, `ayar.vapid_ozel`'e (JWK) yazılır. Silinirse bütün abonelikler geçersiz olur, herkes bildirimi yeniden açar. `sub`, abonelik anında `Host`'tan yazılan `ayar.panel_adres`'tir.
- **Push SSRF koruması:** abonelik adresini kullanıcı verir, sunucu o adrese istek atar. Yalnızca https ve bilinen push servisleri kabul edilir (`endpointGecerli`: FCM, Mozilla, Apple, Windows). Bu liste genişletilirken iç ağ adresi kabul edilmemeli.
- **Kanca:** `lib/sosyal.js` her bildirim ve DM yazıldığında `bildirimKancasi`'nı çağırır. Kancayı yalnızca panel kurar (`sunucuKur`), bot süreci push atmaz: bot gönderileri bildirim değildir. Aynı kişiye 2 sn içinde gelenler birleşir, aynı cihaza 20 sn'de bir push gider. Servis 404 ya da 410 dönerse abonelik silinir. Abonelik cihaza aittir, kişinin bütün gruplarına bağlanır (numara ya da lid). iPhone'da yalnızca ana ekrana eklenmiş uygulamada çalışır (iOS 16.4+).
- **Paylaşım (retweet):** metinsiz ve fotosuz alıntıdır, kişi başı birdir, ikinci kez istenince geri alınır, XP vermez. Paylaşımın paylaşımı özgüne bağlanır (`ozgunGonderi`). Akışta özgün gönderi "↻ X paylaştı" notuyla görünür, tepki ve yorum özgüne gider. Özgün silinince alıntı "silinmiş" yazar.
- **#etiket:** `hashtagler()` harf, rakam ve `_` alır, Türkçe küçük harfe çevirir. `&#39;` gibi HTML varlıkları etiket sayılmaz. Etiket sayfası son 1000 etiketli gönderiyi süzer. Gündem son 7 gündür, aynı kişinin tekrarı bir sayılır: tek kişi spamla gündem yapmasın.
- **Tepki:** kişi başı tek tepki. Başka tepki değiştirir, aynısı kaldırır. Bildirim yalnızca ilk tepkide düşer. Seçici `<details>`'tir, betik gerekmez. Betik varsa sunucu güncel `eylemCubugu` HTML'ini döner, betik çubuğu değiştirir.
- **Akış:** "Daha eski" bağlantısı görünür olunca sonraki sayfa yerinde yüklenir (`/s/akis-parca`, `X-Sonraki` başlığı). 45 sn'de bir yeni gönderi sorulur (`/s/yeni-sayi`, kişinin kendi gönderisi sayılmaz). Yorum sayfa yenilemeden eklenir. Fotoğraf büyüteçte açılır, çift dokunuş ❤️ verir. Yazı kutusu uzar, Ctrl+Enter gönderir. Sonuç şeridi 4 sn sonra kaybolur. `prefers-reduced-motion`'da animasyon yoktur.

### Faz 68 — Yorum yanıtı ve tepkisi, bildirim izni

```
sosyal_yorum.yanit_id                              yanıtlanan ana yorum (0 = gönderiye yorum)
sosyal_yorum_tepki(yorum_id, user_jid, tepki, zaman)   PK(yorum_id,user_jid)
```

- **Yanıt tek seviyedir** (Facebook gibi): yanıtın yanıtı ana yorumun altına düşer, kutuya yanıtlananın `@Ad`'ı ön ek olarak gelir. Yanıtlanana `yanit`, gönderi sahibine `yorum` bildirimi düşer, kimseye iki kez değil. Ana yorum silinince yanıtları ve tepkileri de gider.
- **Yorum tepkisi** gönderi tepkisinin kuralıdır (`TEPKILER`, aynısı kaldırır, başkası değiştirir, bildirim yalnızca ilkinde, `yorum_tepki`). Betik varsa `/s/yorum` ve `/s/yorum-tepki` yorum dalının (`li.yorum-dal`, ana yorum ve yanıtları) güncel HTML'ini döner, betik dalı değiştirir. "Yanıtla" `<details>`'tir, betik gerekmez.
- **İzin şeridi** her `/s` sayfasının başındadır (`izinSeridi`), hangi kutunun görüneceğine betik karar verir. Tarayıcı izin penceresini ancak dokunuşla açtığı için şerit düğmelidir, sayfa açılır açılmaz izin istenmez (Safari ve Firefox engeller). "Sonra" 3 gün susturur (`localStorage`, yalnızca kolaylık). İzin önceden verilmişse abonelik her girişte sessizce sunucuya yeniden yazılır.
- **iPhone/iPad:** ana ekrana eklenmemiş Safari'de push yoktur, izin yerine adım adım "Ana Ekrana Ekle" rehberi çıkar (Paylaş simgesi CSS ile çizilir). Android ve masaüstü Chrome/Edge `beforeinstallprompt` verirse "Uygulama olarak yükle" düğmesi çıkar.

### Faz 69 — `.paylaş`, anket, haftalık gazete

```
sosyal_gonderi.kaynak                                     WhatsApp'tan gelen gönderinin özgün yazarı ('' = panelde yazıldı)
sosyal_anket(gonderi_id, secenekler JSON, bitis ms)       PK(gonderi_id)
sosyal_anket_oy(gonderi_id, user_jid, secim, zaman)       PK(gonderi_id,user_jid)
ayar 'gazete:<chat_jid>'                                  son gazetenin haftası
```

- **`.paylaş`** (`commands/paylas.js`, bot sahibinin kararı): yanıtlanan fotoğraf, animasyonsuz sticker ya da metin, komutu yazanın adıyla akışa düşer; komuttaki not metnin başına eklenir. Başkasının mesajıysa gönderi "WhatsApp'tan · yazan X" der (`kaynak`). Video ve animasyonlu sticker paylaşılmaz. XP vermez. Yanıtta panel adresi `ayar.panel_adres`'ten gelir. Bot süreci push atmaz (Faz 67), etiketlenene bildirim yalnızca panelde görünür.
- **Anket:** paylaş kutusundaki `<details>`; alanlar `secenek1…4` (multipart ayrıştırıcı aynı adlı alanları birleştirir), süre 1/3/7 gün. Metin anketin sorusudur, alıntı ve duvar yazısına anket eklenmez. Oy değiştirilebilir, bitince kapanır. Sonuç ve oy verenler yalnızca oy verene ya da bitince görünür, oy vermeden sonucu görüp çoğunluğa uyulmasın. Çubuk `<progress>`'tir (CSP satır içi stil yok). Bildirim ilk oyda.
- **Gazete:** bot kendiliğinden yazmadığı için tetik paneldir: haftanın ilk `/s` açılışında `gazeteKontrol()` geçen haftayı (pazartesi başı, `haftaAnahtari`) özetleyip bot gönderisi yazar; en çok tepki alan gönderi alıntı kartıdır. İşaret ve yazma aynı transaction'dadır, gazete bir kez çıkar. Boş haftada gazete yazılmaz. Bot gönderileri sayılmaz.

### Faz 70 — Arama, grup sohbeti, etkinlik, haftanın gönderisi

```
sosyal_sohbet(id, chat_jid, ad, kuran, zaman)
sosyal_sohbet_uye(sohbet_id, user_jid, son_okunan)          PK(sohbet_id,user_jid)
sosyal_sohbet_mesaj(id, sohbet_id, gonderen, metin, medya, zaman)   gonderen '' = sistem notu
sosyal_etkinlik(gonderi_id PK, baslik, yer, zaman, hatirlatildi)
sosyal_katilim(gonderi_id, user_jid, durum, zaman)          PK(gonderi_id,user_jid), durum evet|belki|hayir
sosyal_hafta_gonderi(chat_jid, hafta, gonderi_id, user_jid, xp)     PK(chat_jid,hafta)
sosyal_dm.hikaye_id        hikâyeye verilen yanıt ya da tepki (0 = düz DM)
sosyal_izleme.tepki        izleyenin hikâyeye bıraktığı tepki
```

- **Arama** (`ara`, `/s/ara`): kişi adı, etiket ve gönderi metni; `katla()` Türkçe küçük harf ve aksansız karşılaştırır ("sukru" Şükrü'yü bulur). SQLite'ın `lower()`'ı Türkçe harfleri bilmediği için gönderiler son 3000 içinden JS'te süzülür. `#etiket` yazılırsa doğrudan etiket sayfasına gider. En az 2 harf.
- **Yazıyor ve görüldü:** "yazıyor" yalnızca panel belleğindedir (`sosyalMotoru().yaziyor`), betik yazarken 2,5 sn'de bir `/s/yaziyor` atar, sinyal 5 sn sonra düşer, mesaj gidince hemen silinir. `/s/yaziyor` iki yazma arası beklemeye girmez: girseydi hemen ardından giden mesaj reddedilirdi. DM'de "Görüldü" var olan `okundu` alanıdır (`dmGoruldu`), grup sohbetinde üyenin `son_okunan`'ıdır. `/s/mesaj-yeni` ve `/s/sohbet-yeni` JSON döner (`html`, `yaziyor`, `goruldu`/`gorenler`).
- **Hikâye yanıtı** (`hikayeYanit`): yalnızca hikâyeyi açmış kişi (izleme satırı) yazar, sahibi yazamaz. Yanıt ve tepki sahibine DM olarak düşer (`hikaye_id`), tepki ayrıca izleyen listesinde görünür; ikinci tepki öncekinin yerine geçer. Betik form odaklanınca hikâyenin süresini durdurur.
- **Grup sohbeti:** kuran dahil en az 3, en çok 20 kişi; yalnızca panel hesabı olan üye eklenir. Üye seçme kutuları `uye0…uyeN` adıyla gelir (multipart aynı adlı alanların yalnızca ilkini tutar). Okunmamış sayısı `son_okunan`'dan çıkar, menü rozeti ve push (`kaynak 'sohbet'`) DM'lerle birlikte sayar. Medya yalnızca üyelere verilir (`medyaIzni`). Son üye ayrılınca sohbet mesajları ve fotoğraflarıyla silinir.
- **Etkinlik:** paylaş kutusundaki 📅 `<details>`; tarih ve saat İstanbul saatidir (+03:00 sabit), ileri bir tarih ve en çok 1 yıl sonra. Anketle aynı gönderide olmaz, metinsiz paylaşılabilir. Aynı düğme ikinci kez basılınca katılım kalkar, sahibine bildirim yalnızca ilk "geliyorum"da. Hatırlatma: panel 5 dakikada bir `etkinlikHatirlat()` çağırır, başlamasına 1 saatten az kalan etkinlikte "geliyorum" ve "belki" diyenlere bildirim (push dahil) yazar; işaret aynı transaction'dadır, hatırlatma bir kez gider. Bot kendiliğinden yazmadığı için hatırlatmayı panel atar. Sağ sütunda yaklaşan 3 etkinlik.
- **Haftanın gönderisi:** gazete (Faz 69) geçen haftanın en çok tepki alan gönderisini seçer; sahibinin kendi tepkisi sayılmaz ve en az 2 tepki gerekir. Sahibi `HAFTA_ODUL_TABAN` (100) tabanın kur ölçeğini alır (bot sahibinin kararı, `xpVer` ile, sosyal XP'si gibi görev ve sezon puanı yazmaz), gönderide 🏆 şeridi çıkar, kendisine bildirim düşer. Ödül gazeteyle aynı transaction'dadır, bir kez verilir.

### Faz 72 — Sosyal bölümün küçük özellikleri, kalıcı oturum

```
panel_oturum(ozet PK, veri JSON, bitis ms)
sosyal_kayit(chat_jid, user_jid, gonderi_id, zaman)              PK(chat_jid,user_jid,gonderi_id)
sosyal_bahsis(id, chat_jid, gonderi_id, kimden, kime, xp, zaman)
sosyal_gonderi.duzenlendi  son düzenleme anı (0 = hiç)      sosyal_gonderi.vurgun  kazanç kartı JSON ('' = yok)
sosyal_profil.sabit, durum, durum_bitis, aktif, akis_gorulen
```

- **Kalıcı oturum:** `oturumlar({ depo })` belleği önde tutar, bellekte olmayan jetonu `oturumDeposu()`'ndan okur. Testler depo vermez, oturum yalnızca bellektedir.
- **@ önerisi:** adlar `body[data-uyeler]`'dadır (JSON, `h` kaçırır), betik listeyi `textContent` ile kurar. Gönderi, yorum, yanıt ve DM kutularında çalışır. Etiket bildirimi yine sunucuda `etiketleriBul` ile çıkar.
- **Düzenleme:** yalnızca yazan, ilk 10 dakikada (`DUZENLEME_MS`), yalnızca metin. Düz paylaşım ve bot gönderisi düzenlenmez. Yeni eklenen @etikete bildirim gitmez, düzenleyerek bildirim yağdırılmasın. Gönderide "· düzenlendi" yazar.
- **⋯ menüsü** (`<details class="gonderi-menu">`): kaydet, sabitle, düzenle, sil. Betik gerekmez.
- **Kaydedilenler** yalnızca kaydedene görünür, gönderi silinince kaydı da silinir. **Sabit gönderi** profilde kişi başı birdir, yalnızca kendi gönderisi; silinince sabit kalkar.
- **Çevrimiçi:** paneli son 5 dakikada açan (`CEVRIMICI_MS`). `sosyal_profil.aktif` her istekte değil, kişi başı dakikada bir yazılır (`motor.aktifMi`). WhatsApp'ın "çevrimiçi" bilgisi değildir, yalnızca panel.
- **Durum** ("şu an: maçta ⚽"): en çok 80 karakter, 24 saat sonra okunurken düşer, silmek için iş yoktur. Aynı metni yeniden kaydetmek süreyi uzatmaz.
- **Okundu çizgisi:** `/s` ilk sayfası açılınca en üstteki gönderi `akis_gorulen`'e yazılır; bir sonraki açılışta çizgi eski değerin üstüne çizilir, en üstteyse çizilmez.
- **Tema:** `tema` çerezi (`acik`/`koyu`, boşsa cihaz), sunucu `<html data-tema>` yazar. Koyu renkler `sosyal.css`'te iki yerdedir (`prefers-color-scheme` içinde `:root:not([data-tema=acik])` ve `:root[data-tema=koyu]`), biri değişirse öbürü de değişir. Çerez değeri listeden değilse yok sayılır.
- **Bahşiş:** para `xpDevret` ile geçer (bot sahibinin şartı: `.devret` kuralları), kredili ve ambargolu gönderemez, kendine ve Grup Bülteni'ne verilmez. Hazır tutarlar `oyunTutari` ile kurla büyür, elle yazılan tutar `miktarlariCoz` ile okunur. `sosyal_bahsis` yalnızca kayıttır, bakiye `stats`'tadır.
- **Kazanç kartı:** kumarhanede net kazancı bahsin 4 katını (`VURGUN_KAT`) geçen el sonuç kartında "📣 Akışta paylaş" çıkarır. Rakamlar formdan değil kumar motorunun belleğinden gelir (`vurgunAl`), bir kez paylaşılır: sayfadan gelen kazanç sahte olurdu. XP vermez. Panel yeniden başlarsa paylaşılmamış kazanç düşer.
- **Profil vitrini** (`profilVitrini`): unvan, devir zengini, şampiyonluk, makamlar, meslek, eş, çete, pet, hapis. Hiçbir şey yazmaz: kaçmış pet gösterilmez ama silinmez.
- **Haftanın gönderisi** şeridi ödülü yazar (`sosyal_hafta_gonderi.xp`).

### Faz 73 — Kara borsa: `.sulymarket`, `.hack`, `.çete bas`, `.nft`

```
karaborsa(chat_jid, user_jid, kod, adet)                                  PK(chat_jid,user_jid,kod)
hack(chat_jid, user_jid, day, adet, korunma_until ms, duvar_until ms)     PK(chat_jid,user_jid)
cete_silah(chat_jid, anahtar, kod, adet)                                  PK(chat_jid,anahtar,kod)
cete_baskin(chat_jid, anahtar, son_saldiri ms, korunma_until ms)          PK(chat_jid,anahtar)
nft(chat_jid, no, user_jid, fiyat birim, alis Suly)                       PK(chat_jid,no)
```

Kurallar `lib/sulymarket.js` ve `lib/nft.js`'te saftır, NFT çizimi `lib/nftResim.js`'te, yazma `lib/stats.js`'in sonundaki kara borsa bölümündedir. Ürün `kod`'u ve NFT `no`'su veritabanına yazılır, değiştirilmez; yeni NFT sona eklenir.

- **Suly ile satılır, ödenen Suly yanar.** 1 coin kabaca `REFERANS_KUR / BTC doları` Suly eder (BTC 100.000 dolarken 23).
- **Anlık fiyat (Faz 75, Faz 110'da değişti):** `URUNLER` ve `NADIRLIK` fiyatları tabandır, satışta `marketKati()` ile çarpılır (`katliFiyat`, yukarı yuvarlanır). Kat, en zengin 10 üyenin (bot hariç, boş yer 0 sayılır) ortalama Suly'sinin `SULY_REFERANS`'a (400) oranının kareköküdür, en az 1. Önceden toplam `.servet`'e bakıyordu: coinle kumar coini bollaştırınca kat binlere çıktı, 50.000 Suly'si olan güvenlik duvarı alamadı (bot sahibinin şikâyeti). Artık coin, XP ve enflasyon fiyatı etkilemez, yalnızca Suly biriktirmek büyütür; karekök olduğu için Suly biriktiren her zaman daha çok alır. Muhbir ücreti de aynı katladır. Kat saklanmaz, her okumada hesaplanır (`karaborsaKati`). `.sulymarket`, `.nft` ve panel aynı katı gösterir. Panel botu `ayar.bot_jid`'den tanır (`hazineyiTani`) ve bunu her oyuncu isteğinin başında yapar (`panel/sunucu.js:oyuncuIsle`): tanımazsa botun Suly'si en zenginlere girer, fiyatlar şişer (`test/panelkat.test.js`).
- **Özelden alışveriş:** kişinin botla tek ortak grubu varsa o grupta çalışır (`lib/ozel.js`). Birden çok ortak grubu varsa komutun herhangi bir yerine grup id'si yazılır (`@g.us` eki isteğe bağlı, Faz 121): `.sulymarket kullan rüşvet 1203…@g.us`; yazılmazsa bot grupların adını ve id'sini listeler. Id `args`'tan ve `text`'ten çıkarılır (`baglam`), yalnızca kişinin ortak gruplarından biriyle eşleşen sözcük id sayılır, `al 2 3` gibi sayılar karışmaz.
- **Hackerlar (Faz 76, bot sahibinin kararı):** çaylak 50, usta 160, kara şapka 450, elit 900, zero-day 1800 Suly (taban). `HACKERLAR` zayıftan güçlüye sıralıdır: hacker yazılmazsa en güçlüsü kullanılır, `.vurgun`'da da en güçlüsü harcanır (`HACKER_PUANI`). Yeni hacker sona, öncekinden pahalı ve şanslı yazılır, `test/sulymarket.test.js` denetler. `URUNLER`'de yeni hackerlar listenin sonundadır (17, 18): numara kaymasın.
- **`.hack`:** yalnızca özelden. Argümansız yazınca bütün ortak grupları listeler (Faz 122; önceden yalnızca hackerın olduğu grup görünüyordu, öbür grup kayıp sanılıyordu): hackerın olan grupta hedeflerin kimliği, olmayanda "bu grupta hacker yok"; birden çok grupta grup id'si de yazılır. Hedef yalnızca hackersiz grupta bulunursa "kimlik bulunamadı" değil "o grupta hackerın yok" der. Hacker grubun kendi envanterindedir. Kimlik listesi özeldedir: grupta `.id @kişi` yazıp hedefini belli etmesin. Çalınan para hackleyenin **bankasına** girer, coin, mülk (`mulkTasi`) ve NFT ona geçer; toplam değişmez, XP basılmaz. Engeller (duvar, korunma, hak, hapis, boş hedef) hacker'ı yakmaz. Başarıda kimlik gizlidir, duyuruda yazılmaz. Başarısızlıkta VPN yoksa 2 saat hapis ve grupta teşhir (VPN kuralı Faz 74'te). Günde 2 hack, kurban 12 saat korunur. Bot hacklenemez. `.market` kalkanı ve sigorta korumaz, yalnızca duvar korur. Duyuru susturulmuş gruba gitmez.
- **Silah çetenindir:** üye ayrılınca cephanelikte kalır, çete kapanınca silinir. Güç = üye başı 5 + silahlar. Silah gücü üyelerin tekli `.soygun` şansına en çok 10 puan ekler (`soygunBonusu`), `.soygun herkes`'e eklenmez.
- **`.çete bas <ad> [bomba]`:** yalnızca lider. Şans güç oranıdır (%10-90). Kazanan rakip kasanın %20'sini kendi kasasına alır, iki taraf da silah kaybeder. Çete 6 saatte bir basar, basılan 12 saat korunur. Önce tam ad denenir, sonra sondaki sayı bomba sayılır.
- **NFT:** 30 mahluk, grupta her birinin tek sahibi vardır. Görsel `no`'dan türetilir, saklanmaz. Üyeler arası satış Suly'nin el değiştirdiği tek yoldur, bu yüzden iki taraf da `.devret` kapısından geçer (borç, ambargo; `nftTarafEngeli`). `.nft boz` markete ödenenin (`alis`, el değiştirince kalır; 0 ise taban) yarısını geri basar; anlık fiyata bağlanmaz, yoksa ucuzken alıp pahalıyken bozan Suly basardı ve borçluya da açıktır: NFT varken `.iflas` reddedildiği için başka çıkış olmazdı. Geri alım alıştan ucuz kalmalı, yoksa Suly basılır. `.servet` ve panel geri alım değeriyle sayar.
- Reborn tabloların hepsini siler. Darbe, haciz ve spam cezası NFT'ye ve envantere dokunmaz.

### Faz 74 — Yeraltı, panelde Suly borsası ve SulyMarket

```
offshore(chat_jid, user_jid, miktar, baskin, bitis ms)                                  PK(chat_jid,user_jid)
hack_kayit(id, chat_jid, saldiran, kurban, tur, para, vpn, zaman, cozuldu)              tur hack|fidye
fidye(chat_jid, user_jid, saldiran, tutar, bitis ms, kayit)                             PK(chat_jid,user_jid)
maske(chat_jid, user_jid, bitis ms)                                                     PK(chat_jid,user_jid)
vurgun(chat_jid, zaman ms)                                                              PK(chat_jid)
```

Kurallar `lib/yeralti.js`'te saftır, yazma `lib/stats.js`'in sonundaki yeraltı bölümündedir. Özelden yazılan komutların grup ve hedef bulması `lib/ozel.js`'te ortaktır.

- **VPN her saldırıda harcanır** (`.hack` ve fidye, `saldiriHarca`): başarıda izi siler, başarısızlıkta hapisten korur. Önceden yalnızca başarısızlıkta yanıyordu, o haliyle tek VPN `.izsür`'ü uzun süre işlevsiz bırakırdı. `.hack` ve fidye günlük hakkı, duvarı ve korunmayı paylaşır (`saldiriHazirla`).
- **`.vurgun`:** lobi `games/vurgun.js`'te, oyun yuvasını 3 dk tutar, `setLastMessage` yanıtta çağrılmaz (`.açıkartırma` gibi). 3-5 kişi, her rolden bir. Lobide hiçbir şey harcanmaz. Ganimet hazineden çıkar (`kasadanCek`), para basılmaz; hazinenin ve piyasanın %10'unun küçüğüdür: hazine piyasadan kat kat büyük olduğu için yalnızca hazineye bakılsa kur katlanırdı. Grupta 12 saatte bir, bekleme ve gereçler (hacker, çilingir) her iki sonuçta harcanır. Başarısızlıkta VPN'i olan VPN'ini yakıp kaçar.
- **`.offshore`:** komisyon yanar, faiz yoktur. Kilitli para `paraArzi`'ne girer (yoksa yatırmak kuru düşürürdü), `.servet`'e ve sıralamaya girmez; tutarı yalnızca sahibi (özelden ve panelde) ve `.muhbir dosya` görür. Baskın zarı yatırılırken atılır. Borçlu yatıramaz, doluyken `.iflas` reddedilir.
- **`.izsür`:** yalnızca İçişleri Bakanı, `.bakan af` ile aynı `bakan_hak` sayacı. Liste herkese açıktır ama saldırganı söylemez. Bakanın kendi saldırısı "ipucu çıkmadı" görünür. Bulununca çalınanın yarısı bankadan bankaya döner, fidye kilidi kalkar. Kayıtlar 7 günden eskiyse yeni saldırıda silinir.
- **Fidye:** yalnızca `bankaCek` kilitlenir; faiz, vergi, kredi tahsilatı ve haciz sürer, yoksa arkadaşına fidye attırmak sigorta olurdu. Fidye bankadan bankaya geçer, yetmezse olan kadarı.
- **`.muhbir`:** özelden, ödenen Suly yanar. Bilmediğine (kayıt yok, VPN) para almaz.
- **Sahte kimlik:** maskeli soygun özelden yazılır, grupta yazılsaydı maskenin anlamı kalmazdı. Sonuç gruba "Maskeli" duyurulur, yakalanınca maske düşer ve ad yazılır.
- **Gizemli kutu:** alındığı an açılır, tek tek alınır. Beklenen değeri fiyatının altında kalmalı (`test/yeralti.test.js`). Çetesize silah yerine VPN verilir. `hapseAt` cezayı kısaltmaz: kutudaki polis uzun cezayı 1 saate indirmesin.
- **Panel, Suly borsası** (`/oyun/suly`, `panel/sulySayfalari.js`): alım satım `kriptoAl`/`kriptoSat`'tır, dolar fiyatı formdan değil sunucudan gelir (`btcFiyati`). Grafik geçmişi Coinbase, olmazsa Binance mumlarıdır (`btcGecmisi`), saklanmaz. XP grafiği günlük kapanış × o günün `ekonomi` kurudur; iki ölçek tek grafikte çift eksenle çizilmez, ayrı grafiktir. Grafikler sunucuda SVG'dir; `oyun.js` `#suly-canli`'yi 20 sn'de bir `/oyun/suly-canli` ile yeniler (bildirimi tüketmesin diye ayrı yol) ve üstüne gelinen noktayı `.okuma` satırına yazar. Renkler (`#d4760a`, `#8b5cf6`) koyu zeminde renk körlüğü denetiminden geçti.
- **Panel, coin borsası (Faz 78)** (`/oyun/coin`, `panel/sulySayfalari.js:coinSayfasi`, eski "Coin ve mülk" sayfasının yerine): anlık kur, bugünkü değişim (günün açılışına göre), bozdurma, dolaşımdaki coin (`coinPiyasasi`, bot hariç), kur ve piyasadaki para grafiği. Kur gün içinde saklanmadığı için grafik son 30 günün açılış kurudur (`ekonomi`), en sağdaki nokta anlıktır. `#coin-canli` Suly'deki gibi 20 sn'de bir `/oyun/coin-canli` ile yenilenir (`oyun.js` ikisinden hangisi sayfadaysa onu yeniler). Mülkler aynı sayfanın altındadır.
- **XP tutarıyla alım (Faz 78, bot sahibinin isteği):** `coinAl({ xpButce })` o XP'nin aldığı en çok tam coini alır, coin küsuratlı olmaz, artan XP cüzdanda kalır; `kriptoAl({ xpButce })` 8 basamağa kadar küsuratlı Suly alır, ücret bütçeyi geçmez (kayan nokta yuvarlaması için birim bütçeye sığana kadar düşürülür). WhatsApp'ta `xp` kelimesi ya da `hepsi` bütçe demektir (`lib/sayi.js:xpButcesi`, `args`'tan okunur: "1 milyar" orada rakamdır): `.coinmarket coin 1 milyar xp`, `.kripto al suly 50m xp`, `.coinmarket coin hepsi`. Panelde ayrı "XP İLE AL" formu vardır (`coin-al-xp`, `suly-al-xp`, `miktarCoz` ile okunur).
- **Panel, SulyMarket** (`/oyun/sulymarket`): alma, firar, maske takma, fidye ödeme, NFT alma ve bozma. Hack, baskın, vurgun, ilan ve çilingir WhatsApp'ta kalır. NFT görselleri `/nft/<no>.png`, girişsiz ve önbellekli: `no`'dan türer, kişisel veri taşımaz. Profil vitrininde koleksiyon çizilir.

### Faz 77 — Duvar delme, yeni yasa dışı ürünler, efsanevi mülk, yeni NFT'ler

```
kumar_zar(chat_jid, user_jid, bitis ms)   PK(chat_jid,user_jid)
```

Bot sahibinin isteğiyle. Ürünler `URUNLER`'in sonuna eklendi (19-22), numara kaymaz.

- **Duvar delme:** `HACKERLAR[].delme` yüzdedir: zero-day 100, elit 50, öbürleri 0. `saldiriHazirla` delebilen hacker için duvar engelini atlar, `hackYap` zar atar. Delinen duvar çöker (`duvar_until = 0`). Delemeyen hacker ve günün bir hakkı yanar, VPN harcanmaz, hapis yoktur: bedava olsaydı elit deneye deneye %100 delerdi. Fidye duvarı delemez.
- **Duvar 24 saat** (`DUVAR_MS`), süresi bitmeden yenisi alınmaz, tek tek alınır (`karaborsaAl` → `suruyor`). Duvarı süren kişiye kutudan duvar yerine VPN çıkar.
- **EMP** hedefin duvarını yakar, **rüşvet** kişinin çözülmemiş VPN'siz hack ve fidye dosyalarını siler (`.izsür` bulamaz), **sahte pasaport** ambargoyu kaldırır. Gereksizse (duvar, dosya, ambargo yok) harcanmaz. Rüşvet ve pasaport panelden de kullanılır. EMP özelden (`.sulymarket kullan emp <kimlik>`, casus gibi; grupta yazılırsa "özelden yaz" der ve kimseye duyurulmaz) ya da panelde Siber Savaş envanterinden kullanılır (`siber-emp`, bot sahibinin isteği); metin ortaktır (`empMetni`). EMP'si olmayana hedefin duvarı olup olmadığı söylenmez.
- **Hileli zar** (`tur: 'zar'`) alındığı an 2 saat (`ZAR_MS`) başlar, bitmeden yenisi alınmaz. `bahisOyna` içinde uygulanır, bu yüzden WhatsApp'ın ve panelin tek elde biten bütün oyunlarına (`.bahis`, `.slot`, `.rulet`, `.kazı`, `.plinko`, `.crash`) işler: kaybeden çekiliş %50 (`ZAR_SANSI`) olasılıkla bir kez daha atılır, iyisi kalır (`zarliCevir`, `sansliCevir`'in kopyası: `kumar.js` `stats.js`'i çağırdığı için import edilmez). Çok adımlı oyunlara (`.blackjack`, `.mayın`, `.hilo`, `.kule`) işlemez. Beklenen dönüş %100'ü geçer, bilerek: pahalıdır. WhatsApp'ta günlük kumar tavanı yine işler. Reborn tabloyu siler.
- **Efsanevi mülk** (`lib/mulk.js`): her satılık mülkün `<kod>_efsane` sürümü `MULKLER`'in sonundadır, `efsane: true`, `taban` satılık mülkün kodu. Satın alınmaz (`mulkAl` → `satilmaz`), `.mülk yükselt <mülk> [1-4]` ile çıkar (`mulkYukselt`): `adet × %25` olasılıkla bir efsanevi gelir, gelmezse konanlar yanar. Konanların birikmiş kirası önce ödenir. Fiyatı konan 4 mülkün fiyatı, kira yüzdesi 3 katıdır (`EFSANE_KIRA_KATI`): beklenen satış değeri konanlarla aynıdır, kazanç kiradadır. Kirasız arabanın efsanevisi %1 alır. `MULKLER` her yerde koddan bulunduğu için satış, devir, haciz, darbe, hack ve panel ek iş istemez. Adla bulma `mulkCoz()`: "efsane dükkan" ya da "efsanedükkan".
- **Faz 79 ürünleri (23-30, bot sahibinin isteği):** `sureli(chat_jid, user_jid, kod, bitis, sahip)` tablosu süreli etkileri tutar, reborn siler.
  - **Soğuk cüzdan** ve **ayarlı makine** `tur: 'sure'`'dir (`urun.sure` ms): alındığı an başlar, bitmeden yenisi alınmaz (`karaborsaAl` → `suruyor`). Soğuk cüzdan `hackYap`'ta coini ve NFT'yi korur; banka, cüzdan ve mülk yine alınır. Ayarlı makine `bahisOyna`'da yalnızca `oyun === 'slot'` için kaybeden çevirmeyi %60 (`MAKINE_SANSI`) yeniden döndürür, hileli zarla üst üste biner.
  - **Nazar boncuğu** envanterde durur, kendiliğinden işler: `bahisOyna` ve `kumarOde` kayıpta birini harcar, kaybın yarısını geri yazar (`nazarUygula`; tavandan önce). Kazançta harcanmaz. Sonuç `nazar` alanıyla döner, `sonucSatirlari` yazar.
  - **Kimlik hırsızlığı** başarılı `.hack` ya da fidyede harcanır (`kimlikCal`), `sucluGoster` döner: duyuru ve akış "izler X'i gösteriyor" der, X saldırgan, kurban ve bot dışında rastgele üyedir. `hack_kayit` gerçeği tutar, `.izsür` ve `.muhbir` asıl faili bulur.
  - **Mantık bombası** özelden kurulur (`mantikKur`, `sureli` satırı hedefte, `sahip` kuran, 3 gün geçerli, hedefte tek bomba). Hedefin sonraki `bankaCek`'inde patlar (`mantikPatlat`): çekilenin %10'u (`MANTIK_YUZDE`) cüzdanından kuranın bankasına geçer, kuran söylenmez. Toplam değişmez.
  - **Casus yazılımı** özelden (`casusRaporu`): hedefin cüzdan, banka, coin, Suly, mülk ve NFT sayısı, duvar, korunma, soğuk cüzdan ve fidye kilidi. Hiçbir şey yazmaz, yalnızca yazılımı harcar. Kimlik yazılmazsa gruptaki kimlikler listelenir (`.hack` gibi, grupta hedef belli olmasın).
  - **Korsan yayın** özelden (`korsanYayin`): gruba "kaynağı bilinmeyen" duyuru ve akışa bülten, kişi başı 24 saatte bir (`sureli` `korsan` satırı bekleme), en çok 300 karakter. Susturulmuş gruba gitmez, o zaman harcanmaz.
  - **Sahte ihbar** grupta etiketle (`sahteIhbar`): hedef 30 dk hapse girer (`hapseAt`, kefalet hapisteki gibi; kumar, soygun, hack kapanır). VPN varsa harcanır ve risk yoktur; yoksa %30 ihbarcı 1 saat içeri girer, hedef dokunulmaz. Hapisteki hedefe ihbar harcanmaz.
- **NFT serisi 2** (`lib/nft.js:YENI_SERI`, 31-53): `mistik` sınıfında tek NFT, Suly (gözlüklü, kumral bir kız; `lib/nftResim.js:sulyKiz`, vektör çizim), `sirket` sınıfında 9 şirket NFT'si, `efsane` sınıfında Omar (#53, `lib/nftResim.js:omarCizimi`, fotoğraftan aktarılmış vektör çizim; tişörtteki marka çizilmez). Şirketlerin logosu çizilmez, kartta yalnızca borsa kodu (`kod`) yazar. NFT'ler zaten tekildir (`nft` PK'si `chat_jid, no`): sahibi satışa koymadan başkası alamaz.

### Faz 81 — Şeker Fırtınası (yalnızca panel)

Bot sahibi Sweet Bonanza istedi; oyun o türün (düşen semboller, her yerde 8+ öder, kombo, bedava dönüş) **özgün** bir örneğidir, adı, sembolleri, görünümü ve sesi kopyalanmadı. WhatsApp'ta yoktur (bot sahibinin onayı): animasyonsuz hali sıkıcıdır. Kurallar `lib/seker.js`'te saftır, oynatma `panel/seker.js`'tedir.

- **Tek adımlı oyundur:** `TEK_OYUNLAR['şeker']`, `bahisOyna` ile tek transaction; bedava dönüşler dahil bütün el sunucuda baştan hesaplanır, tarayıcı yalnızca oynatır. Adımlar `data-seker`'e kısaltılmış yazılır (tahta 30 harf, `abcdefghz`; sıra `SEKERLER` + dağınık). Sembol sırası değişirse harfler de değişir, sorun değildir: saklanmaz.
- **Matematik:** beklenen dönüş ~%99, bonus ~%98 (bot sahibinin isteği: "kazanma şansı bir tık yükselsin"; kumarhanenin en cömert oyunudur, %100'ü geçmez). `test/seker.test.js` tohumlu simülasyonla %90-100 aralığını denetler. Ödeme, ağırlık, kombo ya da bedava dönüş sayısı değişirse bu test geçmeli; bonus fiyatı (`BONUS_FIYATI`) bonusun ortalamasından yeniden hesaplanır. Tavan `AZAMI_KAT` (5000x).
- **Bonus satın alma:** `hazirla` `kat: BONUS_FIYATI` döner, `tekOyna` bahsi katıyla çarpar; çarpan `sekerCevir` içinde fiyata bölünmüştür. `sonuc.taban` taban bahistir (form onunla dolar).
- **Hileli zar, nazar** `bahisOyna`'dan geçtiği için işler; ayarlı makine yalnızca `slot`'a işler. Sahip şansı burada daha güçlüdür (`sahipSekerSansi`, Faz 82).
- **Efektler telefonu yormamalı:** parçacık, şok halkası, ekran parlaması ve konfeti tek bir `<canvas>`'ta (`efektKur`) çizilir, DOM öğesi açılmaz; zayıf cihazda (`hardwareConcurrency <= 4` ya da hareketi azalt) bütçe 160 parçacıktır. CSS'te yalnızca `transform` ve `opacity` canlandırılır, `filter` animasyonu yazılmaz (parlama `::after` opaklığıdır, gökkuşağı dönen `::before`'dur). 3 gökkuşağı düşünce kalp atışı (`gerilim`), her patlamada uçan XP tutarı ve kombo enerji çubuğu vardır.
- **Tarayıcı:** hareketler Web Animations API iledir (CSSOM, CSP'ye takılmaz; satır içi `style` özniteliği yine yazılmaz). `panel/seker.js` `oyun.js`'ten önce yüklenir; `oyun.js` `window.KumarhaneSes`'i verir, `canlandir` şekerde Promise döner, bakiye oynatma bitince sayılır. Otomatik çevirme yalnızca tarayıcıdadır: bittiğinde formu `requestSubmit` ile yeniden gönderir, hata gelince (boş makine) durur. "Bonus gelince duraklat" işaretliyse bonus gelince otomatik **durmaz, duraklar** (`oto.beklemede`): çubukta DEVAM kalan çevirmelerle sürdürür, DURDUR bitirir; duraklamışken elle çevrilen el otomatiği başlatmaz (bot sahibinin şikâyeti: kalan haklar kayboluyordu). Bonusun gelme şansını etkilemez. Efekt döngüsünde kare süresi eksiye düşmez (`Math.max(0, …)`): rAF zamanı `baslat()`'tan önce olunca halka yarıçapı eksi çıkıp `arc()` hata atıyor, efektler donuyordu. Turbo tercihi `localStorage`'dadır. Betik yoksa son tahta ve özet görünür.

### Faz 83 — Şeker Zinciri (yalnızca panel)

Bot sahibi Candy Crush tarzı bir oyun istedi; oyun türün (yer değiştir, 3+ eşleşme, düşme, özel şekerler) **özgün** bir örneğidir, adı, görselleri ve sesi kopyalanmadı. Kurallar `lib/zincir.js`'te saftır, el `panel/kumar.js`'te çok adımlı oyundur (`COK_OYUNLAR.zincir`), tarayıcı tarafı `panel/zincir.js`'tedir.

- **Beceri parayı etkiler, ödeme insan oyuncuya göredir (Faz 85, bot sahibinin şikâyeti: "hiç kazandırmıyor"):** önce en iyi takası seçen bot paket fiyatını geçemesin diye ayarlanmıştı, gerçek oyuncu %35-40 geri alıyordu. Şimdi göze çarpan en büyük eşleşmeyi seçen, özel doğuranı ve iki özeli birleştireni öne alan, zinciri hesaplamayan oyuncu (`insanHamlesi`) yatırdığını kabaca geri alır (~%104; 20 hamle ~%100, 30 hamle ~%94), rastgele oynayan ~%70 alır, sahip şansında insan ~%119. Bunu sağlayan üç şey: 5 çeşit (6'da zincir azdı, rastgele oynayan %36'da kalıyordu), iki özel birleşince ek ödül yok (insanla rastgele arasındaki farkın çoğu ondandı; patlamanın vurduğu şekerler yine öder), `HUCRE_DEGERI`. **Bütün tahtayı her hamlede hesaplayan bot (`enIyiHamle`) ~%220 alır, bilerek:** az çeşitte zincirler görünen tahtadan öngörülebiliyor; bunu elle yapmak zor, betikle mümkündür. Bot sahibi panelde enflasyonu dert etmediği için kabul edildi. `test/zincir.test.js` insanı %95-115, rastgeleyi %55-85, botu %260 altında tutar; ödeme, kombo, çeşit ya da paket değişirse bu test geçmeli. Düşen şekerleri hep sunucu çeker: önünü görebilen bir hile dönüşü daha da yükseltirdi.
- **Tahta sunucudadır:** her hamle `POST /oyun/zincir`'e gider (JSON, `kumar.hamle`), sunucu takası doğrular, düşen şekerleri `crypto.randomInt` ile çeker, adımları döner; tarayıcı yalnızca oynatır. Tahta sayfadan gelseydi istenen tahta yazılıp XP basılırdı. Betik yoksa hücreler `/oyun/hamle` düğmesidir: ilk dokunuş seçer (`el.secili`), komşuya ikinci dokunuş takas eder.
- **Paket ve giriş (bot sahibinin isteği):** 15, 20, 30 hamle (`PAKETLER`); paket bahsin `kat`'ıdır (1; 1,4; 2,2), fazla hamle hamle başına pahalıdır. Giriş ücreti (`GIRIS_TABAN × kat`, kurla büyür, `girisUcreti`) bahisle aynı transaction'da alınır ve doğrudan hazineye (botun bankası, `kasayaYatir`) girer (`girisliCek`); kumar karnesine yazılmaz, hiçbir durumda geri dönmez. Ödeme `kumarOde` ile `taban × kazanılan kat`'tır, karne ve hazine öteki oyunlar gibidir.
- **Hamle:** patlatmayan takas hamle harcamaz. 3'lü düz patlar. Özel şeker kendi meyvesinin parlak halidir ve rengini korur (Faz 84, bot sahibinin isteği: "5 üzüm birleşince parlak üzüm gelsin"): 4'lü parlak çizgili (satır/sütun), L ya da T parlak bomba (3x3), 5'li ve üstü süper parlak (5x5). Aynı renkle eşleşince patlar ve vurduğu her şeker öder; iki özel yan yana takas edilince yarıçaplar toplanır (`birlesim`); ek ödül yoktur (`BIRLESIM_ODULU` boş, Faz 85). Renksiz gökkuşağı bilerek kaldırıldı: bot sahibi parlak meyvenin meyve olarak kalmasını istedi. Bir el en çok `AZAMI_KAT` (200x) kazanır, ulaşınca kapanır.
- **Şeker yağmuru (Faz 84):** yapacak eşleşme kalmayınca ve hamle hakkı sürüyorsa bütün şekerler dökülür, yerine tamamen yeni tahta yağar (`yenile`), yağarken eşleşenler kendiliğinden patlar ve öder. Yine tıkanırsa yeniden dökülür, 5 denemede eşleşmesiz tahta kurulur. Son hamlede yapılmaz (`yenilensin`), el zaten kapanır. Beklenen dönüş testi bu ödemeyi de sayar.
- **İpucu (Faz 84):** her yanıt ve sayfa rastgele geçerli bir takasın eşleşecek şekerlerini taşır (`ipucu`, en iyisi değil); 3,5 sn hamle yapılmazsa beyaz kenarla parlar. Takasın eşleşmeye katılmayan eşi parlamaz.
- **Bitiş:** hamleler bitince, `bitir` ile ya da 3 dk hamle gelmezse o ana kadarki kazanç ödenir, kalan hamleler yanar.
- **Şans:** sahip şansında (`.şans`, Faz 82) yeni şekerler `SAHIP_SANS` olasılıkla son rengi atlar, az renk daha çok eşleşme demektir. Hileli zar işlemez (çok adımlı oyun), nazar boncuğu `kumarOde`'den geçtiği için işler.
- **Tarayıcı:** parçacıklar Şeker Fırtınası'nın kanvas motorudur (`window.SekerEfekt`), hareketler Web Animations API'dir; satır içi `style` yazılmaz (ışının boyu da kare kareye yazılır). El bitince sonuç sayfası `window.KumarhaneSayfa.degistir` ile getirilir, bakiye oyun.js'teki gibi sayılır. Hızlı hamleler arasında 250 ms olmalı (`ZINCIR_ARALIK_MS`), tarayıcı zaten animasyon bitmeden yenisini göndermez.

### Faz 86 — Yıldırım Kalesi (yalnızca panel)

Bot sahibi Gates of Olympus istedi; oyun o türün (düşen semboller, her yerde 8+ öder, çarpan küreleri, bedava dönüşte biriken çarpan, bonus satın alma) **özgün** bir örneğidir: adı, teması (fırtına ve elementler), sembolleri, görünümü ve sesi kopyalanmadı, tanrı figürü yoktur. Kurallar `lib/yildirim.js`'te saftır, oynatma `panel/yildirim.js`'tedir. Şeker Fırtınası'nın (Faz 81) kardeşidir, aynı yoldan geçer.

- **Tek adımlı oyundur:** `TEK_OYUNLAR['yıldırım']`, `bahisOyna` ile tek transaction; bütün el sunucuda baştan hesaplanır. Adımlar `data-yildirim`'e kısaltılmış yazılır: sembol harfi (`abcdefghiz`), küre `m`, küre değeri `v`'de ayrıca.
- **Küre:** yeni düşen hücre `KURE_ONBINDE` (bedava dönüşte `KURE_ONBINDE_BEDAVA`) olasılıkla ⚡ küre olur, değeri `KURELER` ağırlığıyla 2x-500x. Küre patlamaz, düştüğü yerde kalır. Ana dönüşte kazandıran dönüşün son tahtasındaki kürelerin toplamı o dönüşün kazancını çarpar; bedava dönüşte kazandıran dönüşün küreleri toplam çarpana eklenir, toplam o dönüşü çarpar ve tur boyunca düşmez. Kombo çarpanı yoktur.
- **Matematik:** beklenen dönüş ~%99, bonus (`BONUS_FIYATI` 88x) ~%99 (bot sahibinin isteği: Şeker Fırtınası'yla aynı cömertlikte olsun; ilk ayarda ~%97'ydi). `test/yildirim.test.js` tohumlu simülasyonla ana oyunu %88-102, bonusu %85-108 arasında tutar (bonusun kuyruğu ağır, örnek küçük). Ağırlık, ödeme, küre ya da bedava dönüş değişirse bu test geçmeli; bonus fiyatı bedava turun ortalamasından yeniden hesaplanır. Tavan `AZAMI_KAT` (5000x).
- **Şans:** hileli zar ve nazar `bahisOyna`'dan geçtiği için işler; sahip şansı Şeker Fırtınası'ndaki gibi güçlüdür (`sahipSekerSansi`).
- **Efektler telefonu yormamalı:** şimşekler Şeker Fırtınası'nın tek kanvaslı motorunda çizilir (`window.SekerEfekt().simsek`): her karede yeniden zikzaklanır, parlaklık `shadowBlur` yerine geniş yarı saydam ve ince beyaz iki çizgiyle verilir; zayıf cihazda daha az parça. Patlayan kümeye en çok 3 şimşek iner, küre düşünce şimşek çakar, sayılırken kürelerden çarpan göstergesine şimşek uzanır ve tahta kararır (`.karanlik`, küreler parlak kalır). Arka planda arada uzak şimşek çakar (`::before` opaklığı). CSS'te yalnızca `transform` ve `opacity` canlandırılır.
- **Tarayıcı:** `oyun.js` `canlandir` ve `beklemeGoster`'da `window.YildirimKalesi`'ni çağırır; otomatik çevirmenin bonusta duraklaması Şeker Fırtınası'ndaki gibidir; sonuç yazısı oynatma bitene kadar gizlidir (`.oynuyor .gecikmeli`). Otomatik çevirme, turbo (`localStorage` `yildirim-turbo`), boşluk tuşu ve makinenin altındaki çevir düğmesi Şeker Fırtınası'ndaki gibidir.

### Faz 88 — Panelde Emlak

Bot sahibinin isteğiyle mülk işleri panele geldi (`/oyun/emlak`, `panel/emlakSayfalari.js`, yan menüde Hesap altında). İşlemler `panel/hesap.js`'teki `mulk-al`, `mulk-sat`, `mulk-devret`, `mulk-yukselt`'tir, kural kopyalanmaz: `mulkAl`, `mulkSat`, `mulkDevret`, `mulkYukselt` çağrılır.

- **Devir:** hedef formdan gelir (`hedef` alanı) ve yalnızca grubun istatistiği olan bir üye olabilir (`lib/sosyal.js:uyeler`, bot hariç); kendine verilmez. WhatsApp'taki gibi grup üyeliği sorulamaz, gruptan çıkmış ama satırı duran üyeye de verilebilir.
- **Satış** adet kadar `mulkSat` çağırır, her tane kendi transaction'ındadır.
- **Yükseltme sandığı (bot sahibinin isteği: "efsanevi sandık açılışı gibi döne döne"):** sonuç işlem anında sunucuda belli olur, bildirim `yukselt` alanını taşır. Sayfa bildirim yerine `#sandik` kartını çizer, `panel/emlak.js` (`window.EmlakSandik`) oynatır: sandık iner, konan mülkler içine uçar, üç kez sertleşerek sallanır, patlar, ödül kartı 7 tur dönerek yavaşlar ve sonuç yüzünde durur (%100'de de döner). Kart `rotateY` ile döner, iki yüzlüdür (`backface-visibility`), son açı sonuçtan hesaplanır. "Geç" düğmesi animasyonları bitirir. `oyun.js` `canlandir`'da sandığı ilk sorar, Promise döner, bakiye bitince sayılır. Hareketler WAAPI, yalnızca transform ve opacity; parçacıklar `window.SekerEfekt`, sesler `window.KumarhaneSes`. Betik yoksa ya da hareketi azalt açıksa kart son halini (`kazandi`/`yandi`) düz gösterir. Başarılı yükseltme akışa bülten olarak düşer.
- İki işlem arası 700 ms'dir (`hesapMotoru`): hızlı ikinci form sessizce düşer.

### Faz 89 — Kasalar, panelde Çark ve Coin Market

```
sandik(chat_jid, user_jid, tur, tier, adet)                         PK(chat_jid,user_jid,tur,tier)   tur kasa|anahtar
sandik_hafta(chat_jid, user_jid, hafta, kumar, soygun, alim)        PK(chat_jid,user_jid)
sandik_gun(chat_jid, user_jid, day)                                 PK(chat_jid,user_jid)
```

Bot sahibinin isteğiyle CS tarzı kasalar. Kurallar `lib/sandik.js`'te saftır, yazma `lib/stats.js`'in sonundaki kasa bölümündedir. `.market`'in XP'li random key'leri (`lib/kasa.js`, Faz 23) ayrı sistemdir, karıştırılmaz.

- **Tier:** 5 kasa (`KASALAR`, Faz 119'da 10 oldu): Çaylak 10, Asker 25, Elit 50, Efsane 100, Mistik 200 coin; anahtarları 3, 6, 12, 20, 40 coin. Kasa aynı tier'den bir anahtarla açılır (`sandikAc`, kasa ve anahtar aynı transaction'da düşer). Ödülün rengi CS'teki nadirliktir (`RENKLER`: mavi, mor, pembe, kırmızı, altın). Ağırlıkların toplamı 1000'dir.
- **Ödüller:** coin, koleksiyon kartı (`lib/kart.js`), unvan (var olan unvanı ezmez, yerine yedek coin), NFT (o sınıftan grupta sahibi olmayan biri; hepsi satılmışsa yedek coin, `alis` 0). Suly NFT'si (mistik) Faz 119'dan beri yalnızca T9 (%0,1) ve T10'dan (%0,3) çıkar. Coin beklentisi (yedekler dahil) kasa ve anahtarın fiyatının %35-75'i arasında kalmalı, `test/sandik.test.js` denetler: kasa coinle alındığı için beklenti fiyatı geçerse coin basılırdı. **Suly (Faz 104, bot sahibinin isteği):** her tier'den Suly çıkar (`suly()`, tam Suly, `kripto` bakiyesine yazılır): Suly'nin XP fiyatı kurla büyüdüğü için almak zorlaşmıştı. Mor dilim %7 (30-800 Suly), nadir dilim 200-5.000 Suly; Mistik'in 5.000 Suly'si (%1,5) 1.000 coinden (%0,7) sık çıkmalı (bot sahibinin şartı, test denetler). Suly coin beklentisine girmez.
- **Bedava kasa (bot sahibinin kararı):** WhatsApp kumarında kazanılan elde %4 (`KUMAR_DUSME`), başarılı `.soygun`'da %25 (`SOYGUN_DUSME`), haftada kumardan 3, soygundan 2 (`sandik_hafta`). Düşme `bahisOyna` ve `kumarOde`'de `tavansiz` değilken (yani panel değilken) ve `soygunYap`'ta başarıda olur (`kasaDusur`); sonuç `kasa` alanıyla döner, `sonucSatirlari` ve soygun mesajı yazar. Tier rastgeledir (`rastgeleTier`, Mistik %2).
- **Gecelik anahtar:** her İstanbul gece yarısı herkese 1 rastgele anahtar. Bot kendiliğinden yazmadığı için anahtar kişi `.kasa`'ya ya da paneldeki Kasalar'a baktığında verilir (`gecelikAnahtar`, `sandik_gun`); girmeyenin anahtarı en çok 7 gün birikir (`ANAHTAR_BIRIKME`), ilk bakışta 1.
- **Alım:** `.coinmarket kasa|anahtar <tier> [adet]` ya da `.kasa al|anahtar` (`sandikAl`), ödenen coin yanar. Coinle haftada en çok 7 kasa (`HAFTALIK_ALIM`), anahtar sınırsız. Sınırlar sabittir, değişirse yalnızca `lib/sandik.js` değişir.
- **Devir:** `.kasa devret @kişi kasa|anahtar <tier> [adet]` (`sandikDevret`). Borçlu ve ambargolu gönderemez (`.coindevret` gibi), bota verilmez.
- **`.kasa dağıt` (bot sahibinin isteği):** yalnızca sahip, grupta yazar; başkası yazarsa iz bırakmadan düşer, `details`'te yoktur. Grubun her üyesine T1-T4 arası rastgele 1 kasa (`sandikDagit`, `DAGITIM_AZAMI_TIER`; Mistik verilmez), bot almaz, haftalık sınırlara sayılmaz. Liste ad düz yazılarak duyurulur, kimse etiketlenmez.
- **Testler** kumar ve soygun sonucunu birebir karşılaştırırken `kasa` alanını ayırır: düşme rastgeledir, alan ara sıra gelir.
- **Reborn** `sandik` ve `sandik_hafta`'yı siler (`SILINEN_TABLOLAR`).
- **NFT (bot sahibinin isteği):** `mitik` sınıfı `mistik` oldu. Taktik seri (`TAKTIK_SERI`, 54-63): taktik nişancı oyunlarından esinlenen bıçak, tüfek, tabanca, bomba ve eldiven; hiçbir oyunun skin adı, logosu ya da görseli kopyalanmaz, çizim `lib/nftResim.js:silahCizimi`'dir (vektör, desen `renk`).
- **Panel** (`panel/kasaSayfalari.js`, menüde 🎁 Ödüller): **Kasalar** (`/oyun/kasa`) envanter, açma, kasa ve anahtar alma, içerik yüzdeleri, devir; **Çark** (`/oyun/cark`) `carkOyna`'yı çağırır, WhatsApp'taki `.çark` ile aynı haklardır; **Coin Market** (`/oyun/coinmarket`) `COIN_URUNLERI` (`.hacizall` hariç, o yalnızca WhatsApp'ta işler) ve kasa/anahtar satışı. İşlemler `panel/hesap.js`'tedir (`cark`, `coinmarket-al`, `kasa-al`, `anahtar-al`, `kasa-ac`, `kasa-devret`).
- **Açılış animasyonu** (`panel/kasa.js`, `window.KasaAcilis`): sonuç işlem anında sunucuda belli olur; bildirim `kasaAc` alanında 44 kutuluk şeridi (`serit`, kazanan 38. sırada) taşır. Faz 113'ten beri (bot sahibinin isteği: "daha güzel animasyon") önce sandık sahnesi oynar (`.kasa-sahne`, CSS ile çizilmiş, tier renginde): sandık iner, gittikçe sertleşerek üç kez sallanır, kapağı fırlar, içinden ışık patlar. Sonra şerit 7,6 sn'de yavaşlayarak kayar, çoğu zaman hedefi biraz geçip geri süzülür (bazen komşu kutuya geçip döner), kazanan kutu ortadaki altın çizgide durur (kutunun ortasına değil, rastgele biraz yanına); geçen her kutuda tık sesi ve çizgi seker, hızlıyken üstüne hız çizgileri biner (`.serit-hiz`, opaklığı duraklatılmış bir animasyonun zamanıyla sürülür, satır içi stil yok). Durunca ötekiler söner, kazanan öne çıkar; kırmızı ve altında kart sarsılır, parlama, konfeti ve fanfar. Sonuç kartı döne döne açılır, arkasında nadirlik renginde ışınlar döner (`.sonuc-isin`). "Geç" sandık dahil her şeyi atlar. `.kasa-alan` `min-width: 0` taşımalı: yoksa ızgara öğesi şeridin genişliğini alıyor, sandık ekran dışında çiziliyordu. Çark tekerleği sunucuda SVG çizilir, grup sonuca dönük durur, dış kap ondan geri sarılıp sıfıra döner (betik yoksa sonuç düz görünür). Hareketler WAAPI, yalnızca transform ve opacity; parçacıklar `window.SekerEfekt`, sesler `window.KumarhaneSes`. `oyun.js` `canlandir`'da önce bunları sorar.

### Faz 90 — Yönetim paneli (1. aşama)

```
yonetici(id, ad, rol, eklendi, son_giris, aktif, surum)                               rol sahip|yonetici|moderator
yonetim_kod(ozet PK, yonetici_id, bitis)                                              kodun sha256 özeti
yonetim_is(id, chat_jid, tur, veri JSON, durum, yonetici_id, zaman, islendi, sonuc)   tur duyuru|kasa_dagit
yonetim_kayit(id, yonetici_id, ad, rol, islem, ayrinti, zaman)
ayar 'yonetim:<anahtar>', 'bot_nabiz'
```

Bot sahibinin isteğiyle botu sahip ve yetki verdiği kişilerin yönettiği ayrı bir panel. Aynı panel sürecindedir, `/yonetim` yollarıdır: kurallar ve yazma `lib/yonetim.js` ve `lib/ayarlar.js`'te, yollar ve işlemler `panel/yonetim.js`'te, HTML `panel/yonetimSayfalari.js`'te, stil `panel/yonetim.css`'tedir. Betik yoktur, her işlem bir formdur.

- **Giriş:** yalnızca `.env`'deki sahip bota özelden `.yonetim kod` yazar (`hidden`, `ownerOnly`, grupta iz bırakmadan düşer). Argümansız kod sahibin kendisinindir; `.yonetim kod moderatör Ali` Ali için kod üretir, sahip kodu kendisi iletir. Kod tek kullanımlıktır, 10 dakika geçerlidir (`KOD_MS`), tabloda yalnızca sha256 özeti durur; kişinin yeni kodu eskisini siler. Giriş eski panelin deneme sınırını paylaşır. Kişi adla bulunur (büyük küçük harf fark etmez), kapatılmış kişi yeni kodla yeniden açılır.
- **Oturum** ayrı çerezdedir (`__Host-yonetim`), 12 saattir, `panel_oturum`'a `{ tur: 'yonetim', id, surum }` yazılır. Her istekte yönetici satırı yeniden okunur (`oturumYoneticisi`): kapatılan ya da rolü değişen (`surum`) hemen düşer. Ana çerezde `yonetim` türü oturum eski yönetici sayılmaz: `panel/sunucu.js` yalnızca `oyuncu` ve `yonetici` türünü kabul eder.
- **Roller** (`IZINLER`): sahip her şey; yönetici duyuru, ekonomi, kasalar, ayarlar, kayıt defteri; moderatör gösterge ve duyuru. Sahip satırı tektir, kapatılamaz, rolü değişmez. Rolü ve erişimi Yöneticiler sayfasından ya da `.yonetim kapat <ad>` ile sahip değiştirir.
- **İşlemler** (`ISLEMLER`) kural kopyalamaz, komutların fonksiyonlarını çağırır: `faizKarari` (sahip gibi, günlük sınır yok), `tesvikDagit`, `xpAyarla` (`.xpver`), `coinAyarla` (`.coinver`), `sandikVer` (haftalık sınırlara sayılmaz, eksi alır). Ad `Object.hasOwn` ile denetlenir. Para basan ya da hazineden dağıtan işlemler onay kutusu ister, sunucu da denetler. İki işlem arası 700 ms. Başarılı her işlem `yonetim_kayit`'e yazılır, giriş de.
- **Ayarlar** (`lib/ayarlar.js:AYARLAR`): kasa düşme yüzdeleri ve haftalık sınırları, coinle alım sınırı, gecelik anahtar (aç/kapa) ve birikme günü, günlük kumar tavanı (piyasanın yüzdesi). Bütün gruplarda geçerlidir. Varsayılan `lib/sandik.js` ve `KUMAR_GUNLUK_TAVAN`'dadır; varsayılana dönen ayarın satırı silinir. Okuyan yer `ayarDeger()` çağırır, değer 10 sn bellekte kalır: panelde değişen ayar bota en geç 10 sn sonra geçer. Bu yüzden `.kasa` ve `.coinmarket`'in `details`'i getter'dır. Yeni ayar `AYARLAR`'a bir satırdır. Fiyat katları, günlük haklar ve bekleme süreleri Faz 114'tedir.
- **İş kuyruğu:** panel WhatsApp'a bağlanmadığı için duyuru ve kasa yağmuru `yonetim_is`'e yazılır, bot `lib/yonetimIs.js` ile 5 sn'de bir işler (yalnızca bağlantı açıkken). İş alınırken `isleniyor` yazılır; bot yeniden başlarken yarıda kalan iş hata sayılır, yeniden denenmez: duyuru gitmiş olabilir. Susturulmuş (`.sus`) gruba gitmez, hata yazar. Sırada bekleyen iş iptal edilir.
- **Duyuru** (bot sahibinin kararı, "kendiliğinden mesaj" kuralının istisnası): aynı gruba 10 dakikada en çok bir (`DUYURU_ARALIGI_MS`; denetim ve yazma aynı transaction'da, iptal ve hata sayılmaz), en çok 2000 karakter. "Herkesi etiketle" seçiliyse bütün üyeler `mentions`'a girer ama metne yazılmaz (gizli etiket): uzun @ listesi duyuruyu okunmaz yapardı. İmza "Yönetim"dir, yazan grupta görünmez, kayıt defterinde durur.
- **Kasa yağmuru** `.kasa dağıt` ile aynıdır (`sandikDagit`, duyuru `kasaYagmuruMetni`).
- **Nabız:** bot her turda `ayar.bot_nabiz` yazar, panel 30 sn'den eskisini çevrimdışı gösterir. Bot bağlı değilken duyuru sırada bekler.
- **Görünüm:** koyu "kontrol odası", 860 px altında yan menü üst çubuğa döner. Izgara `minmax(0, 1fr)`'dir: `1fr` olunca kayan menü sayfayı telefonda 762 px'e genişletiyordu.

### Faz 91 — Yönetim paneli (2. aşama)

```
komut_kilit(chat_jid, komut, zaman)   PK(chat_jid,komut)   chat_jid '*' bütün gruplar, komut asıl ad ya da 'panel:<oyun>'
```

Yeni sayfalar: Üyeler (liste, arama, üye kartı), Kumarhane, Devlet, Gruplar. Kural yine kopyalanmaz.

- **İzinler** (`IZINLER`): moderatör üyeleri görür ve susturur (`uyeler`, `moderasyon`); unvan, hapis, ambargo ve panel hesabı (`uyeDuzelt`), devlet, kumarhane ve gruplar yöneticinin; darbe ve gizli şans (`darbe`, `sans`) yalnızca sahibin.
- **Bakım modu** (`lib/komutKilit.js`): `komutKapali()` `lib/handler.js`'te bekleme süresinden sonra denetlenir, yanıt "🔧 bakımda"dır; sahip muaftır. Panel oyunu `panel:<oyun>` adıyla `panel/kumar.js`'in `tekOyna` ve `basla`'sında denetlenir, lobide "🔧 Bakımda" rozeti çıkar, açık el bitirilebilir. `KILITLENMEZ` (`help`, `yonetim`, `konuş`, `sus`, `panel`) kilitlenmez: yardım, yönetim ve susturmayı açma yolu kapanırdı. Liste 10 sn bellektedir (ayarlar gibi). Kumarhane sayfası bütün grupları (`*`), Gruplar sayfası tek grubu yazar. Panel komut adlarını `loadCommands()` ile bir kez okur, gizli komutları göstermez.
- **Susturma bot belleğinde de tutulur** (`lib/mute.js`, `lib/uyeSustur.js`): panel tabloya yazsa bot görmezdi. `.sus`/`.konuş` ve üye susturma bu yüzden iş kuyruğundan gider (`sus`, `konus`, `sustur`, `sustur_kaldir`); okurken panel kendi önbelleğine değil doğrudan tabloya bakar (`susturulanlar`, `suskunGruplar`). Susturulmuş grupta `konus`, `sustur`, `sustur_kaldir` ve `darbe` yine işlenir (`SUSKUNDA_DA`).
- **Üye kartı:** `servetDurumu`, `uyeDurumu` (hapis, ambargo, unvan, kalkan, makam), kasa envanteri doğrudan tablodan (`sandikDurumu` gecelik anahtar verdiği için çağrılmaz). İşlemler: susturma, unvan (`unvanAyarla`, kalkan korunur), hapisten çıkarma (`hapistenCikar`, bakan hakkı harcamaz), ambargo kaldırma (`ambargoKaldir`), panel hesabını kapatma (`panelUyeCikar`), XP, coin, kasa.
- **Devlet:** makamlar ve açık seçimler (`secimDurumu`), kayyum ata ve kaldır (`kayyumAta`, `kayyumKaldir`), seçim iptali (`secimIptal`: adaylık ve oy ücretleri yanar, kayyumdaki gibi), darbe bitir (`darbeBitir`). Darbe başlatmak `.darbe` ile aynıdır ve iş kuyruğundan gider (`darbe`: `darbeBaslat` + `darbeDuyur`); "ONAYLIYORUM" yazılmadan sıraya girmez.
- **Gizli şans** (`.şans`) panelden açılıp kapanır (`sansAc([])` `.env`'deki sahip kimliklerini yazar); `.env`'de sahip yoksa açılmaz.

### Faz 92 — Yönetim paneli (3. aşama)

```
sosyal_engel(chat_jid, user_jid, bitis ms)   PK(chat_jid,user_jid)
yonetim_is.calisma                            işin yapılacağı an (zamanlanmış duyuru); eski satırlar zaman'la taşınır
```

Yeni sayfalar: Moderasyon (sosyal bölüm) ve Sistem (yalnızca sahip, `sistem` izni).

- **Moderasyon** (`moderasyon` izni, moderatör dahil): son gönderiler ve yorumlar, açık hikâyeler; zorla silme `gonderiSil`/`yorumSil`'in `zorla` seçeneğidir (sahiplik sorulmaz, gönderinin yorumları, tepkileri ve fotoğrafı da gider), hikâye `hikayeKaldir`. **Yazma engeli** 1 saat ile 30 gün arasıdır (`engelYaz`): engelli kişi okur ve tepki verir, ama `panel/sosyal.js` bekleme denetiminden sonraki her yazmayı (gönderi, yorum, DM, grup sohbeti, hikâye, profil) reddeder; `.paylaş` da reddedilir. Tepki ve beğeni o denetimden önce olduğu için serbesttir.
- **Zamanlanmış duyuru:** form `datetime-local` alır, İstanbul saati (+03:00 sabit), en az 1 dakika en çok 30 gün sonrası (`ZAMANLAMA_AZAMI_MS`). İş `calisma` anıyla yazılır, bot `isAl(now)` ile yalnızca zamanı gelmiş işi alır (`calisma, id` sırasıyla). 10 dakika kuralı `calisma` üzerindendir ve iki yönlüdür (`yakinDuyuru`): hemen atılan ile birkaç dakika sonraya kurulan arka arkaya gitmesin. Hemen atılan için `bekle`, zamanlanan için `cakisma` döner. Zamanı gelmeden iptal edilebilir.
- **Sistem:** veritabanı boyutu, yedek listesi (`panel/yedek.js:yedekListesi`: günlük, elle, reborn ve sıfır atma öncesi), "şimdi yedek al" (`elleYedekAl`, `db.backup`, `elle-YYYYMMDD-HHMMSS.db`, son 5'i kalır) ve indirme (`/yonetim/yedek?ad=`; ad kalıba ve listeye uymazsa verilmez, yol dışına çıkılamaz; indirme kayda yazılır). Reborn önizlemesi (`rebornOnizle`), oylamayı başlatma ("ONAYLIYORUM", iş `reborn`: bot `rebornDuyur`) ve süren oylamayı iptal (iş `reborn_iptal`, oylama bot belleğindedir). Sıfır atma panelden yapılmaz, bot kapalıyken çalışması gerektiği için yalnızca komutu yazar.
- Yönetim işlemi artık `async`'tir (`motor.islem`), yedek alma beklenir.

### Faz 93 — Yönetim paneli (4. aşama)

```
ekonomi.kasa                                   günün açılışındaki hazine (gununEkonomisi yazar, sıfır atmada bölünür)
yonetim_uyari(id, tur, chat_jid, metin, zaman)  tur bot|enflasyon|is
yonetim_push(endpoint PK, yonetici_id, zaman)
```

Yeni sayfalar: Uyarılar, Grafikler, Toplu işlem; kayıt defterine süzgeç, Ekonomi ve Kasalar'a fiyat ayarları.

- **Grafikler** (`ekonomi` izni): `ekonomi` tablosunun son 60 günü (kur, piyasa, hazine) ve `maas_gun`; günlük kur değişimi çubuktur (artış kırmızı, düşüş yeşil). Grafikler sunucuda SVG'dir, betik yoktur; yazı 17 birimdir çünkü telefonda SVG küçülür. Her nokta günün açılış kaydıdır, anlık değerler başlıkta yazar. Hazine bu sürümden önceki günlerde 0'dır, o günler çizilmez.
- **Uyarılar:** panel dakikada bir `uyariTuru()` çalıştırır (`sunucuKur`'daki `setInterval`, `unref`): bot nabzı eskidiyse "koptu" (kopma başına bir kez: `uyariVar('bot', '', son nabız)`), geri gelince "yeniden bağlandı"; bir grubun anlık kuru günün açılışından `uyariEnflasyon` yüzdesi kadar arttıysa gün başına bir kez; bot bağlıyken 5 dakikadır bekleyen yönetim işi varsa saatte bir kez. Bot kendisi koptuğunu bildiremeyeceği için denetim paneldedir. Ayarlar `uyari` grubundadır (`uyariEnflasyon` 0 kapalı, `uyariBot`).
- **Push:** Web Push altyapısı (Faz 67) kullanılır, ayrı servis işçisi yoktur. Uyarılar sayfasındaki `panel/yonetim-istemci.js` (yönetim panelinin tek betiği) cihazı `/sw.js` ile abone eder, uç noktayı `/yonetim/push-kayit`'e yazar (`endpointGecerli` denetler). Abonelik sosyal bölümle aynı olabilir; "kapat" yalnızca yönetim kaydını siler, kayıtlı mı `/yonetim/push-durum`'a sorulur. `panel/push.js`'in `kanca.cihaza` gönderir; 404/410 gelince iki tablodan da silinir. Servis işçisi push gelince önce `/yonetim/push-ozet`'e sorar: yönetim oturumu ve bu yöneticinin görmediği son 30 dakikalık uyarı varsa JSON, yoksa 204 döner (`pushOzeti`, son gösterilen bellekte), sonra `/s/push-ozet`. Kapatılan yöneticinin cihazına gitmez.
- **Toplu işlem** (`ekonomi` izni, onay kutusu): XP, coin, kasa ya da anahtar; herkese, son 7 günde yazanlara ya da seçilenlere (`kisiler`, `getAll`). Bot `uyeler()`'de olmadığı için almaz. XP `xpAyarla`'ya kişinin kendi `last_seen`'iyle verilir: yoksa toplu XP herkesi "son 7 günde yazan" yapardı. Kayıt defterine tek satır düşer.
- **Fiyat ayarları** (`fiyat` grubu): kasa ve anahtar fiyatı tier başına (`kasaFiyati`, `anahtarFiyati`; satın alma, `.kasa`, `.coinmarket` ve panel bunları okur). Kasa fiyatı kasanın coin beklentisinin altına inemez (`en: ceil(coinBeklentisi)`), yoksa coinle kasa alıp açmak coin basardı. Market çarpanı (`marketFiyatKati`, %25-1000) yalnızca `.market` ürünlerine işler (`marketKatli`: `marketAl` ve `marketFiyati`), random key ve vitrine işlemez: key'in beklentisi fiyatının altında kalmalı. Kredi ek faizi (`krediFaizEk`, 0-20 puan) bütün ürünlere eklenir ve çekilirken `kredi.fark`'a yazılır: açık kredi eski farkla işler. Ayarlar Ekonomi (market, kredi) ve Kasalar (kasa, anahtar) sayfalarındadır.
- **Kayıt defteri araması** (`kayitAra`): metin (kişi, işlem, ayrıntı; Türkçe küçük harf, son 2000 kayıtta JS'te), işlem adı ve İstanbul günü aralığı. En yeni 200 gösterilir.

### Faz 95 — Ödüller kura bağlandı

Bot sahibinin isteği: sabit rakamlı ödüller enflasyonda değersizleşmişti (25.000 XP'lik kart seti hiçbir şey etmiyordu). Kur, anlık kurdur (`anlikKur`).

- **Kurun kareköküyle (`oyunOlcegi`, oyun ödülleri gibi):** çark XP dilimleri (`lib/cark.js:ODULLER[].taban`, yazı `carkEtiketi`, XP `carkXp`), `.günlük` (taban 100-250), `.görev` (`GOREVLER[].odul` taban), sezonun ilk üçü (`SEZON_ODULLERI`) ve haftanın çetesi (`CETE_SEZON_ODULU`). Sezon puanı tabanla yazılır, XP ile değil.
- **Kurla doğrusal (`kurOlcegi`):** kart set ödülü (`lib/kart.js`, kur 2.300.000 iken geçerli XP; `setOdulu`). Kartın değeri key beklenti testine girdiği için key fiyatıyla aynı oranda büyümeli.
- **Çark:** ücret doğrusal, ödül karekök büyüdüğü için beklenti her kurda ücretin altında kalır (`test/cark.test.js` birkaç kurda denetler). `carkOyna` asıl `odul` nesnesini döner (panel dilimi `indexOf` ile bulur), yazı `etiket`, XP `kazanc`'tadır. `.çark durum` ve paneldeki tekerlek bugünkü tutarları gösterir (`carkDurumu().dilimler`).
- Testlerin verdiği sahte çark ödülü (`{ xp: 10 }`) ölçeklenmez.
- Mesaj XP'si (+1/+2) bilerek sabit kaldı: her mesaja kurla XP basmak enflasyonu besler. Key, vitrin, pet, sosyal XP ve haftanın gönderisi zaten kurla büyüyordu.

### Faz 96 — Para sınırı

Bot sahibinin isteği: banka tavanı 1 katrilyondu, enflasyonla doldu. `BANKA_TAVANI` artık 1 kentilyon (1e18), elle yazılabilen tutar `lib/sayi.js:AZAMI_TUTAR` (100 kentilyon, 1e20); `miktarlariCoz` `kentilyon` birimini tanır.

- **Hassasiyet:** JS sayısı 9 katrilyonun (`MAX_SAFE_INTEGER`) üstündeki tam sayıları tam tutamaz, son haneler yuvarlanır (1 kentilyonda 128'in katları). Oyun parası için kabul edildi; BigInt'e geçmek bütün kodu değiştirirdi. Bu yüzden para tutarı denetimi `Number.isSafeInteger` ile değil `tutarGecerli()` ile yapılır (tam sayı ve `AZAMI_TUTAR` içinde). Coin, kasa ve Suly birimi gibi adetler `isSafeInteger`'da kalır.
- **Neden 1e21'in altında:** JS 1e21 ve üstünü `String()`'de "1e+21" yazar; tutarı rakam olarak okuyan her yer (`/^\d+$/`, form değerleri, komut örnekleri) bozulurdu.
- **SQLite:** `INTEGER` sütun 9,2 kentilyona kadar tam sayı tutar, üstünü kendiliğinden `REAL`'e çevirir, okuma ve toplama sürer. Banka tavanı bunun altında kalır. Para sütunları `SUM()` ile değil `TOTAL()` ile toplanır: `SUM` tam sayı toplamı 9,2 kentilyonu geçince "integer overflow" atıyor, piyasa okunamayınca coin market "şu an kapalı" diyordu (bot sahibinin şikâyeti). `TOTAL` kayan noktayla toplar, taşmaz.

### Faz 97 — İngilizce, yeni kurulumun varsayılanları

Bot sahibinin isteği: proje herkese açıldı, kurulumda İngilizce seçilebilsin, varsayılan Türkçe kalsın.

- **Dil** (`lib/dil.js`): `.env`'de `BOT_DIL=en` İngilizce, yoksa Türkçe. Süreç başında bir kez okunur, çalışırken değişmez; `index.js` ve `panel/index.js` dotenv'i ilk import'ta yükler. Metin kodda yan yana yazılır: `t('Türkçe', 'English')`, İngilizcesi yazılmamışsa Türkçesi döner. Ayrı çeviri dosyası bilerek yok: bir metni değiştiren öbürünü görsün. Yeni kullanıcı metni `t()` ile yazılır. `t` dosyada yerel değişken adı olarak kullanılmaz (`(t) =>` gölgelediği için `.panel` bir kez bozuldu).
- **Komut adı:** her komutun `en` alanı vardır, `commands/index.js` onu alias olarak kaydeder, `.help` İngilizce kurulumda onu yazar (`komutAdi`). Türkçe ad her iki dilde çalışır. Alt komutlar (`yatır`/`deposit`, `al`/`buy`) iki dilde de kabul edilir, oyun içi değerler Türkçe anahtar olarak saklanır ve ekranda `lib/kumar.js:degerAdi()` ile yazılır. Ekranda `adlar[0]` yazan tanımlar (meslek, mülk, makam, vurgun rolleri) İngilizce kurulumda İngilizce adı öne alır. `kod` alanları veritabanına yazıldığı için hiç çevrilmez.
- **İçerik:** `data/en/*.json` ve `games/en/` İngilizce havuzlardır (`lib/dataset.js`, `veriYolu()`): dosya yoksa Türkçesi kullanılır. `.kelime`/`.wordle` İngilizcede `api.dictionaryapi.dev` ile doğrular, önbellek anahtarı `en:` ile başlar (`lib/turkishWords.js:kelimeGecerli`).
- **Sayı:** `binlik` ve `Intl` biçimleri `YEREL`'i kullanır (`1,000,000`), `miktarlariCoz` İngilizce birimleri okur (`million`, `billion`, `bn`, `t`…) ve İngilizcede binlik ayırıcı virgüldür.
- **Panel ve loglar (Faz 98):** panelin sunucu sayfaları ve log satırları da `t()` ile yazılır. Tarayıcı betikleri `lib/dil.js`'i okuyamaz: sunucu her betiğin başına `self.PANEL_EN = true|false;` yazar (`betikDili`), betik içinde metin `L('Türkçe', 'English')` ile seçilir (`t` adı betiklerde yerel değişkenlerle çakıştığı için `L`). Form alanlarının adı ve değeri (`name="tepki"`, `value="kasa"`), işlem ve izin anahtarları (`gizli('darbe', …)`) çevrilmez: bir kez çevrildi ve form bozuldu. Yönetimde onay kelimesi İngilizcede `CONFIRM`'dur. Yönetimin komut listesi kilit anahtarı olarak Türkçe adı tutar, ekranda İngilizce adı ve kategoriyi yazar.
- **Kalan Türkçe:** `data/*.json` dışında kalan Türk kültürüne ait özel adlar (kart setleri); banka adları İngilizcede uluslararası adlarıyla yazılır (Ziraat Bank, Isbank, Yapi Kredi). `test/dil.test.js` İngilizce kurulumda her komutun İngilizce adını ve Türkçe harfsiz açıklamasını denetler.
- **Varsayılanlar (yeni kurulum):** gizli şans kapalı (`ayar.sahip_sans` kaydı yoksa), banka faizi %0,5 (`FAIZ_YUZDESI`; kredi +4), `.roastsert` kapalı (`AYARLAR.roastsertAcik`, yönetim paneli › Gruplar › İçerik). Var olan grupların faizi değişmesin diye `lib/db.js` bir kez, `faiz_varsayilan_tasindi` işaretiyle, faiz satırı olmayan gruplara %15 yazar (`ESKI_FAIZ_YUZDESI`).

### Faz 99 — `.toksik`

```
toksik(chat_jid, user_jid, bitis ms, koyan)   PK(chat_jid,user_jid)
```

Bot sahibinin isteği: işaretlenen üyenin her mesajına bot toksik bir emojiyle **tepki** bırakır (`{ react: { text, key } }`), yanıt mesajı yazmaz. Kurallar `lib/toksik.js`'te, kanca `lib/handler.js`'te istatistik kaydının hemen arkasındadır; tepki beklenmez, gitmese de mesaj komut olarak işlenir.

- `.toksik @kişi [dakika]` ya da mesajına yanıtla `.toksik`; varsayılan 60 dk, en çok 1440. Herkes kullanır (eğlence komutu), bekleme 30 sn. Yeniden işaretlemek süreyi yeniler. Bot işaretlenemez.
- **Kaldırma:** işareti koyan, grup adminleri ve sahip (`koyan` sütunu). İşaretlenen kendini temizleyemez.
- **Hız sınırı:** aynı kişiye 3 sn'de en çok bir tepki (`TEPKI_ARALIGI_MS`, bellekte): art arda yazan kişiye her mesajda tepki WhatsApp'ın hız sınırına takılır, numara riske girer. Aradaki mesajlar tepkisiz kalır. Bu sınır kaldırılmaz.
- Tepki, tepki ve sistem mesajlarına bırakılmaz (`ATLANAN_TURLER`). Susturulmuş grupta (`.sus`) tepki yoktur, botun kendi mesajına da. Kişi LID ya da numarayla gelebildiği için `sender` ve `senderPn` ikisine de bakılır.
- Süresi dolan kayıt ilk okumada silinir, bot kendiliğinden duyurmaz.

### Faz 100 — Yaratıcı adı

Bot sahibinin isteği: grupta yaratıcının adı geçince bot mesaja ❤️ bırakır ve "X benim yaratıcımdır, biat edin" diye yanıtlar. Kurallar `lib/yaratici.js`'te, kanca `lib/handler.js`'te `if (!parsed.body) return`'ün hemen arkasındadır, beklenmez.

- **Ad koda yazılmaz:** depo herkese açık. `.env`'deki `YARATICI_ADI` okunur, boşsa özellik kapalıdır. Tetikleyen sözcükler varsayılan olarak tam ad ve soyaddır (en az 4 harf); ad tek başına değildir, yaygın bir ad başka kişilerde de tetiklerdi. `YARATICI_KELIMELER` (virgülle) bunu değiştirir. Eşleşme Türkçe harf ve aksan katlanarak, bütün sözcük olarak yapılır ("Aciroğlu'na" tutar, "Aciroğlular" tutmaz).
- **Döngü yok:** botun kendi mesajı (`sentByBot`) atlanır, yanıtta da ad geçtiği için bot kendine yanıt verirdi. Komut mesajı ve susturulmuş grup atlanır, özel sohbette çalışmaz.
- **Sınır:** yazılı yanıt grup başına 10 dakikada bir (`YANIT_ARALIGI_MS`), tepki 3 sn'de bir; ad geçen öteki mesajlar sessiz kalır. Herkes adı yazarak botu konuşturabildiği için bu sınır kaldırılmaz. Sayaç bellektedir.

### Faz 102 — Signal log yağmuru

Bot sahibinin şikâyeti: pm2 logu `Closing session: SessionEntry {…}` dökümleriyle doluyor, bu sırada bot komutlara cevap vermiyordu. Dökümlerde hep aynı karşı kimlik anahtarı vardı: bir cihaz botun mesajlarını çözemiyor, her mesajı yeniden istiyor, Baileys her istekte oturumu zorla yeniliyor (`forced new session for retry recp`), libsignal da her yenilemede oturumun tamamını (özel anahtarlar dahil) senkron olarak konsola basıyordu.

- `signalGurultusunuSustur()` (`index.js` başında) `console.log/info/warn`'u sarar, `SUSAN_ONEKLER` ile başlayan satırları yazmaz, yalnızca sayar. Dakikada 20 yenilemeyi geçerse tek satırlık uyarı yazar: sayı ve en çok yeniden isteyen 5 cihazın JID'i (`yenidenDenemeIzle`, `CB:receipt` `type=retry`). Anahtar yazılmaz.
- `msgRetryCounterCache` soketten bağımsızdır (`denemeSayaci`, 1 saat): Baileys varsayılanı her yeniden bağlanmada sıfırlanıyor, aynı mesajın 5 deneme sınırı baştan başlıyordu.
- **Botun cevapsız kalmasının asıl sebebi:** Baileys yeniden isteğe yanıtı (oturumu zorla yenileme, ön anahtar sorgusu, mesajı yeniden şifreleyip gönderme; birincil telefonsa bütün gruba) gelen mesajları işleyen kilidin (`processingMutex`) içinde yapar. Hiç çözemeyen cihaz botun her mesajını 5 kez ister, gelen komutlar bu işlerin arkasında dakikalarca, döngü sürerse saatlerce bekler. `denemeSayaci` bu yüzden cihaz başına 10 dakikada en çok 10 yeniden deneme yapar (`CIHAZ_KOTA`), sonra o cihazın anahtarına sınırda değer (99) döner: Baileys "çok kez gönderildi" deyip hiçbir iş yapmadan geçer, kilit boşalır. Kota dolunca cihaz JID'iyle tek uyarı yazılır. Katılımcısız anahtar (`id:undefined`, özel sohbet) kotaya girmez. **Kota yalnızca botun kendi mesajını yeniden göndermeye uygulanır:** aynı sayaç, botun çözemediği gelen mesajı gönderenden yeniden istemek için de kullanılır; o yol kilidi tutmaz ve kotaya girerse kişinin mesajları kaybolurdu. `gelenMesajIzle` (`CB:message`) gelen mesajların id'sini not eder (son 5000), onların anahtarı hiç sayılmaz. Kota kaldırılmaz.
- Sebep olan cihaz genellikle kullanılmayan bir bağlı cihazdır (eski WhatsApp Web, kapalı tablet); uyarıdaki JID'in sahibi Bağlı cihazlar'dan onu çıkarır.

### Faz 103 — Sesli sticker

Bot sahibinin isteği: bot sesli sticker üretsin. WhatsApp 2026 sonunda getirdi; herkes alıp dinleyebiliyor, oluşturma çok az kişide. Baileys 6.7.24'ün protokolünde yok, biçim belgelenmemiş.

- **Teşhis:** `lib/sesliSticker.js:sesliStickerIzle()` `proto.Message.decode`'u sarar, çözülen ham baytta alan 134 ya da sticker içinde 22'den büyük alan varsa ağacı loga yazar ("Sesli sticker yapısı"). Yalnızca alan numarası, tür, uzunluk, varint ve mime kalıbına uyan dizge yazılır; anahtar, adres ve metin yazılmaz. Süreç başına en çok 5 kayıt.
- **Öğrenilen yapı** (gruba atılan gerçek sesli sticker'lardan): `Message.134` (audioStickerMessage, FutureProofMessage) → `1` (message) → `26` stickerMessage (hareketli WebP, `isAnimated`) ve onun içinde `26` audioMessage (`audio/ogg; codecs=opus`, `seconds` ≤ 10, ayrı yüklenmiş medya). Üstte `messageContextInfo.messageSecret`.
- **Gönderme (`.seslisticker`, `sesliStickerGonder`):** Baileys yükseltilmez. Sticker ve ses `prepareWAMessageMedia` ile ayrı yüklenir, ikisi 6.7.24'ün proto'suyla kodlanır, bilinmeyen alanlar (`26` içindeki `26` ve `134`) elle bayt olarak yazılır (`alanBayt`). `hamAlanKodlayici()` `proto.Message.encode`'u sarar: mesajda `HAM_ALANLAR` sembolüyle duran alanları kodun sonuna ekler; iç içe kodlamada (kendi cihazlara giden `deviceSentMessage`, `getMessage` ile yeniden gönderme) da çalışır. Mesaj `relayMessage` ile gider, `rememberSent` ile saklanır. Bilinen eksik: 6.7.24 bu mesaja `mediatype` özniteliği koymaz (gerçek istemci muhtemelen `sticker` yazar).
- **Süre:** görüntü ve ses aynı uzunluktadır (`lib/sticker.js:sesliStickerParcalari()`, bot sahibinin şikâyeti: ses 6 sn'lik animasyondan uzun kalıyordu): videonun süresi (`ffprobe`) ya da 10 sn, hangisi kısaysa. Video `temp/`'e yazılır (mp4'ün dizini sonda olabilir, pipe'tan okunmaz). Animasyon 800 KB'a uzun basamaklarla (`UZUN_ADIMLAR`, 6 fps'e kadar) sığdırılır; yine sığmazsa görüntü ve ses birlikte %80'e, sonra %60'a kısalır. Ses akışı yoksa `ses: null` döner ve komut "bu videoda ses yok" der. `audioMessage.seconds` bu sürenin yuvarlanmışıdır.
- Canlı bağlantıda çalıştı (bot sahibi denedi). Alıcıda düz sticker ya da "desteklenmiyor" görünürse yapı yeniden loglanan gerçek mesajla karşılaştırılır.

### Faz 105 — Para tavanı ve donmuş ekonomi

Bot sahibinin isteği: reborn atılsa bile para bir günde şişiyordu. Tavan `lib/sayi.js:PARA_TAVANI`'dır (Faz 123'ten beri 999 desilyon, 9,99e35; önceden 999 sekstilyon); banka tavanı ve yazılabilen tutar (`AZAMI_TUTAR`) da budur, `sekstilyon`…`desilyon` ve `sextillion`…`decillion` birimleri okunur. Kurallar `lib/paraTavani.js`'tedir.

- **Rakam yazımı:** JS 1e21 ve üstünü `String()`'de "1e+21" yazar. Tutarı rakam olarak geri okunacak metne yazan her yer `rakam()` kullanır: `miktarlariCoz` çıktısı, kopyalanacak komut örnekleri, panelde `h` şablonu (sayı değerleri hep `rakam` ile yazılır), `oyun.js`'teki hızlı bahis düğmeleri. Gösterim `binlik()` ile kalır, o zaten rakam yazar.
- **Otomatik oylama:** `lib/handler.js` grup mesajında, grup başına dakikada bir (`denetimZamani`) `piyasaParasi()`'na bakar; tavana ulaşmışsa `rebornDuyur({ otomatik: true })` başlatır. Donmuş, susturulmuş, darbe ya da oylama süren grupta başlamaz. Otomatik oylamada kimseye özelden yazılmaz (sahibin kararı değil, grup etiketi yeter).
- **Ret:** oylama (otomatik ya da sahibin) reddedildiğinde piyasa hâlâ tavandaysa ekonomi donar (`paraDondur`), bot "kimse para kazanamaz" der, akışa bülten düşer. Donukluk yalnızca reborn ile kalkar (`rebornYap` → `paraCoz`); sahip `.reborn onay` ya da yönetim panelinden yeni oylama açabilir. Donmuş grupta otomatik oylama yeniden başlamaz.
- **Donmuş ekonomi iki katmanlıdır:** para getiren ve taşıyan komutlar kapanır (`donuktaKapali`: kumar, ekonomi ve toplum kategorileri ile `.vurgun`; bakma komutları, makamlar, `.reborn` ve sahibe özel komutlar açık), özel sohbette herhangi bir grup donmuşsa kapalıdır. Panelde yeni kumar eli, hesap işlemleri ve bahşiş kapanır. Kaçan yollar (mesaj XP'si, faiz, tahsilat) için `lib/db.js`'teki tetikleyiciler bot dışında kimsenin `stats.xp` ve `banka.bakiye` artışını geri alır; eksi cüzdan sıfıra kadar düzelebilir. `addXp` ve `oyunOdulu` 0 döner, oyun mesajı "+0" yazar. Bot (hazine) kayıpları almaya devam eder.
- Bayrak `ayar`'dadır, panel ve bot ayrı süreç olduğu için 10 sn bellekte kalır.

### Faz 106 — Coin ve mülkle kumar

Bot sahibinin isteği: tek adımlı oyunlar (`.bahis`, `.slot`, `.rulet`, `.kazı`, `.plinko`, `.crash`; panelde bunlar ve Şeker Fırtınası, Yıldırım Kalesi) XP yerine coin ya da mülkle de oynanır. Yazma `lib/stats.js:varlikBahsi()`'dir, tek transaction.

- **WhatsApp:** `lib/kumar.js:varlikAyir()` argümanlardan `5 coin`, `coin 5`, `hepsi coin` ya da bir mülk adını (`ev`, `efsane dükkan`) ayırır, kalanı komutun kendi ayrıştırmasına gider (`.rulet 5 coin kırmızı`, `.bahis ev tura`). `kumarOyna({ varlik })` 500 XP şartını aramaz, kumar yasağı (iflas, hapis, tavan) yine işler.
- **Karşı taraf botun coin bakiyesidir:** coin kaybı ona gider, kazanç ondan ödenir, yetmezse basılır (XP'deki `hazinedenOde` gibi). Coin bahsinde `floor(adet × çarpan)` döner. Mülk bahsinde değer mülkün anlık coin fiyatıdır (`mulkAnlik`, Faz 123): çarpan 1 ve üstündeyse mülk kalır, `floor(değer × (çarpan − 1))` coin gelir; altındaysa mülk bota geçer (`mulkTasi`, birikmiş kira sahibine ödenir), `floor(değer × çarpan)` coin teselli döner. Beklenen dönüş XP oyunuyla aynıdır (aşağı yuvarlama dışında).
- Hileli zar, ayarlı makine, sahip şansı ve reborn crash şansı işler; kumar karnesi, günlük tavan, nazar boncuğu ve kasa düşmesi işlemez (hepsi XP üzerindendir).
- **Panel:** tek adımlı oyun kartında "Ne ile" seçimi (`para`: `xp`, `coin` ya da mülk kodu; yalnızca coini ya da mülkü olana çıkar, `mulkListesi`). Coinde bahis alanı adettir, Şeker Fırtınası ve Yıldırım Kalesi'nde bonus adedi katıyla çarpar; mülkle bonus alınmaz. Sonuç kartı `varlikSonucu` ile coin ve mülk yazar, animasyon XP oyunuyla aynıdır.
- Donmuş ekonomide (Faz 105) kumar komutları ve panelde yeni el kapalı olduğu için varlık bahsi de kapalıdır.
- **Çok adımlı oyunlar mülkle oynanmaz, Şeker Zinciri coinle de oynanmaz:** `basla` bu durumda eli açmaz. Önceden seçim mayında görünüyor ama el XP ile açılıp XP ile ödeniyordu; oyuncu coinle oynadığını sanıp "kazancım gelmedi" dedi (bot sahibinin şikâyeti). Mayın, kule, hi-lo ve blackjack Faz 108'den beri coinle oynanır.
- **Son oynanan coin ya da mülk bitse de seçenek formda kalır** (`×0`): seçim kalkınca form `para` göndermiyor, otomatik çevirme sessizce XP ile sürüyordu. Şimdi sonraki çevirme "coinin yok" deyip otomatiği durdurur.

### Faz 107 — Sisli Liman (yalnızca panel)

Bot sahibinin isteği: WhatsApp'taki `.vampir` düzelene kadar panelde gizli rollü bir grup oyunu (Town of Salem, Feign, Wolvesville türü), telefon, tablet ve bilgisayardan, en az 4 kişiyle. Oyun türün **özgün** bir örneğidir: adı, rolleri, teması (sisli liman, kaçakçılar) ve görünümü kopyalanmadı. Kurallar `lib/liman.js`'te saftır, masa `panel/liman.js`'te (`limanMotoru`), HTML `panel/limanSayfalari.js`'te, tarayıcı betiği `panel/liman-istemci.js`'tedir (`/liman.js`). Yan menüde "👥 Grup oyunları", lobide afiş.

- **Masa grup başına tektir (kimin gördüğü Faz 135'te) ve yalnızca panel belleğindedir:** panel yeniden başlarsa masa düşer. Para yatırılmaz, kayıp yoktur. 4-15 kişi (`MIN_OYUNCU`, `MAX_OYUNCU`), kuran başlatır, lobi 15 dk hareketsiz kalırsa kapanır.
- **Roller, fazlar, kazanma ve canlılık Faz 134'te değişti**, aşağıdaki maddelerin güncel hali oradadır.
- **Fazlar:** gece 60 sn (`GECE_MS`), gündüz 150 sn (`GUNDUZ_MS`); herkes eylemini yapınca ya da oy verince faz erken biter. Kaçakçı oyu bölünürse en çok oy alanlardan biri çekilir. Gündüz tek başına en çok oyu alan asılır, eşitlikte ve pas çoğunluktaysa kimse asılmaz (`.vampir` gibi). Ölenin ve asılanın rolü açılır. 20 günde biterse kazanan yoktur (`AZAMI_GUN`). Oyun sürerken masadan kalkan ölmüş sayılır.
- **Kazanma:** kaçakçı kalmazsa liman, kaçakçılar öteki canlılara yetişirse kaçakçılar (`kazanan`). Kazanan takımın herkesi (ölüler dahil) `oyunOdulu` alır (`ODUL` taban: liman 120, kaçakçı 200, meczup 250), sonuç akışa bülten düşer. Biten masa 10 dk görünür, yeni masa hemen kurulabilir.
- **Gizlilik:** `gorunum()` oyuncuya yalnızca görmesi gerekeni verir: kendi rolü, ölülerin rolü, kaçakçıya öteki kaçakçılar; gece genel sohbet kapalıdır, kaçakçı ve ölü kanalları yalnızca onlara gider. Bitince her şey açılır. Roller sayfaya hiç yazılmaz, betikten okunamaz.
- **Canlılık:** WebSocket yok. Betik `/oyun/liman/durum?grup=&v=<sürüm>`'ü 2 sn'de bir (sekme arkadaysa 8 sn) sorar, masa değişmediyse 204, değiştiyse `#liman`'ın yeni HTML'i JSON'da gelir; yazılan mesaj, odak ve sohbet kaydırması korunur. Formlar `X-Liman: 1` başlığıyla `POST /oyun/liman`'a gider, yanıt yine HTML'dir. `oyun.js` `data-liman` formlarına dokunmaz. Betik yoksa formlar normal gönderilir, hata bir kez gösterilir. Gövde sınırı 4096 (Türkçe 200 karakter kodlanınca 1024'ü geçiyordu). Aynı kişinin iki işlemi arası 800 ms.
- Geri sayım sunucu saatine göredir (`data-simdi` ile fark). Sohbet en çok 200 karakter, masada son 150 mesaj kalır.
- **Sahne ve animasyon (bot sahibinin isteği: daha gerçekçi):** masanın arkasında gök, yıldızlar, ufukta ay ya da güneş, yakamoz, süpüren fener ışığı, kayan sis ve dalgalı deniz vardır (`.liman-sahne`). Sahne `#liman`'ın **dışındadır** (`.liman-kap`): masa 2 sn'de bir değişince animasyonlar baştan başlamasın. Sunucu halini `data-sahne`'ye yazar (`sahneSinifi`: gece, gündüz, alacakaranlık, zafer, kanlı), betik yalnızca sınıfı kopyalar, geçiş opaklık ve transform'ladır. Sis bulanıklığı gradyandır, `filter` yoktur; her bulut kendi karosunun içinde söner, yoksa dikiş görünür. Betik masa değişince eski ve yeni oyuncu halini (`data-jid`, `data-canli`, `data-oy`) karşılaştırır: faz duyurusu ("🌙 2. gece", "☀️ Gün doğdu", kimin asıldığı ya da kaybolduğu), yeni ölenin kartı sarsılır, açılan rol döner, artan oy zıplar, sesler `KumarhaneSes` ile. Faz sınıftan `fazi()` ile okunur: `faz-gecti` faz sayılırsa her yenilemede geçiş ve titreşim tekrar ediyordu. Hareketi azalt açıksa sahne durur, duyuru çıkmaz. Ödül rozeti `liman-odul`'dür: çıplak `.odul` Emlak sandığının kuralına takılıp kartları şişiriyordu.

### Faz 108 — Coinle çok adımlı oyun, slot makarası, coin market

Bot sahibinin isteği: coinle kumar coin fazlası yarattı, mayın coinle oynanmıyordu, slotta semboller görünmüyordu.

- **Coinle mayın, kule, hi-lo, blackjack (yalnızca panel):** `COIN_COK` (`panel/kumar.js`) bu dört oyundur, sayfada "Ne ile" seçimi yalnızca XP ve coin gösterir. `basla` `para: 'coin'` ile adedi `coinAdetCoz` ile okur, 500 XP şartını aramaz, bahsi `coinCek` ile alır, el `coin: true` taşır. Çift, böl ve sigorta (`ekBahis`) da coinden alınır. `kapat` `coinOde` çağırır: karşı taraf botun coin bakiyesidir, yetmezse basılır (Faz 106 gibi). Sonuç `birim: 'coin'` taşır, kart ve el çizimi tutarları coin yazar. Kumar karnesi, tavan, nazar ve kasa düşmesi işlemez (XP üzerindendir), sahip şansı işler. Coinli büyük kazanç akışta paylaşılmaz (`vurgunNotu` XP kazancı içindir). Şeker Zinciri'nin giriş ücreti XP olduğu için coin almaz.
- **Slot makarası:** Kasalar'ın (Faz 89) şerit kuralları çıplak `.serit` seçicisiyle yazılmıştı, slot makarasının `.serit`'ini (grid, animasyon) ezip sembolleri pencere dışına itiyordu. Kasa kuralları `.serit-pencere .serit` altına alındı; yeni sayfa stili yazılırken `.serit`, `.makara` gibi oyunların sınıf adları çıplak kullanılmaz.
- **Coin market:** `COIN_URUNLERI`'nin sonuna 15 ürün (numaralar kaymaz): büyük soygun ve toplu soygun paketleri, 30 günlük kalkan, 14 günlük sigorta, 50 kat XP bonusu, 5 çark hakkı (`carkHakki`, key ödülüyle aynı `carkHakkiEkle`), hapisten anında çıkış (`hapisAf`), günlük kumar tavanını sıfırlama (`kumarAf`, `.kumaraf` gibi net sıfırlanır, tavan aynı kalır), her kasadan birer anahtar (`anahtarSeti`) ve 250-10.000 coinlik unvanlar. Hapiste değilken af ya da tavana takılmamışken kumar affı coin harcamaz (`gereksiz`). Unvanlar yalnızca prestijdir, coin yakar.
- **Mülkler:** `SATILIK`'ın sonuna yat, AVM, fabrika, kumarhane, gökdelen, stadyum, özel ada, uzay istasyonu (400-10.000 coin, saatlik %6-10 kira); efsanevileri kendiliğinden türer. Kira yüzdesi fiyata göre yavaş artar: kira hazineden ödenir, yetmezse basılır.

### Faz 109 — Mülk bakımı, `.süs`, çete üssü, `.müzayede`

```
mulk_bakim(chat_jid, user_jid, bitis ms)                              PK(chat_jid,user_jid)
sus(chat_jid, user_jid, tur, kod)                                     PK(chat_jid,user_jid,tur,kod)   tur renk|rozet
sus_secili(chat_jid, user_jid, renk, rozet)                           PK(chat_jid,user_jid)
cete_us(chat_jid, anahtar, seviye)                                    PK(chat_jid,anahtar)
muzayede(chat_jid, hafta, lot, user_jid, teklif, teslim, zaman)       PK(chat_jid,hafta)
```

Bot sahibinin isteği: coinle kumar coin fazlası yarattı, dört yeni coin yakma yolu. Kurallar `lib/prestij.js`'te saftır, yazma `lib/stats.js`'in sonundaki prestij bölümündedir. Ödenen coin yanar. `kod` alanları veritabanına yazılır, değiştirilmez.

- **Mülk bakımı:** coin fiyatı `BAKIM_ESIK` (400) ve üstü mülkler (yat ve üstü, büyük efsaneviler) günde fiyatının `BAKIM_YUZDE`'si (%2) coin ister. Bakım kişi başınadır (`mulk_bakim.bitis`), `.mülk bakım [gün]` ya da paneldeki Emlak o anki büyük mülklere göre peşin öder, en çok `BAKIM_AZAMI_GUN` (7) ileriye. Bitince `kiraIsle` bu mülklerin kirasını bitiş saatinde keser, saat yine ilerler: bakımsız geçen saatlerin kirası yanar. Ödemeden önce kira şimdiye kadar işlenir (`bakimliKiraIsle`), yoksa yeni ödeme geçmiş saatlerin kirasını geri getirirdi. `mulkAl` ve başarılı `mulkYukselt` bakım boşsa ilk günü bedava verir (`bakimIlkGun`); devir, hack ya da darbeyle gelen büyük mülkte ilk gün yoktur. Ödedikten sonra alınan büyük mülk ödenmiş süreden yararlanır, bilerek. Bot muaftır. Mülk tablosuyla birlikte reborn'da silinir.
- **`.süs`:** isim rengi (`RENKLER`) ve rozet (`ROZETLER`) coinle alınır, alınan kalır, `.süs tak` değiştirir, `.süs çıkar` çıkarır; alınca hemen takılır. Panelin sosyal bölümünde renk `renk-<kod>` sınıfıdır (`panel/sosyalSayfalar.js:isim`, CSP satır içi stile kapalı; renkler `sosyal.css`'te iki temada `--i-*`), rozet `adi()`'nin sonuna düz metin olarak eklenir, `.profil`'de de adın yanında yazar. `uyeler()` `sus_secili`'yi okur. Kumarhanedeki örnekler `kumarhane.css`'teki `.sus-ornek`'tir. Reborn'da kalır (unvan gibi).
- **Çete üssü:** `.çete üs` seviyeleri, `.çete üs yükselt` bir seviye çıkarır; her üye ödeyebilir, coin ödeyenden yanar (`usYukselt`). `US_SEVIYELERI`: 50-2.500 coin, güç +10..+100, koruma 2..10. Güç `.çete bas`'ta saldırıya da savunmaya da eklenir, savunanın üssü kasasından alınan payı düşürür (`ganimetYuzdesi`: %20 − koruma). Çete kapanınca ve reborn'da silinir.
- **`.müzayede`:** her hafta (pazartesi başı, `haftaAnahtari`) tek lot, yalnızca müzayededen çıkan bir unvan (`LOTLAR`, `haftaninLotu` grup ve haftadan hash'le). Açılış `MUZAYEDE_ACILIS` (100) coin, her teklif en az %10 yüksek. Coin teklifte alınır, geçilen teklif sahibine iade edilir, kendi teklifini artıran yalnızca farkı öder. Bot kendiliğinden yazmadığı için hafta kapanışı okumadadır (`muzayedeKapat`, `.sezon` gibi): biten haftanın kazananına unvan yazılır (var olanın yerine, kalkan korunur), satır `teslim = 1` olur. Teklif akışa bülten olarak düşer. Panelde Coin Market'in altındadır. Reborn tabloyu siler: emanetteki coin iade edilmez, yoksa eski para yeni ekonomiye girerdi.

### Faz 110 — Fiyat katları

Bot sahibinin şikâyeti: 5. reborn'daki grupta coinle kumarla 4-5 saatte 150.000 coin kasılıyor, coin market ve mülkler bedava kalıyor; 50.000 Suly ile SulyMarket'ten güvenlik duvarı bile alınamıyor. Benzetim (çark 10 kat bonusu, 50 quiz, coin, crash): normal şansla coin bahsinin beklentisi %91-97'dir ve oyuncu batar; sahip şansında coinle Şeker Fırtınası ~%213, Yıldırım Kalesi ~%193, reborn şansında crash ~%115 döner. Coin bahsinde günlük tavan yoktur, bot coini yetmezse basılır: coin fazlası buradan gelir.

- **SulyMarket** artık Suly varlığına bakar (Faz 73 "Anlık fiyat" maddesi).
- **Coin fiyat katı** (`lib/coin.js:coinKati`, `katliCoin`; `lib/stats.js:coinFiyatKati`, dışa `coinFiyatKatiOku`): en zengin 10 üyenin (bot hariç, boş yer 0) ortalama coin serveti (coin + mülklerin taban coin fiyatı) / `COIN_REFERANS` (100), karekök, en az 1, onda bire yuvarlanır. 1.000 coinlik ortalamada x3,2, tek başına 150.000 coinde x12,2. Saklanmaz.
- **Kata giren:** `.coinmarket` ürünleri (`coinMarketAl`) ve `.hacizall` (`topluHaciz`), mülk alışı (`mulkAl`), bakım (`bakimDurumu.gunluk`), `.süs` (`susAl`), çete üssü (`usYukselt`), müzayedenin açılışı (`asgariTeklif(mevcut, kat)`). Fonksiyonlar ödenen tutarı `fiyat` alanıyla döner, mesajlar onu yazar. Listeler (`.coinmarket`, `.mülk`, `.süs`, `.çete üs`, panelde Coin Market ve Emlak) katlı fiyatı ve kat 1'in üstündeyse katı yazar.
- **Kata girmeyen:** kasa ve anahtar (ödülleri coin olduğu için kat beklentiyi bozardı; fiyatları yönetim panelinden ayarlanır). Mülk kirası, satışı ve serveti Faz 123'ten beri kata girer (aşağıda); katın kendisi mülkleri taban fiyatla sayar.
- `details` metinleri taban fiyatı yazar (yükleme anında hesaplanır, grup bilmez).

### Faz 111 — Kumarhanede 3D (yalnızca panel)

Bot sahibinin isteği. Kaynak `panel/3d/*.js`'tir (three.js, `three` ve `esbuild` devDependency), `npm run panel:3d` tek dosyaya paketler: `panel/kumar3d.js` **depoya girer**, sunucuda derleme yoktur. Kaynak değişip paket üretilmezse `test/kumar3d.test.js` uyarır (paketin başındaki özet).

- `oyun.js` paketi yalnızca slot, kazı, şeker ve yıldırım sayfalarında, sayfa açıldıktan sonra yükler (`ucBoyutYukle`); hareketi azalt açıksa ya da WebGL yoksa hiç indirilmez. Sunucu gzip'li verir (`/kumar3d.js`). Paket yoksa, WebGL bağlamı kaybolursa ya da yüklenmeden oynanırsa eski 2D animasyonlar oynar.
- Tek WebGL tuvali vardır (`motor.js`), oynayan oyunun kabına taşınır: `oyun.js` her hamlede `<main>`'i değiştirdiği için her seferinde yeni bağlam açılsaydı tarayıcı sınırına takılırdı. Kare döngüsü yalnızca bir şey oynarken 60 fps, boştayken ~15 fps döner, sekme gizliyken durur. Zayıf cihazda (`azGuc`) parçacık azdır, kenar yumuşatma kapalıdır.
- Slot (`slot.js`): gerçek silindir makaralar, sonuç sayfadaki `.serit` son sembolünden okunur. Kazı (`kazi.js`): folyo shader'ı, para kazır, oyuncu parmakla da kazıyabilir. Şeker ve yıldırım (`kaplama.js`): tahta DOM'da kalır, üstüne kırık, para ve şeker yağmuru, enerji topu katmanı (`d.fx`).
- Bloom bilerek yok: yazılım WebGL'de sahneyi beyaza boğdu. Canvas'ta renkli emoji `fillStyle`'ın saydamlığıyla çizilir, emojiden önce opak renk verilir.
- Sonuç yazısı 3D bitene kadar gizlidir (`.sonuc.k3d-oyun.oynuyor`), bakiye Promise bitince sayılır.
- **Rulet (Faz 112, `rulet.js`, bot sahibinin isteği: "gerçeğe çok yakın"):** ahşap kase, cilalı pist, sekiz saptırıcı, gerçek Avrupa sırasıyla numaralı çark, cepler arası bölmeler, altın taret. Bekleme kutusunda çark döner, top pistte ters yönde koşar; sonuç gelince top yavaşlar, saptırıcıya çarpıp düşer, bölmelere seke seke cebe girer. Fizik motoru yoktur: son bölümde topun çarka göre açısı sabit yavaşlamayla tam sunucunun sayısına (`.rulet-sayi`) varacak tur seçilerek hesaplanır, bu yüzden 3D her zaman sunucunun sonucunu gösterir. SVG çark `.rulet.k3d`'de gizlenir.
- **Blackjack (Faz 112, `blackjack.js`):** yarım ay çuha, kart ayakkabısı, krupiyenin fiş rafı, bahis halkası. Sahne tekdir, her hamlede yeni `.kece`'yi okur (kart adı `aria-label`, kapalı kart `kapali` sınıfı, değer `small` metni) ve masadakiyle eşler: kalan kart yerinde durur, açılan kapalı kart çevrilir, bölünen kart yeni ele kayar, yeni kart ayakkabıdan uçar (ilk dağıtımda `d` sırasıyla). Krupiyenin açık kartı ya da oyuncunun ilk kartı değişince, ya da önceki el bittiyse masa süpürülür. Çift alınan elde fiş yığını ikiye katlanır, sonuçta fişler kazanana gider. Promise sabit süre değil hareketlerin bitişini bekler (yavaş cihazda kare süresi kırpıldığı için animasyon saatten geri kalır). DOM kartları ekran okuyucuya kalır, gözden gizlenir (`.kece.k3d`); sigorta notu görünür kalır. Sayfa açık elle açılırsa masa paket gelince dağıtılmadan kurulur. Kurallara dokunulmadı.

### Faz 114 — Fiyat ve haklar (yönetim paneli)

Bot sahibinin isteği: market fiyatları ve günlük hak sınırları (hack, soygun…) panelden ayarlansın. Ayarlar `lib/ayarlar.js:AYARLAR`'dadır, sayfa `/yonetim/kurallar`'dır ("Fiyat ve haklar", `ekonomi` izni), bütün gruplarda geçerlidir ve bota 10 sn içinde geçer. Varsayılanlar eski sabitlerdir (`HACK_GUNLUK`, `GUNLUK_DENEME`, `UCRETSIZ_HAK`…), sabitler varsayılan olarak kalır, kural okuyan yer `ayarDeger()` çağırır.

- **Fiyatlar** (`fiyat` grubu, taban fiyatın yüzdesi): SulyMarket ve NFT (`sulymarketFiyatKati`, %50-1000; `karaborsaKati`'ye çarpan olarak girer, muhbir de), coin market ürünleri (`coinMarketFiyatKati`, `coinMarketTaban`; kasa ve anahtar hariç, onların kendi fiyat ayarı var), mülk alışı (`mulkFiyatKati`, `mulkTaban`). Coin fiyat katı (Faz 110) ve SulyMarket katı bunun üstüne biner. Mülk %100'ün altına inmez: satış ve kira taban fiyattan olduğu için ucuz mülk alıp satmak coin basardı. SulyMarket %50'nin altına inmez: NFT bozma ödenenin yarısını verir, gizemli kutunun beklentisi fiyatının altında kalmalı. Market (`marketFiyatKati`) ve kredi eki Faz 93'teki gibidir, artık bu sayfada da görünür.
- **Günlük haklar** (`hak` grubu): hack ve fidye (`hackGunluk`), soygun (`soygunGunluk`), 24 saatte ücretsiz çark (`carkUcretsiz`, `hakDurumu`'nun üçüncü argümanı), günlük ekstra çark (`carkEkstraGunluk`), bakan yetkisi (`bakanGunluk`), `.hazine ver` kişi sayısı (`hazineKisi`), wordle tahmini (`wordleHak`).
- **Süreler** (`sure` grubu, saat; `ayarMs`): hacklenen ve soyulan kişinin korunması, iki vurgun arası, çetenin iki baskını arası.
- Ayar okuyan lib modülleri (`cark.js`, `devlet.js`, `sulymarket.js`…) `ayarlar.js`'i import etmez: `ayarlar.js` varsayılanları onlardan aldığı için döngü olurdu. Değer argümanla verilir (`hakDurumu(kayit, now, ucretsiz)`, `makamRehberi(metin, { bakan, hazine })`), okuma `lib/stats.js`'te ve komutlardadır.
- Bu sayıları yazan `details` metinleri getter'dır (`.hack`, `.soygun`, `.çark`, `.bakan`, `.hazine`, `.izsür`, `.kumaraf`, `.vurgun`, `.wordle`): yükleme anında okunsaydı panelde değişen sayı `.help`'te eski kalırdı.
- Yeni günlük sınır ya da fiyat eklenirken `AYARLAR`'a bir satır yazılır, sayfa kendiliğinden gösterir. `test/kurallar.test.js` denetler.
- Faz 115'ten beri her ayar bir gruba özel de yazılabilir.

### Faz 115 — Grup bazında fiyat ve haklar

Bot sahibinin isteği: Fiyat ve haklar sayfası bütün grupları birlikte değiştiriyordu. Sayfanın başında kapsam seçicisi vardır: "Tüm gruplar" genel değeri, bir grup yalnızca o grubun değerini yazar.

- **Depolama:** grubun değeri `ayar.yonetim:<anahtar>@<chat_jid>`'dir. `ayarDeger(anahtar, simdi, chat)` önce onu, sonra genel değeri, sonra varsayılanı okur; sınır (`en`, `cok`) gruba da işler. Grup sayfasında alan boş bırakılıp kaydedilirse grubun satırı silinir, grup genel değere döner (`ayarYaz(anahtar, '', chat)`). Genelde boş değer reddedilir. Uyarılar (`uyari` grubu, `GRUBA_OZEL_DEGIL`) gruba özel yazılmaz, yönetimindir. Genel görünümde her ayar kaç grupta özel değeri olduğunu yazar, grup görünümünde özel değer sarı işaretlidir.
- **Grup nereden bilinir:** ayarı okuyan 110'u aşkın yer grubu taşımasın diye `AsyncLocalStorage` bağlamıdır (`grupBaglaminda`, `aktifGrup`). `lib/handler.js` her mesajı kendi grubuyla çalıştırır (özel sohbette boş), panel her oyuncu isteğini bağlamda çalıştırır ve `hesapBul` hesabı bulunca grubu yazar (`grupBaglaminiAyarla`). Özelden yazılan komut (`.hack`, `.sulymarket`…) grubu `lib/ozel.js`'te tek ortak grup ya da tek hedef grubu bulununca alır; birden çok ortak grubu olan kişinin özel mesajındaki gösterim genel değeri yazabilir, para yazan işlem yine doğrudur (aşağıda). Oyun zamanlayıcıları bağlamı başlatan mesajdan devralır. `grupBaglaminiAyarla` bağlam dışında hiçbir şey yapmaz: `enterWith` kullanılmaz, yoksa grup başka isteğe sızardı.
- **Para yazan fonksiyonlar grubu açıkça verir:** `lib/stats.js`'te `ayarDeger`, `ayarMs`, `coinMarketTaban`, `mulkTaban`, `kasaFiyati`, `anahtarFiyati` ve market/SulyMarket katı `chatJid` ile çağrılır; bağlam yanlış ya da boş olsa da alınan ücret ve hak grubun değeridir. Yeni ayar okuyan stats fonksiyonu da grubu vermeli.
- Ekonomi ve Kasalar sayfalarındaki ayar formları genel değeri yazar; kasa ve anahtar fiyatının grup ayarı arayüzde yoktur.

### Faz 116 — Toplu kasa açma (yalnızca WhatsApp)

Bot sahibinin isteği: kasaları tek tek açmak uzun sürüyordu. `.kasa aç 3 10` T3'ten 10, `.kasa aç 3 hepsi` T3'ün hepsini, `.kasa aç hepsi` bütün tier'leri küçükten büyüğe açar; `.kasa aç 3` eskisi gibi tek açar. Yazma `lib/stats.js:sandikTopluAc()`'tır, mesaj `lib/sandik.js:topluAcmaMetni()`'dir.

- Her tier'de kasa ile anahtarın azı kadar açılır, tek seferde en çok `TOPLU_ACMA_AZAMI` (100); hepsi tek transaction'dır. Tek açmayla aynı yoldan geçer (`tekKasaAc`), ödül kuralları değişmez.
- Sonuç tek mesajdır: nadirlik sayıları, toplam coin ve Suly, kartlar, unvan ve NFT, kırmızı ve altın çıkanlar, kalan coin; açılmadan kalan çift varsa "N kasa daha açılabilir" der. Tek tek mesaj atılmaz: 100 mesaj WhatsApp'ın hız sınırına takılırdı.
- Panelde toplu açma Faz 140'ta geldi.

### Faz 117 — Yönetim panelinde sahip korunur

Bot sahibinin isteği: yönetici ve moderatör sahibin hesabına hiçbir işlem yapamasın. Kural `lib/sahipKoruma.js`'tedir, denetim `panel/yonetim.js`'in işlem girişindedir.

- **Kişiye yapılan her işlem** (`kisi: true`: XP, coin, kasa, susturma, unvan, hapis, ambargo, panel hesabını kapatma, yazma engeli, kayyum) hedef sahipse ve yapan sahip değilse "Bu kişi bot sahibi" hatasıyla reddedilir. Yeni kişi işlemi bu denetimden kendiliğinden geçer.
- **Toplu işlem** yönetici ve moderatörde sahibi atlar (eksi tutar sahibi silmesin). **Moderasyon:** sahibin gönderisi, yorumu ve hikâyesi yalnızca sahip tarafından silinir (`sahibinIcerigi`).
- **Sahip nasıl tanınır:** panel WhatsApp'a bağlanmadığı için üye kimliğini bilmez. Kimlik rakamı `.env`'deki `OWNER_NUMBER`/`OWNER_LID`'den biriyse, sahibin panel hesabının numarası ya da LID'i bunlardan biriyse, ya da bot sahibi grupta yazınca not ettiği kimlikse (`ayar.sahip_uye:<grup>`, `lib/handler.js`) sahiptir. LID'li grupta `OWNER_LID` yoksa sahip grupta bir kez yazana ya da panele kayıt olana kadar tanınmayabilir. Veritabanı okunamazsa koruma açık sayılır.
- **Vermek serbesttir (Faz 118, bot sahibinin isteği):** XP, coin ve kasa/anahtar işlemi tutar artıysa sahibe de yapılır (işlemin `sahibeVerilir(f)`'i), eksi tutar yine reddedilir. Artı toplu işlem sahibi atlamaz, eksi toplu işlem atlar. Başka üyelere hem verip hem almak sürer.
- Sahibin yönetim hesabı zaten korunuyordu (`yoneticiGuncelle` sahip satırına dokunmaz, Yöneticiler sayfası yalnızca sahibin).

### Faz 119 — T6-T10 kasalar ve kasa NFT serisi

Bot sahibinin isteği: T5'in üstüne beş kasa, her biri bir öncekinden 50, 100, 200, 300, 500 kat pahalı; ödüller ona göre büyük, yeni nadirliklerde bir sürü NFT, Suly NFT'si tek ve en nadir.

- **Fiyatlar** (coin, anahtar fiyatın beşte biri): T6 💎 Elmas 10.000, T7 👑 Kral 1.000.000, T8 🌌 Kozmik 200 milyon, T9 ⚡ Titan 60 milyar, T10 ♾️ Sonsuzluk 30 trilyon. Tanımlar `lib/sandik.js:ustKasa()`'dadır: coin ödülleri fiyatla orantılıdır, coin beklentisi T1-T5 gibi %35-75 arasında kalır (`test/sandik.test.js`). Unvan ve yedek coinler de fiyatla büyür. T6 ve üstünde koleksiyon kartı çıkmaz (bot sahibinin şikâyeti: T10'dan tek kart çıkıyordu), o dilim kasa fiyatı kadar coindir. Kasa ve anahtar fiyat ayarının üst sınırı varsayılanın 100 katıdır (`lib/ayarlar.js`).
- **Suly fiyatla büyümez** (T10 en çok 2 milyon): `kripto.birim` SQLite tam sayısıdır, 1 Suly 1e8 birim; doğrusal büyüseydi taşardı.
- **Bedava gelmez:** gecelik anahtar, kumar ve soygun düşmesi T1-T5'tir (`BEDAVA_AZAMI_TIER`), `.kasa dağıt` T4'te kalır, coinmarketin anahtar seti yalnızca T1-T5 verir. T6 ve üstü yalnızca coinle alınır; haftalık alım sınırı bütün tier'lerde ortaktır. Yüksek tier'den çıkan coin en zenginlerin coin servetini büyüttüğü için coin fiyat katı (Faz 110) da yükselir.
- **Nadirlikler** (`lib/nft.js:NADIRLIK`, sıra mistik, ilahi, süper efsanevi, destansı, şirket, efsane, nadir, sıradan): yeni `ilahi` (40.000 Suly), `superefsane` (15.000), `destansi` (4.000); Suly'nin (mistik) fiyatı 100.000'e çıktı, en pahalı NFT olarak kalır. Tek mistik NFT Suly'dir.
- **Kasa serisi** (`KASA_SERI`, 64-105, 42 NFT): 5 ilahi, 7 süper efsanevi, 9 destansı, 5 efsane, 8 nadir, 8 sıradan. Çizim `lib/nftResim.js`'teki piksel mahluktur; ilahi hale ve parıltı, süper efsanevi taç ve parıltı, destansı boynuz taşır. Galeri 9 sütundur.
- Kasa sınıfları kumarhane ve sosyal CSS'te `t6…t10` ve `n-ilahi`, `n-superefsane`, `n-destansi` ile renklenir. Büyük fiyatlar her yerde `binlik` ile yazılır.

### Faz 123 — Mülk anlık fiyattan, 999 desilyon tavan

Bot sahibinin şikâyeti: kat x1,17 milyondayken 17 milyon coine alınan ev satışta ve kirada 15 coin sayılıyordu, efsaneviler "60 coin değerinde" görünüyordu.

- **Anlık değer** `lib/ayarlar.js:mulkAnlik(mulk, kat, chat)`: alış fiyatıyla aynıdır (`katliCoin(mulkTaban(fiyat), kat)`), efsanevide konan `YUKSELTME_ADEDI` mülkün alış fiyatı. Kira (`kiraIsle` → `kiraHesapla`'nın `deger` argümanı), satış (`mulkSat`), sahibin haczi (`mulkHaciz`), `.servet`, panelin serveti (`panel/veri.js`), mülkle kumar (`varlikBahsi`) ve listeler (`.mülk`, panelde Emlak ve "Ne ile" seçimi) bunu kullanır. Kat düşerse değer de düşer: kira ve satış o anki fiyattandır, ödenen fiyat saklanmaz.
- **Kat taban fiyatla hesaplanır** (`coinFiyatKati`): anlık değer katı, kat da değeri büyütüp kendini beslerdi. Bakım ücreti zaten katlıydı, değişmedi. Hack ve darbe mülkü yine adetle taşır, sıralama tabandandır.
- **Tavan:** `PARA_TAVANI` 999 desilyon (9,99e35). `miktarlariCoz` `septilyon`, `oktilyon`, `nonilyon`, `desilyon` (İngilizce `septillion`…`decillion`) okur. Birimle çarpım rakam kaydırılarak yapılır (`carp`): 3 × 1e30 kayan noktada 3,0000000000000003e30 çıkıyordu. Bu büyüklükte son haneler yuvarlanır (Faz 96'daki gibi kabul edildi).

### Faz 126 — Tutarların okunuşu

Bot sahibinin isteği: kentilyonlu tutarlar rakamla okunmuyordu. Botun gönderdiği her metinde (ve medya açıklamasında) 1 milyar ve üstü binlik ayırıcılı sayı bulunan satırın altına okunuşu yazılır: `   ↳ 16,5 kentilyon`. Satırda birden çok büyük tutar varsa okunuşlar ` • ` ile yan yana gelir.

- Kurallar `lib/sayi.js`'tedir (`okunus`, `okunusEkle`), uygulama `lib/outgoing.js:trackOutgoing`'in `sendMessage` sarmalayıcısındadır: komutlar bir şey çağırmaz, yeni komut kendiliğinden kapsanır.
- En büyük birim seçilir, tek ondalık kalır, küsurat **atılır, yuvarlanmaz** (16,59 → 16,5). İngilizcede `16.5 quintillion`.
- Yalnızca binlik ayırıcılı sayı okunur (`binlik()` çıktısı): kopyalanacak komut örneklerindeki ham sayı (`.devret @kişi 1000`), tarih, yüzde ve ondalık dokunulmadan kalır.
- **Panel (Faz 127):** gönderilen her HTML sayfası `panel/sunucu.js:gonder`'de `panel/okunus.js:okunusHtml`'den geçer: görünen metindeki büyük tutarın arkasına `<span class="okunus">16,5 kentilyon</span>` eklenir (satır içinde küçük ve `≈` ile, tabloda tek başına duran sayının altında; kural dört CSS dosyasında da var). `script`, `style`, `textarea`, `title`, `option`, `svg` içi ve öznitelikler dokunulmaz; JSON yanıtları işlenmez. Kumarhane bakiyesi sayılırken `textContent` okunuşu sildiği için `oyun.js:okunusYaz` sayım bitince yeniden yazar. Tarayıcının kendi ürettiği tutarlar (kasa ve sandık animasyonu) okunuş almaz.

### Faz 128 — `.kaçak`

```
kacak(chat_jid, user_jid, mal, sehir, adet, bedel, kazanc, odeme, baskin, rusvet, baslangic, bitis, durum)   PK(chat_jid,user_jid)
```

Suly ile mal alınır, kamyonla şehre yollanır (Bursa 1, Ankara 3, Berlin 6 saat); varırsa kârıyla döner, yakalanırsa mal gider. Kurallar `lib/kacak.js`'te saftır, yazma `lib/stats.js`'in sonundaki kaçak mal bölümündedir. `kod` alanları veritabanına yazılır, değiştirilmez.

- **Suly basmamalı:** günün 4 malı ve kâr çarpanı grup ve günden hash'le çıkar, saklanmaz. Risk elle yazılmaz, kârdan türetilir (`seferOrani`): her seferin beklenen dönüşü en çok %93'tür (`BEKLENEN_DONUS`). VPN (yola çıkarken harcanır, -3 puan) ve rüşvet çantası (yalnızca yakalanınca harcanır, bedelin %35'i döner, kamyon varırsa çanta geri gelir) bunu %100'ün üstüne çıkarabilir, ama yük `KAMYON_AZAMI` (500 taban Suly × SulyMarket katı) ile sınırlı olduğu için ürünlerin fiyatı düşülünce yine %100'ün altındadır. `test/kacak.test.js` bütün kombinasyonları denetler; ürün fiyatı, kâr ya da sınır değişirse bu test geçmeli.
- **Zar yola çıkarken atılır** (`baskin`, dışarı verilmez). Bot kendiliğinden yazmadığı için sefer ilk bakışta kapanır (`kacakKapat`: `.kaçak` ya da panel sayfası), kişi başı tek satır kalır ve panel son seferi gösterir.
- Kişi başı tek kamyon. Hapisteyken yollanmaz. Yoldaki mal `.servet`'te ve SulyMarket katında sayılmaz, kamyon yoldayken `.iflas` reddedilir. Donmuş ekonomide sefer kapanmaz. Reborn tabloyu siler.
- **Panel** (`/oyun/kacak`, `panel/kacakSayfasi.js`, menüde Borsa altında): harita sunucuda SVG'dir, kamyon SMIL (`animateTransform`) ile gerçek sürede ilerler: betik gerekmez, CSP'ye takılmaz.

### Faz 129 — SulyMarket ve Siber Savaş

Bütün etkiler grup içindeki oyun hesaplarıyla sınırlı. Katalog, süre, oran ve sınırlar `lib/siber.js` içinde. Eski ürün numaraları sabit. Aşağıdaki Suly tutarları deneme tabanları, satışta grubun SulyMarket katı uygulanır. Karşılaştırma için çaylak hacker 50, usta 160, duvar 40 ve VPN 15 Suly. Gelir garantisi yok. Faiz ve yeni hareket yoksa Hayalet 12 saatte başlangıç bakiyesinin yaklaşık %46'sını alabilir.

| Ürün | Suly | Etki | Duvar, antivirüs, ilgili aşı | Tuzak | Ayna |
| --- | ---: | --- | --- | --- | --- |
| Hayalet | 160 | 12 saat, saat başına kalan bankanın %5'i | Evet | Evet | Evet |
| Kripto-Fidye | 35 | 48 saat, saldırı anındaki Suly alış kuruyla %10 | Evet | Evet | Evet |
| Solucan | 50 | Hedef başına %3, birer saat arayla 3 sıçrama | Evet | Evet | İlk hedef |
| Kumar Truva Atı | 180 | 24 saat, 5 pozitif net kârdan %50 | Evet | Hayır | Evet |
| Kripto Madenci | 45 | 12 saat, yeni pozitif faiz | Evet | Evet | Evet |
| Tapu | 220 | 24 saat, yeni kira | Evet | Hayır | Evet |
| Şaka | 8 | 6 saat, geçici oyun adı | Evet | Hayır | Evet |

- Antivirüs 60 Suly. Aktif virüsleri temizler veya 24 saat korur. Önceki transferler kalır. Klasik hacker ve XP fidyesi kendi kurallarını korur. Aşı 35 Suly, tek türe 72 saat, en çok iki tür. Dedektif 12 Suly, son 24 saat, iz başına %70, VPN kimliği kapatır.
- Hedef, hapis, ortak günlük hak, envanter ve çakışmalar denetlenir. Duvar, antivirüs ve aşı sırasıyla kesin engeller, ürün ve hak kalır. Geçerli denemede ürün, bir günlük hak ve varsa VPN harcanır. Tuzak Banka (30 Suly) ve Ayna (25 Suly) 24 saat içinde ilk uygun denemede tüketilir. Tuzak ek ceza kesmez. Ayna %40 ihtimalle rolleri değiştirir. Geri dönüşte uygunluk, duvar, antivirüs ve aşı yeniden kontrol edilir, ikinci ayna veya tuzak çalışmaz. Başka engel yoksa bulaşma kesindir.
- Aynı tür tekrarlanmaz. En çok iki ekonomik virüs ve bir Şaka olabilir. Tuzak sütunundaki dört banka virüsü birbirleriyle ve XP fidyesiyle çakışır. Aynı saldırgan ve hedef için ekonomik virüs beklemesi yönetim ayarı `siberBeklemeSaat` ile değişir, başlangıçta 6 saat. Temizlik beklemeyi kaldırmaz. Mülksüz hedefte Tapu, kur yoksa veya 1 Suly altında Kripto-Fidye reddedilir. Üst sınır 125 Suly. Ödeme onayı oyuncu, grup ve etkiyle eşleşir, iki dakika geçerlidir.
- `lib/stats.js` hem komutların hem panelin işlem katmanı. `siber_etki` hedef, kaynak, zincir, vade ve `hack_kayit` bağlantısını tutar. `siber_islem` benzersiz olay anahtarıyla XP, coin ve tam Suly birimini kaydeder. `siber_onay` ödeme ve form onaylarını tutar. Üçü Reborn'da temizlenir. Üyelik önbelleği `siber_uye` kalır. Oyuncu silinirse bağlı zincirler kapanır. Envanter `karaborsa`, savunmalar `sureli` kullanır.
- Zamanlayıcı ve hesap işlemleri vadesi gelen olayları aynı SQLite dosyasında sıra ile işler. Solucan üyeleri botun son eşitlediği listeden seçer. Başlangıçta ve üyelik değişiminde liste yenilenir. Mülk ve faiz için oyunun saat başı kuralı geçerlidir. Kullanıcıya gösterilen servet ve banka değerleri sunucuda maskelenir. Gerçek tutarlar ekonomi hesaplarında korunur.
- `.virüsler`, `.virüs <kod> #kimlik`, `.tarama`, `.koruma`, `.saldırılarım`, `.fidyeöde` ve ürün komutları `lib/siberKomut.js` üzerinden özelden yanıt verir. Grupta yazılan komutun kendisini üyeler görebilir. Gizli kullanım için özel sohbet veya `/oyun/siber` seçilir. Tarama temizlemez. İz sürme listesine taranmış saldırılar girer. Bot zamanlayıcıdan mesaj göndermez.

### Faz 130 — Suly simgesi ve market kartları

Suly simgesi 🟠. Siber Savaş ürünleri de diğer market kartlarıyla aynı `islemFormu` ve doğrudan görünen **SATIN AL** butonunu kullanır. Tek tıklamayla satın alınır, ek onay sorulmaz. Sunucu tek kullanımlık form anahtarını ve fiyatı kontrol eder. Ürün kullanma bağlantısı envanterdedir.

### Faz 131 — Ortak panel düğmeleri

Siber Savaş ve kilitli banka ekranları `islemFormu` kullanır. Envanterde KULLAN doğrudan görünür. Savunma kullanımında onay, fidyede iki aşamalı ödeme korunur. Market alışverişi tek tıklamadır.

### Faz 131 — Panelin mobil düzeni

- **Uzun tutar binlik ayırıcıdan bölünür:** `okunusHtml` 1 milyar ve üstü sayıya `<wbr>` ekler, `overflow-wrap: anywhere` artık rakamı ortadan kesmez. Birim (`XP`, `coin`, `Suly`) okunuştan önce kalır.
- **Kısa tutar** `lib/sayi.js:kisaTutar()`'dır (`3,2 Kat`, `20,1 Ken`): `Intl` trilyonda durduğu için Emlak "3.023.931.500 Tn" yazıyor, okunuşu da "3 milyar" diye yanlış çıkıyordu. Panelde `notation: 'compact'` doğrudan kullanılmaz.
- Bakiye 1 trilyonu geçince küçülür (`.bakiye.uzun`). Envanter satırı `.esya` rozetleridir. Kurallar `kumarhane.css`'in sonundadır.

### Faz 132 — Siber NFT serisi

Bot sahibinin isteği: Siber Savaş güncellemesine gönderme yapan 20 NFT (`lib/nft.js:SIBER_SERI`, 106-125), nadirlikler karışık, mistik yok: 2 ilahi, 2 süper efsanevi, 3 destansı, 2 şirket (CRWD, PANW), 3 efsane, 4 nadir, 4 sıradan. Yalnızca koleksiyondur, Siber Savaş'a etkisi yoktur. Çizimler piksel mahluk değil, `lib/nftSiber.js`'te elle çizilmiş vektörlerdir (`siber` çizimin adı); şirket logosu çizilmez. Markette ve kasalarda kendi nadirliğiyle çıkar.

### Faz 133 — Piksel NFT serisi

Bot sahibinin isteği: piksel tarzında 20 NFT daha (`lib/nft.js:PIKSEL_SERI`, 126-145): 2 ilahi, 2 süper efsanevi, 3 destansı, 2 şirket (NET, INTC), 3 efsane, 4 nadir, 4 sıradan. Çizimler `lib/nftPiksel.js`'te elle yazılmış 16x16 harf ızgaralarıdır; 8 sütunluk olan ortadan aynalanır, siyah kenarlık kendiliğinden eklenir. Şirket çiziminin son iki satırı borsa kodu şeridi için boş bırakılır.
### Faz 134 — Sisli Liman: 2.5D iskele, 16 rol, mahkeme

Bot sahibinin isteği: "hem pcden hem mobilden insanların aynı anda oynayabileceği 2.5 boyutlu … karakterlere sahip … daha çok rol". Tür (Feign, Town of Salem) yalnızca esin kaynağıdır: ad, rol adları, karakter çizimi ve tema özgündür.

- **Roller** (`lib/liman.js:ROLLER`, saf; `takim` liman|kacakci|meczup|korsan|yolcu): liman takımı fener bekçisi (bak: kaçakçı mı), gemi hekimi (koru, kendini bir kez), liman muhafızı (nöbet: kapıya gelen saldırganı da kendini de öldürür), gümrük memuru (izle: hedefin gece kime gittiği), meyhaneci (oyala: hedef o gece eylem yapamaz), zıpkıncı (2. geceden, 2 atış; masum vurursa vicdanından ölür), kaptan (gündüz kimliğini açıklar, oyu 3 sayılır), telsizci (gece ölülerle adsız konuşur), liman halkı; kaçakçılar reis (oyu 2 sayılır, fenerde temiz görünür), kaçakçı, şantajcı (hedef ertesi gün konuşamaz ve oy veremez), kalpazan (damgaladığı kişi fenerde şüpheli görünür); tarafsızlar meczup (asılırsa kazanır), korsan (her gece öldürür, kötü kalmayınca ve en çok 2 kişi kalınca kazanır), kaçak yolcu (2 can yeleği, sona kadar yaşarsa kazanır). Dağılım `rolListesi(n, rnd)`'dedir; destek rolü (şantajcı ya da kalpazan) öldüren kalmayınca gece başında kaçakçıya terfi eder. Gece çözümü tek saf fonksiyondur (`geceCoz`: oyalama → damga/şantaj → koruma → saldırılar → bilgi notları); `test/liman.test.js` her rolü denetler.
- **Fazlar:** gece 50 sn, gündüz 120 sn, savunma 25 sn, yargı 20 sn. Gündüz en çok oyu tek başına alan kürsüye çıkar; birinin oyu oy hakkının yarısını geçince herkes beklenmez (`cogunlukVar`). Savunmada yalnızca sanık konuşur, yargıda "asılsın" çoğunluksa asılır, eşitlikte bırakılır. Sanık kaçarsa ölü sayılır, gece başlar.
- **Gizlilik (Faz 107'deki kurallar sürer):** sohbet satırı kimlik taşımaz (telsizci adsızdır, balonu çizilmez), gece seçimi yalnızca seçene ve takım arkadaşlarına çizilir, gündüz oy çizgileri herkese açıktır. Karakterin görünüşü `fnv1a(jid)`'den türer, rolden asla türemez.
- **2.5D iskele (`panel/limanSayfalari.js`):** sunucuda SVG; geniş (800×470) ve dar (420×620) iki düzen çizilir, CSS 640 px'te birini gösterir. İzleyen hep en öndedir, masa feneri ve kürsü bu yüzden ortanın gerisindedir (`kursuY`). Telefonda kalabalık masada karakterler küçülür, öndeki direkler çizilmez. Konum ve ölçek SVG özniteliğidir, CSS yalnızca içteki özniteliksiz grupları (`.beden`, `.goz`, `.balon`, `.rozet`) canlandırır: CSS `transform` özniteliği ezerdi. Karaktere dokunmak (`.kisi[data-islem]`, klavyeyle Enter/Boşluk) gece eylemini ya da oyu gönderir; son 7 sn'deki mesaj karakterin üstünde balon olur. Sonsuz animasyonlar her yenilemede baştan başlamasın diye betik başlangıçlarını zaman çizelgesinin sıfırına çeker (`ritmiKoru`).
- **Canlı akış:** `GET /oyun/liman/akis?grup=` Server-Sent Events'tir: masa değişince yalnızca sürüm numarası gider (görünüm kişiye özel olduğu için HTML gönderilmez), betik görünümünü `/oyun/liman/durum`'dan alır. 20 sn'de bir nabız yorumu, kişi başı en çok 4 akış (`LIMAN_AKIS_AZAMI`, fazlası en eskiyi kapatır). Akış kopunca betik 2 sn'lik sorguya döner. nginx tamponlamasın diye yanıt `X-Accel-Buffering: no` taşır, ek nginx ayarı gerekmez.

### Faz 135 — Sisli Liman: ortak masa

Bot sahibinin şikâyeti: üç arkadaş aynı anda girdi, birbirinin lobisini göremedi. Masa yalnızca panelde o grubu seçmiş olana görünüyordu; birden çok ortak grubu olan arkadaşlar farklı grup seçince ayrı masalar açıyordu.

- **Kim görür:** kuranla en az bir ortak grubu (`panel_hesap` satırı) olan herkes, hangi grubu seçmiş olursa olsun (`masaBul`). Ortak grubu olmayan görmez. Sıra: oturduğu masa, açık lobi (önce seçili grubun), seçili grubun masası, izlenebilen oyun. Görünen açık lobi varken ikinci lobi kurulmaz; başka grupta süren oyunu izleyen kendi grubunda masa kurabilir.
- **Kimlik:** aynı kişi bir grupta numarasıyla, ötekinde LID'iyle görünebilir; koltuk ve kuran, kişinin bütün kimlikleriyle aranır (`koltuk`, `kendisi`). İstek `limanKim(hesap)` ile kurulur, `uyelikler` taşımalıdır.
- **Ödül** masaya otururken seçili olan gruba yazılır (`o.chat`), bülten katılan bütün gruplara düşer.
- **Sürüm** bütün masalarda ortak artar ve saatten başlar (`sonSurum`): masa başına 1'den başlayınca eski ekran, aynı numaradaki yeni masayı "değişmedi" sanıyordu. Akış herhangi bir masa değişince herkese kendi gördüğü masanın sürümünü yollar.
- Kumarhane lobisindeki afiş açık masayı ve bekleyen kişi sayısını yazar (`acikLobi`).

### Faz 136 — Anadolu NFT serisi, 50 quiz sorusu

- **NFT:** 30 piksel NFT daha (`lib/nft.js:ANADOLU_SERI`, 146-175, çizimler `lib/nftPiksel.js`): 3 ilahi, 3 süper efsanevi, 4 destansı, 2 şirket (COIN, SPOT), 4 efsane, 6 nadir, 8 sıradan; mistik yok, şirket logosu çizilmez.
- **Quiz:** `games/quiz.json` 560'tan 610 soruya çıktı; yeni 50 sorunun cevabı web kaynağından tek tek doğrulandı. Yeni soru eklerken cevabı değişebilen (güncel rekor, nüfus) ya da tartışmalı bilgi sorulmaz; gerekiyorsa soru tarihe ya da kaynağa bağlanır ("Herodot'a göre").

### Faz 137 — Hologram serisi (3D NFT)

Bot sahibinin isteği: 5 adet 3D NFT, kendi nadirliğiyle. `lib/nft.js:HOLOGRAM_SERI` (176-180), sınıf `hologram` (🧊, taban 60.000 Suly: ilahiden pahalı, tek mistik Suly'den ucuz). Markette satılır, kasalardan yalnızca T9 (%0,3) ve T10'dan (%0,5) çıkar.

Görseller hazır PNG'dir (`lib/nft3d/<uc>.png`, saydam zemin, depoya girer) ve SVG karta gömülür. `node scripts/nft3d.js [ad]` üretir: bağımlılığı olmayan küçük bir ışın izleyicidir, görsel başına yarım dakikayı bulabilir; bot ve panel hiç çalıştırmaz. Yeni 3D NFT = `SAHNELER`'e bir sahne, seriye bir satır.

**#181 Opus 5.6** (bot sahibinin isteği: yapay zekanın bugünkü seviyesi) hareketli ve sonu gelmeyen bir döngüdür: ressam robot tuvale kendi odasını çizer, kamera tablonun içine girer, içeride aynı robot aynı tabloyu çiziyordur. Duvarda neon "5.6", palette 5 boya, tavanda 6 ampul vardır; odanın köşesindeki kedi #176'dır. Sahne opaktır; tuvaldeki resim aynı karenin kendisidir (`icIce`), kamera `YAKINLIK` üssüyle yaklaştığı için dönüş yeri görünmez. İlk hali (yarısı küp olan kafa) beğenilmedi, değişti. `hareketli: true` taşıyan NFT'yi `.nft <no>` GIF gibi oynayan `.mp4`, panel hareketli `.webp` ile gösterir; galeri ve satın alma kartı durağan `.png`'dir. `node scripts/nft3d.js opus hareket` ikisini üretir (64 kare, ffmpeg ister, 4 çekirdekte yarım saat sürer).

### Faz 138 — Roket (canlı grup crash'i)

```
roket_tur(id PK, chat_jid, acan, kalkis ms, nokta, durum acik|bitti, bitis ms, duyuru)
roket_bilet(tur_id, chat_jid, user_jid, sira, miktar, hedef, kaynak wa|panel, durum acik|cekti|yandi, cekis, fark, ek)   PK(tur_id,user_jid)
```

Bot sahibinin isteği: grubun WhatsApp'tan ve panelden **aynı anda, aynı tura** girdiği bir kumar. İlk bilet turu açar, 60 sn sonra (`LOBI_MS`; açan `.roket kaldır` derse 5 sn) roket kalkar, herkes istediği an çeker. Tek kişilik, tek mesajlık `.crash` durur; `roket` alias'ı ondan alındı. Kurallar ve yazma `lib/roket.js`'te, grup mesajları `lib/roketBot.js`'te, sayfa `panel/roketSayfasi.js`'te, sahne `panel/roket-istemci.js`'tedir (`/roket.js`).

- **Tur veritabanındadır**, bellekte değil: bot ve panel ayrı süreçtir. Bu yüzden yeniden başlatma yarım turun bahsini yakmaz. Grupta tek açık tur olur (`roket_acik` tekil dizini). Yazmalar `immediate` transaction'dır.
- **Uçuş saklanmaz, saatten hesaplanır:** `carpanAni(ms) = e^(HIZ × ms)`, iki basamağa aşağı yuvarlanır (2x ~9 sn, 10x ~29 sn, tavan 1000x). Patlama noktası tur açılırken `crashNoktasi()` ile çekilir. **Tur bitmeden hiçbir mesaja, pakete ya da loga yazılmaz** (`roketDurumu` `nokta: null` döner), yoksa çekiş garanti olurdu. Çekişin çarpanını sunucunun saati belirler, istemci çarpan göndermez.
- **Kapanış okumadadır** (`roketIlerlet`): bot saniyede bir, panel her bakışta çağırır. Hedefine varan bilet ödenir, patlayınca kalanlar yanar. Bilet durumu ve `kumarOde` aynı transaction'dadır, iki süreç birden kapatsa da bir kez ödenir. Hedefsiz biletin hedefi 1000x'tir (`ELLE`).
- **Para** öteki oyunlar gibi hazineyle döner (`xpCek`, `kumarOde`, karnede `roket`). Beklenen dönüş her stratejide ~%96'dır. WhatsApp bileti kumar yasağına ve günlük tavana tabidir, panel bileti değildir (Faz 60); ikisi aynı turda olabilir (`kaynak`). Coin ve mülkle oynanmaz. Sahip şansı, reborn şansı ve hileli zar işlemez: nokta herkes için ortaktır.
- **Grup mesajları:** WhatsApp'tan binen varsa kalkış (yalnızca elle çekecek biri varsa) ve sonuç yazılır. Yalnızca panelden oynanan tur gruba 10 dakikada en çok bir kez duyurulur (`DUYURU_ARALIGI_MS`), duyurulmayanın sonucu da yazılmaz. Bu sınır kaldırılmaz. Sonuç listesinde ad düz yazılır, kimse etiketlenmez. Susturulmuş gruba yazılmaz.
- **Panel:** `/oyun/roket/akis` (SSE) çeyrek saniyede bir bakar, kişinin paketi değiştiyse yollar; akış koparsa betik saniyede bir `/oyun/roket/durum`'u sorar. Bot turu değiştirdiğinde panel haber alamadığı için Sisli Liman'daki dinleyici burada yetmez. Paket sahnenin sayılarını ve hazır HTML parçalarını taşır; ÇEK düğmesi uçuş boyunca yeniden çizilmez, yoksa tıklama kaybolurdu. Sahne tek tuvaldir: gökyüzü çarpanla gündüzden uzaya döner, çekenler paraşütle iner. Hareketi azalt açıksa sahne durur, sayı işler. Betik yoksa formlar normal gönderilir.
- Bakım kilidi iki tanedir: `roket` (komut) ve `panel:roket`. Donmuş ekonomide yeni bilet alınmaz. Reborn iki tabloyu da siler, açık bilet yanar.

### Faz 139 — Tombala, Bom, Barbut, Penaltı

```
masa_tur(id PK, chat_jid, oyun tombala|bom, acan, fiyat, baslangic ms, veri JSON, durum acik|bitti|iptal, bitis ms, duyuru, haber)
masa_bilet(tur_id, chat_jid, user_jid, sira, miktar, adet, veri JSON, kaynak wa|panel, fark)   PK(tur_id,user_jid)
```

Bot sahibinin isteği: tombala ve hem WhatsApp'tan hem panelden oynanan birkaç oyun daha.

- **Ortak masa (`lib/ortakTur.js`):** Tombala ve Bom aynı motoru kullanır, `ortakMasa(oyun, kural)`. Roket gibi masa veritabanındadır, ilerleme saatten hesaplanır, kapanış okumadadır ve tek transaction'dır: WhatsApp ve panel aynı masadadır, yeniden başlatma para yakmaz. İlk katılan fiyatı koyar ve masayı açar, kendisi erken başlatabilir (5 sn). Başlarken iki kişi yoksa para iade edilir (`iptal`). Yeni ortak oyun bir `kural` nesnesidir.
- **Para oyuncular arasıdır** (`.poker` gibi): `xpCek` ile alınır, `pokerKalk` ile karneye yazılıp ödenir. Kasa, günlük tavan, sahip şansı ve hileli zar yoktur, XP basılmaz ve yanmaz. Artık XP kaybolmaz. `test/ortakmasa.test.js` toplamın değişmediğini denetler.
- **Tombala (`lib/tombala.js`):** 3x9 kart, satırda 5 numara, kişi başı en çok 4 kart, en çok 20 kişi. 2,5 sn'de bir numara çıkar, kartlar kendiliğinden işaretlenir. Havuzun %20'si 1. çinko, %25'i 2. çinko, %55'i tombala; aynı numarada tamamlayanlar bölüşür. Çekiliş sırası tur açılırken belirlenir ve bitmeden **hiçbir pakete, mesaja ya da loga yazılmaz**.
- **Bom (`lib/bom.js`):** en çok 10 kişi. Fitil 12-90 sn arası rastgeledir ve gizlidir. Elinde patlayan her şeyini kaybeder, havuz ötekilere bombayı tuttukları süreye göre bölünür: hemen atan güvendedir ama az kazanır. En az 1,5 sn tutulur, atana geri atılmaz (iki kişi kalınca serbest).
- **Grup mesajları (`lib/ortakBot.js`):** numara başına mesaj atılmaz. Tombalada başlangıç, ara liste, çinkolar ve sonuç; Bom'da atış haberi en çok 3 sn'de bir. Atışın kendisi 💨 tepkisiyle onaylanır. Yalnızca panelden oynanan masa gruba 10 dakikada en çok bir kez duyurulur. Bu sınırlar kaldırılmaz. Susturulmuş gruba yazılmaz.
- **Panel:** `/oyun/tombala`, `/oyun/bom` (`panel/ortakSayfa.js`, betik `panel/ortak-istemci.js`, adresi `/ortak.js`). `durum` ve `akis` (SSE) yolları Roket'le ortaktır (`panel/sunucu.js:CANLI_OYUNLAR`). Akış yalnızca `iz` değişince yazar: Bom'un işleyen saniyelerini betik sayar. Tıkırtı fitile değil tutma süresine bağlıdır, yoksa sonu haber verirdi. Betik yoksa formlar çalışır.
- **`.barbut`** tek adımlıdır (`kumarOyna`, coin ve mülk de olur): 6-6 3x, 5-5 ve 3-3 2x, 6-5 1,35x; 1-1, 2-2, 4-4, 1-2 yakar; öteki zarlar boştur. Beklenen dönüş %97. En çok 4 boş atış gösterilir, sonra karar veren zar doğrudan çekilir (olasılık değişmez).
- **`.penaltı`** `.kule` gibi çok adımlıdır (`games/penalti.js`, panelde coinle de): kaleci üç köşeden birini kapatır, çarpan `0,96 × 1,5^gol`, 10 golde ~55x ve kendiliğinden çekilir. Sahip şansı işler.
- Bakım kilitleri: `tombala`, `bom` (komut) ve `panel:tombala`, `panel:bom`. Reborn iki tabloyu siler.

### Faz 140 — Yeni grupta küçük ekonomi, `.başla`, panelde toplu açma

```
ekonomi_seviye(chat_jid PK, seviye 0-4)
```

Bot sahibinin şikâyeti: bot sıfırdan bir gruba kurulunca ödüller yüz binlerce XP'den başlıyordu. Yeni grup botun eski sürümlerindeki gibi küçük rakamlarla başlar, her reborn bir seviye yükseltir (`rebornYap`, en çok `SON_SEVIYE`). Kurallar `lib/coin.js`'te saftır.

- **Kur tabanı seviyeye bağlıdır:** `SEVIYE_TABANLARI` 200, 2.000, 20.000, 200.000, 1.000.000 XP. Market, key, maaş, kira, çark ekstrası ve pet kurla ölçeklendiği için kendiliğinden küçülür. Son seviye önceki ekonominin aynısıdır.
- **Seviye 0'da oyun, görev ve günlük ödülü 30-50 XP'dir** (`odulOlcegi`, bot sahibinin isteği) ve kur büyüse de artmaz; zor oyun ve uzun seri bandın üstüne yakındır. Çark, sezon ve çete ödülleri taban sayının kendisidir (`oyunOlcegi`). Çark bonusu ve oyun festivali bandın üstüne çıkarabilir, bilerek. Sonraki seviyelerde ödül yine kurun kareköküyle büyür: 50 taban, kur tabandayken 304, 3.040, 30.400, 152.000 XP.
- **Var olan gruplar değişmez:** taşıma (`ekonomi_seviye_tasindi`, bir kez) reborn görmüş ya da parası bir kez 100 milyon XP'yi geçmiş grubu son seviyeye yazar. Daha küçük, reborn'suz grup yeni sayılır; bakiyesine dokunulmaz, gerekiyorsa `scripts/sifir-at.js --bolen=5000 <grup id>` ile küçültülür.
- `.env`'deki `YENI_GRUP_SEVIYE` (0-4, boşsa 0) yeni grubun başladığı seviyedir. Eski testler `4` ile çalışır; yeni seviye davranışı `test/yeniGrup.test.js`'tedir.
- Reborn tabloyu silmez. Hazine tohumu yeni seviyenin kur tabanıdır (1 coin). En düşük kredi limiti 500 XP'dir (`KREDI_LIMITI`), son seviyede kurun %5'i zaten en az 50.000'dir. XP ödülü ya da fiyatı ekleyen kod `oyunOdulu`, `oyunTutari` ya da `kurOlcegi`'nden geçmeli; sabit büyük tutar yeni grubu bozar.
- **`.başla`** (`lib/rehber.js`): yeni üye için beş adım (günlük, ilk oyun, meslek, banka, panel). İşaretler veritabanından okunur, hiçbir şey yazmaz. Bot yeni gelene kendiliğinden yazmaz.
- **Panelde toplu açma:** Kasalar'da "HEPSİNİ AÇ" (tier) ve "BÜTÜN KASALARI AÇ", `.kasa aç hepsi` ile aynı `sandikTopluAc`'tır (en çok 100). Sonuç tek kartta toplanır (`topluOzet`), şerit animasyonu oynamaz.

## Elle Doğrulama

`npm test` soket davranışını kapsamaz. Değişiklik sonrası:

1. `npm start` → QR terminale düşer, telefondan okutulur
2. Süreç durdurulup tekrar başlatılır → QR **sormamalı** (oturum kalıcı)
3. Geçerli komut → beklenen yanıt
4. Var olmayan komut → bot sessiz kalır, süreç çökmez
5. Prefix'siz mesaj → hiç tepki yok
6. Grup komutu (`.grup`, `.etiket`…) özel sohbette → "yalnızca grup içinde" mesajı
7. `.gününsözü` iki kez → aynı söz; `.ship @a @b` iki kez → aynı yüzde
8. Birkaç mesaj yazılıp `.stats` → sayaçlar artmış; bot yeniden başlatılıp
   `.stats` → **sayılar duruyor** (SQLite kalıcı)
9. Bot bir komuta yanıt verdikten hemen sonra `.son` → botu değil, son yazan
   kişiyi göstermeli
10. `.kelime` → gruba **yanıtsız** normal mesaj yaz: bot sessiz kalmalı. Aynı
    kelimeyi botun oyun mesajına **yanıt olarak** yaz: işlenmeli.
11. Botun **eski** bir oyun mesajına yanıt → hiç tepki yok; yalnızca en son
    oyun mesajına verilen yanıt işlenir
12. Oyun açıkken ikinci bir `.kelime`/`.kimim` → "zaten aktif bir oyun var"
13. `.oyunbitir` sıradan üye tarafından → reddedilir; başlatan kişi, grup admini
    ya da bot sahibi tarafından → oyun kapanır ve özet gelir
14. Aynı komut 3 sn içinde üç kez → ilki çalışır, ikincisine "⏳" uyarısı,
    üçüncüsüne hiç tepki yok; bot sahibi için bekleme yok
15. `.anket Soru | a | b` → yerel anket; tek seçenekle → kullanım metni
16. `.günlük` iki kez → ikincisi "zaten aldın"; `.profil` XP'yi göstermeli
17. `.quiz` → yanlış cevap veren aynı soruda tekrar deneyemez; doğru cevapta
    oyun kapanır, +50 XP
18. Sahip LID'li bir grupta `ownerOnly` komut yazar → çalışmalı
19. Admin `.sus` → `.zar` sessiz, sıradan üye `.konuş` → reddedilir; admin
    `.konuş` → bot döner. Bot yeniden başlatılırsa susturma korunur
20. Bir sesli mesaja `.efekt ters` → tersten çalan sesli mesaj gelir
21. `.hava İzmir` → hava kartı; uydurma şehir → "bulamadım"
22. `.düello @kişi` → seyirci yanıtı yok sayılır; ilk doğru cevap kazanır
23. `npm test` → hepsi geçer; sonrasında `data/stats.db` değişmemiş olmalı
24. Bir fotoğrafa `.foto sb` → siyah-beyaz hali gelir; telefonla çekilmiş dikey
    fotoğraf yan dönmemeli
25. `.yaz merhaba` → yazı sticker'ı; `.deprem`, `.döviz`, `.namaz Ankara` → veri gelir
26. `.emoji` → 3 yanlışta harf kalıbı gelir; doğru cevap (ya da İngilizce adı) oyunu bitirir
27. `.adamasmaca` → harf yanıtı tahtayı günceller, aynı harf tekrar ceza almaz; 6 yanlışta adam asılır
28. `.bahis 100 tura` → sonuç ve yeni XP; bakiyeden fazla bahis → "o kadar XP'n yok"; `.profil` aynı XP'yi göstermeli
29. Sahip özelden `.xpver <grup id> <numara> 100` → onay gelir, kişi grupta `.profil`'de XP'yi görür;
    aynı komut grupta → hiç tepki yok; başkası özelden yazarsa → hiç tepki yok
30. `.devret @kişi 10` → iki bakiye de değişir; bakiyeden fazlası → "o kadar XP'n yok"; sıradan üye
    `.devret @a @b 10` → reddedilir, sahip yazınca a'dan b'ye geçer (yön metindeki sırayla aynı olmalı)
31. `.çark` iki kez → hak 0'a iner, üçüncüsü "hakkın bitti"; `.çark ekstra` → yazan ücret düşer, dördüncü ekstra reddedilir; `.çark durum` → kalan
    süre ve bonus; bonus varken oyun kazanılınca mesajdaki XP ile `.profil` artışı tutmalı
32. `.blackjack 10` → `kart`/`dur` yanıtları çalışır, başkasının yanıtı yok sayılır; `.oyunbitir` iade etmez
33. `.mayın 10` → kutu yanıtı çarpanı artırır, `çek` kazancı verir; mayında bahis yanar
34. `.vs @kişi 10` → yalnızca rakibin `kabul`ü sayılır; cevapsız kalırsa XP değişmez
35. `.piyango 10` iki kişiden → sıradan üye `.çekiliş` reddedilir, admin çekince havuz kazananın olur; `.kumartop` sonucu gösterir
36. `.tahmin`, `.karışık`, `.sayıoyunu` → son mesaja yanıt işlenir, doğru cevap XP verir; `.sayıoyunu`'nda verilmeyen sayı reddedilir
37. `.görev` → görevler listelenir; biten görevin XP'si bir kez verilir
38. `.market al 1` → XP düşer; kalkanlı kişiye `.soygun` → engellenir, hak yanmaz; `.soygun` üçüncü kez → "hakkın bitti"
39. `.açıkartırma 10 30` → herkes etiketlenir; ilk mesaja yanıt teklif olur, düşük teklif reddedilir; süre bitince kazanan yazılır, XP değişmez
40. `.market` → key'ler ayrı başlıkta listelenir; `.market al 7` → `.market`'te yazan fiyat düşer, ödül yazılır; XP yetmezse ödül çıkmaz
41. `.ödül @kişi 100` → 100 XP düşer, listede 90 XP görünür; o kişi soyulunca hırsız ödülü alır, liste boşalır
42. `.banka yatır 100` → cüzdan düşer; `.banka çek 100` → 95 XP geri gelir; bir saat sonra `.banka` faizi gösterir
43. `.sezon` → sıralama ve kalan gün gelir; oyun kazanınca puan artar, kumar kazanınca artmaz
44. `.borsa al muz 100` → XP düşer, `.borsa` portföyü gösterir; hemen `.borsa sat muz hepsi` → komisyon kadar zarar
45. `.kart` → koleksiyon; `.kart ver @kişi 1` → kart geçer, elinde yoksa reddedilir; eksikle `.kart tamamla 1` → eksikler yazılır
46. `.market` → vitrin stoğu görünür; `.market al 13` iki kez → ikincisi "zaten aldın"
47. `.borsa` 15 dakika arayla iki kez → fiyatlar değişmiş, başta piyasa havası yazıyor
48. Panel adresi telefonda → HTTPS, şifre ekranı; yanlış şifre 6 kez → kilit mesajı; `curl http://sunucu-ip:8787` → bağlanamaz
49. `.bahis 10 tura` kaybedilince `.top`'ta bot numarasının XP'si 10 artar, yeni satır açılmaz; kazanınca değişmez; sıradan üye `.profil @bot` → "gizli"; `.soygun @bot` → reddedilir
50. `.haber` → büyük harf kalın başlık, altında küçük "parodihaber"; `.news` aynı
51. `.kredi çek 500` → cüzdan artar, `.kredi` borcu gösterir; ikinci kredi reddedilir; `.devret` reddedilir
52. Borçluyken `.banka yatır 100` → borç 100 azalır, hesap değişmez; `.kredi öde hepsi` → borç biter
53. Cüzdanda 500 XP yokken `.bahis`, `.blackjack`, `.piyango`, `.vs` → "en az 500 XP" mesajı
54. Eksi cüzdanla `.iflas` → cüzdan 0, `.bahis` "kumar yasağın var" der; artı cüzdanla `.iflas` → reddedilir; hisse varken → "önce sat"
55. Sahip `.haciz @kişi 100` → kişinin hesabı 100 azalır; parası yetmezse cüzdanı eksiye düşer, kasaya yalnızca alınan girer; sıradan üye yazarsa hiç tepki yok
56. Kumarda büyük kazanç → mesajda `2.000.000` biçimi; `.açıkartırma` sonundaki `.devret` örneği noktasız kalır
57. `.coinmarket coin 1` → 1.000.000 XP düşer, `.profil` coini gösterir; açık krediyle → reddedilir; `.coin` yazı-tura atmaya devam eder
58. `.coinmarket al 2` sonra `.soygun herkes` → kalkanlı üye listede yok, bot soyulmaz, hak biter; hakkı olmayan → "hakkın yok"
59. `.hacizall` → herkesin hesabı ve cüzdanı düşer, para alıcının cüzdanına geçer, coinlerin %15'i alıcının coinine geçer; taban 4500 coin (katlı) yoksa hiçbir şey değişmez; sigortalı üye "sigortalı" yazar, parası düşmez
60. `.tüik` → para, kur, "bugün açılıştan beri" satırı ve zenginler gelir, bot listede yok; ertesi gün enflasyon yüzdesi görünür; `.coinmarket` aynı kuru yazar
61. `.coinmarket sat 1` → kurun %90'ı gelir; eksi cüzdan ve coinle `.iflas` → "önce coinlerini boz"
62. `.mülk al ev` → 15 coin düşer, `.profil`'de görünür; bir saat sonra `.mülk topla` → kira gelir; sahip `.haciz @kişi ev` → ev gider, kasa artar
63. `.top` → bot tek satır; sahip `.devret @bot 10` → botun satırı artar, ikinci satır açılmaz
64. Sahip `.faizkararı 25` → banka %25, kredi %29; `.faizkararı 0,25` → banka %0,25, kredi %4,25, günlük karşılığı yazar; `0,125` → reddedilir; `-0,5` → `.banka` bir saat sonra 📉 eksi faiz yazar, kredi %4; sıradan üye yazarsa tepki yok; `.banka` ve `.kredi çek` yeni oranı yazar
65. Sahip `.teşvik 1000` → aktif üyeler eşit pay alır, kasa azalır; kasadan fazlası reddedilir
66. Servet 1 coin değerini geçen kişi günün ilk mesajında vergi öder, `.banka` son vergiyi yazar; panelde Ekonomi kartı görünür
67. `.soygun`'da yakalanınca `.hapis` listeler; `.bahis`, `.soygun`, `.çalış` reddedilir; başkası `.kefalet @kişi` yazınca çıkar
68. `.seçim` → hükümet ve dört seçim; sıradan üye `.faizkararı 25` → "yalnızca başkan"; başkan ikinci kararda "yarın tekrar"
69. `.evlen @kişi` → yalnızca hedefin `evet`i sayılır, `.profil` eşi gösterir; `.boşan` tutarı yazar, `.boşan onay` parayı aktarır
70. `.meslek seç kurye`, `.çalış` → maaş gelir; ikinci `.çalış` kalan süreyi yazar
71. `.çete kur Ad`, başkası `.çete katıl Ad`, `.çete yatır 1000` → kasaya 950 girer; üye `.çete çek` reddedilir, lider çeker
72. `.dava @kişi 1000 sebep` → taraflar oy veremez, iki üye `haklı` yazınca 5 dk sonra XP geçer; tek oyda dava düşer
73. `.özet` → son 7 günün mesajları ve tüm zamanlar başlığı gelir, bot listede yok
74. `.help` → kısa menü; `.help kumar` → açıklamalı bölüm; `.help sticker` → komut ayrıntısı; `.help tümü` → uzun liste
75. Panelde grup sayfası çete, hapis, evlilik ve meslek kartlarını, kişi sayfası Hayat kartını gösterir; verisi olmayan kart çıkmaz
76. Vergi ödeyen kişi `.vergitop`'ta görünür, bot listede yok; kimse ödemediyse "henüz kimse" yazar
77. `.vergikaçır` → plan kurulur, ikinci yazışta "zaten hazır"; ertesi gün ilk mesajdan sonra `.vergikaçır` sonucu yazar, yakalanınca `.hapis` listeler; `.tüik` kasa, açık kredi ve maaş satırlarını gösterir
78. `.piyasa` → olay ve bitişine kalan süre; `.tüik` aynı olayı yazar; Kara Cuma'da `.market` ürün fiyatları düşük, key fiyatı aynı
79. `.yatırım 1000 yüksek` → cüzdan düşer; hemen `.yatırım` → kalan süre; 6 saat sonra `.yatırım` → sonuç ve ödeme; ikinci yatırım reddedilir
80. `.tefeci ver @kişi 1000 20 1` → teklif; başkası `.tefeci kabul` yazarsa "teklifin yok"; hedef kabul edince para geçer, `.devret` çalışır; 1 saat sonra borçlu mesaj yazınca borç alacaklıya geçer
81. `.plinko 100 yüksek` → yol ve kutu gelir; `.crash 100 2` → patlama noktası ve sonuç; hedefsiz `.crash 100` → kullanım
82. `.hilo 100` → `yüksek`/`düşük` kartı açar, `geç` çarpanı değiştirmez, `çek` kazancı verir; As'ta `yüksek` reddedilir
83. `.kule 100 zor` → kutu yanıtı kat çıkarır, ejderhada bahis yanar, `çek` kazancı verir; başkasının yanıtı yok sayılır
84. `.yarış 100 1`, başkası `.yarış 200 3` → ikisi listede; aynı kişi ikinci bahiste "zaten bastın"; 60 sn sonra pist ve sonuçlar gelir
85. `.wordle kalem` → ortak tahtaya satır eklenir, yazanın adıyla; 3 hak bitince dördüncü reddedilir; biri bilince başkası aynı kelimeyi yazarsa "… bildi" der, XP almaz; bot yeniden başlayınca hak tazelenmez
86. `.meslek seç futbolcu` → uyarı gelir, meslek değişmez; `onay` ile seçilir; `.istifa` → kariyer biter, `.meslek seç kurye` hemen çalışır. Kuryeyken `.istifa` → `.meslek seç garson` kalan süreyi yazar
87. `.coindevret @kişi 1` → iki coin bakiyesi yazılır; coinden fazlası → "o kadar coinin yok"; açık krediyle → reddedilir; sıradan üye `@bot` → reddedilir, sahip `.coindevret @bot 1` → botun coini artar; sahip `.coindevret @bot @kişi 1` → bottan kişiye geçer
88. `.servet` → cüzdan, banka, coin, mülk satırları ve net; `.servet top` → bot yok, coinli kişi `.tüik`'ten farklı sırada olabilir; `.servet @bot` sıradan üyeye "gizli"
89. `.slot 100` ve `.mayın 100` sonrası `.kumarkarnem` → iki oyun ayrı satırda, en büyük vurgun ve kasaya kaptırılan yazılır
90. `.tabu` → kart özelden gelir, grupta tabu mesajı; anlatan yasaklı sözcüğü yanıtlarsa "TABU!"; başkası kelimeyi yanıtlarsa ikisi de XP alır; anlatan `pas` → yeni kart özelden
91. `.vampir` → 4 kişi `katıl`, kuran `başla`; herkese rol özelden gelir; grupta `.vampir öldür 2` → "özelden yaz"; vampir özelden öldürünce sabah ölen ve rolü yazar; gündüz oylamasında herkes oy verince sonuç hemen gelir; vampir asılınca köy XP alır; oyun sürerken özelden `.vampir` → rol (gecede liste de) yeniden gelir
92. `.pet sahiplen kedi Pamuk` → XP düşer, `.pet` kartı gösterir; hemen `.pet besle` → "tok"; `.pet oyna` iki kez → ikincisi kalan süreyi yazar; `.pet hediye` → XP gelir, ikincisi bekletir; `.pet @kişi` başkasının kartını açar
93. `.seçim aday adalet` → "seçim başladı", başkası `.seçim oy adalet @kişi`; 30 dk sonra bot sonucu kendiliğinden yazar ve kazananı etiketler; açık seçim yokken `.seçim oy` → "açık seçim yok"; `.bakan tutukla @x` → 1 saat hapis, ikincisi "yarın"; İçişleri `.bakan af @x` → çıkar
94. Seçilmiş başkan yokken `.hazine` başkanı sahip yazar; `.hazine ver @kişi 1000` → kasa azalır; on birinci kişi "yarın"; kişi başı limit üstü → o kişiye kalanı yazar; `.bahis` kazanınca `.hazine` kasası kazanç kadar azalır; sıradan üye → "yalnızca başkan"
95. Sahip özelden `.darbe <grup id>` → grupta herkes etiketlenir, üyelere özelden mesaj gelir; `destek` yanıtı ✅ alır; 10 dk sonra sonuç, `.seçim aday` → "askıda"; grupta `.darbe` → hiç tepki yok; sahip özelden `.help darbe` → rehber, grupta ya da başkası yazınca → yok; `.darbe bitir <grup id>` → seçim açılır
96. `.help savunma` → Savunma Bakanı'nın görevi; `.help başkan` → `.faizkararı` ve `.hazine ver`; `.help makamlar` → dört makam
97. `.kripto` → Suly'nin dolar fiyatı ve XP karşılığı; `.kripto al suly 0.001` → XP düşer, `.kripto` 0,001 gösterir; `.kripto al suly 0,000000001` → kullanım; `.kripto sat suly hepsi` → %1 kesintiyle XP gelir; Suly varken eksi cüzdanla `.iflas` → "önce sat"; sahip `.haciz @kişi suly hepsi` → Suly kasaya; `.hacizall` Suly'ye dokunmaz
98. `.mülk devret @kişi ev` → ev geçer, iki adet yazılır; son evde birikmiş kira verene ödenir; borçluyken → reddedilir; `@bot` → reddedilir
99. Bot admin değilken `.sustur @kişi` → "beni admin yapın"; admin yapılınca `.sustur @kişi 1` → kişinin mesajları silinir, `.stats`'ı artmaz; 1 dk sonra mesajı kalır; sıradan üye `.sustur` → reddedilir; `.sustur kaldır @kişi` → açılır; `.sustur @sahip` → reddedilir
100. Başkan `.kayyum dışişleri @mert` → eski bakan görevden alınır, Mert bakan; `.seçim aday dışişleri` → "kayyumla yönetiliyor"; `.seçim` hükümette "(kayyum)" yazar; sıradan üye `.kayyum` → "yalnızca başkan"; `.kayyum kaldır dışişleri` → seçim açılır
101. Adalet Bakanı `.bakan tutukla` beş kişiye → her mesajda kalan hak, altıncısı "yarın"; Dışişleri `.bakan ambargo @x` → x `.devret` ve `.coindevret` yazınca "ambargodasın"
102. Bir günde piyasanın %50'sinden fazla kumar kazanan → son kazancın fazlası "kasada kaldı" yazar, sonraki `.bahis` "kumar yasağın var" der; ertesi gün açılır
103. `.sustur @kişi` sonra kişi 3 mesaj yazar → özelden "3 mesaj daha yazarsan" uyarısı gelir; 3 mesaj daha → özelden el konulanlar listesi gelir, `.servet`'i yarıya iner, `.top`'ta bot artar; `.sustur kaldır @kişi` → sayım sıfırlanır
104. Panelde grup sayfası → Hükümet, Hazine, Kumarhane, Suly, Cezalılar kartları; bot sıralamada "🤖 Hazine"; kişi sayfası → Varlıklar, Borç ve alacak, kumar oyun dökümü; servet coin ve mülkü sayar
105. Sahip özelden `.coinver <grup id> <numara> 5` → onay gelir, kişi `.coinmarket`'te 5 coin görür; `-10` → bakiye 0; grupta yazılırsa hiç tepki yok; `.help coinver` → yok
106. Tavanı dolduran kişiye İçişleri Bakanı `.kumaraf @kişi` → yasak kalkar, kalan hak 4 yazar, `.bahis` çalışır; tavanı dolduran sahip etiketsiz `.kumaraf` → kendi yasağı kalkar; sıradan üye → "yalnızca İçişleri Bakanı"; yasaksız kişiye → "takılmamış", hak yanmaz; sahip için kalan hak yazmaz
107. Bota özelden `.panel kayıt deneme-sifre` → giriş adları yazılır; grupta yazılırsa → kaydedilmez. Panelde numarayla girince yalnızca kumarhane açılır, `/grup` kumarhaneye döner; slot oynayınca WhatsApp'ta `.profil` aynı XP'yi gösterir; mayında kutu açılır, `çek` öder; kişi gruptan atılınca sayfa yenilenince giriş ekranına düşer; numara alanı boş + yönetici şifresi → eski panel
108. Panelde oyuncu girişi → lobi kategorili; telefonda ☰ yan menüyü açar, bilgisayarda menü hep açık; Slot'a tıklayınca oyun kendi sayfasında açılır. Mayın eli açıkken Crash sayfası → "önce elini bitir" bağlantısı
109. Panelde Banka ve kredi → `100 bin` yatır → bildirim gelir, WhatsApp'ta `.banka` aynı bakiyeyi gösterir; Hesabım → net servet `.servet` ile aynı; günlük ödül ikinci kez → "zaten aldın"
110. WhatsApp'ta `.bahis` "kumar yasağın var" diyen kişi panelde oynayabilir; panelde büyük kazanç WhatsApp'taki tavanı doldurmaz
111. Panelde blackjack: iki kartla ✖️2 ÇİFT → bahis katlanır, tek kart gelir, el biter; 8-8 gelince ✂️ BÖL → iki el yan yana, sıradaki el çerçeveli; krupiyenin açık kartı as → önce sigorta sorulur; 🏳️ TESLİM → bahsin yarısı döner; XP yetmezken çift → "XP'n yetmiyor", el sürer
112. Sahip özelden `.reborn <grup id>` → önizleme, hiçbir şey değişmez; `.reborn onay <grup id>` → grupta herkes etiketlenir, reborn anlatılır, üyelere özelden bildirim gelir; `evet` yanıtı ✅ alır; 10 dk sonra evet fazlaysa "REBORN GELDİ", `.profil` 0 XP ve mesaj sayısı aynı, kart ve pet duruyor, `.meslek` boş, en zengin 3 kişide ⭐; hayır fazlaysa "reddedildi", hiçbir şey değişmez; grupta `.reborn` → hiç tepki yok; `data/yedek/` içinde `reborn-oncesi-*.db` var
113. `.wrapped` → kişisel kart görseli gelir, sıralama ve kişilik yazar; `.wrapped grup` → grup kartı, kimse etiketlenmez; sıradan üye `.wrapped @bot` → "gizli"
114. `.poker 1000` → lobi; iki kişi `katıl`, kuran `başla` → herkese kartlar özelden gelir, masa mesajı sırayı etiketler; sırası olmayan `gör` → "Sıra sende değil"; `artır 500`, `hepsi`, `çekil` çalışır; el sonunda showdown ve pot yazılır; `kalk` → el bitince çip cüzdana döner; masa açıkken `.sus` → herkesin çipi iade edilir (`.profil`); özelden `.poker` → kartlar yeniden gelir
115. Panelde oyuncu girişi → haber kaynağı açılır, solda "Oyunlar" kumarhaneye gider, kumarhanede "Akışa dön" geri getirir; foto ile gönderi → akışta görünür, telefonla çekilmiş dikey foto yan dönmez, ilk 3 gönderi XP verir; beğeni sayfa yenilemeden değişir; `@Ad` yazılan kişiye bildirim düşer; başkasının profiline yazınca "A ▸ B" görünür; DM iki tarayıcıda birkaç saniyede düşer; hikâyeyi başkası bir kez görür, ikinci açılışta "zaten gördün"; telefonda alt sekme çıkar, Chrome/Safari'de "Ana ekrana ekle" uygulama gibi açılır; `.wordle` bilinince akışta Grup Bülteni gönderisi çıkar
116. Bildirimler sayfasında "Aç" → izin sorulur; başka hesaptan beğeni ya da DM gelince telefona bildirim düşer, tıklayınca ilgili sayfa açılır, DM bildiriminde mesaj metni yok; iPhone'da önce Ana Ekrana Ekle. Bir gönderide ☺ → 6 tepki, seçilen tepki çubukta görünür, aynısı kaldırır; ↻ Paylaş → akışta "Sen paylaştın", tekrar basınca geri alınır; ❝ Alıntıla → yorumlu paylaşım, içinde özgün kart; `#halısaha` yazılan gönderide etiket tıklanır, etiket sayfası açılır, sağda Gündem çıkar; aşağı kaydırınca eski gönderiler kendiliğinden gelir; fotoğrafa tek dokunuş büyütür, çift dokunuş ❤️ verir
117. Bir yorumda "Yanıtla" → kutu açılır, yanıt yorumun altına girintili düşer, yorum sahibine "yorumuna yanıt verdi" bildirimi (push dahil) gider; yanıta yanıt da aynı dalda, başında `@Ad`; yorumda Beğen ve ☺ → tepki balonun köşesinde görünür, aynısı kaldırır. Bilgisayarda ve Android'de girişte üstte "Bildirimlere izin ver" çıkar, İzin ver → tarayıcı sorar; "Sonra" → 3 gün çıkmaz. iPhone Safari'de izin yerine Ana Ekrana Ekle adımları çıkar, ana ekrandan açınca İzin ver gelir
118. Grupta bir fotoğrafa yanıt verip `.paylaş güzel kare` → bot bağlantıyla yanıtlar, akışta fotoğraf ve not görünür, başkasının fotoğrafıysa "WhatsApp'tan · yazan X"; videoya `.paylaş` → kullanım. Paylaş kutusunda 📊 Anket → iki seçenek yaz, Paylaş; başkası oy verince sonuç ve yüzdeler çıkar, oy vermeyen yalnızca düğmeleri görür. Pazartesi akış açılınca geçen haftanın gazetesi Grup Bülteni olarak gelir
119. Üst çubukta `sukru` ara → Şükrü'nün gönderileri ve kişisi çıkar, `#halısaha` → etiket sayfası. İki tarayıcıda DM: biri yazarken öbüründe "X yazıyor…", mesajı açınca gönderende "Görüldü". Başkasının hikâyesinde 😂 → hikâye sahibinin DM'sine "↩ Hikâyeye tepki" düşer, izleyen listesinde 😂 görünür. Mesajlar › Grup sohbeti kur → iki kişi seç; üçü de yazar, "Görüldü: Ali, Ayşe" çıkar, sohbetten ayrılınca not düşer. Paylaş › 📅 Etkinlik → kart takvim yaprağıyla çıkar, Geliyorum sayısı artar, sağda Yaklaşan etkinlikler; başlamasına 1 saat kala telefona hatırlatma gelir. Pazartesi gazetesinde 🏆 Haftanın gönderisi satırı, gönderide şerit, sahibinin XP'si artar
120. Panelde giriş yap, sunucuda `pm2 restart panel` → sayfa yenilenince oturum duruyor, giriş ekranı gelmiyor; çıkış yapınca düşüyor
121. Gönderi kutusuna `@ay` yaz → öneri listesinde Ayşe, Enter ile `@Ayşe ` yazılır. Kendi gönderinde ⋯ → Düzenle, kaydedince "· düzenlendi"; 10 dk sonra Düzenle yok. ⋯ → Kaydet, sol menüde Kaydedilenler'de çıkar. ⋯ → Profilde sabitle, profilde en üstte "Sabitlenmiş gönderi". Profili düzenle → Şu an "maçta ⚽" → profilde ve sağ sütunda görünür. Başka tarayıcıda panel açıkken sağ sütunda yeşil nokta ve "çevrimiçi". Akışa birkaç gönderi düşünce "Buraya kadar okudun" çizgisi. Sol menüde Koyu tema → sayfa koyu, Ayar'dan "Cihazın ayarı"na dönülür
122. Başkasının gönderisinde ☕ Bahşiş → tutar seç → cüzdan düşer, gönderi sahibinin XP'si artar, ona bildirim düşer, gönderide "☕ 1 bahşiş"; kredi borcuyla → "Kredi borcun varken". Kumarhanede bahsin 4 katı kazanınca sonuç kartında "📣 Akışta paylaş" → akışta çarpanlı kazanç kartı; aynı kazanç ikinci kez paylaşılamaz. Profilde Vitrin kartı unvan, meslek, eş, makam ve peti gösterir. Haftanın gönderisi şeridi "+X XP ödül" yazar
123. `.sulymarket` → ürünler ve Suly bakiyesi; Suly yokken `al 1` → "Suly gerekiyor"; çetesiz `al 2` → "çeten olmalı"; bota özelden `.sulymarket al 7` → hacker alınır, grupta iz yok
124. Grupta `.hack` → "özelden yaz"; özelden `.hack` → hedef kimlikleri; `.hack <kimlik> usta` → başarıda `.banka` artar, grupta "kimliği bilinmiyor" duyurusu; başarısızlıkta VPN yoksa `.hapis` listeler; aynı kişiye hemen yine → "yeni hacklendi", hacker durur; hedefte duvar varken → hacker harcanmaz
125. `.çete` → cephanelik ve güç; üye `.çete bas X` → "yalnızca lider"; lider `.çete bas X 1` → sonuç, kasa ve kayıplar; hemen yine → "çete yorgun"; hapisteyken `.sulymarket kullan firar` → çıkar
126. `.nft` → galeri görseli; `.nft al 11` → kart görseli, Suly düşer; `.nft sat 11 5`, başkası `.nft al 11` → Suly satıcıya geçer; `.nft boz` → yarısı geri gelir; `.profil` NFT numarasını yazar
127. `.vurgun` → üç kişi `şoför`, `gözcü`, `hacker` yanıtlar, kuran `başla`; hacker'ı olmayan varsa uyarır, kimse bir şey harcamaz; başarıda hazine ganimet kadar azalır; hemen yine `.vurgun` → kalan süre
128. `.offshore yatır 1000 2` → komisyon düşer, `.servet`'te görünmez; süre dolmadan `çek` → kalan süre; grupta `.offshore` tutarı yazmaz, özelden yazar
129. VPN'siz başarılı `.hack` sonrası `.izsür` dosyayı listeler; sıradan üye `.izsür 1` → "yalnızca İçişleri Bakanı"; bakan bulunca fail yazılır, `.hapis` listeler. VPN'li saldırıda "iz VPN'de kayboldu"
130. Özelden `.hack fidye <kimlik>` → grupta duyuru; kurban `.banka çek` → kilitli; `.fidye öde` → banka açılır, saldırganın bankası artar
131. Özelden `.muhbir kim` ve `.muhbir dosya <kimlik>` → bilgi gelir, Suly düşer; grupta → "özelden yaz". `.sulymarket kullan kimlik`, sonra özelden `.soygun <kimlik>` → grupta "Maskeli biri"
132. `.sulymarket al 16` → kutu açılır; `al 16 2` → "tek tek"
133. Panelde Suly borsası → fiyat ve üç grafik, saat 20 sn'de bir değişir, parmakla gezince değer üst satırda; `0,5` al → cüzdan düşer, WhatsApp'ta `.kripto` aynı bakiyeyi gösterir. SulyMarket → ürün ve NFT alınır, profilde NFT koleksiyonu çıkar; telefonda yatay taşma yok
134. `.sulymarket` → başta "taban x…" satırı; panelde aynı kat ve fiyatlar; `.sulymarket al 10` yazan fiyatı düşer; `.nft al 30` sonra `.nft boz 30` → ödenenin yarısı
135. Özelden `.hack <kimlik> zeroday` duvarlı hedefe → "duvar delindi ve çöktü"; `.hack <kimlik> elit` → ya delinir ya "duvar dayandı", hacker yanar, hapis yok; `.hack <kimlik> kara` → "duvarı var", hiçbir şey harcanmaz
136. `.sulymarket al 11` iki kez → ikincisi "hâlâ sürüyor"; `.sulymarket al 11 2` → "tek tek alınır"; özelden `.sulymarket kullan emp` → kimlik listesi, kimlikle → duvarı yanar, grupta → "özelden yaz"; ambargoluyken `kullan pasaport` → kalkar
137. `.sulymarket al 22` → hileli zar başlar, `.sulymarket` kalan süreyi yazar; 2 saat içinde `.slot` kayıpları seyrekleşir; panelde SulyMarket "Hileli zar" satırını gösterir
138. 4 dükkanla `.mülk yükselt dükkan` → "TUTTU", `.mülk` efsanevi dükkanı %7,5 kirayla listeler; `.mülk al efsane dükkan` → "satın alınmaz"; `.mülk sat efsane dükkan` → satılır
139. `.nft` → galeri 63 kutu, en üstte Mistik ve Mavi Çip satırları; `.nft 31` → Suly kartı; biri alınca `.nft al 31` başkasına "satmıyor" der
140. Panelde Coin borsası → anlık kur, grafikler, saat 20 sn'de bir değişir; XP İLE AL'a `1 milyar` → "N coin aldın", cüzdanda kurdan küçük artık kalır; 1 coinden az XP → "1 coine yetmiyor"
141. `.coinmarket coin 1 milyar xp` → tam coin alır; `.kripto al suly 50m xp` → küsuratlı Suly alır, ödenen 50 milyonu geçmez; `.kripto al suly hepsi` → bütün cüzdanla
142. Özelden `.sulymarket kullan casus` → kimlik listesi; kimlikle → gizli rapor. `kullan mantık <kimlik>` → kurulur; hedef `.banka çek` yazınca "mantık bombası" satırı, kuranın bankası artar
143. Özelden `.sulymarket kullan korsan merhaba` → grupta "KORSAN YAYIN", ad yok; ikinci kez → bekleme. Grupta `.sulymarket kullan ihbar @kişi` → gözaltı ya da "sen yakalandın"
144. Kimlik hırsızlığı varken başarılı `.hack` → grupta "İzler X'i gösteriyor"; `.izsür` asıl faili bulur. Soğuk cüzdanlı kurban → coin ve NFT alınmaz. Nazar boncuğuyla `.slot` kaybı → "kaybın yarısı kurtuldu"
145. `.nft 53` → Omar kartı, Efsane
146. `.kredi` → altı banka ve 12 ürün, taban limit ve hazine; `.kredi teb` → yalnızca TEB; `.kredi hesapla 5 10m 6` → ücret ve vadedeki borç, hiçbir şey değişmez; `.kredi çek 5 10m 1` → "2-12 saat"; `.kredi çek 5 1m 6` → %3 ücret kesilir, `.kredi` bankayı ve vadeyi yazar. Panelde Banka sayfası her ürünü tablo ve vade seçmeli formla gösterir, açık kredide döküm çıkar
147. Panelde Şeker Fırtınası → şekerler yağar; 8+ aynı şeker parlar, patlar, parçacık saçar, üsttekiler düşer; ikinci patlamada "KOMBO x2" ve sarsıntı; bakiye animasyon bitince sayar. 🎁 Bonus al → onay sorar, 12 bedava dönüş, makine mora döner, kombo dönüşler arasında sürer. Otomatik 10 → alt çubukta kalan sayı, DURDUR keser; XP yetmeyince kendiliğinden durur. Turbo hızlanır, makineye dokunmak çevirmeyi hızlandırır. Telefonda yatay taşma yok
148. Şeker Fırtınası'nda 3 🌈 düşünce makine maviyle atar; patlamada kanvas parçacıkları ve beyaz parlama, kümenin üstünden "+XP" yükselir, enerji çubuğu dolar; bedava dönüş girişinde renkli halkalar ve konfeti. Telefonda takılma olmamalı
149. Sahip özelden `.şans aç` → yanıt WhatsApp ve paneli, şekeri ve çok adımlı oyunları sayar; önceden sahiplik verilip şans açmış biri varsa "N kişinin şansı kapatıldı" yazar. O kişi panelde ve WhatsApp'ta normal şansla oynar. `.şans kapat` → sahip de normal oynar
150. Panelde Şeker Zinciri → 20 hamle seç: cüzdan bahsin 1,4 katı ve giriş kadar düşer, `.hazine` giriş kadar artar. Şekeri komşusuna kaydır: patlar, üsttekiler düşer, "+XP" yükselir, hamle sayısı azalır; patlatmayan takas geri kayar, hamle azalmaz. 4'lü sıra çizgili, L bomba, 5'li gökkuşağı doğurur, çizgili patlayınca satır boyunca ışın çakar. 💰 BİTİR → o ana kadarki kazanç ödenir, sonuç kartı çıkar. Telefonda kaydırma sayfayı kaydırmaz, yatay taşma yok
151. Şeker Zinciri'nde 3,5 sn bekle → eşleşme yapılabilecek şekerler beyaz parlar, dokununca söner. 5 aynı meyve → süper parlak meyve (arkasında dönen gökkuşağı); onu aynı meyvelerle eşleştir → geniş patlama, etraftakiler de öder. Tahtada hamle kalmayınca "ŞEKER YAĞMURU": şekerler aşağı dökülür, yenileri yağar, eşleşenler kendiliğinden patlayıp kazanca eklenir
152. Panelde Yıldırım Kalesi → semboller yağar; 8+ aynı sembol parlar, tepeden şimşek iner, patlar; ⚡ küre düşünce şimşek çakar. Kazandıran dönüşte tahta kararır, her küreden çarpan göstergesine şimşek uzanır, "⚡ xN" yazar, kazanç çarpılır. 🎁 Bonus al → onay sorar, 15 bedava dönüş, makine mora döner, çarpan tur boyunca birikir. Sonuç yazısı animasyon bitmeden görünmez. Telefonda ve bilgisayarda yatay taşma ve takılma yok
153. Şeker Fırtınası ya da Yıldırım Kalesi'nde 100 otomatik, "Bonus gelince duraklat" işaretli → bonus gelince alt çubukta "⏸ Bonus geldi ▶ DEVAM (N)"; DEVAM kalan çevirmelerle sürer, DURDUR bitirir; duraklamışken elle çevirme otomatiği başlatmaz
154. `.tüik` → Suly'nin dolar fiyatı, XP karşılığı ve dolaşımdaki Suly; `.kripto al suly 0,1` → piyasadaki para ödenen kadar azalır; `.kripto` ve `.coinmarket` alış ve değer/bozdurma fiyatını ayrı yazar
155. Panelde Emlak → mülkler, piyasa ve efsaneviler; Villa al → coin düşer; Ev SAT → XP gelir; Devret'te üye seç → WhatsApp'ta `.mülk` iki tarafta da doğru adedi yazar; 4 ev YÜKSELT → sandık iner, sallanır, patlar, kart döne döne Efsanevi'de durur, konfeti; 1 ev (%25) → tutmazsa kart "YANDI"da durur; Geç düğmesi atlar; telefonda yatay taşma yok
156. `.kasa` → beş tier, kasa ve anahtar sayıları, bugünün anahtarı; ertesi gün yine `.kasa` → "Gece anahtarın geldi". `.coinmarket kasa 3` → coin düşer, sekizinci kasa haftada reddedilir; `.coinmarket anahtar 3 2` → iki anahtar. `.kasa aç 3` → ödül satırı rengiyle; anahtarsız → "anahtarın yok". `.kasa devret @kişi anahtar 3` → karşıda görünür. WhatsApp'ta `.slot` kazanınca ara sıra "🎁 Kasa düştü"; panel kumarında hiç düşmez
157. Panelde Ödüller › Kasalar → AÇ: şerit kayar, tıklar yavaşlar, ortadaki çizgide durur, rengine göre parlama ve ses; Geç atlar. Çark → ÇEVİR: tekerlek döner, oktaki dilim sonuç yazısıyla aynı. Coin Market → ürün alınır, WhatsApp'ta `.coinmarket` aynı coini gösterir. Telefonda yatay taşma yok
158. Sahip grupta `.kasa dağıt` → "KASA YAĞMURU", her üye listede T1-T4 bir kasayla, kimse etiketlenmez; `.kasa` her üyede +1 kasa; sıradan üye yazarsa hiç tepki yok
159. Sahip bota özelden `.yonetim kod` → kod gelir; panelde `/yonetim` → giriş, kod yazınca Gösterge; aynı kod ikinci kez → "kullanılmış"; grupta `.yonetim` → hiç tepki yok
160. Duyurular'da metin yaz, Sıraya koy → birkaç saniyede grupta "📢 DUYURU", herkese bildirim düşer, metinde @ listesi yok; hemen ikinci duyuru → "10 dakika geçmedi"; bot kapalıyken sıraya konan duyuru bot açılınca gider; Gösterge "Bot çevrimdışı" yazar
161. `.yonetim kod moderatör Ali` ile giren Ali yalnızca Gösterge ve Duyurular'ı görür, `/yonetim/ekonomi` → yetki yok; sahip Yöneticiler'den kapatınca Ali'nin sayfası girişe düşer
162. Kasalar'da "Coinle haftalık kasa alım sınırı" 2 yapılınca 10 sn içinde WhatsApp'ta `.kasa al 1 3` → "en çok 2"; Ekonomi'de faiz 12,5 → `.banka` %12,5 yazar; XP ver → `.profil` artar; Kayıt defteri hepsini listeler
163. Kumarhane'de `.slot` Bakımda → 10 sn içinde sıradan üye `.slot 100` → "🔧 `.slot` şu an bakımda", sahip oynayabilir; Panel oyunları'nda Slot bakımda → lobide "🔧 Bakımda", oynamaya çalışınca hata; Açık'a basınca döner
164. Gruplar'da Sustur → birkaç saniyede bot gruba "🤐 Yönetim beni susturdu" yazar, komutlar susar; Konuştur → "🗣️ Geri döndüm!"; bu grupta `.wordle` kapat → yalnızca bu grupta bakımda
165. Üyeler'de ara, kişiye tıkla → kart; Sustur 1 dk → kişinin mesajları silinir, 1 dk sonra kalkar; unvan yaz → `.profil` unvanı gösterir; hapisteki kişiye Hapisten çıkar → `.hapis` listesinde yok
166. Devlet'te kayyum ata → `.seçim` "(kayyum)" yazar; açık seçimi iptal et → `.seçim` seçimi göstermez; sahip ONAYLIYORUM yazıp Darbe yap → grupta darbe duyurusu; Darbeyi bitir → seçim açılır. Moderatör Devlet ve Kumarhane'yi görmez
167. Moderasyon'da bir gönderiyi Sil → akıştan gider, yorumları da; bir üyeyi 1 saat engelle → panelde yazınca "yazmaktan engelledi", beğeni çalışır, `.paylaş` reddedilir; Kaldır → yazabilir
168. Duyuru'da 10 dakika sonrasına zamanla → tabloda ⏰ ve "Zamanlandı"; o saatte grupta duyuru; aynı saate ikinci duyuru → "yakın başka bir duyuru"; zamanı gelmeden İptal → gitmez
169. Sistem'de Şimdi yedek al → listede `elle-…db`, İndir dosyayı verir; ONAYLIYORUM yazıp reborn oylamasını başlat → grupta oylama; İptal → oylama kapanır. Yönetici ve moderatör Sistem'i görmez
170. Grafikler'de kur, piyasa, hazine ve maaş çizgileri, günlük değişim çubukları; telefonda yazılar okunur
171. Uyarılar'da Bildirimleri aç → izin sorulur, "Bu cihaz uyarı alıyor"; botu durdur → 1-2 dakika içinde telefona "Bot bağlantısı koptu", listede de görünür; botu başlat → "yeniden bağlandı"; eşiği 1 yapınca kur artan grupta enflasyon uyarısı; Bu cihazda kapat → uyarı gelmez, sosyal bildirimler sürer
172. Toplu işlem'de herkese 1 milyon XP → her üyenin `.profil`'i artar, bot artmaz, kayıt defterinde tek satır; "seçtiklerim" ve iki üye → yalnızca ikisi
173. Kasalar'da T1 fiyatı 30 → `.coinmarket` ve paneldeki Coin Market 30 yazar, alımda 30 coin düşer; beklentinin altı reddedilir. Ekonomi'de market %150 → `.market` ürünleri pahalı, key fiyatı aynı; kredi eki 3 → `.kredi` faizleri 3 puan yüksek, açık kredi değişmez
174. Kayıt defterinde "faiz" ara ya da işlem seç, tarih aralığı ver → yalnızca uyanlar
175. Bot numarasından kendine `.ping` yaz → bir yanıt gelir; log'da sonradan "Aynı mesaj yeniden geldi, yok sayıldı" görülürse telefon mesajı yeniden göndermiştir ve komut ikinci kez çalışmamıştır. `.panel kayıt` ve `.devret` günler içinde kendiliğinden tekrar etmez
176. `.çark durum` → dilimler bugünkü kurla XP yazar; panelde tekerlekte de kısa tutarlar (`+3 Mn`); `.günlük`, `.görev`, `.kart` ödülleri milyonlarca XP gösterir, `.kart tamamla` yazan tutarı verir
177. `.devret @kişi 50 katrilyon` (cüzdanda varsa) → iki bakiye de değişir; `.banka yatır 2 katrilyon` → 1 katrilyonun üstünde bakiye görünür, saatler sonra faiz 1 kentilyonda durur
178. `.env`'de `BOT_DIL=en`, botu yeniden başlat → `.help` İngilizce adları yazar, `.bank` ve `.banka` aynı yanıtı verir, `.word` İngilizce kelime ister; `BOT_DIL` silinince her şey Türkçeye döner
179. Yeni kurulumda `.banka` saatlik %0,5 yazar, `.roastsert` "kapalı" der, sahip `.şans aç` yazmadan şans yoktur
180. `BOT_DIL=en` ile `npm run panel` → giriş, akış, kumarhane, hesap ve `/yonetim` sayfaları İngilizce; Şeker Fırtınası'nda otomatik çubuğu "STOP" yazar; log satırları İngilizce. Tarayıcıda tepki ve oy hâlâ çalışır (form alanları çevrilmemeli)
181. `.toksik @kişi` → onay mesajı; kişinin sonraki mesajlarına emoji tepkisi düşer, yanıt mesajı gelmez; art arda 5 mesajda yalnızca 3 sn arayla tepki; başkası `.toksik kaldır @kişi` → reddedilir, koyan yazınca kalkar; `.toksik @kişi 1` → 1 dk sonra tepki durur; bot yeniden başlayınca işaret sürer
182. `.env`'de `YARATICI_ADI` doluyken grupta soyadı geçen mesaj → mesaja ❤️ ve "… benim yaratıcımdır, biat edin" yanıtı; 10 dk içinde tekrar → yalnızca ❤️, yanıt yok; botun yanıtına bot tepki vermez; `YARATICI_ADI` boşken hiçbir şey olmaz
183. Gün içinde kur katlanan grupta `.sulymarket` → başta "taban x…" satırı günün başındakiyle aynı kalır, NFT fiyatları patlamaz; `.nft boz` ödenenin yarısını verir
184. Bot çalışırken pm2 logunda `Closing session` ya da `SessionEntry` görünmez; yeniden istek döngüsünde "Bu cihaz mesajları çözemiyor" uyarısı ve cihaz JID'i çıkar, bot bu sırada komutlara cevap vermeye devam eder
185. Sesli bir videoya yanıt verip `.seslisticker` → ⏳, sonra sticker gelir; telefonda üstünde hoparlör simgesi, dokununca ses çalar ve animasyonla aynı anda biter (10 sn'den uzun videoda ikisi de 10 sn); sessiz videoya → "bu videoda ses yok"; 30 sn'den uzun videoya → "çok uzun"
186. `.kasa aç 5` birkaç kez → ara sıra "🟠 N Suly", `.kripto` bakiyesi o kadar artar; panelde Kasalar içerik listesinde Suly satırları
187. `.devret @kişi 5 sekstilyon` (cüzdanda varsa) → çalışır, `.banka` 1 kentilyonun üstünü gösterir. Piyasa 999 desilyona ulaşınca ilk mesajlardan birinde "REBORN OYLAMASI" kendiliğinden gelir, özelden mesaj gitmez; herkes `hayır` derse "EKONOMİ DONDU": `.slot`, `.banka`, `.devret` "Ekonomi donmuş" der, mesaj yazınca `.profil` XP'si artmaz, `.servet` ve `.tüik` çalışır; panelde oyun ve hesap işlemi hata verir. Sahip `.reborn onay` ile oylama açar, kabul edilince ekonomi açılır
188. `.slot 5 coin` → "+N coin" ya da "-5 coin", `.coinmarket` coini yazar; `.rulet ev kırmızı` → kazanınca "mülk sende kaldı, +15 coin", kaybedince ev bota geçer, `.mülk` bir eksik yazar; mülkü olmayan → "Hiç … yok". Panelde slotta "Ne ile" Coin seçip çevir → sonuç kartı coin yazar, XP değişmez; mülk seçip rulet → kart "Villa sende" ya da "kasaya gitti"; panelde mayın sayfasında "Ne ile" seçiminde mülk yok; Yıldırım Kalesi'nde coinle 🎁 Bonus al → sonuç kartındaki "🪙 önce → sonra" `.coinmarket`'teki coinle aynı, coin bitince otomatik çevirme "O kadar coinin yok" deyip durur, XP'ye geçmez
189. Panelde 👥 Grup oyunları › Sisli Liman → Masa kur; üç kişi daha kendi telefonundan Masaya otur, kuran Oyunu başlat → herkes yalnızca kendi rolünü görür, geri sayım işler. Gece genel sohbet kapalı, kaçakçılar kendi kanalında konuşur; herkes seçince gün hemen gelir, ölen ve rolü yazılır. Gündüz oy verince sayılar görünür, en çok oy alan asılır, rolü açılır; kaçakçılar bitince "Liman kazandı", kazananların XP'si artar, akışta bülten. Sayfa yenilemeden 2 sn içinde öteki cihazlarda değişir; telefonda yatay taşma yok
190. Panelde Mayın › Ne ile: Coin, bahis 100 → `.coinmarket` 100 coin eksik yazar, el "Bahis 100 coin"; kutu açıp ÇEK → kazanç coin olarak gelir, XP değişmez; blackjack'te coinle ✖️2 ÇİFT coin keser; Şeker Zinciri'nde coin seçilemez. Slotta çevirirken bulanık semboller akar, durunca üç sembol görünür
191. `.coinmarket` → 24 ürün; hapiste değilken `.coinmarket al 16` → "hapiste değilsin", coin düşmez; `.coinmarket al 18` → `.kasa`'da her tier'den bir anahtar; `.coinmarket al 15` → `.çark durum` 5 hak fazla; `.mülk al yat` → 400 coin düşer, `.mülk yükselt yat` efsanevi yat verebilir; panelde Emlak pazarında yeni mülkler görünür
192. `.mülk al yat` → "ilk gün bedava", `.mülk` "Bakım: günde 8 coin, ödendi → …" yazar; 24 saat sonra `.mülk` "ÖDENMEDİ" der ve yatın kirası artmaz; `.mülk bakım 3` → 24 coin düşer, kira yeniden birikir; `.mülk bakım 30` → 7 güne kırpılır. Panelde Emlak › Bakımı öde aynı işi yapar
193. `.süs` → renkler ve rozetler; `.süs al rozet taç` → 500 coin düşer, `.profil` adın yanında 👑; `.süs al renk safir` → panelde akışta ve profilde adın mavi; `.süs çıkar rozet` → 👑 kalkar; `.süs tak rozet taç` → para almadan geri gelir. Panelde Coin Market › İsim rengi ve rozet aynı işi yapar
194. `.çete üs` → beş seviye; çetesiz → "bir çetede değilsin"; `.çete üs yükselt` → 50 coin düşer, Depo olur, akışta bülten; `.çete` 💪 gücü 10 artmış gösterir; beşinci seviyeden sonra "en üst seviyede"
195. `.müzayede` → haftanın unvanı, teklif yok; `.müzayede teklif 100` → coin düşer; başkası `.müzayede teklif 105` → "en az 110"; `.müzayede teklif 200` → ilk teklif sahibinin coini geri gelir; pazartesi `.müzayede` → "Geçen hafta X … aldı", kazananın `.profil`'inde unvan
196. Grupta en çok Suly tutanın 50.000 Suly'si varken `.sulymarket` → "taban x…" satırı 4'ün altında, `.sulymarket al 11` güvenlik duvarını alır; birine 200.000 coin verilince SulyMarket fiyatları değişmez
197. Birinin 150.000 coini varken `.coinmarket` → "📈 Coin fiyat katı: x12,2", ürünler katlı; `.mülk` evi 183 coin yazar, `.mülk al ev` 183 coin düşer, `.mülk sat ev` o anki 183 coinden öder (Faz 123); panelde Coin Market ve Emlak aynı fiyatları ve katı gösterir; coinler harcanınca kat düşer
198. Panelde Rulet → ÇEVİR: 3D çark döner, top pistte koşar; sonuçta top yavaşlar, seke seke cebe girer, durduğu cep sonuç yazısındaki sayıdır, kazanınca cep parlar. Blackjack → MASAYA OTUR: kartlar ayakkabıdan sırayla uçar, krupiyenin ikinci kartı kapalı; KART yalnızca yeni kartı getirir, DUR'da kapalı kart çevrilir; ÇİFT'te fişler katlanır; BÖL'de kart yan ele kayar, sıradaki elin altı parlar; kazanınca fişler gelir. Sayfayı yenile → masa aynı halde. Telefonda yatay taşma yok; hareketi azalt açıkken eski 2D görünüm
199. Panelde Kasalar › AÇ → sandık iner, sallanır, kapağı fırlar, ışık patlar; şerit akar, hızlıyken çizgiler görünür, yavaşlayınca bazen çizgiyi geçip geri döner; durunca ötekiler söner, sonuç kartı ışınlarla döne döne açılır; Geç sandıkta basılınca da hemen sonuca atlar. Telefonda sandık şeridin ortasında, yatay taşma yok
200. Yönetim › Fiyat ve haklar'da hack hakkını 4 yap → 10 sn içinde özelden `.sulymarket` "hack hakkın: 4/4" yazar, `.help hack` "Günde 4 hack" der; soygun hakkını 1 yap → ikinci `.soygun` "1 soygun hakkın bitti"; coin market fiyatını %200 yap → `.coinmarket` ürünleri iki kat, kasalar aynı; mülk fiyatına 99 yaz → reddedilir; SulyMarket %50 → `.sulymarket` fiyatları yarıya iner
201. Yönetim › Fiyat ve haklar'da üstten bir grup seç, soygun hakkını 1 yap → 10 sn içinde o grupta ikinci `.soygun` "1 soygun hakkın bitti" der, öteki grupta 2 hak sürer; "🌐 Tüm gruplar"da satır "1 grupta özel değer" yazar; grubu seçip alanı boşaltıp kaydet → grup genel değere döner. Panelde o grubun Coin Market fiyatı grubun katıyla görünür
202. 3 T1 kasa ve 5 T1 anahtarla `.kasa aç 1 hepsi` → tek mesajda "3 kasa açıldı", coin ve ödüller toplu; `.kasa` T1 kasası 0, anahtarı 2; `.kasa aç 1 2` → "açılacak T1 yok"; `.kasa aç hepsi` bütün tier'leri açar, `.kasa aç 1` tek açar
203. Sahip grupta bir mesaj yazar; yönetici panelde sahibin üye kartını açınca 👑 "Bu kişi bot sahibi" şeridi çıkar, XP al, sustur, panel hesabını kapat → "Bu kişi bot sahibi"; herkese eksi XP toplu işlemi sahibi atlar; moderatör sahibin gönderisini silemez; sahip kendisi bunların hepsini yapabilir
204. Yönetici sahibin üye kartında XP ver 1000 → `.profil` artar; coin ver 5 ve T1 kasa ver 2 → gelir; eksi tutar → "Bu kişi bot sahibi"; herkese +1000 XP toplu işlem sahibe de gider
205. `.kasa` → 10 tier, T6 Elmas 10.000 coin; `.coinmarket` T10'u 30.000.000.000.000 coin yazar; `.coinmarket kasa 6` → coin düşer, `.kasa aç 6` → ödül, hiç kart çıkmaz; gecelik anahtar ve kumar düşmesi hiç T6+ vermez; `.nft` galerisi 181 kutu, `.nft 64` İlahi kartı; panelde Kasalar T6-T10'u kendi rengiyle gösterir
206. `.coinmarket` → `.hacizall` taban 4500 coin (katlı) yazar; 100 coini olan üyeye `.hacizall` → mesajda "+ 15 coin", üyenin coini 85, alıcının coini artar
207. İki grupta olan üye bota özelden `.sulymarket kullan rüşvet` → grupların adı ve id'si listelenir; `.sulymarket kullan rüşvet <grup id>` → o gruptaki dosyalar silinir (ya da "açık dosya yok"); `.sulymarket <grup id>` o grubun vitrinini, `.sulymarket al 9 <grup id>` o grubun Suly'siyle alır
208. İki grupta olan, yalnızca birinde hackerı olan üye özelden `.hack` → iki grup da id'siyle listelenir, hackersiz grupta "bu grupta hacker yok"; o gruptaki birinin numarasıyla `.hack <numara>` → "hedefin olduğu grupta hackerın yok"
209. Kat 1'in üstündeyken `.mülk` → efsaneviler "N coin değerinde" yazar, N konan 4 mülkün listedeki fiyatıdır; ev satınca `.mülk`'te yazan fiyatın kurun %90'ı kadar XP gelir, kira da o fiyattan birikir; `.devret @kişi 5 desilyon` tutarı okur
210. Sigortalı bir üye varken `.hacizall delici` → sigortalı üye 🗡️ "sigortası delindi" ile listelenir, parası düşer, `.hacizall` fiyatı ve sigortalı başına delici ücreti kesilir; üç sigortalıda ücret üç kat; sigortalı kimse yokken → "delici ücreti alınmadı", yalnızca `.hacizall` fiyatı düşer; bütün sigortalılara yetecek coin yoksa "N sigortalı × … coin delici dahil" yazar, hiçbir şey olmaz; `.coinmarket al <delici no>` → "satın alınmaz"
211. `.hacizall` başarılı olunca hemen yine `.hacizall` → "hakkın N sa M dk sonra dolacak", coin düşmez; 12 saat sonra yine çalışır; coini yetmeyen ya da haczedilecek kimse yokken yazılan `.hacizall` hak yakmaz
212. Üyelerin toplam parası 9,2 kentilyonu geçen grupta `.coinmarket` → kur ve ürünler gelir, "şu an kapalı" demez; `.coinmarket coin 1` çalışır
213. `.banka`, `.hazine`, `.servet top` → 1 milyarı geçen her tutarın altında `↳ 16,5 kentilyon` gibi okunuş; küçük tutarlarda ek satır yok; `.açıkartırma` sonundaki `.devret` örneği okunuşsuz kalır
214. Panelde Hesabım, Banka, sıralama ve yönetim sayfalarında 1 milyarı geçen tutarın yanında küçük `≈ 16,5 kentilyon`, tablolarda altında; kumarhanede oyun oynayınca bakiye sayılır, bitince okunuşu yeniden çıkar; form alanlarındaki değerler okunuşsuz
215. `.kaçak` → 4 mal, üç şehrin kâr ve riski; `.kaçak yolla 1 bursa 2` → Suly düşer, ikinci kez → "kamyonun zaten yolda"; 1 saat sonra `.kaçak` → vardı ya da çevirmeye takıldı, Suly bir kez gelir; sığmayacak adet → "en çok N tane"; VPN'siz `vpn` → "VPN'in yok". Panelde Kaçak mal → haritada kamyon ilerler, WhatsApp'takiyle aynı sefer görünür; telefonda yatay taşma yok

216. İki test oyuncusuyla panelden Hayalet ve Antivirüs al. Özelden `.virüs` ile hedefi seç, `.hayalet #kimlik` kullan. Grupta duyuru olmamalı. Hedefin banka ve servet ekranlarını, HTML kaynağını, para çekme engelini ve taramadan önce gizliliği kontrol et. İlk saatte yalnız bir kesinti olmalı. `.tarama` ardından panelden temizle, kalan bakiye görünmeli. Başka bir oyuncudan Kripto-Fidye uygula, Suly al, ödemeyi onayla ve aynı formu tekrar gönder. Yalnız bir ödeme olmalı. Telefon genişliğinde envanter, koruma, aşı seçimi ve operasyon raporunu iki dilde kontrol et.
217. SulyMarket'te virüs, savunma ve istihbarat kartlarının SATIN AL butonlarını eski ürünlerle karşılaştır. Telefonda yatay taşma olmamalı. SATIN AL düğmesine tek tıklamayla onay penceresi açılmadan bir ürün gelmeli. Siber Savaş ve fidye ekranlarında Suly simgesi 🟠 olmalı.
218. Siber Savaş envanterindeki KULLAN düğmelerini SulyMarket kartlarıyla, Tara ve fidye düğmelerini Hesabım ve Banka işlem düğmeleriyle karşılaştır. Telefonda uzun hedef isimleri kartı taşırmamalı. Antivirüs onayını iptal edince ürün kalmalı.
219. Telefonda (320 ve 375 px) Coin borsası, Coin Market, Hesabım, Emlak, SulyMarket ve Siber Savaş → yatay taşma yok; kentilyonluk tutar binlik ayırıcıdan bölünür, `XP` sayının yanında, okunuş altında; Emlak düğmesi `≈ 3 Sek XP` gibi kısa yazar
220. `.nft` → galeri 181 kutu; `.nft 106` → Truva Atı (Destansı), `.nft 111` → CrowdStrike Şahini, altında CRWD; panelde SulyMarket'te 106-125 kendi görseliyle görünür
221. `.nft 129` → 8-Bit Kral (İlahi), `.nft 142` → Intel Çip Böceği, altında INTC; panelde SulyMarket'te 126-145 kendi piksel görseliyle görünür
222. Panelde Sisli Liman'ı bir bilgisayar ve bir telefondan, 5+ hesapla aç: iskelede karakterler nefes alır, kendi karakterin önde ve yıldızlı. Gece hedef karaktere dokun: halkası kırmızı olur, ikinci dokunuş geri alır, takım arkadaşı aynı çizgiyi görür, başkası görmez. Gündüz yazılan mesaj karakterin üstünde balon olur, öteki cihazda 1-2 sn içinde görünür. Çoğunluk birine oy verince kürsüye çıkar, yalnızca o konuşur; Asılsın/Bırakılsın oylaması sonucu duyurur. Kaptan açıklayınca rolü herkese görünür. Telefonda yatay taşma yok, hareketi azalt açıkken animasyon durur
223. İki ortak grubu olan üç kişi panelde farklı grup seçip Sisli Liman'ı açar, biri masa kurar → ötekilerde 1-2 sn içinde aynı lobi çıkar, kumarhane lobisindeki afiş "açık masa var" yazar; kuran öteki grubuna geçince yine aynı masada ve Başlat düğmesi onda; ortak grubu olmayan üye masayı görmez
224. `.nft 146` → Van Kedisi (Efsane), `.nft 160` → Nazar Boncuğu (İlahi), `.nft 153` → altında COIN; panelde SulyMarket'te 146-175 kendi piksel görseliyle görünür
225. `.nft 176` → Krom Kedi, 3D görsel, "Hologram" yazar; `.nft` ve paneldeki galeri 181 kutu, 176-180 yeşil kenarlı; panelde T9 ve T10 kasa içeriğinde Hologram NFT
226. `.nft 181` → ressam robot GIF gibi oynar, kamera tablonun içine girer ve döngü takılmadan başa bağlanır, altında notu; panelde SulyMarket'te de hareketli; `.nft al 181` durağan kart gönderir
227. `.roket 5m` → "ROKET TURU AÇILDI", 60 sn geri sayım; başkası `.roket 5m 2` ile, üçüncüsü panelde Kumarhane › Roket'ten biner → panelde üçü de Yolcular'da. Kalkınca bot "Kalktı!" yazar, panelde sayı yükselir; `.roket çek` → o anki çarpan, panelde paraşüt; panelde ÇEK → yazan tutara yakın XP gelir; 2x'e varınca hedefli kendiliğinden çekilir. Patlayınca gruba tek sonuç mesajı, kimse etiketlenmez, çekmeyen "yandı"; sonra `.roket çek` → "Geç kaldın". Açan `.roket kaldır` → 5 sn'ye iner, başkası yazınca reddedilir. Uçarken botu ya da paneli yeniden başlat → biletler kaybolmaz. Panelde art arda üç tur → grupta 10 dk'da bir duyuru. Telefonda yatay taşma yok
228. EMP al, panelde Siber Savaş › Envanter'de EMP kartından hedef seçip KULLAN → duvarı olan hedefte "güvenlik duvarı yandı", EMP bir azalır; duvarı olmayanda "EMP harcanmadı"
229. `.tombala 1000 2` → masa açılır, kartların yazılır; başkası `.tombala katıl`, üçüncüsü panelde Tombala'dan oturur → üçü aynı masada. 90 sn sonra (açan `.tombala başlat` derse 5 sn) panelde top düşer, kartlar işaretlenir; grupta yalnızca başlangıç, ara liste, çinkolar ve sonuç mesajı. Ödüllerin toplamı havuza eşit. Kimse katılmazsa para iade edilir
230. `.bom 1000`, iki kişi daha katılır → başlayınca bot bombayı tutanı etiketler; tutan `.bom at @kişi` → 💨 tepkisi, panelde bomba uçar; atana geri atınca reddedilir. Panelde yeşil halkalı kişiye dokunmak atar. Patlayınca tutan her şeyini kaybeder, sonuç tuttukları süreyi yazar, yeni masa formu çıkar
231. `.barbut 100` → atışlar ve sonuç; `.barbut 5 coin` coinle; panelde zarlar yuvarlanır, sonuç zarlar durunca çıkar
232. `.penaltı 100` → `sol`/`orta`/`sağ` yanıtı, golde çarpan artar, `çek` öder, kurtarışta bahis yanar; panelde top ve kaleci oynar, coinle de oynanır. Telefonda dört oyunda da yatay taşma yok
233. Botu hiç kullanılmamış bir gruba ekle: `.günlük` 30-50 XP, `.quiz` 30-50 XP, `.coinmarket` 1 coin = 200 XP, `.market` fiyatları yüzlerce ya da birkaç bin XP; reborn sonrası "Ekonomi 2. seviyeye çıktı", 1 coin = 2.000 XP. Eski grupta ödüller güncellemeden önceki gibi
234. `.başla` → beş adım, yapılanlar ✅, sıradaki 👉; `.günlük` alıp yine yaz → ilk adım ✅; özel sohbette → "yalnızca grup içinde"
235. Panelde Kasalar → 2'den çok açılabilir kasası olan tier'de HEPSİNİ AÇ → tek kartta ödüller, sayılar düşer; BÜTÜN KASALARI AÇ bütün tier'leri açar
