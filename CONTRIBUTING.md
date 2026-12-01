# Katkı rehberi: soru ekleme kuralları

Soru eklemek için yalnızca `src/data/questions/<kategori>.json` dosyasını düzenlemen yeterli. Şema ve örnek için [README](README.md#yeni-soru-nasıl-eklenir) dosyasına bak.

## Biçim kuralları (otomatik doğrulanır)

`npm run validate:questions` ve `npm test` şu kuralları kontrol eder; ihlal varsa hatalı soruyu `id` ile raporlar ve sıfırdan farklı kodla çıkar.

- Dosya geçerli JSON ve bir soru dizisi olmalı; her soru şemaya uymalı (fazladan alan yok).
- `id` benzersiz ve `<kategori>-<3 haneli no>` biçiminde; `category` dosya adıyla aynı ve `categories.json`'da tanımlı.
- `single` ve `multiple` sorularda **tam 5 şık** ve **5 şık açıklaması** (`optionExplanations`) bulunur.
- `single`: tam 1 doğru. `multiple`: en az 2 doğru ve en az 1 yanlış şık.
- `answer` indeksleri geçerli ve tekrarsız.
- Aynı soruda tekrar eden veya boş şık yok.
- **"Hepsi" / "Hiçbiri" / "Yukarıdakilerin hepsi" gibi şıklar kullanılmaz** (şıklar karıştırıldığı için anlamsızlaşır).
- Soru metni "yukarıdaki", "önceki soru" gibi başka soruya bağlı ifadeler içermez.
- Her kategoride en az 10, toplamda en az 180 soru; zorluk dağılımı kabaca %40 kolay, %40 orta, %20 zor (±10 puan).
- Doğru şıkların açıklaması `Doğru` ile başlar (ör. "Doğru: ...").
- SPEC bölüm 5'te listelenen her kavram ilgili kategoride en az bir soruda geçer (`tests/data/coverage.test.ts`).

## İçerik kuralları (gözden geçirmede kontrol edilir)

- **Teknik doğruluk en öncelikli gereksinimdir.** Emin olmadığın bilgiyi soru yapma. ROS 2 bilgileri [docs.ros.org](https://docs.ros.org), Gazebo bilgileri [gazebosim.org](https://gazebosim.org) ile uyumlu olmalı.
- Belirli bir ROS 2 sürümüne özgü ayrıntılardan (komut çıktısı biçimi, sürüme göre değişen varsayılanlar) kaçın; kavramı sor.
- Çeldiriciler **makul** olmalı: konuyu bilmeyeni yanıltmalı, bileni yanıltmamalı.
- Ezber yerine anlamayı ölçen senaryo soruları tercih et ("şu durumda hangisi kullanılır / ne olur?").
- Arayüz ve sorular Türkçe; teknik terimleri ilk geçtikleri yerde İngilizce karşılığıyla ver (ör. "kapalı çevrim (closed loop)").
- `explanation` 1–3 cümle olmalı; neden doğru olduğunu ve varsa yaygın yanılgıyı anlatmalı.
- Şık açıklamaları tek cümlelik olmalı ve o şıkkın neden doğru/yanlış olduğunu söylemeli.
- Kod, komut ve dosya adlarını `ters tırnak` içine al; arayüz bunları kod olarak gösterir.
- Doğru şıkkın yerini çeşitlendir; arayüz şıkları her testte zaten karıştırır.

## Zorluk ve puan

| Zorluk   | Puan | Ne zaman?                                                                  |
| -------- | ---: | -------------------------------------------------------------------------- |
| `easy`   |    1 | Tanım ve temel kavram                                                      |
| `medium` |    2 | Kavramı bir senaryoya uygulama                                             |
| `hard`   |    3 | Birden çok kavramı birleştirme, hesap veya ince ayrım; çok doğrulu sorular |

## Kod katkısı

- `npm run lint`, `npm test`, `npm run validate:questions` ve `npm run build` hatasız geçmeli (CI aynı adımları çalıştırır).
- `src/engine/` saf TypeScript kalmalı: React'e bağımlı olmamalı, `localStorage` erişimi yalnızca `history.ts`'te olmalı.
- Yeni soru tipi eklemek için `QUESTION_TYPES`'a tipi ekle, `scoring.ts`'teki `STRATEGIES`'e bir strateji ve `loader.ts`'e doğrulama kuralı yaz; mevcut tiplerin koduna dokunmana gerek yok.
