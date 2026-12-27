// Konsey 2026-12 madde 16: program ölçütleri için kanıt kontrol listesi resmî belgeden çıkarılır.
// Her resmî madde belge kimliği (dosya + SHA-256) ve sayfayla gelir, özet kaynaklar.json ile eşleşir ve
// metin o sayfada birebir geçer. Sayfası olmayan madde DOĞRULANMADI durumundadır.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { metinCikar } from "@akredit/belge";
import { beforeAll, describe, expect, it } from "vitest";
import {
  DERS_DOSYASI_LISTESI,
  DOGRULANMADI,
  KANIT_LISTESI,
  type KanitMaddesi,
  kanitListesi,
  normalize,
  PROGRAM_CERCEVELERI,
  tumOlcutler,
} from "../src/index.ts";

const KOK = new URL("../../../kaynaklar/resmi/", import.meta.url);
const KAYIT = JSON.parse(readFileSync(new URL("kaynaklar.json", KOK), "utf8")) as { dosya?: string; sha256?: string }[];
const sayfalar = new Map<string, string[]>();
const HEPSI: KanitMaddesi[] = [...KANIT_LISTESI, ...DERS_DOSYASI_LISTESI];

beforeAll(async () => {
  for (const d of new Set(HEPSI.flatMap((m) => (m.kaynak ? [m.kaynak.dosya] : [])))) {
    const veri = new Uint8Array(readFileSync(new URL(d, KOK)));
    const m = await metinCikar(veri);
    const dizi: string[] = [];
    for (const b of m.bolumler) dizi[(b.capa.sayfa ?? 1) - 1] = normalize(b.metin);
    sayfalar.set(d, dizi);
  }
}, 120_000);

describe("kanıt kontrol listesi", () => {
  it("her resmî madde belge, sayfa ve kaynaklar.json özetiyle gelir; metin o sayfada geçer", () => {
    const resmi = HEPSI.filter((m) => m.durum === "resmi");
    expect(resmi.length).toBeGreaterThan(10);
    for (const m of resmi) {
      const k = m.kaynak;
      expect(k, m.ad).not.toBeNull();
      if (!k) continue;
      expect(k.sayfa, m.ad).toBeGreaterThan(0);
      const kayit = KAYIT.find((x) => x.dosya === k.dosya);
      expect(kayit?.sha256, m.ad).toBe(k.sha256);
      const veri = readFileSync(new URL(k.dosya, KOK));
      expect(createHash("sha256").update(veri).digest("hex")).toBe(k.sha256);
      expect(sayfalar.get(k.dosya)?.[k.sayfa - 1] ?? "", m.ad).toContain(normalize(m.metin));
    }
  });

  it("sayfası olmayan madde DOĞRULANMADI durumundadır", () => {
    for (const m of HEPSI)
      if (!m.kaynak) {
        expect(m.durum, m.ad).toBe("dogrulanmadi");
        expect(m.metin, m.ad).toBe(DOGRULANMADI);
      }
    // Belgede bulunamayan iki ders dosyası maddesi uydurulmaz (yüksek-orta-düşük kâğıt, imzalı ÇK kaydı).
    expect(DERS_DOSYASI_LISTESI.filter((m) => m.durum === "dogrulanmadi").length).toBe(2);
  });

  it("her madde var olan bir ölçüte bağlıdır", () => {
    for (const m of KANIT_LISTESI) {
      const c = PROGRAM_CERCEVELERI.find((x) => x.kod === m.cerceveKod);
      expect(c, m.cerceveKod).toBeDefined();
      expect(
        tumOlcutler(c?.olcutler ?? []).some((o) => o.kod === m.olcutKod),
        `${m.cerceveKod} ${m.olcutKod}`,
      ).toBe(true);
    }
  });

  it("MÜDEK lisans 3.2 boş olmayan bir liste döner, ders dosyası örnek kâğıt seçimine bağlıdır", () => {
    expect(kanitListesi("mudek-lisans", "3.2").length).toBeGreaterThan(0);
    expect(kanitListesi("mudek-lisans", "9.9")).toEqual([]);
    expect(DERS_DOSYASI_LISTESI.some((m) => m.akreditAlani === "ornekKagitlar")).toBe(true);
    expect(DERS_DOSYASI_LISTESI.some((m) => m.akreditAlani === "programKaydi")).toBe(true);
  });
});
