// Gelen veride kişisel veri ve giriş bilgisi denetimi. Bulunan değer hiçbir yere yazılmaz, yalnız türü söylenir.
// Desenler @akredit/yz KVKK maskeleyicisinden gelir.
//
// Kapsam (İP-49): hocanın kendi sayfasında yayımlanmış görev bilgisi (Dersi Verenler, Koordinatör, iletişim)
// kişisel veri sayılıp atılmaz; olduğu gibi okunur ve korunur. Araçlar kapsamı kendisi seçer:
// - "yok": yalnız giriş bilgisi denetlenir (kaynak doğrulama: künye ve katalog numaraları).
// - "ogrenci" (varsayılan; Bologna araçları da bunu kullanır): öğrenci ve kimlik verisi (T.C. kimlik no, öğrenci
//   numarası, IBAN) reddedilir. Yayımlanmış öğretim elemanı adları serbesttir.
// - "tam": bütün desenler. Kişi adı deseni ad-soyad çiftini arar, tek sözcüklü adı yakalamaz. Not tablosu
//   kimlik sütununu ve 6+ haneli numarayı ayrıca reddeder; ck_pc_hesapla öğrenci alanında ayrıca takma ad
//   denetimi yapar (araclar.ts: 6+ haneli rakam dizisi ya da '.', '_', '-' parçalarından biri TURKCE_ADLAR'da).
//
// Künye kuralı: kaynakçadaki yazar adları yayımlanmış künyedir, kişisel veri sayılmaz. Bu yüzden künye alanlarında
// (araç bunları adıyla bildirir) kişi adı ve etiketsiz uzun sayı (ISBN, katalog no) deseni aranmaz; e-posta,
// T.C. kimlik no, IBAN gibi öbür desenler yine aranır.
//
// Giriş bilgisi (ilke 8): parola, doğrulama kodu ve oturum çerezi istenmez. Yine de gönderilirse (sunucu isteği
// almadan bunu engelleyemez) desen görülür görülmez çağrı reddedilir, değer kaydedilmez ve yanıtta tekrarlanmaz.
//
// Başarım (dış inceleme 2026-11-05): HTML girdide desenler bütün kaynağa değil, yalnız görünen metne uygulanır
// (betik, stil, etiket ve öznitelikler önce atılır). Bağlantı adreslerindeki sayılar da böylece numara sayılmaz.

import { maskele, type VeriTuru } from "@akredit/yz";

const TUR_ADI: Record<VeriTuru, string> = {
  KİŞİ: "kişi adı",
  TCKN: "T.C. kimlik numarası",
  TELEFON: "telefon numarası",
  EPOSTA: "e-posta adresi",
  IBAN: "IBAN",
  "ÖĞRENCİ-NO": "öğrenci numarası",
  ADRES: "adres",
  İMZA: "imza",
};

interface Toplanan {
  genel: string[];
  kunye: string[];
}

/** Bir girdideki bütün metinleri (anahtarlar dahil) gezer; künye alanlarındaki metinleri ayrı toplar. */
function metinler(
  deger: unknown,
  kunyeAnahtarlari: ReadonlySet<string>,
  cikti: Toplanan = { genel: [], kunye: [] },
  kunyede = false,
): Toplanan {
  if (typeof deger === "string") (kunyede ? cikti.kunye : cikti.genel).push(deger);
  else if (Array.isArray(deger)) for (const x of deger) metinler(x, kunyeAnahtarlari, cikti, kunyede);
  else if (deger !== null && typeof deger === "object")
    for (const [k, v] of Object.entries(deger)) {
      cikti.genel.push(k);
      metinler(v, kunyeAnahtarlari, cikti, kunyede || kunyeAnahtarlari.has(k));
    }
  return cikti;
}

export type KisiselVeriKapsami = "yok" | "ogrenci" | "tam";

/** "ogrenci" kapsamında aranan türler; öbürleri (ad, e-posta, telefon, adres, imza) kapalıdır. */
const OGRENCI_TURLERI: readonly VeriTuru[] = ["TCKN", "ÖĞRENCİ-NO", "IBAN"];
const TUM_TURLER = Object.keys(TUR_ADI) as VeriTuru[];

