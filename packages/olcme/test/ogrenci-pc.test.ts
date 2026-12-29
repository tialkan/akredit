// Konsey 11: ders içinde öğrenci düzeyinde PÇ ve eşiği geçen oran, oran hedefi, araç ağırlığı, küçük grupta gizleme.
// Takma adlar ve puanlar uydurmadır.

import type { DersOlcmeVerisi, MatrisDegeri } from "@akredit/cekirdek";
import { describe, expect, it } from "vitest";
import { dersiOlc, HESAP_SURUMU, kucukGrupGizle, programPcHesapla } from "../src/index.ts";

const p = (puan: 1 | 2 | 3 | 4 | 5): MatrisDegeri => ({ tur: "puan", puan });

/** Tek araç, her ÇK için tam puanı 100 olan bir soru. puanlar: öğrenci → ÇK sırasıyla puanlar. */
function veri(ckler: string[], puanlar: Record<string, number[]>): DersOlcmeVerisi {
  return {
    dersKodu: "UC201",
    donem: "2026-2027 Güz",
    ciktilar: ckler.map((kod) => ({ kod })),
    araclar: [
      {
        id: "F",
        tur: "yariyil_sonu",
        ad: "Final",
        agirlik: 100,
        sorular: ckler.map((ck, i) => ({ no: `S${i + 1}`, tamPuan: 100, eslemeler: [{ ciktiKod: ck, agirlik: 1 }] })),
      },
    ],
    puanlar: Object.entries(puanlar).flatMap(([ogrenci, x]) =>
      x.map((puan, i) => ({ ogrenci, aracId: "F", soruNo: `S${i + 1}`, puan })),
    ),
  };
}

describe("öğrenci düzeyinde PÇ ve eşiği geçen oran", () => {
  // Matris: ÇK1 → PÇ1 katkı 3, ÇK2 → PÇ1 katkı 1. Öğrenci PÇ = (3·ÇK1 + 1·ÇK2)/4.
  //   o1: (3·50 + 50)/4 = 50   o2: (3·60 + 68)/4 = 248/4 = 62   o3: (3·70 + 70)/4 = 70   o4: (3·80 + 80)/4 = 80
  // Eşik 60: 62, 70, 80 geçer, 50 geçmez → 3/4.
  const s = dersiOlc(veri(["CK1", "CK2"], { o1: [50, 50], o2: [60, 68], o3: [70, 70], o4: [80, 80] }), {
    esik: 60,
    matris: { CK1: { PC1: p(3) }, CK2: { PC1: p(1) } },
  });
  const pc1 = s.pcSaglanmasi[0];

  it("oran 3/4; pay ve payda ayrı", () => {
    expect(pc1?.esikGecenSayisi).toBe(3);
    expect(pc1?.olculenOgrenciSayisi).toBe(4);
    expect(pc1?.esikGecenOrani).toBe(0.75);
  });

  it("PÇ değeri (ÇK ortalamalarından) değişmedi", () => {
    // ÇK1 ort (50+60+70+80)/4 = 65, ÇK2 ort (50+68+70+80)/4 = 67 → (3·65 + 67)/4 = 65,5
    expect(pc1?.deger).toBeCloseTo(65.5, 10);
  });

  it("öğrenci takma adı PÇ sonucunda yok (hesap bellekte kalır)", () => {
    expect(JSON.stringify(s.pcSaglanmasi)).not.toMatch(/o[1-4]/u);
  });
});

