// Herkese açık MCP araçları. Hepsi salt okuma ve deterministiktir: model çağrısı yok, kurum verisi yok,
// durum yok. Ölçüt metni yalnız resmî belgeden çıkarılmış çerçeve verisinden gelir (ilke 6); belgeden
// alınamayan metin DOĞRULANMADI olarak döner. Sayılar yalnız @akredit/olcme hesabından gelir (ilke 2).
// Öz değerlendirme iskeleti metin yazmaz: her bölüm EKSİK işaretiyle ve gereken kanıt türleriyle döner (ilke 1).

import { dilDenetle, type MatrisDegeri } from "@akredit/cekirdek";
import {
  belgeAdi,
  type Cerceve,
  DERS_DOSYASI_LISTESI,
  DOGRULANMADI,
  EPDAD_DERECELENDIRME_ANAHTARI,
  type KanitMaddesi,
  type KaynakBelge,
  kanitListesi,
  ODR_SABLONLARI,
  type Olcut,
  type OlcutEki,
  type OzguKaynak,
  odrSablonu,
  olcutEkleri,
  ozguBagi,
  ozguBolumListesi,
  PROGRAM_BELGELERI,
  PROGRAM_CERCEVELERI,
  tumOlcutler,
  YOKAK_KIDR_3_2_1,
  YOKAK_KURUMSAL_3_3,
} from "@akredit/cerceveler";
import {
  type CkPcMatrisi,
  dersiOlc,
  GIZLEME_ESIGI,
  HESAP_SURUMU,
  kucukGrupGizle,
  olcmeGirdiSorunlari,
} from "@akredit/olcme";
import { TURKCE_ADLAR } from "@akredit/yz";
import { z } from "zod";
import { BOLOGNA_ARACLARI, bolognaDenetleAraci } from "./bologna.ts";
import { kaynakBicimleAraci } from "./kaynak.ts";
import { kaynakDogrulaAraci } from "./kaynak-dogrula.ts";
import { notTablosuAyristirAraci } from "./not-tablosu.ts";
import { anahtarliGirdiOzeti, programKaydiUret, programPcBirlestir } from "./program-pc.ts";
import { akreditBaslaAraci } from "./promptlar.ts";
import { type AcikArac, AracHatasi, arac, DEPO, type Kaynak, KOD_KAYNAGI } from "./temel.ts";
import { engelCozAraci, kurulumYardimiAraci } from "./yardim.ts";

export * from "./temel.ts";

// ---------------------------------------------------------------- Çerçeve yardımcıları

const BELGE_ADI: Record<string, string> = {
  [YOKAK_KURUMSAL_3_3.kaynak?.dosya ?? ""]:
    "YÖKAK Değerlendirme Programları Kılavuzu 3.3, Ek-1 Dereceli Değerlendirme Anahtarı",
  [YOKAK_KIDR_3_2_1.kaynak?.dosya ?? ""]: "YÖKAK KİDR Hazırlama Kılavuzu 3.2.1",
};
for (const e of YOKAK_KURUMSAL_3_3.ekKaynaklar)
  if (e.dosya && !BELGE_ADI[e.dosya]) BELGE_ADI[e.dosya] = "YÖKAK Değerlendirme Ölçütleri 3.1";
for (const b of Object.values(PROGRAM_BELGELERI)) if (b.dosya && !BELGE_ADI[b.dosya]) BELGE_ADI[b.dosya] = b.not;

/** Aranabilir çerçeveler: YÖKAK kurumsal 3.3 (varsayılan) ve resmî belgeden alınan program çerçeveleri. */
const CERCEVELER: readonly Cerceve[] = [YOKAK_KURUMSAL_3_3, ...PROGRAM_CERCEVELERI];
const CERCEVE_KODLARI = CERCEVELER.map((c) => c.kod);
// Serbest metin: desteklenmeyen kurul genel girdi hatası yerine açık 'henüz yok' yanıtı alır (konsey 18).
const cerceveGirdisi = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .default(YOKAK_KURUMSAL_3_3.kod)
  .describe(
    `Çerçeve kodu. Varsayılan YÖKAK (${YOKAK_KURUMSAL_3_3.kod}). Program akreditasyonu: ${PROGRAM_CERCEVELERI.map((c) => c.kod).join(", ")}. Başka kurul henüz yok.`,
  );
