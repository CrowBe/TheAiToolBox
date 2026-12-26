import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, Space_Grotesk } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { ClerkSession } from "@/auth/clerk-session";
import { clerkEnabled } from "@/auth/config";
import { box } from "@/boxes/aitoolbox/config";
import { loadItems } from "@/boxes/aitoolbox/load";
import { CatalogTools } from "@/engine/ui/agent";
import { CatalogProvider } from "@/engine/ui/catalog-context";
import { SiteFrame } from "@/engine/ui/frame";
import { CatalogPalette } from "@/engine/ui/palette";
import { AccountSlot, SavedSession } from "@/engine/ui/session";
import "./globals.css";

const display = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});

const signInPath = "/sign-in";

export const viewport: Viewport = {
  colorScheme: "light dark",
};

export const metadata: Metadata = {
  title: {
    default: box.site.name,
    template: `%s · ${box.site.shortName}`,
  },
  description: box.site.description,
  other: {
    "text-scale": "scale",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const items = loadItems();
  const enabled = clerkEnabled();
  const originTrialToken = process.env.NEXT_PUBLIC_WEBMCP_ORIGIN_TRIAL_TOKEN?.trim();
  const frame = (
    <>
      <CatalogTools box={box} />
      <SiteFrame
        box={box}
        accountSlot={<AccountSlot />}
        command={<CatalogPalette box={box} />}
      >
        {children}
      </SiteFrame>
    </>
  );

  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      {originTrialToken ? (
        <head>
          <meta httpEquiv="origin-trial" content={originTrialToken} />
        </head>
      ) : null}
      <body>
        <CatalogProvider items={items}>
          {enabled ? (
            <ClerkProvider dynamic={false} signInUrl={signInPath} signUpUrl={signInPath}>
              <ClerkSession box={box} signInPath={signInPath}>
                {frame}
              </ClerkSession>
            </ClerkProvider>
          ) : (
            <SavedSession box={box} auth="off" signInPath={signInPath}>
              {frame}
            </SavedSession>
          )}
        </CatalogProvider>
      </body>
    </html>
  );
}
