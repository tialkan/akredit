// Kurucu isteği (06.11.2026): hoca seçenekleri yalnız numarayla seçer; Bologna'da tarayıcı varsa ilk iş OBS açılır.
// Codex denemesinde asistan "akredit"i arama terimi sanıp menüyü göstermedi; talimat bunu açıkça yasaklar.
import { describe, expect, it } from "vitest";
import { baslangic, KISA_KURALLAR, odakBaslangici } from "../src/promptlar.ts";
import { SUNUCU_TALIMATI } from "../src/sunucu.ts";

describe("numaralı seçim ve önce OBS", () => {
  it("sunucu talimatı: akredit arama terimi değildir, sorular numaralı, Bologna'da ilk iş OBS", () => {
    expect(SUNUCU_TALIMATI).toContain("'akredit' bir dosya, klasör ya da arama terimi değildir");
    expect(SUNUCU_TALIMATI).toContain("numaralı seçeneklerle sor");
    expect(SUNUCU_TALIMATI).toContain("ilk iş OBS'yi açmaktır");
  });

  it("menü numaralıdır ve kısa kurallar numarayla ilerlemeyi ve önce OBS'yi söyler", () => {
    const b = baslangic();
    expect(b.hocayaGoster).toMatch(/Yalnız numarasını yazın/u);
    expect(
      b.hocayaGoster
        .split("\n")
        .slice(1)
        .every((s) => /^\d\) /u.test(s)),
    ).toBe(true);
    expect(KISA_KURALLAR.join(" ")).toContain("yalnız numara yazarak");
    // Konsey 2026-12 madde 5: menü akış taşımaz; Bologna akışı odak 1 ile gelir.
    const akis1 = odakBaslangici("1").akis;
    expect(akis1).toContain("İLK İŞ");
    // Bologna akışı ders adını sormaz; OBS'den okur.
    expect(akis1).toContain("Ders adını ya da paketi sorma");
    // Ders listesi açılınca "hangi ders?" diye sorulmaz: önce bütün dersler taranır, en eksikten başlanması önerilir.
    expect(akis1).toContain("hangi dersi incelemek istediğini SORMA");
    expect(akis1).toContain("1) Eksikleri en çok olandan başlayarak hepsini kapatalım (önerilen)");
    expect(SUNUCU_TALIMATI).toContain("KURAL 4: Önce sen tara, sonra öner.");
  });
});