/** Harf farkını, Türkçe karakteri, boşluk ve alt çizgiyi yok sayar: 'MÜDEK Lisans' -> 'mudek-lisans' (konsey 18 denetimi). */
const kodYalin = (metin: string): string =>
  metin
    .toLocaleLowerCase("tr")
    .replace(/[çğıöşü]/gu, (h) => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" })[h] ?? h)
    .replace(/[\s_]+/gu, "-");
/**
 * Tam kod (yalınlaştırılmış) tek çerçeve verir. Yalnız kurul adı ('mudek', 'SABAK') verilirse o kurulun
 * çerçeveleri aday olur: tek aday doğrudan seçilir, birden çok aday 'birini seçin' yanıtına gider.
 */
function cerceveBul(kod: string): Cerceve | Cerceve[] | undefined {
  const y = kodYalin(kod);
  const tam = CERCEVELER.find((c) => kodYalin(c.kod) === y);
  if (tam) return tam;
  const adaylar = CERCEVELER.filter((c) => kodYalin(c.kod).startsWith(`${y}-`));
  if (adaylar.length === 1) return adaylar[0];
  return adaylar.length > 1 ? adaylar : undefined;
}

/** Kurul adı birden çok çerçeveye denk geliyor: ölçüt üretilmez, hocaya hangisi olduğu sorulur. */
const cerceveSec = (adaylar: readonly Cerceve[]) => ({
  sonuc: {
    destekleniyor: true,
    secimGerekli: true,
    mesaj: `Bu kurulun birden çok çerçevesi var; şunlardan birini seçin: ${adaylar.map((c) => c.kod).join(", ")}.`,
    adaylar: adaylar.map((c) => c.kod),
  },
  kaynak: [],
  hocayaSimdiSor: true,
  sonrakiAdim:
    "Hocaya adayları numaralı seçenek olarak sorun; seçtiği kodu cerceve olarak verip aracı yeniden çağırın.",
});

/** Desteklenmeyen kurul: ölçüt metni üretilmez, kurul adı yazılmaz, YÖKAK kurumsal ölçütlerine yönlendirilir. */
// İstenen metin geri yazılmaz (ilke 5): yalnız eşleşme olmadığı söylenir.
const kapsamDisi = () => ({
  sonuc: {
    destekleniyor: false,
    mesaj: `Bu kurulun ölçütleri Akredit'te henüz yok; ölçüt metni üretilmedi. Kurum düzeyindeki işler için YÖKAK kurumsal ölçütlerini (${YOKAK_KURUMSAL_3_3.kod}) kullanabilirsiniz; kurulun güncel ölçütlerini kurulun kendi sitesinden alın.`,
    desteklenenler: CERCEVE_KODLARI,
  },
  kaynak: [],
  sonrakiAdim:
    "Hocaya bu kurulun henüz olmadığını tek cümleyle söyleyin; kurul ölçütü ya da adı uydurmayın. YÖKAK kurumsal ölçütleriyle devam etmeyi önerin (olcut_ara, cerceve verilmeden).",
});

/**
 * Ölçüt belgesi ile ek belgelerin (ÖDR şablonu, kılavuz) sürüm numarası uyuşmuyorsa not döner (konsey 18).
 * Yalnız program çerçeveleri. Sürüm belge notundan okunur ('Sürüm 3.1', 'Revizyon 5', 'R4'); okunamayan belge karşılaştırılmaz.
 */
const surumNo = (metin: string): string | null => /(?:Sürüm|Revizyon|\bR)\s?(\d+(?:\.\d+)?)/u.exec(metin)?.[1] ?? null;
function surumNotu(c: Cerceve): string | undefined {
  // YÖKAK 3.3 ana başlıkları bilerek 3.1 belgesinden alınır; not yalnız program çerçevelerinde çıkar.
  if (!PROGRAM_CERCEVELERI.includes(c)) return undefined;
  const ana = surumNo(c.surum.startsWith("R") ? c.surum : `Sürüm ${c.surum}`);
  if (!ana) return undefined;
  const farkli = c.ekKaynaklar.filter((b) => {
    const n = b.not ? surumNo(b.not) : null;
    return n !== null && n !== ana;
  });
  if (!farkli.length) return undefined;
  return `Ölçüt belgesi ${c.surum}; ${farkli.map((b) => b.not).join(" ")} Belge sürümleri farklı, güncelliği kurumdan teyit edin.`;
}

/** Düzey tanımı belgeden ayrılamayan gösterge için dönen değer; tanım uydurulmaz. */
export const OKUNAMADI = "Belgeden okunamadı";

function ozguKaynagi(k: OzguKaynak): Kaynak {
  const b = Object.values(PROGRAM_BELGELERI).find((x) => x.dosya === k.dosya);
  return {
    ad: belgeAdi(k.dosya),
    adres: b?.adres ?? DEPO,
    sayfa: k.sayfa,
    sha256: k.sha256,
    ...(b?.erisimTarihi ? { erisimTarihi: b.erisimTarihi } : {}),
  };
}

/** Kanıt maddesi yanıtı: resmî maddede belge ve sayfa, olmayanda DOĞRULANMADI (konsey 16). */
const kanitMaddesiYaz = (m: KanitMaddesi) => ({
  ad: m.ad,
  durum: m.durum,
  metin: m.metin,
  kaynakSayfa: m.kaynak ? { belge: belgeAdi(m.kaynak.dosya), sayfa: m.kaynak.sayfa } : null,
});

/**
 * Ölçütün kanıt maddeleri: önce resmî kanıt listesi (KANIT_LISTESI); yoksa belgedeki örnek kanıtlar
 * kaynak sayfasıyla (konsey3 6). İkisi de yoksa boş döner.
 */
function olcutKanitlari(c: Cerceve, o: Olcut) {
  const liste = kanitListesi(c.kod, o.kod);
  if (liste.length) return liste.map(kanitMaddesiYaz);
  const belge = belgeKaynagi(c, o.kaynakDosya, null).ad;
  return (o.ornekKanitlar ?? []).map((metin, i) => {
    const sayfa = o.ornekKanitSayfalari?.[i];
    return {
      durum: "resmi" as const,
      metin,
      kaynakSayfa: typeof sayfa === "number" ? { belge, sayfa } : null,
    };
  });
}

function ekYaz(e: OlcutEki) {
  if (e.tur === "gosterge")
    return {
      tur: "gosterge" as const,
      no: e.no,
      metin: e.metin,
      duzeyler: EPDAD_DERECELENDIRME_ANAHTARI.duzeyler.map((d) => ({
        duzey: d.ad,
        metin: e.duzeyler ? e.duzeyler[d.kod] : OKUNAMADI,
      })),
      kaynakSayfa: e.kaynak.sayfa,
    };
  return { tur: "ozgu_konu" as const, bolum: e.bolumKod, grup: e.grup, metin: e.metin, kaynakSayfa: e.kaynak.sayfa };
}

/** Çerçevenin bütün ek öğeleri (bütün bölümler dahil; arama içindir, seçim değildir). */
function tumEkler(c: Cerceve): { olcutKod: string; e: OlcutEki }[] {
  const bolumler = ozguBolumListesi(c.kod).map((b) => b.kod);
  return tumOlcutler(c.olcutler).flatMap((o) =>
    olcutEkleri(c.kod, o.kod, bolumler).map((e) => ({ olcutKod: o.kod, e })),
  );
}

function belgeKaynagi(c: Cerceve, dosya: string | null | undefined, sayfa: number | null): Kaynak {
  const belgeler: KaynakBelge[] = [...(c.kaynak ? [c.kaynak] : []), ...c.ekKaynaklar];
  const b = belgeler.find((x) => x.dosya === (dosya ?? c.kaynak?.dosya)) ?? c.kaynak;
  if (!b) return { ad: c.ad, adres: DEPO };
  return {
    ad: BELGE_ADI[b.dosya ?? ""] ?? c.ad,
    adres: b.adres,
    sayfa,
    sha256: b.sha256,
    erisimTarihi: b.erisimTarihi,
  };
}

/** Kaynakta tek sayfa yoksa 'sayfa: null' yerine anılan sayfaların aralığı yazılır (konsey 15). */
function aralikli(k: Kaynak, sayfalar: readonly (number | null | undefined)[]): Kaynak {
  const { sayfa: _s, ...geri } = k;
  const n = sayfalar.filter((x): x is number => typeof x === "number");
  if (!n.length) return geri;
  const [en, eb] = [Math.min(...n), Math.max(...n)];
  return { ...geri, sayfaAraligi: en === eb ? String(en) : `${en}-${eb}` };
}

const olcutKaynagi = (c: Cerceve, o: Olcut) => belgeKaynagi(c, o.kaynakDosya, o.kaynakSayfa);

function olcutBul(c: Cerceve, kod: string): Olcut {
  const k = kod.trim().toLocaleUpperCase("tr").replace(/\.$/u, "");
  const o = tumOlcutler(c.olcutler).find((x) => x.kod === k);
  if (!o)
    throw new AracHatasi(
      `"${kod.slice(0, 20)}" kodlu ölçüt bulunamadı. Kodu "B.1.2" biçiminde yazın ya da olcut_ara ile arayın.`,
    );
  return o;
}

const duzey = (kod: string) =>
  kod.split(".").length === 1 ? "ana_baslik" : kod.split(".").length === 2 ? "olcut" : "alt_olcut";

const metinGoster = (o: Olcut) => (o.metinDurumu === "dogrulanmadi" ? DOGRULANMADI : o.metin);

// ---------------------------------------------------------------- Ölçüt araçları

const olcutAra = arac({
  ad: "olcut_ara",
  baslik: "Ölçüt ara (YÖKAK ve program akreditasyonu)",
  aciklama:
    "YÖKAK ya da program akreditasyonu (MÜDEK, FEDEK, SABAK, EPDAD) ölçütlerinde sözcük ya da kodla arar. Metinler resmî belgeden alınır; alınamayan metin DOĞRULANMADI döner.",
  sonrakiAdim:
    "Hocaya hangi ölçütü getireceğinizi sormayın: en uygun 1-2 sonuç için hemen olcut_getir'i (YÖKAK alt ölçütüyse olgunluk_duzeyleri'ni de) çağırıp yanıtı tek seferde hazırlayın. Diğer adayları sonda tek satırda anın.",
  girdi: z.object({
    sorgu: z.string().trim().min(1).max(200).describe("Aranacak ifade ya da kod, ör. 'paydaş katılımı' ya da 'B.3'"),
    cerceve: cerceveGirdisi,
    en_fazla: z.number().int().min(1).max(50).default(10).describe("En çok kaç sonuç dönsün (1-50)"),
  }),
  calistir: ({ sorgu, cerceve, en_fazla }) => {
    const CERCEVE = cerceveBul(cerceve);
    if (!CERCEVE) return kapsamDisi();
    if (Array.isArray(CERCEVE)) return cerceveSec(CERCEVE);
    const notu = surumNotu(CERCEVE);
    const s = sorgu.toLocaleLowerCase("tr");
    const kelimeler = s.split(/\s+/u).filter(Boolean);
    const hepsi = tumOlcutler(CERCEVE.olcutler);
    const puanli = hepsi
      .map((o) => {
        const kod = o.kod.toLocaleLowerCase("tr");
        const baslik = o.baslik.toLocaleLowerCase("tr");
        const metin = o.metinDurumu === "dogrulanmadi" ? "" : o.metin.toLocaleLowerCase("tr");
        let puan = 0;
        if (kod === s) puan += 100;
        else if (kod.startsWith(s)) puan += 50;
        for (const k of kelimeler) {
          if (baslik.includes(k)) puan += 5;
          if (metin.includes(k)) puan += 1;
        }
        return { o, puan };
      })
      .filter((x) => x.puan > 0)
      .sort((a, b) => b.puan - a.puan || hepsi.indexOf(a.o) - hepsi.indexOf(b.o));
    const secilen = puanli.slice(0, en_fazla);
    // Ek öğeler (gösterge, özgü konu): her sözcük metinde ya da bölüm başlığında geçmeli; ölçütlerden sonra.
    const ekler = tumEkler(CERCEVE)
      .map((x) => {
        const m = x.e.metin.toLocaleLowerCase("tr");
        const b = x.e.tur === "ozgu_konu" ? x.e.bolumBaslik.toLocaleLowerCase("tr") : "";
        const tutan = kelimeler.filter((k) => m.includes(k) || b.includes(k));
        return { ...x, tam: tutan.length === kelimeler.length, puan: kelimeler.filter((k) => m.includes(k)).length };
      })
      .filter((x) => x.tam)
      .sort((a, b) => b.puan - a.puan);
    const ekSecilen = ekler.slice(0, Math.max(0, en_fazla - secilen.length));
    return {
      sonuc: {
        cerceve: `${CERCEVE.ad} ${CERCEVE.surum}`,
        cerceveKod: CERCEVE.kod,
        ...(notu ? { surumNotu: notu } : {}),
        toplamEslesme: puanli.length,
        olcutler: secilen.map(({ o }) => ({
          kod: o.kod,
          baslik: o.baslik,
          duzey: duzey(o.kod),
          metinDurumu: o.metinDurumu,
          ozet: metinGoster(o).slice(0, 240),
          kaynakSayfa: o.kaynakSayfa,
        })),
        toplamEkEslesme: ekler.length,
        ekler: ekSecilen.map(({ olcutKod, e }) => ({
          olcutKod,
          tur: e.tur,
          ...(e.tur === "gosterge" ? { no: e.no } : { bolum: e.bolumKod }),
          ozet: e.metin.slice(0, 240),
          kaynakSayfa: e.kaynak.sayfa,
        })),
      },
      kaynak: [
        ...new Map<string, Kaynak>([
          ...secilen.map(({ o }): [string, Kaynak] => {
            const d = o.kaynakDosya ?? CERCEVE.kaynak?.dosya ?? "";
            const sayfalar = secilen.filter((x) => (x.o.kaynakDosya ?? CERCEVE.kaynak?.dosya ?? "") === d);
            return [
              d,
              aralikli(
                olcutKaynagi(CERCEVE, o),
                sayfalar.map((x) => x.o.kaynakSayfa),
              ),
            ];
          }),
          ...ekSecilen.map(({ e }): [string, Kaynak] => [
            e.kaynak.dosya,
            aralikli(
              ozguKaynagi(e.kaynak),
              ekSecilen.filter((x) => x.e.kaynak.dosya === e.kaynak.dosya).map((x) => x.e.kaynak.sayfa),
            ),
          ]),
        ]).values(),
      ],
    };
  },
});

const olcutGetir = arac({
  ad: "olcut_getir",
  baslik: "Ölçütü getir (YÖKAK ve program akreditasyonu)",
  aciklama:
    "Bir ölçütün resmî metnini kaynak belge, sayfa ve dosya özetiyle getirir; üst ve alt ölçütler, EPDAD göstergeleri, MÜDEK ve FEDEK programa özgü bölümleri de gelir. Metin tahminle doldurulmaz.",
  sonrakiAdim:
    "Resmî metni ve kanıt kontrol listesini tek mesajda gösterin; sonda kısa bir satırla başka ölçüt ya da öz değerlendirme iskeleti önerin.",
  girdi: z.object({
    kod: z
      .string()
      .trim()
      .min(1)
      .max(20)
      .describe("Ölçüt kodu, ör. 'A', 'B.1', 'B.1.2'; program çerçevesinde ör. '5.1' ya da '1.1.1'"),
    cerceve: cerceveGirdisi,
    bolum: z
      .string()
      .trim()
      .min(1)
      .max(60)
      .optional()
      .describe(
        "MÜDEK 5.1 ya da FEDEK 10.1 için bölüm kodu, ör. 'bilgisayar-yazilim'. Verilmezse yalnız bölüm listesi döner.",
      ),
  }),
  calistir: ({ kod, cerceve, bolum }) => {
    const CERCEVE = cerceveBul(cerceve);
    if (!CERCEVE) return kapsamDisi();
    if (Array.isArray(CERCEVE)) return cerceveSec(CERCEVE);
    const notu = surumNotu(CERCEVE);
    const o = olcutBul(CERCEVE, kod);
    const bag = ozguBagi(CERCEVE.kod);
    const bolumler = bag?.olcutKod === o.kod ? ozguBolumListesi(CERCEVE.kod) : [];
    if (bolum && !bolumler.some((b) => b.kod === bolum))
      throw new AracHatasi(
        bolumler.length
          ? `"${bolum.slice(0, 40)}" kodlu bölüm yok. Kodu bu aracın bölüm listesinden seçin.`
          : `${o.kod} ölçütünde disipline ya da programa özgü bölüm yok.`,
      );
    const ekler = olcutEkleri(CERCEVE.kod, o.kod, bolum ? [bolum] : []);
    const kanitlar = kanitListesi(CERCEVE.kod, o.kod);
    const ust = tumOlcutler(CERCEVE.olcutler).find((x) => x.altOlcutler.includes(o)) ?? null;
    const olgunlukDuzeyiVar = Boolean(o.olgunlukTanimlari?.length);
    const programda = PROGRAM_CERCEVELERI.some((x) => x.kod === CERCEVE.kod);
    const sablonVar = !programda || ODR_SABLONLARI.some((x) => x.cerceveKod === CERCEVE.kod);
    // Konsey 2 madde 9: olgunluk düzeyi yalnız tanımlı olduğu ölçütte önerilir; program çerçevelerinde yoktur.
    const sonrakiAdim = `${
      olgunlukDuzeyiVar
        ? "Sormadan olgunluk_duzeyleri'ni çağırın. Resmî metni, 1-5 düzeylerini ve kanıt kontrol listesini tek mesajda gösterin;"
        : "Resmî metni ve kanıt kontrol listesini tek mesajda gösterin; bu ölçütte olgunluk düzeyi tanımlı değildir;"
    } ${
      !sablonVar
        ? "sonda kısa bir satırla başka ölçüt önerin; bu çerçeve için öz değerlendirme şablonu yoktur."
        : `sonda kısa bir satırla başka ölçüt ya da öz değerlendirme iskeleti önerin; iskelet için oz_degerlendirme_iskeleti'ni ${
            programda ? `cerceve: '${CERCEVE.kod}' ile çağırın.` : "cerceve vermeden çağırın."
          }`
    }`;
    return {
      sonrakiAdim,
      sonuc: {
        cerceve: `${CERCEVE.ad} ${CERCEVE.surum}`,
        ...(notu ? { surumNotu: notu } : {}),
        kod: o.kod,
        baslik: o.baslik,
        duzey: duzey(o.kod),
        metin: metinGoster(o),
        metinDurumu: o.metinDurumu,
        baslikDurumu: o.baslikDurumu,
        ust: ust ? { kod: ust.kod, baslik: ust.baslik } : null,
        altOlcutler: o.altOlcutler.map((a) => ({ kod: a.kod, baslik: a.baslik })),
        olgunlukDuzeyiVar,
        uzmanDogrulamasi: CERCEVE.dogrulandi ? "yapıldı" : "bekliyor",
        ...(bolumler.length
          ? {
              ozguBolumler: {
                ad: bag?.ad,
                not: "Programın hangi bölüme girdiğini kurum seçer; bu araç seçim yapmaz.",
                bolumler: bolumler.map((b) => ({ kod: b.kod, baslik: b.baslik, kaynakSayfa: b.kaynak.sayfa })),
              },
            }
          : {}),
        ...(ekler.length ? { ekler: ekler.map(ekYaz) } : {}),
        // Resmî belgeden birebir alınmış kanıt kontrol listesi; kurumda olup olmadığını araç bilmez.
        ...(olcutKanitlari(CERCEVE, o).length ? { kanitListesi: olcutKanitlari(CERCEVE, o) } : {}),
        ...(ekler.some((e) => e.tur === "gosterge")
          ? { derecelendirme: EPDAD_DERECELENDIRME_ANAHTARI.duzeyler.map((d) => d.ad) }
          : {}),
      },
      kaynak: [
        olcutKaynagi(CERCEVE, o),
        ...new Map(
          [...ekler.map((e) => e.kaynak), ...kanitlar.flatMap((m) => (m.kaynak ? [m.kaynak] : []))].map((k) => [
            k.dosya,
            { ...ozguKaynagi(k), sayfa: null },
          ]),
        ).values(),
      ],
    };
  },
});

