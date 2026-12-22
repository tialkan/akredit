# 2. Tanıtım sitesi ve tarayıcı araçları

Kapsam: `apps/web/src/app/(site)/**`, `apps/web/src/site/**`, `apps/web/src/deneyin/**`, `apps/web/src/bilesenler/**`,
`apps/web/public/**`, `apps/web/e2e/**`; orkestratörün isteğiyle `apps/web/playwright.config.ts` (tek satır). Bakılan
sürüm `03a4f4e`; canlı site (akredit.org) aynı sürümde, ölçümler oradan alındı (curl ve tarayıcı, 360×740, 375×812,
1280×800). Satır numaraları düzeltme sonrasındaki dosyaya göredir. 6. alanın bu yollara düşen bulguları da burada.

## Düzeltildi

Görsel ve performans:

- `apps/web/src/site/hata-sayfasi.tsx:16-18` 404 görseli (`ankara-arsiv`) `oncelikli` idi. Canlıda **her site
  sayfasının** `<head>`'inde bu görselin `fetchPriority="high"` ön yüklemesi vardı (curl: 25 sayfanın 25'inde
  `ankara-arsiv` geçiyor, `/`, `/nasil-calisir`, `/mcp-kullan`, `/guvenlik`'te `<link rel="preload" as="image">`).
  Not-found bileşeni her sayfanın HTML'inde bu ön yüklemeyi doğuruyordu; sayfanın gerçek ilk ekran görseliyle yarışıyor
  ve boşa iniyordu (9rem yuva: telefonda DPR 2'de bile 320'lik kopya, 7,6 KB; DPR 3 telefonda ve DPR 2 masaüstünde
  640'lık, 24 KB) → `oncelikli` kaldırıldı (tembel görsel ön yüklenmez), nedeni
  yorumda. Etkisi derlemesiz doğrulanamadı: yayından sonra `curl -s https://akredit.org/ | grep ankara-arsiv` boş
  dönmeli. CI bütçe testi DPR 1'de ölçtüğü için `/` toplamından yaklaşık 7,5 KB düşmesi beklenir (çıkarım; aşağıdaki
  351,9 > 350 Dependabot ölçümüne bakınız).
- `apps/web/src/site/gorsel.tsx:82-97` `SayfaGorseli` `sizes`'ı SayfaBasi'nin yan sütununa (32rem / 28rem) sabitlemişti
  → isteğe bağlı `boyutlar` parametresi eklendi, varsayılan aynen kaldı (yedi sayfa değişmez).
  `apps/web/src/app/(site)/guvenlik/page.tsx:9-17` `/guvenlik`'te görsel `MetinSayfasi` sütununu dolduruyor: 1280 px
  ekranda 766 px genişlikte çiziliyor, ama `sizes` 512 px diyordu (ölçüm: DPR 2 ekranda `naturalWidth` 512, yani
  `sizes` 512 px'e çözülüyor ve `currentSrc` 1280; DPR 1 ekranda bunun 640'lık kopyayı seçip 766 px'e büyüteceği
  çıkarımdır, ayrıca ölçülmedi) → sütunun ölçülen
  genişliğiyle `"(min-width: 51rem) 49rem, calc(100vw - 3rem)"`. Kök yazı boyu 17 px (`globals.css:68`, %106,25);
  `sizes` içindeki rem 16 px sayıldığı için değer ölçülen piksellerden çevrildi (geniş ekranda levha 782 px, 360 px
  ekranda görsel 310 px).

Çelişen metin:

- `apps/web/src/app/(site)/guvenlik/page.tsx:22-24` "Açık araç ve uydurma verili demo erişilebilir" → "Açık araçlar
  erişilebilir. Uydurma verili kurum demosu ve kurumlara barındırılan hizmet sponsor bulunana kadar askıdadır."
  (`DEMO_NOTU` ve `/kurum-demosu` "askıda" diyor; canlıda `AKREDIT_DEMO` açık değil.)
