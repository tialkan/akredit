// Kurucu isteği (06.11.2026): hoca seçenekleri yalnız numarayla seçer; Bologna'da tarayıcı varsa ilk iş OBS açılır.
// Codex denemesinde asistan "akredit"i arama terimi sanıp menüyü göstermedi; talimat bunu açıkça yasaklar.
import { describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";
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

// Konsey 2 madde 6: menüde 6 seçilince gelen araç listesi 1-11 numaralıdır; odak yalnız 1-6 alır. Listeden gelen
// numara odak sanılmamalı: "6 sonra 3" iş yükü aracına (ÇK/PÇ akışına değil), "6 sonra 10" kaynakçaya gitmeli.
describe("araç listesi numaraları menüyle çakışmaz", () => {
  const basla = ACIK_ARACLAR.find((x) => x.ad === "akredit_basla");
  if (!basla) throw new Error("akredit_basla yok");
  const cagir = (girdi: Record<string, string>) => {
    const r = aracCalistir(basla, girdi, { simdi: () => new Date("2026-12-29T09:00:00Z") });
    // biome-ignore lint/suspicious/noExplicitAny: test erişimi
    return r.veri as any;
  };

  it("liste yanıtı seçimin arac=numara ile, odak ile değil, gönderileceğini söyler", () => {
    const v = cagir({ odak: "6" });
    expect(v.sonrakiAdim).toContain("arac=numara");
    expect(v.sonrakiAdim).toContain("odak ile değil");
  });

  it("6 sonra 3: iş yükü aracı gelir, ÇK/PÇ akışı gelmez", () => {
    const v = cagir({ arac: "3" });
    expect(v.sonuc.arac).toEqual({
      no: "3",
      ad: "Haftalık iş yükü ve kredi önerisi (AKTS)",
      araclar: ["is_yuku_oner"],
    });
    expect(v.sonuc.odak).toBeUndefined();
    expect(v.sonuc.akis).toBeUndefined();
    expect(JSON.stringify(v)).not.toContain("ck_pc_hesapla");
  });

  it("6 sonra 10: kaynakça araçları gelir (odak 1-6 dışı numara reddedilmez)", () => {
    const v = cagir({ arac: "10" });
    expect(v.hata).toBeUndefined();
    expect(v.sonuc.arac.araclar).toEqual(["kaynak_dogrula", "kaynak_bicimle"]);
  });

  it("liste dışı araç numarası reddedilir", () => {
    expect(cagir({ arac: "12" }).hata).toBeDefined();
  });
});
