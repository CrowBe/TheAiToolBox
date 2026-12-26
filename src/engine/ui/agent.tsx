"use client";

import { useEffect } from "react";
import { registerCatalogTools } from "@/engine/agent";
import type { BoxConfig } from "@/engine/types";
import { useCatalogItems } from "./catalog-context";

export function CatalogTools({ box, items }: { box: BoxConfig; items?: readonly object[] }) {
  const catalogItems = useCatalogItems(items);
  useEffect(() => {
    const controller = new AbortController();
    registerCatalogTools(document, box, catalogItems, controller.signal);
    return () => controller.abort();
  }, [box, catalogItems]);
  return null;
}
