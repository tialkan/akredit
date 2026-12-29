// Program düzeyi PÇ sağlanması (kurucu isteği 23.12.2026: "program düzeyi PÇ aracı"). Öz değerlendirme raporu
// programın her çıktısının bütün derslerde ne düzeyde sağlandığını ister; ck_pc_hesapla tek ders hesaplar.
//
// İlke 2 (sayılar yalnız belirlenimci hesaptan): ders sonuçları asistanın elle yazdığı sayılar olarak alınmaz.
//   1) ck_pc_hesapla her dersin sonucuna imzalı bir `programKaydi` ekler; bu araç imzayı doğrular, sayıyı değiştiren
//      kaydı reddeder. İmza sürecin anahtarıyla (AKREDIT_MCP_IMZA_ANAHTARI) atılır; asistan üretemez.
//   2) Eski dönemlerin ya da başka sistemin sonuçları "beyan" olarak girebilir: her sayı (PÇ değeri, öğrenci sayısı)
//      ve her PÇ kodu, hocanın yapıştırdığı kanıt metninde aynen geçmelidir; sonuçta "beyan" diye işaretlenir.
// Ağırlıklı ortalama @akredit/olcme programPcHesapla'dır (docs/olcme-yontemi.md). Bu dosya hesap yapmaz; doğrular,
// birleştirir ve bulguları (hedef altı, ölçülmeyen, tek derste ölçülen PÇ) sayar.

import {
  AZ_OGRENCI,
  esikGecti,
  GIZLEME_ESIGI,
  GIZLILIK_NOTU,
  HESAP_SURUMU,
  oranYuvarla5,
  type PcSaglanmasi,
  programPcHesapla,
  YUVARLAMA_ESIGI,
} from "@akredit/olcme";
import { z } from "zod";
import { surecImzasi, surecImzasiDogru, surecMuhurAc, surecMuhurle } from "./kaynak-dogrula.ts";
import { AracHatasi } from "./temel.ts";

const ALAN = "akredit-program-kaydi-1";
const GIRDI_ALANI = "akredit-program-girdisi-1";
const KUCUK_ALANI = "akredit-program-kucuk-grup-1";
/** n bunun altındaysa PÇ satırı kayıtta açık yazılmaz, mühürlenir (@akredit/olcme GIZLEME_ESIGI ile aynı). */
const KUCUK_GRUP = GIZLEME_ESIGI;
/**
 * İmza anahtarı sürümü (konsey 13). Anahtar döndürülürse sonraki harfe geçilir (kb, kc...); öneksiz kayıtlar konsey
 * 13 öncesidir. Rakamsızdır: imzanın tamamı kişisel veri taramasında kimlik numarası sanılmasın. Önek imzaya da
 * girer (ALAN'a eklenir): önekli kayıttan önek silinirse öneksiz eski yoldan da doğrulanmaz.
 */
const ANAHTAR_SURUMU = "ka";

/** Ders sonucunun dayanağını zayıflatan ölçme bulguları (konsey 12); kayda girer, programda listelenir. */
export const ZAYIF_DAYANAK_KURALLARI = ["az-ogrenci", "ck-tek-soru", "arac-dusuk-guvenirlik"] as const;
const ZAYIF_ADI: Record<string, string> = {
  "az-ogrenci": `${AZ_OGRENCI}'dan az öğrenci`,
  "ck-tek-soru": "tek soruyla ölçülen çıktı",
  "arac-dusuk-guvenirlik": "güvenirliği düşük sınav",
};

