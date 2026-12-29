// Bologna ders bilgi paketi araçları: denetim, alan rehberi, taslak denetimi, sayfa ayrıştırma, kopya metni.
//
// Tasarım: sunucu model çağırmaz, bu yüzden doldurma seçeneklerini (amaç metni, çıktı cümleleri, haftalık
// konular) üretemez. Seçenekleri hocanın asistanı üretir; sunucu kural, sınır ve kalıp verir, üretileni
// Akredit kurallarıyla denetler ve bütün sayıları (iş yükü, toplamlar) kendisi hesaplar (ilke 2).
// Kurallar @akredit/cekirdek taslak ve sayfa denetiminden gelir; resmî ölçüt değildir, öyle etiketlenir.
// Sunucu adres çekmez (SSRF yok): Bologna sayfası yapıştırılan HTML olarak gelir, ağsız ayrıştırılır.
// Yetkili satırları (Dersi Verenler, Koordinatör) sayfada yayımlanmış görev bilgisidir: olduğu gibi okunur, taşınır
// ve korunur; araçlar onları değiştirmez. Kaynaklar yayımlanmış künyedir: yazar adı künye kuralıyla serbesttir.
// Öğrenci ve kimlik verisi (T.C. kimlik no, öğrenci numarası, IBAN) ile giriş bilgisi reddedilir.

import { dersSayfasiCoz, programCiktilari, tablolar } from "@akredit/baglayicilar/bologna-ayristir";
import {
  BOLOGNA_ESIKLERI,
  type BolognaDersSayfasi,
  type BolognaVerisi,
  type Bulgu,
  bolognaDenetle,
  type DenetlenecekTaslak,
  engelMi,
  kurumAraligi,
  kurumOranAraligi,
  taslakDenetle,
  turuneGoreDuzey,
} from "@akredit/cekirdek";
import { DOGRULANMADI as DOGRULANMADI_ISARETI } from "@akredit/cerceveler";
import { z } from "zod";
import { GENEL_ALAN_ADLARI, genelAyikla, genelAyristir, ingilizceAlanVar, prolizMetniMi } from "./genel-ayristir.ts";
import { kaynakImzasiDogru } from "./kaynak-dogrula.ts";
import { girisBilgisiAyikla } from "./kisisel-veri.ts";
import { type PesinOnayDurumu, pesinOnayDenetle, pesinOnayKullan } from "./pesin-onay.ts";
import { prolizKaynaklariAyir, prolizMetniCoz, prolizSayfaMetniMi } from "./proliz-metin.ts";
import {
  type AcikArac,
  type AracBaglami,
  AracHatasi,
  arac,
  BICIM_GECTI_TEYIT,
  KOD_KAYNAGI,
  PESIN_ONAY_ACIKLAMASI,
  TARAMA_SECENEKLERI,
} from "./temel.ts";

// ---------------------------------------------------------------- Alan modeli

export const ALAN_KODLARI = [
  "amac",
  "icerik",
  "yontem",
  "notlar",
  "onKosul",
  "ciktilar",
  "degerlendirme",
  "isyuku",
  "dersYapisi",
  "haftalar",
  "katki",
  "ska",
  "kaynaklar",
  "yetkililer",
] as const;
export type AlanKodu = (typeof ALAN_KODLARI)[number];

interface AlanBilgisi {
  ad: string;
  /** OBS düzenleme ekranındaki sekme (Proliz). */
  sekme: string;
  kurallar: string[];
  sinir?: Record<string, number | string>;
  kaliplar: string[];
  yasaklar: string[];
  /** MCP bu alanı taşıyabilir mi (kişisel veri sınırı). */
  mcpTasir: boolean;
}

const DERS_BILGILERI = "Ders Bilgileri";
const ORTAK_YASAK = 'Alanı "-", ".", "Yok" ile geçiştirmeyin (ön koşul hariç). Türkçe karakterleri düşürmeyin.';

/** Akredit'in Bologna doldurma kuralları (packages/cekirdek/src/bologna/taslak.ts, apps/cli/skills/bologna-doldur). */
export const ALANLAR: Record<AlanKodu, AlanBilgisi> = {
  amac: {
    ad: "Dersin amacı",
    sekme: DERS_BILGILERI,
    kurallar: [
      "Akredit önerisi, araç denetlemez (hoca bakar): ders adıyla tutarlı olsun; başka dersten kopya olmasın.",
      "K2: 60-120 kelime. İngilizcesi tam çeviri olsun.",
    ],
    sinir: { enAzKelime: 60, enCokKelime: 120 },
    kaliplar: [
      "Bu dersin amacı, öğrencilere [alanın temel konuları] konusunda [kazanılacak yetkinlik] kazandırmaktır.",
      "Öğrenciler [yöntem] yoluyla [beceri] geliştirir. Dönem sonunda [somut iş] yapabilmeleri hedeflenir.",
    ],
    yasaklar: [ORTAK_YASAK],
    mcpTasir: true,
  },
  icerik: {
    ad: "Dersin içeriği",
    sekme: DERS_BILGILERI,
    kurallar: ["K2: 120-250 kelime. Haftalık akışla aynı konuları kapsasın.", "İngilizcesi tam çeviri olsun."],
    sinir: { enAzKelime: 120, enCokKelime: 250 },
    kaliplar: [
      "Ders, [giriş konusu] ile başlar. Ardından [ana konular] işlenir. [Uygulama ya da proje] ile tamamlanır.",
    ],
    yasaklar: [ORTAK_YASAK],
    mcpTasir: true,
  },
  yontem: {
    ad: "Yöntem ve teknikler",
    sekme: DERS_BILGILERI,
    kurallar: [
      "K2: 40-90 kelime.",
      "Akredit önerisi, araç denetlemez (hoca bakar): başka dersin yöntem metniyle birebir aynı olmasın.",
    ],
    sinir: { enAzKelime: 40, enCokKelime: 90 },
    kaliplar: ["Ders [anlatım, tartışma, uygulama, proje] ile yürütülür. [Haftalık etkinlik] konuyu pekiştirir."],
    yasaklar: [ORTAK_YASAK],
    mcpTasir: true,
  },
  notlar: {
    ad: "Ders notları",
    sekme: DERS_BILGILERI,
    kurallar: ["K3: Boş bırakılmaz.", "Hocanın gerçekten kullandığı notları yazın."],
    kaliplar: ["Haftalık ders sunumları; [uygulama föyleri]; [çevrim içi kaynak adı]."],
    yasaklar: [ORTAK_YASAK, "Var olmayan not ya da kaynak uydurmayın."],
    mcpTasir: true,
  },
  onKosul: {
    ad: "Ön koşul",
    sekme: DERS_BILGILERI,
    kurallar: ['Ön koşul yoksa "Yok" yazılabilir.'],
    kaliplar: ["Yok", "[Ders kodu] [Ders adı] dersini almış olmak."],
    yasaklar: [],
    mcpTasir: true,
  },
  ciktilar: {
    ad: "Öğrenme çıktıları",
    sekme: "Öğrenme Çıktıları",
    kurallar: [
      "K4: Her çıktı ölçülebilir bir eylem fiiliyle biter (açıklar, uygular, tasarlar). 'Bilgi sahibi olur', 'öğrenir', 'kavrar' olmaz.",
      "K4: '-ebilme/-abilme' (tasarlayabilme) ve '-ebilir' kalıpları kabul edilir. 'Sahip olur', 'farkında olur', 'haberdar olur', 'vakıf olur' ölçülemez.",
      "K5: 4-10 çıktı geçerli, 5-8 önerilir (Akredit önerisi). Ö1'den kesintisiz. Her çıktının türü Bilgi, Beceri ya da Yetkinlik; çoğu Beceri, en az biri Yetkinlik.",
      "K4 (uyarı): 'farkındalık' ifadesi hata sayılmaz ama ölçmesi zordur; gözlenebilir bir eylemle yazın.",
      "İngilizcesi tam çeviri olsun.",
    ],
    sinir: { enAzCikti: 4, enCokCikti: 10, onerilenEnAz: 5, onerilenEnCok: 8 },
    kaliplar: [
      "[Konu] kavramlarını örneklerle açıklar. (Bilgi)",
      "[Yöntem] kullanarak [problem türünü] çözer. (Beceri)",
      "[Ürün] tasarlar ve ekip içinde sunar. (Yetkinlik)",
    ],
    yasaklar: ["Ölçülemeyen fiil (bilir, anlar, öğrenir, kavrar, bilgi sahibi olur)."],
    mcpTasir: true,
  },
  degerlendirme: {
    ad: "Değerlendirme",
    sekme: DERS_BILGILERI,
    kurallar: [
      "Katkılar toplamı tam %100.",
      "Uygulamalı derste (U ya da L sıfırdan büyük) uygulama, proje, ödev ya da laboratuvar kalemi olur.",
      "Değerlendirme yöntemi ve yüzdeleri resmî taahhüttür: sayfadan okunur ya da hocaya sorulur, asla tahmin edilmez. Kaynağını degerlendirmeDayanagi olarak verin ('sayfa' ya da 'hoca'); teyitsiz yüzde OBS'ye yazılmaz.",
    ],
    sinir: { toplamYuzde: 100 },
    kaliplar: ["Ara Sınav 1 %40, Yarıyıl Sonu Sınavı 1 %60", "Ara Sınav 1 %30, Proje 1 %20, Yarıyıl Sonu Sınavı 1 %50"],
    yasaklar: [],
    mcpTasir: true,
  },
  isyuku: {
    ad: "AKTS iş yükü",
    sekme: DERS_BILGILERI,
    kurallar: [
      "K8: Toplam iş yükü (sayı x süre toplamı) AKTS başına 25-30 saat aralığında olur. Kurum AKTS başına saat değerini (bolen) verdiyse toplam AKTS x o değer ±%10 aralığında olur.",
      "AKTS'yi değiştirmeyin, saat dağılımını değiştirin.",
      "Ders Süresi satırının haftalık süresi T+U+L toplamına eşit olur.",
      "Yalnız derste gerçekten olan etkinliklere saat verilir (ödev yoksa ödev satırı yok).",
    ],
    sinir: { aralik: "25-30 saat/AKTS", kurumDegeri: "verilirse AKTS x kurum değeri ±%10" },
    kaliplar: [
      "Ders Süresi 14 x (T+U+L)",
      "Sınıf Dışı Ders Çalışma Süresi 14 x [saat]",
      "Ara Sınav Hazırlık 1 x [saat]",
      "Yarıyıl Sonu Sınavı Hazırlık 1 x [saat]",
    ],
    yasaklar: ["Toplamı kendiniz yazmayın; bologna_taslak_denetle hesaplar."],
    mcpTasir: true,
  },
  dersYapisi: {
    ad: "Ders yapısı (alan yüzdeleri)",
    sekme: DERS_BILGILERI,
    kurallar: ["K6: Yüzdeler toplamı tam %100 ve içerikle tutarlı."],
    sinir: { toplamYuzde: 100 },
    kaliplar: ["Alan Bilgisi %60, Temel Bilim %40"],
    yasaklar: [],
    mcpTasir: true,
  },
  haftalar: {
    ad: "Haftalık ders akışı",
    sekme: "Ders Akışı",
    kurallar: [
      "14-16 hafta. Her konu en az 8 kelime.",
      "K9: Her haftada ön hazırlık ve doküman dolu.",
      "Ara sınav haftası (çoğunlukla 8. hafta) ve son haftada yarıyıl sonu sınavı görünür.",
      "İngilizce konu dolu.",
    ],
    sinir: { enAzHafta: 14, enCokHafta: 16, enAzKelime: 8 },
    kaliplar: ["[Konu]: [alt başlık 1], [alt başlık 2] ve örnek uygulamalar"],
    yasaklar: [ORTAK_YASAK],
    mcpTasir: true,
  },
  katki: {
    ad: "Program çıktısına katkı",
    sekme: "Prg.Çıktısına Katkısı",
    kurallar: [
      "K12: Her Ö satırı dolu; değerler 1-5 ya da boş.",
      "Yalnız programın resmî P kodları kullanılır; P kodlarını Bologna sayfasından alın, ezberden yazmayın.",
      "K12: En az 10 dolu hücrenin %60'tan fazlası 5 olmasın (şişirilmiş matris); ayrıştırın.",
      "'Tüm' satırına dokunmayın.",
    ],
    sinir: { enAz: 1, enCok: 5 },
    kaliplar: ["Ö1: P1=4, P3=2"],
    yasaklar: ["Matrisi şişirmeyin."],
    mcpTasir: true,
  },
  ska: {
    ad: "Sürdürülebilir Kalkınma Amaçları",
    sekme: "Sür. Kalkınma Amaçları",
    kurallar: ["K7: 1-17 arasından gerçekten ilgili 2-4 amaç."],
    sinir: { enAz: 2, enCok: 4 },
    kaliplar: ["4 (Nitelikli eğitim) ve dersle doğrudan ilgili 1-3 amaç"],
    yasaklar: [],
    mcpTasir: true,
  },
  kaynaklar: {
    ad: "Kaynaklar",
    sekme: "Diğer Kaynaklar",
    kurallar: [
      "En az 2 gerçek kaynak (yazar, yıl ve eser adı).",
      "Her kaynak { kunye, dogrulama } olarak verilir: dogrulama ya kaynak_dogrula sonucudur (durum, baglanti, imza) ya da 'hoca_beyani'. Düz metin kaynak doğrulanmamış sayılır ve OBS'ye yazılmaz.",
      "Katalogda bulunmayan (çoğu Türkçe kitap) eser yalnız hoca kullandığını söylerse, hocanın verdiği bilgiyle 'hoca_beyani' olarak yazılır.",
      "Yazar adları yayımlanmış künyedir; bu alanda serbesttir. E-posta ve telefon yazılmaz.",
    ],
    sinir: { enAz: 2 },
    kaliplar: [
      "Soyad, A. (Yıl). Eser adı (Baskı). Yayınevi.",
      "Soyad, A. (Yıl). Makale adı. Dergi, Cilt(Sayı), sayfa.",
    ],
    yasaklar: [
      "Kaynak uydurulmaz: asistan web aramasıyla aday bulur, her adayı kaynak_dogrula'dan geçirir; yalnız doğrulanan eser bağlantısıyla önerilir.",
      "Emin olunmayan ISBN, yayınevi ya da yıl yazılmaz; bilinmeyen bilgi EKSİK kalır.",
    ],
    mcpTasir: true,
  },
  yetkililer: {
    ad: "Dersin yetkilileri",
    sekme: "Dersin Yetkilileri",
    kurallar: [
      "Araç denetlemez (hoca bakar): koordinatör ve dersi veren hocanın kendisidir; başka hocanın adı yazılmaz.",
      "Sayfada yayımlanmış görev bilgisi (Dersi Verenler, Yardımcılar, Koordinatör) olduğu gibi okunur ve korunur.",
    ],
    kaliplar: [],
    yasaklar: ["Bu satırlar değiştirilmez, kısaltılmaz, yeniden yazılmaz; OBS'ye geri yazılırken aynen kalır."],
    mcpTasir: true,
  },
};

/** Bloom'un yenilenmiş sınıflaması düzeylerine göre örnek fiiller. Akredit örneğidir, resmî liste değildir. */
export const BLOOM_FIILLERI: { duzey: string; fiiller: string[] }[] = [
  { duzey: "Hatırlama", fiiller: ["tanımlar", "listeler", "sayar", "adlandırır"] },
  { duzey: "Anlama", fiiller: ["açıklar", "özetler", "sınıflandırır", "örneklendirir"] },
  { duzey: "Uygulama", fiiller: ["uygular", "hesaplar", "kullanır", "çözer"] },
  { duzey: "Çözümleme", fiiller: ["çözümler", "karşılaştırır", "ayırt eder", "ilişkilendirir"] },
  { duzey: "Değerlendirme", fiiller: ["değerlendirir", "eleştirir", "gerekçelendirir", "savunur"] },
  { duzey: "Yaratma", fiiller: ["tasarlar", "geliştirir", "oluşturur", "planlar"] },
];

const RESMI_DAYANAK = {
  durum: DOGRULANMADI_ISARETI,
  not: "Bu kurallar Akredit'in iç kurallarıdır, resmî ölçüt değildir. Kurumunuzun Bologna ya da AKTS yönergesi farklı sınır koyabilir; o yönerge önceliklidir.",
};

const SECENEK_KURALI =
  "Sunucu metin üretmez. Taslağı asistan yazar: isterseniz 2-3 kısa, birbirinden gerçekten farklı aday (A, B, C) yazıp bologna_taslak_denetle ile denetleyin ve geçenlerden en iyisini kendiniz seçin; hocaya alan alan seçenek sormayın, seçileni son özette gösterin. Hocanın vermediği bilgi (kitap, araç, proje adı) uydurulmaz.";

const KAYNAK_KURALLAR = KOD_KAYNAGI("packages/cekirdek/src/bologna/taslak.ts", "Akredit Bologna taslak kuralları");
const KAYNAK_SAYFA = KOD_KAYNAGI("packages/cekirdek/src/bologna/denetim.ts", "Akredit Bologna sayfa denetim kuralları");
const KAYNAK_AYRISTIRICI = KOD_KAYNAGI(
  "packages/baglayicilar/src/bologna-proliz/ayristir.ts",
  "Akredit Bologna (Proliz) sayfa ayrıştırıcısı",
);

/**
 * Bologna sayfası hocanın kendi yayımlanmış ders bilgisidir. Giriş bilgisine ek olarak T.C. kimlik no, öğrenci
 * numarası ve IBAN reddedilir (dış inceleme 2026-11-05); yayımlanmış öğretim elemanı adları serbesttir.
 */
const BOLOGNA_KAPSAMI = "ogrenci" as const;
/** Künye kuralıyla (kişi adı ve uzun numara serbest) denetlenen alanlar: kaynaklar ve görev satırları. */
const BOLOGNA_KUNYE_ALANLARI = ["kaynaklar", "yetkililer"] as const;

// ---------------------------------------------------------------- Ortak hesap ve eşleme

const TUL = z
  .string()
  .trim()
  .regex(/^\d{1,2}\+\d{1,2}\+\d{1,2}$/u, "T+U+L '2+1+0' biçiminde olmalı.");

const tulSaati = (tul: string | undefined): number | null => {
  if (!tul || !/^\d+\+\d+\+\d+$/u.test(tul.trim())) return null;
  return tul
    .split("+")
    .map(Number)
    .reduce((t, x) => t + x, 0);
};

const yuvarla = (x: number, b = 1) => Math.round(x * 10 ** b) / 10 ** b;

/** Bir taslak bulgusunun hangi alana ait olduğu. "genel" birden çok alana değen bulgudur. */
export function bulguAlani(b: Bulgu): AlanKodu | "temel" | "genel" {
  switch (b.kural) {
    case "Temel":
      return "temel";
    case "Değerlendirme":
      return "degerlendirme";
    case "K8":
      return "isyuku";
    case "K6":
      return "dersYapisi";
    case "K4":
    case "K5":
      return "ciktilar";
    case "Ders akışı":
    case "K9":
      return "haftalar";
    case "Kaynaklar":
      return "kaynaklar";
    case "K12":
      return "katki";
    case "K7":
      return "ska";
    case "K10":
      return "yetkililer";
    case "K2":
    case "K3": {
      const a = b.aciklama;
      if (/^Amaç/u.test(a)) return "amac";
      if (/^İçerik/u.test(a)) return "icerik";
      if (/^Yöntem/u.test(a)) return "yontem";
      if (/^Ders notları/u.test(a)) return "notlar";
      if (/^Ö\d+/u.test(a)) return "ciktilar";
      if (/^\d+\. hafta/u.test(a)) return "haftalar";
      return "genel";
    }
    default:
      return "genel";
  }
}

