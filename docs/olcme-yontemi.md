# Ölçme yöntemi (`@akredit/olcme`, hesap sürümü `olcme-1.4.0`)

Bu belge ölçme motorunun hesapladığı her sayının formülünü, parametrelerini ve yorumlama sınırlarını verir. Raporlardaki ÇK/PÇ sayıları yalnız bu hesaplardan gelir; yapay zekâ sayı üretmez.

## Girdi

`DersOlcmeVerisi` (`@akredit/cekirdek`): ders çıktıları (ÇK), ölçme araçları (ağırlık %), sorular (tam puan, ÇK eşlemeleri ve ağırlıkları), öğrenci puanları (takma adla). `puan: null` öğrencinin o araca girmediğini gösterir. Girdi hesaptan önce kanonik sıraya konur (araç, soru, öğrenci, eşleme kodlarına göre), bu yüzden girdi sırası sonucu ve `girdiOzeti`ni etkilemez.

## Formüller

**Eşleme ağırlığı.** Bir sorunun eşleme ağırlıkları toplamı 1'e normalleştirilir: `w(s, ÇK) = ağırlık / Σ ağırlık`. Sıfır ve negatif ağırlıklar yok sayılır.

**ÇK başarısı (öğrenci).**
`başarı(ö, ÇK) = 100 · Σ puan(ö, s)·w(s, ÇK)·k(a) / Σ tamPuan(s)·w(s, ÇK)·k(a)`
Toplam, öğrencinin girdiği araçlardaki (en az bir sayısal puan) ve tam puanı > 0 olan sorular üzerindendir. Varsayılan (`aracAgirligiKullan: false`) budur: ÇK'ya eşli soruların ham puanları toplanır, tam puanı büyük araç baskın olur. `aracAgirligiKullan: true` ile (olcme-1.2.0) araç başına oran ders notundaki ağırlıkla ortalanır: `başarı = 100 · Σ_a ağırlık(a)·(pay_a/payda_a) / Σ_a ağırlık(a)`, yalnız ÇK'yı ölçen ve öğrencinin girdiği araçlar. Elle örnek: kısa sınav %30 (tam 10, alınan 10), final %70 (tam 100, alınan 40): ham 50/110 = 45,5; araç ağırlıklı 0,3·1 + 0,7·0,4 = 58,0. Herkese açık MCP'de `ck_pc_hesapla` parametresidir, varsayılanı kurucu kararına kadar false; kullanılan yöntem sonuçta ve imzalı kayıtta yazar. Girmediği araçların soruları paydaya katılmaz: girilmeyen sınav ÇK için kanıt değildir, ÇK'yı ölçülen performanstan hesaplar. Ders notunda ise girilmeyen araç 0 sayılır (not, kurumun not yönetmeliğine göre verilen sonuçtur). Bu ayrım bilinçlidir (konsey2 15): ÇK başarısı ile ders notu kısmen katılan öğrencide farklı olabilir. Girdiği araçta puan satırı olmayan soru 0 sayılır. Paydası 0 olan öğrenci o ÇK'da ölçülmemiştir (`null`).

**ÇK başarısı (ders).** Ölçülen öğrenciler üzerinden ortalama, ortanca, örneklem standart sapması (n − 1; n < 2 için `null`) ve eşiği (varsayılan 60) geçen öğrenci oranı.

**Araç düzeyi yedek yöntem.** Sorusu olmayan araç, `aracTamPuani` (varsayılan 100) tam puanlı ve `aracEslemeleri` ile eşlenmiş tek bir sanal soru (`no: "*"`) gibi hesaplanır. Sonuçta `yontem`: `soru`, `arac` ya da `karma`.

**Ders içi PÇ.** `PÇ = ort_ö PÇ(ö)`, ölçülen öğrencilerin öğrenci düzeyindeki PÇ'lerinin ortalaması (aşağıda); eşiği geçen oran da aynı öğrencilerden hesaplanır (olcme-1.4.0, konsey2 15). Her öğrenci bütün katkılı ÇK'larda ölçüldüyse bu `Σ_ÇK ort(ÇK)·katkı / Σ katkı` ile aynıdır; önceki sürüm her ÇK'nın ortalamasını kendi öğrenci kümesinden alıyordu, değer ile oran farklı kümelerden gelebiliyordu. Elle örnek: F.S3 çıkarılmış örnekte o5 ÇK1'de ölçülmez; PÇ1 öğrenci başına 100; 74,375; 50; 30,625; 60 → 63,0 (eski formül 63,3125), oran 3/5. Yalnız 1-5 puanlı hücreler ve ölçülmüş ÇK'lar. `iliskisiz` ve `yetersiz_kanit` hücreleri katılmaz.