/**
 * Açılış desenine uyan her yerden ilk kapanışa kadar olan bloğu bulur; tembel `[\s\S]*?` deseninin doğrusal karşılığı.
 * Bir kapanış türü bulunamazsa o tür bir daha aranmaz (sonrasında da yoktur), böylece kapanmamış etiketler metni
 * yeniden yeniden taramaz.
 */
function bloklar(x: string, acilis: RegExp, kapanis: (m: RegExpExecArray) => RegExp): { bas: number; son: number }[] {
  const sonuc: { bas: number; son: number }[] = [];
  const yok = new Set<string>();
  acilis.lastIndex = 0;
  for (let m = acilis.exec(x); m; m = acilis.exec(x)) {
    const k = kapanis(m);
    if (yok.has(k.source)) continue;
    k.lastIndex = m.index + m[0].length;
    const s = k.exec(x);
    if (!s) {
      yok.add(k.source);
      continue;
    }
    sonuc.push({ bas: m.index, son: s.index + s[0].length });
    acilis.lastIndex = s.index + s[0].length;
  }
  return sonuc;
}

function bloklariDegistir(x: string, acilis: RegExp, kapanis: (m: RegExpExecArray) => RegExp): string {
  let sonuc = "";
  let imlec = 0;
  for (const b of bloklar(x, acilis, kapanis)) {
    sonuc += `${x.slice(imlec, b.bas)} `;
    imlec = b.son;
  }
  return sonuc + x.slice(imlec);
}

/**
 * `x.replace(/<[^>]{0,2000}>/g, " ")` karşılığı. En yakın `>` konumu bir kez bulunup sonraki `<`lerde yeniden
 * kullanılır; böylece `>` içermeyen uzun metinde her `<` 2000 karakter taranmaz.
 */
function etiketleriAt(x: string): string {
  let sonuc = "";
  let imlec = 0;
  let kapanis = -1;
  for (let ac = x.indexOf("<"); ac >= 0; ac = x.indexOf("<", imlec)) {
    if (kapanis < ac) kapanis = x.indexOf(">", ac);
    if (kapanis < 0) break;
    if (kapanis - ac - 1 <= 2000) {
      sonuc += `${x.slice(imlec, ac)} `;
      imlec = kapanis + 1;
    } else {
      sonuc += x.slice(imlec, ac + 1);
      imlec = ac + 1;
    }
  }
  return sonuc + x.slice(imlec);
}

/** HTML ise yalnız görünen metni bırakır (betik, stil, yorum, etiket ve öznitelikler atılır). Değilse aynen döner. */
export function gorunenMetin(x: string): string {
  if (!/<\/?[a-z][\w-]*[\s>/]/iu.test(x)) return x;
  const yorumsuz = bloklariDegistir(x, /<!--/gu, () => /-->/gu);
  return etiketleriAt(
    bloklariDegistir(yorumsuz, /<(script|style|noscript|template)\b/giu, (m) => new RegExp(`</${m[1]}\\s*>`, "giu")),
  ).replace(/&nbsp;/gu, " ");
}

/**
 * Girdide kişisel veri olabilecek türlerin adları (değerler değil). Boşsa temiz.
 * `kunyeAnahtarlari`: altındaki metinler künye kuralıyla (yazar adı serbest) değerlendirilen alan adları.
 * `kapsam` verilmezse "tam"dır; sunucu, kapsam bildirmeyen araçlar için "ogrenci" verir (bkz. sunucu.ts).
 */
export function kisiselVeriTurleri(
  girdi: unknown,
  kunyeAnahtarlari: readonly string[] = [],
  kapsam: KisiselVeriKapsami = "tam",
): string[] {
  if (kapsam === "yok") return [];
  const kapali = kapsam === "ogrenci" ? TUM_TURLER.filter((t) => !OGRENCI_TURLERI.includes(t)) : [];
  const kunyeKapali = [...new Set<VeriTuru>([...kapali, "KİŞİ", "ÖĞRENCİ-NO"])];
  const turler = new Set<VeriTuru>();
  const m = metinler(girdi, new Set(kunyeAnahtarlari));
  for (const x of m.genel) for (const e of maskele(gorunenMetin(x), { kapali }).eslemeler) turler.add(e.tur);
  for (const x of m.kunye)
    for (const e of maskele(gorunenMetin(x), { kapali: kunyeKapali }).eslemeler) turler.add(e.tur);
  return [...turler].map((t) => TUR_ADI[t]);
}

