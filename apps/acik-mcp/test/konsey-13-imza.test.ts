// Konsey 2026-12 madde 13: imzalı ders kaydında bağlam (girdi özeti, hesap zamanı, yöntem), anahtar sürümü öneki
// ve canlıda imza anahtarı yoksa HTTP işleyicisinin açılmaması. Örnek veriler uydurmadır.

import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { acikMcpIsleyici } from "../src/http.ts";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";
import { imzaAnahtariVarMi, surecImzasi } from "../src/kaynak-dogrula.ts";
import type { ProgramKaydi } from "../src/program-pc.ts";
import { programKaydiDenetle } from "../src/program-pc.ts";

const SIMDI = () => new Date("2026-12-28T10:00:00Z");
const calistir = (ad: string, girdi: unknown) => {
  const a = ACIK_ARACLAR.find((x) => x.ad === ad);
  if (!a) throw new Error(ad);
  return aracCalistir(a, girdi, { simdi: SIMDI });
};

type Kayit = Record<string, unknown> & { imza: string; girdiOzeti?: string; hesapZamani?: string };

function ders(puan: number) {
  const r = calistir("ck_pc_hesapla", {
    dersKodu: "ORN101",
    donem: "2025-2026 Güz",
    ciktilar: [{ kod: "Ö1" }],
    araclar: [
      { id: "f", agirlik: 100, sorular: [{ no: "1", tamPuan: 10, eslemeler: [{ ciktiKod: "Ö1", agirlik: 1 }] }] },
    ],
    // Beş öğrenci (o1 = puan, o2-o5 = 6): 5'ten az ölçülen PÇ satırı kayıtta mühürlenirdi (konsey2 4).
    puanlar: [puan, 6, 6, 6, 6].map((p, i) => ({ ogrenci: `o${i + 1}`, aracId: "f", soruNo: "1", puan: p })),
    matris: { Ö1: { P1: 3 } },
  });
  expect(r.hata).toBe(false);
  return (r.veri.sonuc as { programKaydi: Kayit }).programKaydi;
}

const birlestir = (kayit: unknown) => calistir("program_pc_hesapla", { dersler: [{ kayit }] });

