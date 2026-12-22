# 5. Belgeler, plan, altyapı, kök (ikinci tur, 2026-12-22)

Başlangıç `03a4f4e`. Bu alanda 16 dosyada 17 düzeltme yapıldı; commit yok. Kod ve CI davranışı değişmedi. Altyapıda
tek değişiklik bir Dockerfile yorumudur. Orkestratörün ek işi (6. alanın bulguları) de buradadır: madde 14-17 ve
kurucu listesindeki "ADR 0010 taslağı" ile "`verify:canli` / ilke 7".

## Düzeltildi

1. `docs/tasarim/gorseller.md` baştan sona kodla hizalandı. Kod tarafı: `apps/web/src/site/gorsel.tsx` (`GORSELLER`), `globals.css:331-351`, `hata-sayfasi.tsx`, `askida-tanitim.tsx`.
   - `:7`: "Üretim: Midjourney, 2026-11-05" gravür serisine aitti. Ankara serisinin tarihleri (12.11 ve 13.11.2026) yazıldı.
   - `:9-11`: "Pillow ile küçültülüp WebP kalite 50-55, doku 35" yanlıştı. Doğrusu: dosyalar tarayıcıda canvas ile ortadan kırpıldı ve WebP 0,72 kalitede kodlandı; asıllar depoda yok. 0,72 sayısının depodan değil, görselleri üreten oturumun kaydından geldiği belirtildi.
   - `:24`'te tabloyu ikiye bölen boş satır ve `:46`'da kurallar listesindeki boş satır kaldırıldı.
   - Dosya sütunu artık sunulan kopyaların adını veriyor (ör. `ankara-amfi-840/1680.webp`).
   - `nasil` görselinin `/nasil-calisir`'e ait olduğu yazıldı.
   - Arşiv görselinin yerine uygulama içi `/bakim` eklendi; Coolify bakım sayfasının `bakim.webp` kullandığı yazıldı.
   - `:48-49` eskiydi: "Telefonda kâğıt dokusu indirilmez; 480 piksellik kopya" diyordu, ama ne 480'lik kopya ne kâğıt dokusu var. Doğrusu: telefonda da aynı dosya, 40rem altında yüzde 220 büyütülür.
   - Tabloda olmayan kurulum ekran görüntüleri ve tanıtım simgesi eklendi. Kaynağı bilinmeyenler `DOĞRULANMADI` diye işaretli.
   - Seri başlığı "12-13.11.2026" oldu.
   - Doğrulama: bütün boyutlar `sips` ile, her dosyanın koddaki çağrısı `grep` ile denetlendi.
2. `plan/ip/IP-49-acik-mcp.md:92-` günlük 0.8.0'da (2026-11-08) bitiyordu; son 20 commit hiç yoktu. "2026-11-11 … 2026-11-13 (0.8.1, 0.8.2)" bölümü eklendi.
   - Kaynak yalnız `git log 060ac7e..03a4f4e` ve `review/2026-11-11/review.md`; test sayısı yazılmadı.
   - 0.8.1 = `575c4ef`, 0.8.2 = `fd1cc32` (`git log -p apps/acik-mcp/package.json`).
   - `e5d9b69` ve "CSP-CDN e2e sınaması" (kalan) da bölümde.
   - Eski kayıtlara dokunulmadı.
3. `docs/raporlar/IP-49.md:154-`: "Güncel durum 0.8.0" ve "Yapılmadı: güncel sürümün npm yayını" eskiydi. Bugün sürüm 0.8.2 ve yayın `npm-yayin.yml` ile kendiliğinden. Yeni bir "Ek: 0.8.1 – 0.8.2" bölümü eklendi; "Yapılmadı" listesinde CSP-CDN e2e sınaması korundu.
4. `docs/adr/0008-mcp-odagi-barindirma-askida.md:38-`: ilk turun 16. kararı uygulanmamıştı. Tarihli bir ek bölüm yazıldı. Karar metni değişmedi.
   - Bölüm, üretim işçisine bağlanmamış dört parçayı sayar: `politikaIscisi`, `dersDosyasiIscisi`, `clamdTarayici`, `tesseractOcr`. `grep` ile `ana.ts` ve `calisma/isci.ts` içinde geçmedikleri doğrulandı.
   - Bölümdeki not: demo bugün `/kurum-demosu`'nda, `AKREDIT_DEMO` varsayılanı 0.
