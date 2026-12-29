// Konsey 2 madde 3: toplu JSON-RPC isteği hız kovasını atlatmasın.
import { describe, expect, it } from "vitest";
import { acikMcpIsleyici, type GunlukKaydi } from "../src/http.ts";

const SIMDI = () => new Date("2026-12-29T09:00:00Z");
const ileti = (id: number, ad = "olcut_ara", argumanlar: Record<string, unknown> = { sorgu: "kalite" }) => ({
  jsonrpc: "2.0",
  id,
  method: "tools/call",
  params: { name: ad, arguments: argumanlar },
});
const istek = (govde: unknown, ip = "198.51.100.30") =>
  new Request("https://akredit.org/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "cf-connecting-ip": ip,
    },
    body: JSON.stringify(govde),
  });

describe("toplu istek hız kovası", () => {
  it("kapasite 1 iken 2 iletili toplu istek 429 alır; tek ileti geçer", async () => {
    const isle = acikMcpIsleyici({ simdi: SIMDI, hiz: { kapasite: 1, saniyede: 0.001 }, gunluk: () => {} });
    expect((await isle(istek([ileti(1), ileti(2)]))).status).toBe(429);
    const isle2 = acikMcpIsleyici({ simdi: SIMDI, hiz: { kapasite: 1, saniyede: 0.001 }, gunluk: () => {} });
    expect((await isle2(istek(ileti(1)))).status).toBe(200);
  });

  it("kapasite 3: 3 iletili toplu istek geçer, ardından tek ileti 429 alır", async () => {
    const isle = acikMcpIsleyici({ simdi: SIMDI, hiz: { kapasite: 3, saniyede: 0.001 }, gunluk: () => {} });
    expect((await isle(istek([ileti(1), ileti(2), ileti(3)]))).status).toBe(200);
    expect((await isle(istek(ileti(4)))).status).toBe(429);
  });

  it("reddedilen toplu istekte kaynak_dogrula jetonları harcanmaz", async () => {
    const isle = acikMcpIsleyici({
      simdi: SIMDI,
      kaynakHizi: { kapasite: 2, saniyede: 0.0001 },
      gunluk: () => {},
    });
    const k = (id: number) => ileti(id, "kaynak_dogrula", { kaynaklar: [{ doi: "gecersiz" }] });
    // Üç çağrı kotayı (2) aşar: istek reddedilir, ilk ikisi için düşülen jetonlar geri verilir.
    expect((await isle(istek([k(1), k(2), k(3)]))).status).toBe(429);
    // Jetonlar geri verildiği için iki çağrılık istek hâlâ geçer.
    expect((await isle(istek([k(4), k(5)]))).status).toBe(200);
    expect((await isle(istek(k(6)))).status).toBe(429);
  });

  it("günlüğe ileti sayısı yazılır", async () => {
    const kayitlar: GunlukKaydi[] = [];
    const isle = acikMcpIsleyici({ simdi: SIMDI, gunluk: (k) => kayitlar.push(k) });
    await isle(istek([ileti(1), ileti(2)]));
    await isle(istek(ileti(3)));
    expect(kayitlar.map((k) => k.ileti)).toEqual([2, 1]);
  });
});