/**
 * Red iletisine eklenen not (konsey 2026-12 madde 6): sunucu girdiyi gördüğünde veri sohbet sağlayıcısına çoktan
 * ulaşmıştır. Yalnız MCP yolunda kullanılır; tarayıcı hesaplayıcısında veri bilgisayardan çıkmaz.
 */
export const KISISEL_VERI_GITTI_NOTU = "Bu veri sohbet sağlayıcısına zaten gitti; sohbeti silmeyi düşünün.";

// Öğrenci listesi sezgisi (konsey 2026-12 madde 6). Bologna kapsamı tek tek ad aramaz (yayımlanmış öğretim elemanı
// adları serbesttir); ama ad-soyad ile not ya da numaranın yan yana durduğu 6 ve daha çok ardışık satır öğrenci
// listesidir ve okunmadan atılır. Satır şu düzende olmalı: (isteğe bağlı sıra no) 2-3 büyük harfle başlayan sözcük,
// ardından yalnız sayı ya da kısa harf notu (AA, FF, G). Ad kanıtı KVKK ad listesinden gelir; unvan ya da ders kodu
// geçen satır (ders listesindeki öğretim elemanı) öğrenci satırı sayılmaz. Satırda bir sayı ya da bilinen bir harf
// notu (AA, BA, ..., FF, DZ, GR) olmalıdır; yalnız harf notlu listeler de böylece yakalanır.
// Bilinen sınır: ad KVKK ad listesinde (TURKCE_ADLAR) yoksa satır öğrenci satırı sayılmaz ve blok atılmaz
// (ör. "Tuna Ilgaz;55" gibi 6 satır atılmaz). Sezgi tümüyle o listeye dayanır.
const OGRENCI_LISTESI_ESIGI = 6;
const SOZCUK = "(?:\\p{Lu}\\p{Ll}+|\\p{Lu}{2,})";
const OGRENCI_SATIRI = new RegExp(
  `^(?:\\d{1,4}[.)]?[\\s;,|]+)?(${SOZCUK}(?:\\s+${SOZCUK}){1,2})\\s*[\\s;,|]\\s*(.+)$`,
  "u",
);
const HARF_NOTU = /^(?:AA|BA|BB|CB|CC|DC|DD|FD|FF|DZ|GR|YT|YZ)$/u;
const NOT_YA_DA_NUMARA = /^(?:\d+(?:[.,]\d+)?|[A-Z]{1,2}[+-]?|G|GR|DZ)$/u;
const UNVAN_YA_DA_KOD = /(?<![\p{L}])(?:Prof|Doç|Dr|Öğr|Arş|Gör|Okt|Üyesi)(?![\p{L}])|\b\p{Lu}{2,5}\s?\d{3,4}\b/u;
const ADDAN_BASKA = TUM_TURLER.filter((t) => t !== "KİŞİ");

/** Küçük harfli adları sözcük başı büyük harfe çevirir (konsey2 14: "zeynep kaya;70" de liste satırıdır). */
const basHarfBuyuk = (x: string) =>
  x.replace(/\p{L}+/gu, (w) => w.charAt(0).toLocaleUpperCase("tr") + w.slice(1).toLocaleLowerCase("tr"));

