# Akredit Konsey Raporu, 2. tur (2026-12-29)

Kapsam: apps/acik-mcp 0.10.0, apps/web, packages/olcme ve packages/cerceveler. İlk turun kurucu kararları, insan işleri ve reddedilen bulguları (review/konsey-2026-12.md) yeniden önerilmedi.

Doğrulama: Başkan dört satırı kendisi okudu ve uzmanların söylediğini doğruladı:
- sunucu.ts:197-200 ve 212-214: `hazirla` hata dönerse `supheliAlani` hiç çalışmıyor.
- gizlilik.ts:56-63: PÇ `deger` alanı gizlenmiyor.
- kisisel-veri.ts:152: düzenli ifade tembel `[\s\S]*?` biçiminde ve kapanmamış `<tr>` ile ikinci dereceden yavaşlıyor.

Öbür bulgularda kanıt uzmanların dosya:satır gösterimine ve kendi çalıştırdıkları betiklere dayanıyor. Bunların her biri, iş başlamadan önce testle yeniden üretilmeli.

## Yapılacaklar (öncelik sırasıyla)

1. **Reddedilen girdide talimat taraması hiç çalışmıyor (yüksek).** Bu bulgu güvenlik #2 ile kod #1'in birleşimidir. sunucu.ts:197-198 ve 212-213'te önce `hazirla` çağrılıyor, kişisel veri ya da şema hatasında araç hemen dönüyor ve peşin onay belirteci geçerli kalıyor. Tarama ham girdi üzerinde `hazirla`dan önce yapılmalı. Hata yolunda da `supheliMetinGoruldu` ve iptal uygulanmalı. Bunu bir regresyon testi sabitlemeli.
2. **Kapanmamış `<tr>`, yorum ve betik etiketleri ikinci dereceden yavaşlama yapıyor (yüksek).** Yeri kisisel-veri.ts:152, 66 ve 67.
   - Etki: yaklaşık 480 KB'lık tek bir hesapsız istek süreci 9-15 saniye kilitliyor.
   - Çözüm: düzenli ifade yerine indexOf ile doğrusal tarama.
   - Test: süre sınırlı bir test eklenmeli.
3. **Toplu JSON-RPC isteği ana hız kovasını atlatıyor (yüksek).** http.ts:204 her HTTP isteği için tek jeton düşüyor, gövdedeki ileti sayısına bakmıyor.
   - İleti sayısı kadar jeton düşülmeli ya da toplu istek küçük bir üst sınırla reddedilmeli.
   - kaynak_dogrula kotası, istek reddedildiğinde geri verilmeli.
   - Günlüğe ileti sayısı ve araç adları yazılmalı (http.ts:156).
4. **Küçük grup gizlemesi PÇ değerini açık bırakıyor (yüksek).** gizlilik.ts:56-63'te n<5 iken PÇ `deger` alanı ve oran görünüyor. Ayrıca programKaydi aynı yanıtta ham pay ve paydayı taşıyor. Tek öğrencili bir birim testi eklenmeli.
5. **ÖDR iskeleti KANIT_LISTESI'ni kullanmıyor (yüksek).** araclar.ts:476 her ölçütte `DOĞRULANMADI` döndürüyor. Oysa olcut_getir aynı ölçüt için resmî kanıt maddesini veriyor, yani iki araç çelişiyor.
6. **6. seçenekteki araç listesinin numaraları ana menüyle çakışıyor (yüksek).** promptlar.ts:187-195 araç listesini 1'den 11'e numaralıyor, `odak` ise yalnız menu ve 1-6 alıyor. Hoca listeden 3'ü seçince model ÇK/PÇ akışını açıyor, 7-11 ise reddediliyor. Listeye ayrı bir ad alanı verilmeli ve "6 sonra 3" ile "6 sonra 10" testleri eklenmeli.
7. **`kullaniciMesaji` için 500 karakter sınırı yapıştırılan tabloyu reddediyor (yüksek).** promptlar.ts:551. Sınır reddetmek yerine metni kesmeli. `girdiGeldi` kararı kesmeden önceki uzunluğa göre verilmeli.
8. **/mcp için sağlık denetimi ve izleme yok (yüksek).** web.Dockerfile HEALTHCHECK'i yalnız `/` adresine bakıyor ve gatus.yml'de mcp geçmiyor. route.ts'deki kurulum hatası /mcp'yi süreç yeniden başlayana kadar kalıcı 503'e düşürüyor ve bunu kimse fark etmiyor.
   - Gatus'a /mcp için bir `tools/list` denetimi eklenmeli.
   - Bir sağlık ucu eklenmeli ve HEALTHCHECK bu uca bakmalı.