/** ck_pc_hesapla'nın bir ders için verdiği, program hesabına girecek imzalı özet. */
export interface ProgramKaydi {
  dersKodu: string;
  donem: string;
  ogrenciSayisi: number;
  hesapSurumu: string;
  /** ÇK hesabında araç ağırlığı kullanıldı mı (konsey 11). Eski kayıtlarda yok. */
  aracAgirligiKullan?: boolean | undefined;
  /** Öğrenci başarı eşiği (0-100); oranın anlamı buna bağlı. Eski kayıtlarda yok. */
  esik?: number | undefined;
  /** Dersin zayıf dayanak işaretleri (ZAYIF_DAYANAK_KURALLARI). Konsey 12 öncesi kayıtlarda yok. */
  zayifDayanak?: string[] | undefined;
  /** Hiç girmeyen öğrenci 0 sayıldı mı (yöntem bayrağı, konsey 13). Eski kayıtlarda yok. */
  girmeyeniSifirSay?: boolean | undefined;
  /**
   * Not tablosu, matris ve seçeneklerin sunucu anahtarlı özeti (HMAC, rakamsız). Tuzsuz özet kullanılmaz: küçük
   * tablo deneme yoluyla bulunabilir. Aynı sayıların başka bir girdiden geldiğini ayırır (konsey 13).
   */
  girdiOzeti?: string | undefined;
  /** Hesabın yapıldığı an (ISO 8601). Eski kayıtlarda yok. */
  hesapZamani?: string | undefined;
  pcSaglanmasi: {
    pcKod: string;
    deger: number;
    katkiToplami: number;
    ckSayisi: number;
    /** Eşiği geçen öğrenci sayısı (oranın payı). Eski kayıtlarda yok. */
    esikGecenSayisi?: number | undefined;
    /** Ölçülen öğrenci sayısı (oranın paydası). Eski kayıtlarda yok. */
    olculenOgrenciSayisi?: number | undefined;
  }[];
  /**
   * Ölçülen öğrencisi 5'ten az PÇ satırları, sunucu anahtarıyla mühürlü (konsey2 4). Açık yazılsaydı paylaşılan
   * sonuçta gizlenen değer ve pay aynı yanıttan okunurdu (n=1'de öğrencinin kendi puanı). program_pc_hesapla açar.
   */
  kucukGrup?: string | undefined;
  imza: string;
}

type KayitSatiri = ProgramKaydi["pcSaglanmasi"][number];

const kucukSatirlar = z
  .array(
    z.object({
      pcKod: z.string().min(1).max(40),
      deger: z.number().min(0).max(100),
      katkiToplami: z.number().min(0),
      ckSayisi: z.number().int().min(0),
      esikGecenSayisi: z.number().int().min(0),
      olculenOgrenciSayisi: z.number().int().min(1),
    }),
  )
  .min(1)
  .max(60);

/** Mühürlü küçük grup satırları; mühür bozuksa undefined (imza denetimi zaten reddeder). */
function kucukGrupAc(muhur: string): KayitSatiri[] | undefined {
  const metin = surecMuhurAc(KUCUK_ALANI, muhur);
  if (metin === undefined) return undefined;
  try {
    const s = kucukSatirlar.safeParse(JSON.parse(metin));
    return s.success ? s.data : undefined;
  } catch {
    return undefined;
  }
}

/**
 * İmzalanan metin: alanlar sabit sırada; sayılar JSON'un kendi yazımıyla (gidiş-dönüşte değişmez).
 * Konsey 11 alanları yalnız varsa eklenir: önceki biçimde verilmiş kayıtlar doğrulanmaya devam eder, yeni kayıttan
 * bu alanları silmek ise imza metnini değiştirir ve imza geçmez.
 */
function imzaMetni(k: Omit<ProgramKaydi, "imza">): string {
  const yeni = k.aracAgirligiKullan !== undefined || k.esik !== undefined;
  return JSON.stringify([
    k.dersKodu,
    k.donem,
    k.ogrenciSayisi,
    k.hesapSurumu,
    k.pcSaglanmasi.map((p) => [
      p.pcKod,
      p.deger,
      p.katkiToplami,
      p.ckSayisi,
      ...(p.esikGecenSayisi !== undefined || p.olculenOgrenciSayisi !== undefined
        ? [p.esikGecenSayisi ?? null, p.olculenOgrenciSayisi ?? null]
        : []),
    ]),
    ...(yeni ? [k.aracAgirligiKullan ?? null, k.esik ?? null] : []),
    // Konsey 12: yalnız varsa eklenir (eski kayıtlar doğrulanır); yeni kayıttan silinirse imza geçmez.
    ...(k.zayifDayanak !== undefined ? [k.zayifDayanak] : []),
    // Konsey 13: bağlam alanları; aynı kural (yalnız varsa eklenir, yeni kayıttan silinirse imza geçmez).
    ...(k.girmeyeniSifirSay !== undefined || k.girdiOzeti !== undefined || k.hesapZamani !== undefined
      ? [k.girmeyeniSifirSay ?? null, k.girdiOzeti ?? null, k.hesapZamani ?? null]
      : []),
    // Konsey2 4: etiketle eklenir (yalnız varsa); silinir ya da değiştirilirse imza geçmez.
    ...(k.kucukGrup !== undefined ? ["kucukGrup", k.kucukGrup] : []),
  ]);
}