- `apps/web/src/app/(site)/mcp-kullan/page.tsx:205-208` (6. alan, yüksek) "Not tablosunda ad, soyad ve numara
  hesaplamadan önce atılır" diyordu; MCP bunu yapmıyor, kimlik sütunu görürse tabloyu reddediyor
  (`apps/acik-mcp/src/not-tablosu.ts:4-8`). Atma yalnız `/deneyin`'de → "Not tablosunda ad, soyad ya da öğrenci
  numarası sütunu görülürse tablo işlenmez: bu sütunları silip yalnız notları yapıştırın ya da tarayıcıdaki
  hesaplayıcıyı (`/deneyin` bağlantısı) kullanın. Öğrenciler o1, o2 gibi takma ad alır."
- `apps/web/src/app/(site)/page.tsx:411`, `apps/web/src/app/(site)/mcp-kullan/page.tsx:61,126`,
  `apps/web/public/llms.txt:3` (6. alan, orkestratörün son kararı) "Menü gelmezse" yedek cümlesi üç biçimdeydi (ana
  sayfa "Akredit menüsünü göster", öbürleri "Akredit araçlarıyla Bologna paketimi denetle"). İkincisi niyet bildirdiği
  için menüyü atlatıp Bologna'ya gidiyor (MCP KURAL 1). 1. alan MCP rehberini (`apps/acik-mcp/src/yardim.ts:85,97,370`)
  "Akredit ile başlayalım"a çekti → sitedeki dört yer de "Akredit ile başlayalım". `llms.test.ts` ve e2e bu cümleye
  bakmıyor (`grep`); `apps/web` içinde eski cümle kalmadı (`git grep`).
- `apps/web/src/site/icerik.ts:447` `DURUM_ADI.yayinda.anlam` "demoda ve kendi kurulumunuzda kullanılır" (demo askıda)
  → "kendi kurulumunuzda kullanılır". `/ne-yapar`'daki açıklama bu tablodan üretilir.
- `apps/web/src/site/icerik.ts:1243-1244` Yol haritası 41 "Her rolün ekranını hesap açmadan deneyebilirsiniz" (tamam
  dalgasında, şimdiki zaman) → "Her rolün ekranı hesap açmadan denenir. Demo hazır, sponsor bulunana kadar askıda."
- `apps/web/src/site/kurulum.ts:29` Claude notu "bağlayıcı" diyordu; 526a036'dan beri terim "bağdaştırıcı" (MCP
  rehberi `yardim.ts:77` de öyle) → "bağdaştırıcı".

Eskimiş yorum ve kod içi gerekçe (kullanıcıya görünmez):

- `apps/web/src/site/icerik.ts:465-466` `MODUL_DURUMU_DAYANAGI`: `kanit` dayanağı "(DURUM_NOTU)" gösteriyordu ama
  `DURUM_NOTU` toplu yükleme ekranından söz etmiyor → atıf kaldırıldı; `baglayicilar` "İP-23 inceleme" → "İP-23 askıda
  (sponsor)" (`plan.md:159`). `site.test.ts:156`'nın `İP-\d+` beklentisi korunuyor.
- `apps/web/src/app/(site)/page.tsx:2-4` "Kurulum adımları elle yazılmaz" diyordu; `CLAUDE_ADIMLARI`/`CODEX_ADIMLARI`
  elle yazılı → yorum ikisini ayırıyor (rehberden gelen "Başka bir uygulama" kutuları, elle yazılı ekran görüntülü
  adımlar).
- `apps/web/src/site/iletisim.ts:1-3` "Tek iletişim kanalı LinkedIn" diyordu, aynı dosyada `ILETISIM_EPOSTA` var →
  yorum LinkedIn + KVKK/güvenlik için kurumsal e-posta diyor.
- `apps/web/src/site/barindirma.ts:4-5` "Demo (/deneyin) bu bayraktan etkilenmez" → `/deneyin` artık tarayıcı araçları;
  kurum demosunun ayrı bayrağa (`AKREDIT_DEMO`) bağlı olduğu yazıldı.

Tarih:

- `apps/web/src/site/icerik.ts:6` `SON_GUNCELLEME` 2026-11-11 → 2026-12-22. Site metni 12-13.11'de değişti (git log:
  8c40d59 … 03a4f4e) ve bu turda da değişiyor; site haritasının `lastModified`'ı buradan gelir.

Test ve yapılandırma:

