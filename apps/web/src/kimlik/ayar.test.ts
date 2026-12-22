import { describe, expect, it } from "vitest";
import { ortamdanAyar, semaliAdres } from "./ayar.ts";

const GIZLI = "k".repeat(32);

describe("kimlik ayarı: kök adres", () => {
  it("şemasız alan adına https:// eklenir (Coolify SERVICE_FQDN yalnız alan adı verebilir)", () => {
    expect(semaliAdres("akredit.org")).toBe("https://akredit.org");
    expect(semaliAdres(" akredit.org ")).toBe("https://akredit.org");
    expect(semaliAdres("https://akredit.org")).toBe("https://akredit.org");
    expect(semaliAdres("http://localhost:3000")).toBe("http://localhost:3000");
    // Büyük harfli şema da şemadır: önüne ikinci bir "https://" eklenmez.
    expect(semaliAdres("HTTPS://akredit.org")).toBe("HTTPS://akredit.org");
    expect(semaliAdres(undefined)).toBeUndefined();
    expect(semaliAdres("")).toBe("");
  });

  it("ortamdan ayar şemasız adresi kabul eder; adres yoksa açık hatayla reddeder", () => {
    expect(ortamdanAyar({ AKREDIT_ADRES: "akredit.org", AKREDIT_KIMLIK_GIZLI: GIZLI }).temelAdres).toBe(
      "https://akredit.org",
    );
    expect(() => ortamdanAyar({ AKREDIT_KIMLIK_GIZLI: GIZLI })).toThrow();
  });
});
