# Açık MCP (`apps/acik-mcp/**`, 0.8.2), ikinci tur

Önce son değişiklikler okundu (`575c4ef`, `fd1cc32`: `proliz-metin.ts`, `bosPaket`, `dersIpucu`, Open Library araması,
T+U+L teyidi, "geçti" notu). Ardından bütün `bologna.ts`, `sunucu.ts`, `temel.ts`, `promptlar.ts`,
`kaynak-dogrula.ts`, `kisisel-veri.ts`, `http.ts`, `cli.ts`, `index.ts`, README ve `package.json`. `yardim.ts`,
`araclar.ts`, `genel-ayristir.ts`, `not-tablosu.ts`, `kaynak.ts` ilk turdan bu yana değişen yerleri ve aranan ifadeler
üzerinden okundu (satır satır değil). Şüpheli her bulgu önce küçük bir betikle çalıştırılıp doğrulandı.
Sürüm alanına dokunulmadı, bağımlılık değişmedi, araç eklenmedi ya da kaldırılmadı.

## Düzeltildi

Gerçek hatalar (hepsi `test/inceleme-2026-12.test.ts`'te; testler düzeltmeden önce kırılıyordu)

- `src/bologna.ts:1343` Proliz düz metin yolunda `sonrakiAdim` koşulsuz "Yanıttaki denetim alanı hazırdır;
  bologna_denetle'yi ayrıca çağırmayın" diyordu. Oysa ayrıştırılan veri denetim şemasını aşınca (ör. 600 karakterden
  uzun künye satırı) `denetim` hiç dönmüyordu: asistan hem denetimsiz kalıyor hem de denetle aracı yasaklanıyordu
  (çalıştırılarak görüldü). → Metin artık denetimin varlığına bağlı; denetim yoksa aracın varsayılan adımındaki gibi
  `bologna_denetle` önerilir. Olağan sayfada metin aynı.
- `src/proliz-metin.ts:236-250` Öğrenme çıktısı kodu sıra indeksinden (`Ö${i+1}`), katkı matrisi ise sayfadaki
  numaradan okunuyordu. Bir çıktı satırı "Veri yok" ise sonrakiler kayıyordu: Ö2 metni Ö3'ün katkı satırıyla
  eşleşiyordu. → Kod sayfadaki sıra numarasından alınır. İki örnek sayfanın çıktısı değişmedi.
- `src/bologna.ts:1270` (`ipucuIleTamamla`), `:1453`, `:1511` `dersIpucu` yalnız Proliz düz metin yolunda okunuyordu;
  şemadaki açıklama "sayfada yoksa bunlar kullanılır" dediği hâlde Proliz HTML ve genel ayrıştırıcı yolunda kod yine
  yer tutucu `"DERS"` kalıyordu. → Üç yol aynı yardımcıyı kullanır: sayfadaki değer önce gelir, yoksa listeden alınır
  (T+U+L için yalnız sıfırdan büyükse; Proliz HTML yolunda sayfadaki `0+0+0` önceki gibi korunur). Listeden gelen
  değerler yanıtta yeni `listedenAlinan` alanında adıyla belirtilir (köken; ilke 1). `dersKimligi` korunur.
- `src/bologna.ts:2162`, `:2364` "Biçim denetiminden geçti" notu `bologna_taslak_denetle`'de düzeltilmişti (`fd1cc32`),
  ama `bologna_kopya_metni` ve `bologna_toplu_ozet` kalan eksik varken de koşulsuz "geçti" diyordu (kanıtsız iddia).
  → Kalan eksik varsa "geçmeyen alanlar var" der; toplu özette eksikli dersleri numarasıyla adlandırır. Notun geri
  kalanı (kayıt onayı, peşin onay cümleleri) aynı; `otonomi-senaryosu` beklentileri değişmedi.