- `apps/web/e2e/sayfalar.ts:24-30` (6. alan) `/belgeler` ve altı kılavuz sayfası yoktu; erişilebilirlik (axe), klavye
  ve bağlantı taramaları bu yedi sayfayı açmıyordu → eklendi. Yerelde e2e koşmadı; CI sınayacak. Canlıda yedisi 200,
  her birinde tek h1 ve atlamasız başlık sırası (curl + HTML ayrıştırma).
- `apps/web/playwright.config.ts:66-77` (orkestratör/5. alan isteği) `performans` projesine `workers: 1`. Neden: CI
  günlüğünde (`gh run view 43329738041`) "yavaş 3G" testleri (231, 235, 238) ikinci çalışanda bütçe testleriyle aynı
  anda koştu; düşen bütçe testi 239 (`/panel/onaylar`, bitiş 23:45:06.5) ile 3G `/panel/onaylar` testi 238 (bitiş
  23:45:07.3) çakışıyor. `mode: "default"` her describe'ı yalnız kendi içinde sıraya koyuyor; yapılandırma yorumundaki
  "tek çalışanda" sözü tutmuyordu. Bütçe değişmedi. Doğrulama: kurulu Playwright 1.64.1'in tip tanımında
  `TestProject.workers` var; yapılandırma `tsc --strict --types node` ile hatasız; `playwright test --list --project
  performans` yükleniyor. Etkisi ancak CI'da görülür.
- `apps/web/e2e/pilot.spec.ts:106` Biome uyarısı (`useDomNodeTextContent`) → gerekçeli `biome-ignore`: test görünen
  metni arar; `textContent` satır içi RSC betiklerini de getirir ve testi yanlış düşürürdü. Davranış aynı.

## Kurucu kararı gerekiyor

- [önem: yüksek] `apps/web/e2e/butceler.ts:25` `/` toplam aktarımı bütçe kıyısında olmalı (çıkarım: main'de `/` geçti,
  ölçülen değeri günlükte yok). Dependabot "gelistirme" PR'ları
  (`gh run` 46338196646, 45097651560, 43789426269) `/panel/onaylar`'da değil, **`/` toplamKb 351,9 > 350**'de düştü
  (orkestratörün başlangıç notu bunu onaylar sanıyor). Ana sayfa artık 4 yazı tipi (~112 KB, üçü ön yüklü), tanıtım
  PNG'si, CSS zemin görseli ve (bu turda kaldırılan) 404 görseli ön yüklemesini taşıyor. Bütçe gevşetilmedi. Seçenekler:
  (a) 404 ön yüklemesinin kalkmasıyla (bu tur) bekle ve CI'da ölç; (b) Oswald'ın iki dosyasından birini ön yüklemeden
  çıkar; (c) yazı tipi alt kümesi: "Lato 2.015" ilk turda kapatıldığı için ancak kurucu yeniden açarsa. Öneri: önce
  (a).
- [önem: yüksek] `/panel/onaylar` TBT 314/316 > 300 (iki ayrı main çalıştırması). Neden büyük olasılıkla yukarıdaki
  eşzamanlı ölçüm; `workers: 1` bu turda eklendi. CI yine düşerse sayfanın kendisi (2714 DOM öğesi, 42 öneri tek
  sayfada; CLS 0,072) 3. alanın konusu. Seçenekler: (a) TBT'yi 3 ölçümün ortancasıyla almak (`performans.spec.ts:90`,
  ölçüm sağlamlaşır, bütçe aynı); (b) onaylar sayfasını sayfalamak ya da listeyi istemci tarafında parça parça
  çizmek (İP-13 arka ucu bekleniyor). Öneri: önce `workers: 1` sonucunu gör, sonra (a).
