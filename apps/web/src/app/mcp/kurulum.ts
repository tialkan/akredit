// Açık MCP işleyicisi ilk kullanımda kurulur, içe aktarmada değil: canlıda AKREDIT_MCP_IMZA_ANAHTARI yoksa
// acikMcpIsleyici hata fırlatır (konsey 2026-12 madde 13). Hata bir kez günlüğe yazılır; /mcp 503 döner ve
// /mcp/saglik bunu izlemeye bildirir (konsey2 madde 8). Anahtar sonradan verilirse yeniden başlatma gerekir.

import { acikMcpIsleyici } from "@akredit/acik-mcp";

type Isleyici = ReturnType<typeof acikMcpIsleyici>;

let isleyici: Isleyici | undefined;
let kurulumHatasi = false;

export function acikMcp(): Isleyici | undefined {
  if (!isleyici && !kurulumHatasi) {
    try {
      isleyici = acikMcpIsleyici();
    } catch (e) {
      kurulumHatasi = true;
      console.error(JSON.stringify({ olay: "acik_mcp_kurulum", hata: e instanceof Error ? e.message : String(e) }));
    }
  }
  return isleyici;
}