- `src/bologna.ts:1352` Boş paket ikinci koşulla da (amaç, içerik, çıktı, değerlendirme boş; ama hafta, kaynak ya da
  iş yükü dolu) seçiliyor, metin yine "sayfadaki bütün alanlar boş, hepsini doldurun" ve "kaynaklar sorulur" diyordu.
  → "Amaç, içerik, öğrenme çıktıları ve değerlendirme sayfada boş; eksik alanları (denetim.doldurulacak) doldurun;
  yalnız denetim.teyitSorulacak'takiler sorulur".
- `src/kaynak-dogrula.ts:486-500`, `:585` `tur: "makale"` ya da `"kitap_bolumu"` aramasında Open Library atlanıyor ama
  Google Books yine sorgulanıyordu; Google kaydı hep "kitap" olduğu için tür denetiminden asla geçemez, anahtarsız kıt
  kota boşa gidiyordu. "Bulunamadı" iletisi de aranmayan kataloglarda arandığını söylüyordu. → Makale ve kitap
  bölümünde yalnız Crossref sorulur; ileti yalnız Crossref'i anar. Sonuç değişmez (Google zaten eşleşemezdi).

Çelişen talimat ve belge metinleri (davranış aynı, metin koda hizalandı)

- T+U+L teyidi: `fd1cc32` T+U+L yoksa haftalık ders saatlerini teyit sorusuna ekledi (`gomuluDenetim`,
  `bologna_ayristir` adımı), ama "hocaya yalnız değerlendirme ve kaynak sorulur" diyen metinler aynı kaldı. Hizalanan
  yerler: `src/sunucu.ts:27` (KURAL 5), `:31`, `ASISTAN_KURALI`; `src/promptlar.ts:53` (`TEYIT_SORULARI`), `:136`
  (Adım 0 d), `:182` (akış 3. adım), `KISA_KURALLAR`; `src/bologna.ts` `AYRISTIRMA_SONRASI` ADIM 2, `raporBicimi`,
  `bologna_denetle`, `bologna_durum`, `bologna_kopya_metni` adımları, genel ayrıştırıcı notu; `README.md:21`.
- "Biçim denetiminden geçti" kuralı koşulsuzdu: `src/sunucu.ts:31`, `src/promptlar.ts:70`, `:339` "araç sonucu
  'geçti' diye sunulur" diyordu. → "Denetimden geçen sonuç ... diye sunulur; geçmeyen 'geçti' diye sunulmaz".
- `src/promptlar.ts:186` "Akıllı doldurmada (4)" ve eski `:270` "akıllı doldurma kısayolu odak seçildikten sonraki
  menülerde geçerlidir": ilk turda kaldırılan "4) Hepsini akıllıca doldur" kısayolunun artığıydı → silindi.
- `src/bologna.ts:250` Yetkililer kuralı "kişisel veri taşınmaz" diyordu; bir alt satır ve dosya başı "olduğu gibi
  okunur, taşınır ve korunur" diyor → "Araç denetlemez (hoca bakar)" (rehber-kod testinin aradığı söz korundu).
- `src/bologna.ts:1404` `dersIpucu` açıklaması "obs_ders_listesi taramaPlani'ndan AKTS ve T+U+L" diyordu; taramaPlani
  yalnız kod ve ad taşır → "kod ve ad; listede görünüyorsa AKTS ve T+U+L". `src/bologna.ts:2249` tarama ADIM 2 artık
  `dersIpucu`'yu vermeyi söylüyor (önceden hiçbir adım söylemiyordu; boş pakette kod ancak böyle bilinir).
- `src/yardim.ts:357` "açık izninizle (evet ya da bir kez hepsini kaydet)": "evet" ne kayıt onayı ne peşin onaydır →
  "özetin altındaki 1 ya da 'kaydet', ya da baştan 'hepsini yap ve kaydet'".
- `src/yardim.ts:85`, `:97` (6. alan bulgusu) "Menü gelmezse Akredit araçlarıyla Bologna paketimi denetle yazın":
  `niyetCoz` bu cümlede "bologna"yı yakalayıp menüyü atlar, adımın beklenen sonucu ("Odak menüsü") gerçekleşmezdi →
  `:370` ve README ile aynı "Akredit ile başlayalım".
