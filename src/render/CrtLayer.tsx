"use client";

import { useDeckStore } from "../engine/store";

export function CrtLayer() {
  const quality = useDeckStore((s) => s.quality);
  if (quality === "off") return null;

  return (
    <div className="layer-crt" aria-hidden="true">
      <div className="matte-vignette" />
    </div>
  );
}