**Öğrenci düzeyinde PÇ ve eşiği geçen oran.** Her öğrenci için `PÇ(ö) = Σ_ÇK başarı(ö, ÇK)·katkı / Σ katkı` (öğrencinin ölçüldüğü ÇK'lar). Sonuçta yalnız pay (`esikGecenSayisi`: eşiği geçen), payda (`olculenOgrenciSayisi`) ve oran (`esikGecenOrani`) kalır; öğrenci puanları bellekte hesaplanır, kayda girmez. `oranHedefi` (0-100) verilirse ÇK ve PÇ için `oranHedefiKarsilandi` yazılır: ortalaması eşiği geçen ama öğrencilerinin önemli kısmı eşik altında kalan çıktı böyle görünür. Hedef iki parçalıdır: değer eşiği (`esik`) ve oran hedefi (`oranHedefi`).

**Küçük grupta gizleme.** Paylaşılan sonuçta (`kucukGrupGizle`, `ck_pc_hesapla`, `program_pc_hesapla`) her oran kendi n'ine bakar: ÇK için o ÇK'nın ölçüldüğü öğrenci sayısı, PÇ için ölçülen öğrenci sayısı, ders notu için değerlendirilen öğrenci sayısı. n < 5 ise ortalama, ortanca ve standart sapma `null` (ders notunda ayrıca en küçük, en büyük ve çeyrekler), "Küçük grup: gizlilik için gösterilmedi." notu. n < 10 ise oran 5 puana yuvarlanır ve oranın payı (eşiği geçen sayısı) `null` olur. Hedef karşılaştırmaları yuvarlanmamış değerle yapılır. Sınırlar: (1) n < 20'de 0,05 adımı 1/n'den küçüktür; n bilinirse yuvarlanmış oran payı yine tek değere indirir. Yuvarlama gösterimden kesinliği kaldırır, sayıyı gizlemez; tek öğrenciyi koruyan n < 5 gizlemesidir. (2) İmzalı kayıt n ≥ 5 PÇ satırında ham pay ve paydayı taşır (program birleştirmesi için gerekir); n < 5 satırı açık yazmaz, sunucu anahtarıyla mühürler (`kucukGrup`, konsey2 4). `program_pc_hesapla` mührü açar, küçük dersin kendi değerini göstermez; PÇ yalnız küçük derslerden ve toplam n < 5 ise program değeri, oranın paydası 5'ten azsa oran gösterilmez. Büyük bir dersle birleşen küçük dersin değeri, büyük dersinki biliniyorsa ortalamadan çıkarılabilir. (3) Histogram ve harf dağılımı küçük grupta da gösterilir.

**Program PÇ.** `Σ_ders PÇ_ders·a / Σ a`; `a` = 1 (eşit), AKTS ya da dersin o PÇ'ye ortalama katkı puanı (`katkiToplami / ckSayisi`; olcme-1.3.0, önceden katkı toplamıydı ve ÇK sayısıyla büyüyordu). Elle örnek: A dersi 6 ÇK × 3 → 18/6 = 3, B dersi 2 ÇK × 5 → 10/2 = 5. Sonuç katkı veren dersleri, ağırlıklarını, ders ve öğrenci sayısını taşır. Herkese açık MCP'de `program_pc_hesapla` aracıdır (0.9.0): ders sonuçları `ck_pc_hesapla`'nın imzalı `programKaydi`'sinden gelir (asistan sayıyı değiştiremez; imza bozulur), eski dönem sonuçları her sayısı kanıt metninde geçen "beyan" olarak girer ve sonuçta öyle işaretlenir. Kayıttaki ders değeri iki ondalığa yuvarlanıp imzalanır (kopyalanan kayıt bozulmasın, 0.9.1); program değeri bir ondalıkla gösterilir (yarım sıfırdan uzağa, iki yönde simetrik: -2,25 → -2,3, 72,45 → 72,5; konsey2 15), hedef karşılaştırması yuvarlanmamış değerle yapılır. Program oranı pay ve paydalar toplanarak birleşir: `Σ eşiği geçen / Σ ölçülen ders-öğrenci kaydı` (aynı öğrenci her derste ayrı sayılır; sonuç mezun düzeyi değil, ders-öğrenci kaydı tabanlıdır). Pay ve paydası olmayan (beyanlı ya da eski) ders orana katılmaz, `oranDersSayisi` kaç dersin katıldığını söyler. Program `oranHedefi` ayrı bir parametredir. Sonuçtaki `ogrenciSayisi` ders-öğrenci kaydı sayısıdır, kişi sayısı değildir. Birleştirme bulguları (konsey 12): farklı `hesapSurumu` taşıyan kayıtlar `surum_karisik`, güncel olmayan sürümlü kayıt `eski_surum`, araç ağırlıklı ile ham hesabın karışımı `yontem_karisik`; dersin `az-ogrenci` (ya da 10'dan az öğrenci), `ck-tek-soru` ve `arac-dusuk-guvenirlik` işaretleri imzalı kayda (`zayifDayanak`) girer ve programda `zayif_dayanak` bulgusu olur. Birleştirme durmaz, karar programındır. Tarayıcı içi araçlarda (`/deneyin`) aynı hesap, aynı oturumda hesaplanan derslerle yapılır (sunucu imzası yok, veri tarayıcıdan çıkmaz).

**Girmeyen öğrenci.** Hiçbir araçta sayısal puanı olmayan öğrenci `girmeyenSayisi` ile ayrı sayılır; not dağılımına, harf dağılımına, örnek kâğıtlara ve `ogrenciSayisi`'na (değerlendirilen öğrenci) girmez. ÇK'da zaten ölçülmemiştir (`null`), ÇK `n`'ini değiştirmez. Devamsızı 0 saymak isteyen kurum `girmeyeniSifirSay: true` verir; o zaman bu öğrenciler notu 0 olarak dağılıma ve `ogrenciSayisi`'na girer. Herkese açık MCP'de `ck_pc_hesapla` iki sayıyı da döndürür ve `girmeyeniSifirSay` seçeneğini alır; `/deneyin` sonucu ve CSV'si girmeyen sayısını ayrıca yazar.

**Eşik karşılaştırması.** Bütün eşik karşılaştırmaları (ÇK eşiği, geçme notu, harf alt sınırı, program hedefi) `esikGecti(x, eşik) = x ≥ eşik − 1e-9` ile yapılır; kayan nokta artığı (ör. 100·(9·1/7)/(15·1/7) = 59,99999999999999) eşiği düşürmez.

**Ders notu.** `not = 100 · Σ_a ağırlık(a)·(alınan(a)/tam(a)) / Σ_a ağırlık(a)`. Değerlendirilen öğrencinin girmediği araç 0 sayılır. Ağırlıklar toplamı 100 değilse not 100'e oranlanır ve uyarı verilir. İstatistikler: ortalama, ortanca, sd (n − 1), en küçük/büyük, çeyrekler (doğrusal aradeğer, R tür 7), histogram (`[alt, üst)`, son aralık üstü içerir), harf dağılımı, geçme oranı. Varsayılan harf tablosu ve geçme notu (60) **örnektir**, hiçbir kurumun resmî tablosu değildir.

**Madde analizi** (araca giren öğrenciler):
- Güçlük `p = ort(puan)/tamPuan`.
- Ayırt edicilik `D = (ort_üst − ort_alt)/tamPuan`; gruplar araç toplamına göre üst ve alt `max(1, round(0,27·n))` öğrenci (eşitlikte takma ad sırası).
- Düzeltilmiş madde-toplam korelasyonu: madde ile (araç toplamı − madde) arasında Pearson.
- Cronbach alfa `α = k/(k−1)·(1 − Σ var(madde)/var(toplam))`; iki puanlı maddelerde KR-20'ye eşittir. k < 2 ya da toplam varyansı 0 ise `null`.

## Bulgular (işarettir, yargı değildir)

| Kural | Düzey | Koşul |
|---|---|---|
| `ck-olculmemis` | uyarı | ÇK'yı ölçen soru yok |
| `ck-tek-soru` | bilgi | ÇK tek soruyla ölçülüyor |
| `ck-esik-alti` | uyarı | ÇK ortalaması eşiğin altında |
| `soru-eslemesiz` | uyarı | soru hiçbir ÇK'ya eşlenmemiş |
| `esleme-bilinmeyen-cikti` | uyarı | derste olmayan ÇK'ya eşleme |
| `soru-tam-puan-sifir` | hata | tam puan 0; hesaplardan çıkarıldı |
| `arac-agirlik-toplami` | uyarı | araç ağırlıkları toplamı ≠ 100 |
| `soru-cok-kolay` / `soru-cok-zor` | bilgi | p > 0,90 / p < 0,20 |
| `soru-puan-eksik` | uyarı | araca girenlerin en az yarısında sorunun puan satırı yok (0 sayıldı) |
| `soru-negatif-ayirt` | uyarı | D < 0 |
| `arac-dusuk-guvenirlik` | uyarı | α < 0,60 |
| `arac-guvenirlik-tanimsiz` | bilgi | α hesaplanamadı (değişkenlik yok) |
| `pc-katkisiz` | bilgi | PÇ'ye katkı veren ölçülmüş ÇK yok |
| `az-ogrenci` | uyarı | n < 10: istatistikler yorumlanmamalı |

## Örnek kâğıtlar ve yeniden üretilebilirlik

En yüksek, ortanca (artan sırada `⌊(n−1)/2⌋`. sıra) ve en düşük notlu öğrencinin takma adı; eşitlikte takma ad sırası. Her sonuç `hesapSurumu` ve `girdiOzeti` (kanonik girdi + parametrelerin SHA-256'sı) taşır.

## Küçük elle hesaplanmış örnek

İki öğrenci, bir araç (%100), iki soru: S1 (tam 10, ÇK1), S2 (tam 10, ÇK1 ve ÇK2 eşit). Puanlar: a = (8, 6), b = (4, 10).
- ÇK1, a: (8 + 0,5·6)/(10 + 0,5·10) = 11/15 = 73,3; b: (4 + 5)/15 = 60. Ders ÇK1 = 66,7.
- ÇK2, a: 6/10 = 60; b: 100. Ders ÇK2 = 80.
- Matris PÇ1: ÇK1 = 4, ÇK2 = 2 → PÇ1 = (66,7·4 + 80·2)/6 = 71,1.
- Notlar: a 70, b 70.

Testlerdeki 5 öğrenci, 2 araç, 6 soru, 3 ÇK, 4 PÇ'lik örnek ve adımları: `packages/olcme/test/ornek.ts`, `ders.test.ts`.

## Yorumlama sınırları

- **ÇK × PÇ matrisi tasarım uyumunu gösterir, başarı ölçmez.** PÇ sağlanma değeri, matrisin öngördüğü katkıların ölçülen ÇK başarısıyla ağırlıklandırılmasıdır; matris yanlışsa sonuç da yanlıştır.
- Eşleme kalitesi sonucu belirler; tek soruyla ölçülen ÇK güvenilir değildir.
- n < 10 için dağılım ve madde istatistikleri yorumlanmamalıdır.
- Program PÇ değeri derslerin ortalamasıdır; aynı öğrenci birden çok derste sayılır.

## Sürüm geçmişi

- `olcme-1.4.0`: ders içi PÇ değeri ölçülen öğrencilerin PÇ(ö) ortalaması oldu; değer ve eşiği geçen oran aynı öğrenci kümesinden (konsey2 15). Her öğrenci bütün katkılı ÇK'larda ölçüldüyse sonuç değişmez. Program farkı ve kayıt değeri yuvarlaması simetrik oldu.
- `olcme-1.3.0`: program katkı ağırlığı ortalama hücre oldu (`katkiToplami / ckSayisi`). Ders hesabı değişmedi.
- `olcme-1.2.0`: araç ağırlıklı ÇK formülü araç başına oranların ağırlıklı ortalaması oldu (önceden ham puan ağırlıkla çarpılıyordu); öğrenci düzeyinde PÇ oranı, oran hedefi, küçük grupta gizleme. Varsayılan (ham) hesap değişmedi.
- `olcme-1.1.0`: girmeyen öğrenci ayrı sayılır (`girmeyenSayisi`, `girmeyeniSifirSay`), eşik karşılaştırmasına 1e-9 tolerans, `soru-puan-eksik` uyarısı.
- `olcme-1.0.0`: ilk sürüm.

## Kurumların farklı yöntemleri için parametreler

`esik`, `aracAgirligiKullan`, `oranHedefi`, `gecmeNotu`, `girmeyeniSifirSay`, `harfTablosu`, `histogramSinirlari`, `aracEslemeleri`, `aracTamPuani`, program için `agirlik` (`esit` | `akts` | `katki`). Kurum yöntemi bunlarla anlatılamıyorsa yeni parametre ve yeni `hesapSurumu` gerekir.
