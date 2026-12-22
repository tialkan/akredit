# ADR 0010: Sentetik demonun askıya alınması (ADR 0008 karar 3'ün yerine geçer)

- **Tarih:** 2026-12-23
- **Durum:** kabul edildi (kurucunun "hallet" yetkisiyle yazıldı; 12.11.2026'dan beri uygulanan durumu kayda geçirir)

## Bağlam

ADR 0008 karar 3, demonun (o günkü adresiyle `/deneyin`, sentetik Örnek Üniversitesi) barındırma bayrağından
etkilenmeden açık kalacağını söylüyordu. 12.11.2026'daki uçtan uca denemede canlıda demo açıkken kimlik gizlisi
tanımsız olduğundan `/panel` 500 verdi (`review/2026-11-11/review.md`, "Uçtan uca canlı deneme", bulgu 6). Demo da
barındırılan hizmet gibi veritabanı, işçi ve gizli anahtar ister; sponsor olmadan sürdürülemez. O günden beri Coolify'da
`AKREDIT_DEMO` varsayılanı 0'dır ve sitenin her yeri demonun askıda olduğunu söyler; yalnız ADR 0008'in metni eski
kalmıştı (ikinci tur inceleme, `review/6-tutarlilik.md`).

## Karar

1. Sentetik Örnek Üniversitesi demosu askıdadır. Coolify'da `AKREDIT_DEMO` varsayılanı 0'dır
   (`infra/coolify/docker-compose.yml`). Kapalıyken `/panel` ve `/degerlendirici` `/kurum-demosu` tanıtımına yönlenir.
2. `/deneyin` tarayıcı içi araçların adresidir (veri sunucuya gitmez); askı onu etkilemez. Açık MCP de etkilenmez.
3. Demo, ADR 0008'in geri açma koşuluyla birlikte ya da kimlik gizlisi verilerek `AKREDIT_DEMO=1` ile açılır. Açık
   olduğu kurulumda site bunu dürüstçe gösterir: `/kurum-demosu` ve proje ayrıntılarındaki durum demo bayrağına
   bağlıdır, barındırma bayrağına değil (`apps/web/src/site/icerik.ts` `gecerliDurum`).

## Sonuç

ADR 0008 karar 3'ün yerine bu karar geçer; ADR 0008'in geri kalanı geçerlidir.
