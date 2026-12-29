// https://akredit.org/mcp/saglik: açık MCP işleyicisi kurulabildi mi (konsey2 madde 8). Konteyner sağlık
// denetimi ve Gatus buna bakar; araçların gerçekten yanıt verdiğini Gatus ayrıca tools/list ile sınar.

import { acikMcp } from "../kurulum.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const hazir = acikMcp() !== undefined;
  return Response.json(
    { durum: hazir ? "hazir" : "kullanilamiyor" },
    { status: hazir ? 200 : 503, headers: { "cache-control": "no-store" } },
  );
}
