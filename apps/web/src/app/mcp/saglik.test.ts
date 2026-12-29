// Konsey2 madde 8: /mcp için sağlık ucu ve izleme. Kurulum hatası /mcp'yi kalıcı 503'e düşürür; bunu konteyner
// sağlık denetimi ve durum sayfası (Gatus) görmelidir.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const kok = join(import.meta.dirname, "../../../../..");
const oku = (yol: string) => readFileSync(join(kok, yol), "utf8");

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("/mcp/saglik", () => {
  it("imza anahtarı yoksa canlıda 503 döner", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("AKREDIT_MCP_IMZA_ANAHTARI", "");
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { GET } = await import("./saglik/route.ts");
    const y = await GET();
    expect(y.status).toBe(503);
    expect(await y.json()).toEqual({ durum: "kullanilamiyor" });
  });

  it("kurulum başarılıysa 200 döner", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("AKREDIT_MCP_IMZA_ANAHTARI", "deneme-anahtari-0123456789");
    const { GET } = await import("./saglik/route.ts");
    const y = await GET();
    expect(y.status).toBe(200);
    expect(await y.json()).toEqual({ durum: "hazir" });
  });
});

describe("izleme yapılandırması", () => {
  const gatus = oku("infra/gozlem/gatus.yml");
  const uclar = gatus.split(/\n {2}- name: /).slice(1);

  it("Gatus /mcp'ye tools/list gönderir ve araç listesi bekler", () => {
    const uc = uclar.find((u) => /url: "https:\/\/\$\{AKREDIT_ALAN\}\/mcp"/.test(u));
    expect(uc).toBeDefined();
    expect(uc).toMatch(/method: POST/);
    expect(uc).toMatch(/"method":\s*"tools\/list"/);
    expect(uc).toMatch(/Accept: "application\/json, text\/event-stream"/);
    expect(uc).toMatch(/"\[STATUS\] == 200"/);
    expect(uc).toMatch(/"len\(\[BODY\]\.result\.tools\) > 0"/);
    expect(uc).toMatch(/type: email/);
  });

  it("Gatus sağlık ucunu denetler", () => {
    const uc = uclar.find((u) => /url: "https:\/\/\$\{AKREDIT_ALAN\}\/mcp\/saglik"/.test(u));
    expect(uc).toBeDefined();
    expect(uc).toMatch(/"\[STATUS\] == 200"/);
    expect(uc).toMatch(/type: email/);
  });

  // Konsey3 madde 9: canlı yığın Coolify'dır; denetimler yalnız infra/uretim'de kalmamalı.
  it("iki yığın da ortak Gatus yapılandırmasını kullanır", () => {
    const coolify = oku("infra/coolify/docker-compose.yml");
    const hizmet = coolify.slice(coolify.indexOf("\n  gatus:"), coolify.indexOf("\nvolumes:"));
    expect(hizmet).toMatch(/\n  gatus:/);
    expect(hizmet).toContain("infra/coolify/gatus.Dockerfile");
    const d = oku("infra/coolify/gatus.Dockerfile");
    expect(d).toMatch(/COPY infra\/gozlem\/gatus\.yml /);
    expect(oku("infra/uretim/docker-compose.yml")).toContain("../gozlem/gatus.yml:/config/gatus.yml:ro");
  });

  it("web konteyneri sağlık denetimi /mcp/saglik adresine de bakar", () => {
    const d = oku("infra/gelistirme/web.Dockerfile");
    const hc = d.slice(d.indexOf("HEALTHCHECK"), d.indexOf("\nCMD "));
    expect(hc).toContain("/mcp/saglik");
    expect(hc).toMatch(/'\/'/);
  });
});