/** Değeri hesaplanabilen PÇ'lerden imzalı kayıt; hiçbiri yoksa (matris verilmediyse) null. */
export function programKaydiUret(s: {
  dersKodu: string;
  donem: string;
  ogrenciSayisi: number;
  hesapSurumu: string;
  aracAgirligiKullan: boolean;
  esik: number;
  girmeyeniSifirSay?: boolean | undefined;
  /** Ölçme motorunun girdi özeti; kayda sunucu anahtarıyla yeniden özetlenerek girer. */
  girdiOzeti?: string | undefined;
  hesapZamani?: string | undefined;
  bulgular: readonly { kural: string }[];
  pcSaglanmasi: readonly PcSaglanmasi[];
}): ProgramKaydi | null {
  const satirlar = s.pcSaglanmasi
    .filter((p): p is PcSaglanmasi & { deger: number } => p.deger !== null)
    // Değer iki ondalığa yuvarlanır: kayıt kopyalanıp elle taşınabilir; 17 haneli ondalık yeniden yazılırken bozulur
    // ve imza geçmez. Program değeri zaten bir ondalıkla gösterilir.
    .map((p) => ({
      pcKod: p.pcKod,
      deger: ondalikYuvarla(p.deger, 2),
      katkiToplami: p.katkiToplami,
      ckSayisi: p.ckSayisi,
      esikGecenSayisi: p.esikGecenSayisi,
      olculenOgrenciSayisi: p.olculenOgrenciSayisi,
    }));
  if (!satirlar.length) return null;
  // n < 5: satır açık yazılmaz, mühürlenir (konsey2 4); paylaşılan sonuçta da değer, oran ve pay gizlidir.
  const pc = satirlar.filter((p) => !(p.olculenOgrenciSayisi < KUCUK_GRUP));
  const kucuk = satirlar.filter((p) => p.olculenOgrenciSayisi < KUCUK_GRUP);
  const govde = {
    dersKodu: s.dersKodu,
    donem: s.donem,
    ogrenciSayisi: s.ogrenciSayisi,
    hesapSurumu: s.hesapSurumu,
    aracAgirligiKullan: s.aracAgirligiKullan,
    esik: s.esik,
    zayifDayanak: ZAYIF_DAYANAK_KURALLARI.filter((z) => s.bulgular.some((b) => b.kural === z)),
    ...(s.girmeyeniSifirSay !== undefined ? { girmeyeniSifirSay: s.girmeyeniSifirSay } : {}),
    ...(s.girdiOzeti !== undefined ? { girdiOzeti: anahtarliGirdiOzeti(s.girdiOzeti) } : {}),
    ...(s.hesapZamani !== undefined ? { hesapZamani: s.hesapZamani } : {}),
    pcSaglanmasi: pc,
    ...(kucuk.length ? { kucukGrup: surecMuhurle(KUCUK_ALANI, JSON.stringify(kucuk)) } : {}),
  };
  return { ...govde, imza: `${ANAHTAR_SURUMU}.${surecImzasi(`${ALAN}.${ANAHTAR_SURUMU}`, imzaMetni(govde))}` };
}

/**
 * Kaydın imza denetimi. "anahtar": ka önekli kayıt geçmedi; değiştirilmiş ya da sunucunun imza anahtarı değişmiş
 * olabilir (ikisi ayırt edilemez). "surum": tanınmayan anahtar sürümü. Öneksiz kayıt konsey 13 öncesidir.
 */
export function programKaydiDenetle(k: ProgramKaydi): "gecerli" | "gecersiz" | "anahtar" | "surum" {
  const { imza, ...govde } = k;
  const onek = /^(k[a-z0-9]+)\.(.*)$/u.exec(String(imza));
  if (!onek) return surecImzasiDogru(ALAN, imzaMetni(govde), imza) ? "gecerli" : "gecersiz";
  // Konsey 13'ün ilk biçimindeki "k1." öneki hiç dağıtılmadı; tanınmayan sürüm sayılır.
  if (onek[1] !== ANAHTAR_SURUMU) return "surum";
  return surecImzasiDogru(`${ALAN}.${ANAHTAR_SURUMU}`, imzaMetni(govde), onek[2] ?? "") ? "gecerli" : "anahtar";
}

/** Ölçme motorunun tuzsuz girdi özetinin sunucu anahtarıyla özeti: yanıtta tuzsuz özet açık verilmez (konsey 13). */
export function anahtarliGirdiOzeti(girdiOzeti: string): string {
  return surecImzasi(GIRDI_ALANI, girdiOzeti);
}

export function programKaydiDogru(k: ProgramKaydi): boolean {
  return programKaydiDenetle(k) === "gecerli";
}

