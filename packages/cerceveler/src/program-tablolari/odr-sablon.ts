// Program akreditasyonu öz değerlendirme raporu (ÖDR) iskeletleri. Bölüm, alt başlık ve tablo başlıkları
// kuruluşun resmî ÖDR şablonundan ya da hazırlama kılavuzundan birebir alınmıştır
// (test/program-tablolari-resmi.test.ts her başlığı belgede arar). Burada metin yazılmaz; iskelet yalnız yapıdır.
// Bölüm ile ölçüt eşlemesi veridir: yalnız belgedeki numara ve adla çerçevedeki ölçüt örtüştüğünde yazılır.
// Başlığı belgeden çıkarılamayan tablo DOĞRULANMADI döner.

import { DOGRULANMADI, type KaynakBelge } from "../sema.ts";
import { PROGRAM_BELGELERI as B } from "./kaynaklar.ts";

export interface OdrTablosu {
  /** Belgedeki tablo numarası, ör. "Tablo 1.1". */
  kod: string;
  /** Belgedeki başlık; çıkarılamadıysa DOĞRULANMADI. */
  baslik: string;
  /** PDF'te tablonun bölümden farklı fiziksel sayfası. */
  sayfa?: number;
}

export interface OdrAltBasligi {
  kod: string;
  baslik: string;
  olcutKodlari: readonly string[];
  /** PDF'te alt başlık bölümden farklı fiziksel sayfadaysa o sayfa; yoksa bölümün sayfası geçerlidir. */
  sayfa?: number;
}

export interface OdrBolumu {
  kod: string;
  baslik: string;
  /** PDF'te fiziksel sayfa; Word şablonunda sayfa yoktur (null). */
  sayfa: number | null;
  olcutKodlari: readonly string[];
  altBasliklar: readonly OdrAltBasligi[];
  tablolar: readonly OdrTablosu[];
}

export interface OdrSablonu {
  cerceveKod: string;
  ad: string;
  kaynak: KaynakBelge;
  /** "belgeden": bölüm-ölçüt eşlemesi belgedeki numara ve adla örtüşür; "dogrulanmadi": eşleme yazılmadı. */
  esleme: "belgeden" | "dogrulanmadi";
  notlar: readonly string[];
  bolumler: readonly OdrBolumu[];
}

const alt = (kod: string, baslik: string, olcut: string | null = kod, sayfa?: number): OdrAltBasligi => ({
  kod,
  baslik,
  olcutKodlari: olcut === null ? [] : [olcut],
  ...(sayfa ? { sayfa } : {}),
});
const bolum = (
  kod: string,
  baslik: string,
  sayfa: number | null,
  olcutKodlari: readonly string[],
  altBasliklar: readonly OdrAltBasligi[] = [],
  tablolar: readonly OdrTablosu[] = [],
): OdrBolumu => ({ kod, baslik, sayfa, olcutKodlari, altBasliklar, tablolar });
const tablo = (kod: string, baslik: string, sayfa?: number): OdrTablosu =>
  sayfa ? { kod, baslik, sayfa } : { kod, baslik };