// ---------------------------------------------------------------- Taslak alanları şeması

const IkiDilli = z.object({
  tr: z.string().max(6000),
  en: z.string().max(6000).optional(),
});

const KaynakDogrulamasi = z.union([
  z.literal("hoca_beyani"),
  z.object({
    durum: z.string().max(40),
    baglanti: z.string().max(600),
    imza: z.string().max(80).optional(),
  }),
]);
const KaynakOgesi = z.union([
  z.string().trim().min(5).max(600),
  z.object({ kunye: z.string().trim().min(5).max(600), dogrulama: KaynakDogrulamasi }),
]);
export type KaynakOgesiT = z.infer<typeof KaynakOgesi>;

export type KaynakDurumu = "katalogda_bulundu" | "hoca_beyani" | "dogrulanmamis";

/** Kaynağın doğrulama durumu. Düz metin ya da imzası bu sürece ait olmayan kayıt doğrulanmamıştır. */
export function kaynakDurumu(k: KaynakOgesiT): KaynakDurumu {
  if (typeof k === "string") return "dogrulanmamis";
  if (k.dogrulama === "hoca_beyani") return "hoca_beyani";
  const d = k.dogrulama;
  return d.durum === "katalogda_bulundu" &&
    /^https:\/\//u.test(d.baglanti) &&
    d.imza !== undefined &&
    kaynakImzasiDogru(k.kunye.trim(), d.baglanti, d.imza)
    ? "katalogda_bulundu"
    : "dogrulanmamis";
}

export const kunyeMetni = (k: KaynakOgesiT) => (typeof k === "string" ? k : k.kunye).trim();

const TaslakAlanlari = z.object({
  amac: IkiDilli.optional(),
  icerik: IkiDilli.optional(),
  yontem: IkiDilli.optional(),
  notlar: IkiDilli.optional(),
  onKosul: z.string().max(500).optional(),
  ciktilar: z
    .array(
      z.object({
        kod: z.string().trim().max(10).describe("Ö1, Ö2, ..."),
        tr: z.string().max(600),
        en: z.string().max(600).optional(),
        tur: z.enum(["Bilgi", "Beceri", "Yetkinlik"]),
      }),
    )
    .max(20)
    .optional(),
  degerlendirme: z
    .array(
      z.object({ ad: z.string().max(100), sayi: z.number().int().min(0).max(50), katki: z.number().min(0).max(100) }),
    )
    .max(20)
    .optional(),
  isyuku: z
    .array(z.object({ ad: z.string().max(100), sayi: z.number().min(0).max(100), sure: z.number().min(0).max(200) }))
    .max(20)
    .optional()
    .describe("Satır başına sayı ve süre; toplamı sunucu hesaplar"),
  dersYapisi: z
    .array(z.object({ alan: z.string().max(100), yuzde: z.number().min(0).max(100) }))
    .max(10)
    .optional(),
  haftalar: z
    .array(
      z.object({
        hafta: z.number().int().min(1).max(20),
        konu: IkiDilli,
        onHazirlik: z.string().max(500),
        dokuman: z.string().max(500),
      }),
    )
    .max(20)
    .optional(),
  katki: z
    .record(
      z.string().max(10),
      z.record(z.string().max(10), z.union([z.number().int().min(1).max(5), z.null(), z.literal("")])),
    )
    .optional()
    .describe("Ö kodu, P kodu, 1-5 ya da boş"),
  ska: z.array(z.number().int().min(1).max(17)).max(17).optional(),
  degerlendirmeDayanagi: z
    .enum(["sayfa", "hoca", "oneri"])
    .optional()
    .describe(
      "Değerlendirme yöntem ve yüzdelerinin kaynağı: 'sayfa' (OBS sayfasından okundu), 'hoca' (hoca söyledi), 'oneri' (asistan önerisi, teyitsiz). Teyitsiz yüzde OBS'ye yazılmaz.",
    ),
  degerlendirmeKaniti: z
    .string()
    .max(2000)
    .optional()
    .describe(
      "'sayfa' ya da 'hoca' dayanağının kanıtı: sayfadaki değerlendirme tablosunun metni ya da hocanın sohbete yazdığı yanıt, olduğu gibi (ör. 'vize 40 final 60'). Her katkı yüzdesi bu metinde geçmelidir; geçmezse yüzde teyitsiz sayılır.",
    ),
  kaynaklar: z
    .array(KaynakOgesi)
    .max(30)
    .optional()
    .describe(
      "Her kaynak { kunye, dogrulama }: dogrulama kaynak_dogrula sonucu ({ durum, baglanti, imza }) ya da 'hoca_beyani'. Düz metin doğrulanmamış sayılır.",
    ),
  kaynakSayisi: z
    .number()
    .int()
    .min(0)
    .max(50)
    .optional()
    .describe("Hocanın verdiği gerçek kaynak sayısı (yazar ve eser adı olan). Adlar gönderilmez."),
});
type TaslakAlanlariT = z.infer<typeof TaslakAlanlari>;

export interface Yetkili {
  /** Sayfadaki etiket, ör. "Dersi Verenler". */
  rol: string;
  /** Sayfadaki değer, olduğu gibi. */
  deger: string;
}
const YetkiliSemasi = z.object({ rol: z.string().max(80), deger: z.string().max(1000) });

const DersTemeli = z.object({
  kod: z.string().trim().max(30).optional(),
  ad: z.string().trim().max(200).optional(),
  akts: z.number().min(0).max(60).optional(),
  tul: TUL.optional().describe("Teori+Uygulama+Laboratuvar, ör. '2+1+0'"),
  bolen: z
    .number()
    .int()
    .min(20)
    .max(40)
    .optional()
    .describe("Kurumun AKTS başına saat değeri; verilmezse 25-30 aralığı kabul edilir"),
  donem: z.string().trim().max(40).optional().describe("Dönem, ör. 2026-2027 Güz; OBS geri okumasında denetlenir"),
  yetkililer: z
    .array(YetkiliSemasi)
    .max(20)
    .optional()
    .describe("Sayfadaki görev satırları (Dersi Verenler, Koordinatör); olduğu gibi korunur"),
});
type DersTemeliT = z.infer<typeof DersTemeli>;

const ikiDil = (m: { tr: string; en?: string | undefined } | undefined, ingilizce: boolean) =>
  m ? { tr: m.tr, en: m.en ?? (ingilizce ? "" : m.tr) } : undefined;

/** Taslak alanlarını cekirdek kurallarıyla denetler; yalnız verilen alanların bulgularını alan alan döndürür. */
export function alanBulgulari(
  ders: DersTemeliT,
  alanlar: TaslakAlanlariT,
  s: { ingilizce: boolean; programCiktilari?: string[] | undefined },
): Map<AlanKodu | "genel", Bulgu[]> {
  const t: DenetlenecekTaslak = {
    ...(ders.kod ? { kod: ders.kod } : {}),
    ...(ders.ad ? { ad: ders.ad } : {}),
    ...(ders.akts !== undefined ? { akts: ders.akts } : {}),
    ...(ders.tul ? { tul: ders.tul } : {}),
    ...(alanlar.amac ? { amac: ikiDil(alanlar.amac, s.ingilizce) } : {}),
    ...(alanlar.icerik ? { icerik: ikiDil(alanlar.icerik, s.ingilizce) } : {}),
    ...(alanlar.yontem ? { yontem: ikiDil(alanlar.yontem, s.ingilizce) } : {}),
    ...(alanlar.notlar ? { notlar: ikiDil(alanlar.notlar, s.ingilizce) } : {}),
    ...(alanlar.ciktilar
      ? { ciktilar: alanlar.ciktilar.map((c) => ({ ...c, en: c.en ?? (s.ingilizce ? "" : c.tr) })) }
      : {}),
    ...(alanlar.degerlendirme ? { degerlendirme: alanlar.degerlendirme } : {}),
    ...(alanlar.isyuku ? { isyuku: alanlar.isyuku } : {}),
    ...(alanlar.dersYapisi ? { dersYapisi: alanlar.dersYapisi } : {}),
    ...(alanlar.haftalar
      ? {
          haftalar: alanlar.haftalar.map((h) => ({
            ...h,
            konu: { tr: h.konu.tr, en: h.konu.en ?? (s.ingilizce ? "" : h.konu.tr) },
          })),
        }
      : {}),
    ...(alanlar.katki ? { katki: alanlar.katki } : {}),
    ...(alanlar.ska ? { ska: alanlar.ska } : {}),
    ...(alanlar.kaynaklar !== undefined || alanlar.kaynakSayisi !== undefined
      ? {
          kaynaklar: Array.from({ length: alanlar.kaynaklar?.length ?? alanlar.kaynakSayisi ?? 0 }, () => ({
            yazar: "var",
            eser: "var",
          })),
        }
      : {}),
    programCiktilari: s.programCiktilari ?? [],
  };
  const verilen = new Set<string>(
    Object.keys(alanlar).filter((k) => alanlar[k as keyof TaslakAlanlariT] !== undefined),
  );
  if (verilen.has("kaynakSayisi")) verilen.add("kaynaklar");
  const sonuc = new Map<AlanKodu | "genel", Bulgu[]>();
  // Konsey 9: resmî olmayan hata uyarıya iner, engel olarak "geçti"yi yine durdurur.
  const ekle = (a: AlanKodu | "genel", b: Bulgu) => sonuc.set(a, [...(sonuc.get(a) ?? []), turuneGoreDuzey(b)]);
  if (verilen.has("kaynaklar") && alanlar.kaynaklar)
    for (const [i, k] of alanlar.kaynaklar.entries()) {
      if (kaynakDurumu(k) === "dogrulanmamis")
        ekle("kaynaklar", {
          duzey: "hata",
          kural: "Kaynaklar",
          aciklama: `${i + 1}. kaynak doğrulanmamış; doğrulanmamış kaynak yazılamaz. kaynak_dogrula sonucunu (durum, baglanti, imza) aynen verin ya da hoca bu eseri kullandığını söylediyse dogrulama: 'hoca_beyani' yazın.`,
          kuralTuru: "Akredit önerisi",
          dayanak: "Değişmez ilke 1-2: kanıtsız iddia ve uydurma yok.",
        });
      if (!KUNYE_YILI.test(kunyeMetni(k)))
        ekle("kaynaklar", {
          duzey: "uyari",
          kural: "Kaynaklar",
          aciklama: `${i + 1}. kaynakta yıl görünmüyor. Yılı hocaya sorun ya da kaynak_bicimle ile biçimlendirin.`,
        });
    }
  if (verilen.has("degerlendirme") && !degerlendirmeTeyitli(alanlar))
    ekle("degerlendirme", {
      duzey: "uyari",
      kural: "Değerlendirme",
      aciklama:
        "Değerlendirme yöntem ve yüzdeleri teyitsiz: dayanak 'sayfa' ya da 'hoca' değil ya da yüzdeler degerlendirmeKaniti metninde geçmiyor. Hocaya tek mesajda sorun, yanıtını degerlendirmeKaniti'ne olduğu gibi yazın; teyitsiz yüzde OBS'ye yazılmaz.",
      kuralTuru: "Akredit önerisi",
      dayanak: "Değişmez ilke 2-3: değerlendirme oranları resmî taahhüttür, uydurulmaz; beyan hocadadır.",
    });
  // İş yükü AKTS olmadan denetlenemez; cekirdek "akts boş" diye temel bulgu verir, burada alana bağlanır.
  if (verilen.has("isyuku") && ders.akts === undefined)
    ekle("isyuku", {
      duzey: "hata",
      kural: "K8",
      aciklama: "Dersin AKTS değeri verilmedi; iş yükü hedefi hesaplanamaz.",
    });
  for (const b of taslakDenetle(t, { kuralSeti: "guncel", kurumBoleni: ders.bolen }).bulgular) {
    const a = bulguAlani(b);
    if (a === "temel" || a === "yetkililer") continue;
    if (a === "isyuku" && ders.akts === undefined) continue;
    if (!s.ingilizce && /İngilizce/u.test(b.aciklama)) continue;
    if (a === "genel") {
      if (verilen.size) ekle("genel", b);
      continue;
    }
    if (!verilen.has(a)) continue;
    const temiz =
      b.kural === "K12"
        ? {
            ...b,
            aciklama: b.aciklama.replace(
              " Önce bologna-al ile oku.",
              " Bologna sayfasındaki P kodlarını programCiktilari olarak verin.",
            ),
          }
        : b;
    ekle(a, temiz);
  }
  return sonuc;
}

const KUNYE_YILI = /\((?:\d{4}[a-z]?|t\.y\.|n\.d\.|baskıda|in press)\)|\b(1[5-9]|20)\d{2}\b/iu;

/** Bütün sayılar burada hesaplanır; asistan toplam yazmaz (ilke 2). */
export function bolognaHesabi(ders: DersTemeliT, alanlar: TaslakAlanlariT) {
  const saat = tulSaati(ders.tul);
  const hedefAraligi: [number, number] | null =
    ders.akts === undefined
      ? null
      : ders.bolen
        ? kurumAraligi(ders.akts, ders.bolen)
        : [ders.akts * BOLOGNA_ESIKLERI.aktsSaat[0], ders.akts * BOLOGNA_ESIKLERI.aktsSaat[1]];
  const hedef = hedefAraligi
    ? ders.bolen && ders.akts !== undefined
      ? ders.akts * ders.bolen
      : hedefAraligi[1]
    : null;
  const hedefMetni = !hedefAraligi
    ? ""
    : ders.bolen
      ? `${ders.akts} x ${ders.bolen} (kurum değeri) = ${hedef} (kabul ${hedefAraligi[0]}-${hedefAraligi[1]})`
      : `${ders.akts} AKTS için ${hedefAraligi[0]}-${hedefAraligi[1]} (AKTS başına ${BOLOGNA_ESIKLERI.aktsSaat[0]}-${BOLOGNA_ESIKLERI.aktsSaat[1]})`;
  const isyuku = alanlar.isyuku
    ? (() => {
        const satirlar = alanlar.isyuku.map((x) => ({
          ad: x.ad,
          sayi: x.sayi,
          sure: x.sure,
          toplam: yuvarla(x.sayi * x.sure, 2),
        }));
        const toplam = yuvarla(
          satirlar.reduce((t, x) => t + x.toplam, 0),
          2,
        );
        const dersSuresi = alanlar.isyuku.find((x) => /ders süresi/iu.test(x.ad));
        const aralikta = hedefAraligi ? toplam >= hedefAraligi[0] && toplam <= hedefAraligi[1] : null;
        const fark = !hedefAraligi
          ? null
          : toplam < hedefAraligi[0]
            ? yuvarla(hedefAraligi[0] - toplam, 2)
            : toplam > hedefAraligi[1]
              ? yuvarla(hedefAraligi[1] - toplam, 2)
              : 0;
        return {
          satirlar,
          toplam,
          hedef,
          hedefAraligi,
          aralikta,
          fark,
          aktsBasinaSaat: ders.akts ? yuvarla(toplam / ders.akts) : null,
          dersSuresiHaftalikBeklenen: saat,
          dersSuresiHaftalikVerilen: dersSuresi ? dersSuresi.sure : null,
          aciklama:
            hedefAraligi === null
              ? "AKTS verilmediği için hedef hesaplanmadı."
              : aralikta
                ? `Toplam ${toplam} saat, hedef ${hedefMetni}. Uyumlu.`
                : `Toplam ${toplam} saat, hedef ${hedefMetni}. ${fark !== null && fark > 0 ? `${fark} saat ekleyin` : `${yuvarla(-(fark ?? 0), 2)} saat azaltın`}; AKTS'yi değiştirmeyin.`,
        };
      })()
    : null;
  const toplamYuzde = (xs: { v: number }[] | undefined) =>
    xs
      ? yuvarla(
          xs.reduce((t, x) => t + x.v, 0),
          2,
        )
      : null;
  return {
    isyuku,
    degerlendirmeToplami: toplamYuzde(alanlar.degerlendirme?.map((x) => ({ v: x.katki }))),
    dersYapisiToplami: toplamYuzde(alanlar.dersYapisi?.map((x) => ({ v: x.yuzde }))),
    ciktiSayisi: alanlar.ciktilar?.length ?? null,
    haftaSayisi: alanlar.haftalar?.length ?? null,
  };
}

// ---------------------------------------------------------------- bologna_denetle (genişletilmiş)

const sayiYaDaBos = z.number().nullable().default(null);
const BolognaDersGirdisi = z.object({
  kod: z.string().trim().min(1).max(30),
  ad: z.string().max(200).optional(),
  zorunlu: z.boolean().default(true),
  yariyil: z.number().int().min(1).max(16).nullable().default(null),
  tul: z.string().max(20).optional().describe("Teori+Uygulama+Laboratuvar, ör. '2+1+0'"),
  kredi: sayiYaDaBos,
  akts: sayiYaDaBos,
  guncelleme: z.string().max(20).optional().describe("Son güncelleme tarihi, GG.AA.YYYY"),
  amac: z.string().max(6000).optional().describe("Dersin amacı (Türkçe)"),
  icerik: z.string().max(6000).optional().describe("Dersin içeriği (Türkçe)"),
  yontem: z.string().max(6000).optional().describe("Yöntem ve teknikler (Türkçe)"),
  notlar: z.string().max(6000).optional().describe("Ders notları (Türkçe)"),
  kaynakSayisi: z.number().int().min(0).max(50).optional().describe("Sayfadaki kaynak sayısı"),
  kaynaklar: z
    .array(z.string().max(600))
    .max(30)
    .optional()
    .describe("Sayfadaki künyeler; yazar adları künyedir, serbesttir"),
  yetkililer: z.array(YetkiliSemasi).max(20).optional().describe("Sayfadaki görev satırları, olduğu gibi"),
  ciktilar: z
    .array(z.object({ kod: z.string().max(20), metin: z.string().max(1000) }))
    .max(40)
    .default([]),
  degerlendirme: z
    .array(z.object({ ad: z.string().max(200), sayi: sayiYaDaBos, katki: sayiYaDaBos }))
    .max(40)
    .default([]),
  isyuku: z
    .array(z.object({ ad: z.string().max(200), sayi: sayiYaDaBos, sure: sayiYaDaBos, toplam: sayiYaDaBos }))
    .max(40)
    .default([]),
  dersYapisi: z
    .array(z.object({ alan: z.string().max(200), yuzde: sayiYaDaBos }))
    .max(20)
    .default([]),
  haftalar: z.number().int().min(0).max(30).default(0).describe("Haftalık konu satırı sayısı"),
  katki: z
    .record(z.string().max(20), z.record(z.string().max(20), z.string().max(5)))
    .default({})
    .describe("Ders çıktısı ya da 'Tüm' satırı, program çıktısı kodu, katkı değeri ('1'-'5', '' ya da '-')"),
  sayfaToplami: z.number().min(0).max(10000).optional().describe("İş yükü tablosunda yazan Toplam"),
  sayfaAkts: z.number().min(0).max(100).optional().describe("İş yükü tablosunda yazan AKTS"),
});
type BolognaDersGirdisiT = z.infer<typeof BolognaDersGirdisi>;