export interface Beyan {
  dersKodu: string;
  donem: string;
  ogrenciSayisi: number;
  /** PÇ kodu → sağlanma düzeyi (0-100). */
  pcDegerleri: Record<string, number>;
  /** Sayıların alındığı metin (kurum raporundaki tablo, OBS çıktısı); hoca yapıştırır. */
  kanit: string;
}

export type ProgramDersi = ({ kayit: ProgramKaydi } | { beyan: Beyan }) & { akts?: number | undefined };

/** Kanıt metnindeki sayılar (ondalık virgül de olur: "72,5"). */
function metindekiSayilar(metin: string): Set<number> {
  const s = new Set<number>();
  for (const m of metin.matchAll(/\d+(?:[.,]\d+)?/gu)) s.add(Number(m[0].replace(",", ".")));
  return s;
}

const kacir = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
/** Kodun sözcük sınırıyla geçtiği yerler: "PÇ1", "PÇ10" ya da "XPÇ1" içinde bulunmaz (konsey3 2). */
const kodDeseni = (kod: string) => new RegExp(`(?<![\\p{L}\\p{N}])${kacir(kod)}(?![\\p{L}\\p{N}])`, "giu");
/** Metinde geçen herhangi bir çıktı kodu ("PÇ3", "PO12"): beyanda adı geçmese de değer aralığını keser (konsey3 2). */
const herKodDeseni = /(?<![\p{L}\p{N}])\p{L}{1,6}\d+(?![\p{L}\p{N}])/gu;
/** Öğrenci ya da kişi sayısı olan sayılar PÇ değeri sayılmaz (konsey3 2). */
const sayiDeseni = /(?<![\p{L}\p{N}])(\d+(?:[.,]\d+)?)(?!\d|[.,]\d|\s*(?:öğrenci|kişi|katılımcı))/gu;
/** Aralıktaki ilk PÇ değeri adayı: öğrenci/kişi sayısı olmayan ilk sayı. */
function ilkDeger(metin: string): number | undefined {
  for (const m of metin.matchAll(sayiDeseni)) return Number((m[1] ?? "").replace(",", "."));
  return undefined;
}

/**
 * Beyan kanıt metninde geçmeyen sayı ya da PÇ kodu; boşsa beyan tutarlı. PÇ değeri yalnız kodun geçtiği satırda,
 * koddan sonra ve aynı satırdaki bir sonraki herhangi bir koddan önce aranır; yalnız ilk sayı (öğrenci/kişi sayısı
 * değilse) değer sayılır (konsey3 2).
 */
export function beyanSorunlari(b: Beyan): string[] {
  const kucuk = b.kanit.toLocaleLowerCase("tr");
  const kodlar = Object.keys(b.pcDegerleri).map((k) => k.toLocaleLowerCase("tr"));
  const sorunlar: string[] = [];
  if (!metindekiSayilar(b.kanit).has(b.ogrenciSayisi)) sorunlar.push(`öğrenci sayısı (${b.ogrenciSayisi})`);
  for (const [pc, v] of Object.entries(b.pcDegerleri)) {
    const kod = pc.toLocaleLowerCase("tr");
    let bulundu = false;
    let degerVar = false;
    for (const satir of kucuk.split(/\r?\n/u)) {
      for (const m of satir.matchAll(kodDeseni(kod))) {
        bulundu = true;
        const bas = m.index + m[0].length;
        let son = satir.length;
        for (const diger of kodlar) {
          for (const d of satir.slice(bas).matchAll(kodDeseni(diger))) son = Math.min(son, bas + d.index);
        }
        for (const d of satir.slice(bas).matchAll(herKodDeseni)) son = Math.min(son, bas + d.index);
        if (ilkDeger(satir.slice(bas, son)) === v) degerVar = true;
      }
    }
    if (!bulundu) sorunlar.push(`${pc} kodu`);
    if (!degerVar) sorunlar.push(`${pc} değeri (${v})`);
  }
  return sorunlar;
}

export type Agirlik = "esit" | "akts" | "katki";

export interface ProgramPcGirdisi {
  program?: string | undefined;
  agirlik: Agirlik;
  hedef?: number | undefined;
  /** Oran hedefi (0-100): eşiği geçen ders-öğrenci kaydı yüzdesi en az bu olmalı. */
  oranHedefi?: number | undefined;
  programCiktilari?: string[] | undefined;
  dersler: ProgramDersi[];
  /** Önceki dönemin program düzeyi PÇ değerleri (konsey 17); beyandır, yalnız fark için kullanılır. */
  oncekiDonem?: { donem: string; pcDegerleri: Record<string, number> } | undefined;
}

