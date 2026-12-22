# Alanlar arası tutarlılık

Bakılan sürüm: HEAD `03a4f4e`. Canlı site de aynı commit'te (`x-app-version: 03a4f4edfc…`), yani "canlı" HEAD demek. Ben okurken başka ajanlar çalışma ağacında 27 dosyayı değiştiriyordu. Satır numaraları HEAD'e göredir. Çalışma ağacında düzeltilmekte olan maddelerin yanına **[ÇA: düzeltiliyor]** yazdım; orkestratör birleştirmeden sonra bunları yeniden denetlemeli.

## Çelişkiler (emin)

- **[yüksek] Demonun durumu dört yerde "açık", geri kalan her yerde "askıda".**
  - "Açık" diyenler:
    - `plan.md:3`: "Demo (/deneyin, sentetik Örnek Üniversitesi) açık kalır."
    - `docs/adr/0008-mcp-odagi-barindirma-askida.md:22`, madde 3: "Demo (/deneyin, …) ve MCP bayraktan etkilenmez."
    - `apps/web/src/site/icerik.ts:1243`, yol haritası 41: "Her rolün ekranını hesap açmadan deneyebilirsiniz" (dalga `tamam`).
    - `icerik.ts:447`, `DURUM_ADI.yayinda`: "demoda … kullanılır".
  - "Askıda" diyenler:
    - `icerik.ts:11-12` `DEMO_NOTU`: "askıda". `/proje`, `/kurum-demosu`, ana sayfa şeridi ve llms.txt bunu gösterir.
    - `infra/coolify/docker-compose.yml:33`: `AKREDIT_DEMO: ${AKREDIT_DEMO:-0}`.
    - Canlıda rol düğmeleri yok.
  - Ayrıca `/deneyin` artık demo değil, tarayıcı araçlarının adresi; demo `/kurum-demosu`'nda.
  - `docs/raporlar/IP-49.md` "Bilinen sınırlar" bölümü de "ADR 0008 madde 3 … ADR güncellenmedi" diyor ve demoyu "Taslak" sayıyor; bugünkü etiket "Askıda".
  - `docs/adr/README.md` kuralına göre değişen karar yeni bir ADR ya da "yerine geçer" notuyla yazılmalı.
  - Kimin işi: 5. alan (plan.md, ADR) ve 2. alan (icerik.ts satır 447 ve 1243). Kurucu ADR'yi seçmeli.
  - Aynı çelişkinin iki eşi daha vardı, çalışma ağacında düzeltiliyor:
    - `guvenlik/page.tsx:15` "uydurma verili demo erişilebilir" (orkestratörün ipucu, canlıda da görüldü) **[ÇA: düzeltiliyor]**.
    - `site/barindirma.ts:4` "Demo (/deneyin)" **[ÇA: düzeltiliyor]**.

- **[yüksek] /mcp-kullan not tablosu için MCP'nin yapmadığı bir şey vaat ediyor.**
  - `apps/web/src/app/(site)/mcp-kullan/page.tsx:206-208`, MCP bölümünde: "Not tablosunda ad, soyad ve numara hesaplamadan önce atılır; öğrenciler o1, o2 gibi takma ad alır."
  - MCP tabloyu işlemiyor, reddediyor:
    - `apps/acik-mcp/src/not-tablosu.ts:5-7`, `:154`, `:173`.
    - `sunucu.ts:36` talimatı: "kimlik sütunu görülürse tablo işlenmez".
    - `apps/acik-mcp/README.md:107` ve `docs/strateji-raporu-2026-11.md:45` aynı şeyi söylüyor.
  - Sütun atan davranış yalnız `/deneyin` hesaplayıcısında var (`deneyin/ck-paneli.tsx:4`). Cümle oradan kopyalanmış.
  - Kimin işi: 2. alan. Doğru metin: "kimlik sütunu görülürse tablo işlenmez; sütunları silip yapıştırın ya da /deneyin hesaplayıcısını kullanın".

