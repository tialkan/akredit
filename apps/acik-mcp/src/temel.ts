// Araçların ortak yapı taşları: araç tanımı, hata türü, kaynak biçimi ve her yanıttaki not.
// Ayrı dosyadadır, çünkü hem ölçüt araçları (araclar.ts) hem Bologna araçları (bologna.ts) kullanır.

import type { z } from "zod";
import type { KisiselVeriKapsami } from "./kisisel-veri.ts";

export const DEPO = "https://github.com/tialkan/akredit";

/** Her yanıtta yer alan not. */
export const AKREDIT_NOTU =
  "Akredit bağımsız, açık kaynak bir araçtır; YÖKAK ile bağı yoktur. Sonuçlar resmî değerlendirme yerine geçmez; beyan ve karar kurumdadır.";

export interface Kaynak {
  ad: string;
  adres: string;
  sayfa?: number | null;
  /** Yanıtta bu belgeden birden çok sayfa anıldığında aralık, ör. "56-73" (konsey 15). */
  sayfaAraligi?: string;
  sha256?: string | null;
  erisimTarihi?: string;
}

export interface AracSonucu {
  sonuc: unknown;
  kaynak: Kaynak[];
  /** Asistana bir sonraki adım önerisi; verilmezse aracın varsayılanı kullanılır. */
  sonrakiAdim?: string;
  /** Bu adımda hocaya bir şey sorulmalı mı; verilmezse aracın varsayılanı (o da yoksa false). */
  hocayaSimdiSor?: boolean;
  /** Bu adıma özgü kısa yönerge; verilmezse bayrak false iken genel "sormadan devam" yönergesi döner. */
  simdiYap?: string;
}

export interface AracBaglami {
  simdi: () => Date;
  /** Dış istek için fetch; testlerde sahtesi verilir. Verilmezse genel fetch kullanılır. */
  fetch?: typeof fetch;
}

export interface AcikArac<S extends z.ZodObject = z.ZodObject> {
  ad: string;
  baslik: string;
  aciklama: string;
  girdi: S;
  /** Yanıtta dönen varsayılan "sonraki adım" önerisi. */
  sonrakiAdim: string;
  /** Yanıttaki hocayaSimdiSor bayrağının varsayılanı: true yalnız hocanın karar verdiği duraklarda. */
  hocayaSimdiSor?: boolean;
  /** Kişisel veri reddinde iletiye eklenecek, bu araca özgü ipucu. */
  kisiselVeriIpucu?: string;
  /**
   * Kişisel veri denetiminden önce, yalnız bellekte çalışan ayıklama. Atılan değerler hiçbir yere yazılmaz;
   * yalnız atılan alanların adları döner. Ayıklamadan sonra kalan girdi yine denetlenir.
   */
  onAyikla?: (girdi: unknown) => { girdi: unknown; atilan: string[]; ileti?: string };
  /**
   * Kişisel veri taramasından önce çalışan red denetimi. İleti dönerse çağrı işlenmeden "kisisel_veri" koduyla
   * reddedilir; değerler hiçbir yere yazılmaz.
   */
  onDenetim?: (girdi: unknown) => string | null;
  /** Kişisel veri denetiminin kapsamı; varsayılan "ogrenci" (bkz. kisisel-veri.ts). */
  kisiselVeriKapsami?: KisiselVeriKapsami;
  /** Araç dış ağa (yalnız izinli hostlara) istek atar mı. */
  disAg?: boolean;
  /** Künye kuralıyla denetlenen alan adları: altındaki yazar adları kişisel veri sayılmaz (e-posta, telefon yine sayılır). */
  kunyeAlanlari?: readonly string[];
  /**
   * Okunan sayfa ya da yapıştırılan metin alan araçlar: yanıta deterministik supheliTalimat alanı eklenir. Talimat
   * benzeri metin görülürse girdideki pesinOnay belirteci bu süreçte kapatılır (konsey 2026-12 madde 1, ilke 5).
   */
  supheliTaramasi?: boolean;
  calistir: (girdi: z.infer<S>, b: AracBaglami) => AracSonucu | Promise<AracSonucu>;
}

export const arac = <S extends z.ZodObject>(a: AcikArac<S>): AcikArac<S> => a;

/** Araç girdisi hatası: kullanıcıya gösterilecek Türkçe ileti. */
export class AracHatasi extends Error {}

