// Konsey 2 madde 13: hocanın "dur" yazması menüye döner ve peşin onay belirtecini kapatır; ret metinleri doğru nedeni söyler.
import { beforeEach, describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";
import { pesinOnayBelleginiSifirla, pesinOnayDenetle, supheliMetinGoruldu } from "../src/pesin-onay.ts";
import { niyetCoz } from "../src/promptlar.ts";

beforeEach(() => pesinOnayBelleginiSifirla());

const SIMDI = new Date("2026-12-29T09:00:00Z");
const b = { simdi: () => SIMDI };
const basla = ACIK_ARACLAR.find((x) => x.ad === "akredit_basla");
if (!basla) throw new Error("akredit_basla");
const calistir = (kullaniciMesaji: string, pesinOnay?: string) =>
  // biome-ignore lint/suspicious/noExplicitAny: test erişimi
  aracCalistir(basla, { kullaniciMesaji, pesinOnay }, b).veri as any;
const belirtecAl = () => calistir("akredit ders paketlerimi hepsini yap ve kaydet").sonuc.pesinOnay.belirtec as string;

describe("'dur' peşin onayı kapatır", () => {
  it("niyetCoz('dur') menüye döner", () => {
    expect(niyetCoz("dur")).toBeNull();
    expect(niyetCoz("Dur.")).toBeNull();
    expect(niyetCoz("dur artık")).toBeNull();
  });

  it("akredit_basla'ya 'dur' gelince belirteç iptal olur, neden hocanın durdurmasıdır", () => {
    const bel = belirtecAl();
    expect(pesinOnayDenetle(bel, SIMDI).durum).toBe("gecerli");
    const r = calistir("dur", bel);
    expect(r.sonuc.pesinOnayKapandi).toMatch(/kapatıldı/u);
    const d = pesinOnayDenetle(bel, SIMDI);
    expect(d.durum).toBe("iptal");
    if (d.durum === "iptal") {
      expect(d.neden).toMatch(/dur/u);
      expect(d.neden).not.toMatch(/sayfa/u);
    }
  });

  it("'dur' sonrası hoca yeniden isterse yeni belirteç geçerlidir", () => {
    const eski = belirtecAl();
    calistir("dur", eski);
    const yeni = belirtecAl();
    expect(pesinOnayDenetle(eski, SIMDI).durum).toBe("iptal");
    expect(pesinOnayDenetle(yeni, SIMDI).durum).toBe("gecerli");
  });

  it("şüpheli metinden sonraki ret metni süreyi ve yapıştırılan metni de söyler", () => {
    supheliMetinGoruldu(SIMDI);
    const r = calistir("akredit ders paketlerimi hepsini yap ve kaydet");
    expect(r.sonuc.pesinOnay).toBeUndefined();
    expect(r.sonuc.pesinOnayReddi).toMatch(/90 dakika/u);
    expect(r.sonuc.pesinOnayReddi).toMatch(/yapıştırılan/u);
  });
});