type AlanDurumu = "bos" | "zayif" | "tamam" | "bilinmiyor";

interface AlanSatiri {
  no: number;
  alan: AlanKodu;
  ad: string;
  sekme: string;
  durum: AlanDurumu;
  nedenler: string[];
  kural: string;
}

/** Yayımlanmış sayfa verisinden alan alan durum çıkarır (boş, zayıf, tamam). */
function alanDurumlari(d: BolognaDersGirdisiT, sayfaBulgulari: Bulgu[]): AlanSatiri[] {
  const tr = (m: string | undefined) => (m?.trim() ? { tr: m } : undefined);
  const alanlar: TaslakAlanlariT = {
    ...(tr(d.amac) ? { amac: tr(d.amac) } : {}),
    ...(tr(d.icerik) ? { icerik: tr(d.icerik) } : {}),
    ...(tr(d.yontem) ? { yontem: tr(d.yontem) } : {}),
    ...(tr(d.notlar) ? { notlar: tr(d.notlar) } : {}),
    ...(d.ciktilar.length
      ? { ciktilar: d.ciktilar.map((c) => ({ kod: c.kod, tr: c.metin, tur: "Beceri" as const })) }
      : {}),
    ...(d.kaynakSayisi !== undefined || d.kaynaklar
      ? { kaynakSayisi: d.kaynaklar?.length ?? d.kaynakSayisi ?? 0 }
      : {}),
    // Sayfadaki değerlendirme yayımlanmış hâlidir; teyitsiz uyarısı burada anlamsızdır.
    degerlendirmeDayanagi: "sayfa",
  };
  const b = alanBulgulari({ akts: d.akts ?? undefined }, alanlar, { ingilizce: false });
  // Sayfada çıktı türü görünmez; türle ilgili kurallar burada denetlenmez.
  const turKurali = /Yetkinlik|Beceri|türü/u;
  const nedenler = (a: AlanKodu) =>
    (b.get(a) ?? []).filter((x) => engelMi(x) && !turKurali.test(x.aciklama)).map((x) => x.aciklama);
  const sayfa = (re: RegExp) => sayfaBulgulari.filter((x) => re.test(x.kural)).map((x) => x.aciklama);
  const metinAlan = (a: AlanKodu, deger: string | undefined): [AlanDurumu, string[]] =>
    deger === undefined
      ? ["bilinmiyor", ["Bu alan gönderilmedi."]]
      : !deger.trim()
        ? ["bos", []]
        : nedenler(a).length
          ? ["zayif", nedenler(a)]
          : ["tamam", []];
  const liste: [AlanKodu, AlanDurumu, string[]][] = [
    ["amac", ...metinAlan("amac", d.amac)],
    ["icerik", ...metinAlan("icerik", d.icerik)],
    ["yontem", ...metinAlan("yontem", d.yontem)],
    ["notlar", ...metinAlan("notlar", d.notlar)],
    [
      "ciktilar",
      ...((): [AlanDurumu, string[]] => {
        if (!d.ciktilar.length) return ["bos", []];
        const n = [...nedenler("ciktilar"), ...sayfa(/^ders-ciktisi$/u)];
        return n.length ? ["zayif", n] : ["tamam", []];
      })(),
    ],
    [
      "degerlendirme",
      ...((): [AlanDurumu, string[]] => {
        if (!d.degerlendirme.length) return ["bos", []];
        const n = sayfa(/^degerlendirme$/u);
        return n.length ? ["zayif", n] : ["tamam", []];
      })(),
    ],
    [
      "isyuku",
      ...((): [AlanDurumu, string[]] => {
        if (!d.isyuku.length) return ["bos", []];
        const n = sayfa(/^(akts-isyuku|isyuku-sayfa-toplami|akts-sayfa)$/u);
        return n.length ? ["zayif", n] : ["tamam", []];
      })(),
    ],
    [
      "dersYapisi",
      ...((): [AlanDurumu, string[]] => {
        if (!d.dersYapisi.length) return ["bos", []];
        const n = sayfa(/^ders-yapisi$/u);
        return n.length ? ["zayif", n] : ["tamam", []];
      })(),
    ],
    [
      "haftalar",
      ...((): [AlanDurumu, string[]] => {
        if (!d.haftalar) return ["bos", []];
        if (d.haftalar < 14 || d.haftalar > 16) return ["zayif", [`${d.haftalar} hafta var, 14-16 olmalı.`]];
        return ["tamam", []];
      })(),
    ],
    [
      "katki",
      ...((): [AlanDurumu, string[]] => {
        const satirlar = Object.keys(d.katki).filter((k) => /^Ö\d+$/u.test(k));
        if (!satirlar.length) return ["bos", []];
        const bosSatir = satirlar.filter((k) => !Object.values(d.katki[k] ?? {}).some((v) => v && v !== "-"));
        const n = [
          ...(bosSatir.length ? [`${bosSatir.join(", ")} satırı tamamen boş.`] : []),
          ...sayfa(/^(katki-destegi|matris-tutarlilik)$/u),
        ];
        return n.length ? ["zayif", n] : ["tamam", []];
      })(),
    ],
    [
      "kaynaklar",
      ...((): [AlanDurumu, string[]] => {
        const n = d.kaynaklar?.length ?? d.kaynakSayisi;
        if (n === undefined) return ["bilinmiyor", ["Kaynaklar gönderilmedi."]];
        if (n === 0) return ["bos", []];
        return n < 2 ? ["zayif", [`${n} kaynak var, en az 2 olmalı.`]] : ["tamam", []];
      })(),
    ],
  ];
  return liste.map(([alan, durum, n], i) => ({
    no: i + 1,
    alan,
    ad: ALANLAR[alan].ad,
    sekme: ALANLAR[alan].sekme,
    durum,
    nedenler: n,
    kural: ALANLAR[alan].kurallar.join(" "),
  }));
}

const BolognaDenetleGirdisi = z.object({
  ders: BolognaDersGirdisi,
  programCiktilari: z
    .array(z.object({ kod: z.string().max(20), metin: z.string().max(1000) }))
    .max(40)
    .optional()
    .describe("Program çıktıları; verilirse program düzeyindeki kurallar da çalışır"),
  matrisSatiri: z
    .record(z.string().max(20), z.string().max(5))
    .optional()
    .describe("Program matrisinde bu dersin satırı: program çıktısı kodu ve değer"),
  aktsSaat: z
    .tuple([z.number().min(1), z.number().max(60)])
    .optional()
    .describe("AKTS başına saat aralığı; varsayılan [25, 30]"),
  kurumBoleni: z
    .number()
    .int()
    .min(20)
    .max(40)
    .optional()
    .describe("Kurumun AKTS başına saat değeri; verilirse aralık yerine bu değer kullanılır (taslak denetimiyle aynı)"),
});

/** bologna_denetle hesabı. Ayrı işlevdir: bologna_ayristir aynı denetimi gömülü döndürür (tip dökümü gerekmez). */
const bolognaDenetimi = (
  { ders, programCiktilari, matrisSatiri, aktsSaat: aralik, kurumBoleni }: z.infer<typeof BolognaDenetleGirdisi>,
  b: AracBaglami,
) => {
  // Kurum değeri ±%10 toleransla denetlenir; taslak denetimiyle aynı eşik (konsey 9).
  const tolerans = BOLOGNA_ESIKLERI.kurumToleransi;
  // AKTS biliniyorsa taslak denetimiyle aynı yuvarlanmış saat sınırları (kurumAraligi) orana çevrilir.
  const aktsSaat: [number, number] | undefined = kurumBoleni
    ? ders.akts
      ? kurumOranAraligi(ders.akts, kurumBoleni)
      : [kurumBoleni * (1 - tolerans), kurumBoleni * (1 + tolerans)]
    : aralik;
  const { amac: _a, icerik: _i, yontem: _y, notlar: _n, kaynakSayisi: _k, kaynaklar: _kk, ...sayfaAlanlari } = ders;
  const sayfa: BolognaDersSayfasi & { kod: string } = {
    ...sayfaAlanlari,
    ad: ders.ad ?? ders.kod,
    bilgiler: {},
  };
  const pkodlar = Object.keys(matrisSatiri ?? {});
  const veri: BolognaVerisi = {
    adres: "kullanici-girdisi",
    okundu: b.simdi().toISOString(),
    programCiktilari: programCiktilari ?? [],
    matris: {
      pkodlar,
      dersler: matrisSatiri
        ? [
            {
              kod: ders.kod,
              ad: ders.ad ?? ders.kod,
              zorunlu: ders.zorunlu,
              grup: null,
              yariyil: ders.yariyil,
              grupBasligi: false,
              degerler: matrisSatiri,
            },
          ]
        : [],
    },
    tyycIsaret: null,
    dersler: [{ ...sayfa, zorunlu: ders.zorunlu, bos: false, kaynak: "kullanici-girdisi" }],
  };
  let bulgular: Bulgu[] = bolognaDenetle(veri, { simdi: b.simdi().getTime(), ...(aktsSaat ? { aktsSaat } : {}) })
    .map((x) => ({
      ...x,
      kuralTuru: x.kural === "akts-isyuku" && kurumBoleni ? ("kurum" as const) : ("Akredit önerisi" as const),
      dayanak:
        x.kural === "akts-isyuku"
          ? kurumBoleni
            ? "Kurumun verdiği AKTS başına saat değeri; ±%10 sapma kabul edilir (Akredit önerisi)."
            : "AKTS başına 25-30 saat yaygın uygulamadır; resmî metinle DOĞRULANMADI."
          : "Akredit iç kuralı (packages/cekirdek/src/bologna/denetim.ts); resmî dayanağı DOĞRULANMADI.",
    }))
    .map(turuneGoreDuzey);
  // Program düzeyi kuralları yalnız program çıktıları verildiyse anlamlıdır.
  if (!programCiktilari) bulgular = bulgular.filter((x) => x.konu !== "-");
  const alanlar = alanDurumlari(ders, bulgular);
  const doldurulacak = alanlar.filter((a) => a.durum === "bos" || a.durum === "zayif");
  return {
    sonuc: {
      ders: ders.kod,
      // hataSayisi "geçti"yi engelleyen bulguları sayar (resmî hata ya da engel); kalanlar uyarıdır.
      hataSayisi: bulgular.filter(engelMi).length,
      uyariSayisi: bulgular.filter((x) => !engelMi(x)).length,
      ozet: doldurulacak.length
        ? `${doldurulacak.length} alan doldurulmalı ya da iyileştirilmeli: ${doldurulacak.map((a) => `${a.no}) ${a.ad}`).join(", ")}.`
        : "Gönderilen alanlarda boş ya da zayıf alan bulunmadı.",
      alanlar,
      doldurulacak: doldurulacak.map((a) => a.no),
      kalanAlanSayisi: doldurulacak.length,
      dokunulmayacak: ["Dersin Yetkilileri sayfadaki hâliyle korunur; değiştirilmez."],
      bulgular,
      not: "Kurallar Akredit'in iç kurallarıdır, resmî ölçüt değildir. Düzeltme kararını ders sorumlusu ve komisyon verir.",
    },
    kaynak: [KAYNAK_SAYFA, KAYNAK_KURALLAR],
    ...(doldurulacak.length
      ? {}
      : {
          sonrakiAdim:
            "Eksik görünmüyor. Bunu tek cümleyle söyleyin ve sormadan kaliteyi artıracak 2-4 somut öneri verin: zayıf ya da kısa alanlar, öğrenme çıktılarında Bloom düzeyi ve ölçülebilirlik, iş yükü ile AKTS uyumu, kaynakların güncelliği, İngilizce alanlar. Altına: 1) önerileri uygulayalım (önerilen) 2) sıradaki derse geç 3) bitir.",
        }),
  };
};

export const bolognaDenetleAraci = arac({
  ad: "bologna_denetle",
  baslik: "Bologna ders paketini denetle",
  aciklama:
    "Bir dersin Bologna bilgi paketini denetler: hangi alan boş, hangisi zayıf, neden. AKTS ve iş yükü uyumu, değerlendirme toplamı, öğrenme çıktıları, haftalar ve katkı tablosu. Kurallar Akredit'in iç kurallarıdır, karar komisyonundur.",
  sonrakiAdim:
    "Nasıl doldurulacağını hocaya sormayın; doğrudan akıllı doldurun. Sayfada değerlendirme yüzdeleri ya da kaynaklar yoksa (T+U+L yoksa haftalık ders saatleri de) yalnız bunları TEK mesajda sorun (yüzdeyi tahmin etmeyin). Gerisini sormadan bologna_alan_rehberi(alan='hepsi'), is_yuku_oner ve bologna_taslak_denetle ile doldurup denetleyin; sonunda bologna_kopya_metni özetini tek seferde gösterin.",
  kisiselVeriKapsami: BOLOGNA_KAPSAMI,
  kunyeAlanlari: BOLOGNA_KUNYE_ALANLARI,
  girdi: BolognaDenetleGirdisi,
  calistir: bolognaDenetimi,
});

// ---------------------------------------------------------------- bologna_alan_rehberi

const alanRehberi = arac({
  ad: "bologna_alan_rehberi",
  baslik: "Bologna alanı nasıl doldurulur",
  aciklama:
    "Bir Bologna alanının (amaç, içerik, çıktılar, iş yükü, haftalar...) doldurma kurallarını, sınırlarını, örnek kalıplarını ve Bloom fiillerini verir. AKTS ve T+U+L verilirse iş yükü hedefini hesaplar. Metin üretmez.",
  sonrakiAdim:
    "Doldurulacak bütün alanların taslağını bu kurallarla tek seferde yazın ve bologna_taslak_denetle ile denetleyin. Ara adımda hocaya alan alan A/B/C sormayın; en iyi seçeneği kendiniz seçin.",
  girdi: z.object({
    alan: z.enum([...ALAN_KODLARI, "hepsi"]).describe("Alan kodu ya da 'hepsi'"),
    akts: z.number().min(0).max(60).optional(),
    tul: TUL.optional().describe("ör. '2+1+0'"),
    hafta: z.number().int().min(10).max(20).default(14).describe("Ders haftası sayısı; varsayılan 14"),
    bolen: z
      .number()
      .int()
      .min(20)
      .max(40)
      .optional()
      .describe("Kurumun AKTS başına saati; verilmezse 30 ile hesaplanır, 25-30 aralığı kabul edilir"),
  }),
  calistir: ({ alan, akts, tul, hafta, bolen: kurum }) => {
    const bolen = kurum ?? 30;
    const secilen = alan === "hepsi" ? [...ALAN_KODLARI] : [alan];
    const saat = tulSaati(tul);
    const hesap =
      secilen.includes("isyuku") && akts !== undefined
        ? (() => {
            const hedef = akts * bolen;
            const dersSuresi = saat === null ? null : hafta * saat;
            return {
              hedefSaat: hedef,
              formul: `${akts} AKTS x ${bolen} = ${hedef} saat`,
              kabulAraligi: kurum ? kurumAraligi(akts, kurum) : [akts * 25, akts * 30],
              dersSuresiSatiri: saat === null ? null : { sayi: hafta, sure: saat, toplam: dersSuresi },
              kalanSaat: dersSuresi === null ? null : hedef - dersSuresi,
              not:
                dersSuresi === null
                  ? "T+U+L verilmedi; ders süresi satırı hesaplanmadı."
                  : `Ders süresi ${hafta} x ${saat} = ${dersSuresi} saat. Kalan ${hedef - dersSuresi} saati sınıf dışı çalışma, ödev, proje ve sınav hazırlığına dağıtın.`,
            };
          })()
        : null;
    return {
      sonuc: {
        alanlar: secilen.map((a) => ({
          alan: a,
          ...ALANLAR[a],
          ...(a === "ciktilar" ? { bloomFiilleri: BLOOM_FIILLERI } : {}),
        })),
        ...(hesap ? { isyukuHesabi: hesap } : {}),
        secenekUretimi: SECENEK_KURALI,
        resmiDayanak: RESMI_DAYANAK,
      },
      kaynak: [
        KAYNAK_KURALLAR,
        KOD_KAYNAGI("apps/cli/skills/bologna-doldur/SKILL.md", "Akredit Bologna doldurma rehberi"),
      ],
      ...(secilen.length === 1 && secilen[0] === "yetkililer"
        ? {
            sonrakiAdim: "Bu alan sayfadaki görev bilgisidir; olduğu gibi korunur, değiştirmeyin. Sonraki alana geçin.",
          }
        : {}),
    };
  },
});

// ---------------------------------------------------------------- bologna_taslak_denetle

const taslakDenetleAraci = arac({
  ad: "bologna_taslak_denetle",
  baslik: "Bologna taslağını denetle",
  aciklama:
    "Asistanın yazdığı 1-3 seçeneği (A, B, C) Akredit kurallarıyla BİÇİM yönünden denetler (sayılar, uzunluklar, fiil, toplamlar, kaynak doğrulaması). İçeriğin doğruluğunu bilemez: içerik teyidi hocadadır. Her seçenek için biçim sonucu ve eksik nedenlerini döndürür; her kuralın türü (resmî, kurum, Akredit önerisi) ve dayanağı vardır. İş yükü toplamını ve yüzde toplamlarını kendisi hesaplar.",
  sonrakiAdim:
    "Geçmeyen alanı düzeltip yeniden denetleyin; hocaya göstermeyin. Hepsi geçince bologna_durum ve bologna_kopya_metni'ni çağırıp bütün alanları TEK özet tablosunda ('öneri' etiketiyle) gösterin; alan alan soru sormayın.",
  kisiselVeriKapsami: BOLOGNA_KAPSAMI,
  kunyeAlanlari: BOLOGNA_KUNYE_ALANLARI,
  girdi: z.object({
    ders: DersTemeli,
    secenekler: z
      .array(z.object({ etiket: z.string().trim().min(1).max(3).describe("A, B, C"), alanlar: TaslakAlanlari }))
      .min(1)
      .max(3),
    programCiktilari: z.array(z.string().max(10)).max(40).optional().describe("Programın P kodları: P1, P2, ..."),
    ingilizce: z
      .boolean()
      .default(false)
      .describe(
        "İngilizce karşılıklar da denetlensin mi. bologna_ayristir'in ingilizce değerini verin (sayfada İngilizce alan varsa true).",
      ),
  }),
  calistir: ({ ders, secenekler, programCiktilari, ingilizce }) => {
    const sonuclar = secenekler.map((s) => {
      const b = alanBulgulari(ders, s.alanlar, { ingilizce, programCiktilari });
      const hepsi = [...b.entries()].flatMap(([alan, xs]) => xs.map((x) => ({ alan, ...x })));
      const eksikler = hepsi.filter(engelMi).map((x) => ({
        alan: x.alan,
        kural: x.kural,
        neden: x.aciklama,
        kuralTuru: x.kuralTuru ?? "Akredit önerisi",
        dayanak: x.dayanak ?? "",
      }));
      return {
        etiket: s.etiket,
        bicimDenetimi: eksikler.length === 0 ? "geçti" : "geçmedi",
        icerikTeyidi: "hoca",
        eksikler,
        uyarilar: hepsi.filter((x) => !engelMi(x)).map((x) => ({ alan: x.alan, kural: x.kural, neden: x.aciklama })),
        hesap: bolognaHesabi(ders, s.alanlar),
      };
    });
    return {
      sonuc: {
        bicimdenGecenler: sonuclar.filter((x) => x.bicimDenetimi === "geçti").map((x) => x.etiket),
        secenekler: sonuclar,
        not: taslakNotu(sonuclar),
        resmiDayanak: RESMI_DAYANAK,
      },
      kaynak: [KAYNAK_KURALLAR],
      ...(sonuclar.some((x) => x.bicimDenetimi === "geçti")
        ? {}
        : {
            sonrakiAdim:
              "Hiçbir seçenek geçmedi. Eksik nedenlerine göre düzeltip yeniden denetleyin; hocaya henüz göstermeyin.",
          }),
    };
  },
});