describe("oran hedefi", () => {
  // 20 öğrenci: 9 kişi 40, 11 kişi 80. Ortalama (9·40 + 11·80)/20 = (360 + 880)/20 = 62 (eşik 60'ın üstünde).
  // Eşik altı 9/20 = %45; geçen 11/20 = %55. Oran hedefi %70 → karşılanmadı.
  const puanlar: Record<string, number[]> = {};
  for (let i = 1; i <= 20; i++) puanlar[`o${String(i).padStart(2, "0")}`] = [i <= 9 ? 40 : 80];
  const s = dersiOlc(veri(["CK1"], puanlar), { esik: 60, oranHedefi: 70, matris: { CK1: { PC1: p(3) } } });

  it("ortalaması eşiği geçen ÇK'da oran hedefi karşılanmadı", () => {
    const c = s.ckBasarilari[0];
    expect(c?.ortalama).toBeCloseTo(62, 10);
    expect(c?.esikGecenSayisi).toBe(11);
    expect(c?.esikGecenOrani).toBeCloseTo(0.55, 10);
    expect(c?.oranHedefiKarsilandi).toBe(false);
    expect(s.pcSaglanmasi[0]?.oranHedefiKarsilandi).toBe(false);
    expect(s.bulgular.map((b) => `${b.kural}:${b.konu}`)).toContain("ck-oran-hedefi-alti:CK1");
  });

  it("oran hedefi verilmezse alan yok", () => {
    const t = dersiOlc(veri(["CK1"], puanlar), { esik: 60 });
    expect(t.ckBasarilari[0]).not.toHaveProperty("oranHedefiKarsilandi");
  });
});

describe("araç ağırlığı (psikometri örneği)", () => {
  // Kısa sınav %30 (tam 10, alınan 10), final %70 (tam 100, alınan 40); ikisi de ÇK1'e eşli.
  //   aracAgirligiKullan=false: (10 + 40)/(10 + 100) = 50/110 = 45,45
  //   aracAgirligiKullan=true:  (30·10/10 + 70·40/100)/(30 + 70) = (30 + 28)/100 = 58,0 (ders notuyla aynı biçim)
  const v: DersOlcmeVerisi = {
    dersKodu: "PS101",
    donem: "2026-2027 Güz",
    ciktilar: [{ kod: "CK1" }],
    araclar: [
      {
        id: "K",
        tur: "kisa_sinav",
        ad: "",
        agirlik: 30,
        sorular: [{ no: "1", tamPuan: 10, eslemeler: [{ ciktiKod: "CK1", agirlik: 1 }] }],
      },
      {
        id: "F",
        tur: "yariyil_sonu",
        ad: "",
        agirlik: 70,
        sorular: [{ no: "1", tamPuan: 100, eslemeler: [{ ciktiKod: "CK1", agirlik: 1 }] }],
      },
    ],
    puanlar: [
      { ogrenci: "o1", aracId: "K", soruNo: "1", puan: 10 },
      { ogrenci: "o1", aracId: "F", soruNo: "1", puan: 40 },
    ],
  };

  it("false ile 45,5; true ile 58,0", () => {
    expect(dersiOlc(v).ckBasarilari[0]?.ortalama).toBeCloseTo(500 / 11, 10);
    const t = dersiOlc(v, { aracAgirligiKullan: true });
    expect(t.ckBasarilari[0]?.ortalama).toBeCloseTo(58, 10);
    expect(t.notIstatistikleri.ortalama).toBeCloseTo(58, 10);
    expect(t.aracAgirligiKullan).toBe(true);
  });

  it("hesap sürümü artırıldı (araç ağırlıklı formül değişti)", () => {
    // olcme-1.3.0 (konsey 12): program katkı ağırlığı ortalama hücre oldu; ders hesabı değişmedi.
    // olcme-1.4.0 (konsey2 15): ders içi PÇ değeri ölçülen öğrencilerin PÇ ortalaması oldu.
    expect(HESAP_SURUMU).toBe("olcme-1.4.0");
  });
});

