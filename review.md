# Akredit depo incelemesi, ikinci tur (2026-12-22)

Amaç: deponun tamamını okuyup **bozuk, tutarsız, verimsiz ya da artık gereksiz** olan her şeyi bulmak. Emin olunanlar
düzeltilir, geri kalanı kurucunun kararına bırakılır. Bu turda davranış değiştiren her şey listeye gider, koda girmez
(kurucu: "fix what you're sure about and list the rest for me to review").

- Başlangıç: `03a4f4e` (main, origin ile aynı). MCP 0.8.2 canlıda ve npm'de; canlı `/mcp` 22 araç listeliyor.
- İlk tur: [review/2026-11-11/review.md](review/2026-11-11/review.md). O turdan bu yana 20 commit, 231 dosya değişti.
- Açık Dependabot PR'ları: 4, 5, 10, 16, 17, 19 (incelemenin konusu değil; birleştirme kurucu işi).

## Orkestratörün başlangıç bulguları

1. **main'de CI kırmızı (`03a4f4e`).** Tek düşen: `e2e/performans.spec.ts` › `/panel/onaylar`, TBT 314 ms (bütçe 300).
   Sayfa bu commit'te değişmedi; eşik kıyısında kararsız ölçüm. Dependabot PR'larının bir kısmı da aynı yerde kırmızı.
2. Canlı site 200, `/mcp` 22 araç, npm 0.8.2 = depo 0.8.2.
3. Temel `pnpm verify` (değişiklikten önce, tek başına): temiz. Testler: paketler 1.302 (`servis` 488, `yz` 163,
   `cekirdek` 128, `baglayicilar` 94, `cerceveler` 93, `vt` 80, `belge` 57, `yetki` 43, `olcme` 37, `surec` 30,
   `anket` 27, `ornek-veri` 21, `kiyaslama` 15, `gosterge` 15, `depo` 11), `acik-mcp` 149, `web` 398, `isci` 70, `mcp` 23.
4. Yerelde `node_modules` yoktu; `pnpm install --frozen-lockfile` ile kuruldu (kilit dosyası değişmedi).

## Çalışma düzeni

Orkestratör bu dosyayı yazar ve birleştirir. Beş alt ajan aynı anda, **birbirine değmeyen yollarda** çalışır; altıncı
ajan yalnız okur ve alanlar arası tutarlılığa bakar. Her ajan bulgularını `review/<alan>.md` dosyasına yazar.

| # | Alan | Yollar | Parça dosyası |
|---|---|---|---|
| 1 | Açık MCP | `apps/acik-mcp/**` | `review/1-acik-mcp.md` |
| 2 | Tanıtım sitesi ve tarayıcı araçları | `apps/web/src/app/(site)/**`, `apps/web/src/site/**`, `apps/web/src/deneyin/**`, `apps/web/src/bilesenler/**`, `apps/web/public/**`, `apps/web/e2e/**` | `review/2-site.md` |
| 3 | Uygulamalar (panel, işçi, kurum MCP, CLI) | `apps/web/src/**` (2. alan dışı), `apps/isci/**`, `apps/mcp/**`, `apps/cli/**` | `review/3-uygulamalar.md` |
| 4 | Paketler | `packages/**` | `review/4-paketler.md` |
| 5 | Belgeler, plan, altyapı, kök | `docs/**`, `plan/**`, `plan.md`, `README.md`, `AGENTS.md`, `CLAUDE.md`, `SECURITY.md`, `infra/**`, `.github/**`, `kaynaklar/**`, kök yapılandırma | `review/5-belgeler-altyapi.md` |
| 6 | Alanlar arası tutarlılık (yalnız okur) | bütün depo + canlı site | `review/6-tutarlilik.md` |

Her ajan önce kendi yollarındaki son değişikliklere bakar (`git diff 060ac7e..HEAD -- <yollar>`, `git log 060ac7e..HEAD`):
aceleyle yazılan yeni kod en verimli alandır. Sonra yollarının geri kalanını okur.

## Ortak kurallar (her ajan için)