// ---------------------------------------------------------------- bologna_ayristir

/** Bologna sayfasında görev bilgisi taşıyan satırlar (Dersi Verenler, Koordinatör...): ayrı alan olarak korunur. */
const YETKILI_SATIRI =
  /^(Dersi Veren(ler)?|Dersi Veren Öğretim Elemanı|Dersin Yardımcıları|Dersin Koordinatörü|Koordinatör|Dersin Yetkilileri|Yetkililer|Sorumlu|Öğretim Elemanı|Öğretim Elemanları|Instructors?|Lecturers?|Assistants?|Coordinator|Course Coordinator|İletişim|E-?posta|Telefon|Contact)(\s|:|$)/iu;
/** Kaynak satırı: ilk hücre bu etiketlerden biriyse satır künye olarak ayrılır. */
const KAYNAK_SATIRI =
  /^(Kaynaklar|Kaynak|Ders Kitabı|Önerilen Kaynaklar|Diğer Kaynaklar|Yardımcı Kaynaklar|Resources|References|Textbooks?|Recommended Sources|Reading List)(\s|:|$)/iu;
const hucreMetni = (h: string) =>
  h
    .replace(/<[^>]*>/gu, " ")
    .replace(/&nbsp;/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();

/** Proliz sayfası mı: üst bilgi tablosu ("Yarıyıl, Kodu") ya da program çıktıları tablosu. */
export function prolizMi(html: string): boolean {
  const t = tablolar(html);
  return (
    t.some((x) => /Yarıyıl.*Kodu|Semester.*Code/iu.test((x[0] ?? []).join(" "))) || programCiktilari(html).length > 0
  );
}

/**
 * `html.replace(/<tr\b[\s\S]*?<\/tr>/giu, f)` ile aynı sonuç, doğrusal sürede (inceleme 2026-12: kapanmayan çok
 * sayıda `<tr` her başlangıçta metnin sonuna kadar taranıyordu). Küçültme yalnız ASCII'dir: "İ" konum kaydırmaz.
 */
export function satirlariDegistir(html: string, f: (tr: string) => string): string {
  const kucuk = html.replace(/[A-Z]/g, (c) => c.toLowerCase());
  const kelime = (c: number) => (c >= 48 && c <= 57) || (c >= 97 && c <= 122) || c === 95;
  let cikti = "";
  let parca = 0;
  let ara = 0;
  for (;;) {
    let i = kucuk.indexOf("<tr", ara);
    while (i >= 0 && kelime(kucuk.charCodeAt(i + 3))) i = kucuk.indexOf("<tr", i + 1);
    if (i < 0) break;
    const c = kucuk.indexOf("</tr>", i + 3);
    if (c < 0) break; // Sonrasında kapanış yoksa sonraki hiçbir <tr de eşleşmez.
    cikti += html.slice(parca, i) + f(html.slice(i, c + 5));
    parca = c + 5;
    ara = c + 5;
  }
  return cikti + html.slice(parca);
}

/**
 * Yapıştırılan HTML'den görev satırlarını (Dersi Verenler, Yardımcılar, Koordinatör) yetkililer listesine, kaynak
 * satırlarını künye listesine ayırır. Değerler olduğu gibi korunur; hiçbir şey atılmaz.
 */
export function bolognaSatirAyikla(html: string): { html: string; yetkililer: Yetkili[]; kaynaklar: string[] } {
  const yetkililer: Yetkili[] = [];
  const kaynaklar: string[] = [];
  const h = satirlariDegistir(html, (tr) => {
    const hucreler = [...tr.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/giu)].map((m) => m[1] ?? "");
    const etiket = hucreler[0] ? hucreMetni(hucreler[0]) : "";
    if (YETKILI_SATIRI.test(etiket) && hucreler.length > 1) {
      const deger = hucreler
        .slice(1)
        .map((x) => hucreMetni(x.replace(/<br\s*\/?>/giu, ", ")).replace(/(\s*,\s*)+$/u, ""))
        .filter(Boolean)
        .join(" ");
      if (deger) yetkililer.push({ rol: etiket.replace(/:$/u, "").slice(0, 80), deger: deger.slice(0, 1000) });
      return "";
    }
    if (KAYNAK_SATIRI.test(etiket) && hucreler.length > 1) {
      for (const hucre of hucreler.slice(1))
        for (const parca of hucre.split(/<br\s*\/?>|<\/li>|<\/p>|\n|;\s+(?=\S)/iu)) {
          const k = hucreMetni(parca).replace(/^\s*(\[\d+\]|\d{1,2}[.)-]|[-•*–])\s*/u, "");
          if (k.length >= 5) kaynaklar.push(k);
        }
      return "";
    }
    return tr;
  });
  return { html: h, yetkililer, kaynaklar };
}

/** bologna_ayristir ön ayıklaması: yalnız giriş bilgisi (oturum kimliği, parola kutusu, çerez) atılır. */
export function ayristirOnAyikla(g: unknown): { girdi: unknown; atilan: string[]; ileti?: string } {
  if (g === null || typeof g !== "object") return { girdi: g, atilan: [] };
  const o = g as { html?: unknown; metin?: unknown; kaynaklar?: unknown; yetkililer?: unknown };
  const ham = typeof o.html === "string" ? o.html : typeof o.metin === "string" ? o.metin : null;
  if (ham === null) return { girdi: g, atilan: [] };
  const giris = girisBilgisiAyikla(ham);
  const atilan = giris.atildi ? ["oturum ve parola alanları"] : [];
  const ileti = giris.atildi
    ? "Sayfadaki oturum kimliği ve parola kutusu okunmadan atıldı, hiçbir yere yazılmadı. Ders bilgileri olduğu gibi okundu."
    : undefined;
  const onceki = Array.isArray(o.kaynaklar) ? o.kaynaklar.filter((x): x is string => typeof x === "string") : [];
  const oncekiY = Array.isArray(o.yetkililer) ? (o.yetkililer as Yetkili[]) : [];
  const { html: _h, metin: _m, ...kalan } = o as Record<string, unknown>;
  const satir = bolognaSatirAyikla(giris.metin);
  const ek = ileti ? { ileti } : {};
  // Biçim ve dil ipucu ayıklamadan ÖNCE okunur: genel ayıklama etiketleri sadeleştirir.
  const sayfaIpucu = { prolizMetni: prolizMetniMi(giris.metin), ingilizce: ingilizceAlanVar(giris.metin) };
  if (prolizMi(giris.metin))
    return {
      girdi: {
        ...kalan,
        sayfaIpucu,
        html: satir.html,
        kaynaklar: [...onceki, ...satir.kaynaklar],
        yetkililer: [...oncekiY, ...satir.yetkililer],
      },
      atilan,
      ...ek,
    };
  // Proliz ders sayfasının düz metni: bölüm bölüm ayrıştırıcı ham metni okur (görev ve kaynak satırları dahil).
  // Künye değeri metinden künye alanına taşınır: kişisel veri denetimi onu künye kuralıyla değerlendirir.
  if (prolizSayfaMetniMi(giris.metin)) {
    const ayrik = prolizKaynaklariAyir(giris.metin);
    const kaynaklar = [...onceki, ...ayrik.kaynaklar];
    return {
      girdi: {
        ...kalan,
        sayfaIpucu: { ...sayfaIpucu, prolizMetni: true },
        metin: ayrik.metin,
        ...(kaynaklar.length ? { kaynaklar } : {}),
        ...(oncekiY.length ? { yetkililer: oncekiY } : {}),
      },
      atilan,
      ...ek,
    };
  }
  // Proliz dışı: önce tablo satırları, sonra etiketli bölümler.
  const r = genelAyikla(satir.html);
  return {
    girdi: {
      ...kalan,
      sayfaIpucu,
      metin: r.metin,
      kaynaklar: [...onceki, ...satir.kaynaklar, ...r.kaynaklar],
      yetkililer: [...oncekiY, ...satir.yetkililer, ...r.yetkililer],
    },
    atilan,
    ...ek,
  };
}

/** Taslak denetiminin notu sonuca göre: hiçbiri geçmediyse "geçti" denmez. */
function taslakNotu(xs: { etiket: string; bicimDenetimi: string }[]): string {
  const gecen = xs.filter((x) => x.bicimDenetimi === "geçti").map((x) => x.etiket);
  if (!gecen.length) return "Biçim denetiminden geçmeyen alanlar var; düzeltip yeniden denetleyin.";
  const kismi =
    gecen.length < xs.length
      ? ` Yalnız şu seçenekler geçti: ${gecen.join(", ")}; öbürlerinde geçmeyen alanlar var.`
      : "";
  return `${BICIM_GECTI_TEYIT}${kismi} Sonuç yalnız Akredit'in biçim kurallarına uyulduğunu söyler; içeriğin doğruluğuna ve derse uygunluğuna hoca karar verir.`;
}

const TUL_TEYIDI = "Haftalık ders saatleri (teori + uygulama + laboratuvar)";

/**
 * Ayrıştırmanın hemen ardından denetim: tarama sırasında ders başına iki çağrı yerine bir çağrı yeter.
 * Girdi denetimin şemasından geçmezse (sayfa eksik okunduysa) denetim atlanır, asistan bologna_denetle'yi çağırır.
 */
function gomuluDenetim(ders: unknown, b: AracBaglami) {
  const g = BolognaDenetleGirdisi.safeParse({ ders });
  if (!g.success) return undefined;
  const s = bolognaDenetimi(g.data, b).sonuc;
  const d = g.data.ders;
  return {
    ozet: s.ozet,
    kalanAlanSayisi: s.kalanAlanSayisi,
    doldurulacak: s.alanlar
      .filter((a) => s.doldurulacak.includes(a.no))
      .map((a) => ({ no: a.no, ad: a.ad, durum: a.durum })),
    // Yalnız hocanın bilebileceği resmî bilgi sorulur; sayfada varsa sorulmaz.
    teyitSorulacak: [
      ...(d.degerlendirme.length ? [] : ["Değerlendirme yöntem ve yüzdeleri"]),
      ...(d.kaynaklar?.length || d.kaynakSayisi ? [] : ["Kullanılan kaynaklar"]),
      // T+U+L yoksa ya da 0+0+0 ise (kayıt yok) iş yükü hesaplanamaz; haftalık saatler hocaya sorulur.
      ...((tulSaati(d.tul) ?? 0) > 0 ? [] : [TUL_TEYIDI]),
    ],
  };
}

/** Ders sayfası okunduktan sonra tarayıcıda yapılacaklar; model bu turlarda sunucuya uğramaz. */
const AYRISTIRMA_SONRASI = [
  "ADIM 1: Hocaya soru sormayın. Tarama planında ders kaldıysa ders listesine dönüp sıradakini açın.",
  "ADIM 2: Plan bittiyse bütün derslerin denetim özetinden TEK rapor yazın (obs_ders_listesi'nin raporBicimi); sayfada olmayan değerlendirme yüzdeleri, kaynaklar ve (T+U+L yoksa) haftalık ders saatleri aynı mesajda sorulur (denetim.teyitSorulacak).",
  "ADIM 3: Hoca seçince taslakları bologna_alan_rehberi ve bologna_taslak_denetle ile sormadan hazırlayın; sonra bologna_kopya_metni (birden çok derste bologna_toplu_ozet) ile tek özet ve tek kayıt onayı; yanıttaki obsAilesi'ni o araçlara aynen verin.",
  "Peşin onay varsa ADIM 1-3 yerine obs_ders_listesi'nin peşin onay adımlarını izleyin: rapor durağı ve teyit sorusu yoktur.",
];

const gomuluDenetimAlani = (ders: unknown, b: AracBaglami) => {
  const d = gomuluDenetim(ders, b);
  return d ? { denetim: d } : {};
};

/** Ders listesinden (obs_ders_listesi) bilinen kimlik bilgisi: bologna_ayristir'in dersIpucu girdisi. */
type DersIpucu = { kod: string; ad?: string | undefined; akts?: number | undefined; tul?: string | undefined };

/**
 * Sayfada olmayan kod, ad, AKTS ve T+U+L'yi ders listesinden tamamlar; sayfadaki değer hep önce gelir. 0+0+0 kayıt
 * yok demektir: yalnız sıfırdan büyük T+U+L alınır. listedenAlinan, hangi değerin sayfadan değil listeden geldiğini
 * söyler (köken; ilke 1).
 */
function ipucuIleTamamla(
  sayfa: {
    kod?: string | undefined;
    ad?: string | undefined;
    akts?: number | null | undefined;
    tul?: string | undefined;
  },
  ipucu: DersIpucu | undefined,
) {
  const tulDolu = (t: string | undefined) => (tulSaati(t) ?? 0) > 0;
  const sayfaAkts = sayfa.akts ?? null;
  const listedenAlinan = [
    ...(!sayfa.kod && ipucu?.kod ? ["kod"] : []),
    ...(!sayfa.ad && ipucu?.ad ? ["ad"] : []),
    ...(sayfaAkts === null && ipucu?.akts !== undefined ? ["akts"] : []),
    ...(!tulDolu(sayfa.tul) && tulDolu(ipucu?.tul) ? ["tul"] : []),
  ];
  return {
    kod: sayfa.kod || ipucu?.kod,
    ad: sayfa.ad || ipucu?.ad,
    akts: sayfaAkts ?? ipucu?.akts ?? null,
    tul: tulDolu(sayfa.tul) ? sayfa.tul : tulDolu(ipucu?.tul) ? ipucu?.tul : undefined,
    listedenAlinan: listedenAlinan.map((k) => GENEL_ALAN_ADLARI[k] ?? k),
  };
}

const listedenAlinanAlani = (xs: string[]) => (xs.length ? { listedenAlinan: xs } : {});

/** Proliz ders sayfasının düz metninden ayrıştırma sonucu (dolu ya da boş paket). */
function prolizMetniSonucu(
  ham: string,
  ek: { kaynaklar: string[]; yetkililer: Yetkili[]; dersIpucu?: DersIpucu | undefined },
  b: AracBaglami,
) {
  // Ön ayıklamanın metinden ayırdığı künyeler (ek.kaynaklar) "bulunan" hesabına da girsin diye ayrıştırıcıya verilir.
  const p = prolizMetniCoz(ham, ek.kaynaklar);
  const d = p.ders;
  const kaynaklar = p.kaynaklar;
  const yetkililer = [...ek.yetkililer, ...p.yetkililer];
  const t = ipucuIleTamamla(d, ek.dersIpucu);
  // 0+0+0 kayıt yok demektir: sayfadaki ya da ipucundaki sıfırdan büyük T+U+L kullanılır, yoksa alan boş kalır.
  const tulYok = t.tul === undefined;
  const ders = {
    kod: t.kod ?? "DERS",
    ...(t.ad ? { ad: t.ad } : {}),
    yariyil: d.yariyil,
    ...(t.tul ? { tul: t.tul } : {}),
    kredi: d.kredi,
    akts: t.akts,
    ...(d.guncelleme ? { guncelleme: d.guncelleme } : {}),
    amac: d.amac,
    icerik: d.icerik,
    yontem: d.yontem,
    notlar: d.notlar,
    kaynaklar,
    kaynakSayisi: kaynaklar.length,
    ...(yetkililer.length ? { yetkililer } : {}),
    ciktilar: d.ciktilar,
    degerlendirme: d.degerlendirme,
    isyuku: d.isyuku,
    dersYapisi: d.dersYapisi,
    haftalar: d.haftaKonulari.length,
    // Denetim şeması metin değer bekler; sayısal matris ayrıca katkiMatrisi'nde.
    katki: Object.fromEntries(
      Object.entries(d.katki).map(([o, s]) => [
        o,
        Object.fromEntries(p.ders.pKodlari.map((k) => [k, s[k] === undefined ? "" : String(s[k])])),
      ]),
    ),
  };
  const bosPaket = p.bulunan.length === 0 || (!d.amac && !d.icerik && !d.ciktilar.length && !d.degerlendirme.length);
  const denetimAlani = gomuluDenetimAlani(ders, b);
  // Gömülü denetim yalnız ayrıştırılan veri denetim şemasından geçerse döner (ör. 600 karakteri aşan künye satırı
  // geçmez). Yoksa "denetim hazır" denmez; aracın varsayılan adımındaki gibi bologna_denetle önerilir.
  const denetimNotu =
    "denetim" in denetimAlani
      ? "Yanıttaki denetim alanı hazırdır; bologna_denetle'yi ayrıca çağırmayın."
      : "Yanıtta denetim alanı yok (sayfadaki bir değer denetim sınırını aştı); bolognaDenetleGirdisi'ni bologna_denetle'ye verin.";
  const tulNotu = tulYok
    ? " T+U+L yok ya da 0+0+0: haftalık ders saatleri (teori + uygulama + laboratuvar) aynı TEK mesajda sorulur; peşin onayda sorulmaz, iş yükü EKSİK kalır."
    : "";
  const sonrakiAdim = `${denetimNotu} ${
    bosPaket
      ? "Boş paket: amaç, içerik, öğrenme çıktıları ve değerlendirme sayfada boş. Eksik alanları (denetim.doldurulacak) öneriyle doldurun (bologna_alan_rehberi, bologna_taslak_denetle) ve 'öneri' etiketiyle son özette gösterin. Yalnız denetim.teyitSorulacak'taki bilgiler hocaya TEK mesajda sorulur; peşin onayda sorulmaz, EKSİK bırakılır. Uydurmayın."
      : d.degerlendirme.length
        ? "Değerlendirme sayfadan okundu: hocaya sormayın; taslakta degerlendirmeDayanagi: 'sayfa' ve degerlendirmeKaniti olarak bu yanıttaki degerlendirmeKaniti metnini aynen verin. Yalnız denetim.teyitSorulacak'taki bilgiler hocaya TEK mesajda sorulur. Sonraki çağrılarda ingilizce değerini aynen verin."
        : "Değerlendirme yöntem ve yüzdeleri sayfada yok: hocaya TEK mesajda sorun (peşin onayda EKSİK bırakın), tahmin etmeyin. Sonraki çağrılarda ingilizce değerini aynen verin."
  }${tulNotu}`;
  return {
    sonuc: {
      tur: "ders",
      bicim: "proliz_duz_metin",
      obsAilesi: "proliz",
      guven: bosPaket ? "düşük" : p.bulunamayan.length <= 3 ? "yüksek" : "orta",
      bosPaket,
      ingilizce: ingilizceAlanVar(ham),
      bolognaDenetleGirdisi: { ders },
      ...denetimAlani,
      tarayiciEylemPlani: AYRISTIRMA_SONRASI,
      bilgiler: p.bilgiler,
      haftaKonulari: d.haftaKonulari,
      ...(d.degerlendirmeKaniti ? { degerlendirmeDayanagi: "sayfa", degerlendirmeKaniti: d.degerlendirmeKaniti } : {}),
      katkiMatrisi: d.katki,
      ...(Object.keys(d.katkiTum).length ? { katkiTum: d.katkiTum } : {}),
      ...(d.pKodlari.length ? { pKodlari: d.pKodlari } : {}),
      ...(!d.kod && ek.dersIpucu ? { dersKimligi: "dersIpucu" } : {}),
      ...listedenAlinanAlani(t.listedenAlinan),
      bulunan: p.bulunan.map((k) => GENEL_ALAN_ADLARI[k] ?? k),
      bulunamayan: p.bulunamayan.map((k) => GENEL_ALAN_ADLARI[k] ?? k),
    },
    kaynak: [KOD_KAYNAGI("apps/acik-mcp/src/proliz-metin.ts", "Akredit Proliz düz metin ayrıştırıcısı")],
    sonrakiAdim,
  };
}