const MUDEK_LISANS: OdrSablonu = {
  cerceveKod: "mudek-lisans",
  ad: "MÜDEK Özdeğerlendirme Raporu şablonu Sürüm 3.1",
  kaynak: B.mudekOdr31,
  esleme: "belgeden",
  notlar: [],
  bolumler: [
    bolum(
      "A",
      "A. Programa İlişkin Genel Bilgiler",
      null,
      [],
      [
        alt("A.1", "1. İletişim Bilgileri", null),
        alt("A.2", "2. Program Başlıkları", null),
        alt("A.3", "3. Programdaki Eğitim Dili", null),
        alt("A.4", "4. Programın Kısa Tarihçesi ve Değişiklikler", null),
      ],
    ),
    bolum(
      "1",
      "Ölçüt 1. Öğrenciler",
      null,
      ["1"],
      [
        alt("1.1", "1.1 Öğrenci Kabulleri"),
        alt("1.2", "1.2 Yatay ve Dikey Geçişler, Çift Anadal ve Ders Sayma"),
        alt("1.3", "1.3 Öğrenci Değişimi"),
        alt("1.4", "1.4 Danışmanlık ve İzleme"),
        alt("1.5", "1.5 Başarı Değerlendirmesi"),
        alt("1.6", "1.6 Mezuniyet Koşulları"),
      ],
      [
        tablo("Tablo 1.1", "Lisans Öğrencilerinin YKS Derecelerine İlişkin Bilgi"),
        tablo("Tablo 1.2", "Yatay Geçiş, Dikey Geçiş ve Çift Anadal Bilgileri"),
        tablo("Tablo 1.3", "Öğrenci ve Mezun Sayıları"),
      ],
    ),
    bolum(
      "2",
      "Ölçüt 2. Program Eğitim Amaçları",
      null,
      ["2"],
      [
        alt("2.1", "2.1 Tanımlanan Program Eğitim Amaçları"),
        alt("2.2a", "2.2a Program Eğitim Amaçlarının MÜDEK Tanımına Uyması", "2.2"),
        alt("2.2b", "2.2b Kurum Özgörevleriyle Tutarlılık", "2.2"),
        alt("2.2c", "2.2c Program Eğitim Amaçlarını Belirleme ve Güncelleme Yöntemi", "2.2"),
        alt("2.3", "2.3 Program Eğitim Amaçlarına Ulaşma"),
      ],
    ),
    bolum(
      "3",
      "Ölçüt 3. Program Çıktıları",
      null,
      ["3"],
      [
        alt("3.1", "3.1 Tanımlanan Program Çıktıları"),
        alt("3.2", "3.2 Program Çıktılarının Ölçme ve Değerlendirme Süreci"),
        alt("3.3", "3.3 Program Çıktılarına Ulaşma"),
      ],
    ),
    bolum("4", "Ölçüt 4. Sürekli İyileştirme", null, ["4"]),
    bolum(
      "5",
      "Ölçüt 5. Eğitim Planı",
      null,
      ["5"],
      [
        alt("5.1", "5.1 Eğitim Planı (Müfredat)"),
        alt("5.2", "5.2 Eğitim Planını Uygulama Yöntemi"),
        alt("5.3", "5.3 Eğitim Planı Yönetim Sistemi"),
        alt("5.4", "5.4 Eğitim Planının Bileşenleri"),
      ],
      // Tablo 5.1'in başlık satırı şablonda "[Programın Adı]" yer tutucusudur; başlık çıkarılamadı.
      [tablo("Tablo 5.1", DOGRULANMADI), tablo("Tablo 5.2", "Ders ve Sınıf Büyüklükleri")],
    ),
    bolum(
      "6",
      "Ölçüt 6. Öğretim Kadrosu",
      null,
      ["6"],
      [
        alt("6.1", "6.1 Öğretim Kadrosunun Sayıca Yeterliliği"),
        alt("6.2", "6.2 Öğretim Kadrosunun Nitelikleri"),
        alt("6.3", "6.3 Atama ve Yükseltme"),
      ],
      [tablo("Tablo 6.1", "Öğretim Kadrosu Yük Özeti"), tablo("Tablo 6.2", "Öğretim Kadrosunun Analizi")],
    ),
    bolum(
      "7",
      "Ölçüt 7. Altyapı",
      null,
      ["7"],
      [
        alt("7.1", "7.1 Eğitim için Kullanılan Alanlar ve Donanım"),
        alt("7.2", "7.2 Diğer Alanlar ve Altyapı"),
        alt("7.3", "7.3 Modern Mühendislik Araçları, Bilgisayar ve Bilişim Altyapısı"),
        alt("7.4", "7.4 Kütüphane"),
        alt("7.5", "7.5 Özel Önlemler"),
      ],
    ),
    bolum(
      "8",
      "Ölçüt 8. Kurum Desteği ve Parasal Kaynaklar",
      null,
      ["8"],
      [
        alt("8.1", "8.1 Kurumsal Destek ve Bütçe Süreci"),
        alt("8.2", "8.2 Bütçenin Öğretim Kadrosu Açısından Yeterliliği"),
        alt("8.3", "8.3 Altyapı ve Donanım Desteği"),
        alt("8.4", "8.4 Teknik, İdari ve Hizmet Kadrosu Desteği"),
      ],
      [tablo("Tablo 8.1", "Harcamalar")],
    ),
    bolum("9", "Ölçüt 9. Organizasyon ve Karar Alma Süreçleri", null, ["9"]),
    bolum(
      "EK-I",
      "Ek I – Programa İlişkin Ek Bilgiler",
      null,
      [],
      [
        alt("I.1", "I.1 Ders İzlenceleri", null),
        alt("I.2", "I.2 Öğretim Elemanların Özgeçmişleri", null),
        alt("I.3", "I.3 Donanım", null),
        alt("I.4", "I.4 Bölüm Belge Odası", null),
        alt("I.5", "I.5 Diğer Bilgiler", null),
      ],
    ),
    bolum("EK-II", "Ek II – Kurum Profili", null, []),
  ],
};

