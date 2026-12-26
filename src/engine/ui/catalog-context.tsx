"use client";

import { createContext, useContext, type ReactNode } from "react";

const CatalogContext = createContext<readonly object[] | null>(null);

export function CatalogProvider({
  items,
  children,
}: {
  items: readonly object[];
  children: ReactNode;
}) {
  return <CatalogContext.Provider value={items}>{children}</CatalogContext.Provider>;
}

export function useCatalogItems(fallback?: readonly object[]): readonly object[] {
  const fromContext = useContext(CatalogContext);
  return fallback ?? fromContext ?? [];
}