- [önem: orta] Sekiz bilgi sayfası görseli `oncelikli` (eager + fetchPriority high). Masaüstünde ilk ekranda, doğru.
  Telefonda (360×740, bütçe görünümü) ölçüm: tamamen görünür `/guvenlik` (436-560 px), `/sss` (570-694); kısmen
  `/nasil-calisir` (629-753), `/ne-yapar` ve `/kimler-icin` (659-783); ekran dışında ya da birkaç piksel görünür
  `/cerceveler` (703), `/yol-haritasi` (718), `/yapay-zeka` (763). `/nasil-calisir`, `/sss`, `/guvenlik`'te LCP öğesi
  süs görseli. Ayrıca telefonda (DPR 2-3, 325 px sütun ≥ 640/2) her zaman 1280'lik kopya iniyor (31-97 KB); CI
  bütçe testi DPR 1 olduğundan 640'lık kopyayı ölçüyor, gerçek telefon yükünü görmüyor. Seçenekler: (a) üç ekran dışı
  sayfada `oncelikli` kaldırmak; (b) bütün süs görsellerinde `fetchPriority` kaldırıp yalnız `eager` bırakmak; (c) 960
  genişlikli ara kopya üretmek. Öneri: (a) + (c). Dosya üretimi ve sayfa sayfa davranış kararı olduğu için koda
  girmedi. `docs/tasarim/gorseller.md` "İlk ekran dışındakiler tembel yüklenir" diyor; (a) bunu sağlar.
- [önem: orta] `apps/web/public/gorsel/` çağrılmayan dosyalar (silinmedi; Docker imajına girer, ~425 KB):
  `ankara-amfi.webp` (122 KB) ve `ankara-avlu.webp` (125 KB) en büyük türevleriyle **bayt bayt aynı** (SHA-1 eşit);
  `ankara-arsiv.webp` (1000×1000, 59 KB) ve `tasarim/paylasim.webp` (1200×630, 121 KB; paylaşım kartı `marka/og.jpg`)
  hiçbir koddan, CSS'ten ya da betikten çağrılmıyor (`git grep`). `kurulum/*` (8 dosya) ana sayfadan,
  `tanitim/mukerrer-frekans.png` ve `tasarim/arkaplan.webp` kullanılıyor. Öneri: dördünü silmek (asıllar
  Midjourney'de, gorseller.md'ye göre depodakiler zaten kopya).
- [önem: orta] `apps/web/src/site/icerik.ts:353-357` (6. alan, davranış) `gecerliDurum` `/kurum-demosu` satırını
  barındırma bayrağına bağlıyor; demo ise `AKREDIT_DEMO`'ya bağlı. `apps/web/src/app/(site)/kurum-demosu/page.tsx:49`
  koşulsuz "Askıda." yazıyor, `AskidaTanitim` de yalnız barındırma kapalıyken çıkıyor (`:66`). `AKREDIT_DEMO=1`
  kurulumunda sayfa hem "askıda" hem çalışan rol düğmeleri gösterir. Seçenek: demo satırı ve notu `demoAcikMi`'ye
  bağlansın. Öneri: bağlansın.
- [önem: orta] `apps/web/src/app/(site)/page.tsx:53-55` SSS "Claude ya da ChatGPT'nin ücretli planı (aylık 20 dolar)
  ayrıca gerekir" ile `site/kurulum.ts:29` ve `apps/acik-mcp/src/yardim.ts:77` "Ücretsiz planda tek özel bağdaştırıcı
  eklenebilir" çelişiyor. Ana sayfanın ücretli plan şartı Chrome eklentisi ve masaüstü akışı için olabilir; ücretsiz
  plan sınırı DOĞRULANMADI (sağlayıcının güncel sayfasından bakılmalı). Hangisi esas?
- [önem: düşük] `apps/web/src/app/(site)/kosullar/page.tsx:22` "Demo uydurma veriyle sunulur" (demo askıda);
  `kvkk:16`, `gizlilik:16,44-47` "demo uydurma veri kullanır" (doğru, ama demo askıda demiyor). Hukuk metni; dokunulmadı.
- [önem: düşük] `apps/web/src/app/sitemap.ts:6-7` (3. alan yolu) yorum "Askıdaki sayfa site haritasına girmez" diyor ama
  yalnız `/kurum-demosu`'yu çıkarıyor; askıdaki `/kurum-ac`, `/pilot`, `/giris-ve-hesap` haritada. Ya yorum ya liste.
- [önem: düşük] `apps/web/src/site/icerik.ts:256` yorumu "Hukuk metinleri avukat incelemesinden geçti (kurucu,
  05.11.2026)" ilk turdan açık; dayanak belgesi depoda yok. Kullanıcıya görünmüyor.