const FEDEK_LISANS: OdrSablonu = {
  cerceveKod: "fedek-lisans",
  ad: "FEDEK Özdeğerlendirme Raporu şablonu Sürüm 3.1",
  kaynak: B.fedekOdr31,
  esleme: "belgeden",
  notlar: [],
  bolumler: [
    bolum(
      "A",
      "A. Programa İlişkin Genel Bilgiler",
      null,
      [],
      [
        alt("A.1", "1. İletişim Bilgileri", null),
        alt("A.2", "2. Program Başlıkları", null),
        alt("A.3", "3. Programın Türü", null),
        alt("A.4", "4. Yönetim Yapısı", null),
        alt("A.5", "5. Programın Kısa Tarihçesi ve Değişiklikler", null),
        alt("A.6", "6. Önceki Yetersizliklerin ve Gözlemlerin Giderilmesi Yönünde Alınan Önlemler", null),
      ],
    ),
    bolum(
      "1",
      "Ölçüt 1 Öğrenciler",
      null,
      ["1"],
      [
        alt("1.1", "1.1 Öğrenci Kabulleri"),
        alt("1.2", "1.2 Yatay ve Dikey Geçişler, Çift Anadal ve Ders Sayma"),
        alt("1.3", "1.3 Öğrenci Değişimi"),
        alt("1.4", "1.4 Danışmanlık ve İzleme"),
        alt("1.5", "1.5 Başarı Değerlendirmesi"),
        alt("1.6", "1.6 Öğrenci Memnuniyeti"),
        alt("1.7", "1.7 Mezuniyet Koşulları"),
      ],
      [
        tablo("Tablo 1.1", "Lisans Öğrencilerinin Giriş Derecelerine İlişkin Bilgi"),
        tablo("Tablo 1.2", "Yatay Geçiş, Dikey Geçiş ve Çift Anadal Bilgileri"),
        tablo("Tablo 1.3", "Öğrenci ve Mezun Sayıları"),
      ],
    ),
    bolum(
      "2",
      "Ölçüt 2 Program Öğretim Amaçları",
      null,
      ["2"],
      [
        alt("2.1", "2.1. Tanımlanan Program Öğretim Amaçları"),
        alt("2.2", "2.2 Program Öğretim Amaçlarının FEDEK Tanımına Uyması"),
        alt("2.2b", "2.2b Kurum Özgörevleriyle Tutarlılık", "2.2"),
        alt("2.2c", "2.2c Program Öğretim Amaçlarını Belirlemede Paydaşların İşlevleri", "2.2"),
        alt("2.2d", "2.2d Program Öğretim Amaçlarının Yayımlanması", "2.2"),
        alt("2.2e", "2.2e Program Öğretim Amaçlarının Güncellenme Yöntemi", "2.2"),
        alt("2.3", "2.3 Program Öğretim Amaçlarına Ulaşma"),
      ],
    ),
    bolum(
      "3",
      "Ölçüt 3 Program Çıktıları",
      null,
      ["3"],
      [
        alt("3.1", "3.1 Tanımlanan Program Çıktıları"),
        alt("3.2", "3.2 Program Çıktılarının Ölçme ve Değerlendirme Süreci"),
        alt("3.3", "3.3 Program Çıktılarına Ulaşma"),
      ],
    ),
    bolum(
      "4",
      "Ölçüt 4 Öğretim Planı",
      null,
      ["4"],
      [
        alt("4.1", "4.1 Öğretim Planı (Müfredat)"),
        alt("4.2", "4.2 Öğretim Planını Uygulama Yöntemi"),
        alt("4.3", "4.3 Öğretim Planını Yönetim Sistemi"),
        alt("4.4", "4.4 Alan Uygulama Deneyimi"),
        alt("4.5", "4.5 Öğretim Planının Bileşenleri"),
      ],
    ),
    bolum(
      "5",
      "Ölçüt 5 Öğretim Kadrosu",
      null,
      ["5"],
      [
        alt("5.1", "5.1 Öğretim Kadrosunun Sayıca ve Nitelik Bakımından Yeterliliği"),
        alt("5.2", "5.2 Öğretim Kadrosunun Ders Verme Dışındaki Nitelikleri"),
        alt("5.3", "5.3 Atama ve Yükseltme"),
        alt("5.4", "5.4 Destek Öğretim Kadrosu"),
      ],
    ),
    bolum("6", "Ölçüt 6 Yönetim Yapısı", null, ["6"]),
    bolum(
      "7",
      "Ölçüt 7 Altyapı",
      null,
      ["7"],
      [
        alt("7.1", "7.1 Öğretim için Kullanılan Alanlar ve Donanım"),
        alt("7.2", "7.2 Diğer Alanlar ve Altyapı"),
        alt("7.3", "7.3 Çağdaş Öğrenim Araçları ve Bilişim Altyapısı"),
        alt("7.4", "7.4 Kütüphane"),
        alt("7.5", "7.5 Özel Önlemler"),
        alt("7.6", "7.6 Engelliler için Önlemler"),
      ],
    ),
    bolum(
      "8",
      "Ölçüt 8 Kurum Desteği ve Parasal Kaynaklar",
      null,
      ["8"],
      [
        alt("8.1", "8.1 Bütçe Süreci ve Kurumsal Destek"),
        alt("8.2", "8.2 Bütçenin Öğretim Kadrosu Açısından Yeterliliği"),
        alt("8.3", "8.3 Altyapı ve Donanım Desteği"),
        alt("8.4", "8.4 Teknik, İdari ve Hizmet Kadrosu Desteği"),
      ],
      [tablo("Tablo 8.1", "Parasal Kaynaklar ve Harcamalar")],
    ),
    bolum("9", "Ölçüt 9 Sürekli İyileştirme", null, ["9"]),
    bolum("10", "Ölçüt 10 Programa Özgü Ölçütler", null, ["10"]),
    bolum(
      "EK-I",
      "Ek I Programa İlişkin Ek Bilgiler",
      null,
      [],
      [
        alt("I.1", "I.1 Ders İzlenceleri", null),
        alt("I.2", "I.2 Öğretim Elemanlarının Özgeçmişleri", null),
        alt("I.3", "I.3 Donanım", null),
      ],
    ),
    bolum("EK-II", "Ek II Kurum Profili", null, []),
  ],
};

