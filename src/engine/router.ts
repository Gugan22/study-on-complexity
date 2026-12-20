"use client";

import { useEffect } from "react";
import { useDeckStore } from "./store";

export function useHashRouterSync() {
  const hydrateFromStorage = useDeckStore((s) => s.hydrateFromStorage);
  const goToSlide = useDeckStore((s) => s.goToSlide);

  useEffect(() => {
    hydrateFromStorage();

    const onHashChange = () => {
      const id = window.location.hash.replace(/^#\/?/, "").trim();
      if (id) {
        goToSlide(id, 0);
      }
    };

    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [hydrateFromStorage, goToSlide]);
}
