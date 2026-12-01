# ROS 2 & Otonom Sistemler Kavram Testi

ROS 2 ve otonom araçlar/robotlar konusundaki **temel kavram bilgisini** ölçen, tamamen yerel ve çevrimdışı çalışan bir quiz uygulaması.
Her soru **5 şıklıdır**; cevapladıktan sonra hem doğru cevap ve konu açıklaması hem de **her şıkkın neden doğru ya da yanlış olduğunu anlatan kısa açıklama** gösterilir.
Sunucu, veritabanı, hesap veya analitik yoktur; sonuçlar yalnızca tarayıcının `localStorage`'ında tutulur.

Hedef kitle: bilgisayar/elektrik mühendisliği öğrencileri, TEKNOFEST Robotaksi gibi yarışmalara hazırlanan takımlar ve ROS 2'ye yeni başlayan geliştiriciler.

![Soru ekranı: yanlış ve doğru şıklar ile her şıkkın açıklaması](docs/screenshot.jpg)

## Özellikler

- **228 soru, 11 kategori**; her soru 5 şıklı, her şık için kısa açıklama
- Test modları: **Hızlı test** (10 soru), **Kategori testi** (10 / 20 / 30 / tümü), **Tam sınav** (40 soru, kategorilere dengeli, %40 kolay / %40 orta / %20 zor), **Yanlışlarımı tekrar et**
- **Öğrenme modu** (her sorudan sonra açıklama) ve **Sınav modu** (açıklamalar sonda, bitirmeden önce gözden geçirme ekranı)
- Zorluk filtresi, isteğe bağlı süre sınırı (soru başına 60 sn veya toplam süre)
- Soru işaretleme, boş bırakma, soru paleti ile gezinme
- Klavye kısayolları: `1`–`5` şık seç, `Enter` kontrol et / sonraki, `←` / `→` gezinme
- Sonuç ekranı: puan, yüzde, doğru/yanlış/boş, süre, kategori bazlı çubuk grafik (en zayıf 2 kategori vurgulu), soru soru açıklamalı inceleme
- Geçmiş: son testler ve kategori bazında ilerleme, onaylı temizleme, isteğe bağlı kullanıcı adı
- Açık/koyu tema (sistemi izler, elle değiştirilebilir), mobil uyumlu, klavyeyle tamamen kullanılabilir
- Hiçbir dış ağ isteği yok: font, ikon ve veri dahil her şey pakettedir

## Hızlı başlangıç (indir, kur, çöz)

Programlama bilmene gerek yok; aşağıdaki adımları sırayla uygula. İnternet yalnızca kurulum sırasında gerekir; kurduktan sonra uygulama tamamen çevrimdışı çalışır.

### 1. Node.js'i kur (bir kez)