function ogrenciSatiriMi(satir: string): boolean {
  // Tırnaklar (CSV dışa aktarımı) atılır; küçük harfli satır sözcük başı büyük harfle denenir.
  const sade = satir
    .replace(/["'“”‘’«»]/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
  if (!sade) return false;
  if (sade === sade.toLocaleLowerCase("tr") && /\p{L}/u.test(sade)) return satirDene(basHarfBuyuk(sade));
  return satirDene(sade) || adBasliDenemeler(sade).some(satirDene);
}

/**
 * Konsey2 14 denetimi: karışık harfli ("zeynep Kaya;70;AA"), tümü büyük harfli ("ZEYNEP KAYA;70") ve ad ile soyadı
 * ayrı sütunda ("Zeynep;Kaya;70", Excel'den sekmeli yapıştırma) satırlar. Yalnız baştaki 2 ya da 3 harfli sözcük
 * (ad-soyad) sözcük başı büyük harfe çevrilip boşlukla birleştirilir; kalan sütunlar (harf notu dahil) aynen kalır.
 */
function adBasliDenemeler(sade: string): string[] {
  const m = /^(\d{1,4}[.)]?[\s;,|]+)?(.*)$/u.exec(sade);
  const parca = (m?.[2] ?? "").split(/([\s;,|]+)/u);
  const sonuc: string[] = [];
  for (const k of [2, 3]) {
    const sozcukler = parca.filter((_, i) => i % 2 === 0).slice(0, k);
    if (sozcukler.length < k || !sozcukler.every((w) => /^\p{L}+$/u.test(w))) break;
    const kalan = parca.slice(2 * k - 1).join("");
    if (!kalan) break;
    sonuc.push(`${m?.[1] ?? ""}${basHarfBuyuk(sozcukler.join(" "))}${kalan}`);
  }
  return sonuc;
}

function satirDene(t: string): boolean {
  if (!t || UNVAN_YA_DA_KOD.test(t)) return false;
  const m = OGRENCI_SATIRI.exec(t);
  if (!m?.[1] || !m[2]) return false;
  const parcalar = m[2].split(/[\s;,|]+/u).filter(Boolean);
  if (!parcalar.length || !parcalar.some((p) => /\d/u.test(p) || HARF_NOTU.test(p))) return false;
  if (!parcalar.every((p) => NOT_YA_DA_NUMARA.test(p))) return false;
  return maskele(m[1], { kapali: ADDAN_BASKA }).eslemeler.length > 0;
}

/**
 * Tek satıra dizilmiş liste (konsey2 14): "Zeynep Kaya 70, Mert Demir 55, ..." ya da "A B;70;80;C D;55;60".
 * Satır, ardından harf gelen ayıraçlardan bölünür; eşiği aşan ardışık öğrenci kaydı varsa satır listedir.
 */
function tekSatirListeMi(satir: string): boolean {
  const parcalar = satir.split(/[,;|](?=\s*["'“‘]?\p{L})/u);
  if (parcalar.length < OGRENCI_LISTESI_ESIGI) return false;
  let dizi = 0;
  for (const p of parcalar) {
    // Listenin ilk kaydı cümle sonuna yapışık olabilir ("Amaç: giriş. Zeynep Kaya 70"): son cümle de denenir.
    dizi = ogrenciSatiriMi(p) || ogrenciSatiriMi(p.replace(/^.*[.:!?]\s+/u, "")) ? dizi + 1 : 0;
    if (dizi >= OGRENCI_LISTESI_ESIGI) return true;
  }
  return false;
}

/** Ardışık (boş satırlar araya girebilir) öğrenci satırı dizilerinden eşiği aşanların sıra numaraları. */
function atilacaklar(satirlar: readonly string[]): Set<number> {
  const atilacak = new Set<number>();
  let dizi: number[] = [];
  const kapat = () => {
    if (dizi.length >= OGRENCI_LISTESI_ESIGI) for (const i of dizi) atilacak.add(i);
    dizi = [];
  };
  satirlar.forEach((s, i) => {
    if (!s.trim()) return;
    if (ogrenciSatiriMi(s)) dizi.push(i);
    else {
      kapat();
      if (tekSatirListeMi(s)) atilacak.add(i);
    }
  });
  kapat();
  return atilacak;
}

/**
 * Metinden öğrenci listesine benzeyen blokları atar. HTML'de tablo satırları (`<tr>`), düz metinde satırlar ele
 * alınır. Atılan değer hiçbir yere yazılmaz; yalnız kaç satır atıldığı döner.
 */
export function ogrenciListesiAyikla(metin: string): { metin: string; atilanSatir: number } {
  if (/<tr\b/iu.test(metin)) {
    const satirlar = bloklar(metin, /<tr\b/giu, () => /<\/tr\s*>/giu).map((b) => ({
      index: b.bas,
      0: metin.slice(b.bas, b.son),
    }));
    const metinler = satirlar.map((m) => gorunenMetin(m[0].replace(/<\/t[dh]\s*>/giu, ";")).replace(/;\s*$/u, ""));
    const atilacak = atilacaklar(metinler);
    if (!atilacak.size) return { metin, atilanSatir: 0 };
    let sonuc = "";
    let imlec = 0;
    satirlar.forEach((m, i) => {
      if (!atilacak.has(i)) return;
      sonuc += metin.slice(imlec, m.index);
      imlec = m.index + m[0].length;
    });
    return { metin: sonuc + metin.slice(imlec), atilanSatir: atilacak.size };
  }
  const satirlar = metin.split("\n");
  const atilacak = atilacaklar(satirlar.map((s) => s.replace(/\t/gu, ";")));
  if (!atilacak.size) return { metin, atilanSatir: 0 };
  return { metin: satirlar.filter((_, i) => !atilacak.has(i)).join("\n"), atilanSatir: atilacak.size };
}

/** Girdideki bütün metin değerlerine öğrenci listesi ayıklamasını uygular. */
export function girdidenOgrenciListesiAyikla(deger: unknown): { girdi: unknown; atilanSatir: number } {
  let atilanSatir = 0;
  const gez = (x: unknown): unknown => {
    if (typeof x === "string") {
      const s = ogrenciListesiAyikla(x);
      atilanSatir += s.atilanSatir;
      return s.metin;
    }
    if (Array.isArray(x)) return x.map(gez);
    if (x !== null && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, gez(v)]));
    return x;
  };
  const girdi = gez(deger);
  return { girdi: atilanSatir ? girdi : deger, atilanSatir };
}

export function ogrenciListesiIletisi(atilanSatir: number): string {
  return `Öğrenci listesine benzeyen ${atilanSatir} satırlık blok okunmadan atıldı, hiçbir yere yazılmadı. Öğrenci adlarını ve notlarını buraya yapıştırmayın.`;
}

export function kisiselVeriIletisi(turler: readonly string[]): string {
  return `Gönderdiğiniz veride kişisel veri olabilecek ifadeler var (${turler.join(", ")}). Öğrenci ve kimlik bilgileri bu araca takma adla gelmelidir. Bu kısımları takma adla (ör. "o1", "Öğrenci 1") değiştirip yeniden gönderin.`;
}

const OTURUM_KIMLIGI =
  /\b(jsessionid|phpsessid|asp\.net_sessionid|aspsessionid\w*|sessionid|connect\.sid|laravel_session|\.aspxauth)\s*=\s*[\w%.-]{6,}/iu;

/** Giriş bilgisi desenleri: etiketli parola ya da doğrulama kodu, çerez başlığı, oturum kimliği, erişim belirteci. */
const GIRIS_DESENLERI: RegExp[] = [
  /(^|[^\p{L}])(parola|şifre|sifre|password|passwd|pwd)\s*[:=]\s*\S+/iu,
  /(doğrulama kodu|dogrulama kodu|onay kodu|tek kullanımlık kod|sms kodu|verification code|otp|2fa kodu)\s*[:=]?\s*\d{4,8}(?!\d)/iu,
  /\b(set-cookie|cookie)\s*:\s*\S+=/iu,
  OTURUM_KIMLIGI,
  /\bBearer\s+[\w.~+/-]{16,}=*/u,
];

/** Girdide giriş bilgisi var mı? Yalnız evet ya da hayır döner, değer döndürmez. */
export function girisBilgisiVar(girdi: unknown): boolean {
  const m = metinler(girdi, new Set());
  return [...m.genel, ...m.kunye].some((x) => GIRIS_DESENLERI.some((d) => d.test(x)));
}

/** Yapıştırılan sayfadan oturum kimliklerini, parola kutularını ve çerez satırlarını bellekte atar. */
export function girisBilgisiAyikla(metin: string): { metin: string; atildi: boolean } {
  let atildi = false;
  const at = () => {
    atildi = true;
    return "";
  };
  const yeni = metin
    .replace(new RegExp(OTURUM_KIMLIGI.source, "giu"), at)
    .replace(/<input\b[^>]*type\s*=\s*["']?password[^>]*>/giu, at)
    .replace(/\b(set-cookie|cookie)\s*:[^\n]*/giu, at);
  return { metin: yeni, atildi };
}

export const GIRIS_BILGISI_ILETISI =
  "Gönderdiğiniz veride parola, doğrulama kodu ya da oturum çerezi olabilecek bir ifade var. Akredit bu bilgileri istemez; görülen istek reddedildi ve kaydedilmedi. Bunları yalnız OBS'nin kendi giriş ekranına siz yazarsınız. O kısmı silip yeniden gönderin. Parolanızı bir sohbete yazdıysanız OBS'de değiştirmeniz iyi olur.";