const ayristirAraci = arac({
  ad: "bologna_ayristir",
  baslik: "Bologna sayfasını ayrıştır",
  aciklama:
    "Yapıştırılan Bologna ders sayfasını ya da program çıktıları sayfasını çözer. Önce Proliz biçimini dener, olmazsa her OBS için genel ayrıştırıcı çalışır (HTML ya da düz metin, Türkçe ya da İngilizce etiketler). Bulunan ve bulunamayan alanları, güven düzeyini söyler. Adres çekmez.",
  sonrakiAdim:
    "Yanıttaki denetim alanı varsa bologna_denetle'yi ayrıca çağırmayın: eksikler (denetim.doldurulacak) ve teyit sorulacaklar (denetim.teyitSorulacak) hazırdır. Denetim alanı yoksa ders verisini bologna_denetle'ye verin (girdi hazır: bolognaDenetleGirdisi). Sonraki çağrılarda ingilizce değerini aynen verin. Sayfada değerlendirme yüzdeleri ya da kaynaklar yoksa yalnız bunları hocaya TEK mesajda sorun; yüzdeyi tahmin etmeyin. Uygulama/lab T+U+L'den okunur (U+L > 0 ise var), sorulmaz; T+U+L yok ya da 0+0+0 ise haftalık ders saatleri (teori + uygulama + laboratuvar) aynı TEK mesajda sorulur (peşin onayda sorulmaz, iş yükü EKSİK kalır). Amaç ve içerik sayfada yoksa önden sorulmaz; 'öneri' olarak yazılıp son özette teyide sunulur.",
  kisiselVeriKapsami: BOLOGNA_KAPSAMI,
  kunyeAlanlari: BOLOGNA_KUNYE_ALANLARI,
  onAyikla: ayristirOnAyikla,
  supheliTaramasi: true,
  girdi: z.object({
    pesinOnay: z
      .string()
      .max(500)
      .optional()
      .describe("Varsa peşin onay belirteci; sayfada talimat benzeri metin görülürse kapatılır"),
    html: z
      .string()
      .min(20)
      .max(400_000)
      .optional()
      .describe("Sayfanın HTML kaynağı ya da sayfadan kopyalanan metin (Ctrl+A, Ctrl+C)"),
    metin: z.string().min(20).max(400_000).optional().describe("Sayfadan kopyalanan düz metin; html yerine"),
    // Sayfadan ayıklanan künyeler buraya gelir; sayfadaki metin kısaltılmaz (inceleme 2026-12, review/1: 600
    // karakteri aşan tek künye bütün çağrıyı düşürüyordu). Denetim girdisinin 600 sınırını aşan künyede denetim
    // dönmez ve bologna_denetle önerilir (aşağıda).
    kaynaklar: z.array(z.string().max(2000)).max(60).optional().describe("Ayrıca verilen künyeler"),
    yetkililer: z.array(YetkiliSemasi).max(20).optional().describe("Sayfadaki görev satırları, olduğu gibi"),
    tur: z.enum(["otomatik", "ders", "program_ciktilari"]).default("otomatik"),
    dersIpucu: z
      .object({
        kod: z.string().trim().min(1).max(30),
        ad: z.string().trim().max(200).optional(),
        akts: z.number().min(0).max(60).optional(),
        tul: z
          .string()
          .trim()
          .max(20)
          .optional()
          .describe("Ders listesindeki T+U+L, ör. '2+1+0'. 0+0+0 kayıt yok demektir."),
      })
      .optional()
      .describe(
        "Ders listesinden bilinen kod ve ad (obs_ders_listesi taramaPlani); listede görünüyorsa AKTS ve T+U+L. Sayfada yoksa bunlar kullanılır ve yanıtta listedenAlinan olarak belirtilir; boş pakette ders kodu ve adı sayfada görünmez.",
      ),
    sayfaIpucu: z
      .object({ prolizMetni: z.boolean(), ingilizce: z.boolean() })
      .optional()
      .describe("Sunucu doldurur; göndermeyin"),
  }),
  calistir: ({ html, metin, kaynaklar = [], yetkililer = [], tur, dersIpucu, sayfaIpucu }, b) => {
    if (!html && !metin) throw new AracHatasi("Sayfanın HTML'ini ya da metnini yapıştırın.");
    const kaynakAlani = {
      ...(kaynaklar.length ? { kaynaklar, kaynakSayisi: kaynaklar.length } : {}),
      ...(yetkililer.length ? { yetkililer } : {}),
    };
    if (html && prolizMi(html)) {
      const programMi =
        tur === "program_ciktilari" || (tur === "otomatik" && !/İş Yükü|Workload|Yarıyıl Çalışmaları/iu.test(html));
      if (programMi) {
        const pc = programCiktilari(html);
        if (!pc.length) throw new AracHatasi("Program çıktıları okunamadı. Sayfa biçimi tanınmadı.");
        return {
          sonuc: { tur: "program_ciktilari", bicim: "proliz", programCiktilari: pc, pKodlari: pc.map((p) => p.kod) },
          kaynak: [KAYNAK_AYRISTIRICI],
          sonrakiAdim:
            "P kodlarını bologna_denetle (programCiktilari) ve bologna_taslak_denetle (programCiktilari) çağrılarında kullanın.",
        };
      }
      const d = dersSayfasiCoz(html);
      // Proliz sayfasında görünmeyen metin alanları genel ayrıştırıcıdan tamamlanır.
      const g = genelAyristir(html, kaynaklar.length);
      const t = ipucuIleTamamla(
        { kod: d.kod ?? g.ders.kod, ad: d.ad || g.ders.ad ? (d.ad ?? g.ders.ad) : undefined, akts: d.akts, tul: d.tul },
        dersIpucu,
      );
      const tul = t.tul ?? d.tul;
      const ders = {
        kod: t.kod ?? "DERS",
        ...(t.ad ? { ad: t.ad } : {}),
        yariyil: d.yariyil,
        ...(tul ? { tul } : {}),
        kredi: d.kredi,
        akts: t.akts,
        ...(d.guncelleme ? { guncelleme: d.guncelleme } : {}),
        ...(g.ders.amac ? { amac: g.ders.amac } : {}),
        ...(g.ders.icerik ? { icerik: g.ders.icerik } : {}),
        ...(g.ders.yontem ? { yontem: g.ders.yontem } : {}),
        ...(g.ders.notlar ? { notlar: g.ders.notlar } : {}),
        ...kaynakAlani,
        ciktilar: d.ciktilar ?? [],
        degerlendirme: d.degerlendirme ?? [],
        isyuku: d.isyuku ?? [],
        dersYapisi: d.dersYapisi ?? [],
        haftalar: d.haftalar ?? 0,
        katki: d.katki ?? {},
      };
      const bulunamayan = [
        ...(ders.amac ? [] : ["amac"]),
        ...(ders.icerik ? [] : ["icerik"]),
        ...(ders.yontem ? [] : ["yontem"]),
        ...(ders.notlar ? [] : ["notlar"]),
        ...(kaynaklar.length ? [] : ["kaynaklar"]),
      ];
      return {
        sonuc: {
          tur: "ders",
          bicim: "proliz",
          obsAilesi: "proliz",
          guven: "yüksek",
          ingilizce: sayfaIpucu?.ingilizce ?? ingilizceAlanVar(html),
          bolognaDenetleGirdisi: { ders },
          ...gomuluDenetimAlani(ders, b),
          tarayiciEylemPlani: AYRISTIRMA_SONRASI,
          ...listedenAlinanAlani(t.listedenAlinan),
          bulunamayan: bulunamayan.map((k) => GENEL_ALAN_ADLARI[k] ?? k),
          okunamayan: bulunamayan.length
            ? [
                "Bu alanlar sayfada görünmedi. Tarayıcı aracınız varsa OBS düzenleme ekranından okuyun. Yoksa önden sormayın: kaynaklar teyit sorusuyla birlikte sorulur, öbürleri 'öneri' olarak yazılıp son özette teyide sunulur.",
              ]
            : [],
        },
        kaynak: [KAYNAK_AYRISTIRICI],
      };
    }
    const ham = html ?? metin ?? "";
    if (prolizSayfaMetniMi(ham)) return prolizMetniSonucu(ham, { kaynaklar, yetkililer, dersIpucu }, b);
    const g = genelAyristir(ham, kaynaklar.length);
    if (g.bulunan.length < 2)
      throw new AracHatasi(
        "Sayfa tanınmadı: ders alanlarından en çok biri bulundu. Ders bilgi paketi sayfasının tamamını yapıştırın (sayfada Ctrl+A, Ctrl+C, sonra buraya Ctrl+V) ya da alanları tek tek yazın.",
      );
    const { haftaKonulari, ...dersAlanlari } = g.ders;
    const t = ipucuIleTamamla(g.ders, dersIpucu);
    const tul = t.tul ?? g.ders.tul;
    const ders = {
      ...dersAlanlari,
      kod: t.kod ?? "DERS",
      ...(t.ad ? { ad: t.ad } : {}),
      akts: t.akts,
      ...(tul ? { tul } : {}),
      ...kaynakAlani,
    };
    return {
      sonuc: {
        tur: "ders",
        bicim: (sayfaIpucu?.prolizMetni ?? prolizMetniMi(ham)) ? "proliz_duz_metin" : "genel",
        // Kopya metni ve peşin onay bu alana bakar: Proliz dışında otomatik kayıt yoktur (konsey 2026-12 madde 2).
        obsAilesi: (sayfaIpucu?.prolizMetni ?? prolizMetniMi(ham)) ? "proliz" : "genel",
        guven: g.guven,
        ingilizce: sayfaIpucu?.ingilizce ?? ingilizceAlanVar(ham),
        bolognaDenetleGirdisi: { ders },
        ...gomuluDenetimAlani(ders, b),
        tarayiciEylemPlani: AYRISTIRMA_SONRASI,
        bilgiler: g.bilgiler,
        haftaKonulari,
        ...(g.uyarilar.length ? { okumaUyarilari: g.uyarilar } : {}),
        ...listedenAlinanAlani(t.listedenAlinan),
        bulunan: g.bulunan.map((k) => GENEL_ALAN_ADLARI[k] ?? k),
        bulunamayan: g.bulunamayan.map((k) => GENEL_ALAN_ADLARI[k] ?? k),
        not:
          g.guven === "yüksek"
            ? "Genel ayrıştırıcı alanların çoğunu buldu. Okunan değerleri son özette 'sayfa' dayanağıyla gösterin; hoca orada doğrular."
            : "Genel ayrıştırıcı bazı alanları bulamadı. Bulunanları son özette gösterin; bulunamayanları tarayıcıyla OBS düzenleme ekranından okuyun ya da 'öneri' olarak yazıp son özette teyide sunun. Yalnız değerlendirme, kaynaklar ve (T+U+L yoksa) haftalık ders saatleri hocaya sorulur.",
      },
      kaynak: [KOD_KAYNAGI("apps/acik-mcp/src/genel-ayristir.ts", "Akredit genel Bologna ayrıştırıcısı")],
    };
  },
});

// ---------------------------------------------------------------- bologna_durum

/** Tamamlanmış sayılmak için dolu ve kurala uygun olması gereken alanlar. */
const ZORUNLU_ALANLAR: AlanKodu[] = [
  "amac",
  "icerik",
  "yontem",
  "notlar",
  "ciktilar",
  "degerlendirme",
  "isyuku",
  "haftalar",
  "kaynaklar",
];

const durumAraci = arac({
  ad: "bologna_durum",
  baslik: "Bologna paketi ne kadar tamam",
  aciklama:
    "Hazırlanan taslak alanların bütününe bakar: hangi zorunlu alan tamam, hangisi eksik ya da kurala uymuyor, kaç alan kaldı. Eksik kalmadıysa biçim denetiminden geçti der. Bütün alanlar yazılınca, OBS'ye yazmadan önce çağrılır.",
  sonrakiAdim:
    "Kalan alanları hocaya sormadan tamamlayın ya da düzeltin (bologna_alan_rehberi, bologna_taslak_denetle) ve yeniden denetleyin; ara rapor vermeyin. Yalnız hocanın bilebileceği resmî bilgi (değerlendirme, kullanılan kaynak, T+U+L yoksa haftalık ders saatleri) eksikse onu TEK mesajda sorun. Kalan yoksa OBS'ye yazma adımına geçin.",
  kisiselVeriKapsami: BOLOGNA_KAPSAMI,
  kunyeAlanlari: BOLOGNA_KUNYE_ALANLARI,
  girdi: z.object({
    ders: DersTemeli,
    alanlar: TaslakAlanlari,
    programCiktilari: z
      .array(z.string().max(10))
      .max(40)
      .optional()
      .describe("Verilirse katkı tablosu da zorunlu alan sayılır"),
    ingilizce: z.boolean().default(false).describe("bologna_ayristir'in ingilizce değeri"),
  }),
  calistir: ({ ders, alanlar, programCiktilari, ingilizce }) => {
    const zorunlu: AlanKodu[] = [...ZORUNLU_ALANLAR, ...(programCiktilari?.length ? (["katki"] as const) : [])];
    const b = alanBulgulari(ders, alanlar, { ingilizce, programCiktilari });
    const dolu = (a: AlanKodu) =>
      a === "kaynaklar"
        ? Boolean(alanlar.kaynaklar?.length ?? alanlar.kaynakSayisi)
        : alanlar[a as keyof TaslakAlanlariT] !== undefined;
    const satirlar = zorunlu.map((a, i) => {
      const hatalar = (b.get(a) ?? []).filter(engelMi).map((x) => x.aciklama);
      const durum = !dolu(a) ? "eksik" : hatalar.length ? "kurala_uymuyor" : "tamam";
      return { no: i + 1, alan: a, ad: ALANLAR[a].ad, durum, nedenler: hatalar };
    });
    const genel = (b.get("genel") ?? []).filter(engelMi).map((x) => x.aciklama);
    const kalan = satirlar.filter((s) => s.durum !== "tamam");
    const tamamlandi = kalan.length === 0 && genel.length === 0;
    const teyitBekleyen = [
      ...(alanlar.degerlendirme && !degerlendirmeTeyitli(alanlar) ? ["Değerlendirme yöntem ve yüzdeleri"] : []),
    ];
    return {
      sonuc: {
        bicimDenetimi: tamamlandi ? "geçti" : "geçmedi",
        icerikTeyidi: "hoca",
        kalanAlanSayisi: kalan.length,
        teyitBekleyen,
        ozet: tamamlandi
          ? `${BICIM_GECTI_TEYIT} Zorunlu alanların hepsi dolu ve biçim kurallarına uyuyor.${teyitBekleyen.length ? ` Teyit bekleyen: ${teyitBekleyen.join(", ")}.` : ""}`
          : `${kalan.length} alan kaldı: ${kalan.map((s) => s.ad).join(", ")}.`,
        alanlar: satirlar,
        genelEksikler: genel,
        istegeBagli: ["Ders yapısı", "Sürdürülebilir Kalkınma Amaçları", "Ön koşul"].filter(
          (ad) =>
            !(
              (ad === "Ders yapısı" && alanlar.dersYapisi) ||
              (ad === "Sürdürülebilir Kalkınma Amaçları" && alanlar.ska) ||
              (ad === "Ön koşul" && alanlar.onKosul !== undefined)
            ),
        ),
        hesap: bolognaHesabi(ders, alanlar),
        hatirlatma:
          "Dersin Yetkilileri alanına dokunulmaz. OBS'ye yazmadan önce alan alan önceki ve yeni değer özeti gösterilir; hoca bir kez 'kaydet' der. Kayıttan sonra sayfa geri okunur ve obs_karsilastir ile doğrulanır.",
      },
      kaynak: [KAYNAK_KURALLAR],
      ...(tamamlandi
        ? {
            sonrakiAdim:
              "Hocaya ara özet gösterip 'devam' beklemeyin; hemen bologna_kopya_metni ile yazma paketini alın (sayfadaki önceki değerleri oncekiDegerler olarak verin). Tek mesajda önceki → yeni tablosunu gösterip sorun: 1) OBS'ye yaz ve kaydet (bu seçim 'kaydet' onayıdır) 2) formu doldur, Kaydet'e ben basayım 3) alan alan kopya metni ver. Değiştirmek istenen alan varsa numarası yazılır.",
          }
        : {}),
    };
  },
});

// ---------------------------------------------------------------- is_yuku_oner

/**
 * Değerlendirme kalemi → iş yükü satırı. Yalnız sayfadaki (ya da hocanın verdiği) değerlendirme kalemlerinden
 * satır kurulur; derste olmayan etkinlik (ör. ödev yoksa ödev satırı) eklenmez (dış inceleme 2026-11-05).
 */
const ETKINLIK_ESLEME: [RegExp, string][] = [
  [/kısa ?sınav|quiz/iu, "Kısa Sınav Hazırlık"],
  [/ara ?sınav|vize|midterm/iu, "Ara Sınav Hazırlık"],
  [/yarıyıl sonu|final|dönem sonu|genel sınav/iu, "Yarıyıl Sonu Sınavı Hazırlık"],
  [/ödev|homework|assignment/iu, "Ödev"],
  [/proje|project/iu, "Proje"],
  [/laboratuvar|\blab\b|uygulama|practice/iu, "Uygulama / Laboratuvar Hazırlık"],
  [/sunum|seminer|presentation/iu, "Sunum Hazırlık"],
  [/rapor|report/iu, "Rapor Hazırlık"],
];

export interface DegerlendirmeKalemi {
  ad: string;
  sayi?: number | null | undefined;
  katki?: number | null | undefined;
}