- [önem: düşük] `apps/web/src/bilesenler/temel.tsx:94` `Iskelet` hiçbir yerde kullanılmıyor (İP-07'den beri; `grep -rw`).
  Tasarım sistemi bileşeni ve İP-07 raporunda anılıyor; silinmesi kurucu kararı.
- [önem: düşük] `apps/web/src/app/(site)/page.tsx:436` Hamamönü bandı 72rem'de en çok 1200 px kopyaya sahip; DPR 2
  ekranda 2300 px gerekir, hafif yumuşak görünür. Aynı şekilde `/guvenlik` görseli DPR 2'de ~1530 px ister, en büyük
  kopya 1280. Daha büyük kopya üretimi kurucu işi.

## Başka alan

- `apps/web/src/app/sitemap.ts` (3. alan): yukarıdaki askı/harita tutarsızlığı.
- `docs/tasarim/gorseller.md` (5. alan): 5. alan güncellemiş görünüyor (canvas, kalite 0,72, çağrılmayan dosyalar
  notu). "İlk ekran dışındakiler tembel yüklenir" kuralı telefonda üç sayfada tutmuyor (yukarıda).
- `docs/tasarim/denetim.md:32` (5. alan) paylaşım kartını `og.png` diye anıyor; dosya `marka/og.jpg` (af9fe2c).
- `apps/acik-mcp/src/yardim.ts` (1. alan) bu tur başında `:371,384` hâlâ "bağlayıcı" diyordu; aynı dosyanın geri
  kalanı ve site "bağdaştırıcı". 1. alan dosyayı değiştirdiği için yeniden bakılmalı.
- [önem: yüksek, 5. alan / kurucu: Cloudflare ayarı] Canlıda Cloudflare "Email Address Obfuscation" açık:
  `/iletisim`, `/kvkk`, `/gizlilik`, `/kosullar` sunucu HTML'inde `mailto:` yerine `/cdn-cgi/l/email-protection#…`
  bağlantısı ve `<span class="__cf_email__">` yer tutucusu var (curl). Çözücü betik
  (`/cdn-cgi/scripts/…/email-decode.min.js`) sitenin CSP'sine takılıyor (konsol: `script-src … 'strict-dynamic'`
  ihlali, engellendi) ve Cloudflare'in değiştirdiği metin React hidrasyonunu bozuyor (konsol: React #418, metin
  uyuşmazlığı; sayfa istemcide yeniden çiziliyor). JS çalışınca React adresi doğru yazıyor (`mailto:iletisim@akredit.org`
  görüldü), ama JS'siz okuyucu, arama motoru ve ilk boyamada KVKK başvuru adresi yer tutucu. Öneri: Cloudflare
  panelinde Scrape Shield › Email Address Obfuscation kapatılsın (kodda değişiklik gerekmez).

## Bakıldı, sorun yok

Okuma kapsamı: son değişikliklerin metin farkı (060ac7e..HEAD) tamamen; `gorsel.tsx`, `askida-tanitim.tsx`,
`hata-sayfasi.tsx`, `tanitim.tsx`, `barindirma.ts`, `kurulum.ts`, `logo.tsx`, `(site)/layout.tsx`, ana sayfa,
`/guvenlik`, `/deneyin`, `/kurum-demosu`, `butceler.ts`, `performans.spec.ts`, `sayfalar.ts`, `playwright.config.ts`
baştan sona. `icerik.ts`'in çoğu, `deneyin` panelleri, `bilesenler` (logo dışı), e2e speclerinin çoğu ve öteki
sayfalar yalnız `grep`, dışa aktarım taraması ve canlı HTML denetimiyle tarandı; satır satır okunmadı.


- Orkestratör ipucu 5: `ankara-*` asılları ve `tasarim/paylasim.webp` dışında `public/` altındaki her dosya koddan,
  CSS'ten, `layout.tsx`'ten ya da betiklerden çağrılıyor; `marka/` altındaki baskı dosyaları `docs/marka.md`'de
  "site dışı" diye belgeli. `GORSELLER`'deki 32 türevin hepsi diskte; en-boy oranları dosyalarla tutarlı (WebP
  başlığından okundu).
- Alt metinler: anlamlı görseller (`/mcp-kullan`, `/proje`, kurulum ekran görüntüleri) Türkçe alt metinli; süsler
  `alt=""` ve `aria-hidden`. Tanıtım PNG'si `alt=""`, yanında bağlantı metni var.
