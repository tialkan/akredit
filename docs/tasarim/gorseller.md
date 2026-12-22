# Site görselleri

Tanıtım sitesindeki görsellerin (12.11.2026'dan beri hepsi Ankara serisi) kaynağı ve kullanıldığı yerler (İP-49).

## Kaynak

- Üretim: Midjourney, kurucunun hesabı. Ankara serisi 12.11.2026 (ilk ekran zemini, paylaşım kartı, bakım sayfası,
  `/mcp-kullan`, `/proje`, hata sayfaları, Hamamönü bandı, askıdaki sayfalar) ve 13.11.2026 (sekiz bilgi sayfası).
  Ayrıntı ve ortak istem sonu: aşağıda "Ankara serisi". 2026-11-05'teki ilk gravür serisi sitede kullanılmıyor.
- Asıllar Midjourney'dedir, depoda yoktur. Depodaki dosyalar tarayıcıda canvas ile ortadan kırpılıp küçültülmüş ve
  WebP olarak kodlanmış kopyalardır (kalite 0,72; bu sayı depodan değil, görselleri üreten oturumun kaydından).
- Sayfalar `<ad>-<genişlik>.webp` kopyalarını kullanır; tarayıcı `srcset` ile ekrana uygun olanı seçer. Adlar ve
  genişlikler tek yerde: `apps/web/src/site/gorsel.tsx` (`GORSELLER`).

## Görseller

| Dosya (`apps/web/public/gorsel/` altında, aksi yazmıyorsa) | Boyut | İstem özeti | Kullanıldığı yer | Alt metni |
|---|---|---|---|---|
| `ankara-amfi-840/1680.webp` | 1680×720 | Ankara serisi: yüksek pencerelerinden kale görünen boş amfi | `/mcp-kullan` ilk ekranı | Anlamlı |
| `ankara-avlu-728/1456.webp` | 1456×816 | Ankara serisi: kemerli revaklı, çınar ağaçlı avlu; uzakta kale | `/proje` ilk ekranı | Anlamlı |
| `ankara-arsiv-320/640.webp` | 1000×1000 (asıl oran) | Ankara serisi: masada kurdeleyle bağlanmış klasör yığını | 404, 500 ve uygulama içi `/bakim` sayfasında küçük görsel (`site/hata-sayfasi.tsx`) | Süs (`alt=""`, `aria-hidden`) |
| `tasarim/arkaplan.webp` | 1800×600 | Sabah Ankara tepeleri, uzakta küçük kale silueti, boş gök; düz vektör, kâğıt dokusu | Ana sayfa ilk ekran zemini (`globals.css`, `.ilk-ekran::before`), her ekranda, alta yaslı, yüzde 85 örtücülük ve yukarı doğru silinme (metin bölgesi düz kalır) | CSS arka planı |
| `hamamonu-600/1200.webp` | 1200×420 | Hamamönü evleri ve Ankara Kalesi (paylaşım kartı çiziminin alt bandı) | Ana sayfa, kurulum adımlarından sonra tam genişlikte ara (tembel yüklenir; eski `araclar` şeridinin yerine) | Süs (`alt=""`, `aria-hidden`) |
| `kurum-platformu-800/1600.webp` | 1600×640 | Düzenli kalite arşivi, raflar, masada açık klasör ve mühür, pencerede Ankara Kalesi | `/kurum-ac`, `/kurulum` tanıtımı (`site/askida-tanitim.tsx`) | Süs |
| `pilot-800/1600.webp` | 1600×640 | Sabah seminer odası, yuvarlak masada kâğıtlar, iki kahve, dizüstü; pencerede kale | `/pilot` tanıtımı | Süs |
| `giris-800/1600.webp` | 1600×640 | Kemerli kampüs kapısından fakülteye yürüyen iki kişi | `/giris`, `/davet` tanıtımı | Süs |
| `kurum-demosu-800/1600.webp` | 1600×640 | Kurgu bir üniversite kampüsü, kuşbakışı; uzakta kale | `/kurum-demosu` tanıtımı | Süs |
| `sayfa-*-640/1280.webp` (8 görsel) | 1280×512 | Ankara serisi, 13.11.2026: ne-yapar (düzenli masa, kontrol listesi, büyüteç), nasil (tepeye kıvrılan yol ve fakülte), kimler-icin (açık ofis kapılı koridor), cerceveler (okuma salonu), yapay-zeka (lamba, defter, soyut ışık biçimi), guvenlik (taş arşiv odası, anahtar), yol-haritasi (Anadolu tepeleri, kaleye giden yol), sss (çay köşesi, pano) | Aynı adlı sayfaların başlığında (`nasil` → `/nasil-calisir`; `SayfaBasi`/`MetinSayfasi` `gorsel`, `SayfaGorseli`) | Süs |
| `apps/web/public/marka/og.jpg` | 1200×630 | Hamamönü evleri ve Ankara Kalesi; solda logo ve kısa metin (Pillow ile, Lato) | Bütün sayfaların paylaşım kartı | `PAYLASIM_ALT` (`site/yapisal.ts`) |
| `infra/coolify/bakim/bakim.webp` | 1280×720 | Akşamüstü kütüphane okuma salonu, pencerede Ankara Kalesi, masa lambası | Coolify güncelleme (bakım) sayfasının üstü (`infra/coolify/bakim/index.html`) | Süs (`alt=""`) |

Ankara serisi dışındaki görseller:

| Dosya | Kaynak | Kullanıldığı yer |
|---|---|---|
| `kurulum/1-ekle-menusu.webp` … `5-izin-ver.webp` | Claude masaüstü kurulum ekran görüntüleri, kurucu (İP-49 günlüğü, 2026-11-06) | Ana sayfa kurulum adımları (`app/(site)/page.tsx`) |
| `kurulum/codex-1-ayarlar.webp` … `codex-3-adres-yaz.webp` | ChatGPT masaüstü (Codex) ekran görüntüleri; çekenin kim olduğu DOĞRULANMADI | Ana sayfa kurulum adımları |
| `tanitim/mukerrer-frekans.png` (192×192) | Mükerrer Frekans tanıtım simgesi; kaynağı DOĞRULANMADI | Ana sayfa tanıtım kutusu (`site/tanitim.tsx`) |

Koddan çağrılmayan genişliksiz asıllar ve `tasarim/paylasim.webp` 23.12.2026'da kaldırıldı (aşağıda "Kaldırılanlar").

## Ankara serisi (12-13.11.2026)

- Üretim: Midjourney V8.2 HD, raw, relax kipi, kurucunun hesabı. Asıllar Midjourney'dedir; depoya yalnız tarayıcıda
  ortadan kırpılıp küçültülmüş WebP kopyalar girdi.
- Ortak istem sonu: `textured paper finish, subtle grain, minimalist digital art style, deep navy blue, muted teal,
  warm sand and soft terracotta accents, calm and clean composition, simplified geometric shapes, no text`.
  Yeni görsel bu sonla üretilirse seri tutarlı kalır.

## Kolaj parçaları (23.12.2026)

- Üretim: Midjourney v9, raw, kurucunun hesabı. Her istem "decoupage paper collage element hand cut out with scissors
  from a vintage engraving print, slightly uneven cut edge, isolated on a plain pure white background, muted deep navy,
  teal, warm sand and soft terracotta tints, subtle paper grain, no shadow, no text, no letters --ar 1:1 --raw" sonuyla.
- İşleme (tarayıcıda, canvas): 560 piksele küçültüldü; kenardan erişilen açık ve doygunluğu düşük pikseller taşma
  dolgusuyla saydam yapıldı (iç beyazlar korunur), kenar yumuşatıldı, boş kenar kırpıldı; WebP 0,82, saydam.
  Gölge CSS'te (`.kolaj-parcasi`).
- Bileşen: `apps/web/src/site/kolaj.tsx` (`KolajParcasi`). Yalnız en az 1440 piksellik ekranda, metin sütununun
  yanındaki boşlukta görünür; dar ekranda dosya hiç istenmez (`<picture>` medya koşulu). Süs: `alt=""`, `aria-hidden`.

| Dosya | Boyut | İçerik | Kullanıldığı yer |
|---|---|---|---|
| `kolaj/kalem.webp` | 477×456 | Dolma kalem ve kesik kâğıt onay işareti | Ana sayfa, 1. adım (sol) |
| `kolaj/buyutec.webp` | 505×303 | Yırtık kâğıt üzerinde pirinç büyüteç | Ana sayfa, 2. adım (sağ) |
| `kolaj/belge.webp` | 485×342 | Kurdeleyle bağlı belge demeti | Ana sayfa, 3. adım (sol) |
| `kolaj/muhur.webp` | 459×493 | Yazısız mum mühürlü eski kâğıt | Ana sayfa, 4. adım (sağ) |
| `kolaj/kitap.webp` | 487×417 | Üstünde çınar yaprağı olan kitap yığını | Ana sayfa, "Takıldınız mı?" (sol) |
| `kolaj/kale.webp` | 524×328 | Ankara Kalesi ve eski evler | Ana sayfa, ilke cümlesi (sol) |
| `kolaj/keci.webp` | 461×430 | Ankara keçisi | Ana sayfa, ilke cümlesi (sağ) |

## Kaldırılanlar (23.12.2026)

Hiçbir yerden çağrılmayan `ankara-amfi.webp`, `ankara-avlu.webp`, `ankara-arsiv.webp` (genişliksiz asıllar; sayfalar
genişlikli kopyaları kullanır) ve `tasarim/paylasim.webp` (paylaşım kartı `marka/og.jpg`) kaldırıldı, ~425 KB. Sekiz
sayfa görselinden `/cerceveler`, `/yol-haritasi` ve `/yapay-zeka`'dakiler telefonda ilk ekranın altında kaldığı için
öncelikli değil, tembel yüklenir.

## Kaldırılanlar (12.11.2026)

Gravür serisinden kullanılmayan `calisma-masasi`, `araclar` ve `kagit-dokusu` depodan kaldırıldı (git geçmişinde durur).

## Kurallar

- Bir görselin içeriği değişirse dosya adı da değişir: `/gorsel/*` bir yıl değişmez önbellektedir; aynı adla konan yeni görseli eski ziyaretçiler görmez.
- Her görselde en ve boy verilir (yerleşim kayması olmaz). İlk ekran dışındakiler tembel yüklenir.
- İlk ekran zemini telefonda da aynı dosyadır (19 KB); 40rem altında yüzde 220 büyütülüp kaydırılır, ayrı küçük
  kopya yoktur. Performans bütçeleri: `apps/web/e2e/butceler.ts`.
- Ankara serisi görsellerinde gerçek kişi, kurum adı ya da logo yoktur. Yeni görsel eklenirse bu tabloya kaynağıyla yazılır.