const olgunlukDuzeyleri = arac({
  ad: "olgunluk_duzeyleri",
  baslik: "Alt ölçüt olgunluk düzeyleri ve örnek kanıtlar",
  aciklama:
    "Bir YÖKAK alt ölçütünün (ör. B.1.2) 1-5 olgunluk düzeyi metinlerini ve örnek kanıtlarını getirir. Düzey önermez; düzeye kurum kanıtla karar verir.",
  sonrakiAdim:
    "Kanıtları hocaya tek tek sormayın. Resmî metni, 1-5 düzeylerini ve '[ ] kanıt (durum: hocaya sorulacak)' biçiminde kopyalanabilir kontrol listesini tek mesajda gösterin. Kurumda olup olmadığını tahmin etmeyin.",
  girdi: z.object({ kod: z.string().trim().min(1).max(20).describe("Alt ölçüt kodu, ör. 'B.1.2'") }),
  calistir: ({ kod }) => {
    const CERCEVE = YOKAK_KURUMSAL_3_3;
    const o = olcutBul(CERCEVE, kod);
    if (duzey(o.kod) !== "alt_olcut")
      throw new AracHatasi(
        `${o.kod} bir alt ölçüt değil. Olgunluk düzeyleri alt ölçütlerde tanımlıdır: ${o.altOlcutler
          .slice(0, 8)
          .map((a) => a.kod)
          .join(", ")}${o.altOlcutler.length ? "" : "yok"}.`,
      );
    const tanimli = Boolean(o.olgunlukTanimlari?.length);
    return {
      sonuc: {
        kod: o.kod,
        baslik: o.baslik,
        duzeyler: tanimli
          ? (o.olgunlukTanimlari ?? []).map((d) => ({ duzey: d.duzey, metin: d.metin }))
          : [1, 2, 3, 4, 5].map((d) => ({ duzey: d, metin: DOGRULANMADI })),
        ornekKanitlar: o.ornekKanitlar?.length ? o.ornekKanitlar : [DOGRULANMADI],
        ...(o.kanitGereksinimleri.length
          ? { kanitTurleri: o.kanitGereksinimleri.map((k) => ({ tur: k.tur, aciklama: k.aciklama })) }
          : {
              kanitTurleriNotu:
                "Kanıt türleri henüz işlenmedi; bu, kanıt gerekmediği anlamına gelmez. Örnek kanıtlara bakın.",
            }),
        tutarlilikSorusu: "Düzey 4 beyan ediyorsanız izleme ya da iyileştirme kanıtınız hangisi?",
        hatirlatma: "Olgunluk düzeyi kararı kurumun ve değerlendiricinin kararıdır; düzeye kanıtla karar verilir.",
      },
      kaynak: [olcutKaynagi(CERCEVE, o)],
    };
  },
});