interface Etkinlik {
  ad: string;
  sayi: number;
  agirlik: number;
  kaynak: string;
}

/** Değerlendirme kalemlerini iş yükü etkinliklerine çevirir. Eşleşmeyen kalem satır üretmez. */
export function etkinliklereCevir(deg: readonly DegerlendirmeKalemi[]): Etkinlik[] {
  const harita = new Map<string, Etkinlik>();
  for (const k of deg) {
    const es = ETKINLIK_ESLEME.find(([re]) => re.test(k.ad));
    if (!es) continue;
    const sayi = Math.max(1, Math.round(k.sayi ?? 1));
    const agirlik = k.katki && k.katki > 0 ? k.katki : 1;
    const onceki = harita.get(es[1]);
    if (onceki) {
      onceki.sayi += sayi;
      onceki.agirlik += agirlik;
      onceki.kaynak += `, ${k.ad}`;
    } else harita.set(es[1], { ad: es[1], sayi, agirlik, kaynak: `Değerlendirme kalemi: ${k.ad}` });
  }
  return [...harita.values()];
}

const IS_YUKU_BICIMLERI: { ad: string; aciklama: string; haftalikPay: number }[] = [
  {
    ad: "Dengeli",
    aciklama: "Kalan saatin %60'ı haftalık çalışmaya, kalanı değerlendirme etkinliklerine.",
    haftalikPay: 0.6,
  },
  {
    ad: "Etkinlik ağırlıklı",
    aciklama: "Kalan saatin %45'i haftalık çalışmaya, kalanı değerlendirme etkinliklerine.",
    haftalikPay: 0.45,
  },
  {
    ad: "Haftalık çalışma ağırlıklı",
    aciklama: "Kalan saatin %75'i haftalık çalışmaya, kalanı değerlendirme etkinliklerine.",
    haftalikPay: 0.75,
  },
];

export interface IsYukuSatiri {
  ad: string;
  sayi: number;
  sure: number;
  /** Değerin nereden geldiği: "sayfa (T+U+L)", "Değerlendirme kalemi: ..." ya da "Akredit önerisi". */
  kaynak: string;
  /** Hesabın varsayımı; hoca teyit eder. */
  varsayim: string;
}

/**
 * İş yükü dağılım önerileri (deterministik). Satırlar yalnız ders süresi, haftalık çalışma ve verilen değerlendirme
 * kalemlerinden kurulur. Kurum değeri (bolen) verildiyse toplam tam AKTS × bolen olmaya çalışılır; verilmediyse
 * AKTS × 30 hedeflenir ve AKTS başına 25-30 saat aralığı kabul edilir.
 */
export function isYukuDagilimlari(
  akts: number,
  tul: string,
  hafta = 14,
  bolen?: number,
  degerlendirme?: readonly DegerlendirmeKalemi[],
) {
  const saat = tulSaati(tul);
  if (saat === null) throw new AracHatasi("T+U+L '2+1+0' biçiminde olmalı.");
  const hedef = Math.round(akts * (bolen ?? 30));
  const aralik: [number, number] = bolen ? [hedef, hedef] : [Math.round(akts * 25), hedef];
  const dersSuresi = hafta * saat;
  const kalan = hedef - dersSuresi;
  if (kalan < 0)
    throw new AracHatasi(
      `Ders süresi (${hafta} x ${saat} = ${dersSuresi} saat) hedefi (${hedef} saat) aşıyor. AKTS ya da T+U+L bilgisini bölüm başkanlığıyla denetleyin; AKTS'yi siz değiştirmeyin.`,
    );
  const etkinlikler = etkinliklereCevir(degerlendirme ?? []);
  const bicimler = etkinlikler.length
    ? IS_YUKU_BICIMLERI
    : [
        {
          ad: "Yalnız haftalık çalışma",
          aciklama: "Değerlendirme kalemi verilmediği için etkinlik satırı eklenmedi.",
          haftalikPay: 1,
        },
      ];
  return bicimler.map((b, i) => {
    const satirlar: IsYukuSatiri[] = [
      { ad: "Ders Süresi", sayi: hafta, sure: saat, kaynak: "sayfa (T+U+L)", varsayim: `${hafta} hafta x T+U+L` },
    ];
    const haftalik = Math.floor((kalan * b.haftalikPay) / hafta);
    if (haftalik > 0)
      satirlar.push({
        ad: "Sınıf Dışı Ders Çalışma Süresi",
        sayi: hafta,
        sure: haftalik,
        kaynak: "Akredit önerisi",
        varsayim: `Kalan saatin yaklaşık %${Math.round(b.haftalikPay * 100)}'i haftalık çalışmaya`,
      });
    let dagitilan = haftalik * hafta;
    const toplamAgirlik = etkinlikler.reduce((t, e) => t + e.agirlik, 0);
    const etkinlikSaati = kalan - dagitilan;
    etkinlikler.forEach((e, j) => {
      const son = j === etkinlikler.length - 1;
      const pay = son ? kalan - dagitilan : Math.round((etkinlikSaati * e.agirlik) / toplamAgirlik);
      const sure = Math.floor(pay / e.sayi);
      if (sure <= 0) return;
      satirlar.push({
        ad: e.ad,
        sayi: e.sayi,
        sure,
        kaynak: e.kaynak,
        varsayim: "Saat, değerlendirmedeki katkı yüzdesiyle orantılı (Akredit önerisi)",
      });
      dagitilan += sure * e.sayi;
    });
    const toplam = satirlar.reduce((t, x) => t + x.sayi * x.sure, 0);
    return {
      secenek: i + 1,
      ad: b.ad,
      aciklama: b.aciklama,
      etiket: "öneri",
      isyuku: satirlar,
      toplam,
      hedef,
      kabulAraligi: aralik,
      tamEsit: toplam === hedef,
      aralikta: toplam >= aralik[0] && toplam <= aralik[1],
    };
  });
}

const isYukuOnerAraci = arac({
  ad: "is_yuku_oner",
  baslik: "AKTS iş yükü önerisi",
  aciklama:
    "AKTS, T+U+L ve sayfadaki değerlendirme kalemlerinden iş yükü dağılımı ÖNERİR. Yalnız derste olan etkinliklere satır açar (ödev yoksa ödev satırı yok); her satırda kaynak ve varsayım yazar. Sayfadan okunan iş yükü verilirse ayrı gösterir, öneriyle karıştırmaz. Hesap deterministiktir; AKTS'yi değiştirmez.",
  sonrakiAdim:
    "Sayfadaki iş yükü AKTS hedef aralığındaysa onu koruyun. Değilse ilk öneriyi ('öneri' etiketiyle) doğrudan taslağa alıp bologna_taslak_denetle ile denetleyin; hocaya ayrı mesajda iş yükü seçeneği sormayın, son özette varsayımıyla gösterin. Değerlendirme kalemleri bilinmiyorsa uydurmayın.",
  kisiselVeriKapsami: BOLOGNA_KAPSAMI,
  girdi: z.object({
    akts: z.number().min(1).max(60),
    tul: TUL.describe("ör. '2+1+0'"),
    hafta: z.number().int().min(10).max(20).default(14),
    bolen: z
      .number()
      .int()
      .min(20)
      .max(40)
      .optional()
      .describe("Kurumun AKTS başına saati; verilmezse AKTS x 30 hedeflenir, 25-30 aralığı kabul edilir"),
    degerlendirme: z
      .array(
        z.object({
          ad: z.string().max(200),
          sayi: z.number().min(0).max(50).nullable().optional(),
          katki: z.number().min(0).max(100).nullable().optional(),
        }),
      )
      .max(20)
      .optional()
      .describe("Sayfadaki (ya da hocanın söylediği) değerlendirme kalemleri; yalnız bunlara etkinlik satırı açılır"),
    sayfaIsYuku: z
      .array(z.object({ ad: z.string().max(200), sayi: z.number().min(0).max(100), sure: z.number().min(0).max(200) }))
      .max(30)
      .optional()
      .describe("Sayfadan okunan mevcut iş yükü satırları; öneriden ayrı gösterilir"),
  }),
  calistir: ({ akts, tul, hafta, bolen, degerlendirme, sayfaIsYuku }) => {
    const secenekler = isYukuDagilimlari(akts, tul, hafta, bolen, degerlendirme);
    const sayfa = sayfaIsYuku?.length
      ? {
          satirlar: sayfaIsYuku.map((x) => ({ ...x, toplam: yuvarla(x.sayi * x.sure, 2), kaynak: "sayfa" })),
          toplam: yuvarla(
            sayfaIsYuku.reduce((t, x) => t + x.sayi * x.sure, 0),
            2,
          ),
        }
      : null;
    return {
      sonuc: {
        hedef: bolen
          ? `${akts} AKTS x ${bolen} (kurum değeri) = ${Math.round(akts * bolen)} saat`
          : `${akts} AKTS için ${Math.round(akts * 25)}-${Math.round(akts * 30)} saat (AKTS başına 25-30); öneriler ${Math.round(akts * 30)} saati hedefler`,
        sayfadanOkunan: sayfa,
        secenekler,
        ...(degerlendirme?.length
          ? {}
          : {
              eksik:
                "Değerlendirme kalemleri verilmedi: sınav hazırlığı, ödev ya da proje satırı eklenmedi. Sayfadan okuyun ya da hocaya sorun, sonra aracı yeniden çağırın.",
            }),
        not: "Önerilen dağılım ile sayfadan okunan değer ayrıdır. Oranlar Akredit önerisidir; hoca teyit eder.",
        resmiDayanak: RESMI_DAYANAK,
      },
      kaynak: [KAYNAK_KURALLAR],
    };
  },
});

// ---------------------------------------------------------------- obs_karsilastir

const ADLI_VARLIK: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
/** HTML varlıklarını çözer (&amp;, &lt;, &#38;, &#x26;); bilinmeyen varlık olduğu gibi kalır. */
const varlikCoz = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/giu, (m, v: string) => {
    if (v[0] === "#") {
      const n = v[1] === "x" || v[1] === "X" ? Number.parseInt(v.slice(2), 16) : Number.parseInt(v.slice(1), 10);
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m;
    }
    return ADLI_VARLIK[v.toLowerCase()] ?? m;
  });
const kucukVeSade = (s: string) =>
  s
    .toLocaleLowerCase("tr")
    .replace(/[\s\u00a0]+/gu, " ")
    .trim();
/** Sayfa metni: etiketler atılır, sonra varlıklar çözülür (çözülen &lt;...&gt; metin olarak kalır). */
const sadeMetin = (s: string) =>
  kucukVeSade(varlikCoz(s.replace(/<(script|style)\b[\s\S]*?<\/\1>/giu, " ").replace(/<[^>]*>/gu, " ")));
/** Etiket atmadan sadeleştirme: beklenen değer ve düz metin olarak geri okunan sayfa için (konsey2 madde 10). */
const etiketsizSade = (s: string) => kucukVeSade(varlikCoz(s));
/** Beklenen değeri satır satır karşılaştırılabilir parçalara böler (sekme boşluk sayılır; tablo satırı tek parça). */
const parcalar = (deger: string) =>
  deger
    .split(/\n+/u)
    .map(etiketsizSade)
    .filter((x) => x.length > 0);