const EKSIK = "EKSİK";

/**
 * Ondalık yuvarlama: yarım sıfırdan uzağa, iki yönde simetrik (konsey2 15). Math.round yarımı +∞'a götürür
 * (-2,25 → -2,2). Kayan nokta artığı (72,45 = 72,4499…) 12 anlamlı haneye indirilerek ondalık niyet korunur.
 */
export function ondalikYuvarla(x: number, hane: number): number {
  const k = 10 ** hane;
  const m = Math.round(Number((Math.abs(x) * k).toPrecision(12))) / k;
  return m === 0 ? 0 : Math.sign(x) * m;
}
const yuvarla = (x: number) => ondalikYuvarla(x, 1);
const anahtar = (d: { dersKodu: string; donem: string }) => `${d.dersKodu}\u0000${d.donem}`;
/**
 * Tekrar denetimi anahtarı: boşluklar kırpılır, büyük/küçük harf tr-TR'ye göre eşlenir (konsey3 14). tr-TR'de
 * "I" "ı"ya iner; ders kodu Latin harfle de yazıldığından "ı" "i" sayılır: BIL101, bil101 ve BİL101 aynı derstir.
 */
const katla = (s: string) => s.trim().toLocaleLowerCase("tr-TR").replaceAll("ı", "i");
const tekrarAnahtari = (d: { dersKodu: string; donem: string }) => `${katla(d.dersKodu)}\u0000${katla(d.donem)}`;

const KAYIT_SORUNU = {
  gecersiz: "değiştirilmiş ya da sunucu yeniden kurulmuş",
  anahtar: "kayıt değiştirilmiş ya da sunucunun imza anahtarı değişti",
  surum: "imza anahtarı sürümü tanınmıyor",
} as const;