const EPDAD_OGRETMEN: OdrSablonu = {
  cerceveKod: "epdad-ogretmen",
  ad: "EPDAD Öğretmen Eğitimi ÖDR Hazırlama Kılavuzu 1.3",
  kaynak: B.epdadOdr13,
  esleme: "belgeden",
  notlar: [],
  bolumler: [
    bolum("A", "A. Programa İlişkin Genel Bilgiler", 7, []),
    bolum("1", "ES 1. Standart Alanı: Öğretimin Planlanması, Uygulanması ve Değerlendirilmesi", 8, ["1"]),
    bolum("2", "ES 2. Standart Alanı: Öğretim Elemanları ve Yetiştirilmesi", 12, ["2"]),
    bolum(
      "3",
      "ES 3. Standart Alanı: Öğrenciler: Öğrenci Alımı, Gelişimi ve Başarısı, Destek ve Rehberlik Hizmetleri",
      15,
      ["3"],
    ),
    bolum("4", "ES 4. Standart Alanı: Fakülte-Okul İş Birliği", 17, ["4"]),
    bolum("5", "ES 5. Standart Alanı: Tesisler, Öğrenme Ortamları ve Kaynakları", 19, ["5"]),
    bolum("6", "ES 6. Standart Alanı: Yönetim", 23, ["6"]),
    bolum("7", "ES 7. Standart Alanı: Kalite Güvencesi", 27, ["7"]),
    bolum(
      "EK-I",
      "EK I – Programa İlişkin Ek Bilgiler",
      29,
      [],
      [],
      [
        tablo("EK I.1", "Lisans Eğitim Programı"),
        tablo("EK I.2", "Akademik Personel Sayıları", 31),
        tablo("EK I.3", "Öğretim Kadrosunun Analizi", 32),
        tablo("EK I.4", "Öğretim Elemanları Yük Özeti", 33),
        tablo("EK I.5", "Öğrenci Analizleri", 34),
      ],
    ),
    bolum("EK-II", "EK II – Kurum Profili", 38, []),
  ],
};

