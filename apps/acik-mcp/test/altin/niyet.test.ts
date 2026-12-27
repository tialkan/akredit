import { describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../../src/index.ts";
import { niyetCoz } from "../../src/promptlar.ts";

/**
 * Niyet çözümü için altın küme (konsey 2026-12, madde 3).
 * Beklenen odak elle etiketlendi: 1 Bologna, 2 öğrenme çıktısı, 3 ÇK/PÇ hesabı,
 * 4 ölçüt rehberi, 5 dil denetimi, 6 araç listesi, null menü.
 * "(canlı)" işaretli cümleler konsey uzmanlarının canlıda ya da yerelde sınadığı cümlelerdir.
 * Etiketleri yalnız bir kişi koydu; ikinci etiketleyici henüz yok (konsey ölçütü açık).
 */
const KUME: [string, string | null][] = [
  // Menüden sonra tek numara ya da yazıyla sayı (canlı: "3", "6", "üç")
  ["1", "1"],
  ["2", "2"],
  ["3", "3"],
  ["4", "4"],
  ["5", "5"],
  ["6", "6"],
  [" 3 ", "3"],
  ["3)", "3"],
  ["üç", "3"],
  ["Bir", "1"],
  ["iki", "2"],
  ["dört", "4"],
  ["beş", "5"],
  ["altı", "6"],
  ["0", null],
  ["7", null],
  ["13", null],
  // Menüye dönüş
  ["vazgeç", null],
  ["iptal", null],
  ["geri", null],
  ["menüye dön", null],
  ["bologna değil, vazgeç", null],
  // Denetim bulgusu: "geri bildirim" ve uzun cümlede geçen "menü" menüye götürmez
  ["geri bildirim anketini değerlendir", null],
  ["ders paketimi doldur, menüdeki adımları atla", "1"],
  // Soru ya da belirsiz (canlı: "kaydettim mi?", "hepsini yap ve kaydet")
  ["kaydettim mi?", null],
  ["akredit", null],
  ["merhaba", null],
  ["hepsini yap ve kaydet", null],
  ["sen hallet hepsini kaydet", null],
  // Odak 1: Bologna (canlı: "akreditasyon için bologna paketimi doldur", "ders paketi excel")
  ["akredit ders paketimi doldur", "1"],
  ["akreditasyon için bologna paketimi doldur", "1"],
  ["ders paketi excel", "1"],
  ["MÜDEK için bologna sayfamı tamamla", "1"],
  ["akts iş yükünü hesapla", "1"],
  // Denetim bulgusu: tek terimli AKTS/iş yükü + "hesapla" 3'e kaymamalı
  ["AKTS hesapla", "1"],
  ["AKTS'yi hesapla", "1"],
  ["iş yükünü hesapla", "1"],
  ["OBS'deki derslerimin eksiklerini bul", "1"],
  ["ders izlencemi hazırla", "1"],
  ["syllabus", "1"],
  ["ders tanıtım formu", "1"],
  ["haftalık konuları yaz", "1"],
  ["akredit ders paketlerimi hepsini yap ve kaydet", "1"],
  // Odak 2: öğrenme çıktısı (canlı: "MÜDEK için ders çıktılarımı yaz", "bologna'da ÇK'ları düzelt", "öğrenme çıktılarımı PÇ ile eşleştir")
  ["MÜDEK için ders çıktılarımı yaz", "2"],
  ["bologna'da ÇK'ları düzelt", "2"],
  ["öğrenme çıktılarımı PÇ ile eşleştir", "2"],
  ["öğrenme çıktısı yaz", "2"],
  ["ders çıktılarını bloom'a göre iyileştir", "2"],
  ["ÇK yaz", "2"],
  // Odak 3: ÇK/PÇ hesabı
  ["ÇK PÇ hesabı", "3"],
  ["ÇK hesapla", "3"],
  ["pç sağlanma düzeyi", "3"],
  ["not tablomu yükleyeceğim", "3"],
  ["sınav notlarından çıktı hesabı", "3"],
  ["MÜDEK için PÇ hesapla", "3"],
  ["program çıktılarının sağlanma düzeyini hesapla", "3"],
  // Odak 4: ölçüt rehberi (canlı: "öz değerlendirme raporu yazacağım", "KİDR", "kalite güvencesi")
  ["MÜDEK ölçütleri", "4"],
  ["YÖKAK ölçütü B.1", "4"],
  ["öz değerlendirme raporu yazacağım", "4"],
  ["KİDR", "4"],
  ["ÖDR iskeleti", "4"],
  ["kalite güvencesi", "4"],
  ["FEDEK için hangi kanıtlar gerekir", "4"],
  // Odak 5: dil denetimi
  ["raporumun dil denetimini yap, hepsini düzelt", "5"],
  ["öz değerlendirme metninin dil denetimi", "5"],
  ["yazım hatalarına bak", "5"],
  ["metnimi denetle", "5"],
  // Tek başına genel bağlam sözcüğü: hafif kalır, ama rakip yoksa yine o odak
  ["akreditasyon", "4"],
  ["ÇK", "3"],
];

const calistir = (ad: string, girdi: unknown) => {
  const a = ACIK_ARACLAR.find((x) => x.ad === ad);
  if (!a) throw new Error(ad);
  return aracCalistir(a, girdi, { simdi: () => new Date("2026-12-27T10:00:00Z") });
};

describe("niyet altın kümesi", () => {
  it("en az 60 etiketli cümle var", () => {
    expect(KUME.length).toBeGreaterThanOrEqual(60);
  });

  it.each(KUME)("%j → %j", (cumle, beklenen) => {
    expect(niyetCoz(cumle)).toBe(beklenen);
  });

  it("menüden sonra yazılan numara aynı menüyü yeniden getirmez (döngü yok)", () => {
    const r = calistir("akredit_basla", { kullaniciMesaji: "3" });
    // biome-ignore lint/suspicious/noExplicitAny: test erişimi
    expect((r.veri.sonuc as any).odak.no).toBe("3");
    // Konsey 4: odak 3 hocadan not tablosu bekler; bayrak bilerek true oldu (menü değil, tablo isteği).
    // biome-ignore lint/suspicious/noExplicitAny: test erişimi
    expect((r.veri.sonuc as any).menu).toBeUndefined();
    expect(r.veri.hocayaSimdiSor).toBe(true);
  });

  it("6 seçilince araçların hoca diliyle kısa listesi döner, araç adı görünmez", () => {
    for (const girdi of [{ kullaniciMesaji: "6" }, { odak: "6" }]) {
      const r = calistir("akredit_basla", girdi);
      // biome-ignore lint/suspicious/noExplicitAny: test erişimi
      const s = r.veri.sonuc as any;
      expect(s.odak.no).toBe("6");
      expect(s.hocayaGoster).toContain("1)");
      expect(s.hocayaGoster).not.toMatch(/_/u);
      expect(s.hocayaGoster).toContain("0) Menüye dön");
      // Listeden seçim hocadan gelir.
      expect(r.veri.hocayaSimdiSor).toBe(true);
    }
  });

  it("menü yanıtı numara gelince odak=numara ile çağırmayı söyler; kurallar 0) Menüye dön seçeneğini ister", () => {
    const r = calistir("akredit_basla", {});
    expect(r.veri.sonrakiAdim).toContain("odak=numara");
    // biome-ignore lint/suspicious/noExplicitAny: test erişimi
    expect((r.veri.sonuc as any).kisaKurallar.join("\n")).toContain("0) Menüye dön");
  });

  it("her akışın metni sunucu tarafında 0) Menüye dön seçeneğini taşır", () => {
    for (const odak of ["1", "2", "3", "4", "5"]) {
      // biome-ignore lint/suspicious/noExplicitAny: test erişimi
      const s = calistir("akredit_basla", { odak }).veri.sonuc as any;
      expect(s.akis).toContain("0) Menüye dön");
    }
  });
});