9. **olcut_getir program çerçevelerinde de olgunluk_duzeyleri'ne yönlendiriyor (yüksek).** araclar.ts:327. `sonrakiAdim` metni `olgunlukDuzeyiVar` değerine bağlı üretilmeli.
10. **obs_karsilastir normalleştirmesi doğruyu yanlış, yanlışı doğru gösterebiliyor (orta).** Yeri bologna.ts:1909-1923 ve 1983. Dört ayrı açık var:
    - HTML varlıkları (`&amp;` gibi) çözülmüyor.
    - Beklenen değerdeki `<...>` metni etiket sanılıp siliniyor.
    - 1-2 karakterlik değerler hiç doğrulanmıyor ve `bos` sayılıyor.
    - Parça arama alt dize ile yapılıyor, bu yüzden "14 4" ile "14 42" eşleşiyor.
11. **Talimat taramasının kapsamı ve kalıpları yetersiz (orta).** Bu madde güvenlik #1 ile #3'ün birleşimidir.
    - obs_karsilastir'ın geri okuduğu sayfa taranmıyor.
    - Kalıplar ek ve yazım değişiklikleriyle, sıfır genişlikli karakterle ve tam genişlikli harfle atlatılıyor.
    - Çözüm: NFKC normalleştirmesi, Cf sınıfı karakterlerin ayıklanması, kök ve ek biçiminde yazılmış kalıplar.
12. **Peşin onay sayacı ve bellek sorunları (orta).** pesin-onay.ts ve bologna.ts:2340 ile 2454.
    - bologna_toplu_ozet, onayı reddettiği hâlde dersleri sayaçtan düşüyor.
    - Sayaç, sayfadan doğrulanan kod yerine ajanın verdiği kodla sayıyor.
    - İptal listesi ve ders sayacı hiç budanmıyor, süreç uzadıkça büyüyor.
13. **Peşin onay ret metni ve `dur` komutu (orta).** Bu madde UX #3 ile #4'ün birleşimidir.
    - Ret metni hocaya "az önce okunan bir sayfa" diyerek yanlış neden gösteriyor. Bayrak süreç geneli olduğundan başka bir kullanıcının girdisi de onu kaldırabiliyor.
    - Hocaya "vazgeçmek için dur yazın" deniyor, ama `dur` sunucuda belirteci iptal etmiyor.
14. **KVKK sezgisinin açıkları (orta).**
    - kaynak_dogrula kişisel veri denetimini tümden kapatıyor (`yok` kapsamı) ve metin üç yurt dışı kataloğa gidiyor.
    - Öğrenci listesi sezgisi küçük harfli, tırnaklı CSV ve tek satıra dizilmiş listeleri atmıyor.
    - not_tablosu_ayristir 6 haneli ve harf önekli öğrenci numaralarını geçiriyor.
    - Liste ayıklaması `tam` kapsamda çalışmıyor.
15. **Ölçme yöntemi tutarlılığı (orta).**
    - Girilmeyen sınav ÇK hesabında atlanıyor, ders notunda 0 sayılıyor. Sonuç: FF alan öğrenci ÇK'ları geçmiş görünüyor (ders.ts:199 ile 241).
    - Ders PÇ değeri ile oranı farklı öğrenci kümelerinden hesaplanıyor.
    - Gösterim yuvarlaması negatif farkı yanlış yöne yuvarlıyor.
    - Öneri: yöntem seçimi hesapSurumu ve docs/olcme-yontemi.md ile belgelensin.

### Küçük ve sonraya bırakılabilir işler