const SABAK_GENEL: OdrSablonu = {
  cerceveKod: "sabak-genel",
  ad: "SABAK Özdeğerlendirme Raporu Hazırlama Revizyon 5",
  kaynak: B.sabakOdrR5,
  esleme: "dogrulanmadi",
  notlar: [
    "Bu rehber Sağlık Bilimleri Lisans Programları Değerlendirme Ölçütlerine göre numaralanır; Akredit'teki SABAK çerçevesi R4 genel ölçütleridir. Bölüm ile ölçüt eşlemesi doğrulanmadı.",
    "Başlıklar rehberin içindekiler sayfasından alınmıştır; sayfa numarası içindekiler sayfasını gösterir.",
  ],
  bolumler: [
    bolum("A", "A. Programa İlişkin Genel Bilgiler", 2, []),
    bolum("1", "Ölçüt 1. Programın Eğitim Amaçları", 2, []),
    bolum("2", "Ölçüt 2. Program Çıktıları", 2, []),
    bolum("3", "Ölçüt 3. Eğitim Planı", 2, []),
    bolum("4", "Ölçüt 4.Ölçme ve Değerlendirme", 3, []),
    bolum("5", "Ölçüt 5.Öğrenciler ve Mezunlar", 3, []),
    bolum("6", "Ölçüt 6.Öğretim Elemanları", 3, []),
    bolum("7", "Ölçüt 7.Altyapı", 3, []),
    bolum("8", "Ölçüt 8. Programın Yönetim Yapısı", 3, []),
    bolum("EK-I", "EK I Kurum Profili", 4, []),
  ],
};

/** Resmî şablonu depoda olan program çerçevelerinin ÖDR iskeletleri. */
export const ODR_SABLONLARI: readonly OdrSablonu[] = [MUDEK_LISANS, FEDEK_LISANS, SABAK_GENEL, EPDAD_OGRETMEN];

export const odrSablonu = (cerceveKod: string): OdrSablonu | undefined =>
  ODR_SABLONLARI.find((s) => s.cerceveKod === cerceveKod);
