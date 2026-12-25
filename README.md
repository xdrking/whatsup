# wp-bot

🇬🇧 English: [README.en.md](README.en.md)

Tek bir arkadaş grubunda kullanılan, kişisel ve eğlence amaçlı bir WhatsApp botu.
[Baileys](https://github.com/WhiskeySockets/Baileys) ile WhatsApp Web protokolüne
bağlanır; sticker yapar, metni sese çevirir, istatistik tutar ve grup oyunları oynatır.

Ticari değildir. Toplu mesaj, spam ya da numara toplama yapmaz — bot yalnızca kendisine
yazılan komutlara yanıt verir, kendiliğinden mesaj başlatmaz.

## Gereksinimler

| Gereksinim | Not |
|---|---|
| Node.js 20+ (22 önerilir) | `package.json` → `"type": "module"`, ESM |
| `ffmpeg` | **Sistem paketi**, npm paketi değil. Yoksa `.sticker`'ın video/GIF kolu, `.tts` ve `.efekt` çalışmaz |
| `DejaVu Sans` + renkli emoji fontu | `.sticker`'ın metin (alıntı kartı) kolu için |
| WhatsApp hesabı olan bir telefon | QR okutmak için |

Kurulum (Debian/Ubuntu):

```bash
sudo apt install ffmpeg fonts-dejavu fonts-noto-color-emoji
```

Doğrulama:

```bash
ffmpeg -version
fc-list | grep -i dejavu
```

`better-sqlite3` ve `sharp` derlenmiş modüller getirir; `npm install` sırasında
platformunuza uygun hazır ikili indirilir, normalde ek bir derleyiciye gerek yoktur.

## Kurulum

```bash
git clone https://github.com/xdrking/whatsup.git
cd whatsup
npm install
cp .env.example .env
```

Ardından `.env` dosyasını doldurun:

```ini
# Ülke koduyla, + ve boşluk olmadan. Örnek: 905551112233
OWNER_NUMBER=905551112233
OWNER_LID=

# Botun dili: tr (varsayılan) ya da en
BOT_DIL=tr

# Komut ön eki
PREFIX=.

# Sticker paketinde ve yardım metninde görünen ad
BOT_NAME=wp-bot

# Oyun zaman aşımı (ms). Boş bırakılırsa .kelime/.kimim 1 saat, .quiz 10 dk,
# .düello 2 dk. Daha kısa bir değer verilirse tüm oyunlar için o geçerli olur.
OYUN_TIMEOUT_MS=

# trace | debug | info | warn | error | silent
LOG_LEVEL=info

# Web paneli şifresinin özeti; elle yazılmaz, `npm run panel:sifre` üretir
PANEL_SIFRE_HASH=

# Panelin dinlediği yerel port. Boş bırakılırsa 8787
PANEL_PORT=
```

`OWNER_NUMBER` bot sahibini tanımlar: `ownerOnly` komutlarını yalnızca o çalıştırır,
bekleme süresine takılmaz ve her grupta `.oyunbitir`, `.sus`, `.konuş` yetkisi vardır
(grup admini olmasa bile). Boş bırakılabilir; o zaman bu yetkiler kimsede olmaz,
grup adminlerinin yetkileri yine çalışır.

`OWNER_LID` isteğe bağlıdır. WhatsApp bazı hesaplarda özel sohbette numarayı
göstermez, yalnızca `...@lid` kimliği gönderir; o zaman owner komutları sessiz
kalır ve log'a `Yetkisiz komut denemesi` + `sender: "...@lid"` düşer. O değer
(ya da grupta `.id` yazınca "Sen" satırındaki değer) `OWNER_LID`'e yazılır.

### Dil

Bot varsayılan olarak **Türkçe** gelir. İngilizceye geçirmek için `.env` dosyasına şunu yazıp botu
(ve açıksa paneli) yeniden başlatın:

```ini
BOT_DIL=en
```

İngilizce kurulumda komut yanıtları, `.help`, oyun mesajları, eğlence havuzları (`data/en/`) ve oyun
havuzları (`games/en/`) İngilizce gelir; `.kelime` ve `.wordle` kelimeleri TDK yerine İngilizce
sözlükten doğrular. Her komutun İngilizce bir adı vardır (`.bank`, `.rob`, `.job`…), Türkçe adlar
da çalışmaya devam eder: `.banka` ile `.bank` aynı komuttur. Sayılar `1,000,000` biçiminde yazılır,
tutarlar `50 million`, `1.5 billion` diye de okunur. Dil çalışırken değişmez, yalnızca açılışta
okunur. Web paneli (kumarhane, sosyal bölüm, yönetim paneli) ve log satırları da seçilen dilde gelir.

### Yeni kurulumun varsayılanları

| Ayar | Varsayılan | Değiştirmek |
|---|---|---|
| Saatlik banka faizi | %0,5 (kredi %4,5) | `.faizkararı <oran>` |
| `.roastsert` (küfürlü kızartma) | kapalı | yönetim paneli › Gruplar › İçerik |
| Gizli kumar şansı | kapalı | aşağıdaki nota bakın |

Faiz varsayılanı yalnızca yeni gruplara işler: bu sürümden önce kurulmuş grupların faizi %15'te kalır.

<sub>Gizli kumar şansı yalnızca bot sahibi içindir ve kapalı gelir; sahip bota özelden `.şans aç` yazarak açar, `.şans kapat` ile kapatır.</sub>

## Çalıştırma

```bash
npm start      # botu başlat
npm run dev    # dosya değişince otomatik yeniden başlat (node --watch)
npm test       # otomatik testler (WhatsApp bağlantısı gerekmez)
npm run panel        # web panelini başlat (bottan ayrı süreç)
npm run panel:sifre  # panel şifresi üret
```

İlk çalıştırmada terminale bir QR kodu basılır:

1. Telefonda WhatsApp → **Ayarlar → Bağlı cihazlar → Cihaz bağla**
2. Terminaldeki QR'ı okut
3. Bağlantı onayını konsolda gör

Oturum `auth/` klasörüne yazılır. Bot durdurulup tekrar başlatıldığında **QR tekrar
sorulmaz**. Sorulursa oturum düşmüştür; `auth/` klasörünü silip yeniden okutun.

Botu durdurmak: `Ctrl+C`.

### Kullanım

Bot yalnızca **prefix ile başlayan** mesajlara tepki verir. Prefix'siz mesajlar
sessizce yok sayılır (yalnızca istatistik sayaçlarına işlenir).

```
.help            kısa komut menüsü
.help oyun       bir bölümün açıklamalı listesi (medya, eğlence, grup, istatistik, araç, oyun, kumar, ekonomi, toplum)
.help sticker    tek komutun ayrıntısı
.help tümü       bütün komutlar açıklamalarıyla
```

Bazı komutlar bir mesajı **yanıtlayarak** çalışır (`.sticker`, `.al`, `.tts`, `.efekt`),
bazıları etiket alır (`.roast @kişi`, `.düello @kişi`). Etiket alan komutlar
etiket yerine yanıtla da çalışır.

## Komutlar

Aşağıdaki liste `.help` çıktısının özetidir; her komutun alias'ları da vardır
(örneğin `.s` = `.sticker`, `.yardım` = `.help`).

### Medya

| Komut | Yapar |
|---|---|
| `.sticker` | Yanıtlanan görsel/video/GIF'i sticker yapar; düz metni yanıtlarsan sohbet balonu sticker'ı üretir |
| `.al` | Sticker'ı görsele (animasyonluysa videoya) geri çevirir |
| `.tts <metin> \| <dil>` | Metni sesli mesaj olarak gönderir. Örn. `.tts merhaba \| tr` |
| `.efekt <ad>` | Yanıtlanan sese efekt: ters, hızlı, yavaş, incelt, kalın, yankı, robot, telefon, bas |
| `.foto <efekt>` | Yanıtlanan fotoğrafa efekt: sb, sepya, bulanık, keskin, ayna, ters, negatif, piksel |
| `.yaz <metin>` | Metinden kenarlıklı yazı sticker'ı |
| `.seslisticker` | Yanıtlanan sesli videoyu dokununca sesi çalan sticker yapar (video en çok 30 sn, ilk 10 sn alınır) |

### Eğlence

| Komut | Yapar |
|---|---|
| `.saka` | Rastgele şaka |
| `.fal` | Rastgele fal |
| `.haber` | Rastgele parodi haber. `.news` |
| `.kader` | Rastgele kader mesajı |
| `.kim` | "Bu grupta en çok kim..." sorusu |
| `.gününsözü` | Günün sözü — gün boyunca değişmez |
| `.iltifat @kişi` | Hedefe iltifat |
| `.roast @kişi` | Hafif kızartma |
| `.roastsert @kişi` | Ağır kızartma (küfürlü). Varsayılan kapalıdır, yönetim panelinden açılır |
| (otomatik) | `.env`'de `YARATICI_ADI` doluysa, grupta bu ad ya da soyadı geçince bot ❤️ bırakır ve "X benim yaratıcımdır, biat edin" der (grup başına 10 dakikada bir) |
| `.toksik @kişi [dakika]` | Kişinin her mesajına bot toksik emojiyle tepki bırakır (varsayılan 1 saat). Bir mesaja yanıt olarak da yazılır. `.toksik kaldır @kişi`, `.toksik liste` |
| `.ship @a @b` | Uyum yüzdesi — aynı çift için hep aynı sonuç |
| `.zar` | 1-6 zar |
| `.coin` | Yazı tura |
| `.meme` | İnternetten rastgele meme |
| `.anket Soru \| a \| b` | Tek seçimli WhatsApp anketi (2-12 seçenek) |
| `.dc` | Doğruluk mu cesaret mi. `.dc d @kişi`, `.dc c` |
| `.seç a \| b \| c` | Seçeneklerden birini rastgele seçer |
| `.hesap <ifade>` | Dört işlem, üs, mod, parantez. Örn. `.hesap (12+3)*4` |
| `.hava <şehir>` | Anlık hava durumu (Open-Meteo) |
| `.deprem` | AFAD'a göre son depremler. `.deprem 4` → son 7 günün 4+ depremleri |
| `.döviz` | Dolar/euro/sterlin TL karşılığı. `.döviz 100 dolar` |
| `.namaz <şehir>` | Bugünkü namaz vakitleri (Diyanet hesabı) |
| `.8top <soru>` | Sihirli 8 top evet/hayır cevabı |
| `.burç <burç>` | Günlük burç yorumu, gün boyu aynı |

### Grup

| Komut | Yapar |
|---|---|
| `.grup` | Grup adı, ID, üye/admin sayısı, oluşturulma tarihi |
| `.admin` | Adminleri etiketleyerek listeler |
| `.üyeler` | Üye listesi (etiketlemeden) |
| `.say` | Üye sayısı |
| `.etiket` | Herkesi etiketler. `.etiket 3` → rastgele 3 kişi |
| `.kimvar` | Son bir saatte yazanlar (**online listesi değildir**) |
| `.son` | En son yazan kişi |
| `.pp` | Profil fotoğrafı |
| `.id` | JID bilgisi |
| `.ping` | Botun ayakta olduğunu ve gecikmeyi gösterir |
| `.sus` / `.konuş` | Botu bu grupta susturur / açar (yalnızca admin veya owner) |
| `.sustur @kişi [dakika]` | Üyenin mesajlarını bot siler, `.sustur kaldır @kişi` açar, `.sustur liste` gösterir. Yalnızca admin; bot da admin olmalı |
| `.paylaş [not]` | Yanıtlanan fotoğrafı, sticker'ı ya da metni paneldeki grup akışına gönderir |

Grup komutları özel sohbette çalışmaz, kısa bir uyarıyla döner.

### İstatistik

| Komut | Yapar |
|---|---|
| `.stats` | Mesaj/sticker/ses sayıları ve en aktif saat |
| `.profil` | Ad, level, XP |
| `.top` | Sohbetteki XP sıralaması. `.top 5` |
| `.başla` | Yeni üye rehberi: 5 adım ve hangilerini yaptığın |
| `.günlük` | Günde bir kez XP ödülü; üst üste gelirsen seri büyür |
| `.rozet` | Kazanılan rozetler ve sıradakilerin ilerlemesi |
| `.devret @kişi 100` | Kendi XP'nden başkasına devreder (mesajı yanıtlayarak `.devret 100` da olur) |
| `.devret @a @b 50` | **Yalnızca owner.** a'nın XP'sinden b'ye aktarır; owner'ın kendi XP'si değişmez. `.help`'te görünmez |
| `.faizkararı 0,25` | **Yalnızca owner.** Grubun saatlik banka faizini belirler (0-50, en çok 2 ondalık), kredi 4 puan üstünde kalır. Mesaj günlük karşılığını da yazar (%0,25 saatlik ≈ günde %6). Birikmiş faiz eski orandan işlenir |
| `.teşvik 5000000` | **Yalnızca owner.** Kasadan son 7 günde yazan üyelere eşit dağıtır, bot hariç. Eksi cüzdana giden pay önce eksiyi kapatır |
| `.haciz @kişi ev` | **Yalnızca owner.** Kişinin bir mülkünü alır, değeri kasaya girer |
| `.haciz @kişi 2000` | **Yalnızca owner.** Önce bankadan, yetmezse cüzdandan alıp botun bankasına aktarır. Onlar da yetmezse kalanı cüzdana eksi yazar, eksi kısım kasaya girmez. `hepsi` ve `yarısı` banka hesabına göredir. Kesinti yoktur, kredi borcundan düşmez. Sonuç grupta yazılır |
| `.xpver <grup id> <numara ya da @lid id> <miktar>` | **Yalnızca owner, yalnızca özelden.** Gruptaki kişiye XP verir/alır (`-50`); grupta yazılırsa yok sayılır. Grup id'si ve kişinin id'si grupta `.id @kişi` ile öğrenilir (`Sohbet` ve `Hedef` satırları) |
| `.coinver <grup id> <numara ya da @lid id> <adet>` | **Yalnızca owner, yalnızca özelden.** `.xpver` gibi, coin verir/alır (`-2`); bakiye sıfırın altına inmez, grupta yazılırsa yok sayılır |
| `.yonetim kod [moderatör\|yönetici] [ad]` | **Yalnızca owner, yalnızca özelden.** Yönetim paneline (`/yonetim`) tek kullanımlık, 10 dakikalık giriş kodu verir. Argümansız kod sahibindir; `.yonetim kod moderatör Ali` Ali için kod üretir, kodu sen iletirsin. `.yonetim liste` panele girebilenleri, `.yonetim kapat Ali` erişimi kapatır |
| `.reborn <grup id>` → `.reborn onay <grup id>` | **Yalnızca owner, yalnızca özelden.** İlki önizler, ikincisi grupta herkesi etiketleyip ekonomiyi sıfırlama oylaması açar (10 dk, evet fazlaysa uygulanır). `.reborn iptal <grup id>` oylamayı kapatır. Ayrıntı: özelden `.help reborn` |

Sayaçlar sohbet başına ayrı tutulur ve `data/stats.db` içinde kalıcıdır.
XP: mesaj +1, sticker +2, ses +2 (spam'e karşı cooldown'lu), `.günlük` taban 100-250 (seri 7. günde
tavana ulaşır; yeni grupta 41-50 XP eder, reborn geldikçe büyür). Oyun ve görev ödülleri kendi başlıklarındadır. Level = `floor(sqrt(xp / 50))`.

**Mesaj içeriği hiçbir yerde saklanmaz** — yalnızca sayaçlar.

### Oyunlar

**Yeni grup küçük rakamlarla başlar:** hiç reborn görmemiş grupta oyun, görev ve günlük ödülleri 30-50 XP, 1 coin 200 XP'dir. Her reborn ekonomiyi bir seviye büyütür, 4. reborn'dan sonra bu belgedeki büyük tutarlar geçerli olur:

| Reborn | En düşük coin kuru | `.quiz` ödülü (kur en düşükken) |
|---|---|---|
| 0 | 200 XP | 35 XP |
| 1 | 2.000 XP | 304 XP |
| 2 | 20.000 XP | 3.040 XP |
| 3 | 200.000 XP | 30.400 XP |
| 4 ve üstü | 1.000.000 XP | 152.000 XP |

Bu özellikten önce büyümüş ya da reborn görmüş gruplar son seviyede kalır. Başlangıç seviyesi `.env`'deki `YENI_GRUP_SEVIYE` ile değişir.

İlk reborn'dan sonra oyun ödülleri coin kuruyla büyür ama yavaş: tablodaki sayı tabandır, son seviyede kur 2.300.000 iken 50 taban 230.000 XP eder, kur 4 katına çıkınca ödül 2 katına çıkar (kur 9.200.000 iken 460.000 XP). Oyun başlarken güncel ödül yazılır.

| Komut | Yapar | XP | Süre |
|---|---|---|---|
| `.kelime` | Türkçe kelime zinciri. Kelimeler TDK'de doğrulanır | kelime başına +30 | son kelimeden 1 saat |
| `.kimim` | Karakter tahmini; her 3 yanlışta yeni ipucu | +100 | 1 saat |
| `.quiz` | 4 şıklı bilgi sorusu; herkesin tek hakkı var, ilk bilen kazanır | +50 | 10 dk |
| `.düello @kişi` | İki kişilik hızlı matematik düellosu; ilk doğru cevap kazanır | +50 | 2 dk |
| `.emoji` | Emojilerden film/dizi/şarkı tahmini; her 3 yanlışta ipucu | +50 | 10 dk |
| `.adamasmaca` | Grupça adam asmaca: harf ya da kelimenin tamamı yazılır, 6 yanlışta adam asılır | +50 | son tahminden 10 dk |
| `.tahmin` | Botun tuttuğu 1-100 arası sayıyı bul | +50 | son tahminden 10 dk |
| `.karışık` | Harfleri karışmış kelimeyi bul | +50 | 5 dk |
| `.sayıoyunu` | 5 sayıyla hedefe ulaşan işlemi yaz | +100 | 5 dk |
| `.tabu` | Yazan kişi anlatıcı olur, kelime ve yasaklı sözcükler ona özelden gelir. İpucu ve tahminler tabu mesajına yanıt olarak yazılır, yasaklı sözcük oyunu bitirir | bilen +40, anlatan +20 | 3 dk |
| `.wordle kelime` | Günün 5 harfli kelimesini grupça bul: tek ortak tahta, 🟩🟨⬛ ile ipucu, ilk bilen kazanır ve kelime o gün kapanır. Kişi başı 3 hak | grup 1 tahminde bulursa +100 … 6+ tahminde +30 | gün boyu |
| `.vampir` | Vampir köylü, 4-16 kişi: roller özelden gelir, gece eylemleri bota özelden yazılır, gündüz grupta oylanır | kazanan takıma | gece 2 dk, gündüz 3 dk |

`.oyunbitir` aktif oyunu kapatır (başlatan kişi, grup admini veya owner).

`.wordle` yanıtla değil komutla oynanır ve oyun yuvasını tutmaz: başka oyun açıkken de oynanır. Sözlükte olmayan kelime hak yakmaz.

Çark ve market bonusları bu ödüllerin üstüne işler: 10 kat bonusu olan kişi ödülün 10 katını alır.

Oyun cevapları prefix taşımaz: botun **en son** oyun mesajını **yanıtlayarak**
yazılır. Başka bir mesaja verilen yanıtlar ya da yanıtsız mesajlar yok sayılır.
Bir grupta aynı anda tek oyun çalışır. Durum yalnızca bellektedir: bot yeniden başlarsa yarım oyunlar düşer.

### Kumar (XP ile)

Gerçek para yok; basılan ve kazanılan yalnızca XP'dir. Kaybeden seviye de kaybedebilir.
Kumar için cüzdanda en az 500 XP olmalıdır, `.vs`'te iki oyuncuda da. Bankadaki XP sayılmaz.
Miktar sayı, `hepsi` ya da `yarısı` olabilir, en az 10 XP. Her komut 5 sn beklemelidir.

| Komut | Yapar |
|---|---|
| `.bahis 100 tura` | Yazı-tura; bilirsen bahis ikiye katlanır |
| `.slot 50` | Üç makaralı slot; üçlü 3x-50x (💎 50x), ikili 1.5x |
| `.rulet 100 kırmızı` | Avrupa ruleti; renk ve tek/çift 2x, sayı (`.rulet 20 17`) 36x |
| `.kazı 50` | Kazı kazan; 3 aynı sembol 1x-50x |
| `.blackjack 100` | Krupiyeye karşı 21; mesaja `kart` ya da `dur`. Kazanç 2x, blackjack 2.5x |
| `.mayın 100` | 12 kutuda 3 mayın; her kutu çarpanı artırır, `çek` ile kazancı alırsın |
| `.plinko 100 yüksek` | Top 8 sıra çividen düşer; risk `düşük` (0.6x-5x), `orta` (0.4x-13x), `yüksek` (0.2x-29x) |
| `.roket 5m` | Grubun ortak canlı roketi: 60 sn içinde herkes WhatsApp'tan ya da panelden biner, uçarken `.roket çek` yazan o anki çarpanı alır. `.roket 5m 2.5` kendiliğinden çeker |
| `.crash 100 2.5` | Roket hedef çarpana varmadan patlamazsa hedefin katını alırsın (1.01x-1000x) |
| `.tombala 1000 2` | Grubun ortak tombalası: 2 kart alırsın, ötekiler 90 sn içinde WhatsApp'tan ya da panelden `.tombala katıl` der. 1. çinko, 2. çinko ve tombala havuzu bölüşür |
| `.bom 1000` | Sıcak bomba: elindeyken payın büyür, `.bom at @kişi` ile atarsın. Elinde patlayan her şeyini kaybeder |
| `.barbut 100` | İki zar: 3-3, 5-5, 6-6, 6-5 kazandırır, 1-1, 2-2, 4-4, 1-2 yakar |
| `.penaltı 100` | Köşeni seç, kaleciyi geç; her golde çarpan büyür, istediğin an `çek` |
| `.hilo 100` | Sıradaki kart `yüksek` mi `düşük` mü; bildikçe çarpan katlanır, `geç` kartı değiştirir, `çek` kazancı alır |
| `.kule 100 zor` | Ejderha kulesi: 8 kat, her katta yumurtayı bul. `kolay` / `orta` / `zor`, tepe 9.58x / 24.6x / 245.76x |
| `.yarış 100 3` | At yarışı: ilk bahis yarışı açar, 60 sn içinde herkes katılabilir. Oranlar 2.74x-12x |
| `.vs @kişi 100` | İki kişilik bahis; rakip `kabul` yazarsa yazı-tura, kazanan rakibinkini alır |
| `.piyango 50` | Ortak havuza XP yatırır, şans yatırılan XP oranındadır. Yalnız `.piyango` havuzu gösterir |
| `.çekiliş` | Piyangoyu çeker, havuzun tamamı kazananın olur (grup admini veya owner) |
| `.kumartop` | Kumarda en çok kazananlar ve kaybedenler |
| `.poker 10000` | Texas Hold'em masası (2-8 kişi): `katıl`, `başla`; kartlar özelden, hamleler masa mesajına yanıt (`pas`, `gör`, `artır 500`, `hepsi`, `çekil`, `kalk`). Para oyuncular arasındadır |
| `.kumarkarnem` | Kendi kumar geçmişin: oyun oyun net sonuç, en büyük vurgun, kasaya kaptırılan |

Bota karşı oynanan kumarda kaybedilen XP, banka kesintisi, servet vergisi ve borsa komisyonu QR ile bağlı numaranın hesabına gider. `.vs` ve `.piyango` hariçtir, oradaki kayıp diğer oyuncuya geçer. Bakiye yalnızca `.top`'ta görünür.

#### Kazanma şansları

"Geri dönüş" uzun vadede basılan her 100 XP'nin kaç XP olarak geri geldiğidir; 100'ün altındaki kısım kasanın payıdır. Oranlar koddaki sabitlerden hesaplanmıştır (`lib/kumar.js`, `games/`), oyunlar değişirse bu tablo da güncellenmelidir.

| Oyun | Kazanma şansı | Ödeme | Geri dönüş |
|---|---|---|---|
| `.bahis` | %50 | 2x | %100 |
| `.rulet` renk / tek-çift | %48,6 (18/37, sıfır kaybettirir) | 2x | %97,3 |
| `.rulet` sayı | %2,7 (1/37) | 36x | %97,3 |
| `.slot` | %54,1 (ikili %48,8, üçlü %5,3) | ikili 1,5x, üçlü 3x-50x | %96,4 |
| `.kazı` | %37,6 | 1x-50x | %95 |
| `.plinko` | kutuya göre (aşağıda) | düşük 0,6x-5x, orta 0,4x-13x, yüksek 0,2x-29x | %96,3 / %96,7 / %96,9 |
| `.roket` | `.crash` ile aynı | çektiğin an | %96 |
| `.crash` | hedefe göre: 0,96 ÷ hedef (2x %48, 10x %9,6, 100x %0,96) | hedef | %96 |
| `.barbut` | %50 | 1,35x, 2x, 3x | %97 |
| `.penaltı` | gol başına %67 | 1 gol 1,44x … 10 gol 55x | %96 |
| `.blackjack` | ~%44 kazanç, ~%8,5 beraberlik (iyi oyunla) | 2x, blackjack 2,5x | ~%98 (iyi oyunla) |
| `.mayın` | her kutu açtıkça düşer (aşağıda) | 1,28x-211,2x | %96 |
| `.kule` | katta kolay %75, orta %66,7, zor %50 | tepe 9,58x / 24,6x / 245,76x | %96 |
| `.hilo` | karta göre: kart ÷ 13 (düşük) ya da (14 − kart) ÷ 13 (yüksek), eşit kart tutar | her tahmin 0,97 ÷ şans, en çok 1000x | %97 (her tahmin) |
| `.yarış` | atın şansı (aşağıda) | 2,74x-12x | %96 |
| `.vs` | %50 | rakibin bahsi | %100, kasa yok |
| `.piyango` | yatırdığın ÷ havuz | havuzun tamamı | %100, kasa yok |

**Blackjack:** tek deste, her elde yeniden karılır, krupiye 17'de durur. Bölme ve ikiye katlama yok. Oran 2 milyon elin "13-16'da krupiyenin açık kartı 2-6 ise dur, yoksa çek" stratejisiyle benzetiminden çıktı; rastgele oynayan daha az alır.

**Mayın** (12 kutu, 3 mayın): çarpan kaçıncı kutuda çekersen ona göredir.

| Açılan kutu | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|---|
| O kutuya varma şansı | %75 | %54,5 | %38,2 | %25,5 | %15,9 | %9,1 | %4,5 | %1,8 | %0,45 |
| Çarpan | 1,28x | 1,76x | 2,51x | 3,77x | 6,03x | 10,56x | 21,12x | 52,8x | 211,2x |

**Kule** (8 kat): tepeye çıkma şansı kolay %10, orta %3,9, zor %0,39.

**Plinko** (8 sıra): top kutulara 1-8-28-56-70-56-28-8-1 / 256 oranında düşer, yani kenar kutular %0,39, orta kutu %27,3'tür. Üç riskte de 1x'in üstünde ödeyen kutuya düşme şansı %28,9'dur.

**Yarış:**

| At | Kazanma şansı | Oran |
|---|---|---|
| Gülbatur | %35 | 2,74x |
| Karayel | %25 | 3,84x |
| Şimşek | %20 | 4,8x |
| Tosun | %12 | 8x |
| Kara Kartal | %8 | 12x |

Bota karşı oyunlarda bir günde kazanılabilecek net XP, piyasanın yarısıyla sınırlıdır; dolunca kumar gece yarısına kadar kapanır (`.kumaraf` açar).

### Görev, market, soygun

| Komut | Yapar |
|---|---|
| `.görev` | Günün 3 görevini gösterir, bitenlerin XP'sini verir (ödül bu komutla alınır) |
| `.market` | Ürünleri listeler; `.market al 1` satın alır |
| `.soygun @kişi` | %40 şansla kurbanın XP'sinin %10'unu çalar; yakalanan kendi %10'unu kurbana öder |
| `.soygun herkes` | Coinle alınan hakla gruptaki herkesi tek tek soymayı dener |

Her gün aşağıdaki görevlerden 3'ü çıkar, gruptaki herkese aynıdır. Ödüller oyun ödülleri gibi kurla büyür, tablo kur 2.300.000 iken geçerlidir. Günde 1.104.000-1.702.000 XP eder:

| Görev | Ödül |
|---|---|
| 20 mesaj yaz | 368.000 XP |
| Oyunlardan 3 kez XP kazan | 690.000 XP |
| 5 kez kumar oyna | 552.000 XP |
| Çarkı çevir | 276.000 XP |
| 1 soygun dene | 460.000 XP |

**Market fiyatları coin kuruna bağlıdır:** aşağıdaki fiyatlar kur 2.300.000 XP iken geçerlidir, kur artınca aynı oranda artar, düşünce düşer. Key'lerin XP ödülleri ve vitrin de aynı orandadır. `.market` güncel fiyatı yazar.

Market: 24 saatlik soygun kalkanı 5.000.000 XP, 1 saat 3 kat XP 6.000.000, 1 saat 5 kat XP 12.000.000, vitrindeki 10 kat XP 25.000.000, unvanlar 2.300.000 / 11.500.000 / 57.500.000 XP.
Unvan `.profil`'de görünür. Soygun günde 2 deneme; soyulan kişiye 6 saat dokunulamaz.

Random key'ler de `.market al <numara>` ile açılır, içinden rastgele ödül çıkar:

| Key | Fiyat | Boş | XP | Diğer ödüller |
|---|---|---|---|---|
| 🥉 Bronz | 1.000.000 | %20 | 400.000-5.000.000 | çark hakkı, soygun hakkı, 6 saat kalkan |
| 🥈 Gümüş | 2.000.000 | %13 | 1.000.000-10.000.000 | çark hakkı, soygun hakkı, 6 saat kalkan |
| 🥇 Altın | 5.000.000 | %12 | 2.000.000-20.000.000 | 3 kat XP, çark hakkı, soygun hakkı, 12 saat kalkan |
| 💠 Platin | 10.000.000 | %7 | 5.000.000-50.000.000 | 3 ve 5 kat XP, 24 saat kalkan, 🍀 Şanslı unvanı |
| 💎 Elmas | 15.000.000 | %6 | 5.000.000-50.000.000 | 5 ve 10 kat XP, 48 saat kalkan, 🗝️ Key Avcısı unvanı |
| 🐉 Efsane | 20.000.000 | %5 | 10.000.000-200.000.000 | 5 ve 10 kat XP, 48 saat kalkan, 🐉 Efsane unvanı |

Marketin son satırı haftanın vitrinidir: ürün her pazartesi değişir, stoğu sınırlıdır, kişi başı haftada bir alınır.
10 kat XP, 7 gün kalkan, 3 çark hakkı, 3 soygun hakkı ya da nadir kart çıkabilir.

Hepsinden `.kart` da çıkar. Unvan çıktığında zaten unvanın varsa unvanın değişmez, yerine key fiyatı kadar XP gelir.
Soygun hakkı o gün için geçerlidir; çark hakkı 24 saatlik pencereye eklenir.

### Ödül avı

`.ödül @kişi 500` birinin başına XP koyar, onu ilk başarıyla soyan ödülü de alır. Yalnız `.ödül` aranan listesini gösterir.
En az 50 XP, koyarken %10'u kesilir. Aynı kişiye koyulan ödüller birikir.

### Banka ve servet vergisi

| Komut | Yapar |
|---|---|
| `.banka` | Hesabı ve cüzdanı gösterir, biriken faizi işler |
| `.banka yatır 500` | XP'yi hesaba koyar; `hepsi` ve `yarısı` da olur |
| `.banka çek 500` | Hesaptan çeker, %5'i kesilir |
| `.vergitop` | En çok vergi ödeyen 10 kişiyi listeler |
| `.vergikaçır` | Bir sonraki vergiyi kaçırmayı dener: %60 hiç ödemez, yakalanırsa 3 kat ceza ve 2 saat hapis |

Bankadaki XP soyulamaz, her saat tüm bakiyeye bileşik faiz alır: yeni kurulumda %0,5 (günde yaklaşık %12,7), oranı başkan ya da owner `.faizkararı` ile değiştirir. Faiz saat başlarında işler, yeni yatırılan para tam bir saat durmadan faiz almaz. Bakiye en çok 1 kentilyon XP olabilir. Faiz `.banka` yazınca işlenir, en çok 7 günlük birikir.
Bankadaki XP seviyeye ve `.top`'a sayılmaz, `.profil`'de ayrı görünür.
Servet vergisi artan oranlıdır: cüzdan ve banka birlikte sayılır, kişinin o günkü ilk mesajında kesilir ve botun hesabına gider. Önce cüzdandan, yetmezse bankadan alınır. Dilimler coin kuruna bağlıdır, enflasyonda büyür. Her dilim yalnızca kendi aralığından alınır:

| Servet (kur cinsinden) | Kur 1.000.000 iken | Günlük vergi |
|---|---|---|
| 1 coine kadar | 1M XP | yok |
| 1-5 coin | 1M-5M XP | %2 |
| 5-20 coin | 5M-20M XP | %5 |
| 20-100 coin | 20M-100M XP | %10 |
| 100 coin üstü | 100M XP üstü | %20 |

Örnek: 12M XP servet 430.000 XP vergi öder. Coin ve mülk vergilenmez, bot muaftır.

Yatırılan paranın hiç dokunulmazsa ne kadar olacağı (çekim kesintisi öncesi, XP):

| Yatırılan | 1 saat | 6 saat | 12 saat | 1 gün | 2 gün | 3 gün | 7 gün |
|---|---|---|---|---|---|---|---|
| 100 | 115 | 231 | 535 | 2.862 | 81.940 | 2,3 milyon | 1,6 trilyon |
| 1.000 | 1.150 | 2.313 | 5.350 | 28.625 | 819.400 | 23,5 milyon | 15,7 trilyon |
| 10.000 | 11.500 | 23.130 | 53.502 | 286.251 | 8,2 milyon | 234,6 milyon | 157,5 trilyon |
| 100.000 | 115.000 | 231.306 | 535.025 | 2,9 milyon | 81,9 milyon | 2,3 milyar | 1 katrilyon (tavan) |

Süre, faiz alınan saat başı sayısıdır. Yatırdıktan sonraki ilk saat başı sayılmaz.

Örnek: 14:20'de 1.000 XP yatırılır. 15:00'te faiz işlemez, 16:00'da hesap 1.150 olur, ertesi gün 15:00'te 28.625 olur.
`.banka çek hepsi` yazılırsa 1.432 XP kesilir, cüzdana 27.193 XP gelir.

`.banka` en az haftada bir yazılmalı: 7 günden uzun süren boşlukta fazla günler faiz almaz.

### Kredi ve eksi bakiye

Altı bankadan faizli XP çekilir: Ziraat Bankası, Garanti BBVA, TEB, İş Bankası, Akbank, Yapı Kredi. Hepsi merkez hazineye (botun kasası) bağlıdır, kredi oradan çıkar, ödemeler oraya döner. Ödenmeyen borç cüzdanı eksiye düşürür.

| Komut | Yapar |
|---|---|
| `.kredi` | Borcu, bütün bankaların ürünlerini (limit, faiz, vade aralığı, tahsis ücreti) gösterir |
| `.kredi teb` | Yalnızca o bankanın ürünleri |
| `.kredi hesapla 5 10m 6` | 5 numaralı üründen 10 milyon, 6 saat vadeyle çekilse ücreti ve vadedeki borcu yazar, bir şey çekmez |
| `.kredi çek 5 10m 6` | 5 numaralı üründen 10 milyon çeker, vade 6 saat. Vade yazılmazsa ürünün en uzunu, `max` limitin tamamı |
| `.kredi öde 500` | Cüzdandan borç öder; `hepsi` ve `yarısı` da olur |
| `.iflas` | Eksi cüzdanı sıfırlar, karşılığında yasak alınır |

Panelde **Banka** sayfası her ürünü ayrı kartta gösterir: limit, faiz, vade, ücret, limitin tamamı çekilirse vadedeki borç tablosu ve vade seçmeli kredi formu. Açık kredide bankası, çekilen tutar, şu anki borç ve hiç ödenmezse vadedeki borç yazar.

#### Ürünler

| No | Banka | Kredi | Limit | Faiz (banka +) | Vade | Tahsis ücreti |
|---|---|---|---|---|---|---|
| 1 | Ziraat | Esnaf Kredisi | taban × 2 | +2 | 4-12 saat | %1 |
| 2 | Ziraat | Çiftçi Destek | taban × 1 | +1,5 | 6-12 saat | %0,5 |
| 3 | Garanti BBVA | Bonus İhtiyaç | taban × 5 | +4 | 1-12 saat | %2 |
| 4 | Garanti BBVA | Hızlı Nakit | taban × 3 | +5 | 1-4 saat | yok |
| 5 | TEB | Mega Kredi | taban × 20 | +7 | 2-12 saat | %3 |
| 6 | TEB | Girişimci | taban × 10 | +5,5 | 3-10 saat | %2 |
| 7 | İş Bankası | Maxi İhtiyaç | taban × 8 | +4,5 | 2-12 saat | %1,5 |
| 8 | İş Bankası | Bireysel Paket | taban × 4 | +3 | 3-8 saat | %1 |
| 9 | Akbank | Anında Kredi | taban × 6 | +6 | 1-3 saat | yok |
| 10 | Akbank | Axess Nakit | taban × 12 | +6,5 | 1-6 saat | %1 |
| 11 | Yapı Kredi | World Kredi | taban × 7 | +4 | 2-12 saat | yok |
| 12 | Yapı Kredi | Vadeli Avantaj | taban × 15 | +5 | 6-12 saat | yok |

#### Kurallar

| Konu | Değer |
|---|---|
| Taban limit | Anlık coin kurunun %5'i, en az 50.000 XP. Kur piyasadaki paranın yüzde biri olduğu için limit enflasyonla birlikte büyür |
| Limit | Ürünün katı × taban limit, ama tek kredi hazinenin yarısını geçemez |
| Faiz | Saatlik bileşik, her saat başında işler. Banka faizinin ürüne göre 1,5-7 puan üstündedir, `.faizkararı` değişince birlikte değişir |
| Vade | Kullanıcı seçer, 1-12 saat (her ürünün kendi aralığı). Sonrasında faiz durur, borç tahsil edilir |
| Tahsis ücreti | Peşin kesilir, hazinede kalır: 10.000 çekilirse %3'te eline 9.700 geçer, borç 10.000'dir |
| Aynı anda | Tek kredi |
| Erken ödeme | Serbest, cezası yok, kalan borca faiz işlemeye devam eder |

Kasa, botun bankası ve cüzdanıdır. Kredi önce cüzdandan, yetmezse bankadan çıkar, ödemeler hep botun bankasına gider. Kasada 90.000 XP varsa tek seferde en çok 45.000 XP çekilir, fazlası istenirse bot sınırı yazar.

Kredi faizi hep bankanınkinden yüksektir, bu yüzden kredi çekip bankaya yatırmak kazandırmaz.

#### Borç nasıl büyür

Hiç ödeme yapılmazsa (banka %15, ürün +4, yani %19):

| Çekilen | 1 saat | 6 saat | 12 saat (vade) |
|---|---|---|---|
| 1.000 | 1.190 | 2.840 | 8.065 |
| 5.000 | 5.950 | 14.199 | 40.322 |
| 10.000 | 11.900 | 28.398 | 80.643 |
| 50.000.000 | 59.500.000 | 141.988.043 | 403.212.086 |

Süre, geçen saat başı sayısıdır. Bankadan farklı olarak ilk saat başı da sayılır: 14:50'de çekilen kredi 15:00'te faiz alır.

#### Ödeme yolları

1. **`.kredi öde`:** cüzdandan öder. Borçtan fazlası yazılırsa yalnızca borç kadarı alınır.
2. **`.banka yatır`:** borç varken yatırılan XP önce borcu keser, artanı hesaba girer. Borcu 1.417 XP olan kişi `.banka yatır 2000` yazarsa 1.417 XP borca, 583 XP hesabına gider.
3. **Vade tahsilatı:** vade dolunca borç önce cüzdandan, sonra banka hesabından alınır. Yetmezse kalanı cüzdana eksi yazılır.

Bankadaki XP doğrudan borca sayılmaz. Vadeden önce ödemek için `.banka çek` ile cüzdana alınmalı, burada %5 kesinti vardır.

Örnek: 14:20'de 1.000 XP çekilir.

| Saat | Olay | Borç |
|---|---|---|
| 14:20 | Kredi çekilir | 1.000 |
| 15:00 | Faiz işler | 1.190 |
| 16:00 | Faiz işler | 1.417 |
| 16:05 | `.kredi öde 500` | 917 |
| 17:00 | Faiz işler | 1.092 |
| 17:10 | `.kredi öde hepsi` | Borç biter |

Örnek: vadede borç 8.065 XP, cüzdanda 1.000 XP, bankada 2.000 XP olsun. İkisi de sıfırlanır, 3.000 XP botun bankasına gider, cüzdan **−5.065 XP** olur.

Bot kendiliğinden yazmadığı için tahsilat kişinin vadeden sonraki ilk mesajında olur. Geç yazmak borcu büyütmez, tutar vade anında kalır.

#### Borçluyken ve ekside

| Durum | Kapalı olanlar |
|---|---|
| Açık kredi | `.devret`, ikinci kredi, `.iflas` |
| Eksi cüzdan | Kumar, market, `.borsa al`, `.soygun`, `.devret`, `.banka yatır`, kredi. Eksideki kişi soyulamaz |

Eksi bakiye faiz almaz. Oyun ve `.görev` XP'siyle kapanır, hisse satışı ve mesaj XP'si de eksiyi azaltır. Kumar için cüzdanın yeniden +500 XP'ye gelmesi gerekir. Eksiyi kapatan XP bota gitmez.

#### İflas

`.iflas` yalnızca cüzdan ekside iken çalışır: borç silinir, cüzdan 0 olur, kişi 12 saat kumar oynayamaz, 24 saat kredi çekemez.
Açık kredi iflasla silinmez, vadenin dolması gerekir. Elde hisse varsa önce satılmalıdır.

Owner, `.devret @a @b 50` ile borçlunun XP'sini taşıyabilir, `.haciz` ile parasını kasaya alabilir, parası yetmezse kişi eksiye düşer. Haciz kredi borcundan düşmez.

### Coin ve coin market

XP TL ise coin altındır. Kur piyasadaki paraya göre anlık değişir: üyelerin cüzdan ve bankalarındaki toplam XP'nin yüzde biri, en az **1.000.000 XP** (yeni grupta 200, [reborn geldikçe büyür](#oyunlar)). Bot sayılmaz. Coin anlık kurdan alınır. Bozdurmada anlık kurla günün ilk kurundan düşük olanı geçerlidir, kredi çekip kuru şişirerek XP basılmasın. Maaş, kira, mülk satışı ve vergi günün ilk kurunu kullanır.

| Piyasadaki para | 1 coin |
|---|---|
| 100 milyon XP ve altı | 1.000.000 XP |
| 250 milyon XP | 2.500.000 XP |
| 1 milyar XP | 10.000.000 XP |

| Komut | Yapar |
|---|---|
| `.coinmarket` | Ürünleri, coinini ve XP'ni gösterir (kısa yol `.cm`); `kasa <1-10>` ve `anahtar <1-10>` kasa satar |
| `.kasa` | Kasaların ve anahtarların; ayrıntı aşağıda, **Kasalar** |
| `.coinmarket coin 2` | Cüzdandaki XP ile 2 coin alır |
| `.coinmarket coin 1 milyar xp` / `coin hepsi` | O XP'nin aldığı kadar tam coin alır, artan XP cüzdanda kalır |
| `.coinmarket sat 2` | 2 coini kurun %90'ına bozdurur |
| `.coindevret @kişi 5` | Kendi coininden 5 tanesini gönderir; kredi borcu ya da eksi cüzdanla kapalı |
| `.coinmarket al 1` | Ürünü coinle alır |
| `.tüik` | Piyasadaki para, enflasyon, coin kuru ve en zenginler (`.enflasyon` da olur) |
| `.servet` | Cüzdan, banka, coin, mülk, hisse, yatırım ve borçlarla net servet. `.servet top` gerçek zengin sıralaması |
| `.mülk` | Mülkleri ve kiranı gösterir; `.mülk al ev`, `.mülk sat ev`, `.mülk topla` |
| `.mülk yükselt dükkan [1-4]` | Aynı mülkten 4 tanesi kesin, daha azı tanesi %25 şansla Efsanevi Dükkan verir; tutmazsa konanlar yanar |
| `.hacizall` | 4500 coin (taban) karşılığı toplu haciz yapar; kişi başı 12 saatte bir |
| `.hacizall delici` | sigortalıları da haczeder; delinen her sigortalı başına 25.000 coin daha (taban) |

| No | Ürün | Fiyat |
|---|---|---|
| 1 | 3 fazladan soygun hakkı | 3 coin |
| 2 | Toplu soygun (`.soygun herkes`, tek kullanımlık) | 6 coin |
| 3 | 7 günlük soygun kalkanı | 9 coin |
| 4 | 1 saat oyunlardan 30 kat XP | 30 coin |
| 5 | 3 günlük haciz sigortası (`.hacizall` işlemez) | 30 coin |
| 6 | Unvan: Altın Babası | 30 coin |
| 7 | Unvan: Merkez Bankası Başkanı | 75 coin |
| 8 | Toplu haciz (`.hacizall` yazınca coin düşer ve işler) | 4500 coin |
| 9 | Unvan: Ekonominin Efendisi | 150 coin |
| 10 | 10 fazladan soygun hakkı | 9 coin |
| 11 | 3 toplu soygun hakkı | 16 coin |
| 12 | 30 günlük soygun kalkanı | 32 coin |
| 13 | 14 günlük haciz sigortası | 120 coin |
| 14 | 1 saat oyunlardan 50 kat XP | 60 coin |
| 15 | 5 ücretsiz çark hakkı | 12 coin |
| 16 | Hapisten anında çıkış | 20 coin |
| 17 | Günlük kumar tavanını sıfırlama | 40 coin |
| 18 | Anahtar seti: T1-T5 kasadan birer anahtar | 80 coin |
| 19-24 | Unvanlar: Coin Kralı, Balina, Sultan, Uzay Baronu, Darphane Sahibi, Sonsuz Servet | 250 / 500 / 1.000 / 2.500 / 5.000 / 10.000 coin |
| 25 | Sigorta delici (`.hacizall delici` yazınca düşer) | sigortalı başına 25.000 coin |

**Bu fiyatlar tabandır.** En zengin 10 üyenin ortalama coin serveti büyüdükçe market, mülk, süs, çete üssü ve müzayede fiyatları birlikte artar; kat `.coinmarket`'te yazar. Kasa ve anahtar fiyatları bu kata girmez.

- Ödenen XP yanar. Coin kurun %90'ına geri bozdurulur.
- Coin `.coindevret` ile gönderilir, soyulmaz; hacizde yalnızca `.hacizall` %15'ini alır. Borçlu gönderemez.
- Coin ya da mülk varken `.iflas` yapılamaz, önce satılır.
- Açık kredin varken coin alamazsın.
- Toplu soygunda her üye için ayrı zar atılır: %40 şansla XP'sinin %10'u senin olur, başındaki ödül de gelir. Yakalanma cezası yoktur, günlük soygun hakkın harcanmaz.
- Kalkanlı, yeni soyulmuş ve fakir üyeler atlanır. Soyulacak kimse yoksa hak yanmaz.
- `.hacizall` herkesin bankasının %45'ini ve cüzdanının %50'sini alıcının cüzdanına, coininin %15'ini alıcının coinine geçirir. Kalkan korumaz, haciz sigortası korur. Bot etkilenmez, eksi cüzdandan bir şey alınmaz. Alınacak para yoksa coin harcanmaz. Sigorta owner'ın `.haciz`'ini durdurmaz. `.hacizall delici` sigortayı deler: ek ücret delinen her sigortalı başına düşer (taban 25.000 coin), baştan bütün sigortalılara yetecek coin gerekir, delinen kişi listede 🗡️ ile yazılır.

#### Mülk

| Mülk | Fiyat | Saatlik kira |
|---|---|---|
| 🚗 Araba | 9 coin | yok |
| 🏠 Ev | 15 coin | fiyatın %2'si |
| 🏪 Dükkan | 45 coin | fiyatın %2,5'i |
| 🏰 Villa | 120 coin | fiyatın %3'ü |
| 💋 Genelev | 150 coin | fiyatın %4'ü |
| 🌾 Tarla | 200 coin | fiyatın %5'i |
| 🏨 Otel | 250 coin | fiyatın %7'si |
| 🛥️ Yat | 400 coin | fiyatın %6'sı |
| 🛍️ AVM | 600 coin | fiyatın %7,5'i |
| 🏭 Fabrika | 900 coin | fiyatın %8'i |
| 🎰 Kumarhane | 1.200 coin | fiyatın %8,5'i |
| 🏙️ Gökdelen | 1.800 coin | fiyatın %9'u |
| 🏟️ Stadyum | 2.500 coin | fiyatın %9,5'i |
| 🏝️ Özel Ada | 5.000 coin | fiyatın %10'u |
| 🛰️ Uzay İstasyonu | 10.000 coin | fiyatın %10'u |

**Bakım:** 400 coin ve üstü mülkler günde fiyatının %2'si kadar coin ister. `.mülk bakım [gün]` en çok 7 gün peşin öder; ödenmezse o mülklerin kirası durur. `.mülk devret @kişi ev [adet]` mülkü başkasına verir.

Kira günün coin kuruyla hesaplanır: kur 1.000.000 XP iken ev saatte 300.000 XP getirir, kur 2 katına çıkınca kira da iki katına çıkar. Kira saat başı birikir, 24 saatte durur, `.mülk topla` ile alınır. Kira ve satış mülkün **anlık fiyatından** hesaplanır, yani bugün kaç coine alınıyorsa ondan. Mülk satılınca o fiyatın coin kurunun %90'ı üstünden XP gelir. Owner `.haciz @kişi ev` ile bir mülke el koyar, değeri botun kasasına girer.

Efsanevi mülkler satın alınmaz, `.mülk yükselt` ile çıkar. Efsanevi mülk konan 4 mülkün anlık fiyatı değerindedir, kira yüzdesi 3 katıdır (dükkan saatlik %2,5, efsanevi dükkan %7,5; kirasız arabanın efsanevisi %1). Satılır ve devredilir: `.mülk sat efsane dükkan`.

### Kasalar

| Komut | Yapar |
|---|---|
| `.kasa` | Kasaların, anahtarların; gecelik anahtarın bu komutla gelir (en çok 7 gün birikir) |
| `.kasa aç 3` / `aç 3 10` / `aç 3 hepsi` / `aç hepsi` | Tek ya da toplu açar, tek seferde en çok 100 |
| `.kasa al 3 [adet]` / `.kasa anahtar 3 [adet]` | Coinle alır; haftada en çok 7 kasa, anahtar sınırsız |
| `.kasa devret @kişi kasa\|anahtar 3 [adet]` | Başkasına verir |
| `.kasa dağıt` | **Yalnızca owner.** Her üyeye T1-T4 arası rastgele bir kasa |

| Tier | Kasa | Anahtar |
|---|---|---|
| T1 📦 Çaylak | 10 coin | 3 |
| T2 🎁 Asker | 25 | 6 |
| T3 🧰 Elit | 50 | 12 |
| T4 💼 Efsane | 100 | 20 |
| T5 🔮 Mistik | 200 | 40 |
| T6 💎 Elmas | 10.000 | 2.000 |
| T7 👑 Kral | 1 milyon | 200.000 |
| T8 🌌 Kozmik | 200 milyon | 40 milyon |
| T9 ⚡ Titan | 60 milyar | 12 milyar |
| T10 ♾️ Sonsuzluk | 30 trilyon | 6 trilyon |

Kasadan coin, Suly, unvan, NFT ve (T1-T5'te) kart çıkar. WhatsApp kumarında kazanınca %4, başarılı soygunda %25 olasılıkla bedava T1-T5 kasa düşer (haftada en çok 3 ve 2). T6 ve üstü yalnızca coinle alınır. Suly NFT'si yalnızca T9 ve T10'dan çıkar.

### Süs ve müzayede

| Komut | Yapar |
|---|---|
| `.süs` | Panelde isim rengi ve adının yanında rozet: `.süs al renk safir`, `.süs al rozet taç`, `.süs tak`, `.süs çıkar` |
| `.müzayede` / `.müzayede teklif 100` | Haftanın tek unvanı için coinle teklif; geçilen teklif sahibine geri döner |

### Kripto (Suly)

1 Suly, gerçek Bitcoin'in anlık dolar fiyatına endekslidir. SulyMarket'in parası Suly'dir.

| Komut | Yapar |
|---|---|
| `.kripto` | Fiyat, bakiyen ve XP karşılığı |
| `.kripto al suly 0,5` / `al suly 50m xp` / `al suly hepsi` | Cüzdandaki XP ile Suly alır; borçluyken alınamaz |
| `.kripto sat suly <miktar\|hepsi>` | Satar, %1 hazineye gider |

### SulyMarket (kara borsa)

| Komut | Yapar |
|---|---|
| `.sulymarket` | Silah, hacker ve hizmetler, Suly bakiyen ve envanterin (kısa yol `.sm`). Bota özelden de yazılır |
| `.sulymarket al 2 3` | 2 numaralı üründen 3 tane alır. Silah çetenin cephaneliğine girer |
| `.sulymarket kullan firar` / `kullan çilingir @kişi` | Hapisten kaçar / birinin soygun kalkanını kırar |
| `.sulymarket kullan emp <kimlik>` | Bota özelden: birinin güvenlik duvarını yakar. Panelde Siber Savaş'tan da kullanılır |
| `.sulymarket kullan rüşvet` / `kullan pasaport` | Hakkındaki açık hack dosyalarını sildirir / ambargoyu kaldırır |
| Hileli zar (`.sulymarket al 22`) | 2 saat tek elde biten kumarda kaybeden el %50 yeniden atılır, panelde de |
| `.sulymarket kullan casus <kimlik>` (özelden) | Hedefin cüzdanını, bankasını, coinini, Suly'sini ve korumalarını raporlar |
| `.sulymarket kullan mantık <kimlik>` (özelden) | Hedefin sonraki banka çekiminin %10'u senin bankana akar |
| `.sulymarket kullan korsan <mesaj>` (özelden) | Gruba adsız "korsan yayın", günde bir |
| `.sulymarket kullan ihbar @kişi` | Hedef 30 dk gözaltı; VPN'in yoksa %30 sen 1 saat içeri girersin |
| Kimlik hırsızlığı, nazar boncuğu | Kendiliğinden işler: başarılı hack ya da fidyede suç başkasına atılır / kaybettiğin bahsin yarısı geri gelir |
| Soğuk cüzdan, ayarlı makine | Alındığı an başlar: 12 saat hack coinini ve NFT'ni alamaz / 30 dk slotta kaybeden çevirme %60 yeniden döner |
| `.hack` (özelden) | Hedeflerin kimliklerini listeler |
| `.hack <kimlik> usta` (özelden) | Hedefin parasını bankana geçirir, usta 1 mülk, kara şapka coin, mülk ve NFT de alır; elit ve zero-day daha büyük pay alır, daha sık tutar |
| `.çete bas <çete> [bomba]` | Lider baskın yapar, kazanan rakip kasanın %20'sini alır |
| `.nft` | 181 NFT'lik koleksiyon (mistik Suly, şirket NFT'leri, taktik silahlar, kasa serisi, siber seri, piksel seri, Anadolu serisi, 3D hologram serisi, mahluklar): `al`, `sat`, `iptal`, `ver`, `boz` |
| `.sulymarket al 16` | Gizemli kutu: silah, hacker, NFT ya da polis |
| `.sulymarket kullan kimlik` | 1 saatlik maske; özelden `.soygun <kimlik>` yazınca grupta "Maskeli" görünürsün |
| `.hack fidye <kimlik>` (özelden) | Hedefin bankasını 6 saat kilitler, fidyeyi sen alırsın |
| `.fidye` / `.fidye öde` | Bankanı kilitleyen fidyeyi gösterir / öder |
| `.vurgun` | 3-5 kişilik ekiple Merkez Bankası soygunu (grupta 12 saatte bir) |
| `.kaçak` | Bugünün malları, yoldaki kamyonun ve varan seferin parası. Panelde de var |
| `.kaçak yolla 2 ankara 10 [vpn] [rüşvet]` | 2 numaralı maldan 10 tane yollar: varırsa kâr, yakalanırsa mal gider |
| `.offshore yatır <miktar> [gün]` / `çek` | Parayı vergiden, hackten ve hacizden 1-3 gün saklar; %10 komisyon, baskın riski |
| `.izsür` / `.izsür <dosya no>` | Son 24 saatin siber saldırıları / İçişleri Bakanı failin izini sürer |
| `.muhbir kim` / `.muhbir dosya <kimlik>` (özelden) | Seni kim hackledi / hedefin gizli dosyası, Suly ile |

Fiyatlar anlıktır: grupta en çok Suly tutan 10 üyenin ortalaması büyüdükçe artar, taban fiyatın altına inmez.

Özelden yazarken botla birden çok ortak grubun varsa komuta grup id'sini ekle: `.sulymarket kullan rüşvet 1203…@g.us`. Yazmazsan bot grupların id'sini listeler.

**Kaçak mal:** her gün 8 maldan 4'ü satıştadır, kârları her gün değişir. Kişi başı tek kamyon olur, hapisteyken yollanmaz. Süre dolunca sonuç `.kaçak` yazınca ya da panelde sayfayı açınca görünür.

| Şehir | Süre | Kâr (yaklaşık) | Yakalanma riski |
|---|---|---|---|
| Bursa | 1 saat | %11-20 | %17-23 |
| Ankara | 3 saat | %32-59 | %30-42 |
| Berlin | 6 saat | %70-130 | %46-60 |

VPN yola çıkarken harcanır, riski 3 puan düşürür. Rüşvet çantası yalnızca yakalanınca harcanır, malın %35'ini kurtarır. Bir kamyona en çok 500 Suly'lik (taban) mal sığar. Seferler uzun vadede yaklaşık %7 zarar ettirir.

Hacklenmekten yalnızca **güvenlik duvarı** korur: 24 saat sürer, bitmeden yenisi alınmaz. Zero-day hacker duvarı deler, elit %50 deler; delemeyen hacker yanar, hapis yok. Yakalanan hacker 2 saat hapse girer. VPN her saldırıda harcanır: yakalanınca hapisten korur, başarıda izi siler.

### Seçim, bakanlar, hazine

| Komut | Yapar |
|---|---|
| `.seçim` / `.seçim aday [makam]` / `.seçim oy [makam] @kişi` | 30 dakikalık seçim; ilk aday sandığı açar, en çok oy alan yenisi seçilene kadar kalır |
| `.hazine` / `.hazine ver @kişi <miktar>` | Hazineyi gösterir / başkan günde en çok 10 kişiye para aktarır |
| `.bakan af\|tutukla\|kalkan\|ambargo @kişi` | İçişleri hapisten çıkarır, Adalet 1 saat hapse atar, Savunma 24 saat kalkan verir, Dışişleri para ve mülk göndermeyi 24 saat yasaklar; günde 5 kez |
| `.kayyum <bakanlık> @kişi` / `.kayyum kaldır <bakanlık>` | Başkan bir bakanlığa atama yapar, seçimi askıya alır |

Başkan ayrıca günde bir `.faizkararı` verir. Başkan seçilmemişken yetki owner'dadır.

### Evcil hayvan

| Komut | Yapar |
|---|---|
| `.pet sahiplen kedi Pamuk` | Hayvan alır, kişi başı bir tane |
| `.pet besle` / `.pet oyna` / `.pet hediye` | Tokluğu ve mutluluğu artırır / günde bir XP hediyesi |
| `.pet @kişi`, `.pet ad <yeni ad>`, `.pet bırak onay`, `.pet top` | Başkasının hayvanı, ad değiştirme, bırakma, sıralama |

2 gün aç kalan hayvan kaçar.

### Hapis, evlilik, meslek, çete, dava

| Komut | Yapar |
|---|---|
| `.hapis` | Hapistekileri, kalan süreyi ve kefaleti gösterir |
| `.kefalet` | Hapisten çıkarır; `.kefalet @kişi` başkası için öder |
| `.evlen @kişi` | Evlenme teklif eder; `.evlen` durumunu gösterir |
| `.boşan` | Nafakayı gösterir; `.boşan onay` boşar |
| `.meslek` | Meslekleri gösterir; `.meslek seç kurye` |
| `.istifa` | Meslekten çıkar; yeni meslek yine 24 saat dolunca seçilir |
| `.çalış` | 30 dakikada bir maaş alır |
| `.çete` | Çeten ve haftalık sıralama; `kur`, `katıl`, `ayrıl`, `yatır`, `çek`, `at` |
| `.dava @kişi 1000 sebep` | Grup 5 dakika `haklı` ya da `haksız` oylar, kaybeden öder |
| `.özet` | Son 7 günün mesajları, tüm zamanların gece kuşu ve kumarcıları |
| `.wrapped` | İlk kayıttan bugüne kişisel ya da grup (`.wrapped grup`) özeti, görsel kart |

**Hapis:** `.soygun`'da yakalanan 2 saat hapse girer, bu sürede soygun, kumar ve `.çalış` kapalıdır. Kefalet yakalanma anındaki cüzdan ve banka toplamının %20'sidir, en az 100 XP. Ödeyenin cüzdanından alınır, botun bankasına gider.

**Evlilik:** evliler `.çalış`'ta %20 fazla maaş alır, eşinin kefaletini yarı fiyata öder. Boşanan, cüzdan ve bankasının %20'sini eşine öder. Borçluyken boşanılamaz.

**Meslek:** maaş coin kuruna bağlıdır, gerçek hayattaki kazanca göre sıralanır. Meslek 24 saatte bir değişir. Kur 1.000.000 XP iken bir mesainin maaşı:

| Meslek | Maaş (XP) |
|---|---|
| Garson | 45.000-55.000 |
| Kurye | 40.000-70.000 |
| Çiftçi | 30.000-90.000 |
| Berber | 50.000-90.000 |
| Şoför | 65.000-85.000 |
| Aşçı | 60.000-100.000 |
| Öğretmen | 90.000-110.000 |
| Hemşire | 100.000-130.000 |
| Polis | 100.000-130.000 |
| Sanatçı | 0-300.000 |
| Mühendis | 150.000-210.000 |
| Yazılımcı | 150.000-300.000 |
| Avukat | 100.000-400.000 |
| Doktor | 250.000-350.000 |
| Pilot | 350.000-450.000 |
| Futbolcu (24 saatlik kariyer) | 0-2.000.000 |

Futbolcu kariyeri seçimden 24 saat sonra biter, aynı kişi o grupta bir daha futbolcu olamaz. Seçmeden önce bot uyarı yazar, `.meslek seç futbolcu onay` gerekir. Futbolcu `.istifa` ederse kariyeri o an biter ve hemen yeni meslek seçebilir; diğer mesleklerde istifa 24 saatlik beklemeyi kısaltmaz.

**Çete:** kurmak coin kurunun %1'idir, en çok 10 üye olur. Kasaya yatırılan XP'den %5 kesilir, kasadan yalnızca lider çeker. Sıralama üyelerin `.sezon` puanı toplamıdır, haftanın birincisinin kasasına 1.500 taban ödül girer (kur 2.300.000 iken 6.900.000 XP).

**Çete üssü:** `.çete üs` seviyeleri gösterir, `.çete üs yükselt` coinle bir seviye çıkarır. Üs baskında güç, savunmada koruma verir.

**Dava:** en az 100 XP, en çok sanığın cüzdanının %25'i. %5 harç peşin alınır, iade edilmez. En az 2 oy gerekir, taraflar oy veremez. Borçlular mahkemelik olamaz.

Panelde grup sayfası Çeteler, Hapishane, Evlilikler ve Meslekler kartlarını, kişi sayfası Hayat kartını gösterir.

### Piyasa olayları, yatırım, tefeci

| Komut | Yapar |
|---|---|
| `.piyasa` | Şu anki piyasa olayını ve bitişine kalan süreyi gösterir. Olay her grupta 6 saatte bir değişir (00, 06, 12, 18) |
| `.yatırım <miktar> <düşük\|orta\|yüksek>` | Parayı 6 saat kilitler, sonuç yatırdığın an belirlenir |
| `.yatırım` | Açık yatırımı gösterir, vadesi dolduysa sonucu açıklar ve parayı öder |
| `.tefeci ver @kişi <miktar> <faiz> <saat>` | Faizli borç teklifi: `.tefeci ver @kişi 100000 20 12` 100.000 verir, 12 saat sonra 120.000 ister |
| `.tefeci kabul` / `.tefeci red` | Teklifi alan 10 dk içinde cevaplar, kabulde para geçer |
| `.tefeci öde <miktar\|hepsi>` | Borcu cüzdandan öder |
| `.tefeci` | Borcunu ve alacaklarını gösterir |

Olaylar: 😐 sakin, 📈 patlama (maaş ve kira 1,5 kat), 📉 kriz (maaş ve kira %30 düşük, market %20 indirim), 🎮 oyun festivali (oyun ödülü 2 kat), 🛍️ Kara Cuma (market %30 indirim), 🏠 emlak patlaması (kira 2 kat), 💸 zam yağmuru (market %30 pahalı), ✊ genel grev (maaş yarı, oyun 1,5 kat). Coin kuru ve key fiyatı olaydan etkilenmez. Kira toplandığı andaki olaya göre ödenir.

Yatırım sonuçları anaparanın katıdır: düşük risk ×0,9 / ×1,1 / ×1,3, orta ×0,5 / ×1,2 / ×2, yüksek ×0 / ×1,5 / ×4. Patlamada kâr %20 büyür, krizde %20 küçülür, zarar değişmez. Borçluyken yatırım yapılmaz, açık yatırımla `.iflas` edilmez.

Tefeci faizi tek seferliktir (en çok %100), vade 1-72 saat. Vade dolunca borç borçlunun cüzdanından ve bankasından alınır, yetmezse kalan borç sonradan gelen paradan kesilir; cüzdan eksiye düşmez. Kişinin aynı anda tek tefeci borcu olur. `.devret` tefeci borcundan etkilenmez, kredi borcu olan borç veremez.

### Sezon

`.sezon` bu haftanın en çok XP kazananlarını gösterir. Her pazartesi sıfırlanır, yalnızca mesaj, oyun, `.günlük` ve `.görev` XP'si sayılır.
İlk üç 1.000 / 500 / 250 taban ödül alır (kur 2.300.000 iken 4.600.000 / 2.300.000 / 1.150.000 XP), birincinin şampiyonluk sayısı `.profil`'de görünür. Bot kendiliğinden yazmadığı için ödüller yeni haftada `.sezon` ilk yazıldığında dağıtılır.

### Borsa

| Komut | Yapar |
|---|---|
| `.borsa` | Fiyatları ve portföyünü gösterir |
| `.borsa al kedi 500` | 500 XP'lik hisse alır; `hepsi` ve `yarısı` da olur |
| `.borsa sat kedi hepsi` | Payını satar; XP miktarı da yazılabilir |

Hisseler uydurmadır: `muz`, `cay`, `simit`, `kedi`, `roket`. Her 15 dakika borsada bir gün gibidir: fiyatlar sert oynar, sağa gittikçe daha da sertleşir, `roket` bir adımda %50 oynayabilir ve birkaç günde bir batar. Piyasa 6 saatte bir sakin, normal ya da fırtınalı olur, hisseler çoğu zaman birlikte hareket eder, haberler fiyatı sıçratır. Hiçbiri yönü önceden söylemez.
Alışta ve satışta %2 komisyon kesilir. Fiyatı 5 XP'nin altına düşen hisse batar: elindeki paylar silinir, hisse 100 XP'den açılır.

Örnek: fiyat 100'ken `.borsa al kedi 1000` yazılır. 20 XP komisyon kesilir, 980 XP'lik pay alınır.

| Satış anındaki fiyat | Pay değeri | Satış komisyonu | Eline geçen | Sonuç |
|---|---|---|---|---|
| 150 | 1.470 | 30 | 1.440 | +440 XP |
| 100 | 980 | 20 | 960 | −40 XP |
| 60 | 588 | 12 | 576 | −424 XP |
| Hisse battı | 0 | yok | 0 | −1.000 XP |

Borsada sabit getiri yoktur. Aşağıdaki tablo 1.000 XP'lik alımın süre sonunda satılınca ne getirdiğini gösterir, komisyonlar dahildir.
Değerler 40.000 denemelik simülasyondandır ve yaklaşıktır. Hücreler **kötü / orta / iyi** sırasındadır: denemelerin %10'u kötüden aşağıda, yarısı ortadan aşağıda, %10'u iyiden yukarıda kalır.

| Hisse | 1 saat | 6 saat | 1 gün | 3 gün | 1 günde batma | 3 günde batma |
|---|---|---|---|---|---|---|
| `muz` | 890 / 960 / 1.030 | 790 / 950 / 1.140 | 620 / 920 / 1.340 | 430 / 840 / 1.640 | %0 | %0 |
| `cay` | 860 / 960 / 1.060 | 700 / 940 / 1.240 | 480 / 870 / 1.530 | 250 / 710 / 1.940 | %0 | %0,1 |
| `simit` | 790 / 960 / 1.130 | 540 / 910 / 1.420 | 260 / 730 / 1.890 | 60 / 400 / 2.180 | %0,1 | %9 |
| `kedi` | 710 / 950 / 1.220 | 370 / 860 / 1.640 | 100 / 500 / 2.190 | 0 / 110 / 1.740 | %5 | %43 |
| `roket` | 580 / 940 / 1.330 | 160 / 710 / 1.940 | 0 / 190 / 2.000 | 0 / 0 / 350 | %33 | %83 |

Uzun beklemek sert hisselerde çoğu zaman kaybettirir, ama nadir denemeler çok büyük kazanır. Her hissede ortalama sonuç komisyon yüzünden 1.000 XP'nin biraz altındadır, bu yüzden garantili kazanç yolu yoktur.

### Kart koleksiyonu

Kartlar random key'lerden ve T1-T5 kasalardan çıkar. Key'lerde Bronz ve Gümüş 1. seti, Altın ve Platin 2. seti, Elmas ve Efsane 3. seti verir. ⭐ kartlar nadirdir.

| Komut | Yapar |
|---|---|
| `.kart` | Koleksiyonunu gösterir; `.kart @kişi` başkasınınkini |
| `.kart ver @kişi 7` | 7 numaralı kartı verir; karşılığı `.devret` ile alınır, bot arada durmaz |
| `.kart tamamla 1` | Setin her kartından birini harcar, ödülü verir |

Set ödülleri (kur 2.300.000 iken, kurla aynı oranda büyür): 🍢 Sokak Lezzetleri 20.000.000 XP, 🏛️ Antik Şehirler 150.000.000 XP, 🐉 Efsaneler 500.000.000 XP. Set tekrar toplanabilir.

### Açık artırma

`.açıkartırma 500 60` kendi 500 XP'ni 60 saniyeliğine artırmaya çıkarır, bot herkesi etiketler.
Teklifler botun ilk mesajına sayıyla yanıt olarak yazılır, süre bitince en yüksek sayıyı veren kazanır.
Bot XP aktarmaz ve teklifi tahsil etmez: satıcı `.devret` ile kendisi gönderir.
Kullanıcılar yalnızca sahip oldukları XP'yi satabilir; owner bakiyesiz başlatıp sonra `.xpver` kullanabilir.
Süre 10-600 sn, komut 60 sn'de bir kullanılabilir.

### Çark

24 saatte 2 ücretsiz çevirme hakkı vardır; süre o turdaki ilk çevirmeyle başlar. Hak ve bonus her grupta ayrıdır.

| Komut | Yapar |
|---|---|
| `.çark` | Ücretsiz hakla çarkı çevirir |
| `.çark ekstra` | Hak bitince çevirir: kur 2.300.000 iken 2.500.000 XP, kurla artar; günde en çok 3 kez |
| `.çark durum` | Kalan hak ve aktif bonus |

XP ödülleri kurla büyür, tablo kur 2.300.000 iken geçerlidir; `.çark durum` bugünkü tutarları yazar.

| Ödül | Olasılık |
|---|---|
| Boş | %25 |
| +92.000 XP | %36 |
| +460.000 XP | %12 |
| +1.380.000 XP | %4 |
| +4.600.000 XP | %1 |
| +11.500.000 XP | %2 |
| 1 saat oyunlardan 3 kat XP | %10 |
| 1 saat oyunlardan 5 kat XP | %7 |
| 1 saat oyunlardan 10 kat XP | %3 |

Bonus yalnızca oyun ödüllerine işler (`.kelime`, `.kimim`, `.quiz`, `.düello`, `.emoji`, `.adamasmaca`, `.tahmin`, `.karışık`, `.sayıoyunu`); mesaj, `.günlük`, `.görev` ve kumar etkilenmez.
Bonus varken yenisi çıkarsa güçlü olan kalır, süre 1 saate döner.

### Bekleme süresi

Aynı kişi aynı komutu art arda yazarsa komut çalışmaz; ilk denemede bir kez
"⏳ biraz yavaş" uyarısı gelir, sonrakiler sessizce yok sayılır. Varsayılan 3 sn;
medya ve dış servis komutları (`.sticker`, `.al`, `.tts`, `.efekt`, `.foto`, `.yaz`,
`.meme`, `.hava`, `.deprem`, `.döviz`, `.namaz`) ve `.anket` 10 sn, `.etiket` 30 sn. Bot sahibi muaftır.

## Web paneli

Herkesin adını ve istatistiğini gösteren şifreli panel. Bottan ayrı çalışır, numara ban yese de açılır. Grup üyeleri aynı adresten kumar da oynar (aşağıda).

Sunucuda bir kez:

1. Alan adını sunucunun IP'sine yönlendir. Cloudflare kullanılıyorsa kayıt **DNS only** olmalı: turuncu bulutta panel gerçek IP'yi göremez, deneme sınırı bozulur.
2. `npm run panel:sifre` çalıştır. Çıkan şifreyi sakla, `PANEL_SIFRE_HASH=...` satırını `.env` dosyasına ekle.
3. Önce botu yeniden başlat (veritabanı yeni yapıya geçer), sonra `npm run panel` ile paneli açık tut.
4. `nginx-panel.conf.example` içeriğini kendi alan adınla `/etc/nginx/sites-available/panel` dosyasına yaz, `sites-enabled` altına bağla, `sudo nginx -t` ve `sudo systemctl reload nginx` çalıştır.
5. `sudo certbot --nginx -d panel.alanadin.com --redirect` ile HTTPS sertifikasını al. Giriş ancak HTTPS'te çalışır.

Panelde sıralama, borçlular, grup rekorları, son 30 günün grafiği, borsa fiyat çizgileri, kişi sayfasında seviye, rozet, servet dağılımı ve XP gelişimi var. Grafikler güncellemeden sonra birikmeye başlar; borsa çizgileri `.borsa` kullanıldıkça dolar.

### Panelde Suly borsası ve SulyMarket

Suly borsasında canlı fiyat, 1 saat ile 30 gün arası grafik, Suly'nin XP karşılığı ve coin kuru görünür; Suly oradan alınıp satılır. SulyMarket'ten ürün ve NFT alınır. Hack, baskın ve vurgun WhatsApp'ta kalır. Sunucunun `api.coinbase.com`, `api.exchange.coinbase.com` ve `api.binance.com` adreslerine çıkabilmesi gerekir.

### Panelde kumar

Grup üyeleri paneldeki kumarhanede WhatsApp'taki kumar oyunlarını oynar: bahis, slot, rulet, kazı, plinko, crash, canlı grup roketi, blackjack, mayın, kule, hi-lo, barbut, penaltı ve grubun ortak masaları tombala ile bom. XP aynı veritabanından gelir ve gider; 500 XP şartı, karne ve hazine iki tarafta ortaktır. **Panelde kumar yasağı yoktur:** günlük tavan, iflas ve hapis yasağı yalnızca WhatsApp komutlarını kapatır, panel kazancı tavana sayılmaz. Grup oyunları (`.yarış`, `.vs`, `.piyango`) yalnızca WhatsApp'tadır.

1. Bota **özelden** `.panel kayıt <şifre>` yaz (en az 8 karakter). Bot, botun olduğu gruplarda üye misin diye bakar ve hesabını açar. Aynı komut şifreyi değiştirir, eski oturumlar kapanır. Mesajı sonra silmen iyi olur.
2. Panelde **Numara ya da LID** alanına numaranı (905…) ya da LID'ini, altına şifreni yaz.
3. Gruptan çıkan ya da atılanın hesabı kendiliğinden kapanır. `.panel sil` hesabı elle kapatır.

Yönetici girişi değişmedi: numara alanını boş bırakıp panel şifresini yaz. Oyuncular sosyal bölümü ve kumarhaneyi görür, istatistik sayfalarını yönetici görür.

Kumarhanede yan menü vardır (telefonda ☰ ile açılır): oyunlar kategorilere ayrılır, her oyun kendi sayfasında açılır. **Hesap** bölümünden WhatsApp'a dönmeden şunlar yapılır:

| Sayfa | Yapılanlar | WhatsApp karşılığı |
|---|---|---|
| Hesabım | Servet dökümü, günlük ödül, çalış, kira topla | `.servet`, `.günlük`, `.çalış`, `.mülk topla` |
| Emlak | Mülk al, sat, devret, bakımını öde, animasyonla yükselt | `.mülk` |
| Kaçak mal | Kamyon yolla, haritada izle | `.kaçak` |
| Kasalar, Çark, Coin Market | Animasyonlu ya da toplu kasa açma, çark, coinle ürün, süs ve müzayede | `.kasa`, `.çark`, `.coinmarket` |
| Banka ve kredi | Yatır, çek, kredi çek, kredi öde | `.banka`, `.kredi` |
| Coin borsası | Canlı kur, 30 günlük kur ve piyasa grafiği; adetle ya da XP ile coin al, bozdur, mülk listesi | `.coinmarket coin`, `.coinmarket sat`, `.mülk` |

Meslek seçimi, `.market`, `.borsa` ve WhatsApp'ın grup oyunları WhatsApp'ta kalır.

**Coin ve mülkle kumar:** tek elde biten oyunlar XP yerine coin ya da mülkle de oynanır (`.slot 5 coin`, `.rulet ev kırmızı`; panelde "Ne ile" seçimi). Mayın, kule, hi-lo ve blackjack coinle yalnızca panelde oynanır.

Paneldeki blackjack'te `kart` ve `dur` dışında gerçek masa hamleleri de vardır (WhatsApp'taki `.blackjack` yalnızca kart ve dur'dur):

| Hamle | Ne zaman | Ne yapar |
|---|---|---|
| ✖️2 Çift | Elde iki kart varken | Bahsi ikiye katlar, tek kart çeker, el kapanır |
| ✂️ Böl | İki kart aynı değerdeyse (10, J, Q, K eşit), bir kez | Bahis kadar daha yatırılır, iki el ayrı oynanır. Bölünen elde 21 blackjack sayılmaz, 2x öder |
| ☂️ Sigorta | Krupiyenin açık kartı as ise | Bahsin yarısı tutar, krupiye blackjack yaparsa 2'ye 1 öder |
| 🏳️ Teslim | Yalnızca ilk hamlede | Bahsin yarısı geri döner |

Blackjack, mayın, kule ve hi-lo'da 3 dakika hamle yapılmazsa el kapanır (blackjack "dur", ötekiler "çek" sayılır). Panel yeniden başlatılırsa yarım eldeki bahis yanar.

#### 🍬 Şeker Fırtınası (yalnızca panelde)

6x5 tahtada şekerler yağar. Aynı şekerden tahtanın **herhangi bir yerinde** en az 8 tane olunca öder ve patlar, üsttekiler düşer, boşluğa yenileri yağar. Aynı çevirmedeki her yeni patlama kombo çarpanını büyütür: x1 → x2 → x3 → x5 → x8 → x13 → x21.

| Şeker | 8-9 | 10-12 | 13+ |
|---|---|---|---|
| 💖 Kalp şeker | 2,75x | 7x | 27,5x |
| 🍰 Pasta | 1x | 3,5x | 10x |
| 🍬 Akide | 0,7x | 1,4x | 7x |
| 🍫 Çikolata | 0,5x | 1x | 4x |
| 🍮 Puding | 0,35x | 0,7x | 2,75x |
| 🧁 Kek | 0,25x | 0,6x | 2x |
| 🍩 Halka | 0,25x | 0,5x | 1,4x |
| 🍪 Kurabiye | 0,2x | 0,4x | 1x |

- 🌈 Gökkuşağı patlamaz. 4, 5, 6 tane gelirse 3x, 5x, 100x öder ve 10, 12, 16 bedava dönüş başlar (ortalama 175 çevirmede bir). Bedava dönüşlerde kombo dönüşler arasında **sıfırlanmaz**, 3 🌈 +5 dönüş verir.
- 🎁 **Bonus al:** bahsin 52 katına doğrudan bedava dönüş.
- En çok 5.000x kazanılır. Beklenen dönüş yaklaşık %99 (bot sahibinin isteğiyle kumarhanenin en cömert oyunu).
- **Otomatik çevirme:** 10-500 çevirme; "bonus gelince dur" ve "50x üstü kazançta dur" seçilebilir. Altta çıkan çubuktaki DURDUR ile kesilir.
- **⚡ Turbo** animasyonları hızlandırır. Oynarken makineye dokunmak (ya da boşluk tuşu) o çevirmeyi hızlı bitirir, boşluk tuşu çevirir.

WhatsApp'ta yoktur: patlamasız, düşmesiz bir metin sürümü oyunun tadını vermiyor.

Panel her gün `data/yedek/` altına yedek alır, son 14'ü kalır. Yedekler aynı sunucuda durduğu için ara ara panelden **Son yedeği indir** ile bilgisayarına al.

#### Yalnızca paneldeki öteki oyunlar

- **⚡ Yıldırım Kalesi:** 8+ aynı sembol öder, düşen çarpan küreleri kazancı büyütür, bedava dönüşte çarpan birikir.
- **🍇 Şeker Zinciri:** yan yana şekerleri değiştirip 3+ eşleştir; 15, 20 ya da 30 hamlelik paketle oynanır.
- **⚓ Sisli Liman:** 4-15 kişilik gizli rollü grup oyunu. Para yatırılmaz, kazanan takım XP alır. Masa, kuranla ortak grubu olan herkese görünür.

### Panelde sosyal bölüm

Oyuncu girişi grubun akışına açılır: gönderi, yorum, tepki, anket, etkinlik, hikâye, özel mesaj, grup sohbeti, profil ve bahşiş. Telefonda "Ana ekrana ekle" ile uygulama gibi kurulur ve bildirim gönderir (iPhone'da bildirim için kurulum şarttır).

### Yönetim paneli

Owner bota özelden `.yonetim kod` yazar, gelen kodla `/yonetim` adresinden girer. `.yonetim kod moderatör Ali` ya da `.yonetim kod yönetici Ali` başkasına kod üretir.

| Rol | Yapabildikleri |
|---|---|
| Moderatör | Gösterge, duyuru, üyeleri görme ve susturma, sosyal moderasyon |
| Yönetici | Ayrıca ekonomi, kasalar, fiyat ve haklar, toplu işlem, devlet, bakım modu, gruplar, kayıt defteri |
| Owner | Hepsi; ayrıca yöneticiler, yedek ve reborn |

**Fiyat ve haklar** sayfasından market fiyatları, günlük haklar (hack, soygun, çark…) ve bekleme süreleri bütün gruplar için ya da tek grup için ayarlanır; bota 10 saniye içinde geçer. Yönetici ve moderatör owner'dan bir şey alamaz, onu susturamaz; XP, coin ve kasa verebilir.

### Büyük tutarlar

Bot ve panel 1 milyar ve üstü tutarların okunuşunu da yazar (`↳ 16,5 kentilyon`). Komutlarda `50 milyon`, `1,5 milyar`, `3 desilyon` gibi yazılabilir. Grubun toplam parası 999 desilyona ulaşınca reborn oylaması kendiliğinden başlar; reddedilirse ekonomi reborn'a kadar donar.

## Yeni komut ekleme

`commands/` klasörüne bir dosya koymak yeterli; router'a veya `index.js`'e
dokunulmaz — `commands/index.js` klasörü açılışta tarar.

```js
// commands/selam.js
export default {
  name: 'selam',
  aliases: ['merhaba'],
  description: 'Selam verir',
  usage: '.selam',
  ownerOnly: false,
  // Opsiyonel alanlar:
  // cooldown: 10,          bekleme süresi (sn); yoksa 3, 0 = sınırsız
  // details: ['…'],        .help selam yazınca gösterilen örnekli açıklama
  // category: 'eğlence',   .help başlığı: medya | eğlence | grup | istatistik | araç | oyun | kumar | ekonomi | toplum
  // worksWhenMuted: true,  .sus ile susturulmuş grupta da çalışır (yalnızca .konuş)
  async execute({ sock, from, msg }) {
    await sock.sendMessage(from, { text: 'Selam!' }, { quoted: msg })
  }
}
```

`execute()` şunları alır: `sock, msg, args, text, from, sender, parsed, commands, isOwner`.
Ayrıntı ve komut sözleşmesinin tamamı için `CLAUDE.md`'ye bakın.

## Klasör yapısı

```
index.js        Giriş noktası: Baileys soketi, QR, yeniden bağlanma
lib/            Paylaşılan yardımcılar (parse, router, sticker, ses, db, stats,
                bekleme süresi, susturma, hesap makinesi)
commands/       Her komut ayrı dosya; index.js klasörü otomatik tarar
games/          Oyun mantığı ve oyun havuzları (.kelime, .kimim, .quiz, .blackjack, .mayın, .kule, .wordle…)
panel/          Web paneli: bottan ayrı süreç (istatistik, kumarhane, sosyal bölüm, yönetim)
test/           Otomatik testler (npm test)
data/           İçerik havuzları (JSON) + stats.db (sayaçlar, XP, banka, borsa…) + yedek/
auth/           Baileys oturum dosyaları — commit edilmez
temp/           Medya işleme geçici dosyaları — işlem sonrası silinir
```

`data/*.json` dosyaları elle yazılan içerik havuzlarıdır (şaka, fal, roast…).
Biçim: düz string dizisi. Yeni içerik eklemek = dosyaya satır eklemek.

## Güvenlik

**`auth/` ve `.env` asla commit edilmez.** `auth/` içindeki oturum dosyaları telefon
numaranızı ve WhatsApp kimlik anahtarlarınızı taşır; sızması hesabın başkası
tarafından ele geçirilmesi demektir. `data/stats.db` de commit edilmez, çünkü grup
üyelerinin JID'lerini içerir, `data/yedek/` de aynı veriyi taşır, `data/medya/` sosyal bölüme yüklenen fotoğraflardır. Hepsi `.gitignore` içindedir — yine de `git status`
öncesi doğrulamak iyi bir alışkanlıktır.

Log seviyesini `debug` yapmayın: Baileys protokol mesajlarını ham haliyle konsola
döker.

WhatsApp resmi olmayan istemcileri hoş karşılamaz. Bu bot tek bir grupta, insan
hızında ve yalnızca yanıt vererek çalışacak şekilde yazılmıştır; kötüye kullanım
(toplu mesaj, otomatik davet, numara tarama) hesabın banlanmasıyla sonuçlanır.

## Sorun giderme

| Belirti | Sebep / çözüm |
|---|---|
| QR basılmıyor, `428 Connection Terminated` | Baileys sürümü. `6.7.24` sabittir, `^` eklemeyin |
| Bot tamamen sessiz, kendi telefonunuzdan komut çalışmıyor | `messages.upsert`'te `append` tipi de işlenmeli (kendi cihazınızdan giden mesaj) |
| `.sticker` video/GIF'te hata veriyor | `ffmpeg` kurulu değil |
| Sticker metninde kutu karakterler | Font eksik: `fonts-dejavu`, `fonts-noto-color-emoji` |
| Her açılışta QR soruyor | Oturum düşmüş. `auth/` sil, yeniden okut |
| Bot bir grupta hiçbir komuta cevap vermiyor | Grup `.sus` ile susturulmuş olabilir. Bir admin `.konuş` yazsın |
| `.hava` "servis cevap vermiyor" diyor | Open-Meteo'ya ulaşılamıyor; bot çökmez, biraz sonra tekrar deneyin |
| `.kelime` "servise ulaşılamıyor" diyor | `sozluk.gov.tr` yanıt vermiyor. Kelime geçersiz sayılmaz, oyun devam eder |
| Panele giriş olmuyor | Giriş yalnızca HTTPS'te çalışır. `.env`'de `PANEL_SIFRE_HASH` dolu olmalı |
| Konsolda `logged out` | Oturum ölmüştür, yeniden bağlanma denenmez. `auth/` temizleyip yeni QR okutun |

## Test

```bash
npm test
```

WhatsApp bağlantısı gerektirmeyen kısımları dener: hesap makinesi, bekleme süresi,
oyun cevapları, XP ve günlük seri, ekonomi (banka, borsa, market, çark), panel,
fotoğraf efektleri, komutların ve `data/*.json` havuzlarının biçimi. Gerçek `data/stats.db`'ye dokunmaz. Yeni komut ya da havuz
satırı ekledikten sonra çalıştırmak, botu açmadan önce hataları yakalar.

Mesaj gönderme, medya indirme ve grup davranışı canlı bağlantıyla elle
doğrulanır: adım adım liste `CLAUDE.md` → **Elle Doğrulama** bölümündedir.
