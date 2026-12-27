"use client";
// Sağ altta küçük, kapatılabilir tanıtım: kurucunun kendi projesi Mükerrer Frekans (kurucu isteği, İP-49).
// Yalnız ana sayfada gösterilir (kurucu kararı 12.11.2026; KVKK, koşullar ve araç sayfalarında yok).
// Çerez, yerel depolama ya da izleme yok; kapatma yalnız bu sayfa görüntülemesi içindir.
// Kendiliğinden kapanmaz; yalnız × ile kapanır (WCAG 2.2.1, konsey 20). Yerleşimde main'in dışında, footer'dan
// öncedir: "İçeriğe geç" ve ilk Sekme sayfanın kendi içeriğine iner (WCAG 2.4.1, 2.4.3).

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const ADRES = "https://mukerrerfrekans.com";

export function Tanitim() {
  const [acik, setAcik] = useState(true);
  const yol = usePathname();
  const kutu = useRef<HTMLElement>(null);
  const gorunur = acik && yol === "/";

  // Sabit kutu odaklanan öğeyi örtmesin (WCAG 2.4.11): açıkken sayfanın altına kutu boyu kadar kaydırma payı
  // ve boşluk bırakılır; odağa kaydırma öğeyi kutunun üstünde tutar, son öğeler de kutunun altında kalmaz.
  useEffect(() => {
    const k = kutu.current;
    if (!gorunur || !k) return;
    const kok = document.documentElement;
    const pay = `${k.offsetHeight + 24}px`;
    kok.style.scrollPaddingBottom = pay;
    document.body.style.paddingBottom = pay;
    return () => {
      kok.style.scrollPaddingBottom = "";
      document.body.style.paddingBottom = "";
    };
  }, [gorunur]);

  if (!gorunur) return null;

  return (
    <aside
      ref={kutu}
      aria-label="Tanıtım"
      className="tanitim fixed right-3 bottom-3 z-50 w-[min(20rem,calc(100vw-1.5rem))] overflow-hidden rounded-sm border border-cizgi-guclu bg-yuzey shadow-lg"
    >
      <a href={ADRES} className="flex items-center gap-3 p-3 pr-12 text-metin no-underline hover:bg-yuzey-2">
        {/* biome-ignore lint/performance/noImgElement: 56 piksellik sabit logo; görüntü iyileştirme gerekmez */}
        <img src="/gorsel/tanitim/mukerrer-frekans.png" alt="" width={56} height={56} className="shrink-0 rounded-sm" />
        <span className="grid gap-0.5 text-base leading-snug">
          <span className="font-baslik text-lg text-vurgu">Mükerrer Frekans</span>
          <span>Her sabah Resmî Gazete, enerjik bir radyo bülteniyle cebinizde.</span>
        </span>
      </a>
      <button
        type="button"
        onClick={() => setAcik(false)}
        aria-label="Tanıtımı kapat"
        className="absolute top-1 right-1 inline-flex size-11 items-center justify-center rounded-sm text-2xl leading-none text-soluk hover:bg-yuzey-2 hover:text-vurgu"
      >
        ×
      </button>
    </aside>
  );
}
