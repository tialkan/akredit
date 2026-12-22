// Doğrusal HTML taraması (inceleme 2026-12, review/4: "Proliz ayrıştırıcısı bozuk HTML'de karesel").
//
// ayristir.ts eskiden şu düzenli ifadeleri kullanıyordu; davranış CLI ile birebir olmalı (apps/cli/lib/bologna.mjs):
//   ETIKET  /<(?:[^>"']|"[^"]*"|'[^']*')*>/g
//   BETIK   /<(script|style)\b(?:…aynı öznitelik…)*>[\s\S]*?<\/\1>/gi
//   SATIR   /<tr\b(?:…)*>([\s\S]*?)<\/tr>/gi          HÜCRE /<t[dh]\b(?:…)*>([\s\S]*?)<\/t[dh]>/gi
//   TABLO   /<table\b(?:…)*>((?:(?!<table\b)[\s\S])*?)<\/table>/gi
// Kapanmayan `<`, `<tr` ya da tırnak her başlangıçta metnin sonuna kadar taranıyordu: 40 bin karakterlik "a < b"
// 4 sn (canlı bologna_ayristir'dan ulaşılıyordu). Buradaki işlevler aynı eşleşmeleri doğrusal sürede bulur:
//
// - Öznitelik bölümü belirlenimcidir: üç seçeneğin ilk karakterleri ayrık ([^>"'] / " / '), tırnak içi ilk kapanan
//   tırnakta biter, `>` tırnak dışında ancak bitişte geçer. Bu yüzden "p konumundan dışarıda (tırnak dışı) taramaya
//   başlayınca biten `>`" tek bir değerdir ve sağdan sola tek geçişte hesaplanır (etiketSonlari).
// - Tembel içerik ([\s\S]*?) ilk kapanış etiketinde biter: o da "bu konumdan sonraki ilk geçiş" aramasıdır;
//   aramalar artan sırada yapıldığı için sonuç önbellekte tutulur (sonrakiGecis), toplam doğrusaldır.
// Eşdeğerlik testi: test/html-tarama.test.ts eski düzenli ifadelerle rastgele girdide birebir karşılaştırır.

/** E[p]: p'den tırnak dışında taramaya başlayınca öznitelik bölümünü bitiren `>`'nin konumu; bitmiyorsa -1. */
export function etiketSonlari(s: string): Int32Array {
  const n = s.length;
  const E = new Int32Array(n + 1).fill(-1);
  let sonrakiCift = -1; // p'den sonraki ilk `"`
  let sonrakiTek = -1; // p'den sonraki ilk `'`
  for (let p = n - 1; p >= 0; p--) {
    const c = s.charCodeAt(p);
    if (c === 62 /* > */) E[p] = p;
    else if (c === 34 /* " */) E[p] = sonrakiCift >= 0 ? (E[sonrakiCift + 1] ?? -1) : -1;
    else if (c === 39 /* ' */) E[p] = sonrakiTek >= 0 ? (E[sonrakiTek + 1] ?? -1) : -1;
    else E[p] = E[p + 1] ?? -1;
    if (c === 34) sonrakiCift = p;
    else if (c === 39) sonrakiTek = p;
  }
  return E;
}

/** ETIKET'in global değiştirmesi: her etiket tek boşluk olur. */
export function etiketleriBosluklaDegistir(s: string): string {
  const E = etiketSonlari(s);
  let cikti = "";
  let parca = 0;
  for (let i = 0; i < s.length; i++) {
    if (s.charCodeAt(i) !== 60 /* < */) continue;
    const son = E[i + 1] ?? -1;
    if (son < 0) continue;
    cikti += `${s.slice(parca, i)} `;
    parca = son + 1;
    i = son;
  }
  return cikti + s.slice(parca);
}