describe("küçük grupta gizleme", () => {
  it("n=4: dağılım alanları null, not yazılır", () => {
    const s = dersiOlc(veri(["CK1"], { a: [50], b: [62], c: [70], d: [80] }), { matris: { CK1: { PC1: p(2) } } });
    const g = kucukGrupGizle(s);
    expect(g.notIstatistikleri.ceyrek1).toBeNull();
    expect(g.notIstatistikleri.ceyrek3).toBeNull();
    expect(g.notIstatistikleri.enKucuk).toBeNull();
    expect(g.notIstatistikleri.enBuyuk).toBeNull();
    expect(g.gizlilikNotu).toBe("Küçük grup: gizlilik için gösterilmedi.");
    // PÇ 4 öğrencide ölçüldü (n<5): değer ve oran gizli (konsey2 4).
    expect(g.pcSaglanmasi[0]).toMatchObject({ deger: null, esikGecenOrani: null, esikGecenSayisi: null });
  });

  it("n<10: oranlar 5 puana yuvarlanır", () => {
    // 7 öğrenciden 4'ü 60 ve üstü: 4/7 = %57,14 → en yakın 5'in katı %55.
    const s = dersiOlc(veri(["CK1"], { a: [10], b: [20], c: [30], d: [60], e: [70], f: [80], g: [90] }));
    const g = kucukGrupGizle(s);
    expect(s.ckBasarilari[0]?.esikGecenOrani).toBeCloseTo(4 / 7, 10);
    expect(g.ckBasarilari[0]?.esikGecenOrani).toBeCloseTo(0.55, 10);
    expect(g.notIstatistikleri.gecmeOrani).toBeCloseTo(0.55, 10);
    expect(g.notIstatistikleri.ceyrek1).not.toBeNull();
    expect(g.gizlilikNotu).toBeUndefined();
  });

  it("n≥10: oran yuvarlanmaz", () => {
    // 11 öğrenciden 4'ü 60 ve üstü: 4/11 = 0,3636...
    const puanlar: Record<string, number[]> = {};
    for (let i = 1; i <= 11; i++) puanlar[`o${String(i).padStart(2, "0")}`] = [i <= 4 ? 70 : 30];
    const g = kucukGrupGizle(dersiOlc(veri(["CK1"], puanlar)));
    expect(g.ckBasarilari[0]?.esikGecenOrani).toBeCloseTo(4 / 11, 10);
    expect(g.ckBasarilari[0]?.esikGecenSayisi).toBe(4);
  });

  it("n<10: oranın payı gösterilmez (pay/n kesin oranı verirdi)", () => {
    // 7 öğrenciden 4'ü geçer: oran 0,55 gösterilir; 4 yanında kalsaydı 4/7 yeniden hesaplanırdı.
    const s = dersiOlc(veri(["CK1"], { a: [10], b: [20], c: [30], d: [60], e: [70], f: [80], g: [90] }), {
      matris: { CK1: { P1: p(3) } },
    });
    const g = kucukGrupGizle(s);
    expect(s.ckBasarilari[0]?.esikGecenSayisi).toBe(4);
    expect(g.ckBasarilari[0]?.esikGecenSayisi).toBeNull();
    expect(g.pcSaglanmasi[0]?.esikGecenSayisi).toBeNull();
    expect(g.pcSaglanmasi[0]?.esikGecenOrani).toBeCloseTo(0.55, 10);
  });

  it("her oran kendi n'ine bakar: derste 20 öğrenci, ÇK yalnız 3 öğrencide", () => {
    // 20 öğrenci; ham sonucu elle kurup CK1'i 3 öğrencide ölçülmüş yapıyoruz (2'si geçmiş: 2/3).
    const puanlar: Record<string, number[]> = {};
    for (let i = 1; i <= 20; i++) puanlar[`o${String(i).padStart(2, "0")}`] = [70];
    const s = dersiOlc(veri(["CK1"], puanlar));
    const ck = s.ckBasarilari[0];
    if (!ck) throw new Error("ÇK yok");
    const ham = { ...s, ckBasarilari: [{ ...ck, n: 3, esikGecenSayisi: 2, esikGecenOrani: 2 / 3 }] };
    const g = kucukGrupGizle(ham);
    // n=3 < 5: oran (2/3), ortalama, ortanca, sapma gizli (konsey3 5: PÇ'deki kural).
    expect(g.ckBasarilari[0]?.esikGecenOrani).toBeNull();
    expect(g.ckBasarilari[0]?.esikGecenSayisi).toBeNull();
    expect(g.ckBasarilari[0]).toMatchObject({ ortalama: null, ortanca: null, standartSapma: null });
    expect(g.gizlilikNotu).toBe("Küçük grup: gizlilik için gösterilmedi.");
    // Ders n'i 20: not istatistikleri gizlenmez.
    expect(g.notIstatistikleri.ortalama).toBe(70);
    expect(g.notIstatistikleri.ceyrek1).not.toBeNull();
  });

  it("n=1: ÇK ve not ortalaması, ortanca, sapma gizli (ortalama o öğrencinin puanı olurdu)", () => {
    const s = dersiOlc(veri(["CK1"], { a: [73] }));
    expect(s.ckBasarilari[0]?.ortalama).toBe(73);
    const g = kucukGrupGizle(s);
    expect(g.ckBasarilari[0]).toMatchObject({ ortalama: null, ortanca: null, standartSapma: null });
    expect(g.notIstatistikleri).toMatchObject({ ortalama: null, ortanca: null, standartSapma: null });
  });

  it("n=1: ÇK oranı, geçme oranı, harf dağılımı ve histogram gizli (konsey3 5)", () => {
    // Tek öğrenci, puan 73: oran 1 ya da 0 olur, harf ve histogram tek dolu kutuyla o öğrencinin notunu verir.
    const s = dersiOlc(veri(["CK1"], { a: [73] }));
    expect(s.notIstatistikleri.histogram.some((h) => h.sayi === 1)).toBe(true);
    const g = kucukGrupGizle(s);
    expect(g.ckBasarilari[0]?.esikGecenOrani).toBeNull();
    expect(g.notIstatistikleri.gecmeOrani).toBeNull();
    expect(g.notIstatistikleri.harfDagilimi).toBeNull();
    expect(g.notIstatistikleri.histogram).toBeNull();
  });

  it("n=1: PÇ değeri ve oranı gizli (değer o öğrencinin ÇK puanından gelir)", () => {
    // Tek öğrenci, ÇK1 → PÇ1 katkı 3: PÇ değeri = ÇK1 ortalaması = 73, yani öğrencinin kendi puanı.
    const s = dersiOlc(veri(["CK1"], { a: [73] }), { esik: 60, matris: { CK1: { PC1: p(3) } } });
    expect(s.pcSaglanmasi[0]?.deger).toBe(73);
    const g = kucukGrupGizle(s);
    expect(g.pcSaglanmasi[0]).toMatchObject({ deger: null, esikGecenOrani: null, esikGecenSayisi: null });
    expect(g.gizlilikNotu).toBeDefined();
  });

  it("n=5: PÇ değeri gösterilir", () => {
    const s = dersiOlc(veri(["CK1"], { a: [50], b: [60], c: [70], d: [80], e: [90] }), {
      esik: 60,
      matris: { CK1: { PC1: p(3) } },
    });
    const g = kucukGrupGizle(s);
    // (50+60+70+80+90)/5 = 70
    expect(g.pcSaglanmasi[0]?.deger).toBe(70);
    expect(g.pcSaglanmasi[0]?.esikGecenOrani).not.toBeNull();
  });
});

