// Bologna ders sayfası taslağı denetimi (K2-K10, K12 ve diğer kurallar). K1 (ders adıyla tutarlılık, başka
// dersten kopya) ve K11 (başka dersin yöntem metniyle aynılık) tek taslaktan denetlenemez; burada yoktur.
// apps/cli/lib/bologna-taslak.mjs `taslakDenetle` işlevinin saf, tipli taşıması. Mesajlar aynen korunur:
// CLI'deki "K8: metin" dizesi burada { kural: "K8", aciklama: "metin" } olur.
//
// İki kural seti vardır (dış inceleme 2026-11-05):
// - "cli" (varsayılan): CLI ile birebir eşdeğer, eşdeğerlik testleri bunu sınar.
// - "guncel": açık MCP'nin kullandığı set. ÖÇ sayısı 4-10 geçerli (5-8 önerilir), "-ebilme/-abilme" kabul,
//   "sahip ol/farkında ol/haberdar ol/vakıf ol" ölçülemez, AKTS iş yükü 25-30 saat/AKTS aralığı (kurum değeri
//   verilirse ±%10 toleransla). Her bulgu kuralTuru ve dayanak taşır; resmî olduğu doğrulanamayan kural resmî sayılmaz.

import type { Bulgu, KuralTuru } from "../turler.ts";
import { BOLOGNA_ESIKLERI as E, kurumAraligi, kurumAraligindaMi, turuneGoreDuzey } from "./esikler.ts";
import type { BolognaTaslagi } from "./turler.ts";

export interface TaslakDenetimSonucu {
  bulgular: Bulgu[];
  isToplam: number;
  hedef: number;
  /** "guncel" kural setinde iş yükünün kabul aralığı (saat). Kurum değeri verildiyse alt ve üst eşittir. */
  hedefAraligi?: [number, number];
}

export type TaslakKuralSeti = "cli" | "guncel";

export interface TaslakDenetimSecenekleri {
  /** "cli" kural setinde AKTS başına saat (varsayılan 30). */
  bolen?: number;
  kuralSeti?: TaslakKuralSeti;
  /** "guncel" sette kurumun AKTS başına saati; verilirse iş yükü tam AKTS × bu değer olmalı. */
  kurumBoleni?: number | undefined;
  /** "guncel" sette kurum değeri yoksa AKTS başına saat aralığı; varsayılan [25, 30]. */
  aktsSaat?: readonly [number, number];
}

/** Kuralların dayanak notları. Hiçbiri resmî belgeyle doğrulanmadı; bu yüzden hiçbiri "resmî" değildir. */
export const TASLAK_DAYANAK = {
  akredit: "Akredit iç kuralı (packages/cekirdek/src/bologna/taslak.ts); resmî dayanağı DOĞRULANMADI.",
  akts: "AKTS başına 25-30 saat yaygın uygulamadır; resmî metinle DOĞRULANMADI. Kurumun yönergesi önceliklidir.",
  kurum: "Kurumun verdiği AKTS başına saat değeri; ±%10 sapma kabul edilir (Akredit önerisi).",
} as const;

const ONERILEN_CIKTI = E.ciktiOnerilen;
const GECERLI_CIKTI = E.ciktiGecerli;

