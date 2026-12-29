// https://akredit.org/mcp: herkese açık, hesapsız MCP uç noktası (İP-49). Durumsuz Streamable HTTP; araçlar
// salt okumadır, kurum verisine ve veritabanına erişmez, model çağırmaz. `kaynak_dogrula` dışındakiler
// deterministiktir; o, sabit açık kataloglara sorar (apps/acik-mcp/src/sunucu.ts). İstek içeriği günlüğe
// yazılmaz (yalnız araç adı, süre, boyut, durum).

import { acikMcp } from "./kurulum.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function yanitla(istek: Request): Promise<Response> {
  const isleyici = acikMcp();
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