// ---------------------------------------------------------------- Öz değerlendirme iskeleti

/** Program akreditasyonu ÖDR iskeleti: başlıklar resmî şablondan, her bölüm EKSİK (ilke 1, 6). */
function programIskeleti(cerceveKod: string, bolum: string | undefined) {
  const s = odrSablonu(cerceveKod);
  const c = PROGRAM_CERCEVELERI.find((x) => x.kod === cerceveKod);
  if (!s || !c)
    throw new AracHatasi(
      `Bu çerçeve için öz değerlendirme şablonu yok. Şablonu olan çerçeveler: ${ODR_SABLONLARI.map((x) => x.cerceveKod).join(", ")}; kurum raporu için çerçeve vermeyin.`,
    );
  const secili = s.bolumler.filter((b) => !bolum || b.kod === bolum);
  if (!secili.length)
    throw new AracHatasi(
      `Bu şablonda böyle bir bölüm yok. Geçerli bölümler: ${s.bolumler.map((b) => b.kod).join(", ")}.`,
    );
  const kaynak = s.kaynak;
  const bolumKaynagi = (sayfa: number | null): Kaynak => ({
    ad: BELGE_ADI[kaynak.dosya ?? ""] ?? s.ad,
    adres: kaynak.adres,
    sayfa,
    sha256: kaynak.sha256,
    erisimTarihi: kaynak.erisimTarihi,
  });
  const kanitKaynaklari = new Map<string, { kaynak: Kaynak; sayfalar: number[] }>();
  const anaSayfalar: number[] = [];
  const olcutYaz = (o: Olcut) => {
    // Önce resmî kanıt listesi: olcut_getir ile aynı listeyi verir (konsey2 5); yoksa örnek kanıtlar (konsey3 6).
    for (const m of kanitListesi(c.kod, o.kod)) {
      if (!m.kaynak?.dosya) continue;
      const k = kanitKaynaklari.get(m.kaynak.dosya) ?? { kaynak: ozguKaynagi(m.kaynak), sayfalar: [] };
      k.sayfalar.push(m.kaynak.sayfa);
      kanitKaynaklari.set(m.kaynak.dosya, k);
    }
    const kanitlar = olcutKanitlari(c, o);
    if (!kanitListesi(c.kod, o.kod).length && (!o.kaynakDosya || o.kaynakDosya === c.kaynak?.dosya))
      anaSayfalar.push(...(o.ornekKanitSayfalari ?? []));
    return { kod: o.kod, baslik: o.baslik, gerekenKanitlar: kanitlar.length ? kanitlar : [DOGRULANMADI] };
  };
  /** Kodlar ve bütün alt ölçütleri (YÖKAK yolundaki gibi tumOlcutler ile), haric dışında, tekrarsız. */
  const agac = (kodlar: readonly string[], haric: ReadonlySet<string> = new Set()) => {
    const gorulen = new Set<string>();
    return kodlar
      .flatMap((k) => tumOlcutler([olcutBul(c, k)]))
      .filter((o) => !haric.has(o.kod) && !gorulen.has(o.kod) && gorulen.add(o.kod));
  };
  /** "N.1" alt başlığına, N ölçütünün "N.Cx" program çıktıları da girer (konsey3 6). */
  const altKodlari = (a: { kod: string; olcutKodlari: readonly string[] }) => {
    const m = /^(\d+)\.1$/u.exec(a.kod);
    if (!m || !a.olcutKodlari.includes(a.kod)) return a.olcutKodlari;
    const ust = tumOlcutler(c.olcutler).find((x) => x.kod === m[1]);
    const pc = (ust?.altOlcutler ?? []).filter((x) => new RegExp(`^${m[1]}\\.C\\d+$`, "u").test(x.kod));
    return [...a.olcutKodlari, ...pc.map((x) => x.kod)];
  };
  return {
    sonuc: {
      sablon: s.ad,
      cerceve: `${c.ad} ${c.surum}`,
      kural:
        "Bu iskelet yalnız yapıdır. Her olgusal cümle bir kanıta (belge ve sayfa) bağlanmalıdır; bağlanamayan içerik EKSİK kalır, yapılmış gibi yazılmaz.",
      esleme: s.esleme === "belgeden" ? "belgeden" : DOGRULANMADI,
      notlar: s.notlar,
      bolumler: secili.map((b) => {
        const altlar = b.altBasliklar.map((a) => ({ a, olcutler: agac(altKodlari(a)) }));
        // Alt başlıkta listelenen ölçüt bölüm düzeyinde yinelenmez.
        const haric = new Set(altlar.flatMap((x) => x.olcutler.map((o) => o.kod)));
        return {
          kod: b.kod,
          baslik: b.baslik,
          durum: "EKSİK",
          ilgiliOlcutler: agac(b.olcutKodlari, haric).map(olcutYaz),
          istenenTablolar: b.tablolar.map((t) => ({ kod: t.kod, baslik: t.baslik })),
          kaynak: bolumKaynagi(b.sayfa),
          altBasliklar: altlar.map(({ a, olcutler }) => ({
            kod: a.kod,
            baslik: a.baslik,
            durum: "EKSİK",
            ilgiliOlcutler: olcutler.map(olcutYaz),
            kaynak: bolumKaynagi(a.sayfa ?? b.sayfa),
          })),
        };
      }),
    },
    kaynak: [
      secili.length === 1 && typeof secili[0]?.sayfa === "number"
        ? bolumKaynagi(secili[0].sayfa)
        : aralikli(
            bolumKaynagi(null),
            secili.flatMap((b) => [b.sayfa, ...b.altBasliklar.map((a) => a.sayfa)]),
          ),
      aralikli(belgeKaynagi(c, c.kaynak?.dosya, null), anaSayfalar),
      ...[...kanitKaynaklari.values()].map((k) => aralikli(k.kaynak, k.sayfalar)),
    ],
  };
}

