import { beforeEach, describe, expect, it } from "vitest";
import {
  pesinOnayBelirteciUret,
  pesinOnayBelleginiSifirla,
  pesinOnayDenetle,
  pesinOnayDurdur,
  supheliMetinGoruldu,
} from "../src/pesin-onay.ts";

// Konsey 3 madde 7: iptal, sayaç ve şüpheli bayrağı bellektedir; imza anahtarı kalıcıdır. Belirteç imzasına süreç
// başına rastgele değer girer; yeniden başlatma (pesinOnayBelleginiSifirla ile taklit) eski belirteçleri geçersiz kılar.
const t = new Date("2026-12-30T10:00:00Z");
beforeEach(() => pesinOnayBelleginiSifirla());

describe("peşin onay yeniden başlatmadan sonra", () => {
  it("Durdur sonrası yeniden başlatma iptali kaldırmaz", () => {
    const { belirtec } = pesinOnayBelirteciUret(t);
    expect(pesinOnayDurdur(belirtec, t)).toBe(true);
    pesinOnayBelleginiSifirla();
    expect(pesinOnayDenetle(belirtec, new Date(t.getTime() + 60_000)).durum).toBe("gecersiz");
  });
  it("şüpheli metin sonrası yeniden başlatma eski belirteci açmaz", () => {
    const { belirtec } = pesinOnayBelirteciUret(t);
    supheliMetinGoruldu(t);
    pesinOnayBelleginiSifirla();
    expect(pesinOnayDenetle(belirtec, t).durum).not.toBe("gecerli");
  });
  it("aynı süreçte belirteç geçerli kalır", () => {
    const { belirtec } = pesinOnayBelirteciUret(t);
    expect(pesinOnayDenetle(belirtec, t).durum).toBe("gecerli");
  });
});
