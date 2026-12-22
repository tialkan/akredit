// Oturumsuz ya da süresi dolmuş panel isteğinin gideceği yer (inceleme, kurucu kararı madde 8).
// Barındırma kapalıyken (ADR 0008) `/giris` askıdadır ve panele yalnız demo oturumuyla girilir; süresi dolan
// demo ziyaretçisi yeni rol seçebileceği `/kurum-demosu`'na döner. Barındırma açıkken gerçek giriş akışı değişmez.

import { barindirmaAcik, type Ortam } from "../site/barindirma.ts";

/**
 * Demo oturumu açılabilir mi (AKREDIT_DEMO=1)? Tek tanım burada: bu dosya sunucu paketi (veritabanı, kimlik)
 * çekmez, tanıtım sayfaları da hafifçe içe aktarabilir. `uc.ts` aynı işlevi yeniden dışa aktarır.
 */
export const demoAcikMi = (ortam: Ortam = process.env): boolean => ortam.AKREDIT_DEMO === "1";

export function oturumsuzYonlendirme(ortam: Ortam = process.env): "/giris" | "/kurum-demosu" {
  if (barindirmaAcik(ortam)) return "/giris";
  return demoAcikMi(ortam) ? "/kurum-demosu" : "/giris";
}