const kelimeKarakteri = (c: number) =>
  (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95;

/**
 * Yalnız ASCII büyük harfleri küçültür; uzunluk değişmez. toLowerCase "İ"yi iki kod birimine çevirip konumları
 * kaydırırdı. Eşdeğerdir: `i` bayraklı (u'suz) düzenli ifadede ASCII dışı karakter ASCII harfle eşleşmez.
 */
const asciiKucuk = (s: string) => s.replace(/[A-Z]/g, (c) => c.toLowerCase());

/** Artan konumlarla sorulan "from'dan sonraki ilk geçiş" araması; son sonucu önbellekte tutar. */
function sonrakiGecis(kucuk: string, aranan: string, sinirli: boolean) {
  let sonBaslangic = Number.POSITIVE_INFINITY;
  let sonSonuc = -1;
  const bul = (from: number): number => {
    for (let k = kucuk.indexOf(aranan, from); k >= 0; k = kucuk.indexOf(aranan, k + 1))
      if (!sinirli || !kelimeKarakteri(kucuk.charCodeAt(k + aranan.length))) return k;
    return -1;
  };
  return (from: number): number => {
    // [sonBaslangic, sonSonuc] arasında geçiş yoktur; sonSonuc -1 ise sonBaslangic'tan sonra hiç yoktur.
    if (from >= sonBaslangic && (sonSonuc < 0 || from <= sonSonuc)) return sonSonuc;
    sonBaslangic = from;
    sonSonuc = bul(from);
    return sonSonuc;
  };
}

export interface BlokEslesmesi {
  /** Eşleşmenin başı (`<`). */
  bas: number;
  /** İçeriğin başı ve sonu (açılış etiketinden sonra, kapanıştan önce). */
  icBas: number;
  icSon: number;
  /** Eşleşmenin sonu (kapanış etiketinden sonraki konum). */
  son: number;
  /** Eşleşen ad (küçük harf). */
  ad: string;
}

/**
 * `<ad\b(öznitelik)*>([\s\S]*?)kapanış` eşleşmeleri, büyük/küçük harf duyarsız, global düzenli ifadeyle aynı sırada.
 * `kapanislar(ad)`: o ad için geçerli kapanış etiketleri (ör. td için `</td>` ve `</th>`; script için yalnız `</script>`).
 * `yasak`: verilirse içerikte bu açılış (sınırlı) geçerse eşleşme o başlangıçta olmaz (TABLO'daki (?!<table\b)).
 */
export function blokEslesmeleri(
  s: string,
  adlar: readonly string[],
  kapanislar: (ad: string) => readonly string[],
  yasak?: string,
): BlokEslesmesi[] {
  const kucuk = asciiKucuk(s);
  const E = etiketSonlari(s);
  const kapanisArama = new Map<string, (from: number) => number>();
  const kapanisBul = (k: string) => {
    const onceki = kapanisArama.get(k);
    if (onceki) return onceki;
    const yeni = sonrakiGecis(kucuk, k, false);
    kapanisArama.set(k, yeni);
    return yeni;
  };
  const yasakBul = yasak ? sonrakiGecis(kucuk, `<${yasak}`, true) : undefined;
  const sonuc: BlokEslesmesi[] = [];
  for (let i = kucuk.indexOf("<"); i >= 0 && i < s.length; i = kucuk.indexOf("<", i + 1)) {
    const ad = adlar.find((a) => kucuk.startsWith(a, i + 1) && !kelimeKarakteri(kucuk.charCodeAt(i + 1 + a.length)));
    if (!ad) continue;
    const etiketSonu = E[i + 1 + ad.length] ?? -1;
    if (etiketSonu < 0) continue;
    const icBas = etiketSonu + 1;
    let icSon = -1;
    let kapanisUzunlugu = 0;
    for (const k of kapanislar(ad)) {
      const c = kapanisBul(k)(icBas);
      if (c >= 0 && (icSon < 0 || c < icSon)) {
        icSon = c;
        kapanisUzunlugu = k.length;
      }
    }
    if (icSon < 0) continue;
    if (yasakBul) {
      const y = yasakBul(icBas);
      if (y >= 0 && y < icSon) continue;
    }
    sonuc.push({ bas: i, icBas, icSon, son: icSon + kapanisUzunlugu, ad });
    i = icSon + kapanisUzunlugu - 1;
  }
  return sonuc;
}

/** BETIK'in silinmesi: <script>/<style> blokları boş dizgeyle değişir. */
export function betikleriSil(s: string): string {
  const bloklar = blokEslesmeleri(s, ["script", "style"], (ad) => [`</${ad}>`]);
  if (!bloklar.length) return s;
  let cikti = "";
  let parca = 0;
  for (const b of bloklar) {
    cikti += s.slice(parca, b.bas);
    parca = b.son;
  }
  return cikti + s.slice(parca);
}
