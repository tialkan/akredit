# ADR 0011: Görsel dil, Midjourney kolajı ve hareketler

- **Tarih:** 2026-12-28
- **Durum:** kabul edildi (İP-49, konsey 22; uygulanmış durumu kayda geçirir)

## Bağlam

Tasarım denetimi (`docs/tasarim/denetim.md`) sitede YZ görseli ve süs hareketi olmadığını söylüyordu. 12.11.2026'dan
beri site Midjourney ile üretilmiş Ankara serisini, 23.12.2026'dan beri dekupe kolaj parçalarını (`apps/web/src/site/kolaj.tsx`)
kullanıyor; bölümlerin belirmesi ve kapanış sloganı gibi hareketler de eklendi. Belge gerçeği yansıtmıyordu.

## Karar

1. Görseller Midjourney üretimidir ve süs sayılır (`alt=""`, `aria-hidden`), anlam taşıyanlar alt metinlidir. Kaynak ve
   kullanım yeri `docs/tasarim/gorseller.md`'de tutulur. Görsel gerçek kişi, kurum ya da ürün ekranı gibi sunulmaz.
2. Kolaj parçaları yalnız geniş ekranda görünür; dar ekranda dosya istenmez.
3. Hareketler içeriği gizlemez: belirmede saydamlık değişmez, yalnız konum değişir (geçişte de kontrast tamdır).
   Hareket azaltma tercihinde bütün geçişler durur. Betik çalışmazsa her şey baştan görünür.
4. Denetimin 17, 18 ve 19. maddeleri bu seçim nedeniyle "Kısmen" ya da "Karşılanmadı" olarak kalır.

## Sonuç

Denetim belgesi gerçeğe uyar. Gerçek fotoğrafa geçiş ya da hareketlerin azaltılması ayrı bir kararla yapılır.
