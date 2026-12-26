import Link from "next/link";
import type { ReactNode } from "react";
import type { BoxConfig } from "@/engine/types";

export function SiteFrame({
  box,
  accountSlot,
  command,
  children,
}: {
  box: BoxConfig;
  accountSlot?: ReactNode;
  command?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-t-2 border-t-accent border-b border-b-line bg-bg/92 backdrop-blur-sm">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2">
          <Link
            href="/"
            className="font-display text-xl font-semibold tracking-tight whitespace-nowrap text-ink no-underline transition-colors duration-150 hover:text-accent"
          >
            {box.site.shortName}
          </Link>
          <nav aria-label="Primary" className="flex flex-wrap items-center gap-3 text-sm sm:gap-5">
            {command}
            {box.collections.map((collection) => (
              <Link
                key={collection.path}
                href={collection.path}
                className="inline-flex min-h-9 items-center px-1.5 font-medium text-ink no-underline transition-colors duration-150 hover:text-accent"
              >
                {collection.label}
              </Link>
            ))}
            {accountSlot}
          </nav>
        </div>
      </header>
      <main id="content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 outline-none">
        {children}
      </main>
      <footer className="border-t border-line bg-bg">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p className="font-medium text-ink">{box.site.name}</p>
          <p>{box.site.tagline}</p>
        </div>
      </footer>
    </div>
  );
}