1. `CLAUDE.md`'deki değişmez ilkeler esnemez. Kanıtı, onayı, günlüğü silen ya da zayıflatan değişiklik yok.
2. **Yalnız kendi yollarında** dosya değiştir. Başka alanda sorun görürsen düzeltme, parça dosyana "başka alan" diye yaz.
3. **Yalnız emin olduğunu düzelt:** kanıtı dosyada görünen, davranışı değiştirmeyen ya da testle doğrulanan şeyler
   (ölü kod, kullanılmayan dışa aktarım, eskimiş yorum ve belge, çelişen metin, yanlış bağlantı, bariz hata).
   Ürün kararı, davranış değişikliği, silme şüphesi olan her şey "kurucu kararı" listesine gider.
4. ADR 0008: askıdaki barındırma kodu (`packages/vt`, `servis`, `apps/isci`, panel) **silinmez**. Orada yalnız gerçek
   hata düzeltilir.
5. Test zayıflatılmaz, `skip` bırakılmaz, bütçe gevşetilmez.
6. **Hiçbir git durum komutu yok:** `commit`, `push`, `stash`, `checkout`, `reset`, `restore`, `add`, `mv` yasak.
   `git diff`, `git log`, `git show`, `git grep` serbest. Dosya silmek gerekirse listeye yaz, silme.
7. **Yalnız kendi paket(ler)inin** testini, `tsc`'sini ve Biome'unu çalıştır (`pnpm --filter <paket> test`). Bütün
   depoyu aynı anda koşturma: ilk turda paralel tam koşu `servis` testini kararsızlaştırdı. Tam `pnpm verify`'ı
   orkestratör sonda tek başına çalıştırır.
8. **`apps/acik-mcp/package.json` sürümüne dokunma:** sürüm değişikliği main'e gelince npm'e kendiliğinden yayınlanır.
   Sürüm kararını orkestratör verir.
9. Bağımlılık ekleme, kaldırma, yükseltme yok (`pnpm-lock.yaml` değişmez).
10. Uydurma yok: emin olmadığın dış bilgiyi `DOĞRULANMADI` diye işaretle. Hukuk metnine "avukat onaylı" yazılmaz;
    işletmeci adresi, saklama süresi, sağlayıcı ya da çerez bilgisi uydurulmaz.
11. Kullanıcıya görünen metin Türkçe, kısa, sade.

## Yeniden açılmayacaklar (ilk turda bilerek kapatıldı)

Bunları yeniden "bulgu" diye yazma; yalnız durum değiştiyse (ör. kod yeni bir hata getirdiyse) yaz.

- 7: Barındırma kapalıyken oturum, üyelik ya da jeton isteyen API uçları açık kalır.
- 13: CI tam seti koşar; `yayin.yml` imaj yayını kalır.
- 15: Değerlendirme kalem adı sıkılaştırılmaz.
- 16: İşçi bağlantıları (politika, ders dosyası, virüs taraması, OCR) barındırma geri açılırken yapılacak.
- 17: Geçişli bağımlılık uyarıları Dependabot ile kapanır.
- Peşin onay kuralları, `olcmeGirdiSorunlari`, `AKILLI_DOLDURMA_KURALI`, `TARAMA_SECENEKLERI`, istemci adresi
  yardımcısı, Lato 2.015, `/kurum-demosu` ayrımı (ilk turda uygulanan kararlar).

## İlk turdan açık kalan düşük öncelikliler (bu turda yeniden bakılacak)

- Yetim `packages/kiyaslama` (4. alan).
- `apps/cli`'deki Türkçe karakter denetimi hatası (`cekirdek/bologna/taslak.ts`'te düzeltilenin eşi) (3. alan).
- Sabitlenmemiş imaj etiketleri, çift Dockerfile (5. alan).
- Atıfsız görseller ve ekran görüntüleri (2. ve 5. alan): `public/gorsel/ankara-{amfi,avlu,arsiv}.webp` asılları
  koddan çağrılıyor mu?
