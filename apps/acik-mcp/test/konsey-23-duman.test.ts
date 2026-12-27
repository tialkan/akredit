// Konsey 23: npm yayınından önceki duman testi bozuk sunucu çıktısını yutmamalı. Eskiden çıktı '|| true' ile
// yutuluyor, araç adları grep ile sayılıyordu; artık id=2 yanıtı JSON olarak ayrıştırılır, araç sayısı tam
// beklenen sayı olmalı ve en az bir tools/call (olcut_ara) hatasız dönmeli.
import { describe, expect, it } from "vitest";
import { dumanDenetle, dumanKos } from "../scripts/duman.ts";
import { ACIK_ARACLAR } from "../src/araclar.ts";

const yanit = (id: number, sonuc: unknown) => JSON.stringify({ jsonrpc: "2.0", id, result: sonuc });
const araclar = (n: number) => ({ tools: Array.from({ length: n }, (_, i) => ({ name: `arac_${i}` })) });
const cagri = { content: [{ type: "text", text: "B.1.1 ..." }] };

describe("dumanDenetle", () => {
  it("doğru çıktıda hata vermez", () => {
    const cikti = [yanit(1, {}), yanit(2, araclar(3)), yanit(3, cagri)].join("\n");
    expect(dumanDenetle(cikti, 3)).toEqual([]);
  });

  it("araç sayısı eksik ya da fazlaysa düşer", () => {
    expect(dumanDenetle([yanit(2, araclar(2)), yanit(3, cagri)].join("\n"), 3)).toHaveLength(1);
    expect(dumanDenetle([yanit(2, araclar(4)), yanit(3, cagri)].join("\n"), 3)).toHaveLength(1);
  });

  it("bozuk JSON, boş çıktı ya da eksik yanıtta düşer", () => {
    expect(dumanDenetle("", 3).length).toBeGreaterThan(0);
    expect(dumanDenetle('{"jsonrpc":"2.0","id":2,"result":{"tools":[', 3).length).toBeGreaterThan(0);
    // grep sayımını kandıran çıktı: adlar var ama geçerli bir tools/list yanıtı yok.
    expect(dumanDenetle('"name":"a" "name":"b" "name":"c"', 3).length).toBeGreaterThan(0);
  });

  it("tools/call hata dönerse düşer", () => {
    const hatali = JSON.stringify({ jsonrpc: "2.0", id: 3, error: { code: -32602, message: "x" } });
    expect(dumanDenetle([yanit(2, araclar(3)), hatali].join("\n"), 3)).toHaveLength(1);
    const isError = yanit(3, { isError: true, content: [{ type: "text", text: "x" }] });
    expect(dumanDenetle([yanit(2, araclar(3)), isError].join("\n"), 3)).toHaveLength(1);
  });
});

describe("dumanKos", () => {
  it("gerçek sunucuyla geçer", async () => {
    const hatalar = await dumanKos(["node", "src/cli.ts"], ACIK_ARACLAR.length);
    expect(hatalar).toEqual([]);
  }, 30_000);

  it("yanlış beklenen sayıyla düşer", async () => {
    const hatalar = await dumanKos(["node", "src/cli.ts"], ACIK_ARACLAR.length + 1);
    expect(hatalar.length).toBeGreaterThan(0);
  }, 30_000);

  it("çıktı vermeyen komutla düşer", async () => {
    const hatalar = await dumanKos(["node", "-e", "process.stdin.resume(); setTimeout(() => process.exit(0), 200)"], 3);
    expect(hatalar.length).toBeGreaterThan(0);
  }, 30_000);
});
