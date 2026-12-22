# Uygulamalar (panel, API, işçi, kurum MCP, CLI), ikinci tur

Kapsam: `apps/web/src/**` (`app/(site)`, `site`, `deneyin`, `bilesenler` hariç), `apps/isci`, `apps/mcp`, `apps/cli`.
Başlangıç: `03a4f4e`. İlk turdan bu yana bu yollarda değişen: 12.11.2026 demo/barındırma işleri (`demo/uc.ts`,
`demo/yonlendirme.ts`, `api/deneyin/cikis`, `guvenlik/istemci-adresi.ts`, `kimlik/ayar.ts`, form uçlarının GET → 303'ü,
panel ve değerlendirici yerleşimlerinin askıdaki yönlendirmesi). `apps/isci` ve `apps/cli` değişmedi; `apps/mcp`'de
yalnız yorum değişti.

## Düzeltildi

- `apps/web/src/kimlik/ayar.ts:66-75` 12.11'de eklenen `tamAdres()` şemayı büyük/küçük harf duyarlı arıyordu:
  `AKREDIT_ADRES=HTTPS://akredit.org` → `https://HTTPS://akredit.org`. Bu adresi `z.url()` kabul ediyor ve kökeni
  `https://https` çıkıyor (denendi: `new URL(...)`); sonuç bütün köken denetimlerinin sessizce 403 vermesi ve bozuk
  bağlantılar olurdu. Düzenli ifadeye `i` bayrağı eklendi. İşlevin adı da `semaliAdres` yapıldı: `site/yapisal.ts`
  aynı adla bambaşka bir işlev dışa aktarıyor (`tamAdres(yol)` → site adresi + yol); yanlış içe aktarmaya açıktı.
  Başka kullanan yok (`git grep`). (doğrulama: `kimlik/ayar.test.ts`'e büyük harfli şema beklentisi eklendi)
- `apps/web/src/app/anket/sunucu.ts:19` Anket davet bağlantılarının kök adresi ham `process.env.AKREDIT_ADRES`'ten
  okunuyordu. Coolify `SERVICE_FQDN_WEB`'i yalnız alan adı olarak verirse (`infra/coolify/docker-compose.yml:26`;
  `tamAdres()` tam da bunun için eklenmişti) e-postadaki bağlantı şemasız (`akredit.org/anket/...`) gidecekti
  (`packages/anket/src/vt.ts:221` `anketBaglantisi(b.adres, ...)`). Artık `kimlik.ayar.temelAdres` (aynı değişkenin
  doğrulanmış, şeması tamamlanmış hâli). `?? "https://akredit.org"` yedeği ölüydü: `tekiller()` AKREDIT_ADRES yoksa
  zaten durur. (doğrulama: tip denetimi; askıdaki koddaki gerçek hata, ADR 0008 kapsamında)
- `apps/web/src/demo/uc.ts:39-44,57,94` 12.11'de eklenen `demoCikisUcu`, `demoUcu`'daki köken denetimini satır satır
  kopyalamıştı → dosya içi tek `kokenIzinli` + `kokenHatasi`. Davranış aynı (demo testlerinin 403 beklentileri geçiyor).
- `apps/web/src/demo/yonlendirme.ts:11` `AKREDIT_DEMO === "1"` kuralı üç yerde yazılıydı (`uc.ts` `demoAcikMi`,
  `yonlendirme.ts`, `site/barindirma.ts`). Tek tanım artık sunucu paketi çekmeyen `yonlendirme.ts`'te; `uc.ts` aynı
  işlevi yeniden dışa aktarır (eski içe aktarmalar bozulmaz). `site/barindirma.ts` 2. alanın, dokunulmadı (aşağıya bakın).

- `apps/web/src/app/mcp/route.ts:1-4` (6. alanın bulgusu) Yorum "araçlar salt okuma ve deterministik" diyordu;
  `kaynak_dogrula` sabit açık kataloglara sorar, deterministik değildir → `apps/acik-mcp/src/sunucu.ts:1-2` ile aynı
  anlatım. (yalnız yorum)
