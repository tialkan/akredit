// Bologna denetim eşikleri tek yerde (konsey 9). Hiçbiri resmî belgeyle doğrulanmadı (DOĞRULANMADI): hepsi
// Akredit önerisidir. Kurum değeri (AKTS başına saat) verilirse o kullanılır ve ±%10 toleransla denetlenir.
// CLI eşdeğer set ("cli") kendi eski eşiklerini korur; bu dosya "guncel" seti ve sayfa denetimini besler.

export const BOLOGNA_ESIKLERI = {
  /** Haftalık konu sayısı (en az, en çok). */
  hafta: [14, 16] as readonly [number, number],
  /** Hafta konusunun en az kelime sayısı. */
  haftaKonuKelime: 8,
  /** Öğrenme çıktısı sayısı: geçerli ve önerilen aralık. */
  ciktiGecerli: [4, 10] as readonly [number, number],
  ciktiOnerilen: [5, 8] as readonly [number, number],
  /** Seçilecek Sürdürülebilir Kalkınma Amacı sayısı ve numara aralığı. */
  ska: [2, 4] as readonly [number, number],
  skaNumara: [1, 17] as readonly [number, number],
  /** Kurum değeri yoksa AKTS başına saat aralığı. */
  aktsSaat: [25, 30] as readonly [number, number],
  /** Kurum AKTS katsayısı verildiğinde kabul edilen sapma oranı. */
  kurumToleransi: 0.1,
  /** En az geçerli kaynak sayısı. */
  kaynak: 2,
} as const;

/** Kurum katsayısıyla kabul aralığı (saat): AKTS × katsayı ± tolerans, tam sayıya yuvarlanır. */
export function kurumAraligi(akts: number, katsayi: number): [number, number] {
  const hedef = akts * katsayi;
  const pay = hedef * BOLOGNA_ESIKLERI.kurumToleransi;
  return [Math.ceil(hedef - pay), Math.floor(hedef + pay)];
}
