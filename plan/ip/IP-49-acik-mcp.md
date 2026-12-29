# İP-49: Herkese açık Akredit MCP sunucusu ve tanıtımı

- **Durum:** inceleme
- **Faz:** 8
- **Bağımlılık:** İP-25, İP-42
- **Sahip olduğu yollar:** `apps/acik-mcp/**`, `apps/web/src/app/mcp/**`, `apps/web/src/app/(site)/mcp-kullan/**`, ana sayfanın MCP bölümü, `apps/web/src/site/icerik.ts` (SAYFALAR.mcpKullan, YOL_HARITASI 49), `apps/web/public/llms.txt`, `docs/raporlar/IP-49.md`
- **Büyüklük:** orta

## Amaç

Herkes, hesap açmadan ve ücretsiz, kendi yapay zekâ asistanıyla (Claude, ChatGPT, Cursor, VS Code) Akredit'in kurum verisi gerektirmeyen araçlarını kullanabilsin. Stratejik karar (plan.md): MCP yalnız okuma ve öneri kanalıdır; karar, imza ve dış gönderim MCP'de yoktur. Açık sunucu bunun da dar hâlidir: öneri bile yazmaz, durum tutmaz.

## Kapsam

1. **Uzak sunucu** `https://akredit.org/mcp`: durumsuz Streamable HTTP (JSON yanıt), resmî TypeScript SDK ile. Hesap, anahtar, çerez yok. Araçlar salt okuma ve deterministik; sunucuda model çağrısı ve kurum verisine erişim yok.
2. **Araçlar:** `olcut_ara`, `olcut_getir` (resmî metin, kaynak adresi, sayfa, belge SHA-256; doğrulanmamış metin DOĞRULANMADI), `olgunluk_duzeyleri` (1-5 düzey metni, örnek kanıtlar), `oz_degerlendirme_iskeleti` (KİDR 3.2.1 yapısı; her alt ölçüt EKSİK, metin yazılmaz), `bologna_denetle` (`@akredit/cekirdek` kuralları), `ck_pc_hesapla` (`@akredit/olcme`, yalnız toplu sonuç), `rapor_dil_denetle` (`rapor/dil.ts`).
3. **Kişisel veri:** gelen her metin `@akredit/yz` KVKK desenleriyle taranır; desen varsa çağrı hesap yapılmadan reddedilir ve maskeleme istenir. Öğrenci alanı yalnız takma ad kabul eder.
4. **Günlük:** istek içeriği yazılmaz; yalnız yöntem, araç adı, süre, boyut, durum.
5. **Sınırlar:** gövde 512 KB, adres başına kova (60 istek, saniyede 1), CORS `*` (kimlik bilgisi yok), GET 405.
6. **Yerel paket:** `akredit-acik-mcp` (stdio; `--http` ile yerel HTTP). Yayınlama adımı raporda; yayınlanmadı.
7. **Site:** ana sayfada kısa bölüm, `/mcp-kullan` sayfası (araç listesi koddan okunur), alt menü, llms.txt, sitemap (SAYFALAR'dan kendiliğinden), yol haritası.

## Kabul ölçütleri

- [x] SDK istemcisiyle uçtan uca: bağlanma, araç listesi, araç çağrısı (test).
- [x] Bütün araçlar `readOnlyHint`; karar, imza, gönderim aracı yok (test).
- [x] Her yanıtta kaynak ve "YÖKAK ile bağı yoktur" notu (test).
- [x] Kişisel veri reddi; günlükte içerik yok (test).
- [x] Hesaplar elle doğrulanmış örnekle (test).
- [x] Boyut, hız, CORS, GET davranışı (test).
- [x] Site kuralları (em dash, yasak ifade, sol şerit) ve yol haritası testi geçer.
- [ ] Canlı ortamda gerçek istemcilerle (Claude, ChatGPT, Cursor, VS Code) bağlantı denemesi.
- [x] npm yayını (`@akredit/acik-mcp`).
- [x] Hoca akışı: MCP istemleri (`akredit` ve beş odak) ve Bologna doldurma araçları, SDK istemcisiyle uçtan uca (test).

## Günlük

- 2026-10-30: İP dosyası yazıldı ve uygulandı, durum inceleme. Ayrıntı: `docs/raporlar/IP-49.md`.
- 2026-10-30 (kapanış): npm yayınına hazır derleme eklendi (`scripts/derle.ts`, `tsconfig.build.json`; iş alanı paketleri `dist`e gömülür, dış bağımlılık SDK ve zod; `publishConfig` ile `bin`/`exports` `dist`e). `pnpm pack` paketi `npx` ile stdio el sıkışması, araç listesi ve çağrıyla denendi; yayın yapılmadı. Ters vekilde hız sınırı notu: `docs/isletim/acik-mcp-hiz-siniri.md`. Kalan, insan işi: canlı istemcilerle bağlantı denemesi, npm kapsamı ve yayın kararı, vekil sınırının sunucuda kurulması. Durum inceleme.
- 2026-10-31: npm sayfası için kısa Türkçe `apps/acik-mcp/README.md` yazıldı (araçlar, salt okuma notu, Claude, Claude Code, Cursor, VS Code ve yerel çalıştırma adımları, YÖKAK ile bağı olmadığı). Adımlar IP-49 raporundaki doğrulanmış belgelere dayanır; ChatGPT adımı tam doğrulanmadığı için README'ye alınmadı. Pakette `files` zaten `README.md` içerir.
- 2026-11-04: Hoca gözünden eleştiri yazıldı (`docs/raporlar/mcp-hoca-deneyimi.md`). Sürüm 0.2.0: altı istem (`baslangic`, `bologna_doldur`, `cikti_yaz`, `ck_pc_hesabi`, `olcut_rehberi`, `dil_denetimi`); yeni araçlar `bologna_ayristir` (yapıştırılan Proliz HTML'i, ağsız), `bologna_alan_rehberi`, `bologna_taslak_denetle`, `bologna_kopya_metni`; `bologna_denetle` alan listesi; her yanıtta `sonrakiAdim`; kısa araç açıklamaları. Seçenekleri asistan üretir, sunucu kural verir, denetler, sayıları hesaplar. `@akredit/baglayicilar` yalnız `./bologna-ayristir` alt yoluyla dışa açıldı ve npm derlemesine gömüldü. /mcp-kullan ve README'ye İlk 2 dakika ve örnek konuşma eklendi; npm paketinin yayımlandığı yazıldı. Kalan: istemlerin ChatGPT ve Cursor'da canlı denenmesi.
- 2026-11-04: Sürüm 0.3.0. Ana istem `basla` (`baslangic` geriye uyum için, "basla ile aynı"). OBS tarayıcı akışı istemlerde: hoca kendi OBS'sine girer, giriş bilgisini yalnız OBS ekranına kendisi yazar; CAPTCHA ve Kaydet hocada. Yeni araçlar: `kurulum_yardimi`, `engel_coz`, `bologna_durum`, `is_yuku_oner`, `kaynak_bicimle`, `not_tablosu_ayristir`. `bologna_ayristir` Proliz dışı sayfalar için genel ayrıştırıcı (HTML ya da düz metin, TR/EN etiketler, güven düzeyi). Kaynak künyesi taşınır (künye kuralı: yazar adı serbest, e-posta ve telefon yine reddedilir). Parola, doğrulama kodu, çerez içeren girdi reddedilir. Ayrıntı: `docs/raporlar/mcp-hoca-deneyimi.md`. Kalan: canlı istemcilerde tarayıcı akışının denenmesi, menü adlarının doğrulanması.
- 2026-11-05: Ana istem `akredit` oldu (`basla` ve `baslangic` aynı istem). İstem önce hangi aracın kullanılacağını sorar, seçimden önce hiçbir akışa (OBS girişi dahil) başlamaz; altıncı seçenek araç listesidir. Site sadeleştirildi: ana sayfa yalnız iki adım (Akredit'i yapay zekânıza ekleyin, akredit yazın), kurulum adımları `yardim.ts`ten okunur; diğer sayfalar /proje altında "Çalışıyor, Askıda, Taslak" durum etiketleriyle toplandı. Kullanılmayan `onay-onizleme.tsx` silindi; e2e tsconfig tip denetimine alındı (`types: node`, `baseUrl` kaldırıldı). npm: 0.1.0 yayında; 0.3.0 paketi kurucunun bilgisayarında yayımlanmayı bekliyor. Kalan: gerçek istemcilerde (Claude, ChatGPT) kurulum adımlarının menü adlarıyla doğrulanması, ilk kez kullanan bir hocayla deneme.
- 2026-11-05 (0.4.0): `basla` ve `baslangic` kaldırıldı. Her menüde "4) Hepsini akıllıca doldur": asistan doldurur, araçla denetler, tek özet gösterir. Bologna görev satırları (Dersi Verenler, Koordinatör) korunur, yalnız giriş bilgisi reddedilir; kişisel veri taraması araca göre kapsamlı. Yeni `kaynak_dogrula` (Crossref, Open Library, Google Books; sabit hostlar, zaman aşımı, boyut sınırı); doğrulanamayan kaynak önerilmez. OBS'ye yazmada açık izinle kaydetme. Site: tek iletişim LinkedIn, demo notu ve kapalı demo görünümü, 404/500/bakım sayfaları, bütün iç bağlantıları tarayan e2e. Ayrıntı: `docs/raporlar/IP-49.md`. Kalan: `kaynak_dogrula`nın canlı kataloglarla denenmesi, 0.4.0 npm yayını.
- 2026-11-05: Siteye Midjourney gravür görselleri (ana sayfa, /mcp-kullan, /proje, hata sayfaları), bir kez belirme hareketi ve kapanış sloganı eklendi; küçültülmüş kopyalar kullanılıyor, kaynak docs/tasarim/gorseller.md. e2e 238/238.

- 2026-11-05: Yazı tipi Oswald (başlık) + Lato (gövde), kendi sunucumuzdan. Ana sayfa başlığı "Akreditasyon ve Bologna yardımcısı"; ana sayfa, /mcp-kullan, /proje, /iletisim ve hata sayfası metinleri kısaltıldı. Güvenlik başlıkları (HSTS yalnız max-age, nosniff, Referrer-Policy, Permissions-Policy), /.well-known/security.txt, x-app-version başlığı ve app-version meta (SOURCE_COMMIT), alt bilgide KVKK/Gizlilik/Koşullar, <title> 60 karakter sınırı testi, Claude indirme bağlantısı resmî belgeye, herkese açık sayfalarda Cache-Control: public, s-maxage=300, stale-while-revalidate=600 (sayfalar istek başına işlenmeye devam eder; nonce ve barındırma bayrağı çalışma anında).
- 2026-11-05: İki dış incelemenin bulguları uygulandı: MCP güvenlik (adres, gövde akışı, kaynak kotası, kişisel veri), teyitli akıllı doldurma, akredit_basla ve obs_karsilastir araçları, imzalı kaynak doğrulaması, güncel Bologna kural seti (0.5.0); site tutarlılığı (çerçeveler, tek kaynaklı kurulum adımları, önce/sonra örneği, CSP önbellek çelişkisi, yol filtreli CI); /deneyin tarayıcı içi üç araç (ağ isteği yok). Ayrıntı: docs/raporlar/mcp-hoca-deneyimi.md.
- 2026-11-06: Ana sayfa kurulumu üç adım oldu (uygulamayı indirin: Claude ya da ChatGPT masaüstü, aylık 20 dolarlık plan; Akredit'i ekleyin: kurulum metni, diğer uygulamalar açılır bölümde; akredit yazın) ve üstte adım gezintisi. Sağ altta kurucunun Mükerrer Frekans tanıtımı: kapatılabilir, 7 saniyede kendiliğinden kapanır, üzerindeyken durur, çerez ve izleme yok; gizlilik sayfasına not.
- 2026-11-06: Kurulum dört adım: uygulamayı indirin, Chrome eklentisini kurun (Claude in Chrome; uygulamanın kendi tarayıcısı bazı üniversite sitelerinde engellenebilir), Akredit'i ekleyin (Claude masaüstü için kurucunun ekran görüntüleriyle beş adım; Codex ve Claude Code için yapıştırılacak metin), akredit yazın. Ana sayfada kurum demosunun askıda olduğu ve sponsor arandığı yazıyor.
- 2026-11-06 (0.5.1): Codex denemesinde asistan 'akredit'i arama terimi sanıp menüyü göstermedi. Sunucu talimatına üç kural: 'akredit' yazılınca başka bir şey yapmadan akredit_basla; her soru numaralı seçenekle; Bologna'da tarayıcı varsa ilk iş OBS adresini isteyip açmak (ders adı sorulmaz, OBS'den okunur). Sitede ChatGPT masaüstü (Codex) için görselli üç adım. npm 0.5.1 kurucunun bilgisayarında yayımlanmayı bekliyor; uzak sunucu Coolify ile güncellenir.
- 2026-11-06: Bologna akışında ders listesi açılınca 'hangi ders?' sorulmaz: asistan en çok 15 dersi tarar, eksikleri sayar, en eksikten başlayıp hepsini kapatmayı önerilen seçenek olarak sunar (KURAL 4).
- 2026-11-06 (0.6.0): Dış incelemeye göre otonom akış. sonrakiAdim metinleri artık ara soru sordurmuyor (alan alan A/B/C, 'nasıl dolduralım', kanıt kanıt var/yok, bulgu bulgu düzeltme, sütun sütun eşleme kalktı). Zorunlu duraklar: sayfada olmayan değerlendirme yüzdesi ve kaynak (tek mesaj) ile OBS kayıt onayı (özetle aynı mesajda; 1 = kaydet). Uygulama/lab T+U+L'den okunur; amaç/içerik 'öneri' olarak son özette. akredit_basla'ya odak parametresi (niyet yazıldıysa menü atlanır), tetikleyici sözcükler, her yanıtta asistanKurali. Reddedilen öneriler: değerlendirme yüzdesine ve sınav ağırlığına varsayılan (uydurma olur), bilinmeyen ders koduna 'DERS' etiketi (EKSİK yazılır). Ertelenen: bologna_ayristir içinde denetimi birleştirme, müdahale sayısını ölçen senaryo testleri.
- 2026-11-06 (0.6.1): Yeni araç obs_ders_listesi: ders listesi açılınca 'hangi ders?' yerine çağrılır, ilk 15 dersin tarama planını ve 'Şu eksiklikleri tespit ettim, önerilerim şunlar' rapor biçimini verir. Eksik yoksa 'eksik görünmüyor' ve kaliteyi artıracak somut öneriler (bologna_denetle sonrakiAdim ve KURAL 4).

### 2026-11-06 (0.6.2): ikinci görüşten otonomi değişiklikleri

- `bologna_kopya_metni` varsayılan adımı eski "OBS'ye yapıştırdım" sorusunu sorduruyordu; özet tablosu + kayıt onayı tek mesajda olacak biçimde düzeltildi. Kalan eksik varsa sormadan doldurmaya dönülür.
- Değerlendirme yüzdesi kod kapısı: `degerlendirmeDayanagi` 'sayfa' ya da 'hoca' olsa da her katkı yüzdesi yeni `degerlendirmeKaniti` metninde (sayfa tablosu ya da hocanın yanıtı) geçmelidir; geçmezse teyitsiz sayılır ve yazma paketine girmez.
- `akredit_basla`: `kullaniciMesaji` alanı ve `odak: "otomatik"` (varsayılan); niyet sunucuda deterministik çözülür, çözülemezse menü.
- Her yanıtta `hocayaSimdiSor` bayrağı; false ise `simdiYap` "soru sormadan devam" der. true yalnız menü, kopya metni/kayıt onayı, dur, giriş/CAPTCHA engellerinde. KURAL 6 eklendi.
- `obs_ders_listesi`: `baslangic` ile 15'erli dilimli tarama; dilim bitince sormadan sonrakine geçilir.
- `engel_coz`: çerçeve, okunamayan sayfa, Kaydet, oturum düşmesi ve açılmayan sitede `asistanOnceKendisiDener`.
- `obs_karsilastir`: farkta sormadan bir kez toparlama (Kaydet'e basma ya da onaylanan aynı değeri yeniden yazma); içeriği değiştirmek yeni onay ister. Toplu kayıtta dur tüm döngüyü durdurur.
- Ertelendi: HMAC `sayfaJetonu` zinciri.

### 2026-11-07 (0.6.3)

- `bologna_ayristir` yanıtına gömülü `denetim` (özet, doldurulacak alanlar, teyit sorulacaklar): taramada ders başına bir çağrı yeter, `bologna_denetle` ayrıca çağrılmaz.
- `test/otonomi-senaryosu.test.ts`: kural tabanlı sahte asistan; "akredit ders paketimi doldur" turunda hocaya en çok iki kez danışılır (rapor+teyit, kayıt onayı); uydurma yüzde paketten düşer.
- Kalan: HMAC `sayfaJetonu` (değerlendirme kanıt kapısı şimdilik yeterli görüldü), gerçek Codex/Claude sohbetinde deneme, npm yayını (sahip `npm login` ister).

### 2026-11-08 (0.7.0): strateji raporu uygulaması (docs/strateji-raporu-2026-11.md)

- Web: tarayıcı içi araçlar (/deneyin) ana sayfadan yeniden bağlanır ("kurulum istemiyor musunuz" bandı); askıdaki barındırılan demo ayrı sayfaya taşındı (/kurum-demosu). 06.11 kararı (ana sayfa araçlara bağlanmaz) raporun 1. maddesiyle geri alındı: araçlar sunucu maliyeti olmayan, verisi tarayıcıdan çıkmayan kod; askı notu demoya aittir.
- `obs_ders_listesi` ve `bologna_ayristir` yanıtına `tarayiciEylemPlani` (emir kipinde adımlar): model tarayıcı turlarında sunucuya uğramadığı için.
- Yeni araç `bologna_toplu_ozet`: 1-15 dersin yazma paketi tek tabloda, tek onay; her ders için kopya metni kapıları aynen; `paketler[kod]` obs_karsilastir girdisi.
- `kaynak_dogrula` bulunamadı'da hocaya sormadan 2 aday ile ikinci deneme, sonra EKSİK.
- `not_tablosu_ayristir` açıklaması: notları sohbete yapıştırmak yerine /deneyin#ck tarayıcı içi hesaplayıcıya yönlendirir (KVKK yurt dışı aktarım).
- `pnpm verify:canli` (CLAUDE.md'ye bir satır); yayın kılavuzuna 10.1 "köken yalnız Cloudflare'a açık" notu (cf-connecting-ip).
- Testler: toplu mod ve tarayıcı adım senaryoları (114 test).
- Yapılmadı (uzman/insan ister): çerçeve hücre doğrulama sayfası, CSP-CDN e2e sınaması, npm yayını, Codex denemesi.

### 2026-11-08 (0.8.0): peşin onay, tam otonom kip (ADR-0009)

- Kurucu hedefi: hoca başta bir kez "hallet" der, sonda yalnız raporu görür; itirazı olan alanı OBS'de düzeltir.
- `pesinOnayVar` (temel.ts): hocanın kendi sözünde kayıt/yetki sözü (hepsini, sen hallet, sormadan, kaydet...) varsa onay; yoksa sayılmaz.
- `akredit_basla` sözü yakalar, sözleşmeyi hocaya geri söyler (giriş dışında durak yok, EKSİK uydurulmaz, Onaya Gönder hocada, 'dur' ile vazgeçilir) ve `pesinOnay` metnini döndürür.
- `obs_ders_listesi`, `bologna_kopya_metni`, `bologna_toplu_ozet` `pesinOnay` alır: geçerliyse `hocayaSimdiSor: false`, yazma adımı sormadan Kaydet + geri okuma + obs_karsilastir; `pesinOnayKaydi` yanıta yazılır (kayıt). Kanıt kapıları değişmez: teyitsiz yüzde ve doğrulanmamış kaynak yine yazılmaz, EKSİK raporda listelenir.
- KURAL 7, ASISTAN_KURALI 2 ve OBS_YAZMA güncellendi. Senaryo testi: peşin onayla durak sayısı 0; kayıt sözü olmayan metin onay sayılmaz (116 test).

### 2026-11-11 … 2026-11-13 (0.8.1, 0.8.2): inceleme, görseller, npm yayını

Bu bölüm 2026-12-22'de commit geçmişinden (`git log 060ac7e..03a4f4e`, 20 commit) ve ilk tur inceleme kaydından
(`review/2026-11-11/review.md`) yazıldı; test sayısı verilmedi.

- `611cb1c` (11.11): ilk tur depo incelemesi: hatalar düzeltildi, eskimiş metin ve ölü kod temizlendi; bulgular ve kurucu kararları `review/2026-11-11/`.
- `8c40d59`, `3aa50e4`, `8fae4ad`, `617b9e2`, `526a036` (12.11): inceleme kararlarının uygulanması. Chrome eklentisi gerekli adım; tarayıcı yoksa önce eklenti kurulumu önerilir. Peşin onay yalnız kayıt ya da yetki sözüyle. Bozuk not girdisi hesaplanmadan reddedilir (`olcmeGirdiSorunlari`). Menü kuralı tek kaynak (`AKILLI_DOLDURMA_KURALI`, `TARAMA_SECENEKLERI`). Web'de istemci adresi tek yardımcı. Demodan çıkış ucu eklendi. Mükerrer Frekans tanıtımı yalnız ana sayfada. Gövde yazı tipi Lato 2.015. Bologna rehberi kodla hizalandı (`test/bologna-rehber-kod.test.ts`). Tarayıcılı yazma testi `test:tarayici`'ye ayrıldı. Kurulum terimleri Claude'un Türkçe arayüzüne çekildi. 21 İP dosyasının durumu plan tablosuyla eşitlendi. Gizlilik sayfasına tarayıcı araçları ve tanıtım notu eklendi.
- `3aa50e4`, `e5d9b69`, `4a0408d` (12.11): Coolify'da `web` artık `vt` ve `goc`'u beklemiyor. Disk kesintisinden sonra (`pg_wal` 61 GB, site yaklaşık 40 dakika bakım sayfasında) Coolify veritabanında WAL arşivi kapatıldı. Bu kurulumda zaman noktasına dönüş yedeği yok (`infra/coolify/docker-compose.yml`). Kesinti ilk tur inceleme kaydına yazıldı (`e5d9b69`).
- `7a50dec`, `f0e527f`, `f454dfb` (12.11): npm yayını `.github/workflows/npm-yayin.yml`'e bağlandı. Yayın anahtarsızdır (npm trusted publishing, OIDC) ve sürüm npm'dekinden farklıysa main'e gelen push'ta çalışır. Pakete `repository` alanı eklendi, kaynak kanıtı doğrulanıyor. 0.8.0 bu yolla yayınlandı. Elle `npm login` gerekmez.
- `af9fe2c`, `ce4763b`, `6bacbcd`, `a426705`, `03a4f4e` (12-13.11): sitenin görselleri Ankara serisine geçti (Midjourney). Bu seride paylaşım kartı, ilk ekran zemini (her ekranda), bakım sayfası, Hamamönü bandı, `/mcp-kullan`, `/proje` ve hata sayfaları var; 13.11'de sekiz bilgi sayfasının başlığı eklendi. Değişen görseller `ankara-` önekiyle yeni ada taşındı (bir yıllık önbellek). Gravür serisinin kullanılmayan dosyaları kaldırıldı. Kayıt: `docs/tasarim/gorseller.md`.
- `7628751` (12.11): ilk ziyarette de sitenin yazı tipleri görünsün diye Lato ve Oswald ön yükleniyor.
- `575c4ef` (12.11, **0.8.1**): Proliz düz metni (tarayıcının okuduğu biçim) doğru ayrıştırılıyor (`src/proliz-metin.ts`). Boş paket tanınıyor (`bosPaket`, `dersIpucu`). Askıdaki altı sayfa görselli "Hizmet açılınca burada" tanıtımı gösteriyor (`apps/web/src/site/askida-tanitim.tsx`). Askıdaki form uçları tarayıcıda 303 yönlendirme veriyor.
- `fd1cc32` (12.11, **0.8.2**): `kaynak_dogrula` başlık aramasında Open Library'ye de soruyor. T+U+L "0+0+0" ise teyit sorusuna giriyor. Taslak geçmediğinde "biçim denetiminden geçti" denmiyor. Coolify'da `AKREDIT_DEMO` varsayılanı 0: demo açıkken kimlik gizlisi tanımsız olduğundan `/panel` 500 veriyordu. Kapalıyken `/panel` ve `/degerlendirici` `/kurum-demosu`'na yönleniyor. Kimlik adresi sağlamlaştırıldı.
- `98e00ce` (12.11): canlı uçtan uca deneme. Gerçek bir Proliz OBS'nin herkese açık Bologna sayfalarında, araçlar canlı MCP üzerinden bir asistan gibi kullanıldı (OBS'ye yazma hariç). Yedi bulgunun hepsi 0.8.1 ve 0.8.2'de düzeltildi (`review/2026-11-11/review.md`, "Uçtan uca canlı deneme").
- Durum (2026-12-22): depo ve npm 0.8.2, canlı `/mcp` 22 araç. main'de CI kırmızı: `e2e/performans.spec.ts` `/panel/onaylar` TBT 314 ms, bütçe 300 (`review.md`). Kalan: gerçek Codex ve Claude sohbetinde kurulumdan kayda uçtan uca deneme (OBS'ye yazma dahil), HMAC `sayfaJetonu` (ertelendi), çerçeve hücre doğrulama sayfası, CSP-CDN e2e sınaması. Durum inceleme.

### 2026-12-22 … 2026-12-23 (0.9.0): ikinci tur inceleme, program düzeyi PÇ

- İkinci tur depo incelemesi (`8dbaf46`, `6d6b869`): kişisel veri taramasındaki karesel desen (canlı `/mcp`'yi kilitleyebilirdi) ve altı MCP hatası düzeltildi; CI'daki eşzamanlı ölçüm giderildi. Bulgular ve kurucu kararları `review.md`, `review/1-6`.
- Ana sayfaya Midjourney dekupe kolaj parçaları (`750df85`, `docs/tasarim/gorseller.md`).
- Yeni araç `program_pc_hesapla` (kurucu isteği 23.12.2026): derslerin PÇ sonuçlarını program düzeyinde birleştirir (eşit, AKTS ya da katkı ağırlığı; `@akredit/olcme` `programPcHesapla`). İlke 2 için `ck_pc_hesapla` yanıtına imzalı `programKaydi` eklendi (HMAC, sürecin `AKREDIT_MCP_IMZA_ANAHTARI` anahtarı, alan adıyla ayrılmış; imzada rakam yok, kişisel veri taraması kimlik sanmasın); sayısı değiştirilen kayıt reddedilir. Eski dönem sonuçları "beyan" olarak girer: her sayı ve PÇ kodu kanıt metninde geçmeli, sonuçta "beyan" diye işaretlenir. Bulgular: hedef altı, hiçbir derste ölçülmeyen, tek derste ölçülen PÇ. ÇK/PÇ istem akışına 6. adım; menü "ders ya da program". Testler: `test/program-pc.test.ts` (9), `acik-mcp` 171. Sürüm 0.9.0, 23 araç.
- Sınır: imza anahtarı değişirse (ör. npm paketi yerelde, anahtarsız yeniden başlatma) eski kayıtlar geçmez; ders yeniden hesaplanır. Tarayıcı içi araçlarda (/deneyin) program hesabı yok.
- 0.9.1 (23.12.2026, kurucu: "hallet"): ikinci tur kararları uygulandı (`review.md` "Uygulanan kararlar"). Proliz ayrıştırıcısı ve satır ayıklama doğrusal (eskisiyle birebir eşdeğer, rastgele girdi testli); düz metinde künye kişisel veri denetimine künye kuralıyla girer; kodu bilinmeyen ders OBS'ye yazılmaz; ulaşılamayan katalog "bulunamadı" sayılmaz; şema iletileri Türkçe; program kaydı iki ondalık, hedef yuvarlanmamış değerle, kod yazımı uyarısı; `/deneyin`'de program düzeyi hesap. Testler: `acik-mcp` 187, `baglayicilar` 101, `olcme` 40, `yz` 167, CLI 41. Kalan: `review.md` "Hâlâ kurucunun" listesi.
- Konsey 4 denetimi (27.12): girdi bekleyen odaklarda (3, 5) `sonrakiAdim` artık "sormadan" demiyor, `simdiYap` isteğini iletmeyi söylüyor; girdi mesajla geldiyse (sekme, üç+ satır ya da 200+ karakter) bayrak false. Sınır: sunucu istemcinin tarayıcısını bilemez; odak 1 bayrağı tarayıcılı akışa göre false kalır, tarayıcısız dal (eklenti önerisi ya da sayfa metni isteği) `sonrakiAdim` metninde tek izinli soru olarak anılır.
- 0.10.0 (28.12.2026, kurucu: "uzmanları sen yarat... aralıksız çalış"): uzman konseyi (`review/konsey-2026-12.md`) 25 iş maddesinden 24'ünü uyguladı (24 hukuk sayfaları kurucuda). Her madde uygulayıcı + bağımsız denetçi + düzeltme ile ayrı commit. Öne çıkanlar: peşin onay imzalı kısa ömürlü belirtece bağlı, sayfadaki talimat benzeri metin işaretleniyor; obs_karsilastir tam ders kodu eşleşmesi, Proliz dışı otomatik yazma yok; niyet yönlendirmesi puanlamalı (71 cümlelik altın küme), 6. seçim ve "0) Menüye dön"; sunucu talimatı 2 KB altı; program ÖDR iskeleti; ölçmede girmeyen öğrenci, tolerans, küçük grup gizlemesi; npm yayını CI başarısına bağlı. Açık kalanlar (insan gerektirir): altın kümenin ikinci etiketleyicisi, Bologna resmî kural belgesinin adresi ve SHA-256 özeti, SABAK/FEDEK ölçüt başına kanıt listesi, e2e başlık sırası ve "deneyin kurum demosu" testleri.
- 0.10.1 (29.12.2026): ikinci konsey turu (`review/konsey-2026-12-tur2.md`), 15 madde uygulandı; her biri uygulayıcı + bağımsız denetçi (+ düzeltme). Öne çıkanlar: reddedilen girdide de talimat taraması ve peşin onayın kapanması; kapanmamış etiketlerde doğrusal kişisel veri taraması; toplu JSON-RPC isteğinde ileti başına jeton; küçük grupta PÇ değeri ve oranı gizli; ÖDR iskeleti resmî kanıt listesini kullanıyor; 6. seçimde ayrı `arac` alanı; uzun mesaj reddedilmeden kesiliyor; /mcp sağlık ucu ve Gatus denetimi; obs_karsilastir varlık çözme ve tam eşleşme (HTML geri okumada etiket adı/öznitelik eşleşmez); NFKC'li kök kalıplı talimat taraması; peşin onay sayacı ve 'dur' ile iptal; KVKK sezgisi açıkları; PÇ değeri ile oranı aynı öğrenci kümesinden. Kurucu kararları: peşin onay durumunun yeri (tek süreç/paylaşılan depo), girmeyen aracın ÇK'da sayılışı, toplu isteğin tümden kapatılması. Bilinen sınır: büyük dersle birleşen küçük dersin değeri ağırlıklı ortalamadan çıkarılabilir.
