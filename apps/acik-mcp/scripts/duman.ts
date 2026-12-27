// npm yayınından önce paketlenmiş sunucunun duman testi (konsey 23). Kullanım:
//   node scripts/duman.ts <komut> [argümanlar...]
// Beklenen araç sayısı kaynaktaki ACIK_ARACLAR'dan gelir. initialize, tools/list (id=2) ve olcut_ara ile bir
// tools/call (id=3) gönderilir; yanıtlar JSON olarak ayrıştırılır. Sayı tam tutmazsa ya da çağrı hata dönerse
// betik 1 ile çıkar.
import { spawn } from "node:child_process";
import { z } from "zod";

const Yanit = z.object({ id: z.number(), result: z.unknown().optional(), error: z.unknown().optional() });
const AracListesi = z.object({ tools: z.array(z.object({ name: z.string() })) });
const CagriSonucu = z.object({ isError: z.boolean().optional(), content: z.array(z.unknown()).min(1) });

const ISTEKLER = [
  {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "duman", version: "1" } },
  },
  { jsonrpc: "2.0", method: "notifications/initialized" },
  { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
  { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "olcut_ara", arguments: { sorgu: "paydaş" } } },
];

const yanitlariOku = (cikti: string): Map<number, z.infer<typeof Yanit>> => {
  const yanitlar = new Map<number, z.infer<typeof Yanit>>();
  for (const satir of cikti.split("\n")) {
    if (!satir.trim()) continue;
    let json: unknown;
    try {
      json = JSON.parse(satir);
    } catch {
      continue;
    }
    const y = Yanit.safeParse(json);
    if (y.success) yanitlar.set(y.data.id, y.data);
  }
  return yanitlar;
};

/** Sunucu çıktısını denetler; hata iletilerini döner (boşsa geçti). */
export const dumanDenetle = (cikti: string, beklenen: number): string[] => {
  const hatalar: string[] = [];
  const yanitlar = yanitlariOku(cikti);
  const liste = AracListesi.safeParse(yanitlar.get(2)?.result);
  if (!liste.success) hatalar.push("tools/list (id=2) yanıtı yok ya da geçersiz");
  else if (liste.data.tools.length !== beklenen)
    hatalar.push(`araç sayısı ${liste.data.tools.length}, beklenen ${beklenen}`);
  const cagri = yanitlar.get(3);
  const sonuc = CagriSonucu.safeParse(cagri?.result);
  if (!cagri || cagri.error !== undefined || !sonuc.success || sonuc.data.isError === true)
    hatalar.push("olcut_ara çağrısı (id=3) başarısız");
  return hatalar;
};

/** Komutu başlatır, istekleri gönderir, id=3 yanıtını ya da süre sonunu bekler ve çıktıyı denetler. */
export const dumanKos = (komut: readonly string[], beklenen: number, sureMs = 20_000): Promise<string[]> =>
  new Promise((coz) => {
    const [ad, ...argumanlar] = komut;
    if (!ad) return coz(["komut verilmedi"]);
    const cocuk = spawn(ad, argumanlar, { stdio: ["pipe", "pipe", "inherit"] });
    let cikti = "";
    let bitti = false;
    const bitir = () => {
      if (bitti) return;
      bitti = true;
      clearTimeout(zaman);
      cocuk.kill();
      coz(dumanDenetle(cikti, beklenen));
    };
    const zaman = setTimeout(bitir, sureMs);
    cocuk.stdout.on("data", (parca: Buffer) => {
      cikti += parca.toString("utf8");
      if (yanitlariOku(cikti).has(3)) bitir();
    });
    cocuk.on("error", (hata) => {
      if (!bitti) {
        bitti = true;
        clearTimeout(zaman);
        coz([`komut başlatılamadı: ${hata.message}`]);
      }
    });
    cocuk.on("close", bitir);
    cocuk.stdin.on("error", () => {});
    cocuk.stdin.write(`${ISTEKLER.map((i) => JSON.stringify(i)).join("\n")}\n`);
  });

if (import.meta.main) {
  const { ACIK_ARACLAR } = await import("../src/araclar.ts");
  const hatalar = await dumanKos(process.argv.slice(2), ACIK_ARACLAR.length);
  if (hatalar.length > 0) {
    for (const h of hatalar) console.error(`Duman testi: ${h}`);
    process.exit(1);
  }
  console.log(`Duman testi geçti: ${ACIK_ARACLAR.length} araç, olcut_ara yanıt verdi.`);
}
