// Konsey 3 madde 11: menü satırının kendisi o satıra gitmeli; "çıktı" ile hesap/oran/sağlan birlikte 3. odaktır.
import { describe, expect, it } from "vitest";
import { AKREDIT_ODAKLARI, niyetCoz } from "../src/promptlar.ts";

describe("niyetCoz menü satırı ve çıktı hesabı", () => {
  it("her menü satırının adı kendi numarasını döndürür", () => {
    for (const { no, ad } of AKREDIT_ODAKLARI) expect(niyetCoz(ad), ad).toBe(no);
  });
  it("menü satırı numarasıyla ve küçük harfle de eşleşir", () => {
    for (const { no, ad } of AKREDIT_ODAKLARI) expect(niyetCoz(`${no}) ${ad.toLocaleLowerCase("tr")}`)).toBe(no);
  });
  it("'Öz değerlendirme raporumun dilini denetle' 5 döndürür", () => {
    expect(niyetCoz("Öz değerlendirme raporumun dilini denetle")).toBe("5");
  });
  it("'ders çıktılarını hesapla' 3 döndürür", () => {
    expect(niyetCoz("ders çıktılarını hesapla")).toBe("3");
    expect(niyetCoz("öğrenme çıktılarının sağlanma oranı")).toBe("3");
  });
  it("çıktı yazma isteği 2'de kalır", () => {
    expect(niyetCoz("ders çıktılarını yaz")).toBe("2");
  });
});
