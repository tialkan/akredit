# Paketler (`packages/**`), ikinci tur (2026-12-22)

Taban `03a4f4e`. Önce `git diff 060ac7e..HEAD -- packages` (17 dosya) okundu, sonra canlı ürünün gömdüğü kod.

## Kapsam (dürüst döküm)

| Paket | Okuma |
|---|---|
| `olcme` | **Tam** (`ders.ts`, `girdi.ts`, `istatistik.ts`, `program.ts`, `kok-neden.ts`, testler örneklem). Kenar durumları betikle denendi |
| `cekirdek` | Canlı kısım **tam**: `bologna/denetim.ts`, `bologna/taslak.ts`, `rapor/dil.ts`, `kimlik.ts`. Kalanı ilk turdaki gibi |
| `baglayicilar` | `bologna-proliz/ayristir.ts` **tam** (canlı MCP'ye gömülü); büyük girdide süre ölçüldü. Kalanı okunmadı, yalnız ölü dışa aktarım taraması |
| `yz` | `guvence/kvkk.ts` **tam** (canlı MCP'nin kişisel veri kapısı, ilk turda okunmamıştı); süre ölçüldü. Kalanı okunmadı |
| `cerceveler` | MCP'nin çağırdığı işlevler (`olcutEkleri`, `ozguBagi`, `belgeAdi`, `tumOlcutler`, `ozgu.ts`, `kaynaklar.ts`) okundu. Bütün `sha256`/`dosya` kayıtları betikle dosyayla karşılaştırıldı. Veri dosyaları okunmadı |
| `belge` | `paket.ts` (site hukuk paketi) okundu. Kalanı okunmadı |
| `vt` | Göçlerde tetikleyici ve satır güvenliği deyimleri tarandı; `0050_demo.sql` okundu |
| `servis` | Yalnız kararsız test ve `kanit.ts` son durum sorguları; `arastirma/index.ts` örneklem |
| `kiyaslama`, `depo`, `yetki`, `surec`, `anket`, `gosterge`, `ornek-veri` | Okunmadı; yalnız içe aktaran taraması |

## Düzeltildi

- `packages/servis/test/yardimci.ts:110-119` **"kanıt görünümü işleme durumu" testinin kararsızlık nedeni bulundu.**
  Tohum aynı işlemde (`now()` aynı) önce `bekliyor`, sonra `gomme_tamam` satırı ekliyor ve son durumun `id desc` ile
  seçileceğine güveniyordu ("UUID v7 artan"). `packages/cekirdek/src/kimlik.ts` UUID v7'si aynı milisaniyede **artan
  değil**: zamandan sonraki bitler rastgele. Betikle ölçüldü: aynı milisaniyede üretilen ikinci kimlik %49,7 olasılıkla
  daha küçük. İki ekleme aynı milisaniyeye düşerse `bekliyor` kazanıyor ve test düşüyordu. → Son satırın `olusturma`
  değeri açıkça `now() + 1 saniye` yapıldı; yorum düzeltildi. Ürün kodu değişmedi, test zayıflamadı (aynı iddialar).
  Doğrulama: `servis.test.ts` tek başına 4 koşudan 3'ünde 25/25 (ilkinde aynı dosyadaki başka iki test zaman aşımına düştü, aşağıda); `pnpm --filter @akredit/servis test` 488/488; `typecheck` temiz.
- `packages/cekirdek/package.json:6`, `packages/cekirdek/README.md:3`, `packages/cekirdek/src/bologna/turler.ts:91`
  "K1-K12" diyordu; ilk turda `taslak.ts` başlığı "K2-K10, K12" diye düzeltilmişti (K1 ve K11 tek taslaktan
  denetlenemez), bu üçü eski kalmıştı → "K2-K10, K12". Doğrulama: `cekirdek` 128/128, Biome temiz.
- `packages/baglayicilar/src/bologna-proliz/ayristir.ts:2-3` başlık "CLI ile birebir" diyordu; ilk turdaki düzeltmeden
  sonra geçersiz karakter başvurusunda CLI (`apps/cli/lib/bologna.mjs:12`) hata atıyor, burası atmıyor → bilinen tek
  fark başlığa yazıldı. Doğrulama: `baglayicilar` 94/94.

## Kurucu kararı gerekiyor

### Canlı üründe (hesapsız `/mcp`, aynı Node sürecinde site de çalışıyor)

- [önem: yüksek] **Kişisel veri taraması büyük girdide dakikalarca, uç durumda saatlerce sürüyor; sunucu bu sırada
  başka isteğe yanıt veremez.** `packages/yz/src/guvence/kvkk.ts:100` (`EPOSTA`) ve `:112` (`ADRES`) desenleri boşluksuz
  uzun bir dizgide her başlangıç noktasından dizginin sonuna kadar tarıyor (karesel). Ölçüm (yerel, başka iş yokken
  değil; büyüme oranı açık): `maskele("a".repeat(10_000))` içinde `EPOSTA` 2,3 sn, `ADRES` 2,0 sn; 10 KB base64 4,9 sn;
  25 KB boşluksuz metin 8,6 sn. Boşluklu metin hızlı (10 KB 10 ms), bu yüzden mevcut 512 KB başarım testi
  (`apps/acik-mcp/test/dis-inceleme.test.ts:185`) bunu görmüyor.
  Yol: `apps/acik-mcp/src/sunucu.ts:70-86` taramayı **şema doğrulamasından önce**, ham girdinin her dizgesine yapıyor;
  gövde sınırı 512 KB (`apps/acik-mcp/src/http.ts:161`). "tam" kapsamlı araçlarda (`ck_pc_hesapla`, `not_tablosu_ayristir`,
  `obs_ders_listesi`) bütün desenler çalışır; Bologna araçlarının "ogrenci" kapsamında `EPOSTA`/`ADRES` kapalı, orası hızlı.
  Kazara da olur: tabloya yapışmış bir resim (`data:` adresi) ya da base64 blok.
  Seçenekler: (a) desen başına uzunluk sınırı: `[\p{L}\p{N}._%+-]{1,64}@[\p{L}\p{N}.-]{1,253}\.\p{L}{2,63}` ve ADRES'te
  sözcük `{1,40}`; gerçek e-posta ve adreste sonuç aynı, yalnız 64 karakterden uzun yerel kısımda maskelenen parça kısalır
  (tür yine yakalanır); (b) taramadan önce dizge başına uzunluk sınırı ya da şemayı önce çalıştırmak; (c) ikisi.
  Öneri: (a)+(b) ve "boşluksuz 400 KB 300 ms altında" testi. Davranış değiştirdiği ve MCP sürümü gerektirdiği için
  dokunmadım.
- [önem: yüksek] **Proliz ayrıştırıcısı bozuk HTML'de karesel.** `packages/baglayicilar/src/bologna-proliz/ayristir.ts:13`
  (`ETIKET`: kapanmayan `<` her seferinde sona kadar taranır), `:41` (`</tr>`'siz `<tr>`), `:42` (`</td>`'siz `<td>`).
  Ölçüm: `metin("a < b ".repeat(…))` 10 K 0,3 sn → 20 K 0,6 sn → 40 K 4,2 sn; `tablolar("<table>"+"<tr>"×10 000+"</table>")`
  1,6 sn; bir hücrede 40 K "a < b" ile `dersSayfasiCoz` 2,4 sn. Şema sınırı 400 000 karakter (`apps/acik-mcp/src/bologna.ts:1357-1363`),
  yol `bologna_ayristir` → `prolizMi(html)` (`bologna.ts:1394`) → `tablolar`. Gerçek OBS sayfası bunu üretmez (metindeki
  `<` `&lt;` olur); kötü niyetli girdi kolayca üretir.
  Aday: `ETIKET = /<(?:[^<>"']|"[^"]*"|'[^']*')*>/g` (400 K girdide 1-4 ms). Ancak çıktıyı değiştirir: `a < b <b>c</b>`
  eskiden `a c`, yeni `a < b c`; dosya CLI ile birebir diye işaretli. `<tr>`/`<td>` için anlam koruyan çözüm `indexOf`
  ile ilk kapanışı bulmak (ilk kapanış yoksa sonraki başlangıçlar da eşleşemez, döngü biter). Seçenek: aday desen +
  `indexOf` + "400 K bozuk girdi 300 ms altında" testi; ya da yalnız girdi sınırını düşürmek. Öneri: ilki; CLI eşdeğerlik
  notuna fark yazılır.
- [önem: orta] **`olcmeGirdiSorunlari` sorusuz araçta delik bırakıyor** (yeni kodda yeni hata; ilk turdaki kararın eksik
  uygulanması, yeniden açma değil). `packages/olcme/src/girdi.ts:44-50` sorusuz araçta (`sorular: []`) soru numarasını ve
  tam puanı denetlemiyor. Ama `dersiOlc` sorusuz aracın puanını yalnız `soruNo: "*"` satırından okuyor
  (`packages/olcme/src/ders.ts:122`, `turler.ts:9`); tam puan varsayılan 100. Betikle doğrulandı:
  - `odev` sorusuz, `o1` puanı `soruNo: "1"` ile 90 → denetim `[]`, puan atılır, `o1` notu 85 yerine **40**.
  - `o2` puanı `soruNo: "*"` ile 150 → denetim `[]`, not **115** (histograma girmez).
  Yalnız doğrudan `ck_pc_hesapla` ile ulaşılır (şema `apps/acik-mcp/src/araclar.ts:409` boş soru listesine izin veriyor,
  "*" kuralı hiçbir açıklamada yok); `/deneyin` ve `not_tablosu_ayristir` hep soru üretir. Öneri: sorusuz araçta
  `soruNo !== "*"` ve `puan > 100` (ya da `aracTamPuani`) sorun sayılsın; hazır test: yukarıdaki iki satır, beklenen
  iki ileti. `dersiOlc` ve `HESAP_SURUMU` değişmez, ama araç bugün kabul ettiği girdiyi reddeder.
- [önem: düşük] `packages/olcme/src/ders.ts:148-153` bütün araç ağırlıkları 0 ise herkesin notu 0 çıkıyor, bulgu ise
  "Ders notu 100'e oranlanarak hesaplandı" diyor (MCP şeması ağırlık 0'a izin veriyor). Öneri: toplam 0'da ayrı `hata`
  bulgusu ve not istatistiği `null`. Hesap çıktısı değişir → `HESAP_SURUMU` kararı.
- [önem: düşük] `girdi.ts` aynı soruda aynı ÇK'ya iki eşlemeyi yakalamıyor; `ders.ts` `find` ilkini (yarım ağırlık)
  alıyor, ÇK'nın sorular arası ağırlığı kayıyor. Öneri: yinelenen eşleme de sorun sayılsın.
- [önem: düşük] `packages/cekirdek/src/rapor/dil.ts:216-218` tek başına yıl taramasında ISO tarih (`2027-05-01`) örtülmüyor;
  rapor tarihi verilirse aynı tarih iki bulgu (yüksek + orta) üretir. Yorum "tarih içindeki yıllar ayrıca denetlendi"
  diyor. Öneri: `ISO_TARIH` de örtülsün (çıktı değişir).
- [önem: düşük] Ürün kodunda da aynı sıralama varsayımı: `packages/servis/src/kanit.ts:54,172` ve
  `apps/isci/src/kanit-hatti/durum.ts:62-66` son durumu `olusturma desc, id desc` ile seçiyor; aynı işlemde iki durum
  yazılırsa sonuç rastgele. `packages/vt/src/sema/ortak.ts:8` yorumu "zamana göre sıralı" diyor; milisaniye içinde değil.
  Seçenek: monoton UUID v7 (aynı ms'de sayaç) ya da `sira` sütunu. Askıdaki kod; barındırma açılırken.

### İlk turdan, durum değişmedi (tek satır)

- `dersiOlc` matris hücresi `puan: 0` → `NaN` (`ders.ts:366-369`): değişmedi; MCP 0'ı `iliskisiz` yaptığı için güvenli.
- Taslak denetiminde kayan nokta eşitliği (`taslak.ts` K8, değerlendirme %100): değişmedi.
- `ayristir.ts` yalnız altı adlandırılmış varlık; `oku.ts` kimliksiz dersi sessizce atlıyor: değişmedi.
- `ortanca` iki ayrı anlamda (`olcme` null, `cekirdek/olcum.ts` 0); paragraf bölme farkı (`rapor/denetim.ts` / `dil.ts`):
  değişmedi.
- Saflık testi yalnız `cekirdek`'te; `cekirdek/ozet.ts` `node:crypto`: değişmedi. Üç saf pakette `Date.now`,
  `Math.random`, `fetch`, `node:fs` yine yok.
- `cerceveler/package.json` kullanılmayan `@akredit/cekirdek` bağımlılığı: değişmedi (bağımlılık değişikliği yasak).
- Yalnız testte geçen dışa aktarımlar: liste ilk turla aynı (yeniden tarandı). Yeni gözlem: `yz` `kanitAvcisi` görev
  nesnesi (`packages/yz/src/gorevler/kanit-avcisi/index.ts:82`) hiçbir yerden çağrılmıyor; `servis/arastirma` aynı işi
  `kurumIciAdayBul` ile yapıyor. Askıda, silinmedi.

### Çerçeve verisi

- [önem: orta] SHA'sız üç kayıt durum değişmedi: `yokak-kurumsal@2020`, `yokak-kidr@taslak-2020`, `mudek@DOĞRULANMADI`
  (`packages/cerceveler/src/veri.ts:146-213`). Canlı MCP bunları kullanmıyor (`ILK_CERCEVELER` MCP'de yok). Site:
  `apps/web/src/site/cerceve-ozeti.ts:48` yokak dışını süzüyor, yani `MUDEK_TASLAK` (boş ağaç) aday; `satir()`'ın boş
  ağaçta ne yaptığına 2. alan baksın. Öneri ilk turdaki gibi: `MUDEK_TASLAK` kaldırılsın, 2020 kayıtları listelerden gizlensin.
- Betikle: depodaki dosyaya bağlı 13 ayrı `dosya`/`sha256` çiftinin hepsi dosyayla **uyuşuyor**;
  `kaynaklar/resmi/kaynaklar.json` 31 kaydın 29'u uyuşuyor, kalan 2'si zaten `dosya: null` (yukarıdaki iki kayıt).

### Küçük

- [önem: düşük] `packages/belge/src/paket.ts:22` ad çakışması `ad in icerik` ile, düz nesnede: `constructor`, `toString`
  adlı dosya gereksiz yere `-2` alır (`__proto__` da aynı yolla korunuyor, zararsız). `Object.create(null)` ya da `Map`.

## Başka alan

- `apps/acik-mcp/src/sunucu.ts:70-86` (1. alan): kişisel veri taraması şemadan önce; yukarıdaki yüksek madde.
- `apps/acik-mcp/src/bologna.ts:1124-1127` (1. alan) `bolognaSatirAyikla` `/<tr\b[\s\S]*?<\/tr>/` aynı karesel sınıfta;
  `genel-ayristir.ts` de `htmlMetni`'ni (`ayristir.ts` `metin`) kullanıyor.
- `apps/acik-mcp/src/araclar.ts:409` (1. alan) sorusuz araç için "*" soru numarası kuralı açıklamada yok.
- `apps/web/src/site/cerceve-ozeti.ts:48` (2. alan) `MUDEK_TASLAK` sitede görünüyor mu?

## Bakıldı, sorun yok

- `olcmeGirdiSorunlari` (sorusuz araç dışında): yinelenen ÇK/araç/soru/puan, tanımsız araç/soru, tam puanı aşan puan,
  10'dan fazla sorunda kısaltma; testteki beklenen iletiler kodla uyumlu. İki çağıran (`ck_pc_hesapla`, `/deneyin`) aynı.
- `olcme` testleri elle hesap yorumlu (`ders.test.ts`); boş girdide `null`, `n<2` varyans `null`, sabit değişkende
  korelasyon `null`.
- `yz` `maskele` "ogrenci" kapsamında (Bologna araçları) hızlı: `IBAN`, `TCKN`, etiketli/etiketsiz numara desenleri doğrusal.
- `cerceveler` MCP işlevleri: özeti olmayan belgeye dayanan öğe yüklenmiyor (`ozgu.ts` `kaynak()` atar).
- `vt`: `yalniz_ekleme` tetikleyicileri satır (UPDATE/DELETE) ve deyim (TRUNCATE) düzeyinde; kiracı tablolarında
  `FORCE ROW LEVEL SECURITY`. `ENABLE` olup `FORCE` olmayanlar (`kimlik_*`, `istek_tekrari`, `pilot_basvurusu`,
  `kurum_acilis_talebi`) kiracı dışı tablolar. `demo_kurumu_ac` vb. `SECURITY DEFINER` işlevleri `search_path` sabit,
  yalnız `akredit_oturum`'a açık; kanıt/günlük silmiyor.
- `packages/kiyaslama`: hiçbir paket ya da uygulama içe aktarmıyor; `plan/ip/IP-32-kiyaslama.md:27` "kalan: vt tablosu,
  servis ucu, panel" diyor ve `CLAUDE.md` depo haritası askıdakiler arasında sayıyor. Sonuç: askıda, kalır (ADR 0008).
  Açık soru kapandı.
- `baglayicilar` `test:tarayici` yalnız `yazma.tarayici.test.ts`'i (4 test) seçiyor; CI `ci.yml:80` çalıştırıyor;
  `pnpm test` dışarıda bırakıyor (94).
- `exports`: son değişikliklerde yeni alt yol yok; `bologna-ayristir` alt yolu ve `GOMULU` haritası uyumlu.
- Bırakılmış `skip`/`only`: yeni yok.

## Doğrulama

- Taban (değişiklikten önce, sırayla): `olcme` 37, `cekirdek` 128, `cerceveler` 93, `baglayicilar` 94, `belge` 57, `yz` 163; hepsi geçti.
- Sonra: `cekirdek` 128/128, `baglayicilar` 94/94, `servis` 488/488; üçünde `typecheck` temiz;
  `npx biome check packages/cekirdek packages/baglayicilar/src/bologna-proliz/ayristir.ts packages/servis/test/yardimci.ts`
  hata yok (2 bilgi, önceden vardı).
- `servis.test.ts` tek başına 4 koşu: ilk koşuda aynı anda başka ajanların testleri çalışırken aynı dosyadaki iki *başka*
  test (`servis.test.ts:251` "yurt dışı izni…", `:265` "web araması ayarı…") 30 sn zaman aşımına düştü; sonraki üç koşu ve paket koşusu temiz.
  Bu, yük altında `testTimeout: 30_000`'in yetmemesi; ayrı bir kararsızlık sınıfı, sıralama hatası değil.
- Süre ölçümleri ve UUID v7 olasılığı geçici betiklerle (karalama klasörü), depoya girmedi.