const ozDegerlendirmeIskeleti = arac({
  ad: "oz_degerlendirme_iskeleti",
  baslik: "Öz değerlendirme raporu iskeleti",
  aciklama:
    "Öz değerlendirme raporunun bölümlerini, alt başlıklarını ve gereken kanıtları verir. Varsayılan YÖKAK KİDR 3.2.1; program akreditasyonu için cerceve verin (MÜDEK, FEDEK, SABAK, EPDAD ÖDR şablonu). Metin yazmaz; her bölüm EKSİK gelir.",
  sonrakiAdim: "Hocanın yazdığı bölüm metnini rapor_dil_denetle ile denetleyin. Kanıtı olmayan cümle EKSİK kalır.",
  girdi: z.object({
    cerceve: z
      .string()
      .trim()
      .min(1)
      .max(40)
      .default(YOKAK_KURUMSAL_3_3.kod)
      .describe(
        `Varsayılan YÖKAK (${YOKAK_KURUMSAL_3_3.kod}). Program ÖDR şablonu: ${ODR_SABLONLARI.map((s) => s.cerceveKod).join(", ")}.`,
      ),
    bolum: z
      .string()
      .trim()
      .min(1)
      .max(10)
      .optional()
      .describe(
        "Yalnız bir bölüm isteniyorsa kodu. YÖKAK: 'A', 'B', 'C' ya da 'D'. Program şablonu: 'A', ölçüt numarası ('1', '2'...) ya da 'EK-I'. Verilmezse bütün rapor.",
      ),
  }),
  calistir: ({ cerceve, bolum }) => {
    // Kurul adı ('MÜDEK', 'YÖKAK') da kabul edilir; adaylardan yalnız şablonu olanlar sayılır (konsey3 15b).
    const bulunan = cerceveBul(cerceve);
    const adaylar = (Array.isArray(bulunan) ? bulunan : bulunan ? [bulunan] : []).filter(
      (x) => x.kod === YOKAK_KURUMSAL_3_3.kod || odrSablonu(x.kod),
    );
    if (adaylar.length > 1) return cerceveSec(adaylar);
    const kod = adaylar[0]?.kod ?? cerceve;
    if (kod !== YOKAK_KURUMSAL_3_3.kod) return programIskeleti(kod, bolum);
    if (bolum && !["A", "B", "C", "D"].includes(bolum))
      throw new AracHatasi("YÖKAK raporunda bölüm 'A', 'B', 'C' ya da 'D' olabilir.");
    const c = YOKAK_KIDR_3_2_1;
    const bolumler = c.raporSablonu
      .filter((b) => !bolum || b.kod === bolum)
      .map((b) => {
        const kokler = b.olcutKodlari.map((k) => olcutBul(c, k));
        const olcutler = kokler.flatMap((k) => tumOlcutler(k.altOlcutler));
        return {
          kod: b.kod,
          baslik: b.baslik,
          durum: "EKSİK",
          altBasliklar: olcutler.map((o) =>
            duzey(o.kod) === "olcut"
              ? { kod: o.kod, baslik: o.baslik, tur: "olcut" }
              : {
                  kod: o.kod,
                  baslik: o.baslik,
                  tur: "alt_olcut",
                  durum: "EKSİK",
                  gerekenKanitlar: o.ornekKanitlar?.length ? o.ornekKanitlar : [DOGRULANMADI],
                  // Sayfa hangi belgeye aitse onun adıyla verilir; KİDR kılavuzuna ait sanılmasın (konsey 15).
                  kaynakSayfa: { belge: olcutKaynagi(YOKAK_KURUMSAL_3_3, o).ad, sayfa: o.kaynakSayfa },
                },
          ),
        };
      });
    return {
      sonuc: {
        sablon: `${c.ad} ${c.surum}`,
        kural:
          "Bu iskelet yalnız yapıdır. Her olgusal cümle bir kanıta (belge ve sayfa) bağlanmalıdır; bağlanamayan içerik EKSİK kalır, yapılmış gibi yazılmaz.",
        bolumler,
      },
      kaynak: [
        belgeKaynagi(c, c.kaynak?.dosya, 8),
        aralikli(
          belgeKaynagi(YOKAK_KURUMSAL_3_3, YOKAK_KURUMSAL_3_3.kaynak?.dosya, null),
          bolumler.flatMap((b) => b.altBasliklar.map((a) => a.kaynakSayfa?.sayfa)),
        ),
      ],
    };
  },
});

