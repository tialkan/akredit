# Konsey 3. tur raporu (2026-12-30)

Bu raporun dayanağı uzman bulguları, düşmanca doğrulama turu ve eleştirmen turu. Bu oturumda bir şeye daha baktım: program-pc.ts:351'deki "Sınır" yorumu ve önceki iki tur dosyası. Dosyalara dokunmadım.

## Yapılacaklar (öncelik sırasıyla)
1. obs_karsilastir kısa ya da salt sayı olan beklenen değeri sayfanın herhangi bir yerinde bulunca "eslesti" diyor (bologna.ts:1936-1939, 1996-2004). Yüksek.
2. Beyan denetimi alt dizeyle çalışıyor: "PÇ1" kodu "PÇ10" içinde bulunuyor ve değer hangi PÇ'nin olursa olsun kabul ediliyor (program-pc.ts:237-247). Yüksek.
3. ck_pc_hesapla'daki ANONIM kuralı adları ve 6 haneli numaraları geçiriyor (araclar.ts:621). "tam" kapsam tek sözcüklü adı tanımıyor (kisisel-veri.ts:142). Yüksek.
4. Toplu kayıtta "1" yazılınca hem "hepsini kaydet" hem "1. ders" anlaşılabiliyor. Listede "0) Menüye dön" seçeneği de yok (bologna.ts:2531-2539). Yüksek.
5. Ders düzeyinde n<5 gizlemesi ÇK oranını, geçme oranını, harf dağılımını ve histogramı açık bırakıyor (gizlilik.ts:47-82). Yüksek.
6. MÜDEK ve FEDEK ÖDR iskeleti alt ölçüt kanıtlarını ve 3.Cx program çıktılarını düşürüyor. EPDAD'da ornekKanitlar hiç gösterilmiyor (odr-sablon.ts:126-138, araclar.ts:381-410, 491). Yüksek.
7. Peşin onay belleği yeniden başlatmada sıfırlanıyor, imza anahtarı ise aynı kalıyor. Sonuç: iptal edilmiş belirteç yeniden geçerli oluyor ve ders sayacı sıfırlanıyor (pesin-onay.ts:68-87, kaynak-dogrula.ts:61-86). Orta.
8. "dur" süreçteki bütün belirteçleri iptal ediyor (pesin-onay.ts:175-185). Öte yandan "durun", "bekle" ve "yapma" durdurma sayılmıyor (promptlar.ts:501). Orta.
9. Coolify ile kurulan canlıda /mcp'yi izleyen Gatus yok. İzleme yalnız infra/uretim yığınında duruyor. Orta-yüksek.
10. kaynak_dogrula büyük ya da bozuk yanıtı "katalogda bulunamadı" diye bildiriyor (kaynak-dogrula.ts:245-253). Orta.
11. Niyet çözücü iki yerde yanlış odak seçiyor: menünün 5. maddesi kendi metniyle yazılınca null dönüyor, "ders çıktılarını hesapla" 2. odağa gidiyor (promptlar.ts:484-498). Orta.
12. bologna_alan_rehberi kurum değeri verildiğinde aralığı [hedef, hedef] olarak veriyor, denetim ise ±%10 kabul ediyor (bologna.ts:1017, 171). Orta.
13. CI yalnız amd64 için derliyor, canlı sunucu arm64. Üretim işçi imajı (infra/uretim/isci.Dockerfile) CI'da hiç derlenmiyor. npm yayını elle başlatılınca dal denetimi yapılmıyor (npm-yayin.yml:37-41). Orta.
14. Program PÇ'de iki tutarsızlık var: ders tekrarı anahtarı normalleştirilmeden kuruluyor (program-pc.ts:275), az-ogrenci etiketi ölçülen öğrenciye değil ders öğrenci sayısına bakıyor (327-331). Orta-düşük.
15. Küçük düzeltmeler: denetim.ts:91 ham ondalık yazıyor; iskelet çerçeve adını yalınlaştırmıyor (araclar.ts:581); panelde sabit Ctrl+C geçiyor (bologna-paneli.tsx:44, 58); details kapalıyken seçim yapılıyor; sürüm testi sabit dizeyle karşılaştırıyor. Düşük.

## Kurucu kararları
- **Program PÇ'de küçük dersin değeri geri hesaplanabiliyor** (program-pc.ts:351-392). Kod bu sınırı kendisi kabul ediyor. Ama büyük dersin değeri aynı yanıtta açık durduğu için sınırın koşulu her zaman sağlanıyor. Üç yol var: küçük satırı program ortalamasından çıkarmak, öteki ders değerlerini gizlemek ya da sınırı belgeleyip kabul etmek. Bu, kullanışlılık ile gizlilik arasında bir tercih.
- **Program değeri ile oranın birimi.** Değer ders ortalamalarından, oran kayıt havuzundan hesaplanıyor (program.ts:55-80). Seçenekler: "ogrenci" ağırlığı eklemek ya da farkı yalnız belgelemek.
- **Peşin onay belirtecinin oturuma bağlanması** (Mcp-Session-Id). Bu bir tasarım değişikliği; 7 ve 8. maddelerle birlikte düşünülmeli.
- **Sürüm etiketinin CI'yı beklemeden dağıtması ve temel imajların özetle sabitlenmesi.** Etiketle dağıtım konusu 1. tur kurucu kararına bırakılmıştı (konsey-2026-12.md:230), burada yeniden önerilmiyor.

## İnsan gerektirenler
- GitHub'daki "npm" ortamında dağıtım dalını main ile sınırlamak.
- Sunucu dışında bir çalışma süresi izleme hizmeti açmak.
- arm64 koşucu ya da QEMU maliyetine karar vermek.

## Reddedilenler
- **Kodu bilinmeyen derste peşin onayın ders sınırını atlatması: çürütüldü.** bologna.ts:2342'de KOD_BILINMIYOR_ADIMI, "kaydet" yönergesinin yerine geçiyor; 2521 ve 2571'de de aynı koruma var. Geriye yalnız yanıltıcı bir pesinOnayKaydi alanı kalıyor, bu bir nit.
- **cf-connecting-ip ile hız sınırını atlatmak:** 1. turda altyapı kararına bırakılmıştı.
- **Mührün iki kez açılması:** verimle ilgili bir nit, maddeye konmadı.

## Yeni uzmanlıklar
- **Durum kalıcılığı ve dağıtım ömrü:** 7. madde buradan çıktı.
- **Dış katalog hata anlamı:** 10. madde buradan çıktı.
- **Sonraki tur için öneri:** "çok kiracılı paylaşılan süreç" uzmanlığı. Kapsamı oturumlar arası durum sızıntısı ve hizmet engelleme.