- `apps/web/src/app/sitemap.ts:6-8` (6. alanın bulgusu) Yorum "Askıdaki sayfa site haritasına girmez (ADR 0008)"
  diyordu; listede yalnız `/kurum-demosu` var, askıda etiketli tanıtım sayfaları haritada ve ADR 0008'de böyle kural
  yok → yorum gerçek ayrımı anlatıyor (oturum açılamayan ekran dışarıda, durum anlatan sayfalar içeride; kural bu
  dosyada). Liste değişmedi, karar listesinde. (yalnız yorum)

## Kurucu kararı gerekiyor

- [önem: düşük] (2. alanla ortak, 6. alandan) `apps/web/src/site/icerik.ts:353-357` `gecerliDurum` `/kurum-demosu`
  kaydının (`icerik.ts:278-281`, `durum: "askida"`) etiketini yalnız `AKREDIT_BARINDIRMA`'ya göre çeviriyor; oysa demo
  oturumu `AKREDIT_DEMO`'ya bağlı (`demo/yonlendirme.ts` `demoAcikMi`). Barındırma kapalı + demo açık kurulumda
  `/proje` demoyu "askıda" gösterir (çalışırken); barındırma açık + demo kapalıyken "çalışıyor" gösterir (çalışmazken).
  Öneri: `/kurum-demosu` için durum `demoAcikMi() || ORNEK_VERI`'ye bağlansın (2. alanın dosyası).
- [önem: düşük] (6. alandan) `apps/web/src/app/sitemap.ts:6-11` `HARITA_DISI` yalnız `/kurum-demosu`; askıda etiketli
  `/kurum-ac`, `/pilot`, `/giris-ve-hesap` canlı site haritasında. Yorum gerçeğe çekildi (aşağıda); liste aynı kaldı.
  Karar: askıda etiketli tanıtım sayfaları da haritadan çıksın mı? Öneri: kalsın (durumu dürüstçe anlatan sayfalar),
  yalnız oturum açılamayan ekran dışarıda.

- [önem: orta] **CLI Türkçe karakter denetimi hâlâ doğru yazılmış sözcükleri hata sayıyor; düzeltme 3. ve 4. alanı
  birlikte ister.** Doğrulandı: `notlar.tr = "Dersin devamını izlemek için haftalık ders notlarının incelenmesi
  önerilir."` ile hem komutun kullandığı yol (`apps/cli/bin/akreddit:739` → `lib/cekirdek.mjs` →
  `@akredit/cekirdek` varsayılan "cli" kural seti) hem eski başvuru uygulaması (`apps/cli/lib/bologna-taslak.mjs:9`)
  `Türkçe: Türkçe karakteri düşürülmüş kelimeler: devamı, notlarını, incelenmesi.` hatası veriyor. İlk turdaki düzeltme
  (`packages/cekirdek/src/bologna/taslak.ts:59` `ASCII_TURKCE_GUNCEL`) yalnız açık MCP'nin "guncel" setinde; "cli" set
  eşdeğerlik için bilerek eski ifadede bırakıldı ve bunu `packages/cekirdek/test/taslak.test.ts:204-206` sınıyor.
  Yalnız `bologna-taslak.mjs`'i düzeltmek komutun çıktısını değiştirmez (komut çekirdekten geçer) ve 4. alanın o
  testini kırar; `lib/cekirdek.mjs`'e `kuralSeti: "guncel"` vermek ise ÖÇ sayısı, iş yükü aralığı gibi başka kuralları
  da değiştirir. Öneri (üç dosya birlikte, tek commit): (1) `packages/cekirdek/src/bologna/taslak.ts:256` iki set için
  de `ASCII_TURKCE_GUNCEL` (ve `ASCII_TURKCE` sabitini sil); (2) `apps/cli/lib/bologna-taslak.mjs:9,122` aynı ifade:
  `/(?<![\p{L}\p{N}_])(icin|…|devami|…|notlarini|…)(?![\p{L}\p{N}_])/giu` (`devam[ıi]` → `devami`,
  `notlar[ıi]n[ıi]` → `notlarini`, `incelenmesi` çıkar); (3) `taslak.test.ts:205` beklentisini "hata yok"a çevir;
  (4) `apps/cli/test/bologna-taslak.test.mjs`'e önce düşen, sonra geçen test: yukarıdaki cümle Türkçe hatası vermez,
  `"notlarini haftalik"` verir; `esdegerlik.test.mjs`'e aynı cümleyle bir eşdeğerlik satırı. CLI çıktısı değişir
  (yanlış hata kalkar); bu yüzden karar listesinde.