export function programPcBirlestir(g: ProgramPcGirdisi) {
  // 1) Doğrulama: bütün sorunlar birlikte söylenir; biri bile varsa hesap yapılmaz.
  const sorunlar: string[] = [];
  const gorulen = new Set<string>();
  const satirlar = g.dersler.map((d) => {
    const kaynak = "kayit" in d ? d.kayit : d.beyan;
    const ad = `${kaynak.dersKodu} (${kaynak.donem})`;
    if (gorulen.has(tekrarAnahtari(kaynak))) sorunlar.push(`${ad} iki kez verilmiş. Her dersi bir kez verin.`);
    gorulen.add(tekrarAnahtari(kaynak));
    if ("kayit" in d) {
      let durum = programKaydiDenetle(d.kayit);
      if (durum === "gecerli" && d.kayit.kucukGrup !== undefined && !kucukGrupAc(d.kayit.kucukGrup)) durum = "gecersiz";
      if (durum !== "gecerli")
        sorunlar.push(
          `${ad}: kayıt doğrulanamadı (${KAYIT_SORUNU[durum]}). Bu dersi ck_pc_hesapla ile yeniden hesaplayıp yeni programKaydi'ni verin.`,
        );
    } else {
      const eksik = beyanSorunlari(d.beyan);
      if (eksik.length)
        sorunlar.push(
          `${ad}: beyan kanıt metninde geçmiyor: ${eksik.join(", ")}. Sayıları kanıttaki gibi yazın ya da kanıtı ekleyin.`,
        );
      if (g.agirlik === "katki")
        sorunlar.push(
          `${ad}: katkı ağırlığı beyanlı derste kullanılamaz (katkı toplamı bilinmiyor). Eşit ya da AKTS ağırlığı seçin.`,
        );
    }
    if (g.agirlik === "akts" && !(d.akts !== undefined && d.akts > 0))
      sorunlar.push(`${ad}: AKTS yok. AKTS'yi yazın ya da eşit ağırlık seçin.`);
    const pc: ProgramKaydi["pcSaglanmasi"] =
      "kayit" in d
        ? [
            ...d.kayit.pcSaglanmasi.map((p) => ({ ...p })),
            ...(d.kayit.kucukGrup !== undefined ? (kucukGrupAc(d.kayit.kucukGrup) ?? []) : []),
          ]
        : Object.entries(d.beyan.pcDegerleri).map(([pcKod, deger]) => ({ pcKod, deger, katkiToplami: 0, ckSayisi: 0 }));
    return {
      dersKodu: anahtar(kaynak),
      gorunenKod: kaynak.dersKodu,
      donem: kaynak.donem,
      dayanak: "kayit" in d ? ("hesap" as const) : ("beyan" as const),
      hesapSurumu: "kayit" in d ? d.kayit.hesapSurumu : undefined,
      esik: "kayit" in d ? d.kayit.esik : undefined,
      aracAgirligiKullan: "kayit" in d ? d.kayit.aracAgirligiKullan : undefined,
      zayif: [
        ...new Set([
          // Az öğrenci ders başına değil PÇ satırı başına da bakılır: 40 öğrencili derste PÇ'yi 3 kişi ölçebilir.
          ...(kaynak.ogrenciSayisi < AZ_OGRENCI ||
          pc.some((p) => p.olculenOgrenciSayisi !== undefined && p.olculenOgrenciSayisi < AZ_OGRENCI)
            ? ["az-ogrenci"]
            : []),
          ...("kayit" in d ? (d.kayit.zayifDayanak ?? []) : []),
        ]),
      ],
      ogrenciSayisi: kaynak.ogrenciSayisi,
      ...(d.akts !== undefined ? { akts: d.akts } : {}),
      pcSaglanmasi: pc.map(({ esikGecenSayisi, olculenOgrenciSayisi, ...p }) => ({
        ...p,
        ...(esikGecenSayisi !== undefined && olculenOgrenciSayisi !== undefined
          ? { esikGecenSayisi, olculenOgrenciSayisi }
          : {}),
      })),
    };
  });
  if (sorunlar.length)
    throw new AracHatasi(`Program hesabı yapılmadı. Düzeltip yeniden deneyin: ${sorunlar.slice(0, 10).join(" ")}`);

  // 2) Hesap: @akredit/olcme (ağırlıklı ortalama). Ders anahtarı kod+dönemdir: aynı ders iki dönemde ayrı sayılır.
  const bilgi = new Map(satirlar.map((s) => [s.dersKodu, s]));
  const hesap = programPcHesapla(satirlar, { agirlik: g.agirlik });

  // Konsey2 4: ölçülen öğrencisi 5'ten az ders-PÇ satırının kendi değeri gösterilmez. Program değeri yalnız bu
  // satırlardan geliyor ve toplam öğrenci 5'ten azsa o da gösterilmez; oranın paydası 5'ten azsa oran gösterilmez.
  // Sınır: büyük bir dersle birleşmiş küçük dersin değeri, büyük dersinki bilinirse ağırlıklı ortalamadan çıkarılabilir.
  const kucukOlculen = (dersKodu: string, pcKod: string): number | undefined => {
    const o = bilgi.get(dersKodu)?.pcSaglanmasi.find((x) => x.pcKod === pcKod)?.olculenOgrenciSayisi;
    return o !== undefined && o < GIZLEME_ESIGI ? o : undefined;
  };
  const pcSonuclari = hesap.map((p) => {
    const kucukler = p.dersler.map((x) => kucukOlculen(x.dersKodu, p.pcKod));
    const hepsiKucuk =
      kucukler.length > 0 &&
      kucukler.every((o) => o !== undefined) &&
      kucukler.reduce<number>((t, o) => t + (o ?? 0), 0) < GIZLEME_ESIGI;
    const deger = p.deger === null || hepsiKucuk ? null : yuvarla(p.deger);
    const oranGizli = p.olculenOgrenciSayisi > 0 && p.olculenOgrenciSayisi < GIZLEME_ESIGI;
    const oran = oranGizli ? null : p.esikGecenOrani;
    return {
      pcKod: p.pcKod,
      deger,
      dersSayisi: p.dersSayisi,
      ogrenciSayisi: p.ogrenciSayisi,
      // Oran: Σ eşiği geçen / Σ ölçülen ders-öğrenci kaydı (aynı öğrenci her derste ayrı sayılır). Payda 10'dan
      // azsa gösterimde 5 puana yuvarlanır ve pay gösterilmez (pay ile payda yan yana kalırsa kesin oran
      // yeniden hesaplanır; konsey 11 denetimi); hedef karşılaştırması yuvarlanmamış oranla yapılır.
      esikGecenSayisi: p.olculenOgrenciSayisi < YUVARLAMA_ESIGI ? null : p.esikGecenSayisi,
      olculenOgrenciSayisi: p.olculenOgrenciSayisi,
      esikGecenOrani: oran !== null && p.olculenOgrenciSayisi < YUVARLAMA_ESIGI ? oranYuvarla5(oran) : oran,
      oranDersSayisi: p.oranDersSayisi,
      ...(hepsiKucuk || oranGizli ? { gizlilikNotu: GIZLILIK_NOTU } : {}),
      ...(g.oranHedefi !== undefined && oran !== null
        ? { oranHedefiKarsilandi: esikGecti(100 * oran, g.oranHedefi) }
        : {}),
      // Karşılaştırma yuvarlanmamış değerle ve yalnız kayan nokta toleransıyla (esikGecti): 64,96 hedef 65'i karşılamaz.
      ...(g.hedef !== undefined && p.deger !== null && !hepsiKucuk
        ? { hedefKarsilandi: esikGecti(p.deger, g.hedef) }
        : {}),
      dersler: p.dersler.map((x) => {
        const b = bilgi.get(x.dersKodu);
        return {
          dersKodu: b?.gorunenKod ?? x.dersKodu,
          donem: b?.donem ?? "",
          deger: kucukOlculen(x.dersKodu, p.pcKod) !== undefined ? null : yuvarla(x.deger),
          agirlik: x.agirlik,
          dayanak: b?.dayanak ?? "hesap",
        };
      }),
    };
  });

  // 3) Bulgular: yalnız sayım ve karşılaştırma; yorum ve karar programındır.
  // Gizlenen değer de ölçülmüştür: "ölçülmedi" sayımı hesaptan yapılır.
  const olculen = new Set(hesap.filter((p) => p.deger !== null).map((p) => p.pcKod));
  const olculmeyen = (g.programCiktilari ?? []).filter((pc) => !olculen.has(pc));
  const tanimsiz = g.programCiktilari?.length ? [...olculen].filter((pc) => !g.programCiktilari?.includes(pc)) : [];
  const bulgular: { tur: string; pcKod?: string; aciklama: string }[] = [];
  for (const p of pcSonuclari) {
    if (p.hedefKarsilandi === false)
      bulgular.push({
        tur: "hedef_alti",
        pcKod: p.pcKod,
        aciklama: `${p.pcKod}: ${p.deger}, hedefin (${g.hedef}) altında.`,
      });
    if (p.oranHedefiKarsilandi === false)
      bulgular.push({
        tur: "oran_hedef_alti",
        pcKod: p.pcKod,
        aciklama: `${p.pcKod}: eşiği geçen oran hedefin (%${g.oranHedefi}) altında.`,
      });
    if (g.oranHedefi !== undefined && p.deger !== null && p.oranDersSayisi < p.dersSayisi)
      bulgular.push({
        tur: "oran_eksik",
        pcKod: p.pcKod,
        aciklama: `${p.pcKod}: ${p.dersSayisi - p.oranDersSayisi} dersin öğrenci düzeyi sonucu yok; oran yalnız ${p.oranDersSayisi} dersten.`,
      });
    if (p.dersSayisi === 1)
      bulgular.push({
        tur: "tek_ders",
        pcKod: p.pcKod,
        aciklama: `${p.pcKod} yalnız bir derste ölçülmüş (${p.dersler[0]?.dersKodu}); sonuç o derse bağlı.`,
      });
  }
  for (const pc of olculmeyen)
    bulgular.push({ tur: "olculmedi", pcKod: pc, aciklama: `${pc}: verilen derslerin hiçbirinde ölçülmemiş.` });
  for (const pc of tanimsiz)
    bulgular.push({
      tur: "listede_yok",
      pcKod: pc,
      aciklama: `${pc} derslerde ölçülmüş ama programın çıktı listesinde yok. Kodu denetleyin.`,
    });
  // Aynı çıktının farklı yazımı ("P1", "PÇ1", "PC-1") ayrı satır olur; birleştirmeden uyarılır.
  const kodAnahtari = (k: string) => k.toLocaleUpperCase("tr").replace(/[ÇC\s._-]/gu, "");
  const gruplar = new Map<string, string[]>();
  for (const p of pcSonuclari)
    gruplar.set(kodAnahtari(p.pcKod), [...(gruplar.get(kodAnahtari(p.pcKod)) ?? []), p.pcKod]);
  for (const kodlar of gruplar.values())
    if (kodlar.length > 1)
      bulgular.push({
        tur: "kod_yazimi",
        aciklama: `${kodlar.join(", ")} aynı çıktı olabilir; derslerde aynı yazımı kullanın, yoksa ayrı çıktı sayılır.`,
      });
  const beyanli = satirlar.filter((s) => s.dayanak === "beyan");
  if (beyanli.length)
    bulgular.push({
      tur: "beyan",
      aciklama: `${beyanli.length} dersin sonucu beyandır (Akredit hesaplamadı): ${beyanli.map((s) => s.gorunenKod).join(", ")}.`,
    });
  const esikler = [...new Set(satirlar.map((s) => s.esik).filter((e) => e !== undefined))];
  if (esikler.length > 1)
    bulgular.push({
      tur: "esik_farkli",
      aciklama: `Dersler farklı başarı eşikleriyle hesaplanmış (${esikler.join(", ")}); birleşik oran bu eşiklere göredir.`,
    });
  // Konsey 12: sürüm ve yöntem karışımı birleştirmeyi durdurmaz (eski dönemler eski sürümle hesaplanmış olabilir)
  // ama açıkça söylenir; güncel olmayan sürümlü kayıt "eski sürüm" diye listelenir.
  const surumler = [...new Set(satirlar.map((s) => s.hesapSurumu).filter(Boolean))];
  if (surumler.length > 1)
    bulgular.push({
      tur: "surum_karisik",
      aciklama: `Dersler farklı hesap sürümleriyle hesaplanmış (${surumler.join(", ")}); sonuçlar tam karşılaştırılabilir değil.`,
    });
  const eski = satirlar.filter((s) => s.hesapSurumu !== undefined && s.hesapSurumu !== HESAP_SURUMU);
  if (eski.length)
    bulgular.push({
      tur: "eski_surum",
      aciklama: `${eski.length} dersin kaydı eski sürümle (güncel: ${HESAP_SURUMU}): ${eski.map((s) => `${s.gorunenKod} (${s.hesapSurumu})`).join(", ")}. Gerekirse yeniden hesaplayın.`,
    });
  const yontemler = new Set(satirlar.map((s) => s.aracAgirligiKullan).filter((y) => y !== undefined));
  if (yontemler.size > 1)
    bulgular.push({
      tur: "yontem_karisik",
      aciklama: "Derslerin bir kısmı araç ağırlıklı, bir kısmı ham puanla hesaplanmış.",
    });
  for (const s of satirlar)
    if (s.zayif.length)
      bulgular.push({
        tur: "zayif_dayanak",
        aciklama: `${s.gorunenKod} (${s.donem}) sonucunun dayanağı zayıf: ${s.zayif.map((z) => ZAYIF_ADI[z] ?? z).join(", ")}.`,
      });

  // 4) İyileştirme kaydı şablonu (konsey 17): bulgu hesaptan dolu; karar, eylem ve sonraki ölçüm insanındır, EKSİK
  // gelir. Eylem önerilmez. Önceki dönem verildiyse fark gösterilen (bir ondalık) değerden hesaplanır.
  const iyilestirmeKayitlari = pcSonuclari
    .filter((p) => p.hedefKarsilandi === false || p.oranHedefiKarsilandi === false)
    .map((p) => {
      const once = g.oncekiDonem?.pcDegerleri[p.pcKod];
      return {
        pcKod: p.pcKod,
        bulgu: {
          turler: [
            ...(p.hedefKarsilandi === false ? ["hedef_alti"] : []),
            ...(p.oranHedefiKarsilandi === false ? ["oran_hedef_alti"] : []),
          ],
          deger: p.deger,
          ...(g.hedef !== undefined ? { hedef: g.hedef } : {}),
          esikGecenOrani: p.esikGecenOrani,
          ...(g.oranHedefi !== undefined ? { oranHedefi: g.oranHedefi } : {}),
          donemler: [...new Set(p.dersler.map((d) => d.donem))],
        },
        karar: { ad: EKSIK, tarih: EKSIK },
        eylem: EKSIK,
        sonrakiDonemOlcumu: EKSIK,
        ...(g.oncekiDonem && once !== undefined && p.deger !== null
          ? {
              oncekiDonem: {
                donem: g.oncekiDonem.donem,
                deger: once,
                fark: yuvarla(p.deger - once),
                dayanak: "beyan" as const,
              },
            }
          : {}),
      };
    });

  return {
    ...(g.program ? { program: g.program } : {}),
    agirlik: g.agirlik,
    ...(g.hedef !== undefined ? { hedef: g.hedef } : {}),
    ...(g.oranHedefi !== undefined ? { oranHedefi: g.oranHedefi } : {}),
    kapsam: {
      dersSayisi: satirlar.length,
      hesapliDers: satirlar.length - beyanli.length,
      beyanliDers: beyanli.length,
      donemler: [...new Set(satirlar.map((s) => s.donem))],
    },
    pcSonuclari,
    olculmeyenPcler: olculmeyen,
    bulgular,
    iyilestirmeKayitlari,
  };
}