- **[orta] "Menü gelmezse" için üç ayrı cümle var.**
  - Ana sayfa `(site)/page.tsx:409`: "Akredit menüsünü göster".
  - `mcp-kullan/page.tsx:61,126`, `public/llms.txt:3` ve `acik-mcp/src/yardim.ts:86,100`: "Akredit araçlarıyla Bologna paketimi denetle".
  - `yardim.ts:373`: "Akredit ile başlayalım".
  - Hoca hangisini yazarsa yazsın KURAL 1 çalışır, ama sitenin en görünür sayfası öbürlerinden ayrılıyor.
  - Kimin işi: 2. alan ana sayfayı `yardim.ts` ile eşitler. İstenirse 1. alan `yardim.ts:373`'ü de eşitler.

- **[orta] `gecerliDurum` demo satırını yanlış bayrağa bağlıyor.**
  - `icerik.ts:353-357`, `AKREDIT_BARINDIRMA=1` olunca bütün `askida` satırlarını "Çalışıyor" yapar. `/kurum-demosu` satırı da (`icerik.ts:278-283`) bunlardan biri.
  - Oysa demo oturumu `AKREDIT_DEMO=1`'e bağlı (`kurum-demosu/page.tsx:33`). Sayfa da koşulsuz "Askıda." yazıyor (`:49`).
  - Barındırma açık, demo kapalıyken: `/proje` ve sayfa şeridi "Çalışıyor" der, sayfa gövdesi "Askıda" der, rol düğmesi yoktur.
  - Örnek veri kipinde ya da `AKREDIT_DEMO=1` iken: rol düğmeleri vardır ama gövde yine "Askıda" der.
  - `e2e/duman.spec.ts:115` bu satırı bilerek yalnız `toHaveCount(1)` ile geçiyor.
  - Kimin işi: 2. alan (icerik/sayfa) ve 3. alan (demo bayrağı). Davranış değişikliği olduğu için kurucu listesine.

- **[orta] Site haritasının yorumu çıktısıyla çelişiyor.**
  - `apps/web/src/app/sitemap.ts:6`: "Askıdaki sayfa site haritasına girmez (ADR 0008)".
  - Ama `HARITA_DISI` (`:7`) yalnız `/kurum-demosu`'nu dışarıda tutuyor.
  - `PROJE_GRUPLARI`'nda `askida` olan `/kurum-ac`, `/pilot` ve `/giris-ve-hesap` canlı `sitemap.xml`'de var.
  - ADR 0008'de site haritası kuralı yok.
  - Kimin işi: 3. alan (`sitemap.ts`, `(site)` dışında). Ya yorum ("askıdaki *hizmet ekranı* girmez") ya liste düzelir; kurucu seçer.

- **[orta] Sitedeki modül gerekçesi plan tablosuyla çelişiyor.**
  - `icerik.ts:466` `MODUL_DURUMU_DAYANAGI.baglayicilar`: "İP-23 inceleme".
  - `plan.md:159` ve `plan/ip/IP-23*.md`: "askıda (sponsor)".
  - Öteki 18 İP göndermesi plan tablosuyla aynı (taradım).
  - `icerik.ts:465` "(DURUM_NOTU)" diye dayanak gösteriyor, ama `DURUM_NOTU` (`:366-367`) toplu belge yükleme ekranından hiç söz etmiyor.
  - Kimin işi: 2. alan.

- **[orta] İP-49 günlüğü ve raporu son 20 commit'i HEAD'de yansıtmıyor.**
  - HEAD'de `plan/ip/IP-49-acik-mcp.md` 0.8.0'da (08.11) bitiyor.
  - `docs/raporlar/IP-49.md:150-152` "sürüm 0.8.0" ve "Yapılmadı: … güncel sürümün npm yayını" diyor.
  - Gerçekte:
    - 0.8.1 `575c4ef`'te, 0.8.2 `fd1cc32`'de çıktı.
    - npm'de 0.8.0, 0.8.1 ve 0.8.2 yayında; `latest` 0.8.2 (registry'den doğrulandı).
  - `611cb1c` sonrası 19 commit'in kaydı İP dosyalarına değil ilk tur `review.md`'ye girmiş.
  - **[ÇA: düzeltiliyor]** 5. alan günlüğe ve rapora yeni bölüm ekliyor. Günlükte 20 hash'ten 19'u var.
  - Kalan küçük açıklar:
    - `e5d9b69` ("Disk kesintisini inceleme kaydına yaz") anılmıyor.
    - Eski "Yapılmadı" listesindeki "CSP-CDN e2e sınaması" yeni "Kalan" listelerinde yok, ama yapıldığına dair commit görmedim.
    - Rapordaki "Bilinen sınırlar"da demo hâlâ "Taslak".