describe("program oranı pay ve paydalar toplanarak", () => {
  it("Σpay/Σpayda; oranı olmayan ders paydaya 0 olarak girmez", () => {
    // A: 3/4, B: 1/6 → (3 + 1)/(4 + 6) = 0,4 (ortalamaların ortalaması (0,75 + 0,1667)/2 = 0,458 değil).
    const r = programPcHesapla([
      {
        dersKodu: "A",
        ogrenciSayisi: 4,
        pcSaglanmasi: [
          { pcKod: "PC1", deger: 70, katkiToplami: 3, ckSayisi: 1, esikGecenSayisi: 3, olculenOgrenciSayisi: 4 },
        ],
      },
      {
        dersKodu: "B",
        ogrenciSayisi: 6,
        pcSaglanmasi: [
          { pcKod: "PC1", deger: 50, katkiToplami: 3, ckSayisi: 1, esikGecenSayisi: 1, olculenOgrenciSayisi: 6 },
        ],
      },
      { dersKodu: "C", ogrenciSayisi: 9, pcSaglanmasi: [{ pcKod: "PC1", deger: 80, katkiToplami: 3, ckSayisi: 1 }] },
    ]);
    expect(r[0]?.esikGecenSayisi).toBe(4);
    expect(r[0]?.olculenOgrenciSayisi).toBe(10);
    expect(r[0]?.esikGecenOrani).toBeCloseTo(0.4, 10);
    expect(r[0]?.oranDersSayisi).toBe(2);
    expect(r[0]?.dersSayisi).toBe(3);
  });
});