/** Değer sayfada kelime sınırlı tam eşleşmeyle geçiyor mu (BIL101, BIL1012 içinde geçmiş sayılmaz). */
const tamGecer = (sayfa: string, deger: string) => {
  const kacisli = deger.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}])${kacisli}(?![\\p{L}\\p{N}])`, "u").test(sayfa);
};
/** Kimlik için fazla kısa ya da yalnız yıl olan değer: tam eşleşse de hangi ders olduğunu kanıtlamaz. */
const kimlikIcinKisa = (deger: string) =>
  deger.replace(/\s/gu, "").length < 4 || /^\d{4}(\s*[-/]\s*\d{4})?$/u.test(deger.trim());

type Dogrulama = "dogrulandi" | "farkli" | "dogrulanamadi";

/**
 * Sayfanın başka bir yerinde rastlantıyla geçebilecek parça: tek kelime ve 4 karakterden kısa ya da yalnız
 * rakam ("5", "120"). Böyle parça yalnız alan etiketinin hemen yanında bulunursa eşleşmiş sayılır (konsey3 madde 1).
 */
const rastlantiyaAcik = (parca: string) => !/\s/u.test(parca) && (parca.length < 4 || /^[\d.,]+$/u.test(parca));
const kacir = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
/** Değer, alan etiketinin hemen ardından (arada yalnız boşluk, ":" ya da "-") kelime sınırlı geçiyor mu. */
const etiketYanindaGecer = (sayfa: string, etiket: string, deger: string) =>
  etiket.length > 0 &&
  new RegExp(`(?<![\\p{L}\\p{N}])${kacir(etiket)}\\s*[:\\-]?\\s*${kacir(deger)}(?![\\p{L}\\p{N}])`, "u").test(sayfa);

/**
 * OBS'ye yazılan alanları geri okunan sayfa metniyle karşılaştırır. Ders kodu ya da dönem farklıysa ya da
 * doğrulanamıyorsa durur: yanlış derse yazılmış olabilir (konsey 2026-12 madde 2). Kod ve dönem kelime sınırlı
 * tam eşleşmeyle aranır; kısa ya da yalnız yıl olan değer ve geri okunmamış ders kodu "doğrulanamadı" sayılır.
 */
export function obsKarsilastir(g: {
  dersKodu: string;
  donem?: string | undefined;
  beklenen: { alan: string; deger: string }[];
  geriOkunan: { metin: string; dersKodu?: string | undefined; donem?: string | undefined };
}) {
  const sayfa = sadeMetin(g.geriOkunan.metin);
  // Etiket atmadan karşılaştırma yalnız düz metin geri okumada: HTML'de etiket adı ve öznitelik ("td", "p",
  // colspan="6") kısa beklenen değerle eşleşmesin. HTML'deki &lt;...&gt; metni sadeMetin'de zaten korunur.
  // HTML sayılması için kapanış etiketi ya da öznitelikli etiket gerekir; "a <b> c" gibi düz metin HTML değildir.
  const htmlMi = /<\/[a-z]|<[a-z][\w:-]*\s[^>]*=/iu.test(g.geriOkunan.metin);
  const sayfaDuz = htmlMi ? "" : etiketsizSade(g.geriOkunan.metin);
  const nedenler: string[] = [];
  const kod = sadeMetin(g.dersKodu);
  let kodDogrulama: Dogrulama;
  if (kodBilinmiyor(g.dersKodu)) {
    kodDogrulama = "dogrulanamadi";
    nedenler.push("Ders kodu bilinmiyor (yer tutucu); hangi derse yazıldığı doğrulanamaz.");
  } else if (kimlikIcinKisa(kod)) {
    kodDogrulama = "dogrulanamadi";
    nedenler.push(`Ders kodu (${g.dersKodu}) çok kısa; hangi derse yazıldığı doğrulanamaz.`);
  } else if (g.geriOkunan.dersKodu === undefined) {
    kodDogrulama = "dogrulanamadi";
    nedenler.push("Sayfanın başlığındaki ders kodu geri okunmadı; hangi derse yazıldığı doğrulanamaz.");
  } else if (sadeMetin(g.geriOkunan.dersKodu) !== kod) {
    kodDogrulama = "farkli";
    nedenler.push(`Geri okunan sayfanın ders kodu (${g.geriOkunan.dersKodu}) beklenenden (${g.dersKodu}) farklı.`);
  } else if (!tamGecer(sayfa, kod)) {
    kodDogrulama = "farkli";
    nedenler.push(`Geri okunan sayfada ders kodu (${g.dersKodu}) görünmüyor.`);
  } else kodDogrulama = "dogrulandi";
  let donemDogrulama: Dogrulama | "yok" = "yok";
  if (g.donem) {
    const d = sadeMetin(g.donem);
    if (kimlikIcinKisa(d)) {
      donemDogrulama = "dogrulanamadi";
      nedenler.push(`Dönem (${g.donem}) yalnız yıl ya da çok kısa; doğrulanamaz.`);
    } else if (g.geriOkunan.donem !== undefined && sadeMetin(g.geriOkunan.donem) !== d) {
      donemDogrulama = "farkli";
      nedenler.push(`Geri okunan sayfanın dönemi (${g.geriOkunan.donem}) beklenenden (${g.donem}) farklı.`);
    } else if (g.geriOkunan.donem === undefined && !tamGecer(sayfa, d)) {
      donemDogrulama = "farkli";
      nedenler.push(`Geri okunan sayfada dönem (${g.donem}) görünmüyor.`);
    } else donemDogrulama = "dogrulandi";
  }
  const alanlar = g.beklenen.map((b) => {
    const p = parcalar(b.deger);
    const eksik = p.filter((x) => !tamGecer(sayfa, x) && !tamGecer(sayfaDuz, x));
    const etiket = etiketsizSade(b.alan);
    const yanindaDegil = p.filter(
      (x) => rastlantiyaAcik(x) && !etiketYanindaGecer(sayfa, etiket, x) && !etiketYanindaGecer(sayfaDuz, etiket, x),
    );
    return {
      alan: b.alan,
      durum:
        p.length === 0
          ? ("bos" as const)
          : eksik.length
            ? ("farkli" as const)
            : yanindaDegil.length
              ? ("dogrulanamadi" as const)
              : ("eslesti" as const),
      eksikParcalar: eksik.slice(0, 3).map((x) => (x.length > 120 ? `${x.slice(0, 117)}...` : x)),
      eksikParcaSayisi: eksik.length,
    };
  });
  return {
    dur: nedenler.length > 0,
    nedenler,
    kodDogrulama,
    donemDogrulama,
    eslesen: alanlar.filter((a) => a.durum === "eslesti").length,
    farkli: alanlar.filter((a) => a.durum === "farkli").length,
    dogrulanamayan: alanlar.filter((a) => a.durum === "dogrulanamadi").length,
    alanlar,
  };
}

const obsKarsilastirAraci = arac({
  ad: "obs_karsilastir",
  baslik: "OBS'ye yazılanı geri okuyup doğrula",
  aciklama:
    "OBS'ye kaydettikten sonra sayfa geri okunur; bu araç beklenen alanları (bologna_kopya_metni'nin obsKarsilastirGirdisi) geri okunan sayfa metniyle karşılaştırır ve farkları döndürür. Ders kodu ya da dönem değişmişse dur der. OBS'ye yazmaz.",
  sonrakiAdim:
    "dur true ise yazmayı hemen bırakın, toplu kayıttaysa sonraki derslere de geçmeyin ve hocaya nedenini söyleyin. Farklı alan varsa önce sormadan bir kez toparlayın: o sekmenin Kaydet'ine basılmamışsa basın ya da onaylanan AYNI değeri yeniden yazın, sonra geri okuyup yeniden karşılaştırın. Metni kısaltmak ya da değiştirmek gerekiyorsa bu yeni içeriktir: hocaya alan alan gösterip onay alın. Hepsi eşleştiyse 'Kaydedildi ve geri okunarak doğrulandı' deyin ve toplu kayıttaysa sormadan sonraki derse geçin. Onaya Gönder'e hoca basar.",
  kisiselVeriKapsami: BOLOGNA_KAPSAMI,
  kunyeAlanlari: ["beklenen"],
  // Geri okunan sayfa da dış metindir (konsey2 madde 11).
  supheliTaramasi: true,
  onAyikla: (g) => {
    const o = g as { geriOkunan?: { metin?: unknown } } | null;
    const m = o?.geriOkunan?.metin;
    if (typeof m !== "string") return { girdi: g, atilan: [] };
    const giris = girisBilgisiAyikla(m);
    // Görev satırları (Dersi Verenler, Koordinatör) karşılaştırılmaz; kişi verisi taşınmasın diye atılır.
    const satir = bolognaSatirAyikla(giris.metin);
    return {
      girdi: { ...(g as object), geriOkunan: { ...o?.geriOkunan, metin: satir.html } },
      atilan: giris.atildi ? ["oturum ve parola alanları"] : [],
    };
  },
  girdi: z.object({
    dersKodu: z.string().trim().min(1).max(30),
    donem: z.string().trim().max(40).optional(),
    beklenen: z
      .array(z.object({ alan: z.string().max(120), deger: z.string().max(20_000) }))
      .min(1)
      .max(40),
    geriOkunan: z.object({
      metin: z.string().min(20).max(400_000).describe("Kayıttan sonra sayfadan okunan metin ya da HTML"),
      dersKodu: z
        .string()
        .trim()
        .max(30)
        .optional()
        .describe("Sayfanın başlığından okunan ders kodu; verilmezse sonuç doğrulanamadı olur ve yazma durur"),
      donem: z.string().trim().max(40).optional().describe("Sayfadan okunan dönem"),
    }),
  }),
  calistir: (g) => {
    const sonuc = obsKarsilastir(g);
    return {
      sonuc,
      kaynak: [KOD_KAYNAGI("apps/acik-mcp/src/bologna.ts", "Akredit OBS geri okuma karşılaştırması")],
      hocayaSimdiSor: sonuc.dur,
      ...(sonuc.dur
        ? {
            sonrakiAdim:
              "Yazmayı durdurun: ders kodu ya da dönem beklenenden farklı ya da doğrulanamadı. Hocaya nedenini söyleyin, başka alana yazmayın.",
          }
        : {}),
    };
  },
});

// ---------------------------------------------------------------- bologna_kopya_metni

const SEKME_SIRASI = [
  "Ders Bilgileri",
  "Öğrenme Çıktıları",
  "Ders Akışı",
  "Prg.Çıktısına Katkısı",
  "Sür. Kalkınma Amaçları",
  "Diğer Kaynaklar",
];

/**
 * Değerlendirme yüzdesi kod kapısı (ilke 2-3): dayanak 'sayfa' ya da 'hoca' olsa da her katkı yüzdesi verilen
 * kanıt metninde (sayfa tablosu ya da hocanın yanıtı) ayrı bir sayı olarak geçmelidir. Model beyanına güvenilmez.
 */
export function degerlendirmeTeyitli(a: {
  degerlendirme?: { katki: number }[] | undefined;
  degerlendirmeDayanagi?: string | undefined;
  degerlendirmeKaniti?: string | undefined;
}): boolean {
  if (a.degerlendirmeDayanagi !== "sayfa" && a.degerlendirmeDayanagi !== "hoca") return false;
  if (!a.degerlendirme?.length) return true;
  const sayilar = new Set(
    (a.degerlendirmeKaniti ?? "").match(/\d+(?:[.,]\d+)?/gu)?.map((x) => Number(x.replace(",", "."))),
  );
  return a.degerlendirme.every((x) => sayilar.has(x.katki));
}

/** Peşin onay varken yazma adımı: durak yok, sonda tek rapor. */
/**
 * Kod bulunamayınca ders verisinde yer tutucu (ayrıştırma ve denetim için). OBS'ye yazmada kullanılmaz: "ders"
 * sözcüğü her Bologna sayfasında geçtiği için yanlış derse yazma koruması (obs_karsilastir) bununla hep geçerdi
 * (inceleme 2026-12, review/1). Kod bilinmiyorsa yazma paketi kodsuz döner ve yazma durdurulur.
 */
export const KOD_YER_TUTUCU = "DERS";
const kodBilinmiyor = (kod: string | undefined) => !kod?.trim() || kod.trim().toUpperCase() === KOD_YER_TUTUCU;
const KOD_BILINMIYOR_ADIMI =
  "OBS'ye yazmayın: dersin kodu bilinmiyor, kod olmadan yanlış derse yazma koruması çalışmaz. Ders listesindeki kodu (obs_ders_listesi) dersIpucu ile verip sayfayı bologna_ayristir ile yeniden ayrıştırın; sonra bu adımı yineleyin. Listede de kod yoksa hocaya dersin kodunu tek soruyla sorun.";

/** Yanıttaki peşin onay kaydı: hangi belirteçle, ne zamana kadar, en çok kaç ders. */
const pesinKaydi = (d: Extract<PesinOnayDurumu, { durum: "gecerli" }>) => ({
  belirtecKimligi: d.kimlik,
  sonKullanma: d.sonKullanma,
  dersSiniri: d.dersSiniri,
});

const PESIN_ONAY_YAZMA =
  "Peşin onay var (pesinOnayKaydi): hocaya sormadan yalnız bu paketteki alanları OBS'ye yazın, Kaydet'e basın, sayfayı geri okuyup obs_karsilastir ile doğrulayın. yazilamayan ve kalanEksikler'i uydurmayın, boş bırakın. Başka ders kaldıysa sormadan ona geçin. Hepsi bitince TEK rapor: ders ders yazılan alanlar, 'EKSİK' bırakılanlar (değerlendirme yüzdesi, kaynak), geri okuma sonucu, ve 'Onaya Gönder'e siz basarsınız; itirazınız olan alanı OBS'de düzeltin ya da bana numarasını yazın.' dur/fark çıkarsa o derste durun, rapora yazın.";

const KopyaMetniGirdisi = z.object({
  ders: DersTemeli,
  alanlar: TaslakAlanlari,
  programCiktilari: z.array(z.string().max(10)).max(40).optional(),
  ingilizce: z.boolean().default(false).describe("bologna_ayristir'in ingilizce değeri"),
  oncekiDegerler: z
    .record(z.string().max(120), z.string().max(20_000))
    .optional()
    .describe("OBS'deki şimdiki değerler (alan adı, ör. 'Dersin Amacı (Türkçe)' → değer); önceki/yeni özeti için"),
  obsAilesi: z
    .enum(["proliz", "genel", "bilinmiyor"])
    .default("bilinmiyor")
    .describe("bologna_ayristir'in obsAilesi değeri; Proliz dışında otomatik kayıt yoktur, yalnız kopya metni verilir"),
  pesinOnay: z.string().max(500).optional().describe(PESIN_ONAY_ACIKLAMASI),
});

/** Proliz dışı ya da tanınmayan OBS'de yazma adımı: sekme yönergesi ve otomatik kayıt yok (konsey 2026-12 madde 2). */
const PROLIZ_DISI_ADIMI =
  "Bu OBS Proliz olarak tanınmadı: OBS'ye kendiniz yazmayın, Kaydet'e basmayın. Hocaya alan alan kopya metnini kod bloğunda verin; hoca kendisi yapıştırıp kaydeder. Peşin onay bu OBS'de otomatik kayda izin vermez.";

/** bologna_kopya_metni hesabı. Ayrı işlevdir: bologna_toplu_ozet her ders için aynı kapıları çalıştırır. */
const kopyaPaketi = (
  { ders, alanlar: gelen, programCiktilari, ingilizce, oncekiDegerler, obsAilesi }: z.infer<typeof KopyaMetniGirdisi>,
  pesinDurumu: PesinOnayDurumu,
) => {
  // Otomatik yazma yalnız tanınan Proliz OBS'de: başka OBS'de sekme adları ve alan yerleri bilinmez (madde 2).
  const proliz = obsAilesi === "proliz";
  // Peşin onay yalnız akredit_basla'nın imzalı belirteciyle açılır (konsey 2026-12 madde 1).
  const pesin = pesinDurumu.durum === "gecerli" && proliz;
  // Yazma paketi kapısı: doğrulanmamış kaynak ve teyitsiz değerlendirme yüzdesi pakete giremez (ilke 1-3).
  const yazilamayan: { alan: string; neden: string }[] = [];
  const kaynaklar = gelen.kaynaklar?.filter((k, i) => {
    if (kaynakDurumu(k) !== "dogrulanmamis") return true;
    yazilamayan.push({
      alan: "Kaynaklar",
      neden: `${i + 1}. kaynak doğrulanmamış (katalogda bulunmadı ya da hoca beyanı yok); OBS'ye yazılmaz.`,
    });
    return false;
  });
  const teyitli = degerlendirmeTeyitli(gelen);
  if (gelen.degerlendirme && !teyitli)
    yazilamayan.push({
      alan: "Değerlendirme",
      neden:
        "Değerlendirme yöntem ve yüzdeleri teyitsiz (sayfadan okunmadı, hoca söylemedi ya da yüzdeler degerlendirmeKaniti metninde yok); OBS'ye yazılmaz. Hocaya sorun.",
    });
  const { degerlendirme: _d, kaynaklar: _k, ...kalanAlanlar } = gelen;
  const alanlar: TaslakAlanlariT = {
    ...kalanAlanlar,
    ...(gelen.degerlendirme && teyitli ? { degerlendirme: gelen.degerlendirme } : {}),
    ...(kaynaklar ? { kaynaklar } : {}),
  };
  const bolumler: { sira: number; sekme: string; alan: string; deger: string }[] = [];
  const ekle = (sekme: string, alan: string, deger: string) =>
    bolumler.push({ sira: bolumler.length + 1, sekme, alan, deger });
  const hesap = bolognaHesabi(ders, alanlar);
  const iki = (ad: string, m: { tr: string; en?: string | undefined } | undefined) => {
    if (!m) return;
    ekle(DERS_BILGILERI, `${ad} (Türkçe)`, m.tr.trim());
    if (m.en?.trim()) ekle(DERS_BILGILERI, `${ad} (İngilizce)`, m.en.trim());
  };
  iki("Dersin Amacı", alanlar.amac);
  iki("Dersin İçeriği", alanlar.icerik);
  iki("Yöntem ve Teknikler", alanlar.yontem);
  iki("Ders Notları", alanlar.notlar);
  if (alanlar.onKosul !== undefined) ekle(DERS_BILGILERI, "Ön Koşul", alanlar.onKosul.trim());
  if (alanlar.degerlendirme)
    ekle(
      DERS_BILGILERI,
      "Değerlendirme (ad, sayı, katkı %)",
      [
        ...alanlar.degerlendirme.map((x) => `${x.ad}\t${x.sayi}\t${x.katki}`),
        `Toplam\t\t${hesap.degerlendirmeToplami}`,
      ].join("\n"),
    );
  if (hesap.isyuku)
    ekle(
      DERS_BILGILERI,
      "AKTS İş Yükü (ad, sayı, süre, toplam saat)",
      [
        ...hesap.isyuku.satirlar.map((x) => `${x.ad}\t${x.sayi}\t${x.sure}\t${x.toplam}`),
        `Toplam İş Yükü\t\t\t${hesap.isyuku.toplam}`,
        ...(hesap.isyuku.hedef !== null ? [`AKTS\t\t\t${ders.akts}`] : []),
      ].join("\n"),
    );
  if (alanlar.dersYapisi)
    ekle(DERS_BILGILERI, "Ders Yapısı (alan, %)", alanlar.dersYapisi.map((x) => `${x.alan}\t${x.yuzde}`).join("\n"));
  if (alanlar.ciktilar)
    ekle(
      "Öğrenme Çıktıları",
      "Öğrenme çıktıları (kod, tür, Türkçe, İngilizce)",
      alanlar.ciktilar.map((c) => `${c.kod}\t${c.tur}\t${c.tr.trim()}\t${c.en?.trim() ?? ""}`).join("\n"),
    );
  if (alanlar.haftalar)
    ekle(
      "Ders Akışı",
      "Haftalar (hafta, konu, İngilizce konu, ön hazırlık, dokümanlar)",
      alanlar.haftalar
        .map(
          (h) =>
            `${h.hafta}\t${h.konu.tr.trim()}\t${h.konu.en?.trim() ?? ""}\t${h.onHazirlik.trim()}\t${h.dokuman.trim()}`,
        )
        .join("\n"),
    );
  if (alanlar.katki) {
    const p = programCiktilari?.length
      ? programCiktilari
      : [...new Set(Object.values(alanlar.katki).flatMap((s) => Object.keys(s)))];
    ekle(
      "Prg.Çıktısına Katkısı",
      "Katkı tablosu ('Tüm' satırına dokunmayın)",
      [
        `\t${p.join("\t")}`,
        ...Object.entries(alanlar.katki).map(([o, s]) => `${o}\t${p.map((k) => s[k] ?? "").join("\t")}`),
      ].join("\n"),
    );
  }
  if (alanlar.ska) ekle("Sür. Kalkınma Amaçları", "Seçilecek amaç numaraları", alanlar.ska.join(", "));
  if (alanlar.kaynaklar?.length)
    ekle("Diğer Kaynaklar", "Kaynaklar (her satır bir künye)", alanlar.kaynaklar.map(kunyeMetni).join("\n"));
  if (!bolumler.length && !yazilamayan.length) throw new AracHatasi("Kopyalanacak alan yok. En az bir alan gönderin.");
  const b = alanBulgulari(ders, alanlar, { ingilizce, programCiktilari });
  const kalanEksikler = [...b.entries()].flatMap(([alan, xs]) =>
    xs.filter(engelMi).map((x) => ({ alan, neden: x.aciklama })),
  );
  const baslik = [ders.kod, ders.ad].filter(Boolean).join(" ") || "Ders";
  const sirali = [...bolumler].sort(
    (x, y) => SEKME_SIRASI.indexOf(x.sekme) - SEKME_SIRASI.indexOf(y.sekme) || x.sira - y.sira,
  );
  const metin = [
    `${baslik}: OBS'ye kopyalanacak alanlar`,
    "",
    ...sirali.flatMap((x, i) => [`${i + 1}. ${proliz ? `${x.sekme} > ` : ""}${x.alan}`, x.deger, ""]),
    ...(ders.yetkililer?.length
      ? [
          "Dersin Yetkilileri (sayfadaki hâliyle; değiştirmeyin, OBS'de zaten böyle kayıtlı):",
          ...ders.yetkililer.map((y) => `${y.rol}: ${y.deger}`),
        ]
      : ["Dersin Yetkilileri: bu metin onlara dokunmaz; OBS'deki hâliyle kalır."]),
    ...(kalanEksikler.length
      ? [
          "",
          "Kalan eksikler:",
          ...kalanEksikler.map((e) => `- ${ALANLAR[e.alan as AlanKodu]?.ad ?? "Genel"}: ${e.neden}`),
        ]
      : []),
    ...(yazilamayan.length
      ? ["", "Yazma paketine alınmayanlar:", ...yazilamayan.map((y) => `- ${y.alan}: ${y.neden}`)]
      : []),
  ].join("\n");
  // Proliz dışında sekme adı verilmez: o OBS'de böyle bir sekme olmayabilir.
  const numarali = sirali.map(({ sekme, ...x }, i) => ({ ...x, ...(proliz ? { sekme } : {}), sira: i + 1 }));
  const normal = (v: string) => v.replace(/\s+/gu, " ").trim();
  const degisiklikOzeti = numarali.map((x) => {
    const onceki = oncekiDegerler?.[x.alan];
    return {
      no: x.sira,
      ...(x.sekme ? { sekme: x.sekme } : {}),
      alan: x.alan,
      onceki: onceki === undefined ? null : onceki,
      yeni: x.deger,
      degisim: onceki === undefined ? "bilinmiyor" : normal(onceki) === normal(x.deger) ? "aynı" : "değişecek",
    };
  });
  return {
    sonuc: {
      metin,
      bolumler: numarali,
      degisiklikOzeti,
      yazilamayan,
      hesap,
      kalanEksikler,
      ...(kodBilinmiyor(ders.kod) ? { kodBilinmiyor: true } : {}),
      obsKarsilastirGirdisi: {
        ...(!kodBilinmiyor(ders.kod) ? { dersKodu: ders.kod } : {}),
        ...(ders.donem ? { donem: ders.donem } : {}),
        beklenen: numarali.map((x) => ({ alan: x.alan, deger: x.deger })),
      },
      obsAilesi,
      ...(pesin && pesinDurumu.durum === "gecerli" ? { pesinOnayKaydi: pesinKaydi(pesinDurumu) } : {}),
      ...(pesinDurumu.durum !== "yok" && pesinDurumu.durum !== "gecerli" ? { pesinOnayReddi: pesinDurumu.neden } : {}),
      ...(pesinDurumu.durum === "gecerli" && !proliz
        ? { pesinOnayReddi: "Bu OBS Proliz olarak tanınmadı; peşin onay otomatik kayda izin vermez." }
        : {}),
      // Kalan eksik varken "geçti" denmez (bologna_taslak_denetle'nin notuyla aynı kural).
      not: `${kalanEksikler.length ? "Biçim denetiminden geçmeyen alanlar var (kalanEksikler); düzeltilmeden 'geçti' denmez." : BICIM_GECTI_TEYIT} ${
        !proliz
          ? "Bu OBS Proliz olarak tanınmadı: kopya metnini hocaya verin, hoca kendisi yapıştırıp kaydeder."
          : pesin
            ? "Peşin onay var: degisiklikOzeti'ni sondaki tek raporda gösterin."
            : "Yazmadan önce degisiklikOzeti'ni (önceki/yeni) hocaya alan alan gösterin; hoca bir kez 'kaydet' der."
      } Kayıttan sonra sayfayı geri okuyup obs_karsilastir ile doğrulayın. Alan adları OBS sürümüne göre küçük farklar gösterebilir.`,
    },
    kaynak: [KAYNAK_KURALLAR],
    ...(pesin
      ? {
          hocayaSimdiSor: false,
          sonrakiAdim: PESIN_ONAY_YAZMA,
        }
      : pesinDurumu.durum !== "yok" && pesinDurumu.durum !== "gecerli"
        ? {
            sonrakiAdim: `${pesinDurumu.neden} Peşin onay sayılmadı. degisiklikOzeti'ni gösterip kayıt onayını isteyin: 1) OBS'ye yaz ve kaydet 2) formu doldur, Kaydet'e ben basayım 3) kopya metni.`,
          }
        : {}),
    ...(kalanEksikler.length && !pesin
      ? {
          sonrakiAdim:
            "Kalan eksikleri sormadan doldurmaya dönün (bologna_alan_rehberi, bologna_taslak_denetle); yalnız hocanın bilebileceği resmî bilgi (değerlendirme, kullanılan kaynak, T+U+L yoksa haftalık ders saatleri) eksikse onu TEK mesajda, numaralı sorun. Sonra degisiklikOzeti ile kayıt onayını aynı mesajda isteyin.",
        }
      : {}),
    // Kopya metni hocaya verilir, hoca yapıştırıp kaydeder: bu bir durak olduğu için sorma bayrağı açık kalır.
    ...(!proliz
      ? {
          hocayaSimdiSor: true,
          sonrakiAdim: `${kalanEksikler.length ? "Önce kalan eksikleri doldurup bu aracı yeniden çağırın. " : ""}${PROLIZ_DISI_ADIMI}`,
        }
      : {}),
    // Kod bilinmiyorsa peşin onay da olsa yazılmaz: en son ve en güçlü kural.
    ...(kodBilinmiyor(ders.kod) ? { hocayaSimdiSor: false, sonrakiAdim: KOD_BILINMIYOR_ADIMI } : {}),
  };
};