5. `docs/isletim/README.md:7` ve `docs/isletim/yedekleme-ve-geri-donus.md:3`: belgeler yalnız `infra/uretim` WAL arşivini anlatıyordu. Canlı Coolify'da `archive_mode=off` olduğu (`infra/coolify/docker-compose.yml:129-142`, `4a0408d`) hiçbir belgede yoktu. Kapsam notu eklendi.
   - Depoda tanımlı bir yedek yok. Coolify arayüzünde yedek var mı: `DOĞRULANMADI`.
   - Ortam değişkeni varsayılanları da yazıldı (`AKREDIT_DEMO=0`, `AKREDIT_BARINDIRMA=0`). Arayüzde verilen değer: `DOĞRULANMADI`.
6. `infra/uretim/isci.Dockerfile:5-9`: yorum "gelistirme imajı `pnpm deploy` kullanır" diyordu; bu İP-36'dan beri yanlış. Yorum güncel düzene çekildi, imajı kullananlar da yazıldı. Değişiklik yalnız yorumda.
7. `docs/gelistirme.md`:
   - `:55`: canlı Coolify'ın hangi Dockerfile'ları kullandığı eklendi.
   - `:61`: `test:tarayici` adımı eklendi.
   - `:64`: derlenen Dockerfile'lar eklendi.
   - `:68`: Dependabot'un yalnız `infra/gelistirme`'yi izlediği yazıldı.
   - `:70-`: belgede hiç geçmeyen `yayin.yml` ve `npm-yayin.yml` eklendi.
8. `docs/strateji-raporu-2026-11.md`:
   - `:12`'ye, tablonun altındaki güncellemenin #2, #3 ve #9'u yenilediği notu konuldu (0.8.2).
   - `:18` #3'ün durumu "Kapandı" oldu.
   - `:29` tarihli güncelleme eklendi:
     - #3 kapandı (`7a50dec`).
     - #2 kısmen yapıldı.
     - #9 kurucu kararıyla kalıyor.
     - §1.2'deki "`bologna_*` 8 araç" rapor gününün sayısıdır; bugün 7 `bologna_` aracı ve 2 `obs_` aracı var. Bu sayılar `apps/acik-mcp/src` taramasından.
9. `docs/tasarim/denetim.md`:
   - `:5`: tarihli not eklendi. 25, 116 ve 120. maddeler `og.png` diyordu, dosya `og.jpg`. "Raster görsel yok" sözü artık doğru değil.
   - 108. madde "SON_GUNCELLEME tarihi var" diyordu. Hiçbir hukuk sayfası tarih göstermiyor; `SON_GUNCELLEME` yalnız site haritasında kullanılıyor (`apps/web/src/app/sitemap.ts:13`). Madde durumu "Karşılanmadı" yapıldı, eski değer de yazıldı.
10. `docs/danismanlik/2026-11-05-dis-inceleme-1.md` ve `-2.md`: 233 bağlantı yerel mutlak yoldu (`/Users/<kullanıcı>/…`, `file:///…`). GitHub'da kırıktı ve yerel kullanıcı adını gösteriyordu.
    - Bağlantılar depo köküne göreli yola çevrildi (`:N` → `#LN`). Metin değişmedi; başa bir not eklendi.
    - İşlemden önce yedek alındı. Çevrilen 233 bağlantının 232'sinin hedefi var.
    - `packages/baglayicilar/src/bologna/ayristir.ts` (`-2.md:103`) baştan yanlıştı; bu yol git geçmişinde hiç olmamış. Not içinde belirtildi.
