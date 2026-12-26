"use client";

import { useEffect, useRef, useState } from "react";
import { faviconSrc, initials, inkForHex } from "@/engine/text";

export function ItemMark({
  name,
  url,
  icon,
  color,
  size = "sm",
}: {
  name: string;
  url?: string;
  icon?: string;
  color?: string;
  size?: "sm" | "lg";
}) {
  const [status, setStatus] = useState<{ src: string | null; state: "loaded" | "failed" } | null>(
    null,
  );
  const imgRef = useRef<HTMLImageElement>(null);
  const rawSrc = icon !== undefined ? icon || null : url ? faviconSrc(url) : null;
  const current = status && status.src === rawSrc ? status.state : "loading";
  const loaded = current === "loaded";
  const failed = current === "failed";
  const src = !failed ? rawSrc : null;
  const dimension = size === "lg" ? "size-14 text-lg" : "size-10 text-sm";
  const background = color ?? "var(--accent)";
  const foreground = color ? inkForHex(color) : "var(--accent-ink)";

  useEffect(() => {
    const img = imgRef.current;
    if (!rawSrc || !img || !img.complete) return;
    setStatus({ src: rawSrc, state: img.naturalWidth > 0 ? "loaded" : "failed" });
  }, [rawSrc]);

  return (
    <span
      aria-hidden="true"
      className={`${dimension} relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line font-semibold`}
      style={{ backgroundColor: background, color: foreground }}
    >
      {initials(name)}
      {src ? (
        // Local vendored icons (or origin favicons when iconField is unset). next/image would need a remote pattern per host.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          alt=""
          src={src}
          width={64}
          height={64}
          loading="lazy"
          decoding="async"
          className={`absolute inset-0 size-full object-contain p-1.5 transition-opacity duration-150 ${
            loaded ? "bg-elev opacity-100" : "opacity-0"
          }`}
          referrerPolicy="no-referrer"
          onLoad={() => setStatus({ src: rawSrc, state: "loaded" })}
          onError={() => setStatus({ src: rawSrc, state: "failed" })}
        />
      ) : null}
    </span>
  );
}