- **[orta] `docs/strateji-raporu-2026-11.md` durum tablosu eskimiş.**
  - `:12` "canlı sürüm 0.8.0", `:18` "npm 0.6.0 … Güncel sürüm yayımlanmadı".
  - Doğrusu: npm ve canlı 0.8.2.
  - **[ÇA: düzeltiliyor]** Güncelleme notu ekleniyor. Satır 12 ve 18'in kendisi değişmiyorsa notun hemen üstte olduğu denetlenmeli.

- **[düşük] "Deterministik" ve "aynı girdiye aynı sonuç" sözü `kaynak_dogrula` için doğru değil.**
  - Bunu söyleyenler:
    - `apps/acik-mcp/README.md:101`: "Bütün araçlar salt okumadır ve aynı girdiye aynı sonucu verir."
    - `apps/acik-mcp/package.json:6`: "deterministik araçlar".
    - `apps/web/src/app/mcp/route.ts:2`: "araçlar salt okuma ve deterministik".
  - Aynı deponun kendi içinde:
    - `sunucu.ts:1-2`: "kaynak_dogrula dışındakiler deterministiktir".
    - README `:111`: dış kataloglara (Crossref, Open Library, Google Books) soruyor.
  - Kimin işi: 1. alan (README, package.json; sürüm alanına dokunulmaz) ve 3. alan (`route.ts` yorumu).

- **[düşük] Güvenlik bildirim kanalları üç yerde farklı.**
  - `SECURITY.md`: GitHub güvenlik bildirimi ve LinkedIn (e-posta yok).
  - `/iletisim` (`iletisim/page.tsx`): e-posta ve GitHub (LinkedIn yok).
  - `public/.well-known/security.txt`: üçü birden.
  - `site/iletisim.ts:1` yorumu hâlâ "Tek iletişim kanalı … LinkedIn" diyor, oysa aynı dosyada `ILETISIM_EPOSTA` "güvenlik bildirimi" için tanımlı.
  - Kimin işi: 5. alan (SECURITY.md) ve 2. alan (iletisim.ts yorumu).

- **[düşük] `SON_GUNCELLEME` site haritasında eski tarih veriyor.**
  - HEAD `icerik.ts:6` "2026-11-11"; içerik commit'leri 12-13.11'de sürüyor (ör. 526a036 gizlilik sayfası, 03a4f4e sekiz sayfa).
  - Canlı sitemap bütün URL'lerde `lastmod 2026-11-11` veriyor.
  - **[ÇA: düzeltiliyor]** Çalışma ağacında "2026-12-22" oldu; canlıya dağıtılınca düzelir.
  - Buna bağlı: `docs/tasarim/denetim.md:115`, hukuk sayfalarında "SON_GUNCELLEME tarihi var" diyor. Hiçbir hukuk sayfası tarih göstermiyor; değişken yalnız `sitemap.ts`'te kullanılıyor. `gizlilik/page.tsx:78` da "geçerli sürüm tarihi eklenir" diyor ama tarih yok.

- **[düşük, 1. alan için not] `listChanged` kodda false, sunucuda true.**
  - `apps/acik-mcp/src/sunucu.ts:168` `capabilities: { tools: { listChanged: false }, prompts: { listChanged: false } }` diyor.
  - Hem canlı `initialize` hem yerel stdio `"listChanged":true` döndürüyor. SDK `registerTool` ve `registerPrompt` içinde bu değeri true'ya çeviriyor (`node_modules/@modelcontextprotocol/sdk/dist/esm/server/mcp.js:114,395,459`).
  - Kod etkisiz. Durumsuz HTTP'de liste değişim bildirimi de gönderilemez.