- `README.md:101` ve `package.json:6` (6. alan bulgusu) "bütün araçlar aynı girdiye aynı sonucu verir / deterministik":
  `kaynak_dogrula` dış kataloglara sorar → ikisi de düzeltildi. `version` alanına dokunulmadı.
- `src/sunucu.ts:166` (6. alan bulgusu) `capabilities: { tools: { listChanged: false }, prompts: ... }` etkisizdi: SDK
  `registerTool`/`registerPrompt` ile yeteneği kendisi ekleyip `listChanged: true` yapıyor (SDK `server/mcp.js`).
  Ölü ayar kaldırıldı, nedeni yorumda. Tel üstündeki yanıt aynı (yeni test: initialize araç ve istem yeteneği bildirir,
  22 araç listelenir).

Kod

- `src/proliz-metin.ts:19-20` üst üste iki JSDoc → tek blok, "iki nokta ve sonrası hariç" yalnız çıktı başlığına
  uyduğu için düzeltildi. `bosDeger` yalnız kendi dosyasında kullanılıyordu → dışa aktarım kalktı (modül `index.ts`'ten
  açılmıyor, başka kullanıcı yok). `yetkililer` süzgecindeki gereksiz `kv.has` kalktı.
- `src/kaynak-dogrula.ts` yalnız blok (`{ ... }`) düzleştirildi.

## Kurucu kararı gerekiyor

- [önem: yüksek] `src/bologna.ts:1183` **Gerileme (`575c4ef`):** Proliz düz metin dalı bütün `metin`'i kişisel veri
  denetimine olduğu gibi verir; künye satırları künye alanına ayrılmaz. Kaynaklar satırında tiresiz ISBN-10
  (`0133761312`) ya da 9-11 haneli bir sayı olan sayfa "öğrenci numarası" diye **bütünüyle reddediliyor**. Aynı sayfa
  HTML olarak geçiyor; `575c4ef`'ten önce düz metin de genel ayıklamadan geçip kabul ediliyordu (çalıştırılarak
  görüldü; tireli ISBN ve 13 haneli ISBN geçiyor). Seçenek: (a) ön ayıklamada "Ders Kaynakları > Kaynaklar" değer
  satırlarını metinden çıkarıp künye alanına (`kaynaklar`) taşımak, `prolizMetniSonucu`'nun `bulunan` hesabını buna
  göre düzeltmek; (b) ayrı `kaynakMetni` alanı (künye kapsamında) açmak. Öneri: (a). Yeni yol ve `bulunan`/`guven`
  hesabı değişeceği için dokunulmadı.
- [önem: yüksek] `src/bologna.ts:1312`, `:2156`, `:1871` Kod bulunamayınca yer tutucu `"DERS"` yazılır ve
  `obsKarsilastirGirdisi.dersKodu` olur. `obsKarsilastir({ dersKodu: "DERS" })` her Bologna sayfasında geçer, çünkü
  "ders" sözcüğü her sayfada var (çalıştırılarak görüldü): yanlış derse yazma koruması tam boş pakette (kodun sayfada
  görünmediği durumda) devre dışı. Toplu özette iki kodsuz ders `paketler["DERS"]`'te çakışır (`:2338`). İlk turdaki
  "orta" madde bu kanıtla yükseltildi. Bu tur `dersIpucu` üç yolda da kullanılır oldu ve tarama adımı onu istiyor; ama
  ipucu verilmezse sorun sürer. Seçenek: kod yoksa `obsKarsilastirGirdisi`'nde `dersKodu` hiç olmasın ve
  `bologna_kopya_metni` "ders kodu bilinmiyor, OBS'ye yazmadan önce kodu dersIpucu ile verin" desin. Öneri: bu.
