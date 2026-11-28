"use client";

import { useState } from "react";
import { initials, safeUrl, toneFor } from "../lib/format";

type AvatarProps = {
  name: string;
  src?: string | null;
  size?: number;
  /** Set when a nearby element already names the person. */
  decorative?: boolean;
  priority?: boolean;
};

export default function Avatar({ name, src, size = 40, decorative = false, priority = false }: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const url = safeUrl(src);
  const showImage = url && failedSrc !== url;

  return (
    <span
      className="avatar"
      data-tone={showImage ? undefined : toneFor(name)}
      style={{ "--size": `${size}px` } as React.CSSProperties}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote Supabase URLs, sized by CSS
        <img
          src={url}
          alt=""
          width={size}
          height={size}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          onError={() => setFailedSrc(url)}
        />
      ) : (
        initials(name)
      )}
    </span>
  );
}