- [önem: orta] **`/panel/onaylar` performansı (CI'da TBT 314/300).** Bütçe 2. alanda; yalnız neden ve seçenek:
  - Sayfa 42 önerinin hepsini tek istemci bileşeninde (`app/panel/onaylar/onay-kutusu.tsx`, 775 satır) çiziyor. Her kart:
    rozet, başlık, metin, gerekçe, atıf düğmeleri (her birinde `FileText` simgesi), 3-4 eylem düğmesi (her birinde lucide
    SVG), yüksek riskte alıntılar. DOM 2714 (istisna bütçesi 3500, `e2e/butceler.ts:30`); TBT'yi taşıyan hidrasyon.
  - `onay-kutusu.tsx:94-97` Hidrasyondan hemen sonra `setHazir(true)` ve `kaynak.bekleyenOneriler().then(setOneriler)`
    bütün listeyi iki kez daha çizdiriyor; oysa liste sunucudan `ilkOneriler` olarak geldi. (Yeniden çekmenin gerekçesi
    servis çalışanının çevrim dışında önbellekten verdiği eski HTML olabilir, `mobil.ts` "ag-once".)
  - `onay-kutusu.tsx:300-418` Satırlar satır içi, `memo` yok; her `onFocus → setOdak` ve seçim değişikliği bütün kartları
    yeniden çizer. `sirali.indexOf(o)` her satırda (n² ama n küçük).
  - `app/panel/onaylar/page.tsx:16` `kanitAdlari` için bütün kanıtlar çekilip her başlık RSC yüküne konuyor; yalnız
    atıflarda geçenler yeter. `app/panel/layout.tsx:20-24` kenar sayacı için bütün bekleyen liste ikinci kez çekiliyor
    (yalnız `.length` kullanılıyor).
  - Ölçüm örnek veri kipinde yapılıyor ve istemci paketi örnek veri setini de taşıyor (aşağıdaki paket maddesine bakın);
    bu, gerçek kipte olmayan bir ayrıştırma maliyeti ekliyor.
  - Seçenekler (etkileri ölçülmedi, DOĞRULANMADI): (a) bağlama yeniden çekmeyi `startTransition` içine almak ya da
    yalnız sayfa önbellekten geldiyse yapmak; (b) kartı `memo`'lu ayrı bileşene çıkarmak; (c) kartlara
    `content-visibility: auto` + `contain-intrinsic-size`; (d) düşük/orta risk gruplarında eylem düğmelerini yalnız odaktaki
    kartta göstermek (yüksek riskin kanıtları ve alıntıları HER ZAMAN açık kalmalı, `GRUP_ACIKLAMASI` kuralı); (e) bütçe
    notundaki sayfalama (İP-13). Öneri: (a)+(b) en küçük ve davranışı değiştirmeyen adım; e2e `data-hazir` işaretine
    bağlı (`e2e/telefon.spec.ts`, `duman.spec.ts`), korunmalı.
- [önem: orta] `apps/web/src/veri/istemci.ts:5,190` **Gerçek veri derlemesinde de istemci paketi örnek veri setini
  taşıyor.** `istemciVeriKaynagi()` `bellek.ts`'i (o da 800 satırlık `ornek.ts`'i) durağan içe aktarıyor; seçim
  `GERCEK_VERI` ile yapılıyor ama sabit başka modülden (`kip.ts`) geldiği için paketleyici dalı atamıyor. Kanıt: yereldeki
  `NEXT_PUBLIC_AKREDIT_ORNEK_VERI=0` derlemesinde (`.next`, 12.11) örnek öneri metni ("Danışma kurulu toplantı notları,
  Mayıs 2026") beş ayrı istemci parçasında (37-65 KB) birer kez geçiyor. Seçenek: örnek kipte `bellek.ts`'i dinamik
  içe aktarmak ya da koşulu çağrı yerinde `process.env.NEXT_PUBLIC_AKREDIT_ORNEK_VERI === "1"` diye yazıp derlemede
  doğrulamak. Paket boyutunu değiştirir; derleme ve e2e ile sınanmalı.
- [önem: düşük] `apps/web/src/app/api/deneyin/cikis/route.ts:14-17` Çıkış ucunda `/api/deneyin`'deki try/catch yok:
  `tekiller()` ya da Better Auth hata verirse betiksiz form ham Next 500 sayfası görür. Ayrıca `demoCikisUcu`
  (`demo/uc.ts:98-110`) oturum kapatma yanıtının başarısına bakmadan "çıktınız" yönlendirmesi yapıyor; kapanmadıysa çerez
  kalır. Örnek veri kipinde demo şeridi `?rol=` ile açıldığı için "Demodan çık" düğmesi (`demo/rehber-turu.tsx:25`)
  oturum olmadan da görünüyor ve kimlik ayarı olmayan tanıtım kurulumunda 500'e gider. Öneri: hata durumunda
  `/kurum-demosu?hata=hazir`'a 303; düğmeyi yalnız sunucudan gelen demo rolü varken göstermek.
- [önem: düşük] Betiksiz formlara JSON: `demo/uc.ts:43-44` (köken 403), `api/deneyin/route.ts:17` (demo kapalı 404),
  `site/barindirma.ts` `barindirmaKapaliYaniti` (503) form gönderiminde ham JSON gösterir. Tarayıcılar form POST'unda
  Origin gönderdiği için 403 pratikte görülmez; 404/503'e yalnız eski bir sekmeden ulaşılır. Öneri: form türünde
  (`content-type` JSON değilse) ilgili sayfaya `?hata=` ile 303, `beklenmeyenHataYaniti` gibi.
- [önem: düşük] `apps/web/src/kimlik/erisim.ts:232-235` `hataYaniti` beklenmeyen hatayı (ErisimHatasi dışı) hiçbir yere
  yazmadan 500'e çeviriyor; `korumali` ile sarılı bütün uçlar (`/api/kurulum`, `/api/davet`, değerlendirici soru,
  abonelik) böylece sessizce düşer. `/api/v1` ise `kayitci` ile yalnız hata adını yazıyor (`api/_ortak/sunucu.ts:104`).
  `api/deneyin/route.ts:22` `catch {}` de aynı. Öneri: aynı biçimde yalnız `e.name` yazmak (kişisel veri, ileti yok).