- [önem: orta] `src/bologna.ts:1401` + `:1153` Genel ayrıştırıcı ve Proliz HTML yolunda sunucunun sayfadan kendi
  ayıkladığı künyeler `kaynaklar: z.string().max(600)).max(30)` şemasına takılıyor: 600 karakteri aşan tek künye
  hücresi ya da 30'dan fazla satır bütün çağrıyı "Girdi geçersiz" ile düşürüyor ve ileti İngilizce zod metni
  ("Too big: expected string to have <=600 characters"). Seçenek: ön ayıklamadan gelen künyeyi şemadan önce bölmek ya
  da uzun olanı `bulunamayan`'a not düşüp atlamak; zod iletileri için `z.config(z.locales.tr())` (yalnız bu süreçte;
  web aynı süreçte koşuyorsa onu da etkiler). Öneri: ikisi de.
- [önem: orta] `src/kaynak-dogrula.ts:532` "Ulaşılamadı" ile "bulunamadı" yalnız Google için ayrılıyor. Crossref ya da
  Open Library çökerse (ve DOI/ISBN yollarında) ileti "katalogda bulunamadı" der; bu kanıtsız iddiadır (ilke 1).
  Genel izleme mevcut bir test beklentisini değiştirir (`test/kaynak-dogrula.test.ts:324-326`: sahte istemcide Crossref
  404 dönerken "Türkçe kitapların" cümlesi bekleniyor), o yüzden yapılmadı. Öneri: her katalog için ulaşılamadı izle,
  test sahtesine Crossref'in boş yanıtını ekle.
- [önem: orta] `src/bologna.ts:1312` Sayfadaki kod listedeki koddan farklıysa (asistan yanlış dersin sayfasını açtı)
  uyarı yok; sayfadaki kod sessizce kazanır. Seçenek: `dersIpucu.kod` ≠ sayfa kodu ise `sonrakiAdim` "yanlış sayfa
  olabilir, listeye dönün" desin.
- [önem: orta] Kurulum (6. alan bulgusu): site ChatGPT masaüstü (Codex) için "Ayarlar > Eklentiler > MCP sunucusu
  ekle" yolunu öneriyor (`apps/web/src/app/(site)/page.tsx:118-142`, `CODEX_ADIMLARI`), `src/yardim.ts:120`
  `chatgpt` istemcisi yalnız web yolunu (chatgpt.com/plugins, İngilizce düğme adları) anlatıyor; `kurulum_yardimi`
  sitenin önerdiği yolu anlatamıyor. Seçenek: `Istemci`'ye `chatgpt_masaustu` eklemek (araç girdisi değişir) ya da
  siteyi tek kaynağa (`baglayiciAdimlari`) bağlamak. Düğme adlarının Türkçe karşılığı DOĞRULANMADI.
- [önem: düşük] İki "Proliz düz metin" algılayıcısı var: `prolizSayfaMetniMi` (`src/proliz-metin.ts`, en az üç bölüm
  başlığı) ve `prolizMetniMi` (`src/genel-ayristir.ts:291`). İkincisini geçip birincisini geçemeyen sayfa genel
  ayrıştırıcıya gider ama yanıtta `bicim: "proliz_duz_metin"` yazar (`src/bologna.ts:1520`). Öneri: tek algılayıcı.
- [önem: düşük] `src/kaynak-dogrula.ts:505` Open Library aramasında `isbn` alanı isteniyor, şemada var, hiç
  kullanılmıyor. Kaldırılabilir (istek adresi değişir; test etkisi yok gibi).
- [önem: düşük] "Bağlayıcı" sözü istemciden bağımsız iletilerde kaldı: `src/http.ts:187`, `src/yardim.ts:368`, `:374`,
  `:381`, `README.md:62`. Claude'un Türkçe arayüzü "Bağdaştırıcılar" diyor (ilk tur kararı 19); ChatGPT, Cursor gibi
  istemcilerin Türkçe adı DOĞRULANMADI. Claude'a özgü olmayan yerlerde "bağdaştırıcı (connector)" mı denecek?
