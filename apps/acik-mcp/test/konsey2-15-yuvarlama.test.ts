// Konsey2 15: gösterim yuvarlaması sıfırdan uzağa, iki yönde simetrik.
import { describe, expect, it } from "vitest";
import { ondalikYuvarla } from "../src/program-pc.ts";

describe("ondalık yuvarlama", () => {
  it("negatif yarım sıfırdan uzağa gider", () => {
    // -2,25 → bir ondalık: yarım, sıfırdan uzağa -2,3 (Math.round -22,5'i -22'ye götürüp -2,2 verirdi).
    expect(ondalikYuvarla(-2.25, 1)).toBe(-2.3);
    expect(ondalikYuvarla(2.25, 1)).toBe(2.3);
  });
  it("72,45 bir ondalıkta 72,5; kayan nokta artığı yönü değiştirmez", () => {
    // 72,45 → 72,5 (yarım, yukarı). 72,45'in ikili gösterimi 72,4499… olabilir; ondalık niyet korunur.
    expect(ondalikYuvarla(72.45, 1)).toBe(72.5);
    expect(ondalikYuvarla(-72.45, 1)).toBe(-72.5);
    // 1,005 iki ondalıkta 1,01 (ikili gösterimde 1,00499…).
    expect(ondalikYuvarla(1.005, 2)).toBe(1.01);
    expect(Object.is(ondalikYuvarla(-0.04, 1), 0)).toBe(true);
  });
});