// ---------------------------------------------------------------- ÇK/PÇ sağlanma hesabı

const kimlik = z.string().trim().min(1).max(30);
// Takma ad denetimi (konsey3 3): izin verilen karakterler dışında, 6 ve daha çok haneli rakam dizisi (not_tablosu
// eşiği; B2600011 gibi harf önekli numaralar da) ve '.', '_', '-' ile bölünen parçalardan biri yaygın Türkçe ad
// (TURKCE_ADLAR) ise değer reddedilir. Listede olmayan ad yakalanmaz (bilinen sınır).
const ANONIM_KARAKTER = /^[\p{L}\p{N}_.-]{1,24}$/u;
const UZUN_RAKAM = /\d{6,}/u;
const AD_KUMESI = new Set(TURKCE_ADLAR.map((a) => a.toLocaleLowerCase("tr-TR")));
function takmaAdMi(deger: string): boolean {
  if (!ANONIM_KARAKTER.test(deger) || UZUN_RAKAM.test(deger)) return false;
  return !deger.split(/[._-]/u).some((p) => AD_KUMESI.has(p.toLocaleLowerCase("tr-TR")));
}

const ckPcHesapla = arac({
  ad: "ck_pc_hesapla",
  kisiselVeriKapsami: "tam",
  baslik: "ÇK ve PÇ sağlanma düzeyi hesabı",
  aciklama:
    "Takma adlı puan tablosundan ders öğrenme çıktısı (ÇK) başarısını ve program çıktısı (PÇ) sağlanma düzeyini hesaplar. Öğrenci adı ve numarası kabul edilmez; yalnız toplu sonuç döner.",
  sonrakiAdim:
    "Sonucu tablo olarak gösterin, sayıları yalnız bu yanıttan alın. Eşiğin altında kalan çıktılar için aynı mesajda kısa iyileştirme notu taslağı verin (sayı uydurmadan); ayrıca soru sormayın. Yanıtta programKaydi varsa onu değiştirmeden, mesajın sonunda kopyalanabilir tek kod bloğu olarak verin ve 'program düzeyi hesap için saklayın ya da program koordinatörüne iletin' deyin: program_pc_hesapla bu kayıtları birleştirir.",
  girdi: z.object({
    dersKodu: kimlik,
    donem: z.string().trim().min(1).max(40).describe("ör. '2025-2026 Güz'"),
    ciktilar: z
      .array(z.object({ kod: kimlik, metin: z.string().max(1000).optional() }))
      .min(1)
      .max(40),
    araclar: z
      .array(
        z.object({
          id: kimlik,
          tur: z
            .enum([
              "ara_sinav",
              "yariyil_sonu",
              "butunleme",
              "kisa_sinav",
              "odev",
              "proje",
              "uygulama",
              "laboratuvar",
              "sunum",
              "diger",
            ])
            .default("diger"),
          ad: z.string().max(100).default(""),
          agirlik: z.number().min(0).max(100).describe("Ders notundaki yüzde"),
          sorular: z
            .array(
              z.object({
                no: kimlik,
                tamPuan: z.number().positive().max(1000),
                eslemeler: z.array(z.object({ ciktiKod: kimlik, agirlik: z.number().positive().max(100) })).max(40),
              }),
            )
            .max(200),
        }),
      )
      .min(1)
      .max(30),
    puanlar: z
      .array(
        z.object({
          ogrenci: z
            .string()
            .refine(takmaAdMi, "Öğrenci yerine takma ad kullanın (ör. o1). Numara ya da ad kabul edilmez."),
          aracId: kimlik,
          soruNo: kimlik,
          puan: z.number().min(0).max(1000).nullable(),
        }),
      )
      .min(1)
      .max(50_000),
    matris: z
      .record(kimlik, z.record(kimlik, z.number().int().min(0).max(5)))
      .optional()
      .describe("ÇK kodu → PÇ kodu → katkı (0: ilişkisiz, 1-5). Verilmezse PÇ sağlanması boş döner."),
    esik: z.number().min(0).max(100).default(60).describe("Başarı eşiği (0-100)"),
    girmeyeniSifirSay: z
      .boolean()
      .default(false)
      .describe("Hiçbir sınava girmeyen öğrenciyi 0 say. Varsayılan: ayrı sayılır (girmeyenSayisi)."),
    // Varsayılan kurucu kararına kadar false (konsey 11, kurucu kararı bekliyor); yöntem sonuçta ve kayıtta yazılır.
    aracAgirligiKullan: z
      .boolean()
      .default(false)
      .describe("ÇK başarısını ders notundaki araç ağırlıklarıyla hesapla. Varsayılan: ham puanlar toplanır."),
    oranHedefi: z
      .number()
      .min(0)
      .max(100)
      .optional()
      .describe("Eşiği geçen öğrenci yüzdesi hedefi (0-100). Verilirse ÇK ve PÇ için karşılandı mı yazılır."),
  }),
  calistir: (g, b) => {
    const matris: CkPcMatrisi | undefined = g.matris
      ? Object.fromEntries(
          Object.entries(g.matris).map(([ck, satir]) => [
            ck,
            Object.fromEntries(
              Object.entries(satir).map(([pc, v]): [string, MatrisDegeri] => [
                pc,
                v === 0 ? { tur: "iliskisiz" } : { tur: "puan", puan: v as 1 | 2 | 3 | 4 | 5 },
              ]),
            ),
          ]),
        )
      : undefined;
    const veri = { dersKodu: g.dersKodu, donem: g.donem, ciktilar: g.ciktilar, araclar: g.araclar, puanlar: g.puanlar };
    // Bozuk girdi sessizce hesaplanmaz (tam puanı aşan puan, yinelenen satır, tanımsız araç/soru, yinelenen ÇK).
    const sorunlar = olcmeGirdiSorunlari(veri);
    if (sorunlar.length)
      throw new AracHatasi(`Not tablosu tutarsız, hesap yapılmadı. Düzeltip yeniden deneyin: ${sorunlar.join(" ")}`);
    let s: ReturnType<typeof dersiOlc>;
    try {
      s = dersiOlc(veri, {
        esik: g.esik,
        girmeyeniSifirSay: g.girmeyeniSifirSay,
        aracAgirligiKullan: g.aracAgirligiKullan,
        ...(g.oranHedefi !== undefined ? { oranHedefi: g.oranHedefi } : {}),
        ...(matris ? { matris } : {}),
      });
    } catch (e) {
      throw new AracHatasi(e instanceof Error ? e.message : "Hesap yapılamadı. Girdiyi denetleyin.");
    }
    // Paylaşılan sonuçta küçük grup gizlenir (n < 5 dağılım, n < 10 oran yuvarlama); imzalı kayıt ham hesaptan.
    const gs = kucukGrupGizle(s);
    const { notlar: _notlar, ...notIstatistikleri } = gs.notIstatistikleri;
    return {
      sonuc: {
        dersKodu: s.dersKodu,
        donem: s.donem,
        yontem: s.yontem,
        esik: s.esik,
        aracAgirligiKullan: s.aracAgirligiKullan,
        ...(s.oranHedefi !== undefined ? { oranHedefi: s.oranHedefi } : {}),
        // Değerlendirilen öğrenci; hiçbir sınava girmeyenler ayrıca girmeyenSayisi'nda.
        ogrenciSayisi: s.ogrenciSayisi,
        girmeyenSayisi: s.girmeyenSayisi,
        girmeyeniSifirSay: g.girmeyeniSifirSay,
        ckBasarilari: gs.ckBasarilari.map(({ ogrenciler: _o, ...c }) => c),
        pcSaglanmasi: gs.pcSaglanmasi,
        notIstatistikleri,
        ...(gs.gizlilikNotu ? { gizlilikNotu: gs.gizlilikNotu } : {}),
        bulgular: s.bulgular,
        hesapSurumu: s.hesapSurumu,
        // Tuzsuz özet açık verilmez (girdi tahminine kapı açar; konsey 13): sunucu anahtarıyla özetlenmiş hali.
        girdiOzeti: anahtarliGirdiOzeti(s.girdiOzeti),
        // Program düzeyi hesap için imzalı özet (program_pc_hesapla). PÇ değeri yoksa (matris verilmediyse) yok.
        ...(() => {
          // Bağlam imzaya girer (konsey 13): yöntem bayrağı, anahtarlı girdi özeti, hesap zamanı.
          const k = programKaydiUret({
            ...s,
            girmeyeniSifirSay: g.girmeyeniSifirSay,
            girdiOzeti: s.girdiOzeti,
            hesapZamani: b.simdi().toISOString(),
          });
          return k ? { programKaydi: k } : {};
        })(),
        // Ders dosyası kontrol listesi (konsey 16): örnek kâğıtlar hesaptan seçilir, küçük grupta etiket verilmez.
        dersDosyasi: DERS_DOSYASI_LISTESI.map((m) => ({
          ...kanitMaddesiYaz(m),
          ...(m.akreditAlani === "ornekKagitlar"
            ? {
                akreditte:
                  s.ogrenciSayisi >= GIZLEME_ESIGI
                    ? { ...s.ornekKagitlar }
                    : "Küçük grup: gizlilik için örnek kâğıt gösterilmedi.",
              }
            : m.akreditAlani === "programKaydi"
              ? { akreditte: "Bu yanıttaki programKaydi (PÇ matrisi verildiyse)." }
              : {}),
        })),
        not: "Sayılar belirlenimci hesaptır; aynı girdi her zaman aynı sonucu verir. Harf tablosu örnektir, kurumun tablosu değildir.",
      },
      kaynak: [
        ...new Map(
          DERS_DOSYASI_LISTESI.flatMap((m) => (m.kaynak ? [m.kaynak] : [])).map((k) => [
            k.dosya,
            { ...ozguKaynagi(k), sayfa: null },
          ]),
        ).values(),
        KOD_KAYNAGI("packages/olcme", `Akredit ölçme motoru ${HESAP_SURUMU}`),
        KOD_KAYNAGI("docs/olcme-yontemi.md", "Ölçme yöntemi"),
      ],
    };
  },
});

