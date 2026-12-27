// @akredit/olcme: Ölçme motoru: soru-ÇK eşlemesinden ders öğrenme çıktısı (ÇK) ve program çıktısı (PÇ) sağlanma düzeyleri, not istatistikleri, madde analizi.
// Kapsam ve kabul ölçütleri: plan/ip/IP-06-olcme-motoru.md · Yöntem: docs/olcme-yontemi.md

export const PAKET = "@akredit/olcme";

export { AZ_OGRENCI, dersiOlc, ORNEK_HARF_TABLOSU } from "./ders.ts";
export { olcmeGirdiSorunlari } from "./girdi.ts";
export * from "./gizlilik.ts";
export * from "./istatistik.ts";
export * from "./kok-neden.ts";
export * from "./program.ts";
export * from "./turler.ts";
