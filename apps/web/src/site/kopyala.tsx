"use client";

// Kopyala düğmeli tek satırlık metin (MCP adresi, Claude Code komutu). Klavyeyle kullanılır: düğme gerçek bir
// <button>'dır. Erişilebilir ad görünen metinle başlar (WCAG 2.5.3, sesli komut). Sonuç ekran okuyucuya canlı bölgeyle söylenir. Pano kapalıysa metni seçer ve ne yapılacağını söyler.

import { useId, useRef, useState } from "react";

const UZUN =
  "min-w-0 basis-full rounded-sm border border-cizgi-guclu bg-yuzey px-4 py-3 font-sans text-[1.05rem] leading-relaxed whitespace-pre-line";
const DUGME =
  "inline-flex min-h-12 min-w-28 items-center justify-center rounded-sm border border-vurgu bg-vurgu px-4 text-vurgu-metin hover:opacity-90";

/** Klavye kısayolu; Apple aygıtlarında ⌘, ötekilerde Ctrl: kisayolTusu("MacIntel", "A") -> "⌘A". */
export function kisayolTusu(platform: string, harf: string): string {
  return /Mac|iPhone|iPad|iPod/u.test(platform) ? `⌘${harf}` : `Ctrl+${harf}`;
}

/** Pano kapalıyken gösterilen ileti; Apple aygıtlarında ⌘C, ötekilerde Ctrl+C. */
export function elleKopyalaIletisi(platform: string): string {
  return `Kopyalanamadı. Metin seçildi, ${kisayolTusu(platform, "C")} ile kopyalayın.`;
}

/** Metni seçer; kapalı açılır bölümdeki metin seçilemeyeceği için önce bölümü açar (konsey3 15d). */
export function metniSec(
  kod: HTMLElement,
  detay: HTMLDetailsElement | null,
  secim: Selection,
  aralikYap: () => Range = () => document.createRange(),
): void {
  if (detay) detay.open = true;
  const aralik = aralikYap();
  aralik.selectNodeContents(kod);
  secim.removeAllRanges();
  secim.addRange(aralik);
}

/** Canlı bölge aynı iletiyi yeniden okusun diye ileti önce boşaltılır, sonra yeniden yazılır (konsey3 15d). */
export function iletiyiYenile(
  ayarla: (ileti: string) => void,
  ileti: string,
  sonra: (f: () => void) => void = (f) => {
    setTimeout(f, 50);
  },
): void {
  ayarla("");
  sonra(() => ayarla(ileti));
}

export function KopyalaKutusu({
  metin,
  etiket,
  uzun = false,
  gizli = false,
}: {
  metin: string;
  etiket: string;
  uzun?: boolean;
  /** Uzun metin açılır bölümde durur; görünen yalnız düğmedir. */
  gizli?: boolean;
}) {
  const kimlik = useId();
  const kod = useRef<HTMLElement>(null);
  const detay = useRef<HTMLDetailsElement>(null);
  const [durum, setDurum] = useState("");

  async function kopyala() {
    try {
      await navigator.clipboard.writeText(metin);
      iletiyiYenile(setDurum, "Kopyalandı.");
    } catch {
      const secim = window.getSelection();
      if (kod.current && secim) metniSec(kod.current, detay.current, secim);
      iletiyiYenile(setDurum, elleKopyalaIletisi(navigator.platform ?? ""));
    }
  }

  return (
    <div className="mt-3">
      <p id={kimlik} className="text-base text-soluk">
        {etiket}
      </p>
      {gizli ? (
        <>
          <button
            type="button"
            onClick={kopyala}
            aria-label={`Metni kopyala: ${etiket}`}
            aria-describedby={kimlik}
            className={`mt-1 ${DUGME}`}
          >
            Metni kopyala
          </button>
          <details ref={detay} className="mt-2">
            <summary className="inline-flex min-h-11 cursor-pointer items-center text-base text-vurgu underline underline-offset-4">
              Metni göster
            </summary>
            <code ref={kod} className={`mt-1 block ${UZUN}`}>
              {metin}
            </code>
          </details>
        </>
      ) : (
        <div className="mt-1 flex flex-wrap items-stretch gap-2">
          <code
            ref={kod}
            className={
              uzun
                ? UZUN
                : "min-w-0 flex-1 rounded-sm border border-cizgi-guclu bg-yuzey px-3 py-2 font-mono text-[1.05rem] break-all"
            }
          >
            {metin}
          </code>
          <button
            type="button"
            onClick={kopyala}
            aria-label={`Kopyala: ${etiket}`}
            aria-describedby={kimlik}
            className={DUGME}
          >
            Kopyala
          </button>
        </div>
      )}
      <p aria-live="polite" className="mt-1 min-h-6 text-base text-petrol">
        {durum}
      </p>
    </div>
  );
}