- **[düşük] Ana sayfadaki yorum yanlış.**
  - `(site)/page.tsx:2`: "Kurulum adımları elle yazılmaz; … kurulum_yardimi aracı[ndan] okunur."
  - Oysa görünen birincil adımlar (`CLAUDE_ADIMLARI` `:78-115`, `CODEX_ADIMLARI` `:118-142`) sayfada elle yazılmış.
  - ChatGPT masaüstü (Codex) yolu (Ayarlar, Eklentiler, MCP sunucusu ekle) `yardim.ts`'te hiç yok; oradaki `chatgpt` istemcisi web yolunu (`chatgpt.com/plugins`, İngilizce düğme adlarıyla) anlatıyor.
  - Sonuç: sitenin ChatGPT için önerdiği yolu sunucunun `kurulum_yardimi` aracı anlatamıyor.
  - Kimin işi: 2. alan (yorum) ve 1. alan (`yardim.ts`'e Codex istemcisi, kurucu kararı).

- **[düşük] `verify:canli` süzgecinde `@akredit/yetki` eksik.**
  - Kök `package.json:21` ve `CLAUDE.md` "web, acik-mcp ve gömdükleri paketler" diyor.
  - Ama canlı ve "çalışıyor" etiketli `/kimler-icin` (`kimler-icin/page.tsx:1`) ile `/giris-ve-hesap` (`:1`) `@akredit/yetki`'yi içe aktarıyor; paket süzgeçte yok.
  - Web'in tip denetimi bu içe aktarımları kısmen kapsar; `yetki` testleri koşmaz.
  - Süzgeçteki öbür bütün adlar gerçek paket adı. CI'nin `verify:canli` kullanmaması yeniden açılmayacaklar arasında (13).
  - Kurucu kararı (bağımlılık değil, betik değişikliği).

- **[düşük] e2e sayfa listesinde kılavuzlar yok.**
  - `apps/web/e2e/sayfalar.ts`'te `/belgeler` ve 6 kılavuz alt sayfası yok.
  - Bu yedi adres `SAYFALAR`'da ve canlı sitemap'te var, `/proje`'de "Taslak" diye listeleniyor.
  - Bu yüzden erişilebilirlik taraması (`erisilebilirlik.spec.ts`) bunları hiç açmıyor. `baglantilar.spec.ts` yalnız bağlantı olarak 200'lerini görüyor.
  - Kimin işi: 2. alan.

- **[düşük] `GORSELLER` ile dosyalar: bir yetim dosya var.**
  - Bütün 16 kaydın bütün genişlik dosyaları var. En ve boy `sips` ile dosyaların gerçek boyutuyla birebir aynı.
  - Ana sayfadaki 8 ekran görüntüsünün kodda yazılı en ve boyu da dosyalarla aynı.
  - `public/gorsel/tasarim/paylasim.webp` (1200×630) hiçbir yerden çağrılmıyor; paylaşım kartı `/marka/og.jpg`.
  - Genişliksiz asıllar (`ankara-amfi.webp`, `ankara-avlu.webp`, `ankara-arsiv.webp`) da çağrılmıyor.
  - **[ÇA]** `gorseller.md` bunları "çağrılmaz" diye kayda geçirdi. Silme kararı kurucuda (2. alan).
  - Orkestratörün `gorseller.md` ipuçları (tabloyu bölen boş satır, "2026-11-05/Pillow" ifadeleri, olmayan "480 piksellik kopya") HEAD'de doğrulandı **[ÇA: düzeltiliyor]**.

## Şüpheli / doğrulanamadı

- **Ücretli plan sözü.** Ana sayfa SSS (`(site)/page.tsx:53`): "Claude ya da ChatGPT'nin ücretli planı (aylık 20 dolar) ayrıca gerekir."
  - Öbür yanda `yardim.ts:77` ve `site/kurulum.ts` (Claude `ek`): "Ücretsiz planda tek özel bağdaştırıcı eklenebilir". `/mcp-kullan` da "Ücretsiz, hesapsız" diyor.
  - Hangisinin doğru olduğu sağlayıcıya bağlı, DOĞRULANMADI. Belki yalnız Chrome eklentisi ya da otonom akış ücretli plan istiyordur; öyleyse SSS cümlesi bunu söylemeli.
  - Ayrıca `kurulum.ts`'teki Claude notu "bağlayıcı" diyor; 526a036'dan beri Claude terimi "bağdaştırıcı".

- **ChatGPT sayfayı okuyabiliyor mu?**
  - Ana sayfa `:361`: "ChatGPT kullanıyorsanız bu adımı atlayın; Akredit size alan alan kopyalanacak metni verir."
  - `/mcp-kullan:71`: "ChatGPT ajan modu sayfayı okur."
  - ChatGPT'nin tarayıcı yeteneği dış bilgi, DOĞRULANMADI. İki sayfa farklı beklenti kuruyor.

- **"Avukat incelemesinden geçti" sözü.**
  - `icerik.ts:256` ve `site.test.ts:249` yorumları: "Hukuk metinleri avukat incelemesinden geçti (kurucu, 05.11.2026)".
  - `docs/hukuk/gizlilik-politikasi.md:3`: "TASLAK — avukat incelemesi gerektirir. Web sitesindeki /gizlilik sayfası bu taslağın özetidir."
  - `/gizlilik` 12.11'de (526a036) yeni paragraflarla (tarayıcı araçları, Mükerrer Frekans) değişti; bu kısım 05.11'deki incelemeden sonra yazıldı.
  - Kurucu teyidi gerekir. Kullanıcıya görünen metinde "avukat onaylı" yok, yalnız yorumlarda.

- **CLAUDE.md ilke 7'nin sözü koddan gevşek.**
  - CLAUDE.md: "kurum izin vermedikçe yurt dışındaki bir YZ sağlayıcısına **maskelenmeden** gönderilmez". Bu, izinsiz ama maskeli gönderime kapı bırakıyor.
  - Kod ve site daha sıkı. `/yapay-zeka:206`: "izin vermediyse … hiçbir çağrı yapılmaz". `ILKELER[6]` (`icerik.ts:750`): "izin vermedikçe yurt dışına gönderilmez".
  - Çelişki değil ama ilke metni davranışın gerisinde. Kurucu kararı (CLAUDE.md).

- **Gizlilik sayfası katalog sorgusunu anmıyor.**
  - `/gizlilik`, `kaynak_dogrula`'nın başlık, yazar ve ISBN'i üçüncü taraf kataloglara (Crossref, Open Library, Google) gönderdiğinden söz etmiyor. `/mcp-kullan:211-212` ve acik-mcp README söylüyor.
  - Eksiklik mi bilinçli mi, DOĞRULANMADI. Hukuk metni olduğu için kurucuya.

- **Aynı sayfa için farklı adlar.**
  - `/mcp-kullan`: `SAYFALAR.ad` "Kendi yapay zekânızla", üst menü "Nasıl kurulur", `/proje` ve llms "Ayrıntılı kurulum ve araçlar".
  - `/deneyin`: "Tarayıcıda deneyin" ve "Araçları tarayıcıda deneyin".
  - `/kurum-demosu`: "Kurum demosu" ve "Demo: Örnek Üniversitesi".
  - Hata değil, tutarlılık tercihi (2. alan).

- **`/proje` girişindeki sabit metin.** "Kurum hizmeti sponsor bulunana kadar askıda" ve `PlatformDurumu` sabit. Barındırma açık kurulumda alttaki etiketler "Çalışıyor"a dönerken bu metin değişmez. `gecerliDurum` notu "akredit.org'da askıda" diyerek kısmen karşılıyor.

- **Strateji raporunda araç sayısı.** `docs/strateji-raporu-2026-11.md:43`: "`bologna_*` 8 araç, 0.6.3'te". Bugün `bologna_*` 7 araç; 0.6.3'te `bologna_toplu_ozet` (0.7.0) yoktu. Rapor tarihli olduğu için düşük.

## Bakıldı, tutarlı

- **Araçlar.** Yerel stdio `tools/list`: 22 araç, adlar canlı `/mcp` ile birebir aynı (`ACIK_ARACLAR`, `araclar.ts:525-540`).
  - acik-mcp README'de 22 araç ve 6 istem satırı var; "yirmi iki araç" (`:3`) doğru.
  - `npm-yayin.yml:74` "22 araç" ve `test "$sayi" -ge 22` doğru.
  - `test/acik-mcp.test.ts:37` "yirmi iki".
  - Site araç ve istem listesini koddan okuyor (`mcp-kullan`, `ACIK_ARACLAR`, `ACIK_ISTEMLER`), elle sayı yok.
  - Canlı istemler: akredit, bologna_doldur, cikti_yaz, ck_pc_hesabi, olcut_rehberi, dil_denetimi; README ile aynı.
- **Sürüm.** `package.json` 0.8.2 = `SUNUCU_SURUMU` (`sunucu.ts:19`) = canlı `serverInfo.version` = npm `latest`. Testte `hoca-akisi-03.test.ts:549` var.
- **llms.txt.** Depodaki dosya canlıyla bayt bayt aynı. Durum sözcükleri `PROJE_GRUPLARI` ile uyumlu (`llms.test.ts` denetliyor).
- **Site haritası.** Canlı sitemap = `SAYFALAR` eksi `/kurum-demosu` artı 6 kılavuz.
- **Sayfa dizinleri.** `(site)` altındaki her dizinin `SAYFALAR` ya da `PROJE_GRUPLARI` kaydı var. Kaydı olmayanlar `/davet` (robots'ta kapalı, noindex) ve `/giris` (yalnız `PROJE_GRUPLARI`'nda).
  - h1 başlıkları `SAYFALAR.baslik` ile aynı (kvkk, gizlilik, kosullar, guvenlik, deneyin, kurum-demosu).
  - Üst menü 3 öğe, alt bilgi bağlantıları geçerli adreslere gidiyor.
- **Barındırma bayrakları.** `barindirmaAcik()` yalnız `AKREDIT_BARINDIRMA==="1"`. Compose varsayılanları `AKREDIT_BARINDIRMA:-0` ve `AKREDIT_DEMO:-0` (web ve işçi). Canlıda askıdaki sayfaların etiketi "Askıda".
- **İP durumları.** Bütün `plan/ip/IP-*.md` "Durum" satırları `plan.md` tablosuyla aynı.
- **AGENTS.md ve CLAUDE.md.** AGENTS.md, CLAUDE.md'ye sembolik bağ; fark olamaz.
  - `plan.md` §2 ilke listesi CLAUDE.md ile aynı.
  - `ILKELER` sekiz ilkeyi aynı sırayla veriyor. KVKK silme cümlesi ilke 4 ile çelişmiyor: eşleme silinir, silme kaydı eklenir.
- **MCP sunucu talimatı.** Giriş bilgisi, kişisel veri, günlük ("istek içeriği günlüğe yazılmaz") sözleri `http.ts`'in gerçekte yazdığı alanlarla (yöntem, araç, süre, boyut, durum) ve site metinleriyle tutarlı.
  - Katalog listesi (Crossref, Open Library, Google Books) `kaynak-dogrula.ts`, README ve `/mcp-kullan` arasında aynı.
- **Claude Code komutu.** `kurulum.ts`, `yardim.ts`, README, llms.txt ve e2e'de aynı komut.
- **Kök betikler.** `verify:canli` süzgecindeki sekiz ad gerçek paket adları. CI adımları (`check`, `typecheck`, `test`, `test:tarayici`, web derlemesi) paketlerde var olan betikleri çağırıyor.
- **Mükerrer Frekans.** Gizlilik sayfasındaki anlatım (`gizlilik:63-64`) `site/tanitim.tsx` ile aynı: yalnız ana sayfa, çerez yok, tıklamadan istek yok.