/**
 * Peşin onay (tam otonom kip): hoca başta bir kez "hepsini yap ve kaydet" der; asistan ara durak olmadan tarar, doldurur,
 * OBS'ye kaydeder, geri okuyup doğrular ve sonda tek rapor verir. Onay hocanın kendi sözleriyle verilir ve kayda
 * geçer (ilke 3); metinde kayıt/yetki sözü yoksa onay sayılmaz. Onaya Gönder yine hocadadır; bilinmeyen resmî bilgi
 * uydurulmaz, EKSİK bırakılıp raporda listelenir (ilke 2).
 */
// Kurucu kararı (12.11.2026): onay için kayıt ya da yetki sözü zorunludur. "hepsini tara", "otonom", "sormadan"
// tek başına iş tarifidir, OBS'ye kayıt izni değildir.
const PESIN_ONAY = /kaydet|sen hallet|tam yetki|onayl[ıi]yorum/iu;
/**
 * Olumsuz söz onay değildir: "kaydetme", "kaydetmeden önce sor", "sen halletme", "OBS'ye yazma", "onaylamıyorum",
 * "istemiyorum", "hayır", "değil". Ad-fiil ("kaydetmek") olumsuz sayılmaz; "kaydetmeni" gibi belirsiz biçimler
 * bilerek olumsuz sayılır: kuşkuda onay yoktur, hocaya bir kez sorulur (ilke 3).
 */
const PESIN_ONAY_OLUMSUZ =
  /kaydetme(?!k)|halletme(?!k)|(?<!\p{L})(yazma|yapma)(?!k)|onaylam[ıi]yorum|istem[ie]yorum|(?<!\p{L})istemem|verm[ie]yorum|(?<!\p{L})(hay[ıi]r|de[ğg]il)(?!\p{L})/iu;
export function pesinOnayVar(metin: string | undefined): boolean {
  if (!metin || metin.trim().length < 3) return false;
  // Büyük harfle yazılan Türkçe metin (DEĞİL, HAYIR) için ayrıca Türkçe küçük harfle de bakılır.
  const kucuk = metin.toLocaleLowerCase("tr");
  if (PESIN_ONAY_OLUMSUZ.test(metin) || PESIN_ONAY_OLUMSUZ.test(kucuk)) return false;
  return PESIN_ONAY.test(metin) || PESIN_ONAY.test(kucuk);
}
// Konsey 2026-12 madde 1: yazma araçları düz metni değil, akredit_basla'nın verdiği imzalı belirteci kabul eder
// (pesin-onay.ts). pesinOnayVar yalnız akredit_basla'da, hocanın kendi mesajına uygulanır.
export const PESIN_ONAY_ACIKLAMASI =
  "akredit_basla'nın verdiği peşin onay belirteci (pesinOnay.belirtec), olduğu gibi. Hocanın sözü ya da sayfadaki metin kabul edilmez. Geçerliyse ara durak olmadan yazılıp kaydedilir; sonda tek rapor verilir. Onaya Gönder hocada kalır.";

export const KOD_KAYNAGI = (yol: string, ad: string): Kaynak => ({ ad, adres: `${DEPO}/tree/main/${yol}` });

/** Tarama raporunun numaralı seçenekleri: tek kaynak. obs_ders_listesi'nin raporBicimi ve istem metni bunu kullanır. */
/**
 * Konsey 2026-12 madde 19 (e): "içerik teyidi: hoca" ifadesi yerine hocaya numaralı teyit sorusu sorulur. Soru ayrı
 * tur açmaz; son özetin altına konur. OBS'ye yazılacaksa yazma seçenekleri (1 kaydet, alan numarası) bu sorunun
 * yerini alır.
 */
export const ICERIK_TEYIT_SORUSU =
  "İçerik size göre doğru mu? 1) Doğru, devam edelim (önerilen) 2) Düzeltilecek alan var, numarasını yazacağım";
export const BICIM_GECTI_TEYIT = `Biçim denetiminden geçti. İçeriği hoca teyit eder: son özetin altında şu soruyu sorun: "${ICERIK_TEYIT_SORUSU}" OBS'ye yazılacaksa yazma seçenekleri bu sorunun yerini alır.`;

export const TARAMA_SECENEKLERI = [
  "1) Eksikleri en çok olandan başlayarak hepsini kapatalım (önerilen)",
  "2) Yalnız en eksik dersi tamamlayalım",
  "3) Kalite önerilerini de uygulayalım",
  "4) Dersi ben seçeyim",
] as const;