Uygulama [Node.js](https://nodejs.org/) ile çalışır. **24 veya daha yeni** bir sürüm gerekir; önerilen, güncel **LTS** sürümüdür.

- **Windows / macOS:** <https://nodejs.org/> adresinden **LTS** yazan yükleyiciyi indir ve varsayılan ayarlarla kur.
- **Linux (Ubuntu vb.):** <https://nodejs.org/en/download> sayfasındaki talimatları izle (ör. `nvm` ile). `sudo apt install nodejs` genellikle eski bir sürüm kurar; önerilmez.

Kurulduğunu kontrol et (yeni bir terminal / komut istemi aç):

```bash
node -v    # v24 veya üstü yazmalı
npm -v
```

### 2. Projeyi indir

İki yoldan birini seç:

- **Git ile** (Git kuruluysa):

  ```bash
  git clone https://github.com/AbdullahTahaUstunsoy/ros2-otonomi-quiz.git
  cd ros2-otonomi-quiz
  ```

- **ZIP olarak:** GitHub sayfasında yeşil **Code** düğmesi → **Download ZIP**. ZIP'i bir klasöre çıkar, sonra terminali o klasörde aç
  (Windows'ta klasörün içinde boş bir yere sağ tıklayıp **Terminalde aç**; macOS'ta klasörü Terminal simgesinin üzerine sürükle) ya da `cd` ile klasöre gir.

### 3. Bağımlılıkları kur (bir kez)

```bash
npm ci
```

Sonunda `found 0 vulnerabilities` gibi bir satır görürsün. `install-scripts` ile ilgili uyarılar çıkabilir; bunlar uygulamayı etkilemez.

### 4. Uygulamayı başlat

```bash
npm run dev
```

Terminalde `Local: http://localhost:5173/` satırı görünür. Bu adresi tarayıcında aç ve teste başla.
Durdurmak için terminalde `Ctrl + C`. Sonraki seferlerde yalnızca 2. adımdaki klasöre girip `npm run dev` yazman yeterli.

### Güncelleme

Yeni sorular eklendiyse, Git ile indirdiysen proje klasöründe:

```bash
git pull
npm ci
```

ZIP ile indirdiysen yeni ZIP'i indirip 3. adımdan devam et. Çözdüğün testlerin geçmişi tarayıcıda saklandığı için güncellemede kaybolmaz.

### Sık karşılaşılan sorunlar

| Belirti                                         | Çözüm                                                                                                                  |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `node` / `npm` komutu bulunamadı                | Node.js kurulumundan sonra terminali kapatıp yeniden aç.                                                               |
| `Unsupported engine` veya sürüm hatası          | `node -v` 24'ten küçükse nodejs.org'dan güncel LTS'yi kur.                                                             |
| `Port 5173 is already in use`                   | Uygulama başka bir terminalde zaten açık; o terminali bul ve `Ctrl + C` ile kapat ya da doğrudan adresi tarayıcıda aç. |
| Windows'ta `npm` için "betik çalıştırma" hatası | PowerShell yerine **Komut İstemi (cmd)** kullan.                                                                       |

## Gereksinimler

- [Node.js](https://nodejs.org/) güncel LTS (`.nvmrc` → 26; `package.json` → `engines: >=24`)
- veya yalnızca Docker (aşağıya bakın)

## Geliştirici komutları

```bash
npm run dev                 # http://localhost:5173 (yalnızca localhost'a bağlanır)
```

Diğer komutlar:

```bash
npm test                    # birim testleri + soru bankası testleri (Vitest)
npm run validate:questions  # soru bankası doğrulaması (hata varsa sıfırdan farklı kodla çıkar)
npm run lint                # ESLint (uyarı da hata sayılır)
npm run format              # Prettier ile biçimlendirme
npm run build && npm run preview   # üretim derlemesi → http://localhost:4173
```

### Docker ile çalıştırma

Node kurmak istemiyorsanız:

```bash
docker compose up --build
```

Uygulama <http://localhost:4173> adresinde açılır. Port host'ta yalnızca `127.0.0.1`'e açılır; ağdaki diğer cihazlar erişemez.

## Kategoriler

| Kimlik          | Kategori                         |    Soru |
| --------------- | -------------------------------- | ------: |
| `ros2-core`     | ROS 2 temelleri                  |      26 |
| `ros2-build`    | Workspace, paketler ve derleme   |      21 |
| `communication` | İletişim altyapısı: DDS, QoS, ağ |      21 |
| `tf`            | Koordinat sistemleri ve TF       |      19 |
| `tools-sim`     | Simülasyon ve araçlar            |      19 |
| `sensors`       | Sensörler                        |      22 |
| `perception`    | Algılama                         |      19 |
| `localization`  | Konumlandırma ve haritalama      |      21 |
| `planning`      | Planlama                         |      19 |
| `control`       | Kontrol ve araç                  |      22 |
| `autonomy`      | Otonom sistemler genel           |      19 |
| **Toplam**      |                                  | **228** |

Zorluk dağılımı: %40,4 kolay, %42,5 orta, %17,1 zor. Güncel sayılar için `npm run validate:questions` çıktısına bakın.

## Puanlama

- Kolay **1**, orta **2**, zor **3** puan.
- Tek doğrulu sorular: doğruysa tam puan. Çok doğrulu sorular: **ya hep ya hiç** (tüm doğrular işaretli, hiçbir yanlış işaretli değil).
- Boş = 0 puan; yanlış cevap eksi puan getirmez. %70 ve üzeri "Başarılı".

## Yeni soru nasıl eklenir?

Sorular `src/data/questions/<kategori>.json` dosyalarındadır; kod değiştirmeye gerek yoktur. Örnek:

```json
{
  "id": "ros2-core-027",
  "category": "ros2-core",
  "difficulty": "medium",
  "type": "single",
  "prompt": "Uzun süren ve iptal edilebilmesi gereken bir görev için ROS 2'de hangi iletişim yöntemi en uygundur?",
  "options": ["Topic", "Service", "Action", "Parameter", "Timer"],
  "optionExplanations": [
    "Topic sürekli veri akışı içindir; hedef ve iptal kavramı yoktur.",
    "Service tek seferlik istek-cevaptır; ara geri bildirim vermez.",
    "Doğru: action hedef, geri bildirim, sonuç ve iptal sağlar.",
    "Parametre bir yapılandırma değeridir.",
    "Timer bir node içinde periyodik callback çalıştırır."
  ],
  "answer": [2],
  "explanation": "Action uzun görevler için tasarlanmıştır: hedef gönderilir, geri bildirim alınır, sonuç döner ve görev iptal edilebilir.",
  "tags": ["action", "iletişim"]
}
```

| Alan                 | Kural                                                                                           |
| -------------------- | ----------------------------------------------------------------------------------------------- |
| `id`                 | Benzersiz, `<kategori>-<3 haneli no>`                                                           |
| `category`           | `src/data/categories.json`'daki bir kimlik; dosya adıyla aynı olmalı                            |
| `difficulty`         | `easy` \| `medium` \| `hard`                                                                    |
| `type`               | `single` (tek doğru) veya `multiple` (en az 2 doğru, en az 1 yanlış)                            |
| `options`            | **Tam 5 şık**; tekrar eden veya boş şık yok; "Hepsi" / "Hiçbiri" kullanılmaz                    |
| `optionExplanations` | **Zorunlu**, şıklarla aynı sırada 5 kısa açıklama; doğru şıkların açıklaması `Doğru` ile başlar |
| `answer`             | Doğru şıkların 0 tabanlı indeksleri                                                             |
| `explanation`        | Zorunlu; 1–3 cümle, Türkçe                                                                      |
| `tags`               | Kavram etiketleri                                                                               |

Ekledikten sonra:

```bash
npm run validate:questions && npm test
```

Ayrıntılı kurallar için [CONTRIBUTING.md](CONTRIBUTING.md) dosyasına bakın.

## Klasör yapısı

```
src/
├── data/                  # Soru bankası (yalnızca JSON)
│   ├── questions/         # Kategori başına bir dosya
│   └── categories.json    # Kategori adları, açıklamaları, sıraları
├── engine/                # Saf TypeScript, React'e bağımlı değil
│   ├── schema.ts          # Zod şemaları + tipler
│   ├── loader.ts          # JSON yükleme ve doğrulama kuralları
│   ├── selection.ts       # Soru seçme, filtreleme, seed'li karıştırma
│   ├── scoring.ts         # Puanlama (soru tipine göre strateji)
│   └── history.ts         # localStorage geçmişi (her erişim try/catch'li)
├── ui/                    # React bileşenleri, sayfalar, stil
│   ├── session.ts         # Test oturumu durumu (saf reducer)
│   ├── components/
│   └── pages/
└── main.tsx
scripts/
├── read-bank.ts           # Soru bankasını Node'da diskten okur
└── validate-questions.ts  # npm run validate:questions
tests/
├── engine/                # Motor birim testleri
├── ui/                    # Oturum reducer testleri
└── data/                  # Soru bankası şema ve kavram kapsamı testleri
```

## Tasarım kararları ve SPEC'ten sapmalar

Belirsiz noktalarda en basit makul yorum seçildi:

- **Her soru 5 şıklı ve şık açıklamalı.** Proje sahibinin isteğiyle SPEC'teki "3–5 şık" kuralı "tam 5 şık" olarak sıkılaştırıldı ve şemaya zorunlu `optionExplanations` alanı eklendi. Bu yüzden bankada yalnızca `single` ve `multiple` sorular var.
- **SPEC bölüm 6'daki örnek sorular** aynı `id`'lerle bankada; 5 şıklı biçime uyarlandı. `true_false` örnekleri (ros2-core-002, communication-002) aynı kavramı soran tek doğrulu sorulara, `ordering` örneği (autonomy-001) "doğru sıralama hangisi?" sorusuna dönüştürüldü. control-001'deki "Hiçbiri; PID bunu gideremez" şıkkı, SPEC'in "Hiçbiri kullanılmasın" kuralıyla çeliştiği için başka bir çeldiriciyle değiştirildi.
- **Motor `true_false` ve `ordering` tiplerini de destekler** (şema, doğrulama ve puanlama stratejileri + testleri hazır). Bankada bu tipte soru olmadığı için sürükle-bırak sıralama arayüzü (P2) eklenmedi.
- **Tam sınav** zorluk filtresini yok sayar (dağılım sabit %40/%40/%20). "Yanlışlarımı tekrar et", her sorunun en son çözüldüğü testteki durumuna bakar; sonradan doğru çözülen soru listeden çıkar. Yanlış listesine boş bırakılanlar da dahildir.
- **Süre sınırı:** "soru başına" seçilirse her soru için 60 sn verilir; süre dolan soru kilitlenir (sınav modunda sonraki soruya geçilir). "Toplam süre" = soru sayısı × 1 dk; süre dolunca test biter.
- **Kavram sözlüğü (P2)** bu sürümde yok.
- Zorluk dağılımı doğrulamada hedef ±10 puan toleransla kontrol edilir ("kabaca %40/%40/%20").

## Lisans

[MIT](LICENSE)
