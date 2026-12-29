// Konsey 3 madde 8: "dur" komutunun tanıdığı sözcükler genişler; durdurma yalnız istemcinin verdiği belirteci kapatır.
import { beforeEach, describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";
import {
  pesinOnayBelirteciUret,
  pesinOnayBelleginiSifirla,
  pesinOnayDenetle,
  pesinOnayDurdur,
} from "../src/pesin-onay.ts";
import { menuyeDonus, niyetCoz } from "../src/promptlar.ts";

beforeEach(() => pesinOnayBelleginiSifirla());
const SIMDI = new Date("2026-12-30T09:00:00Z");

describe("menuyeDonus yeni sözcükler", () => {
  const sozcukler = [
    "durun",
    "durdurun",
    "bekle",
    "bekleyin",
    "yapma",
    "yapmayın",
    "bırak",
    "bırakın",
    "stop",
    "STOP!",
    "hayır",
    "Hayır.",
    "hayır dur",
  ];
  for (const s of sozcukler)
    it(`'${s}' menüye döner`, () => {
      expect(menuyeDonus(s)).toBe(true);
      expect(niyetCoz(s)).toBeNull();
    });

  it("benzer ama farklı sözcükler dönüş sayılmaz", () => {
    for (const s of ["beklenti", "yapmak istiyorum", "bıraktım", "durum"]) expect(menuyeDonus(s)).toBe(false);
  });
  it("uzun mesajda 'hayır' dönüş sayılmaz", () => {
    expect(menuyeDonus("hayır bologna paketini doldurmak istiyorum")).toBe(false);
  });
});

describe("pesinOnayDurdur yalnız verilen belirteci kapatır", () => {
  it("iki belirteçten birinin iptali öbürünü etkilemez", () => {
    const a = pesinOnayBelirteciUret(SIMDI).belirtec;
    const b = pesinOnayBelirteciUret(SIMDI).belirtec;
    expect(pesinOnayDurdur(a, SIMDI)).toBe(true);
    expect(pesinOnayDenetle(a, SIMDI).durum).toBe("iptal");
    expect(pesinOnayDenetle(b, SIMDI).durum).toBe("gecerli");
  });
  it("belirteç verilmezse hiçbir belirteç kapanmaz", () => {
    const a = pesinOnayBelirteciUret(SIMDI).belirtec;
    expect(pesinOnayDurdur(undefined, SIMDI)).toBe(false);
    expect(pesinOnayDenetle(a, SIMDI).durum).toBe("gecerli");
  });
  it("akredit_basla 'dur' ile yalnız kendi belirtecini kapatır", () => {
    const basla = ACIK_ARACLAR.find((x) => x.ad === "akredit_basla");
    if (!basla) throw new Error("akredit_basla");
    const bg = { simdi: () => SIMDI };
    const al = (): string => {
      // biome-ignore lint/suspicious/noExplicitAny: test erişimi
      const v = aracCalistir(basla, { kullaniciMesaji: "hepsini yap ve kaydet bologna" }, bg).veri as any;
      return v.sonuc.pesinOnay.belirtec;
    };
    const a = al();
    const b = al();
    // biome-ignore lint/suspicious/noExplicitAny: test erişimi
    const r = aracCalistir(basla, { kullaniciMesaji: "durun", pesinOnay: a }, bg).veri as any;
    expect(r.sonuc.pesinOnayKapandi).toMatch(/kapatıldı/u);
    expect(pesinOnayDenetle(a, SIMDI).durum).toBe("iptal");
    expect(pesinOnayDenetle(b, SIMDI).durum).toBe("gecerli");
  });
});
