// Dekupe kolaj parçaları (Midjourney v9, 23.12.2026; docs/tasarim/gorseller.md "Kolaj parçaları"). Beyaz zeminli
// üretimden tarayıcıda kenardan taşma dolgusuyla kesildi: zemin saydam, kâğıt kenarı korunur. Gölge CSS'tedir
// (.kolaj-parcasi), kâğıt masaya konmuş gibi durur.
//
// Yalnız geniş ekranda (en az 1440 px), metin sütununun yanındaki boşlukta görünür. Kök yazı boyu 17 px olduğu için
// yerleşimdeki rem medya sorgusundaki rem'den (16 px) büyüktür; xl (1280 px) yan kaydırma doğuruyordu.
// Dar ekranda dosya hiç istenmez: <picture> kaynağı yalnız geniş ekran medya koşuluyla verilir, img'nin kendi
// kaynağı satır içi 1 piksellik saydam GIF'tir. (display:none + loading=lazy yetmiyor: Chrome görünüm alanına
// yaklaşan gizli görseli yine indiriyordu, 23.12.2026'da telefonda dört istek ölçüldü.) Telefon bütçesi değişmez.
// Süstür: alt="" ve aria-hidden.

import type { CSSProperties } from "react";

export const KOLAJLAR = {
  kale: { en: 524, boy: 328 },
  muhur: { en: 459, boy: 493 },
  belge: { en: 485, boy: 342 },
  kalem: { en: 477, boy: 456 },
  buyutec: { en: 505, boy: 303 },
  keci: { en: 461, boy: 430 },
  kitap: { en: 487, boy: 417 },
} as const;

export type KolajAdi = keyof typeof KOLAJLAR;

const GENIS_EKRAN = "(min-width: 90rem)";
const BOS_GIF = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

/** Metin sütununun yarı genişliği (rem): max-w-3xl 48rem, max-w-4xl 56rem. */
const YARIM_SUTUN = { "3xl": 24, "4xl": 28 } as const;

export function KolajParcasi({
  ad,
  taraf,
  sutun = "3xl",
  genislik = 12,
  ust = "3rem",
  egim = 0,
}: {
  ad: KolajAdi;
  /** Sütunun hangi yanında duracağı. */
  taraf: "sol" | "sag";
  /** Bölümün metin sütunu genişliği. */
  sutun?: keyof typeof YARIM_SUTUN;
  /** Görselin genişliği (rem). Sütunun yanına sığmalı: 2 × (yarım sütun + 1,5 + genişlik) × 17 px ≤ 1440 px. */
  genislik?: number;
  /** Bölümün üstünden uzaklık (CSS uzunluğu). */
  ust?: string;
  /** Hafif eğim (derece): kâğıt elle konmuş gibi. */
  egim?: number;
}) {
  const { en, boy } = KOLAJLAR[ad];
  const kenar = `calc(50% + ${YARIM_SUTUN[sutun] + 1.5}rem)`;
  const stil: CSSProperties = {
    top: ust,
    width: `${genislik}rem`,
    transform: egim ? `rotate(${egim}deg)` : undefined,
    ...(taraf === "sol" ? { right: kenar } : { left: kenar }),
  };
  return (
    <picture>
      <source media={GENIS_EKRAN} srcSet={`/gorsel/kolaj/${ad}.webp`} type="image/webp" />
      <img
        src={BOS_GIF}
        width={en}
        height={boy}
        alt=""
        aria-hidden
        loading="lazy"
        decoding="async"
        className="kolaj-parcasi pointer-events-none absolute hidden h-auto select-none min-[90rem]:block"
        style={stil}
      />
    </picture>
  );
}