const kelime = (s: unknown): number =>
  String(s ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
const bos = (s: unknown): boolean => /^\s*(-|\.|yok|)\s*$/i.test(String(s ?? ""));

// ASCII'ye düşürülmüş Türkçe kelimeler (talimat bölüm 6), iki kural setinde de aynı (CLI dahil). Sınırlar Türkçe
// harfleri de kelime harfi sayar: eski ifadedeki `\b` ASCII dışı harfi sınır sayıyordu; doğru yazılmış "devamını",
// "notlarının" kelimelerinin içinde "devamı", "notlarını" eşleşip hoca yanlış yere hata alıyordu. "ı" ile yazılan
// doğru biçimler ve zaten doğru olan "incelenmesi" aranmaz. (İlk tur yalnız "guncel" seti düzeltmişti; ikinci tur
// 2026-12'de CLI seti de düzeltildi, apps/cli/lib/bologna-taslak.mjs ile birlikte.)
const ASCII_TURKCE_GUNCEL =
  /(?<![\p{L}\p{N}_])(icin|haftalik|ogrenme|ogrenci|ciktilar[ıi]?|ciktisi|bilisim|kaynag[ıi]|devami|uygulamali|notlarini|gelistirme|yazilim|programlamanin|tasarim[ıi]?|olusturma|degerlendirme|sinav[ıi]?|calisma|donem|guvenlik|baglant[ıi])(?![\p{L}\p{N}_])/giu;
// Ölçülemeyen çıktı kalıpları (K4). "gösterebilir", "açıklayabilir" geçerlidir.
const OLCULEMEZ = /(bilgi sahibi olur|hakkında bilgi|fikir sahibi olur|(^|\s)(öğrenir|kavrar|anlar|bilir))\.?\s*$/i;
const ZAYIF = /farkındalık/i;
// Türkçe çekimli fiille biten çıktı: açıklar, uygular, tasarlar, geliştirebilir…
const FIILLE_BITER = /(ar|er|ır|ir|ur|ür)\.?\s*$/i;
// "guncel" set: "-ebilme/-abilme" kalıbı da kabul (tasarlayabilme, analiz edebilme).
const FIILLE_BITER_GUNCEL = /(ar|er|ır|ir|ur|ür|abilme|ebilme)\.?\s*$/iu;
// "guncel" set: "sahip olur", "farkında olur", "haberdar olur", "vakıf olur" (ve -abilir, -ma biçimleri) ölçülemez.
const OLCULEMEZ_GUNCEL = /(sahibi? ol|sahip ol|farkında ol|haberdar ol|vakıf ol)\p{L}*\.?\s*$/iu;
// "guncel" set: "-lar/-ler" ile biten son sözcük çoğul isim olabilir ("algoritmalar.", "uygulamalar."). Son sözcük
// fiil sayılır: (a) aşağıdaki bilinen fiil biçimlerindense ya da (b) sondan önceki sözcük belirtme hâlinde
// (-ı/-i/-u/-ü ile biter: "Dizileri sıralar.", "Sistemi dengeler."). İkisi de yoksa çoğul isim sayılır, K4 verir.
const CIFT_ANLAMLI_FIIL = new Set([
  "açıklar",
  "çözümler",
  "denetler",
  "doğrular",
  "söyler",
  "böler",
  "sorgular",
  "irdeler",
  "gözlemler",
  "uygular",
  "tasarlar",
  "planlar",
  "yorumlar",
  "hesaplar",
  "belirler",
  "düzenler",
  "özetler",
  "işler",
  "eşler",
  "sınıflar",
  "listeler",
  "temizler",
  "kodlar",
  "programlar",
  "raporlar",
  "modeller",
  "gözler",
  "dinler",
  "izler",
  "bağlar",
  "toplar",
  "saklar",
  "sağlar",
  "hazırlar",
  "tamamlar",
  "tanımlar",
  "biçimler",
  "karşılar",
]);
const OLCULEMEZ_FIIL = /(^|\s)(öğrenir|kavrar|anlar|bilir)\.?\s*$/iu;
const BELIRTME_HALI = /[ıiuü]$/u;
const BAGLAC = new Set(["ve", "ile", "veya", "ya", "da", "de"]);
const cogulIsimleBiter = (m: string): boolean => {
  const sozcukler = m
    .trim()
    .replace(/\.\s*$/u, "")
    .toLocaleLowerCase("tr")
    .split(/\s+/);
  const son = sozcukler.at(-1) ?? "";
  const onceki = sozcukler.at(-2) ?? "";
  if (!/(lar|ler)$/u.test(son) || CIFT_ANLAMLI_FIIL.has(son)) return false;
  return !(BELIRTME_HALI.test(onceki) && !BAGLAC.has(onceki));
};

/** Kısmi ya da dışarıdan gelmiş taslak da denetlenebilir; eksik alanlar bulgu üretir. */
export type DenetlenecekTaslak = Partial<BolognaTaslagi>;

export function taslakDenetle(t: DenetlenecekTaslak, secenek: TaslakDenetimSecenekleri = {}): TaslakDenetimSonucu {
  const { bolen = 30 } = secenek;
  const guncel = secenek.kuralSeti === "guncel";
  const bulgular: Bulgu[] = [];
  const hata = (kural: string, aciklama: string) => bulgular.push({ duzey: "hata", kural, aciklama });
  const uyari = (kural: string, aciklama: string) => bulgular.push({ duzey: "uyari", kural, aciklama });
  // Konsey 9: "guncel" sette hata düzeyi yalnız resmî kurala aittir; resmî belgesi bağlanmış kural henüz yok.
  // Bu yüzden bütün bulgular sonda uyarıya iner (turuneGoreDuzey). Boş alan, tutmayan toplam, ölçülemeyen çıktı
  // gibi bulgular "engel" işaretini taşır ve "geçti"yi yine engeller; dayanaksız biçim kuralları (Yetkinlik
  // çıktısı, hafta sayısı, hafta konusu uzunluğu, SKA sayısı) engel değildir. CLI seti eski davranışı korur.
  const oneri = guncel ? uyari : hata;

  for (const alan of ["kod", "ad", "akts", "tul"] as const) if (bos(t[alan])) hata("Temel", `"${alan}" alanı boş.`);
  const [teorik = 0, uygulama = 0, lab = 0] = String(t.tul || "")
    .split("+")
    .map(Number);

  // K2, K3: metin alanları.
  const sinirlar = {
    amac: [60, 120, "Amaç"],
    icerik: [120, 250, "İçerik"],
    yontem: [40, 90, "Yöntem ve teknikler"],
  } as const;
  for (const [alan, [en, boy, ad]] of Object.entries(sinirlar) as [
    keyof typeof sinirlar,
    readonly [number, number, string],
  ][]) {
    const tr = t[alan]?.tr;
    const n = kelime(tr);
    if (bos(tr)) hata("K3", `${ad} boş ya da "-", ".", "Yok" ile doldurulmuş.`);
    else if (n < en || n > boy) hata("K2", `${ad} ${n} kelime (beklenen ${en}-${boy}).`);
    const enMetin = t[alan]?.en;
    if (bos(enMetin)) hata("K3", `${ad} İngilizcesi boş.`);
    else if (n && kelime(enMetin) < n * 0.6)
      uyari("K2", `${ad} İngilizcesi Türkçesinden belirgin biçimde kısa, kısaltılmış çeviri olabilir.`);
  }
  if (bos(t.notlar?.tr)) hata("K3", "Ders notları boş.");

  // Değerlendirme.
  const deg = t.degerlendirme ?? [];
  const degToplam = deg.reduce((s, x) => s + Number(x.katki || 0), 0);
  if (degToplam !== 100) hata("Değerlendirme", `Katkılar toplamı %${degToplam}, tam %100 olmalı.`);
  if ((uygulama > 0 || lab > 0) && !deg.some((x) => /uygulama|proje|ödev|laboratuvar|lab/i.test(x.ad))) {
    hata("Değerlendirme", "Uygulamalı derste uygulama, proje, ödev ya da laboratuvar kalemi yok.");
  }

  // K8: iş yükü = AKTS × bölen, tam eşit.
  const isyuku = t.isyuku ?? [];
  const isToplam = isyuku.reduce((s, x) => s + Number(x.sayi || 0) * Number(x.sure || 0), 0);
  const carpan = t.bolen || bolen;
  let hedef = Number(t.akts) * carpan;
  let hedefAraligi: [number, number] | undefined;
  if (!guncel) {
    if (isToplam !== hedef)
      hata(
        "K8",
        `Toplam iş yükü ${isToplam} saat, AKTS ${t.akts} × ${carpan} = ${hedef} olmalı. AKTS'yi değil saat dağılımını değiştir.`,
      );
  } else {
    const kurum = secenek.kurumBoleni ?? t.bolen;
    const [alt, ust] = secenek.aktsSaat ?? E.aktsSaat;
    const akts = Number(t.akts);
    hedefAraligi = kurum ? kurumAraligi(akts, kurum) : [akts * alt, akts * ust];
    hedef = kurum ? akts * kurum : akts * ust;
    if (kurum && !kurumAraligindaMi(isToplam, akts, kurum))
      bulgular.push({
        duzey: "hata",
        kural: "K8",
        aciklama: `Toplam iş yükü ${isToplam} saat, AKTS ${t.akts} × ${kurum} (kurum değeri) = ${hedef} olmalı (kabul ${hedefAraligi[0]}-${hedefAraligi[1]}). AKTS'yi değil saat dağılımını değiştir.`,
        kuralTuru: "kurum",
        dayanak: TASLAK_DAYANAK.kurum,
      });
    else if (!kurum && (isToplam < hedefAraligi[0] || isToplam > hedefAraligi[1]))
      bulgular.push({
        duzey: "hata",
        kural: "K8",
        aciklama: `Toplam iş yükü ${isToplam} saat, AKTS ${t.akts} için ${hedefAraligi[0]}-${hedefAraligi[1]} saat (AKTS başına ${alt}-${ust}) olmalı. AKTS'yi değil saat dağılımını değiştir.`,
        kuralTuru: "Akredit önerisi",
        dayanak: TASLAK_DAYANAK.akts,
      });
  }
  const dersSuresi = isyuku.find((x) => /ders süresi/i.test(x.ad));
  if (dersSuresi && Number(dersSuresi.sure) !== teorik + uygulama + lab) {
    uyari("K8", `Ders süresi satırı haftada ${dersSuresi.sure} saat, T+U+L toplamı ${teorik + uygulama + lab}.`);
  }

  // K6: ders yapısı.
  const yapiToplam = (t.dersYapisi ?? []).reduce((s, x) => s + Number(x.yuzde || 0), 0);
  if (yapiToplam !== 100) hata("K6", `Ders yapısı yüzdeleri toplamı %${yapiToplam}, tam %100 olmalı.`);

  // K4, K5: öğrenme çıktıları.
  const cik = t.ciktilar ?? [];
  if (!guncel) {
    if (cik.length < 8 || cik.length > 12) hata("K5", `${cik.length} öğrenme çıktısı var, 8-12 olmalı.`);
  } else if (cik.length < GECERLI_CIKTI[0] || cik.length > GECERLI_CIKTI[1])
    hata(
      "K5",
      `${cik.length} öğrenme çıktısı var, ${GECERLI_CIKTI[0]}-${GECERLI_CIKTI[1]} olmalı (${ONERILEN_CIKTI[0]}-${ONERILEN_CIKTI[1]} önerilir).`,
    );
  else if (cik.length < ONERILEN_CIKTI[0] || cik.length > ONERILEN_CIKTI[1])
    uyari("K5", `${cik.length} öğrenme çıktısı var; ${ONERILEN_CIKTI[0]}-${ONERILEN_CIKTI[1]} önerilir.`);
  const olculemez = (m: string) => OLCULEMEZ.test(m) || (guncel && OLCULEMEZ_GUNCEL.test(m));
  const fiilleBiter = (m: string) =>
    guncel ? FIILLE_BITER_GUNCEL.test(m) && !cogulIsimleBiter(m) : FIILLE_BITER.test(m);
  cik.forEach((c, i) => {
    if (c.kod !== `Ö${i + 1}`) hata("K5", `Çıktı numaralandırması kesintili: ${i + 1}. sırada "${c.kod}" var.`);
    if (bos(c.tr)) hata("K3", `${c.kod} boş.`);
    else if (guncel && OLCULEMEZ_FIIL.test(c.tr))
      uyari("K4", `${c.kod} ölçülemeyen bir fiille bitiyor (öğrenir, kavrar, anlar, bilir): "${c.tr}"`);
    else if (olculemez(c.tr) || !fiilleBiter(c.tr.trim()))
      hata("K4", `${c.kod} ölçülebilir bir eylem fiiliyle bitmiyor: "${c.tr}"`);
    else if (ZAYIF.test(c.tr))
      uyari("K4", `${c.kod} "farkındalık" ifadesi ölçmesi zor. Gözlenebilir bir eylemle yazmayı düşün.`);
    if (bos(c.en)) hata("K3", `${c.kod} İngilizcesi boş.`);
    if (!["Bilgi", "Beceri", "Yetkinlik"].includes(c.tur))
      hata("K5", `${c.kod} türü Bilgi, Beceri ya da Yetkinlik olmalı.`);
  });
  if (cik.length && !cik.some((c) => c.tur === "Yetkinlik")) oneri("K5", "En az bir çıktı Yetkinlik olmalı.");
  if (cik.length && cik.filter((c) => c.tur === "Beceri").length < cik.length / 2)
    uyari("K5", "Çıktıların çoğunluğu Beceri olmalı.");

  // K9: haftalık akış.
  const haftalar = t.haftalar ?? [];
  const [enAzHafta, enCokHafta] = E.hafta;
  if (haftalar.length < enAzHafta || haftalar.length > enCokHafta)
    oneri("Ders akışı", `${haftalar.length} hafta var, ${enAzHafta}-${enCokHafta} olmalı.`);
  for (const h of haftalar) {
    if (kelime(h.konu?.tr) < E.haftaKonuKelime)
      oneri("Ders akışı", `${h.hafta}. hafta konusu ${E.haftaKonuKelime} kelimeden kısa.`);
    if (bos(h.konu?.en)) hata("K3", `${h.hafta}. hafta İngilizcesi boş.`);
    if (bos(h.onHazirlik)) hata("K9", `${h.hafta}. hafta ön hazırlık boş.`);
    if (bos(h.dokuman)) hata("K9", `${h.hafta}. hafta dokümanlar boş.`);
  }
  if (haftalar.length && !haftalar.some((h) => /ara sınav/i.test(h.konu?.tr ?? "undefined")))
    uyari("Ders akışı", "Ara sınav haftası görünmüyor.");
  if (haftalar.length && !/yarıyıl sonu|final/i.test(haftalar.at(-1)?.konu?.tr ?? "undefined"))
    uyari("Ders akışı", "Son hafta yarıyıl sonu sınavı görünmüyor.");

  // Kaynaklar.
  const kaynaklar = (t.kaynaklar ?? []).filter((k) => !bos(k.yazar) && !bos(k.eser));
  if (kaynaklar.length < E.kaynak)
    hata("Kaynaklar", `${kaynaklar.length} geçerli kaynak var, en az ${E.kaynak} olmalı (yazar ve eser adı).`);

  // K12: çıktı katkı matrisi.
  const pler = t.programCiktilari ?? [];
  if (!pler.length) hata("K12", "Programın resmî çıktıları (programCiktilari) verilmedi. Önce bologna-al ile oku.");
  let toplamHucre = 0;
  let besler = 0;
  for (const c of cik) {
    const satir = t.katki?.[c.kod];
    if (!satir) {
      hata("K12", `${c.kod} için katkı satırı yok.`);
      continue;
    }
    const degerler = Object.entries(satir);
    for (const [p, v] of degerler) {
      if (pler.length && !pler.includes(p)) hata("K12", `${c.kod} satırında programda olmayan sütun: ${p}.`);
      if (v !== null && v !== "" && !(Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 5))
        hata("K12", `${c.kod}/${p} değeri 1-5 ya da boş olmalı, "${v}" verilmiş.`);
      if (v) {
        toplamHucre += 1;
        if (Number(v) === 5) besler += 1;
      }
    }
    if (!degerler.some(([, v]) => v)) hata("K12", `${c.kod} satırı tamamen boş.`);
  }
  if (toplamHucre >= 10 && besler / toplamHucre > 0.6)
    hata(
      "K12",
      `Dolu hücrelerin %${Math.round((100 * besler) / toplamHucre)}'i 5. Matris şişirilmiş görünüyor, ayrıştır.`,
    );

  // K7: SKA.
  const ska = t.ska ?? [];
  const skaMetni = `${E.ska[0]}-${E.ska[1]} arası, ${E.skaNumara[0]}-${E.skaNumara[1]} numaralı Sürdürülebilir Kalkınma Amacı seçilmeli.`;
  const skaGecersiz = ska.some((x) => !(x >= E.skaNumara[0] && x <= E.skaNumara[1]));
  if (skaGecersiz) hata("K7", skaMetni);
  else if (ska.length < E.ska[0] || ska.length > E.ska[1]) oneri("K7", skaMetni);

  // K10: yetkililer.
  const yetkili = t.yetkililer ?? [];
  if (!yetkili.some((y) => /koordinat/i.test(y.rol) && !bos(y.ad) && !bos(y.eposta)))
    hata("K10", "Ders koordinatörü adı ve e-postası yok.");
  if (!yetkili.some((y) => /veren/i.test(y.rol) && !bos(y.ad) && !bos(y.eposta)))
    hata("K10", "Dersi veren adı ve e-postası yok.");

  // Bölüm 6: ASCII Türkçe.
  const trMetinler = [
    t.amac?.tr,
    t.icerik?.tr,
    t.yontem?.tr,
    t.notlar?.tr,
    ...cik.map((c) => c.tr),
    ...haftalar.flatMap((h) => [h.konu?.tr, h.onHazirlik, h.dokuman]),
  ].filter(Boolean);
  const tumu = ASCII_TURKCE_GUNCEL;
  const ascii = [...new Set(trMetinler.flatMap((m) => [...String(m).matchAll(tumu)].map((x) => x[0])))];
  if (ascii.length) hata("Türkçe", `Türkçe karakteri düşürülmüş kelimeler: ${ascii.slice(0, 10).join(", ")}.`);

  // CLI hataları önce, uyarıları sonra listeler; "guncel" sette engeller önce gelir. Sıra korunur.
  const etiketli: Bulgu[] = guncel
    ? bulgular.map((b) =>
        turuneGoreDuzey({
          ...b,
          kuralTuru: b.kuralTuru ?? ("Akredit önerisi" satisfies KuralTuru),
          dayanak: b.dayanak ?? TASLAK_DAYANAK.akredit,
        }),
      )
    : bulgular;
  const once = (b: Bulgu) => b.duzey === "hata" || b.engel === true;
  const sirali = [...etiketli.filter(once), ...etiketli.filter((b) => !once(b))];
  return { bulgular: sirali, isToplam, hedef, ...(hedefAraligi ? { hedefAraligi } : {}) };
}
