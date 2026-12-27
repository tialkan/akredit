// Program düzeyi PÇ sağlanması: derslerin PÇ değerlerinin ağırlıklı ortalaması.

import { sirala } from "./istatistik.ts";
import type { PcSaglanmasi } from "./turler.ts";

export type ProgramAgirligi = "esit" | "akts" | "katki";

export interface ProgramDersGirdisi {
  dersKodu: string;
  /** "akts" ağırlığında zorunlu. */
  akts?: number;
  ogrenciSayisi: number;
  /** Öğrenci düzeyi pay ve payda olmayan (beyanlı, eski kayıtlı) derste bu iki alan yoktur. */
  pcSaglanmasi: (Pick<PcSaglanmasi, "pcKod" | "deger" | "katkiToplami" | "ckSayisi"> &
    Partial<Pick<PcSaglanmasi, "esikGecenSayisi" | "olculenOgrenciSayisi">>)[];
}

export interface ProgramPcSonucu {
  pcKod: string;
  deger: number | null;
  dersSayisi: number;
  /** Katkı veren derslerin öğrenci sayıları toplamı (aynı öğrenci birden çok derste sayılabilir). */
  ogrenciSayisi: number;
  /** Eşiği geçen ders-öğrenci kaydı sayısı (Σ pay); aynı öğrenci her derste ayrı sayılır. */
  esikGecenSayisi: number;
  /** Ölçülen ders-öğrenci kaydı sayısı (Σ payda). */
  olculenOgrenciSayisi: number;
  /** Σ pay / Σ payda; pay ve paydası olan ders yoksa null. */
  esikGecenOrani: number | null;
  /** Orana katılan ders sayısı (pay ve paydası olan). */
  oranDersSayisi: number;
  dersler: { dersKodu: string; deger: number; agirlik: number }[];
}

/**
 * Program PÇ = Σ_ders PÇ_ders · a_ders / Σ a_ders; a: 1 (eşit), AKTS ya da dersin o PÇ'ye ortalama katkı puanı
 * (katkiToplami / ckSayisi; konsey 12: katkı toplamı ÇK sayısıyla büyüdüğü için çok ÇK'lı dersi kayırıyordu).
 */
export function programPcHesapla(
  dersler: readonly ProgramDersGirdisi[],
  secenek: { agirlik: ProgramAgirligi } = { agirlik: "esit" },
): ProgramPcSonucu[] {
  const sirali = [...dersler].sort((a, b) => sirala(a.dersKodu, b.dersKodu));
  const pcler = [...new Set(sirali.flatMap((d) => d.pcSaglanmasi.map((p) => p.pcKod)))].sort(sirala);
  return pcler.map((pc) => {
    const katkilar: ProgramPcSonucu["dersler"] = [];
    let ogrenciSayisi = 0;
    let gecen = 0;
    let olculen = 0;
    let oranDersSayisi = 0;
    for (const d of sirali) {
      const p = d.pcSaglanmasi.find((x) => x.pcKod === pc);
      if (!p || p.deger === null) continue;
      let agirlik: number;
      if (secenek.agirlik === "esit") agirlik = 1;
      else if (secenek.agirlik === "katki") agirlik = p.ckSayisi > 0 ? p.katkiToplami / p.ckSayisi : 0;
      else {
        if (d.akts === undefined || !(d.akts > 0))
          throw new RangeError(`${d.dersKodu} dersinin AKTS değeri yok. AKTS'yi girin ya da eşit ağırlık seçin.`);
        agirlik = d.akts;
      }
      katkilar.push({ dersKodu: d.dersKodu, deger: p.deger, agirlik });
      ogrenciSayisi += d.ogrenciSayisi;
      // Oran pay ve paydalar toplanarak birleşir; pay/paydası olmayan ders 0 sayılmaz, dışarıda kalır.
      if (p.esikGecenSayisi !== undefined && p.olculenOgrenciSayisi !== undefined && p.olculenOgrenciSayisi > 0) {
        gecen += p.esikGecenSayisi;
        olculen += p.olculenOgrenciSayisi;
        oranDersSayisi++;
      }
    }
    const at = katkilar.reduce((t, x) => t + x.agirlik, 0);
    const deger = at > 0 ? katkilar.reduce((t, x) => t + x.deger * x.agirlik, 0) / at : null;
    return {
      pcKod: pc,
      deger,
      dersSayisi: katkilar.length,
      ogrenciSayisi,
      esikGecenSayisi: gecen,
      olculenOgrenciSayisi: olculen,
      esikGecenOrani: olculen > 0 ? gecen / olculen : null,
      oranDersSayisi,
      dersler: katkilar,
    };
  });
}