describe("imzalı ders kaydı bağlamı (konsey 13)", () => {
  it("kayıt anahtar sürümü önekli, girdi özeti anahtarlı ve rakamsız, hesap zamanı ve yöntem taşır", () => {
    const k = ders(8);
    expect(k.imza).toMatch(/^ka\.[g-v]{32}$/u);
    expect(k.girdiOzeti).toMatch(/^[g-v]{32}$/u);
    expect(k.hesapZamani).toBe("2026-12-28T10:00:00.000Z");
    expect(k.girmeyeniSifirSay).toBe(false);
    expect(birlestir(k).hata).toBe(false);
  });

  it("aynı sayılı ama farklı girdili iki dersin girdi özeti farklıdır; özeti değişen kayıt doğrulanmaz", () => {
    // o1 = 8 ya da 4, o2-o5 = 6: Ö1 ortalaması değişir, özet de değişir.
    const a = ders(8);
    const b = ders(4);
    expect(a.girdiOzeti).not.toBe(b.girdiOzeti);
    const r = birlestir({ ...a, girdiOzeti: b.girdiOzeti });
    expect(r.hata).toBe(true);
  });

  it("hesap zamanı ya da yöntem bayrağı değişen kayıt doğrulanmaz", () => {
    const k = ders(8);
    expect(birlestir({ ...k, hesapZamani: "2026-12-01T10:00:00.000Z" }).hata).toBe(true);
    expect(birlestir({ ...k, girmeyeniSifirSay: true }).hata).toBe(true);
  });

  it("anahtar A ile üretilen kayıt anahtar B ile doğrulanmaz ve 'anahtar değişti' olasılığı açıklanır", () => {
    // Ortam anahtarı her imzada okunur (önbelleğe alınmaz); gerçek anahtar değişimi böyle sınanır.
    ortamAnahtariyla("anahtar-A-deneme-0000", () => {
      const k = ders(8);
      expect(programKaydiDenetle(k as unknown as ProgramKaydi)).toBe("gecerli");
      ortamAnahtariyla("anahtar-B-deneme-0000", () => {
        expect(programKaydiDenetle(k as unknown as ProgramKaydi)).toBe("anahtar");
        const r = birlestir(k);
        expect(r.hata).toBe(true);
        expect(JSON.stringify(r.veri)).toMatch(/anahtar(ı)? değişti/u);
      });
      // Anahtar A'ya dönülünce kayıt yine geçer.
      expect(programKaydiDenetle(k as unknown as ProgramKaydi)).toBe("gecerli");
    });
  });

  it("tanınmayan anahtar sürümü 'surum' olarak açıklanır (ilk biçimdeki k1 dahil)", () => {
    const k = ders(8) as unknown as ProgramKaydi;
    const govde = k.imza.slice(3);
    expect(programKaydiDenetle({ ...k, imza: `kb.${govde}` })).toBe("surum");
    expect(programKaydiDenetle({ ...k, imza: `k1.${govde}` })).toBe("surum");
    const r = birlestir({ ...k, imza: `kb.${govde}` });
    expect(r.hata).toBe(true);
    expect(JSON.stringify(r.veri)).toMatch(/sürümü tanınmıyor/u);
  });

  it("önek imzaya bağlıdır: önekli kayıttan önek silinirse eski yoldan da doğrulanmaz", () => {
    const k = ders(8) as unknown as ProgramKaydi;
    expect(programKaydiDenetle({ ...k, imza: k.imza.slice(3) })).toBe("gecersiz");
  });

  it("konsey 13 öncesi öneksiz ve bağlamsız kayıt hâlâ doğrulanır", () => {
    // Eski biçim: bağlam alanları yok, imza öneksiz ve ALAN'ın kendisiyle atılır (program-pc.ts imzaMetni sırası).
    const {
      imza: _i,
      girmeyeniSifirSay: _g,
      girdiOzeti: _o,
      hesapZamani: _h,
      ...eski
    } = ders(8) as unknown as ProgramKaydi & Record<string, unknown>;
    const e = eski as unknown as ProgramKaydi;
    const metin = JSON.stringify([
      e.dersKodu,
      e.donem,
      e.ogrenciSayisi,
      e.hesapSurumu,
      e.pcSaglanmasi.map((p) => [
        p.pcKod,
        p.deger,
        p.katkiToplami,
        p.ckSayisi,
        ...(p.esikGecenSayisi !== undefined || p.olculenOgrenciSayisi !== undefined
          ? [p.esikGecenSayisi ?? null, p.olculenOgrenciSayisi ?? null]
          : []),
      ]),
      e.aracAgirligiKullan ?? null,
      e.esik ?? null,
      e.zayifDayanak,
    ]);
    const kayit = { ...e, imza: surecImzasi("akredit-program-kaydi-1", metin) };
    expect(programKaydiDenetle(kayit)).toBe("gecerli");
    expect(birlestir(kayit).hata).toBe(false);
  });

  it("ck_pc_hesapla yanıtı tuzsuz girdi özetini açık vermez", () => {
    const r = calistir("ck_pc_hesapla", {
      dersKodu: "ORN101",
      donem: "2025-2026 Güz",
      ciktilar: [{ kod: "Ö1" }],
      araclar: [
        { id: "f", agirlik: 100, sorular: [{ no: "1", tamPuan: 10, eslemeler: [{ ciktiKod: "Ö1", agirlik: 1 }] }] },
      ],
      puanlar: [{ ogrenci: "o1", aracId: "f", soruNo: "1", puan: 8 }],
    });
    const s = r.veri.sonuc as { girdiOzeti: string; programKaydi?: unknown };
    // Anahtarlı özet: rakamsız 32 harf (g-v); tuzsuz SHA-256 onaltılık yazımı değil.
    expect(s.girdiOzeti).toMatch(/^[g-v]{32}$/u);
  });
});

function ortamAnahtariyla<T>(deger: string, f: () => T): T {
  const once = process.env.AKREDIT_MCP_IMZA_ANAHTARI;
  process.env.AKREDIT_MCP_IMZA_ANAHTARI = deger;
  try {
    return f();
  } finally {
    if (once === undefined) delete process.env.AKREDIT_MCP_IMZA_ANAHTARI;
    else process.env.AKREDIT_MCP_IMZA_ANAHTARI = once;
  }
}

describe("canlıda imza anahtarı zorunlu (konsey 13)", () => {
  const eski = process.env.AKREDIT_MCP_IMZA_ANAHTARI;
  const anahtarsiz = <T>(f: () => T): T => {
    delete process.env.AKREDIT_MCP_IMZA_ANAHTARI;
    try {
      return f();
    } finally {
      if (eski !== undefined) process.env.AKREDIT_MCP_IMZA_ANAHTARI = eski;
    }
  };

  it("HTTP kipinde anahtar yoksa işleyici açılmaz", () => {
    anahtarsiz(() => {
      expect(imzaAnahtariVarMi()).toBe(false);
      expect(() => acikMcpIsleyici({ imzaAnahtariZorunlu: true })).toThrow(/AKREDIT_MCP_IMZA_ANAHTARI/u);
    });
  });

  it("anahtar varsa açılır; yerel kipte (zorunlu değil) anahtarsız da açılır", () => {
    anahtarsiz(() => expect(() => acikMcpIsleyici({ imzaAnahtariZorunlu: false })).not.toThrow());
    process.env.AKREDIT_MCP_IMZA_ANAHTARI = "deneme-anahtari-0123456789";
    try {
      expect(() => acikMcpIsleyici({ imzaAnahtariZorunlu: true })).not.toThrow();
    } finally {
      if (eski === undefined) delete process.env.AKREDIT_MCP_IMZA_ANAHTARI;
      else process.env.AKREDIT_MCP_IMZA_ANAHTARI = eski;
    }
  });
});

