// https://akredit.org/mcp: herkese açık, hesapsız MCP uç noktası (İP-49). Durumsuz Streamable HTTP; araçlar
// salt okumadır, kurum verisine ve veritabanına erişmez, model çağırmaz. `kaynak_dogrula` dışındakiler
// deterministiktir; o, sabit açık kataloglara sorar (apps/acik-mcp/src/sunucu.ts). İstek içeriği günlüğe
// yazılmaz (yalnız araç adı, süre, boyut, durum).

import { acikMcpIsleyici } from "@akredit/acik-mcp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// İşleyici ilk istekte kurulur, içe aktarmada değil: canlıda AKREDIT_MCP_IMZA_ANAHTARI yoksa acikMcpIsleyici hata
// fırlatır (konsey 2026-12 madde 13). Modül düzeyinde kurulsa her istek ayrıntısız 500 dönerdi; burada hata bir kez
// açıkça günlüğe yazılır, istemciye 503 ve kısa bir açıklama döner. Anahtar sonradan verilirse yeniden başlatma gerekir.
let isleyici: ReturnType<typeof acikMcpIsleyici> | undefined;
let kurulumHatasi = false;

async function yanitla(istek: Request): Promise<Response> {
  if (!isleyici && !kurulumHatasi) {
    try {
      isleyici = acikMcpIsleyici();
    } catch (e) {
      kurulumHatasi = true;
      console.error(JSON.stringify({ olay: "acik_mcp_kurulum", hata: e instanceof Error ? e.message : String(e) }));
    }
  }
  if (!isleyici)
    return Response.json(
      { hata: "Açık araçlar şu an kullanılamıyor. Sunucu ayarı eksik; lütfen daha sonra deneyin." },
      { status: 503 },
    );
  return isleyici(istek);
}

export const POST = yanitla;
export const GET = yanitla;
export const OPTIONS = yanitla;