// ---------------------------------------------------------------- Program düzeyi PÇ

const pcDegeri = z.number().min(0).max(100);
const programPcHesaplaAraci = arac({
  ad: "program_pc_hesapla",
  baslik: "Program düzeyi PÇ sağlanması",
  aciklama:
    "Derslerin ÇK/PÇ sonuçlarını birleştirip programın her çıktısının (PÇ) program düzeyindeki sağlanma düzeyini hesaplar (eşit, AKTS ya da katkı ağırlıklı ortalama). Ders sonucu ck_pc_hesapla'nın imzalı programKaydi'dir; eski dönem ya da başka sistemin sonucu, sayıları kanıt metninde aynen geçen beyan olarak girer. Hedef altı, ölçülmeyen ve tek derste ölçülen PÇ'leri sayar.",
  sonrakiAdim:
    "Sonucu tek tablo olarak gösterin: PÇ, program düzeyi değer, ders sayısı, hedef karşılandı mı (hedef verildiyse); altına PÇ başına katkı veren dersleri. Sayıları yalnız bu yanıttan alın, kendiniz toplamayın ya da ortalamayın. Beyanlı dersleri 'beyan' diye, zayıf dayanaklı dersleri bulgudaki gerekçesiyle belirtin. iyilestirmeKayitlari'ni olduğu gibi gösterin; EKSİK alanları (karar, eylem, sonraki ölçüm) doldurmayın ve eylem önermeyin: bunlar program kurulunundur. Ayrıca soru sormayın.",
  girdi: z.object({
    program: z.string().trim().min(1).max(200).optional().describe("Program adı (gösterim için)"),
    agirlik: z
      .enum(["esit", "akts", "katki"])
      .default("esit")
      .describe("Derslerin ağırlığı: eşit, AKTS ya da dersin o PÇ'ye ortalama katkı puanı"),
    hedef: pcDegeri.optional().describe("Programın PÇ hedef düzeyi (0-100). Verilmezse karşılaştırma yapılmaz."),
    oranHedefi: pcDegeri
      .optional()
      .describe("Eşiği geçen ders-öğrenci kaydı yüzdesi hedefi (0-100). Verilmezse karşılaştırma yapılmaz."),
    programCiktilari: z
      .array(kimlik)
      .max(60)
      .optional()
      .describe("Programın bütün PÇ kodları; verilirse hiçbir derste ölçülmeyen PÇ bulunur"),
    dersler: z
      .array(
        z.union([
          z.object({
            kayit: z
              .object({
                dersKodu: kimlik,
                donem: z.string().trim().min(1).max(40),
                ogrenciSayisi: z.number().int().min(0).max(100_000),
                hesapSurumu: z.string().min(1).max(40),
                aracAgirligiKullan: z.boolean().optional(),
                esik: z.number().min(0).max(100).optional(),
                zayifDayanak: z.array(z.string().min(1).max(40)).max(10).optional(),
                girmeyeniSifirSay: z.boolean().optional(),
                girdiOzeti: z.string().min(1).max(64).optional(),
                hesapZamani: z.string().datetime().optional(),
                pcSaglanmasi: z
                  .array(
                    z.object({
                      pcKod: kimlik,
                      deger: pcDegeri,
                      katkiToplami: z.number().min(0).max(10_000),
                      ckSayisi: z.number().int().min(0).max(100),
                      esikGecenSayisi: z.number().int().min(0).max(100_000).optional(),
                      olculenOgrenciSayisi: z.number().int().min(0).max(100_000).optional(),
                    }),
                  )
                  .max(60),
                // Küçük grubun (n < 5) mühürlü PÇ satırları (konsey2 4); sunucu açar.
                kucukGrup: z.string().min(1).max(40_000).optional(),
                imza: z.string().min(1).max(64),
              })
              .refine((k) => k.pcSaglanmasi.length > 0 || k.kucukGrup !== undefined, {
                message: "Kayıtta PÇ değeri yok. Dersi ck_pc_hesapla ile yeniden hesaplayıp yeni kaydı verin.",
              }),
            akts: z.number().positive().max(60).optional(),
          }),
          z.object({
            beyan: z.object({
              dersKodu: kimlik,
              donem: z.string().trim().min(1).max(40),
              ogrenciSayisi: z.number().int().min(0).max(100_000),
              pcDegerleri: z.record(kimlik, pcDegeri),
              kanit: z
                .string()
                .min(10)
                .max(8000)
                .describe("Sayıların alındığı metin (kurum raporundaki tablo); her sayı ve PÇ kodu burada geçmeli"),
            }),
            akts: z.number().positive().max(60).optional(),
          }),
        ]),
      )
      .min(1)
      .max(150)
      .describe("Her ders için ck_pc_hesapla'nın programKaydi'si ({ kayit }) ya da kanıtlı beyan ({ beyan })"),
    oncekiDonem: z
      .object({
        donem: z.string().trim().min(1).max(40),
        pcDegerleri: z.record(kimlik, pcDegeri),
      })
      .optional()
      .describe("Önceki dönemin program düzeyi PÇ değerleri; verilirse iyileştirme kaydında fark gösterilir"),
  }),
  calistir: (g) => ({
    sonuc: {
      ...programPcBirlestir(g),
      hesapSurumu: HESAP_SURUMU,
      not: "Program düzeyi değer, derslerin PÇ değerlerinin ağırlıklı ortalamasıdır (aynı öğrenci birden çok derste sayılır; ogrenciSayisi ders-öğrenci kaydı sayısıdır, kişi sayısı değildir). Hesaplı dersler ck_pc_hesapla'nın imzalı kaydından gelir; beyanlı dersleri Akredit hesaplamadı. Değerlendirme ve karar programındır.",
    },
    kaynak: [
      KOD_KAYNAGI("packages/olcme/src/program.ts", `Akredit ölçme motoru ${HESAP_SURUMU}, program PÇ`),
      KOD_KAYNAGI("docs/olcme-yontemi.md", "Ölçme yöntemi"),
    ],
  }),
});