- Yalnız testte geçen sabitler, `bologna_durum` aracının gerekliliği (1. alan).
- Danışmanlık notlarındaki yerel mutlak yollar, eksik çerçeve SHA kayıtları (5. alan).

## Orkestratörün ipuçları (doğrula, varsayma)

- (2) `SayfaGorseli` (`site/gorsel.tsx`) `sizes`'ı yan sütuna (32rem) göre sabit veriyor; `/guvenlik`'te görsel
  `max-w-3xl` sütunu dolduruyor. Tarayıcı 640'lık kopyayı seçip bulanık mı gösteriyor?
- (2) `/guvenlik` metni "Açık araç ve uydurma verili demo erişilebilir" diyor; canlıda `AKREDIT_DEMO=0`.
- (2) Sekiz yeni sayfa görseli `oncelikli` (eager, fetchpriority high). Performans bütçeleri bunu karşılıyor mu?
- (2/5) `docs/tasarim/gorseller.md`: tabloyu ortadan bölen boş satır; "Üretim: 2026-11-05" ile "Pillow, WebP kalite
  50-55" ifadeleri yeni seri için doğru değil (yeni seri tarayıcıda canvas, kalite 0.72).
- (2) CI: `/panel/onaylar` TBT 314/300. Ölçüm kararsızsa nedeni ve seçenekler (bütçe gevşetmek yasak; ölçümü
  sağlamlaştırmak ya da sayfayı hafifletmek) kurucu listesine.
- (1) `proliz-metin.ts`, `bosPaket`, `dersIpucu`, Open Library araması, T+U+L sorusu: 12.11.2026'da aceleyle eklendi.
- (3) `kimlik/ayar.ts` `tamAdres()`, `demo/yonlendirme.ts`, `/api/deneyin/cikis`: aynı gün eklendi.

## Parça dosyası biçimi

```
# <Alan>
## Düzeltildi
- `yol:satır` ne yanlıştı → ne yapıldı (doğrulama: hangi test/komut)
## Kurucu kararı gerekiyor
- [önem: yüksek|orta|düşük] `yol:satır` sorun, seçenekler, öneri
## Başka alan
- `yol` kısa not
## Bakıldı, sorun yok
- kısa liste
## Doğrulama
- çalıştırılan komutlar ve sonuçları
```

## Sonuç (2026-12-22)

Altı alan tamamlandı. Yaklaşık 70 düzeltme, 50'den çok dosya; davranış değiştiren her şey aşağıdaki listede.
Ayrıntı ve kanıt her alanın parça dosyasında:
[1 Açık MCP](review/1-acik-mcp.md) · [2 Site](review/2-site.md) · [3 Uygulamalar](review/3-uygulamalar.md) ·
[4 Paketler](review/4-paketler.md) · [5 Belgeler ve altyapı](review/5-belgeler-altyapi.md) ·
[6 Tutarlılık](review/6-tutarlilik.md)

Süreç notu: beş yazan ajan aynı anda kullanım sınırına takılıp yarıda kaldı; sınır kalkınca kaldıkları yerden
sürdürüldü. Her alanın değişikliği orkestratörce ayrıca okundu. Git durum komutu çalıştırılmadı, sürüm (0.8.2) ve
bağımlılıklar değişmedi.

### Düzeltilen gerçek hatalar