- [önem: düşük] `src/promptlar.ts:141-142` "1 gelirse" iki satırda iki farklı şey söylüyor (adımları göster / 
  `kurulum_yardimi`'nı çağır). Tek cümleye indirilebilir.
- İlk turdan hâlâ açık (değişmedi): `src/bologna.ts:67` `mcpTasir` hiçbir dalda okunmuyor; `src/http.ts:59` CORS
  `allow-methods` GET diyor, GET 405; `src/cli.ts:12` `--http abc` NaN kapı; `src/sunucu.ts:182` `idempotentHint:
  true` dış kataloğa bağlı `kaynak_dogrula`'da da; `index.ts` `export *` ile yalnız dosya içi kullanılan dışa
  aktarımları npm arayüzüne açıyor; `bologna_durum`'un gerekliliği; `SUNUCU_TALIMATI` uzunluğu ve üç kez yinelenen
  kurallar; `src/sunucu.ts:30` Biome bilgi notu (dize birleştirme, ilk turdan).

## Başka alan

- `apps/web/src/app/(site)/mcp-kullan/page.tsx:61` "Menü gelmezse Akredit araçlarıyla Bologna paketimi denetle yazın"
  (2. alan): MCP'de "Akredit ile başlayalım"a çekildi; bu cümle niyet çözümünde Bologna akışına gider, menü gelmez.
- `apps/web/src/app/(site)/page.tsx:118-142` `CODEX_ADIMLARI` ile `kurulum_yardimi` ayrışması (yukarıda kurucu
  maddesi).
- `apps/web/src/deneyin/bologna.ts` `ayristirOnAyikla` ve `ALANLAR`'ı içe aktarıyor; ikisinin imzası değişmedi.
  `bologna_ayristir` yanıtına yalnız isteğe bağlı `listedenAlinan` alanı eklendi. Web testleri koşturulmadı (kural 7).

## Bakıldı, sorun yok

- `src/temel.ts` peşin onay deseni (kurucu kararı uygulanmış; "kaydet" zorunlu, olumsuz biçimler reddediliyor).
- `src/sunucu.ts` `hazirla` sırası: ön ayıklama → giriş bilgisi → kişisel veri → zod; giriş bilgisi modele ve günlüğe
  gitmiyor (`src/http.ts` yalnız yöntem, araç adı, süre, boyut, durum yazıyor).
- `src/kisisel-veri.ts` kapsamlar ve künye kuralı; `src/kaynak-dogrula.ts` host/yol izin listesi (Open Library yolları
  dahil), zaman aşımı, boyut sınırı, semafor, imza; Open Library'de yıl yalnız `publish_year`'da geçerse yazılıyor.
- Sayılar deterministik: iş yükü, toplamlar, yüzde toplamları `bolognaHesabi`/`isYukuDagilimlari`'nda; model sayısı
  pakete girmiyor. `degerlendirmeTeyitli` ve `kaynakDurumu` kapıları yazma paketinde çalışıyor.
- `hocayaSimdiSor`/`sonrakiAdim`: boş pakette ve peşin onayda tutarlı; `obs_karsilastir` `dur`'da `true`.
- `test/proliz-metin.test.ts` örnekleri elle sayılmış değerleri sınıyor; `test/kaynak-dogrula.test.ts` Open Library
  ve Google kota yolunu sınıyor; fixture kaynakları `KAYNAK.md` ve `README.md`'de yazılı.

## Doğrulama

- `pnpm --filter @akredit/acik-mcp test` → 12 dosya, 162 test geçti (önce 11 dosya, 149 test; 13 yeni test,
  hiçbir mevcut beklenti değişmedi ya da silinmedi).
- `pnpm --filter @akredit/acik-mcp typecheck` → temiz.
- `npx biome check apps/acik-mcp` → 32 dosya, hata yok; 1 bilgi notu (`src/sunucu.ts:30`, önceden vardı).
  `biome check --write` iki dosyada yalnız biçim düzeltti.
- Bulgular `/private/tmp/.../scratchpad/p1-p3.ts` betikleriyle çalıştırılarak doğrulandı (depoya girmedi).
- Not: değişen dosyaları görmek için bir kez salt okuma `git status --short -- apps/acik-mcp` çalıştırıldı; durum
  değiştiren hiçbir git komutu çalıştırılmadı.