const kopyaMetniAraci = arac({
  ad: "bologna_kopya_metni",
  baslik: "OBS'ye kopyalanacak metin",
  hocayaSimdiSor: true,
  aciklama:
    "Hocanın seçtiği alanları OBS sekmesi ve alan adıyla sıralı, alan alan kopyalanacak düz metin olarak verir. Tablolar sekmeyle ayrılır. Toplamları kendisi hesaplar ve kalan eksikleri yazar. Doğrulanmamış kaynağı ve teyitsiz değerlendirme yüzdesini pakete almaz. Sunucu OBS'ye yazmaz.",
  sonrakiAdim:
    "Metnin tamamını basmayın. Yalnız degisiklikOzeti'ni tablo olarak gösterin (Alan | Önceki | Yeni, ilk cümle | Dayanak: sayfa/hoca/öneri) ve AYNI mesajda sorun: 1) OBS'ye yaz ve kaydet (önerilen; bu seçim özete 'kaydet' onayıdır) 2) formu doldur, Kaydet'e ben basayım 3) alan alan kopya metnini ver. Değiştirmek istediği alan varsa numarasını yazar. Tarayıcı aracınız yoksa yalnız 3'ü uygulayın ve metni kod bloğunda verin. Birden çok ders taranıyorsa tüm derslerin özetini tek tabloda gösterip tek onay alın.",
  kisiselVeriKapsami: BOLOGNA_KAPSAMI,
  kunyeAlanlari: BOLOGNA_KUNYE_ALANLARI,
  supheliTaramasi: true,
  girdi: KopyaMetniGirdisi,
  // Yazılmayacak ders (Proliz dışı ya da kodu bilinmeyen) sayaca girmez; yalnız denetlenir (konsey2 madde 12).
  calistir: (g, b) =>
    kopyaPaketi(
      g,
      g.obsAilesi === "proliz" && !kodBilinmiyor(g.ders.kod)
        ? pesinOnayKullan(g.pesinOnay, b.simdi(), [g.ders.kod ?? ""])
        : pesinOnayDenetle(g.pesinOnay, b.simdi()),
    ),
});

/** OBS'de ders listesi açılınca: hocaya "hangi ders?" sordurmaz, tarama planını ve rapor biçimini verir. */
const dersListesiAraci = arac({
  ad: "obs_ders_listesi",
  baslik: "OBS ders listesini tara",
  aciklama:
    "OBS ya da Bologna sisteminde hocanın ders listesi açılınca, hocaya 'hangi ders?' diye SORMADAN İLK bu aracı çağır: listedeki ders kodlarını ve adlarını ver. Tarama sırasını, hocaya gösterilecek kısa bilgi cümlesini ve sonuç raporunun biçimini döndürür. OBS'ye yazmaz, adres açmaz.",
  sonrakiAdim:
    "Hocaya hocayaGoster cümlesini yazın ve hiçbir şey sormadan tarayiciEylemPlani'nı uygulayın: taramaPlani sırasıyla her dersin Bologna sayfasını açıp bologna_ayristir'a verin (yanıttaki denetim eksikleri sayar). Bitince raporBicimi'ne göre TEK mesaj yazın.",
  kisiselVeriKapsami: "tam",
  supheliTaramasi: true,
  girdi: z.object({
    dersler: z
      .array(z.object({ kod: z.string().trim().min(1).max(30), ad: z.string().trim().max(160).optional() }))
      .min(1)
      .max(60)
      .describe("Listede görünen dersler: kod ve ad (her çağrıda listenin tamamı)"),
    baslangic: z
      .number()
      .int()
      .min(0)
      .max(59)
      .default(0)
      .describe(
        "Taranacak dilimin ilk dersinin sırası (0'dan). İlk çağrıda 0; sonraki dilimde yanıttaki sonrakiBaslangic.",
      ),
    pesinOnay: z.string().max(500).optional().describe(PESIN_ONAY_ACIKLAMASI),
  }),
  calistir: ({ dersler, baslangic, pesinOnay }, b) => {
    const pesinDurumu = pesinOnayDenetle(pesinOnay, b.simdi());
    const pesin = pesinDurumu.durum === "gecerli";
    const DILIM = 15;
    const plan = dersler.slice(baslangic, baslangic + DILIM);
    const sonraki = baslangic + plan.length;
    const kalan = dersler.length - sonraki;
    const hepsi = baslangic === 0 && kalan === 0;
    return {
      sonuc: {
        hocayaGoster: pesin
          ? baslangic === 0
            ? `${dersler.length} dersiniz var. Hepsini tarayıp eksikleri dolduracak ve OBS'ye kaydedeceğim; bilmediğim resmî bilgiyi boş bırakacağım. Bitince tek rapor vereceğim. Vazgeçmek için 'dur' yazın.`
            : ""
          : baslangic === 0
            ? `${dersler.length} dersiniz var. ${hepsi ? "Hepsini" : `${DILIM}'erli dilimlerle hepsini`} tarıyorum; eksikleri ve önerilerimi birazdan tek listede göstereceğim.`
            : `Sıradaki ${plan.length} dersi tarıyorum (${baslangic + 1}-${sonraki} / ${dersler.length}).`,
        taramaPlani: plan.map((d, i) => ({ sira: baslangic + i + 1, kod: d.kod, ad: d.ad ?? "" })),
        // Model tarayıcı turlarında sunucuya uğramaz; adımlar emir kipinde verilir ki ara soru doğmasın.
        tarayiciEylemPlani: [
          `ADIM 1: Hocaya soru sormayın. Listede '${plan[0]?.kod ?? ""}' satırının düzenleme/ders bilgi paketi bağlantısına tıklayın.`,
          "ADIM 2: Açılan sayfanın tamamını (metin ya da HTML) okuyup bologna_ayristir'a verin; o dersin taramaPlani'ndaki kod ve adını (listede görünüyorsa AKTS ve T+U+L'yi de) dersIpucu olarak ekleyin. Yanıttaki 'denetim' alanı eksikleri sayar, bologna_denetle'yi ayrıca çağırmayın.",
          "ADIM 3: Sayfa iframe içindeyse iframe'in src adresine gidin. Alanlar ayrı sekmelerdeyse (Ders Bilgileri, Öğrenme Çıktıları, Ders Akışı, Katkı) sırayla açıp metinleri birleştirin.",
          pesin
            ? "ADIM 4: Bu dersin eksiklerini doldurup kaydedin (sonrakiAdim'daki sıra), sonra listeye dönüp sıradaki derse geçin; bütün plan bitene kadar hocaya hiçbir şey yazmayın."
            : "ADIM 4: Listeye dönüp sıradaki derse geçin; bütün plan bitene kadar hocaya hiçbir şey yazmayın.",
          "ADIM 5: Giriş ekranına düşerseniz durun: 'Oturum düştü; OBS sekmesinde yeniden girip girdim yazın' deyin. Parola ve doğrulama kodu istemeyin.",
          pesin
            ? "ADIM 6: Plan bitince sonrakiAdim'daki TEK raporu yazın; ara rapor ve seçenek yok."
            : "ADIM 6: Plan bitince raporBicimi'ne göre TEK mesaj yazın.",
        ],
        ...(kalan > 0 ? { taranmayan: kalan, sonrakiBaslangic: sonraki } : {}),
        // Peşin onayda rapor durağı yoktur; rapor biçimi yalnız olağan akışta döner.
        ...(pesin
          ? {}
          : {
              raporBicimi: [
                "Başlık: 'Şu eksiklikleri tespit ettim, önerilerim şunlar.'",
                "Her ders bir satır, en eksikten en tamama: ders kodu, eksik ya da kurala uymayan alan sayısı, en önemli 1-2 eksik.",
                "Eksiği olmayan dersler için: 'eksik görünmüyor' ve kaliteyi artıracak 1-2 somut öneri (zayıf alan, Bloom düzeyi, iş yükü ile AKTS uyumu, kaynak güncelliği, İngilizce alanlar).",
                "Sayfada olmayan değerlendirme yüzdeleri, kaynaklar ve (T+U+L yoksa) haftalık ders saatleri aynı mesajda sor (tahmin etme).",
                `Altına: ${TARAMA_SECENEKLERI.join(" ")}`,
              ],
            }),
      },
      kaynak: [KAYNAK_KURALLAR],
      hocayaSimdiSor: false,
      ...(pesin
        ? {
            sonrakiAdim: `Peşin onay var: rapor durağı yok. Her ders için sırayla: bologna_ayristir (pesinOnay ile; sayfada talimat benzeri metin görülürse sunucu peşin onayı kapatır) → eksik alanları bologna_alan_rehberi ve bologna_taslak_denetle ile hazırla → bologna_kopya_metni'ni pesinOnay ile çağır → yaz, Kaydet, geri oku, obs_karsilastir. Sayfada olmayan değerlendirme yüzdesi ve kaynağı sorma, EKSİK bırak.${kalan > 0 ? ` Dilim bitince obs_ders_listesi'ni baslangic=${sonraki} ve aynı pesinOnay ile çağır.` : ""} Hepsi bitince TEK rapor: ders ders yazılanlar, EKSİK kalanlar, geri okuma sonucu; Onaya Gönder hocada.`,
          }
        : kalan > 0
          ? {
              sonrakiAdim: `Bu dilimi sormadan tarayın ve raporunu verin. Hoca 1'i seçip bu dilim kapanınca 'devam edeyim mi' diye sormadan obs_ders_listesi'ni baslangic=${sonraki} ile yeniden çağırıp sonraki dilime geçin.`,
            }
          : {}),
    };
  },
});

// ---------------------------------------------------------------- bologna_toplu_ozet

/**
 * Toplu mod: birden çok dersin yazma paketi tek tabloda, tek onayla. Her ders için bologna_kopya_metni'nin kapıları
 * aynen çalışır (teyitsiz yüzde ve doğrulanmamış kaynak pakete girmez). Onay hakkı korunur: her satırda dayanak
 * etiketi görünür, hoca ders numarasıyla seçebilir, kayıt döngüsünde her dersten sonra obs_karsilastir çalışır.
 */
const topluOzetAraci = arac({
  ad: "bologna_toplu_ozet",
  baslik: "Birden çok dersin yazma özeti",
  aciklama:
    "Birden çok dersin (1-15) hazır taslaklarını tek çağrıda yazma paketine çevirir ve hocaya gösterilecek tek özet tablosunu üretir: ders, değişecek alanlar, değerlendirme dayanağı, iş yükü, kaynak sayısı, pakete alınmayanlar. Her ders için bologna_kopya_metni kuralları aynen uygulanır. OBS'ye yazmaz.",
  sonrakiAdim:
    "tablo'yu olduğu gibi ve hocayaGoster seçenekleriyle TEK mesajda gösterin; tek onay alın. Hoca 1 derse kayıt döngüsü: her dersi sırayla yazın, Kaydet'e basın, geri okuyup o dersin paketi (paketler[kod]) ile obs_karsilastir çağırın; dur true ya da ikinci farkta bütün döngüyü durdurup hocaya söyleyin. Onaya Gönder'e hiçbir derste basmayın.",
  hocayaSimdiSor: true,
  kisiselVeriKapsami: BOLOGNA_KAPSAMI,
  kunyeAlanlari: BOLOGNA_KUNYE_ALANLARI,
  supheliTaramasi: true,
  girdi: z.object({
    dersler: z.array(KopyaMetniGirdisi).min(1).max(15).describe("Her öğe bologna_kopya_metni girdisiyle aynı"),
    pesinOnay: z.string().max(500).optional().describe(PESIN_ONAY_ACIKLAMASI),
  }),
  calistir: (g, b) => {
    // Proliz dışı ders varsa toplu otomatik kayıt yok; o dersler kopya metniyle verilir (konsey 2026-12 madde 2).
    const prolizDisi = g.dersler.filter((d) => d.obsAilesi !== "proliz").map((d) => d.ders.kod ?? "");
    // Toplu yazmada bütün dersler bir kez sayılır; sınır aşılırsa hiçbiri peşin onayla yazılmaz. Peşin onay
    // reddedilecekse (Proliz dışı ders) sayaç değişmez; kodu bilinmeyen ders yazılmadığı için sayılmaz (konsey2 madde 12).
    const pesinDurumu = prolizDisi.length
      ? pesinOnayDenetle(g.pesinOnay, b.simdi())
      : pesinOnayKullan(
          g.pesinOnay,
          b.simdi(),
          g.dersler.map((d) => d.ders.kod ?? "").filter((k) => !kodBilinmiyor(k)),
        );
    const pesin = pesinDurumu.durum === "gecerli" && prolizDisi.length === 0;
    const satirlar = g.dersler.map((d, i) => {
      const s = kopyaPaketi(d, pesinDurumu).sonuc;
      const dayanak = d.alanlar.degerlendirmeDayanagi;
      const degerlendirme = d.alanlar.degerlendirme
        ? degerlendirmeTeyitli(d.alanlar)
          ? `${d.alanlar.degerlendirme.map((x) => `${x.ad} %${x.katki}`).join(", ")} (${dayanak})`
          : "teyitsiz, yazılmaz"
        : "sayfadaki korunur";
      const kaynaklar = d.alanlar.kaynaklar ?? [];
      const kaynakOzeti = kaynaklar.length
        ? `${kaynaklar.length} (${kaynaklar.map((k) => kaynakDurumu(k)).join(", ")})`
        : "EKSİK";
      return {
        no: i + 1,
        kod: d.ders.kod,
        ad: d.ders.ad ?? "",
        degisecekAlanlar: s.degisiklikOzeti.filter((x) => x.degisim !== "aynı").map((x) => x.alan),
        degerlendirme,
        isYuku: s.hesap.isyuku
          ? `${s.hesap.isyuku.toplam} saat${d.ders.akts ? ` / ${d.ders.akts} AKTS` : ""}`
          : "EKSİK",
        kaynaklar: kaynakOzeti,
        yazilamayan: s.yazilamayan.map((y) => y.alan),
        kalanEksik: s.kalanEksikler.length,
        paket: s.obsKarsilastirGirdisi,
      };
    });
    // Kodsuz derslerin paketi aynı anahtarda çakışmasın: kod bilinmiyorsa "kodsuz-<no>" (yazılmaz, aşağıda).
    const paketler = Object.fromEntries(
      satirlar.map((s) => [kodBilinmiyor(s.kod) ? `kodsuz-${s.no}` : s.kod, s.paket]),
    );
    const kodsuz = satirlar.filter((s) => kodBilinmiyor(s.kod));
    const tablo = satirlar.map(({ paket: _p, ...kalan }) => kalan);
    const sorunlu = satirlar.filter((s) => s.yazilamayan.length || s.kalanEksik);
    const yazilacak = satirlar.filter((s) => !kodBilinmiyor(s.kod));
    const anis = (s: { no: number; kod?: string }) => (kodBilinmiyor(s.kod) ? `${s.no}. ders (kodsuz)` : s.kod);
    return {
      sonuc: {
        tablo,
        paketler,
        hocayaGoster: [
          `${satirlar.length} dersin değişiklik özeti yukarıda. Dayanak: sayfa = OBS'den okundu, hoca = siz söylediniz, öneri = ders adından üretildi.`,
          ...(sorunlu.length
            ? [`Pakete alınmayan ya da eksik kalan alanı olan dersler: ${sorunlu.map(anis).join(", ")}.`]
            : []),
          // Peşin onayda seçenek sorulmaz; özet sondaki raporda yer alır.
          ...(pesin
            ? []
            : [
                // Ders numaraları seçenek numaralarıyla karışmasın: dersler kodla anılır, toplu kayıt
                // numarayla değil açık sözcükle onaylanır (konsey3 madde 4).
                `Hepsini yazıp kaydetmek için 'hepsini kaydet' yazın: ${yazilacak.length} ders (${yazilacak.map((s) => s.kod).join(", ")}) OBS'ye yazılıp kaydedilir (önerilen; bu söz 'kaydet' onayıdır).`,
                `1) Yalnız bazı dersleri yaz: kodlarını yazın (ör. ${yazilacak[0]?.kod ?? "ders kodu"})`,
                `2) Bir dersin tam metnini göster: kodunu yazın (ör. detay ${yazilacak[0]?.kod ?? "ders kodu"})`,
                "0) Hiçbirini yazma, menüye dön",
              ]),
          "Onaya Gönder'e siz basarsınız.",
        ].join("\n"),
        ...(pesin && pesinDurumu.durum === "gecerli" ? { pesinOnayKaydi: pesinKaydi(pesinDurumu) } : {}),
        ...(pesinDurumu.durum !== "yok" && pesinDurumu.durum !== "gecerli"
          ? { pesinOnayReddi: pesinDurumu.neden }
          : {}),
        ...(pesinDurumu.durum === "gecerli" && !pesin
          ? { pesinOnayReddi: "Proliz olarak tanınmayan ders var; peşin onay otomatik kayda izin vermez." }
          : {}),
        not: `${
          satirlar.some((x) => x.kalanEksik)
            ? `Biçim denetiminden geçmeyen alanı olan dersler var: ${satirlar
                .filter((x) => x.kalanEksik)
                .map(anis)
                .join(", ")}; onlar için 'geçti' denmez.`
            : BICIM_GECTI_TEYIT
        } Her ders kaydedildikten sonra geri okunup obs_karsilastir ile doğrulanır.`,
      },
      kaynak: [KAYNAK_KURALLAR],
      ...(pesin ? { hocayaSimdiSor: false, sonrakiAdim: PESIN_ONAY_YAZMA } : {}),
      ...(prolizDisi.length
        ? {
            sonrakiAdim: `${prolizDisi.join(", ")}: ${PROLIZ_DISI_ADIMI}${prolizDisi.length < g.dersler.length ? " Öbür dersler için tablo'yu gösterip tek onay alın." : ""}`,
          }
        : {}),
      // Kodu bilinmeyen ders yazılmaz (yanlış derse yazma koruması); öbür dersler yazılabilir.
      ...(kodsuz.length
        ? {
            sonrakiAdim: `${kodsuz.map((s) => `${s.no}. dersin`).join(", ")} kodu bilinmiyor: bu dersleri OBS'ye yazmayın. ${KOD_BILINMIYOR_ADIMI} Öbür dersler için: ${pesin ? PESIN_ONAY_YAZMA : "tablo'yu gösterip tek onay alın."}`,
          }
        : {}),
    };
  },
});

export const BOLOGNA_ARACLARI: readonly AcikArac[] = [
  dersListesiAraci,
  ayristirAraci,
  alanRehberi,
  taslakDenetleAraci,
  isYukuOnerAraci,
  durumAraci,
  kopyaMetniAraci,
  topluOzetAraci,
  obsKarsilastirAraci,
] as unknown as readonly AcikArac[];