| Yer | Hata |
|---|---|
| `packages/yz/src/guvence/kvkk.ts` (orkestratör) | Kişisel veri taramasında e-posta ve adres desenleri boşluksuz uzun metinde karesel süre alıyordu. Ölçüm (`maskele`, geliştirici makinesi): 25 bin karakter 710 ms, 50 bin karakter 3 sn; gövde sınırı 512 KB olduğu için tek istek dakikalarca sürebilirdi (çıkarım). Tarama canlı `/mcp`'de her ham girdiye yapıldığı için sunucuyu (ve aynı süreçteki siteyi) kilitleyebiliyordu. Uzunluk sınırı kondu (e-posta sınırları 64/253/63, sözcük 50). Gerçek yol (`kisiselVeriTurleri`, "tam" kapsam) ölçüldü: 500 bin karakter 136 ms, 10 KB base64 4 ms. Olağan e-posta ve adres aynı yakalanıyor; başarım testi eklendi (yz 163 → 167). |
| `apps/acik-mcp/src/proliz-metin.ts`, `bologna.ts` | Denetim dönmediği hâlde "denetim hazır, `bologna_denetle`'yi çağırmayın" deniyordu. |
| `apps/acik-mcp/src/bologna.ts` | Öğrenme çıktısı kodu sıra indeksinden alınıyordu; boş satırda katkı matrisi kayıyordu. Artık sayfadaki numara. |
| `apps/acik-mcp/src/bologna.ts` | `dersIpucu` Proliz HTML ve genel ayrıştırıcıda okunmuyordu (kod "DERS" kalıyordu). |
| `apps/acik-mcp/src/bologna.ts` | `bologna_kopya_metni` ve `bologna_toplu_ozet` eksik varken de "biçim denetiminden geçti" diyordu. |
| `apps/acik-mcp/src/bologna.ts` | Haftalar ya da kaynaklar doluyken de "bütün alanlar boş" deniyordu. |
| `apps/acik-mcp/src/kaynak-dogrula.ts` | Makale aramasında Google Books boşuna soruluyordu (kayıt hep "kitap", eşleşemez); anahtarsız kota boşa gidiyordu. |
| `apps/acik-mcp/src/yardim.ts` ve site | "Menü gelmezse" cümlesi ("…Bologna paketimi denetle") niyet bildirdiği için menüyü atlatıyordu. Her yerde "Akredit ile başlayalım". |
| `apps/web/src/site/hata-sayfasi.tsx` | 404 görseli canlıda 25 sayfanın 25'inde `fetchPriority=high` ile ön yükleniyordu. |
| `apps/web/src/site/gorsel.tsx`, `/guvenlik` | `/guvenlik` görselinde tarayıcı küçük kopyayı seçip büyütüyordu (bulanık). |
| `apps/web/src/app/(site)/mcp-kullan` | MCP'nin not tablosundan adları "attığı" yazıyordu; MCP o tabloyu reddeder. |
| `apps/web/src/kimlik/ayar.ts` | `HTTPS://akredit.org` gibi büyük harfli şema `https://HTTPS://…` adresine dönüşüyordu. |
| `apps/web/src/app/anket/sunucu.ts` | Anket davet bağlantısı ham `AKREDIT_ADRES`'ten kuruluyordu; şemasız adreste bağlantı bozuk gidiyordu. |
| `packages/servis/test/yardimci.ts` | İlk turdan beri kararsız test: aynı milisaniyede üretilen UUID v7 %50 olasılıkla ters sıralanıyordu. |
| `apps/web/playwright.config.ts` | CI kırmızısı (`/panel/onaylar` TBT 314): performans bütçesi ile "yavaş 3G" testi iki çalışanda aynı anda koşuyordu. `performans` projesi tek çalışana alındı; bütçe değişmedi (CI'da doğrulanacak). |

Geri kalanlar metin ve belge düzeltmeleri: demonun askıda olduğu her yerde aynı söyleniyor (`plan.md`, site, `/guvenlik`,
ADR 0008'e olgusal not), "deterministik" sözü `kaynak_dogrula` için düzeltildi, `gorseller.md` kodla hizalandı,
İP-49 günlüğü ve raporu son 20 commit'le tamamlandı, danışmanlık notlarındaki 233 yerel mutlak yol göreli oldu,
`SECURITY.md`'ye e-posta kanalı, e2e taramasına `/belgeler` ve altı kılavuz eklendi, `SON_GUNCELLEME` güncellendi.

### Kurucu kararı gerekiyor (önem sırasıyla)

**Yüksek**

1. **Proliz ayrıştırıcısı bozuk HTML'de karesel** (`packages/baglayicilar/src/bologna-proliz/ayristir.ts:13,41-42`).
   40 bin karakterlik "a < b" 4,2 sn; şema sınırı 400 bin, canlı `bologna_ayristir`'dan ulaşılıyor. Hızlı desen CLI
   ile birebir çıktıyı bir uç durumda değiştiriyor; anlam koruyan `indexOf` çözümü öneriliyor. (review/4)
2. **Gerileme (`575c4ef`): düz metin Proliz sayfası kişisel veri denetimine takılıyor.** Kaynaklarda tiresiz ISBN-10
   ya da 9-11 haneli sayı olan sayfa "öğrenci numarası" diye tümden reddediliyor; aynı sayfa HTML olarak geçiyor.
   Öneri: künye satırlarını ön ayıklamada künye alanına taşımak. (review/1)
3. **`"DERS"` yer tutucusu yanlış ders korumasını kapatıyor.** Kod bulunamayınca `obs_karsilastir` her sayfada
   geçiyor; toplu özette kodsuz dersler çakışıyor. Öneri: kod bilinmiyorsa yazmadan önce kod istensin. (review/1)
4. **Canlı veritabanının yedeği yok** ve askıdaki `isci`, `goc`, `vt` canlıda çalışıyor. İçinde yalnız askıdaki
   hizmetin verisi var. Öneri: üçünü Compose profiline almak. (review/5)
5. **Cloudflare e-posta gizleme açık:** `/kvkk`, `/iletisim`, `/gizlilik`, `/kosullar`'da KVKK başvuru adresi
   JS'siz okuyucuya yer tutucu görünüyor; Cloudflare'in çözücü betiğini CSP engelliyor, React hidrasyon hatası
   (#418) çıkıyor. Kod değişmez: Cloudflare › Scrape Shield › Email Address Obfuscation kapatılmalı. (review/2)
6. **ADR 0008 karar 3 gerçeği anlatmıyor** (demo askıda, adres `/kurum-demosu`). Olgusal not eklendi; kararı
   değiştiren ADR 0010 taslağı review/5'te. (review/5, review/6)
7. **`/` sayfası toplam aktarım bütçe kıyısında** (Dependabot PR'larında 351,9 > 350 KB). 404 ön yüklemesinin
   kalkması ~7,5 KB rahatlatmalı (çıkarım); CI'da görülecek. (review/2)

**Orta**

8. `olcmeGirdiSorunlari` sorusuz araçta delik: "1" numarasıyla yazılan puan atılıyor (not 85 yerine 40), tam puanı
   aşan puan reddedilmiyor (115). İlk tur kararının eksik uygulanması; araç bugün kabul ettiği girdiyi reddeder. (review/4)
9. Kişisel veri: e-posta satırının hemen altındaki adres maskelenmiyor. Adres deseninin önündeki sözcükler satır sonunu
   aşıp e-postayla çakışıyor, çakışmada önce başlayan kalıyor (`kvkk.ts` ADRES, `\s+` yerine satır içi boşluk). Eski
   davranış; düzeltme gizliliği artırır ama maskeleme çıktısını değiştirir. (orkestratör)
10. Yeni e-posta sınırının yan etkisi: yerel kısmı 64 karakterden uzun (geçersiz) bir e-postanın yalnız son 64
    karakteri maskelenir, baş kısmı açıkta kalır. Gerçek adreste olmaz; istenirse ön sınır da eklenebilir. (orkestratör)
11. Künye şeması sunucunun kendi çıkardığı uzun künyeye takılıyor; hata iletisi İngilizce zod metni. (review/1)
12. `kaynak_dogrula`: Crossref ya da Open Library çökünce de "bulunamadı" deniyor (kanıtsız iddia). (review/1)
13. CLI Türkçe karakter denetimi "devamını, notlarının, incelenmesi"yi hata sayıyor. Düzeltme `cekirdek/taslak.ts`,
    `apps/cli/lib/bologna-taslak.mjs` ve eşdeğerlik testinin birlikte değişmesini, yani CLI çıktısının değişmesini ister. (review/3)
14. Kurum demosunun `/proje` durumu `AKREDIT_BARINDIRMA`'ya bağlı, demo ise `AKREDIT_DEMO`'ya; sayfa koşulsuz "Askıda". (review/2, 3, 6)
15. Ana sayfa SSS "ücretli plan (aylık 20 dolar) gerekir", MCP rehberi "ücretsiz planda tek bağdaştırıcı eklenebilir"
    diyor. Hangisi doğru, DOĞRULANMADI. (review/2, 6)
16. Codex kurulum yolu: site "Ayarlar › Eklentiler" diyor, `kurulum_yardimi` yalnız ChatGPT web yolunu anlatıyor. (review/1, 6)
17. Sekiz sayfa görseli telefonda üçünde (`/cerceveler`, `/yol-haritasi`, `/yapay-zeka`) ilk ekranda değil ama öncelikli
    iniyor; telefonlar hep 1280'lik kopyayı alıyor. Öneri: o üçünde öncelik kalksın, 960'lık ara kopya. (review/2)
18. Çağrılmayan görseller (~425 KB): `ankara-{amfi,avlu,arsiv}.webp` asılları, `tasarim/paylasim.webp`. Öneri: silinsin. (review/2, 5)
19. npm yayını CI'ı beklemiyor ve gömülü paketlerin testini koşmuyor; `verify:canli`'da `@akredit/yetki` yok. (review/5)
20. Yayındaki işçi imajı (`infra/uretim`) CI'da taranmıyor; CI `infra/gelistirme`'yi tarıyor. (review/5)
21. `CLAUDE.md` ilke 7 "maskelenmeden gönderilmez" diyor; kod ve site "izin yoksa hiç gönderilmez". İlke metni sıkılaşmalı. (review/5, 6)
22. `/panel/onaylar` ağır (42 kart tek istemci bileşeni, açılışta iki ek çizim); gerçek veri derlemesinde de istemci
    paketi örnek veri setini taşıyor. Askıdaki kod; öneriler review/3'te.
23. `plan.md` kilometre taşları askıdan önceki takvimi gösteriyor (M2 "2026-12 sonu pilot hazır"). (review/5)

24. **Dependabot: 23 açık uyarı (1 kritik, 3 yüksek), altı Dependabot PR'ı birleştirilmeyi bekliyor; #19 CI'ı yeşil.**
    İlk turun 17. kararı ("Dependabot ile kapanır") PR'lar birleştirilmediği için işlemiyor. Canlı yola etkisi
    (orkestratör, `pnpm why -r`): kritik `vite` yalnız test aracı (vitest), geliştirme sunucusu açılmıyor; `cross-spawn`
    MCP SDK'sının süreç başlatan istemci parçasından, açık yalnız Windows'ta ve sunucu süreç başlatmıyor; `unzipper`
    `exceljs` üzerinden `@akredit/belge`'de, XLSX bellekte okunuyor (diske açılmıyor), web'de yalnız askıdaki panel
    yolunda. Üçü de canlı hocaya düşük risk; yine de PR'ların birleştirilmesi kurucu işi.

**Düşük** (parça dosyalarında): ağırlıklar 0 iken yanıltıcı bulgu iletisi, ISO tarihte çift dil bulgusu, servis ve
işçide aynı milisaniye sıralama varsayımı, SHA'sız üç çerçeve kaydı, kullanılmayan `@fontsource/oswald` ve `Iskelet`,
yedi kopya köken denetimi, demo çıkış ucunda hata yakalama, CI'da tarayıcının iki kez kurulması, sabitlenmemiş imaj
etiketleri, `SECURITY.md` kapsamında açık MCP'nin olmaması, `kosullar` sayfasında demo cümlesi, "avukat incelemesi"
yorumlarının 12.11 sonrası metni kapsamaması, iki ayrı Proliz düz metin algılayıcısı.

### Doğrulama

- Tam `pnpm verify` (bütün değişikliklerden sonra, tek başına): temiz; çıkış 0.
- Testler: paketler 1.306 (`yz` 163 → 167, öbürleri aynı), `acik-mcp` 162 (149'dan; 13 yeni), `web` 398, `isci` 70,
  `mcp` 23; `cli` 38 (3. alan, `node --test`). Hiçbir test silinmedi, atlanmadı, beklentisi gevşetilmedi.
- `servis` testi bu kez tam koşuda da geçti (kararsızlığın nedeni giderildi).
- CI (`8dbaf46`): yeşil. Uçtan uca 270 test geçti; `/` ve `/panel/onaylar` performans bütçeleri geçti (önceki
  kırmızının nedeni olan eşzamanlı ölçüm `workers: 1` ile giderildi); yeni eklenen yedi `/belgeler` sayfası klavye,
  ekran okuyucu ve erişilebilirlik taramalarından geçti. CodeQL, imaj yayını ve npm iş akışı (sürüm aynı, yayın yok) yeşil.
- Canlı dağıtım: `8dbaf46` main'de ama 22.12.2026 akşamı canlı hâlâ `03a4f4e`'te. Coolify paneli (coolify.modelbes.com)
  Cloudflare 522 / zaman aşımı veriyor; dağıtım başlamadı. Site ve `/mcp` eski sürümle çalışmayı sürdürüyor.
- `apps/acik-mcp` sürümü 0.8.2'de bırakıldı: MCP davranışı değişti (6 hata düzeltmesi), yeni sürüm npm'e kendiliğinden
  yayınlanacağı için kararı kurucuya bırakıldı. Canlı `/mcp` her dağıtımda depodaki kodla çalışır; npm paketi 0.8.2'de kalır.

## Uygulanan kararlar (2026-12-23)

Kurucu: "hallet, en iyi şekilde." Aşağıdakiler testleriyle uygulandı (MCP 0.9.1). Her biri yukarıdaki listenin
maddesidir; numaralar o listeye göredir.

| # | Ne yapıldı | Doğrulama |
|---|---|---|
| 1 | Proliz ayrıştırıcısı doğrusal tarayıcıya geçti (`packages/baglayicilar/src/bologna-proliz/html-tarama.ts`): öznitelik sonu sağdan sola tek geçişte, kapanış etiketi önbellekli aramayla. Çıktı eskisiyle birebir aynı (CLI eşdeğerliği korunur). 120 bin karakterlik bozuk HTML: 14,4 sn → 61 ms. | Eski düzenli ifadelerle 5.000 rastgele + 3.000 tablo yapılı (bozulmuş) girdide birebir aynı; 400 bin karakter 1 sn altında (`test/html-tarama.test.ts`). MCP'deki `bolognaSatirAyikla` aynı yolla (`satirlariDegistir`, 3.000 girdi eşdeğerlik). |
| 2 | Düz metin Proliz sayfasında "Kaynaklar" değeri kişisel veri denetiminden önce künye alanına taşınır (`prolizKaynaklariAyir`); tiresiz ISBN-10 sayfayı reddettirmez, aynı sayı künye dışında yine reddedilir. | `test/proliz-metin.test.ts` (3 test). |
| 3 | Kodu bilinmeyen ders ("DERS" yer tutucusu) OBS'ye yazılmaz: yazma paketi kodsuz döner, peşin onay olsa da durdurulur; `obs_karsilastir` yer tutucu kodla her zaman durur; toplu özette kodsuz dersler çakışmaz. | `test/inceleme-2026-12.test.ts` (4 test). |
| 8 | `olcmeGirdiSorunlari`: sorusuz araçta "*" dışı numara ve tam puanı aşan toplam puan reddedilir; yinelenen araçta ilk tanım geçerli (yapay sorun yok). | `packages/olcme/test/girdi.test.ts` (3 test). |
| 11 | Künye şeması: sayfadan ayıklanan künye 2.000 karaktere, 60 satıra kadar kabul edilir (kısaltılmaz); şema iletileri Türkçe (`z.config(z.locales.tr())`). | Var olan şema testi + Türkçe ileti testi. |
| 12 | `kaynak_dogrula`: her katalog için "ulaşılamadı" izlenir; 404 "katalogda yok"tur. Ulaşılamayan katalogda "bulunamadı" denmez; hiçbirine ulaşılamazsa "katalogda olup olmadığı bilinmiyor". | `test/kaynak-dogrula.test.ts` (3 test). |
| 13 | CLI Türkçe karakter denetimi düzeltildi: çekirdek iki kural setinde de aynı ifadeyi kullanır, CLI başvuru uygulaması da. | CLI 41 test (3 yeni, 2'si eşdeğerlik), çekirdek testi güncellendi. |
| 14 | Kurum demosunun durumu demo bayrağına bağlı (`gecerliDurum(s, barindirma, demo)`); örnek oturum açılabiliyorsa sayfa "askıda" demez. | `site.test.ts` + e2e beklentisi. |
| 6 | ADR 0010 (sentetik demo askıda; ADR 0008 karar 3'ün yerine geçer). | — |
| 17 | Üç sayfada (`/cerceveler`, `/yol-haritasi`, `/yapay-zeka`) başlık görseli artık öncelikli değil. Çağrılmayan dört görsel (~425 KB) silindi. | — |
| 18 | `verify:canli` süzgecine `@akredit/yetki` eklendi. | — |
| 23 | `plan.md` kilometre taşlarına askı notu. | — |
| — | Program düzeyi PÇ: kayıttaki değer iki ondalığa yuvarlanıp imzalanır (elle taşınan kayıt bozulmaz); hedef yuvarlanmamış değerle karşılaştırılır; "P1"/"PÇ1" yazım farkı uyarılır. `/deneyin` ÇK paneline program düzeyi hesap eklendi (aynı oturumda hesaplanan dersler; ağ yok). | `test/program-pc.test.ts` (12), `deneyin/olcme.test.ts` (2), tarayıcıda elle denendi. |
| — | Kullanılmayan `Iskelet` bileşeni ve `@fontsource/oswald` bağımlılığı kaldırıldı (yazı tipi dosyaları depoda). | — |

### Hâlâ kurucunun (dış hesap, hukuk ya da canlı altyapı)

- **Cloudflare e-posta gizleme** (madde 5): Cloudflare › Scrape Shield › Email Address Obfuscation kapatılmalı. Hesap
  ayarıdır; Akredit kodunda değişiklik gerekmez.
- **Canlı veritabanı yedeği ve askıdaki servisler** (madde 4): üretim compose değişikliği. Veritabanında yalnız askıdaki
  hizmetin verisi var; öneri: barındırma geri açılmadan önce yedek kurulsun (ADR 0008 geri açma koşulu).
- **Ücretli plan sözü** (madde 15): ana sayfa SSS "aylık 20 dolar ücretli plan gerekir" diyor, MCP rehberi "ücretsiz
  planda tek özel bağdaştırıcı" diyor. Sağlayıcının güncel sayfasıyla doğrulanmalı: DOĞRULANMADI.
- **Codex kurulum yolu** (madde 16): ChatGPT masaüstündeki düğme adlarının Türkçe karşılığı DOĞRULANMADI.
- **`CLAUDE.md` ilke 7 metni** (madde 20): "maskelenmeden gönderilmez" yerine kod ve sitedeki "izin yoksa gönderilmez".
- **Hukuk metinleri**: "avukat incelemesi" yorumları 12.11 sonrası metni kapsamıyor; gizlilik sayfası katalog sorgusunu
  anmıyor.
- **Büyük sürüm Dependabot PR'ları** (#4 TypeScript 7, #5 @types/node 26, #10 postgres 4) ve #17, #21. Açık güvenlik
  uyarısı yok (23.12.2026, #20 birleştirildikten sonra).
- **Kişisel veri: e-posta satırının altındaki adres** (madde 9) maskeleme çıktısını değiştirir; ayrı karar.
- **Gerçek doğrulama**: hiçbir gerçek hoca uçtan uca kullanmadı, ölçüt içeriği uzman gözünden geçmedi. Reklamdan önce
  2-3 meslektaşla yumuşak açılış önerilir.