- [önem: düşük] Köken denetimi hâlâ yedi kopya: `kimlik/kurum-acilisi.ts:31`, `pilot/basvuru.ts:98`,
  `app/api/istek/_ortak.ts:44`, `app/api/davet/route.ts:20`, `app/panel/dersler/[id]/tarama/yukle/route.ts:25`,
  `demo/uc.ts:40` (bu turda dosya içinde teke indi). Hepsi eşdeğer. Askıdaki kodda (ADR 0008 yalnız gerçek hata) olduğu
  için toplanmadı; barındırma geri açılırken `guvenlik/koken.ts` gibi tek yardımcıya alınabilir.
- [önem: düşük] `apps/web/package.json:37` `@fontsource/oswald` artık hiçbir yerden içe aktarılmıyor (yazı tipi
  dosyaları `public/yazi-tipleri`'ne kopyalandı, `app/yazi-tipi.css`). `@fontsource/lato` yalnız
  `apps/web/scripts/marka-uret.ts:65` kullanıyor; o da Lato 1.x'tir ve `yazi-tipi.css:11`'e göre ğ Ğ ş Ş İ içermez:
  marka PNG'lerine bu harfler girerse sistem yazı tipine düşer. Bağımlılık değişikliği bu turda yasak; karar: oswald
  kaldırılsın mı, marka betiği `public/yazi-tipleri/LatoLatin-Bold.woff2`'ye mi geçsin?
- [önem: düşük] Askıdaki panel yönlendirmesi yerleşimde (`app/panel/layout.tsx:16-18`, `degerlendirici/layout.tsx:14`).
  App Router yerleşim ile sayfayı paralel işler; yerleşimin `redirect`'i sayfanın `panelVeriKaynagi()` →
  `tekiller()` çağrısını durdurmaz (yanıt yönlendirme olur ama sayfa kodu veritabanına gitmeyi dener). Ayrıca
  `/panel/**` altındaki rota işleyicileri (`tablolar/indir`, `tarama/yukle`, `onaylar/abonelik`) yerleşimden hiç geçmez.
  Kapanış 7 gereği uçlar açık kalabilir; yalnız "veritabanına gitmeden" yorumu tam doğru değil. Seçenek: aynı denetimi
  `proxy.ts`'te `/panel` ve `/degerlendirici` için yapmak. DOĞRULANMADI: canlıda sayfa kodunun gerçekten bağlantı
  denediği (günlükte iz aranmalı).

### İlk turdan, hâlâ açık (yeni bilgi yok, yalnız durum)

- `src/proxy.ts:25` eşleştiricideki `sw.js` / `manifest.webmanifest` istisnası hâlâ ölü; artık `/yazi-tipleri/*` de
  nonce'lu CSP başlığıyla gidiyor (zararsız).
- `app/panel/layout.tsx:19-24` oturum istek başına üç kez çözülüyor (`panelVeriKaynagi`, `panelDemoBilgisi`, sayfa).
- `app/panel/dersler/[id]/tarama/yukle/route.ts:38,52` gövde (100 MB'a kadar) oturumdan önce okunuyor; ayrıca rota
  işleyicisinde `servisBaglami()`'nin `redirect()`'i JSON yerine 307 + giriş sayfası döndürür.
- `apps/mcp/src/cli.ts:26-36` `--http` kipinde gövde sınırsız, `isle` hatası yakalanmıyor; `tasima.ts:51` `istek.json()`
  sınırsız.
- Kullanılmayan dışa aktarımlar (`uyelikBul`, `portalSaglayicisiAyarla`, `PAKET`, `IsciDurumu.sonHata`), `isci/ana.ts`'in
  `infra/` içe aktarması, `playwright.config.ts` yolu, çok kurumlu üyelikte sırasız `uyelikler[0]`
  (`kimlik/erisim.ts:76`): değişmedi.

## Başka alan

- (4) `packages/cekirdek/src/bologna/taslak.ts:53-59,256` ve `packages/cekirdek/test/taslak.test.ts:204-206`: CLI
  Türkçe karakter düzeltmesinin çekirdek yarısı (yukarıdaki karar maddesi). Bu iki dosya değişmeden CLI düzeltilemez.
- (2) `apps/web/src/app/(site)/kurum-demosu/page.tsx:5` `demoAcikMi`'yi `demo/uc.ts`'ten alıyor; o dosya `@akredit/servis`,
  Better Auth ve Drizzle'ı (kimlik sunucusu) çeker. Artık `demo/yonlendirme.ts`'ten alınabilir (aynı işlev, hafif).
- (2) `apps/web/src/site/barindirma.ts:36` `askidaPanelYonlendirmesi` `ortam.AKREDIT_DEMO === "1"`'i yeniden yazıyor;
  `demoAcikMi` (`demo/yonlendirme.ts`) kullanılabilir. Yeni dosya başı yorumu (satır 4-5) "AKREDIT_DEMO=1, demo/uc.ts"
  diyor; tanım artık `demo/yonlendirme.ts`'te (`uc.ts` yeniden dışa aktarır, yorum yanlış sayılmaz).
- (2) `apps/web/e2e/butceler.ts:29` istisna yorumu "ölçüm: 2615 öğe" diyor; CI'daki son ölçüm 2714.
- (5) `apps/web/scripts/marka-uret.ts:65,69` Lato 1.x ile çizim ve `/opt/pw-browsers` varsayılanı (yukarıda).

## Bakıldı, sorun yok

- `guvenlik/istemci-adresi.ts`: sıra acik-mcp ile aynı, XFF ilk öğesi kullanılmıyor, uzunluk 64'e kesiliyor; beş eski
  kopya kaldırılmış, hepsi bu yardımcıyı çağırıyor (`kimlik/sunucu.ts:88`, `kurum-acilisi.ts:36`, `pilot/basvuru.ts:104`,
  `istek/_ortak.ts:50`, `demo/uc.ts:26`). Testli.
- `demo/yonlendirme.ts` ile `site/barindirma.ts` `askidaPanelYonlendirmesi` tutarlı: barındırma ya da demo açıksa
  yerleşim yönlendirmez; demo açık + barındırma kapalıyken süresi dolan oturum `/kurum-demosu`'na, barındırma açıkken
  `/giris`'e gider. Beş `redirect("/giris")` kopyasının hepsi `oturumsuzYonlendirme()`'ye çevrilmiş.
- Form uçlarının GET'i (`api/deneyin`, `api/deneyin/cikis`, `api/davet`, `api/pilot`, `api/kurum-acilisi`,
  `.../dogrula`): göreli `location` ile 303 ve `no-store`; POST davranışı aynı. `/api/deneyin` beklenmeyen hatada form
  isteğine `/kurum-demosu?hata=hazir` 303, JSON istemcisine 500 JSON; testli.
- `demoCikisUcu`: köken denetimi var; Better Auth `sign-out`'u çerezle çağırıyor, `set-cookie`'leri aktarıyor,
  `Clear-Site-Data: "cache"` ekliyor; test sunucu tarafında oturumun silindiğini de sınıyor.
- `barindirmaAcik()` kullanımı: yeni kayıt uçlarının üçü (`kurum-acilisi`, `.../dogrula`, `pilot`) kapalıyken 503;
  `/kurulum` kapalıyken sihirbazı değil tanıtımı gösteriyor; panel ve portal kapalı + demo kapalıyken yönleniyor.
  Oturum isteyen uçların açık kalması kapanış 7 ile uyumlu.
- `app/layout.tsx` ön yüklenen üç yazı tipi `yazi-tipi.css`'teki adreslerle birebir; `public/yazi-tipleri`'nde var;
  `DURAGAN_YOLLAR`'a `/yazi-tipleri/:yol*` eklenmiş ve testli.
- `app/onay/eposta/route.ts`: nonce'lu `<style>`, `noindex`, `no-store`; GET tüketmez.
- zod doğrulaması: `api/davet` (strict), `demo/uc.ts` (`z.enum(DEMO_ROLLERI)`), `kurulum-uclari.ts` (`RolGirdisi`
  strict, diğer gövdeler servis şemalarında), `onaylar/mobil.ts` abonelik; `degerlendirici/soru/yanit` gövdeyi
  `soruSor`'a ham veriyor, şema orada (`_portal/portal.ts`).
- Gizli bilgi: giriş/davet bağlantıları yalnız geliştirme kipinde (`NODE_ENV !== production` ve açık bayrak) konsola;
  API hatasında yalnız hata adı yazılıyor. Kullanıcıya dönen hata iletileri Türkçe ve sade.
- `robots.ts` kişiye özel sayfaları kapatıyor; `belge-yukle`, `kurulum`, `anket`, `bakim` sayfa düzeyinde `noindex`.
- `apps/isci`, `apps/mcp`: ilk turdan beri değişmedi; testler geçiyor. `apps/cli` komut listesi README ile tutarlı.

## Doğrulama

- `pnpm --filter @akredit/web typecheck` (kod düzeltmelerinden sonra; sonrası yalnız yorum): temiz.
- `pnpm --filter @akredit/web test`: 50 dosya, 398 test; ilk koşuda 1 düşen: `src/site/askida-tanitim.test.ts`
  (2. alanın testi) 60 sn zaman aşımı, makine diğer ajanların koşularıyla yüklüyken. Yalnız o dosya + `src/demo` +
  `src/kimlik/ayar.test.ts` yeniden: 3 dosya, 28 test, hepsi geçti. Düşüşün nedeni yük; bu turdaki değişikliklerle
  ilgisi görünmüyor.
- `pnpm --filter @akredit/isci test`: 70/70 geçti (değişiklik yok, taban). `pnpm --filter @akredit/mcp test`: 23/23.
  `apps/cli` `node --test`: 38/38.
- `npx biome check` değişen yedi dosyada: temiz.
- CLI hatası elle doğrulandı: `node --input-type=module -e` ile aynı cümle `lib/cekirdek.mjs` ve
  `lib/bologna-taslak.mjs`'ten geçirildi, ikisi de `devamı, notlarını, incelenmesi` hatası verdi.
- Örnek verinin istemci paketinde olduğu: yereldeki `.next` (12.11, `NEXT_PUBLIC_AKREDIT_ORNEK_VERI=0`) parçalarında
  `grep`. Yeni derleme yapılmadı.
- Hiçbir git durum komutu çalıştırılmadı; bağımlılık değişmedi.