- npm iş akışında elle tetiklenen yayına `refs/heads/main` koşulu eklenmeli.
- Web imajının Node sürümü özetle sabitlenmeli ve kurulum betikleri sınırlanmalı.
- hiz-siniri belgesindeki başlık önceliği kodla uydurulmalı.
- index.ts'teki `export *` kaldırılmalı, testlere özel sıfırlama işlevi genel API'den çıkarılmalı.
- `programKaydiDogru` ölü kod olarak kaldırılmalı.
- `as unknown as` dönüşümü yerine tipi silinmiş bir araç tipi ve `satisfies` kullanılmalı.
- Kurum böleni verildiğinde araçlar arasındaki kabul aralığı farkı giderilmeli.
- Program iskeletinde kod olarak dönen başlıklar (FEDEK: "3.1.") düzeltilmeli.
- FEDEK şablonuna sürüm farkı notu eklenmeli.
- Niyet çözümünde kaynakça ve "raporumu denetle" kalıpları eklenmeli.
- /deneyin canlı bölgeleri her zaman DOM'da tutulmalı (WCAG 4.1.3).
- Dil denetimi akışındaki "göndermeden önce" sözü düzeltilmeli ve kişisel veri uyarısı eklenmeli.

## Kurucu kararları

- **Peşin onay durumu nerede tutulacak?** Seçenekler şunlar:
  - Tek süreçli dağıtımı belgelemek ve bunu sabitlemek.
  - Durumu paylaşılan bir depoya taşımak.
  - Bayrağı ve sayacı belirteç ya da oturum kimliğine bağlamak.

  Belirtecin OBS ana bilgisayarına ve ders listesine HMAC ile bağlanıp bağlanmayacağı da bu kararın parçası.
- **Girilmeyen ölçme aracı ÇK hesabında nasıl sayılacak?** Ya 0 sayılır ve ders notuyla tutarlı olur, ya da yeniden normalleme sürer ve eksik araç bulgusu verilir. Bu bir yöntem kararıdır.
- **MCP toplu isteği tümden kapatılsın mı?** 2025-06-18 protokolü batch'i kaldırdı. Seçenekler tümden kapatmak ya da sınırla izin vermek.

## İnsan gerektiren işler

- FEDEK sitesinde 4.1 ölçütleriyle uyumlu yeni bir ÖDR şablonu olup olmadığına bakılmalı.
- Canlı dağıtımın kaç kopya çalıştığı Coolify'da doğrulanmalı (DOĞRULANMADI).
- GitHub'daki `npm` ortamına "yalnız main dalı" kısıtı konmalı.
- Köken kilidi ve doğrudan istek sınaması: ilk turda altyapı yöneticisine verilmişti, durum aynı.

## Reddedilen ya da daraltılan bulgular

- **SRE #4'ün deneme senaryosu kısmı.** İlk turda zaten önerilmişti, yeniden öneri sayıldı. Yalnız belge düzeltmesi kaldı.
- **Akreditasyon #3.** "Yeni şablon var mı" sorusu insan işi. Yalnız sürüm notu ekleme kısmı depoda yapılabilir.
- **Güvenlik #1.** Yüksekten ortaya indirildi. Konsey kalıp listesini zaten ikincil savunma saymıştı.
- **Güvenlik #4 ve kod #3.** Ciddiyet düşüğe indirildi. Biri doğrulanmamış bir dağıtım varsayımına, öbürü sınırlı bir büyümeye dayanıyor.
- **Güvenlik #6.** Süreç geneli bayrak dosyada "bilinen sınır" olarak yazılmış. Bu tarafı yeni değil; yalnız ret metni kısmı 13. maddeye alındı.

## Yeni uzmanlıklar

- **Başarım ve hizmet engelleme.** Tek iş parçacıklı Node sürecinde düzenli ifade maliyeti ve CPU tüketimi. Bu turda eleştirmen tanımladı; 2. ve 3. maddeler bu alandan geldi.
- **Gözlemlenebilirlik.** Önerilen bir alan: günlük kaydının içeriği ve canlı ürünün sentetik denetimi.
