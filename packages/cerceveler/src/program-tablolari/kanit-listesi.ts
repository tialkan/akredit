// Program ölçütleri için kanıt kontrol listesi (konsey 16). Her maddenin metni resmî belgeden birebir
// alınmıştır; belge, sayfa ve SHA-256 ile gelir, test metnin o sayfada geçtiğini denetler (ilke 1, 6).
// Belgede bulunamayan madde uydurulmaz: metni DOGRULANMADI, kaynağı null olur.
// SABAK Program Değerlendirici Çizelgesi R5'in numaralandırması depodaki SABAK R4 ölçüt ağacıyla
// örtüşmüyor; FEDEK Değerlendirme Kılavuzu 2.1 ölçüt başına belge listesi vermiyor. İkisi işlenmedi.

import { DOGRULANMADI } from "../sema.ts";
import { PROGRAM_BELGELERI as B } from "./kaynaklar.ts";
import type { OzguKaynak } from "./ozgu.ts";

export interface KanitMaddesi {
  cerceveKod: string;
  olcutKod: string;
  /** Kısa iç ad (Akredit'in adlandırması, resmî metin değil). */
  ad: string;
  /** Belgeden birebir alıntı ya da DOGRULANMADI. */
  metin: string;
  durum: "resmi" | "dogrulanmadi";
  kaynak: OzguKaynak | null;
  /** Akredit'in bu maddeyi karşılayan çıktısı: ck_pc_hesapla yanıtındaki alan. */
  akreditAlani?: "ornekKagitlar" | "programKaydi";
}

type Belge = { dosya: string; sha256: string };
const resmi = (
  cerceveKod: string,
  olcutKod: string,
  ad: string,
  b: Belge,
  sayfa: number,
  metin: string,
): KanitMaddesi => ({
  cerceveKod,
  olcutKod,
  ad,
  metin,
  durum: "resmi",
  kaynak: { dosya: b.dosya, sha256: b.sha256, sayfa },
});

const SBO = B.mudekSbo21;
const DIK = B.mudekDikkat30;
const M = (olcut: string, ad: string, b: Belge, sayfa: number, metin: string) =>
  resmi("mudek-lisans", olcut, ad, b, sayfa, metin);

/** Ölçüte bağlı kanıt maddeleri. Sayfa: PDF sayfa sırası (1'den başlar). */
export const KANIT_LISTESI: readonly KanitMaddesi[] = [
  M(
    "1.2",
    "İntibak örnekleri ve tutanaklar",
    SBO,
    8,
    "çift ana dal, yan dal ve öğrenci değişimi uygulamaları ile ilgili intibak uygulama örnekleri ve varsa ilgili toplantı tutanakları",
  ),
  M(
    "2.3",
    "Eğitim amaçlarının ölçülmesine dair kanıtlar",
    SBO,
    8,
    "yapılmış olan anketler, değerlendirme sonuçları, toplantı tutanakları",
  ),
  M(
    "3",
    "Doğrudan ölçme kanıtı",
    DIK,
    2,
    "yalnızca anketlerin veya yalnızca ders geçme başarı notlarının kullanılması yeterli değildir",
  ),
  M(
    "3.2",
    "PÇ sağlanma düzeyi ölçme süreci kanıtları",
    SBO,
    9,
    "kurulmuş olan sistemin detayları, öğrenci çalışmalarının ve notlarının, yapılmış olan anketlerin vb. değerlendirme sonuçları, toplantı tutanakları",
  ),
  M(
    "3.3",
    "MÜDEK çıktısı başına ders dosyaları ve öğrenci çalışmaları",
    SBO,
    9,
    "ilgili ders dosyaları, çözümlü sınav ve ödev örnekleri, tasarım raporları projeler vb.",
  ),
  M("3.3", "Staj raporları", SBO, 10, "tüm staj raporlarının kanıt olarak sunulması gerekmektedir"),
  M("4", "Kapatılmış iyileştirme çevrimi", DIK, 2, "çevriminin en az bir kez kapatıldığının"),
  M(
    "4.1",
    "Sürekli iyileştirme süreci kanıtları",
    SBO,
    11,
    "ölçme sonuçları, değerlendirme raporları, ilgili toplantı tutanakları",
  ),
  M(
    "4.2",
    "İyileştirmenin veriye dayandığına dair kanıtlar",
    SBO,
    11,
    "somut verilere dayalı olduğuna ilişkin kanıtlar",
  ),
  M(
    "5.5",
    "Son bir yılın bitirme projeleri ve listesi",
    SBO,
    11,
    "Öğrencilerin son bir yıla ait yaptıkları projelerin raporlarının tümü ile bu projelerin adlarının yer aldığı bir liste",
  ),
  M(
    "7.1",
    "Sınıf ve laboratuvar görselleri",
    SBO,
    11,
    "Programın kullandığı sınıflar, laboratuvarlar ve diğer teçhizata ait fotoğraf ve videolar",
  ),
  M(
    "7.5",
    "Eğitim kayıtları, iş sağlığı ve güvenliği, erişilebilirlik",
    SBO,
    12,
    "iş sağlığı ve güvenliği önlemleri ve engelliler için yapılmış altyapı düzenlemeleri ile ilgili belge ve bilgiler",
  ),
];

/**
 * Bir dersin ders dosyası. İzlence ve çözümlü sınav maddesi MÜDEK Sanal Belge Odaları Yönergesinden;
 * yüksek-orta-düşük örnek kâğıt ve imzalı ÇK kaydı belgelerde bulunamadı (DOGRULANMADI). Bu ikisini
 * Akredit üretir: ck_pc_hesapla yanıtındaki ornekKagitlar ve programKaydi.
 */
export const DERS_DOSYASI_LISTESI: readonly KanitMaddesi[] = [
  resmi(
    "mudek-lisans",
    "3.3",
    "Ders izlencesi, çözümlü sınav örnekleri, notlandırma",
    SBO,
    5,
    "ders izlenceleri, çözümlü sınav örnekleri, notlandırma",
  ),
  {
    cerceveKod: "mudek-lisans",
    olcutKod: "3.3",
    ad: "En yüksek, ortanca ve en düşük örnek kâğıt",
    metin: DOGRULANMADI,
    durum: "dogrulanmadi",
    kaynak: null,
    akreditAlani: "ornekKagitlar",
  },
  {
    cerceveKod: "mudek-lisans",
    olcutKod: "3.2",
    ad: "İmzalı ÇK/PÇ hesap kaydı",
    metin: DOGRULANMADI,
    durum: "dogrulanmadi",
    kaynak: null,
    akreditAlani: "programKaydi",
  },
];

export function kanitListesi(cerceveKod: string, olcutKod: string): KanitMaddesi[] {
  return KANIT_LISTESI.filter((m) => m.cerceveKod === cerceveKod && m.olcutKod === olcutKod);
}