describe("varsayılan canlı yolu ve komut satırı (konsey 13)", () => {
  const ortamla = <T>(ek: Record<string, string | undefined>, f: () => T): T => {
    const once = Object.fromEntries(Object.keys(ek).map((k) => [k, process.env[k]]));
    const ayarla = (o: Record<string, string | undefined>) => {
      for (const [k, v] of Object.entries(o)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    };
    ayarla(ek);
    try {
      return f();
    } finally {
      ayarla(once);
    }
  };

  it("NODE_ENV=production ve anahtar yoksa varsayılan ayarla açılmaz; derleme aşamasında ve yerelde açılır", () => {
    const anahtarsiz = { AKREDIT_MCP_IMZA_ANAHTARI: undefined };
    ortamla({ ...anahtarsiz, NODE_ENV: "production", NEXT_PHASE: undefined }, () =>
      expect(() => acikMcpIsleyici()).toThrow(/AKREDIT_MCP_IMZA_ANAHTARI/u),
    );
    ortamla({ ...anahtarsiz, NODE_ENV: "production", NEXT_PHASE: "phase-production-build" }, () =>
      expect(() => acikMcpIsleyici()).not.toThrow(),
    );
    ortamla({ ...anahtarsiz, NODE_ENV: "development", NEXT_PHASE: undefined }, () =>
      expect(() => acikMcpIsleyici()).not.toThrow(),
    );
    ortamla({ AKREDIT_MCP_IMZA_ANAHTARI: "deneme-anahtari-0123456789", NODE_ENV: "production" }, () =>
      expect(() => acikMcpIsleyici()).not.toThrow(),
    );
  });

  const CLI = fileURLToPath(new URL("../src/cli.ts", import.meta.url));
  function calistirCli(argv: string[], ortam: Record<string, string | undefined>, girdi?: string) {
    return new Promise<{ kod: number | null; cikti: string; hata: string }>((coz, reddet) => {
      const env = { ...process.env, ...ortam };
      for (const [k, v] of Object.entries(ortam)) if (v === undefined) delete env[k];
      const c = spawn(process.execPath, [CLI, ...argv], { env, stdio: ["pipe", "pipe", "pipe"] });
      let cikti = "";
      let hata = "";
      const bitir = () => {
        c.kill();
      };
      const sure = setTimeout(bitir, 8000);
      c.stdout.on("data", (d: Buffer) => {
        cikti += d.toString();
        if (cikti.includes('"id":1')) bitir();
      });
      c.stderr.on("data", (d: Buffer) => {
        hata += d.toString();
        if (hata.includes("http://localhost:")) bitir();
      });
      c.on("error", reddet);
      c.on("close", (kod) => {
        clearTimeout(sure);
        coz({ kod, cikti, hata });
      });
      if (girdi) c.stdin.write(girdi);
    });
  }

  it("stdio kipi NODE_ENV=production olsa da anahtarsız açılır ve yanıt verir", async () => {
    const ilk = `${JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "deneme", version: "0" } },
    })}\n`;
    const r = await calistirCli([], { AKREDIT_MCP_IMZA_ANAHTARI: undefined, NODE_ENV: "production" }, ilk);
    expect(r.cikti).toContain('"id":1');
    expect(r.cikti).toContain("serverInfo");
  }, 15000);

  it("--http kipi NODE_ENV=production ve anahtarsız açılmaz; NODE_ENV verilmezse yerel sayılır ve açılır", async () => {
    const canli = await calistirCli(["--http", "0"], { AKREDIT_MCP_IMZA_ANAHTARI: undefined, NODE_ENV: "production" });
    expect(canli.kod).not.toBe(0);
    expect(canli.hata).toMatch(/AKREDIT_MCP_IMZA_ANAHTARI/u);
    const yerel = await calistirCli(["--http", "0"], { AKREDIT_MCP_IMZA_ANAHTARI: undefined, NODE_ENV: undefined });
    expect(yerel.hata).toContain("http://localhost:");
  }, 20000);
});