- Erişilebilirlik (canlı HTML, 31 sayfa): her sayfada tek h1, atlayan başlık düzeyi yok, adsız bağlantı yok, sayfa içi
  kırık çapa yok; sayfalar arası çapalar (`/nasil-calisir#donem` vb.) hedefte var.
- `SAYFALAR` ↔ `(site)` dizinleri: 23 kaydın hepsinin sayfası var; `/giris`, `/davet`, `/kurum-ac/dogrula` bilerek
  `SAYFALAR` dışında. Canlıda bütün site sayfaları, altı kılavuz, `/llms.txt`, `/robots.txt`, `security.txt`,
  hukuk paketi zip'i ve `og.jpg` 200.
- `/deneyin` "hiçbir şey gönderilmez" sözü: `src/deneyin` içinde `fetch`/beacon/WebSocket yok; yalnız panellerin
  `dynamic(import())` parçaları iner, e2e (`deneyin.spec.ts:22-27`) araç kodu yüklendikten sonraki istekleri sayıyor.
  `deneyin/page.tsx:39` "düz bağlantı" yorumu artık gereksiz temkin (e2e `_rsc` ön yüklemelerini zaten saymıyor),
  zararsız.
- Araç sayısı ve sürüm sitede elle yazılmıyor: `/mcp-kullan` listesi `ACIK_ARACLAR`'dan, odak menüsü
  `AKREDIT_ODAKLARI`'ndan geliyor. `llms.txt` tarayıcı araçları, demo askısı ve dört adımlı kurulumla güncel.
- Dışa aktarım taraması: kullanılmayan görünenler ya tip ya aynı dosyada kullanılan sabit; `yz-tarayici.ts` ve
  `crypto-tarayici.ts` `next.config.ts:45-48` takma ad dolgularıdır, ölü değil. Gerçek ölü tek bileşen `Iskelet`.
- e2e: var olmayan görsele, kaldırılan `araclar` şeridine ya da eski metne bakan beklenti yok (`grep`).
  `duman.spec.ts:33`'teki 8 kurulum görseli beklentisi sayfayla tutarlı.
- `Tanitim` (ana sayfa): süreyi fare ve odakta durduruyor, kapatma düğmesi 44 px, PNG 7 KB.

## Doğrulama

- `npx biome check apps/web`: 326 dosya, hata yok, uyarı yok (başlangıçta 1 uyarı vardı: `pilot.spec.ts:106`).
- `pnpm --filter @akredit/web typecheck` (`tsc -p .` ve `tsc -p e2e`): temiz, çıkış 0.
- `pnpm --filter @akredit/web test`: 50 dosya, **398 test geçti**, 0 düşen.
- `playwright.config.ts`: `tsc --noEmit --strict --types node` temiz; `playwright test --list --project performans`
  yükleniyor. e2e yerelde koşturulmadı (CI'da sınanacak: `sayfalar.ts`'e eklenen yedi sayfa ve `workers: 1`).
- Canlı ölçümler: `curl` ile 31 sayfa + HTML ayrıştırma (başlık, bağlantı, çapa, görsel öznitelikleri, ön yüklemeler);
  uygulama içi tarayıcıda 360×740, 375×812 ve 1280×800'de görsel konumu, `currentSrc`, LCP öğesi.
- CI günlükleri: `gh run view 43329738041 / 43789568191 / 46338196646 / 45097651560 / 43789426269 --log-failed`.
- CI ya da yayın olmadan doğrulanamayan üç değişiklik: `playwright.config.ts` `workers: 1` (TBT etkisi), `sayfalar.ts`'e
  eklenen yedi `/belgeler` sayfası (axe/klavye/bağlantı taraması), 404 görselinin ön yüklemesinin kalkması.
- Metin değişikliklerine bakan e2e beklentisi yok: `apps/web/e2e`'de "bağlayıcı", "Ücretsiz planda", eski `/guvenlik`
  cümlesi, "atılır/takma ad" (mcp-kullan), "demoda", "hesap açmadan", eski "menü gelmezse" cümleleri aranmıyor (`grep`);
  `klavye.spec.ts` ve `erisilebilirlik.spec.ts`'te yol başına istisna yok.