11. `README.md:25`: `packages/*` satırına askıdaki servis katmanı eklendi.
12. `kaynaklar/resmi/README.md:3`: adlandırma kuralı `<kurum>-<belge>-<tarih>.pdf` diyordu, gerçek dosyalarla uyuşmuyordu. Kural gerçeğe çekildi (sürüm ya da tarih, PDF ya da DOCX) ve alt klasörler listelendi.
13. `docs/raporlar/IP-49.md:68` "ADR güncellenmedi" satırına, demonun bugün askıda olduğunu söyleyen tarihli not eklendi.
14. `plan.md:3`: "Demo (/deneyin, sentetik Örnek Üniversitesi) açık kalır" yanlıştı. Yerine şu yazıldı: tarayıcı araçları (`/deneyin`) açık; demo askıda (`/kurum-demosu`, canlıda `AKREDIT_DEMO=0`, 12.11.2026). Kanıt: `infra/coolify/docker-compose.yml:33`.
15. `SECURITY.md:5`: bildirim kanalı olarak e-posta eksikti. `iletisim@akredit.org` eklendi; adres `apps/web/src/site/iletisim.ts:11` (`ILETISIM_EPOSTA`) dosyasından alındı. Kanallar artık `apps/web/public/.well-known/security.txt` ile aynı (e-posta, GitHub, LinkedIn).
16. (madde 2'nin parçası) İP-49 günlüğüne `e5d9b69` (disk kesintisinin kaydı) eklendi.
17. (madde 2-3'ün parçası) Kalan işler listesine CSP-CDN e2e sınaması geri kondu; bu işin yapıldığını gösteren commit yok.

## Kurucu kararı gerekiyor

- [önem: yüksek] **CI kırmızısı büyük olasılıkla eşzamanlı ölçümden.** Bu bir öneri, uygulanmadı.
  - Kanıt (`gh run view 43329738041 --log-failed`, `03a4f4e`): "Running 249 tests using 2 workers".
    - `/panel/onaylar` bütçe testi 23:45:02–06.5 arasında koştu ve TBT 314 ölçtü.
    - Tam bu sırada (23:44:58.9–23:45:07.3) öteki çalışanda "yavaş 3G" `/panel/onaylar` testi koşuyordu, işlemci 4 kat yavaşlatılmıştı.
    - 3G grubu bitince sonraki 10 bütçe testi rahat geçti.
  - Neden: `apps/web/playwright.config.ts:31` `fullyParallel: true`. `performans.spec.ts`'deki iki `describe` (`:86`, `:111`) `mode: "default"` ile koşuyor. Bu ayar yalnız bloğun kendi içini sıraya koyuyor; iki blok iki ayrı çalışana dağılıyor. Bu yüzden `playwright.config.ts:63-64`'teki "tek çalışanda sırayla" yorumu doğru değil.
  - Seçenekler:
    - (a) `performans` projesine `workers: 1`. Playwright 1.64.1 bunu proje başına destekliyor (`node_modules/.pnpm/playwright@1.64.1/node_modules/playwright/types/test.d.ts:799`).
    - (b) İki bloğu tek `describe` altında toplamak.
    - (c) Her sayfada 3 ölçüm alıp ortancayı kullanmak.
  - Öneri: (a). Bütçe değişmez, `ci.yml`'e dokunmak gerekmez. Dosya 2. alanın. Not: ilk ölçümde pay 280/300 idi (`apps/web/e2e/butceler.ts:23`).
- [önem: yüksek] **ADR 0008 karar 3 gerçeği anlatmıyor** (`docs/adr/0008-mcp-odagi-barindirma-askida.md:22`). Karar "Demo (/deneyin, sentetik Örnek Üniversitesi) ve MCP bayraktan etkilenmez" diyor. Bugünkü durum:
  - Demo askıda ve `/kurum-demosu`'nda; `/deneyin` tarayıcı araçlarına ait.
  - Canlıda `AKREDIT_DEMO=0`.
  - `docs/adr/README.md:3` kuralına göre değişen karar yeni bir ADR ile "yerine geçer" diye işaretlenir. ADR 0008'e yalnız tarihli bir not ekledim, kararın kendisini değiştirmedim.
  - Öneri: aşağıdaki taslağı kurucu onaylarsa `docs/adr/0010-…md` olarak açmak; dizine bir satır, ADR 0008'e de "karar 3'ün yerine 0010 geçer" notu eklemek.
- [önem: yüksek] **Canlı veritabanının yedeği yok** (`infra/coolify/docker-compose.yml:124-162`). WAL arşivi kapalı, yedek birimi yok. `isci`, `goc` ve `vt` hâlâ çalışıyor. İçinde yalnız askıdaki hizmetin verisi var (`:55-58`).
  - Seçenekler:
    - (a) Bu üç hizmeti Compose profiline almak.
    - (b) Coolify'ın zamanlanmış yedeğini açmak.
    - (c) Olduğu gibi bırakmak.
  - Öneri: (a). Barındırma açılınca (b) ve WAL arşivi geri gelir.
- [önem: orta] **Yayındaki işçi imajı CI'da taranmıyor.**
  - `.github/workflows/ci.yml:188` `infra/gelistirme/isci.Dockerfile`'ı derleyip tarıyor.
  - Canlı (`infra/coolify/docker-compose.yml:64,115`) ve `yayin.yml:74` ise `infra/uretim/isci.Dockerfile`'ı kullanıyor. Bu imaj gizli bilgi ve kök kullanıcı taramasından geçmiyor.
  - İki Dockerfile'ın tek farkı `/veri/kanit`. `goc.ts`'nin de iki kopyası var.
  - Öneri: ikisini de teke indirmek (`infra/uretim`). Birlikte değişecek yerler: `ci.yml:156,188`, `infra/gelistirme/docker-compose.yml:32`, `docs/gelistirme.md:29,52`.
- [önem: orta] **npm yayını CI'ı beklemiyor** (`.github/workflows/npm-yayin.yml:13-17`). İş akışı yalnız `acik-mcp`'nin testini ve tipini koşuyor (`:62-66`). Pakete gömülen `cekirdek`, `olcme`, `cerceveler`, `baglayicilar` ve `yz` testleri koşmuyor.
  - Öneri: yayın işinde `verify:canli`'nin test kısmını da koşmak.
  - Kenar durum: yerel sürüm npm'dekinden düşükse de "farklı" sayılıyor (`:51`). O zaman `latest` etiketi eski sürüme geçer.
- [önem: orta] **`verify:canli` süzgecinde `@akredit/yetki` yok** (kök `package.json:21`). Oysa canlı `/kimler-icin` ve `/giris-ve-hesap` sayfaları ve `apps/web/src/site/icerik.ts` bu paketi içe aktarıyor. Öneri: `--filter @akredit/yetki` eklemek. Kök dosyada davranış değişikliği olduğu için dokunulmadı.
- [önem: orta] **`CLAUDE.md:21` ilke 7 ürünün gerisinde kalıyor.** İlke "kurum izin vermedikçe yurt dışına maskelenmeden gönderilmez" diyor. Kod ve site daha sıkı: izin yoksa hiç gönderilmez (ayrıntı: `review/6-tutarlilik.md`). Öneri: ilkeyi sıkı olana çekmek. Değişmez ilke metni olduğu için kararı kurucu verir.
- [önem: orta] **Kilometre taşları askıdan önceki takvimi gösteriyor** (`plan.md:122-129`). M2 "2026-12 sonu … pilot hazır" bu ayın tarihi. Öneri: tabloya "askıda (ADR 0008)" notu, açık MCP için de ayrı bir satır.
- [önem: orta] **Eski dosya adı:** `infra/coolify/docker-compose.yml:55` yorumu hâlâ "review.md madde 3" diyor. Doğru yol `review/2026-11-11/review.md`. Canlı dağıtım dosyası olduğu için dokunulmadı; sonraki compose değişikliğinde düzeltilmeli.
- [önem: düşük] **Tarayıcı iki kez kuruluyor** (`.github/workflows/ci.yml:61-62`): iki Node matrisinde de kuruluyor, oysa `test:tarayici` (`:77-80`) yalnız birinde koşsa yeter. Öneri: `if: matrix.node == 22`. Tam set kararı (madde 13) bundan etkilenmez.
- [önem: düşük] **Sabitlenmemiş imaj etiketleri:**
  - `infra/gelistirme/docker-compose.yml:12,43,60,105`: `pg17`, `latest` ×3.
  - `:28,79` ve bütün Dockerfile'lar: `node:22-alpine`.
  - Özetle sabitleme yok (`docs/guvenlik/bulgular.md:13`).
  - `.github/dependabot.yml:26` yalnız `/infra/gelistirme`'yi izliyor.
  - Öneri: Dependabot'a `/infra/coolify`, `/infra/uretim` ve `docker-compose` ekosistemini eklemek.
- [önem: düşük] **İşçi süzgeci fazla geniş** (`.github/workflows/ci.yml:41`): `^infra/` her `infra` değişikliğinde PostgreSQL işini ve işçi imajını tetikliyor (bir görsel ya da yorum değişikliği dahil). Öneri: `^infra/(gelistirme|uretim|kurum-ici)/`.
- [önem: düşük] **Koddan çağrılmayan görseller:** `apps/web/public/gorsel/ankara-{amfi,avlu,arsiv}.webp` ve `tasarim/paylasim.webp`. Toplam yaklaşık 327 KB ve herkese açık sunuluyor; amfi ve avlu en büyük kopyayla aynı bayt boyutunda. Öneri: silmek (`git rm`, 2. alanla birlikte).
- [önem: düşük] **Dosyasız, özetsiz çerçeve kayıtları:** `packages/cerceveler/src/veri.ts:154,179,199` ve `kaynaklar.json`'daki iki kayıtta dosya da SHA-256 da yok. Depodaki 29 dosyanın 29'u kayıtla eşleşiyor. Eksik özet ancak belge indirilince yazılabilir (ilke 6; indirmeyi insan yapar). Seçenek: belgeleri indirmek ya da bu eski çerçeveleri MCP listelerinden gizlemek.
- [önem: düşük] **Var olmayan yollar** (ilk turdan açık):
  - `plan.md:115,266` ve `plan/ip/IP-11-cerceveler.md:5,30` hiç olmamış bir `docs/arastirma/` klasörünü anıyor.
  - `plan/ip/IP-40-sifir-kisisel-veri.md:6` olmayan `packages/yz/src/envanter.ts` dosyasını anıyor.
  - Öneri: yanlarına "(yazılmadı)" notu.
- [önem: düşük] **`SECURITY.md:12` kapsamında açık MCP yok.** Eksik konular: giriş bilgisi reddi, kişisel veri taraması, `kaynak_dogrula` dış istekleri (SSRF), hız sınırı. Öneri: kapsama bir satır.
- [önem: düşük] **İP-49'un yol listesi eksik** (`plan/ip/IP-49-acik-mcp.md:6`): bu İP altında değişen `docs/tasarim/gorseller.md`, `public/gorsel/**`, `npm-yayin.yml` ve `infra/coolify/bakim/**` "sahip olduğu yollar"da sayılmıyor.

### ADR 0010 taslağı (kurucu onayına)

```
# ADR 0010: Sentetik demonun askıya alınması (ADR 0008 karar 3'ün yerine geçer)

- **Tarih:** <kurucu onay tarihi>
- **Durum:** önerildi

## Bağlam
ADR 0008 karar 3, demonun (/deneyin, sentetik Örnek Üniversitesi) barındırma bayrağından etkilenmeden açık kalacağını
söylüyordu. 12.11.2026'da canlıda demo açıkken kimlik gizlisi tanımsız olduğundan /panel 500 verdi. Demo da
barındırılan hizmet gibi veritabanı, işçi ve gizli anahtar ister; sponsor olmadan sürdürülemez.

## Karar
1. Sentetik Örnek Üniversitesi demosu askıdadır. Coolify'da `AKREDIT_DEMO` varsayılanı 0'dır
   (infra/coolify/docker-compose.yml). Kapalıyken /panel ve /degerlendirici /kurum-demosu tanıtımına yönlenir.
2. /deneyin tarayıcı içi araçların adresidir (veri sunucuya gitmez); askı onu etkilemez. Açık MCP de etkilenmez.
3. Demo, ADR 0008'in geri açma koşuluyla birlikte ya da kimlik gizlisi verilerek AKREDIT_DEMO=1 ile açılır.

## Sonuç
ADR 0008 karar 3'ün yerine bu karar geçer; ADR 0008'in geri kalanı geçerlidir.
```

## Başka alan

- (2) `apps/web/playwright.config.ts:31,63-66` ve `e2e/performans.spec.ts:86,111`: TBT çakışması (ayrıntı yukarıda).
- (2) `apps/web/public/gorsel/ankara-{amfi,avlu,arsiv}.webp` ve `tasarim/paylasim.webp`: koddan çağrılmıyor.
- (3) `apps/cli/README.md:126`: `LICENSE` ve `NOTICE` bağlantıları kırık; iki dosya da kökte.
- (4) `packages/cerceveler/src/veri.ts:146-213`: dosyasız üç eski çerçeve.

## Bakıldı, sorun yok

- `plan.md` §8 tablosuyla 49 İP dosyasının Durum satırı birebir aynı (betikle denetlendi). İP-49 "inceleme"de.
- Göreli bağlantılar: izlenen bütün `.md` dosyaları parantez ve köşeli ayraç bilen bir betikle denetlendi. 4 kırık kaldı:
  - `-2.md:103`: baştan yanlış yazılmış.
  - `docs/hukuk/kurum-paketi/00-okuyun.md:5`: zip içinde doğru.
  - 3. alandan 2 bağlantı.
- Ters tırnaklı yollar: yalnız bilinen 11 tarihsel kayıt kırık.
- Araç sayısı (22) ve sürüm (0.8.2) belgelerde tutarlı; eski değerler yalnız tarihli bölümlerde geçiyor. `CLAUDE.md` depo haritası `apps/` (5) ve `packages/` (15) ile birebir. `AGENTS.md`, `CLAUDE.md`'ye sembolik bağ.
- `kaynaklar.json`: 31 kayıt, 29 dosya; 29 SHA-256 eşleşiyor.
- İş akışlarındaki bütün eylemler SHA ile sabit.
- `npm-yayin.yml` doğru:
  - OIDC izni yalnız yayın işinde.
  - `prepack` dist'i derliyor.
  - Temiz klasörde 22 araç denetleniyor.
  - `--provenance` ve `repository` birlikte var.
  - `yayin.yml` kararı (madde 13) yeniden açılmadı.
- `infra/coolify/vt.Dockerfile` ile `surumler.env` aynı pgvector sürümünde. `infra/uretim/denetle.sh` BAŞARILI.
- Kök yapılandırma: `verify:canli` gömülü paketlerle uyumlu (yalnız `yetki` eksik, yukarıda). `pnpm-workspace.yaml`, `tsconfig.base.json` ve `biome.json` sorunsuz.

## Doğrulama

- `npx biome check infra .github package.json biome.json tsconfig.base.json pnpm-workspace.yaml`: 0 hata, 2 uyarı. İkisi de daha önce vardı: `infra/kurum-ici/vt-kullanici.test.ts:19`.
- `.md` dosyalarını Biome denetlemiyor (`!**/*.md`). Bunlar için bağlantı ve yol betikleri yeniden koşturuldu (sonuçlar yukarıda).
- `bash infra/uretim/denetle.sh`: BAŞARILI.
- 40 görselin boyutu `sips` ile denetlendi.
- `gh run view 43329738041 --log-failed`: TBT çakışmasının zaman damgaları buradan.
- `kaynaklar.json` SHA-256 denetimi: 29/29.
- Test koşturulmadı; hiçbir paketin kodu değişmedi.
- Değiştirilen dosyalar:
  - `docs/tasarim/gorseller.md`
  - `docs/tasarim/denetim.md`
  - `plan/ip/IP-49-acik-mcp.md`
  - `docs/raporlar/IP-49.md`
  - `docs/adr/0008-mcp-odagi-barindirma-askida.md`
  - `docs/isletim/README.md`
  - `docs/isletim/yedekleme-ve-geri-donus.md`
  - `docs/gelistirme.md`
  - `docs/strateji-raporu-2026-11.md`
  - `docs/danismanlik/2026-11-05-dis-inceleme-1.md`
  - `docs/danismanlik/2026-11-05-dis-inceleme-2.md`
  - `infra/uretim/isci.Dockerfile`
  - `README.md`
  - `kaynaklar/resmi/README.md`
  - `plan.md`
  - `SECURITY.md`