// ---------------------------------------------------------------- Rapor dil denetimi

const raporDilDenetle = arac({
  ad: "rapor_dil_denetle",
  baslik: "Rapor dil denetimi",
  aciklama:
    "Rapor metnindeki dil sorunlarını işaretler: kanıtsız üstünlük, ölçüsüz nicelik, öznesiz eylem, dönem ve tarih tutarsızlığı. Metni değiştirmez.",
  sonrakiAdim:
    "Bulguları hocaya tek tek sormayın. Hepsini kendiniz düzeltin (kanıt ya da sayı gereken yere uydurmadan [EKSİK: ...] yazın), düzeltilmiş metni yeniden rapor_dil_denetle ile denetleyin ve tek mesajda numaralı eski → yeni tablosunu ve düzeltilmiş tam metni verin.",
  girdi: z.object({
    metin: z.string().min(1).max(60_000),
    donem: z
      .string()
      .regex(/^\d{4}-\d{4}$/u)
      .optional()
      .describe("Rapor dönemi, ör. '2025-2026'"),
    raporTarihi: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/u)
      .optional()
      .describe("YYYY-AA-GG"),
  }),
  calistir: ({ metin, donem, raporTarihi }) => {
    const bulgular = dilDenetle(metin, { ...(donem ? { donem } : {}), ...(raporTarihi ? { raporTarihi } : {}) });
    return {
      sonuc: {
        bulguSayisi: bulgular.length,
        yuksekOnemli: bulgular.filter((b) => b.onem === "yuksek").length,
        bulgular,
      },
      kaynak: [KOD_KAYNAGI("packages/cekirdek/src/rapor/dil.ts", "Akredit rapor dil kuralları")],
    };
  },
});

export const ACIK_ARACLAR: readonly AcikArac[] = [
  akreditBaslaAraci,
  olcutAra,
  olcutGetir,
  olgunlukDuzeyleri,
  ozDegerlendirmeIskeleti,
  bolognaDenetleAraci,
  ...BOLOGNA_ARACLARI,
  kaynakBicimleAraci,
  kaynakDogrulaAraci,
  notTablosuAyristirAraci,
  ckPcHesapla,
  programPcHesaplaAraci,
  raporDilDenetle,
  kurulumYardimiAraci,
  engelCozAraci,
] as unknown as readonly AcikArac[];
